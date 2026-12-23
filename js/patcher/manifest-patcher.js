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

const SHELL_MIN_SDK = 24;
const COMPONENTS = new Set(['application', 'activity', 'activity-alias', 'service', 'receiver', 'provider']);

export function patchManifest(filesMap, state) {
  const path = 'AndroidManifest.xml';
  const bytes = filesMap.get(path);
  if (!bytes) throw new Error('AndroidManifest.xml missing in base.apk');
  if (u16(bytes, 0) !== XML_TYPE) throw new Error('Not an Android binary XML');

  const newPackage = state.app.package_name;
  if (!newPackage) throw new Error('Package name missing');

  const total = u32(bytes, 4);
  const pool = parseStringPool(bytes, 8);
  const strings = [...pool.strings];
  const intern = (s) => {
    const i = strings.indexOf(s, pool.strings.length);
    return i >= 0 ? i : strings.push(s) - 1;
  };
  const rebase = (s) => s.startsWith(SHELL_PACKAGE + '.') ? newPackage + s.slice(SHELL_PACKAGE.length) : s;

  const allowed = new Set(state.permissions.manifest_permissions || []);
  allowed.add('android.permission.INTERNET');
  allowed.add('android.permission.ACCESS_NETWORK_STATE');
  if (state.background?.keep_running_in_background) {
    allowed.add('android.permission.FOREGROUND_SERVICE');
    allowed.add('android.permission.FOREGROUND_SERVICE_SPECIAL_USE');
  }

  const minSdk = Math.max(SHELL_MIN_SDK, Number(state.app.min_sdk) || SHELL_MIN_SDK);
  const targetSdk = Math.max(minSdk, Number(state.app.target_sdk) || 36);

  const attrsOf = (chunk) => {
    const list = [];
    const start = u16(chunk, 24), size = u16(chunk, 26), count = u16(chunk, 28);
    for (let i = 0; i < count; i++) {
      const off = 16 + start + i * size;
      list.push({ off, name: strings[u32(chunk, off + 4)], type: chunk[off + 15], data: u32(chunk, off + 16) });
    }
    return list;
  };
  const setString = (chunk, a, value) => {
    const idx = intern(value);
    w32(chunk, a.off + 8, idx);
    chunk[a.off + 15] = 0x03;
    w32(chunk, a.off + 16, idx);
  };
  const setInt = (chunk, a, value) => {
    w32(chunk, a.off + 8, 0xffffffff);
    w32(chunk, a.off + 16, value);
  };

  const chunks = [];
  const present = new Set();
  let template = null;
  let dropEnd = false;
  let appIndex = -1;

  for (let pos = 8 + pool.size; pos < total;) {
    const type = u16(bytes, pos);
    const size = u32(bytes, pos + 4);
    if (size < 8) throw new Error('Corrupt AndroidManifest.xml');
    const chunk = bytes.slice(pos, pos + size);
    pos += size;

    if (type === END_ELEMENT_TYPE && dropEnd && strings[u32(chunk, 20)] === 'uses-permission') {
      dropEnd = false;
      continue;
    }
    if (type !== START_ELEMENT_TYPE) { chunks.push(chunk); continue; }

    const tag = strings[u32(chunk, 20)];
    const attrs = attrsOf(chunk);
    const nameAttr = attrs.find(a => a.name === 'name' && a.type === 0x03);
    const name = nameAttr ? strings[nameAttr.data] : null;

    if (tag === 'uses-permission' && name) {
      if (!template && attrs.length === 1) template = chunk.slice();
      if (name.startsWith(SHELL_PACKAGE + '.')) setString(chunk, nameAttr, rebase(name));
      else if (!allowed.has(name)) { dropEnd = true; continue; }
      else present.add(name);
    } else if (tag === 'permission' && name) {
      setString(chunk, nameAttr, rebase(name));
    } else if (COMPONENTS.has(tag) && name && name.startsWith('.')) {
      setString(chunk, nameAttr, SHELL_PACKAGE + name);
    }

    for (const a of attrs) {
      if (tag === 'manifest') {
        if (a.name === 'package') setString(chunk, a, newPackage);
        else if (a.name === 'versionCode') setInt(chunk, a, Number(state.app.version_code) || 1);
        else if (a.name === 'versionName') setString(chunk, a, String(state.app.version_name || '1.0'));
      } else if (tag === 'uses-sdk') {
        if (a.name === 'minSdkVersion') setInt(chunk, a, minSdk);
        else if (a.name === 'targetSdkVersion') setInt(chunk, a, targetSdk);
      } else if (tag === 'application') {
        if (a.name === 'label') setString(chunk, a, String(state.app.app_name || 'WebApp'));
        else if (a.name === 'debuggable') setInt(chunk, a, 0);
      } else if (tag === 'provider' && a.name === 'authorities' && a.type === 0x03) {
        setString(chunk, a, rebase(strings[a.data]));
      }
    }

    if (tag === 'application') appIndex = chunks.length;
    chunks.push(chunk);
  }

  const missing = [...allowed].filter(p => !present.has(p));
  if (missing.length) {
    if (!template || appIndex < 0) throw new Error('Cannot add permissions to this manifest');
    const added = [];
    for (const perm of missing) {
      const start = template.slice();
      setString(start, attrsOf(start)[0], perm);
      const end = new Uint8Array(24);
      w16(end, 0, END_ELEMENT_TYPE);
      w16(end, 2, 16);
      w32(end, 4, 24);
      end.set(start.subarray(8, 24), 8);
      w32(end, 20, u32(start, 20));
      added.push(start, end);
    }
    chunks.splice(appIndex, 0, ...added);
  }

  const parts = [new Uint8Array(8), buildStringPool({ strings, isUtf8: pool.isUtf8 }), ...chunks];
  const output = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let off = 0;
  for (const p of parts) { output.set(p, off); off += p.length; }
  w16(output, 0, XML_TYPE);
  w16(output, 2, 8);
  w32(output, 4, output.length);
  filesMap.set(path, output);
}
