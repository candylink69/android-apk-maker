const MIPMAP_PATHS = {
  mdpi: 'res/mipmap-mdpi/ic_launcher.png',
  hdpi: 'res/mipmap-hdpi/ic_launcher.png',
  xhdpi: 'res/mipmap-xhdpi/ic_launcher.png',
  xxhdpi: 'res/mipmap-xxhdpi/ic_launcher.png',
  xxxhdpi: 'res/mipmap-xxxhdpi/ic_launcher.png'
};

export function packageIcons(filesMap, state) {
  const cropped = state.icon && state.icon.cropped;
  if (!cropped) return [];

  const replaced = [];
  for (const [density, path] of Object.entries(MIPMAP_PATHS)) {
    const dataUrl = cropped[density];
    if (!dataUrl) continue;
    filesMap.set(path, dataUrlToBytes(dataUrl));
    replaced.push(path);

    const roundPath = path.replace('ic_launcher.png', 'ic_launcher_round.png');
    if (filesMap.has(roundPath)) {
      filesMap.set(roundPath, dataUrlToBytes(dataUrl));
      replaced.push(roundPath);
    }
  }
  return replaced;
}

function dataUrlToBytes(dataUrl) {
  const base64 = dataUrl.split(',')[1] || '';
  const bin = atob(base64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
