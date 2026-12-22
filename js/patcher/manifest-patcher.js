import { parseStringPool, buildStringPool } from './axml-parser.js';

const XML_TYPE = 0x0003;
const STRING_POOL_TYPE = 0x0001;
const RESOURCE_MAP_TYPE = 0x0180;
const START_ELEMENT_TYPE = 0x0102;
const END_ELEMENT_TYPE = 0x0103;

const SHELL_PACKAGE = 'com.webapp.shell';

function u16(b, o) { return b[o] | (b[o + 1] << 8); }
function u32(b, o) {
  return (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0;
}
function w16(b, o, v) { b[o] = v & 0xff; b[o + 1] = (v >> 8) & 0xff; }
function w32(b, o, v) {
  b[o] = v & 0xff; b[o + 1] = (v >> 8) & 0xff;
  b[o + 2] = (v >> 16) & 0xff; b[o + 3] = (v >> 24) & 0xff;
}

export function patchManifest(filesMap, state) {
  const path = 'AndroidManifest.xml';
  const bytes = filesMap.get(path);
  if (!bytes) throw new Error('AndroidManifest.xml missing in base.apk');
  if (u16(bytes, 0) !== XML_TYPE) throw new Error('Not an Android binary XML');

  const xmlTotalSize = u32(bytes, 4);
  const poolStart = 8;
  const pool = parseStringPool(bytes, poolStart);
  const poolEnd = poolStart + pool.size;

  const newPackage = state.app.package_name;
  if (!newPackage) throw new Error('Package name missing');

  const newStrings = [...pool.strings];
  let replacements = 0;

  // 1. Replace shell package references
  for (let i = 0; i < newStrings.length; i++) {
    const s = newStrings[i];
    if (s === SHELL_PACKAGE) {
      newStrings[i] = newPackage; replacements++;
    } else if (s.startsWith(SHELL_PACKAGE + '.')) {
      newStrings[i] = newPackage + s.substring(SHELL_PACKAGE.length);
      replacements++;
    }
  }

  // 2. Ensure strings for new versionName and app label exist
  function indexOfOrPush(arr, s) {
    let idx = arr.indexOf(s);
    if (idx < 0) { arr.push(s); idx = arr.length - 1; }
    return idx;
  }
  const newVersionNameIdx = indexOfOrPush(newStrings, String(state.app.version_name || '1.0'));
  const newAppLabelIdx = indexOfOrPush(newStrings, String(state.app.app_name || 'WebApp'));

  const allowedPerms = new Set(state.permissions.manifest_permissions || []);
  allowedPerms.add('android.permission.INTERNET');
  allowedPerms.add('android.permission.ACCESS_NETWORK_STATE');
  if (state.background?.keep_running_in_background) {
    allowedPerms.add('android.permission.FOREGROUND_SERVICE');
    allowedPerms.add('android.permission.FOREGROUND_SERVICE_SPECIAL_USE');
  }

  const chunks = [];
  const toRemove = new Set();
  let pendingUsesPerm = -1;
  let pos = poolEnd;
  let resourceMapChunk = null;
  let modifiedAnything = false;

  while (pos < xmlTotalSize) {
    const type = u16(bytes, pos);
    const chunkSize = u32(bytes, pos + 4);
    const chunk = bytes.slice(pos, pos + chunkSize);

    if (type === RESOURCE_MAP_TYPE) {
      resourceMapChunk = chunk;
      chunks.push({ pos, chunk });
      pos += chunkSize;
      continue;
    }

    if (type === START_ELEMENT_TYPE) {
      const nameIdx = u32(chunk, 20);
      const elemName = newStrings[nameIdx];
      const attrStart = u16(chunk, 24);
      const attrSize = u16(chunk, 26);
      const attrCount = u16(chunk, 28);

      if (elemName === 'uses-permission') {
        let permName = null;
        let permDataIdx = -1;
        for (let i = 0; i < attrCount; i++) {
          const aOff = 16 + attrStart + i * attrSize;
          const aNameIdx = u32(chunk, aOff + 4);
          const aType = chunk[aOff + 15];
          const aData = u32(chunk, aOff + 16);
          if (newStrings[aNameIdx] === 'name' && aType === 0x03) {
            permName = newStrings[aData];
            permDataIdx = aData;
            break;
          }
        }
        if (permName && !allowedPerms.has(permName) && !permName.startsWith(newPackage + '.') && !permName.startsWith(SHELL_PACKAGE + '.')) {
          toRemove.add(pos);
          pendingUsesPerm = pos;
        }
      } else if (elemName === 'manifest') {
        // Update versionCode (integer) and versionName (string index)
        for (let i = 0; i < attrCount; i++) {
          const aOff = 16 + attrStart + i * attrSize;
          const aNameIdx = u32(chunk, aOff + 4);
          const aType = chunk[aOff + 15];
          const aData = u32(chunk, aOff + 16);
          const aname = newStrings[aNameIdx];
          if (aname === 'versionCode' && (aType === 0x10 || aType === 0x11)) {
            w32(chunk, aOff + 16, Number(state.app.version_code) || 1);
            modifiedAnything = true;
          } else if (aname === 'versionName' && aType === 0x03) {
            w32(chunk, aOff + 16, newVersionNameIdx);
            modifiedAnything = true;
          }
        }
      } else if (elemName === 'application') {
        for (let i = 0; i < attrCount; i++) {
          const aOff = 16 + attrStart + i * attrSize;
          const aNameIdx = u32(chunk, aOff + 4);
          const aType = chunk[aOff + 15];
          const aname = newStrings[aNameIdx];
          if (aname === 'label') {
            // Change from @string reference to literal string
            chunk[aOff + 15] = 0x03;
            w32(chunk, aOff + 16, newAppLabelIdx);
            modifiedAnything = true;
          }
        }
      }

      chunks.push({ pos, chunk });
      pos += chunkSize;
      continue;
    }

    if (type === END_ELEMENT_TYPE) {
      const nameIdx = u32(chunk, 20);
      if (newStrings[nameIdx] === 'uses-permission' && pendingUsesPerm >= 0) {
        toRemove.add(pos);
        pendingUsesPerm = -1;
      }
      chunks.push({ pos, chunk });
      pos += chunkSize;
      continue;
    }

    chunks.push({ pos, chunk });
    pos += chunkSize;
  }

  // Serialize new AXML
  const newPool = buildStringPool({ strings: newStrings, isUtf8: pool.isUtf8 });

  const parts = [];
  parts.push(new Uint8Array(8)); // placeholder for XML header
  parts.push(newPool);
  if (resourceMapChunk) parts.push(resourceMapChunk);

  let skipped = 0;
  for (const { pos: cpos, chunk } of chunks) {
    if (u16(chunk, 0) === RESOURCE_MAP_TYPE) continue;
    if (toRemove.has(cpos)) { skipped++; continue; }
    parts.push(chunk);
  }

  const totalSize = parts.reduce((a, p) => a + p.length, 0);
  const output = new Uint8Array(totalSize);
  let off = 0;
  for (const p of parts) { output.set(p, off); off += p.length; }

  w16(output, 0, XML_TYPE);
  w16(output, 2, 8);
  w32(output, 4, totalSize);

  filesMap.set(path, output);
  console.log(`[manifest-patcher] replacements=${replacements}, removedElems=${skipped}, modifiedAttrs=${modifiedAnything}`);
}
