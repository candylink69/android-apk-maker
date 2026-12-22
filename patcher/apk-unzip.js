export function unzipApk(apkBytes) {
  const fflate = window.fflate;
  if (!fflate) throw new Error('fflate library not loaded (libs/fflate.min.js)');
  const unzipped = fflate.unzipSync(apkBytes, { filter: f => true });
  const map = new Map();
  for (const [name, bytes] of Object.entries(unzipped)) {
    map.set(name.replace(/\\/g, '/'), bytes);
  }
  return map;
}

export function isMetaInf(path) {
  return path.startsWith('META-INF/');
}
