export async function readFolderFiles(fileList) {
  const map = {};
  for (const f of fileList) {
    let p = (f.webkitRelativePath || f.name).replace(/\\/g, '/');
    const slash = p.indexOf('/');
    if (slash >= 0) p = p.slice(slash + 1);
    if (!p) continue;
    map[p] = new Uint8Array(await f.arrayBuffer());
  }
  return stripCommonRoot(map);
}

export async function readZipFiles(arrayBuffer) {
  const fflate = window.fflate;
  if (!fflate) throw new Error('fflate library not loaded (libs/fflate.min.js)');
  const unzipped = fflate.unzipSync(new Uint8Array(arrayBuffer));
  const map = {};
  for (const [k, v] of Object.entries(unzipped)) {
    if (k.endsWith('/')) continue;
    map[k.replace(/\\/g, '/')] = v;
  }
  return stripCommonRoot(map);
}

function stripCommonRoot(map) {
  const keys = Object.keys(map);
  if (!keys.length) return map;
  if (keys.includes('index.html') || keys.includes('index.htm')) return map;
  const firstSegments = new Set(keys.map(k => k.split('/')[0]));
  if (firstSegments.size === 1) {
    const rootName = [...firstSegments][0];
    const stripped = {};
    for (const k of keys) {
      const nk = k.slice(rootName.length + 1);
      if (nk) stripped[nk] = map[k];
    }
    return stripped;
  }
  return map;
}
