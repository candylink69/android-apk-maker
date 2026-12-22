const SHELL_URL = './shell/base.apk';

export async function loadBaseApk(url = SHELL_URL) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`base.apk load failed: ${res.status}`);
  const ab = await res.arrayBuffer();
  return new Uint8Array(ab);
}

export function verifyApkMagic(bytes) {
  if (bytes.length < 4) return false;
  return bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04;
}
