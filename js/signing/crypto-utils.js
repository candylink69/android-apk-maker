const enc = new TextEncoder();

export async function sha256(bytes) {
  const hash = await crypto.subtle.digest('SHA-256', bytes);
  return new Uint8Array(hash);
}

export async function sha1(bytes) {
  const hash = await crypto.subtle.digest('SHA-1', bytes);
  return new Uint8Array(hash);
}

export function toHex(bytes) {
  return [...bytes].map(b => b.toString(16).padStart(2, '0')).join('');
}

export function toBase64(bytes) {
  let s = '';
  for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
  return btoa(s);
}

export function fromBase64(b64) {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export function randomBytes(n) {
  const b = new Uint8Array(n);
  crypto.getRandomValues(b);
  return b;
}

export async function generateRsaKeyPair() {
  return crypto.subtle.generateKey(
    {
      name: 'RSASSA-PKCS1-v1_5',
      modulusLength: 2048,
      publicExponent: new Uint8Array([1, 0, 1]),
      hash: 'SHA-256'
    },
    true,
    ['sign', 'verify']
  );
}

export async function exportKeyPair(pair) {
  const pub = await crypto.subtle.exportKey('spki', pair.publicKey);
  const priv = await crypto.subtle.exportKey('pkcs8', pair.privateKey);
  return {
    publicKey: toBase64(new Uint8Array(pub)),
    privateKey: toBase64(new Uint8Array(priv))
  };
}

export async function importKeyPair({ publicKey, privateKey }) {
  const pub = await crypto.subtle.importKey(
    'spki', fromBase64(publicKey),
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    true, ['verify']
  );
  const priv = await crypto.subtle.importKey(
    'pkcs8', fromBase64(privateKey),
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    true, ['sign']
  );
  return { publicKey: pub, privateKey: priv };
}

export async function signWithKey(privateKey, data) {
  const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', privateKey, data);
  return new Uint8Array(sig);
}

export function textBytes(s) { return enc.encode(s); }
