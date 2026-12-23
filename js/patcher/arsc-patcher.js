// Patch the "package name" inside resources.arsc so it matches the new manifest package.
// resources.arsc package chunk type = 0x0200; name is at offset 12, 128 UTF-16LE chars.
const RES_TABLE_TYPE = 0x0002;
const RES_TABLE_PACKAGE_TYPE = 0x0200;

function u16(b, o) { return b[o] | (b[o + 1] << 8); }
function u32(b, o) {
  return (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0;
}

export function patchArsc(filesMap, state) {
  const path = 'resources.arsc';
  const bytes = filesMap.get(path);
  if (!bytes) return;
  if (u16(bytes, 0) !== RES_TABLE_TYPE) return;

  const newPackage = state.app.package_name;
  if (!newPackage) return;
  if (newPackage.length > 127) {
    console.warn('[arsc-patcher] new package name too long for ARSC (>127 chars), skipping ARSC patch');
    return;
  }

  const total = bytes.length;
  let pos = u16(bytes, 2);
  let patched = false;

  while (pos + 8 <= total) {
    const type = u16(bytes, pos);
    const chunkSize = u32(bytes, pos + 4);
    if (chunkSize <= 0 || pos + chunkSize > total) break;

    if (type === RES_TABLE_PACKAGE_TYPE) {
      const nameOff = pos + 12;
      for (let i = 0; i < 128; i++) {
        const ch = i < newPackage.length ? newPackage.charCodeAt(i) : 0;
        bytes[nameOff + i * 2] = ch & 0xff;
        bytes[nameOff + i * 2 + 1] = (ch >> 8) & 0xff;
      }
      patched = true;
      break;
    }
    pos += chunkSize;
  }

  if (patched) filesMap.set(path, bytes);
  else throw new Error('resources.arsc package chunk not found');
}
