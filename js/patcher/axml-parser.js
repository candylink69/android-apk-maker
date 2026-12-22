// Minimal AXML string pool parser/builder (binary XML for Android manifests).
// Only handles the string pool chunk because all our edits are value replacements + adding new strings.

const STRING_POOL_TYPE = 0x0001;
const UTF8_FLAG = 0x0100;

function u16(b, o) { return b[o] | (b[o + 1] << 8); }
function u32(b, o) {
  return (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0;
}
function w16(b, o, v) { b[o] = v & 0xff; b[o + 1] = (v >> 8) & 0xff; }
function w32(b, o, v) {
  b[o] = v & 0xff; b[o + 1] = (v >> 8) & 0xff;
  b[o + 2] = (v >> 16) & 0xff; b[o + 3] = (v >> 24) & 0xff;
}

function readVar8(b, o) {
  let v = b[o];
  if (v & 0x80) return [((v & 0x7f) << 8) | b[o + 1], 2];
  return [v, 1];
}
function readVar16(b, o) {
  let v = b[o] | (b[o + 1] << 8);
  if (v & 0x8000) return [((v & 0x7fff) << 16) | (b[o + 2] | (b[o + 3] << 8)), 4];
  return [v, 2];
}

export function parseStringPool(bytes, chunkStart) {
  if (u16(bytes, chunkStart) !== STRING_POOL_TYPE) {
    throw new Error('Expected string pool chunk');
  }
  const headerSize = u16(bytes, chunkStart + 2);
  const size = u32(bytes, chunkStart + 4);
  const stringCount = u32(bytes, chunkStart + 8);
  const styleCount = u32(bytes, chunkStart + 12);
  const flags = u32(bytes, chunkStart + 16);
  const stringsStart = u32(bytes, chunkStart + 20);
  const stylesStart = u32(bytes, chunkStart + 24);
  const isUtf8 = !!(flags & UTF8_FLAG);

  const offsets = [];
  const offsetsBase = chunkStart + headerSize;
  for (let i = 0; i < stringCount; i++) {
    offsets.push(u32(bytes, offsetsBase + i * 4));
  }

  const strings = [];
  const dataBase = chunkStart + stringsStart;
  for (const off of offsets) {
    const pos = dataBase + off;
    if (isUtf8) {
      const [, c1] = readVar8(bytes, pos);
      const [byteLen, c2] = readVar8(bytes, pos + c1);
      const start = pos + c1 + c2;
      const strBytes = bytes.slice(start, start + byteLen);
      strings.push(new TextDecoder('utf-8').decode(strBytes));
    } else {
      const [charLen, c1] = readVar16(bytes, pos);
      const [, c2] = readVar16(bytes, pos + c1);
      const start = pos + c1 + c2;
      let s = '';
      for (let i = 0; i < charLen; i++) {
        s += String.fromCharCode(bytes[start + i * 2] | (bytes[start + i * 2 + 1] << 8));
      }
      strings.push(s);
    }
  }

  return {
    type: STRING_POOL_TYPE, headerSize, size,
    stringCount, styleCount, flags,
    stringsStart, stylesStart, isUtf8, strings, offsets
  };
}

export function buildStringPool({ strings, isUtf8 }) {
  const enc = new TextEncoder();
  const data = [];
  const offsets = [];
  let cur = 0;

  for (const s of strings) {
    offsets.push(cur);
    if (isUtf8) {
      const bytes = enc.encode(s);
      const cl = s.length, bl = bytes.length;
      if (cl > 0x7f) data.push(((cl >> 8) | 0x80) & 0xff, cl & 0xff); else data.push(cl);
      if (bl > 0x7f) data.push(((bl >> 8) | 0x80) & 0xff, bl & 0xff); else data.push(bl);
      for (const b of bytes) data.push(b);
      data.push(0);
    } else {
      const cl = s.length, bl = cl * 2;
      if (cl > 0x7fff) {
        const v = ((cl >> 16) | 0x8000) & 0xffff;
        data.push(v & 0xff, (v >> 8) & 0xff, cl & 0xff, (cl >> 8) & 0xff);
      } else {
        data.push(cl & 0xff, (cl >> 8) & 0xff);
      }
      if (bl > 0x7fff) {
        const v = ((bl >> 16) | 0x8000) & 0xffff;
        data.push(v & 0xff, (v >> 8) & 0xff, bl & 0xff, (bl >> 8) & 0xff);
      } else {
        data.push(bl & 0xff, (bl >> 8) & 0xff);
      }
      for (let i = 0; i < cl; i++) {
        const c = s.charCodeAt(i);
        data.push(c & 0xff, (c >> 8) & 0xff);
      }
      data.push(0, 0);
    }
    cur = data.length;
  }

  while (data.length % 4 !== 0) data.push(0);

  const count = strings.length;
  const headerSize = 28;
  const offsetsSize = count * 4;
  const stringsStart = headerSize + offsetsSize;
  const totalSize = stringsStart + data.length;
  const finalFlags = isUtf8 ? UTF8_FLAG : 0;

  const out = new Uint8Array(totalSize);
  w16(out, 0, STRING_POOL_TYPE);
  w16(out, 2, headerSize);
  w32(out, 4, totalSize);
  w32(out, 8, count);
  w32(out, 12, 0);
  w32(out, 16, finalFlags);
  w32(out, 20, stringsStart);
  w32(out, 24, 0);
  for (let i = 0; i < count; i++) w32(out, 28 + i * 4, offsets[i]);
  out.set(data, stringsStart);

  return out;
}
