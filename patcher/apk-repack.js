export function repackApk(filesMap) {
  const fflate = window.fflate;
  if (!fflate) throw new Error('fflate library not loaded (libs/fflate.min.js)');

  const entries = {};
  for (const [name, bytes] of filesMap.entries()) {
    if (name.startsWith('META-INF/')) continue;
    if (name.endsWith('/')) continue;

    if (name === 'resources.arsc') {
      entries[name] = [bytes, { level: 0 }];
    } else if (name.endsWith('.so')) {
      entries[name] = [bytes, { level: 0 }];
    } else {
      entries[name] = bytes;
    }
  }

  const zipped = fflate.zipSync(entries, { mtime: new Date('2020-01-01T00:00:00Z') });
  return zipped;
}

export function findMetaInfPaths(filesMap) {
  return [...filesMap.keys()].filter(p => p.startsWith('META-INF/'));
}
