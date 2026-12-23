const u16 = (b, o) => b[o] | (b[o + 1] << 8);
const u32 = (b, o) => (u16(b, o) | (u16(b, o + 2) << 16)) >>> 0;
const w16 = (b, o, v) => { b[o] = v & 0xff; b[o + 1] = (v >>> 8) & 0xff; };
const w32 = (b, o, v) => { w16(b, o, v & 0xffff); w16(b, o + 2, v >>> 16); };

export function zipalign(bytes) {
  let eocd = bytes.length - 22;
  while (eocd >= 0 && u32(bytes, eocd) !== 0x06054b50) eocd--;
  if (eocd < 0) throw new Error('EOCD signature not found');
  const count = u16(bytes, eocd + 10);
  const cdOffset = u32(bytes, eocd + 16);
  const cd = bytes.slice(cdOffset, eocd);
  const parts = [];
  let offset = 0;
  let c = 0;

  for (let i = 0; i < count; i++) {
    const method = u16(cd, c + 10);
    const compSize = u32(cd, c + 20);
    const nameLen = u16(cd, c + 28);
    const local = u32(cd, c + 42);
    const name = new TextDecoder().decode(cd.subarray(c + 46, c + 46 + nameLen));
    const localName = u16(bytes, local + 26);
    const localExtra = u16(bytes, local + 28);
    const headEnd = local + 30 + localName + localExtra;
    const align = method !== 0 ? 1 : (name.endsWith('.so') ? 16384 : 4);
    const pad = (align - ((offset + headEnd - local) % align)) % align;

    const head = new Uint8Array(headEnd - local + pad);
    head.set(bytes.subarray(local, headEnd));
    w16(head, 28, localExtra + pad);
    parts.push(head, bytes.subarray(headEnd, headEnd + compSize));
    w32(cd, c + 42, offset);
    offset += head.length + compSize;
    c += 46 + nameLen + u16(cd, c + 30) + u16(cd, c + 32);
  }

  const end = bytes.slice(eocd);
  w32(end, 16, offset);
  parts.push(cd, end);
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let o = 0;
  for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
}
