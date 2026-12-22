const enc = new TextEncoder();

export function packPastedHtml(html) {
  return { 'index.html': enc.encode(html || '') };
}

export function packSingleHtml(bytes) {
  return { 'index.html': bytes };
}
