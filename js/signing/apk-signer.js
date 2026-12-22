// APK Signature Scheme v2 signer using WebCrypto (RSA PKCS#1 SHA-256).
// Includes minimal ASN.1 DER + self-signed X.509 certificate generation.
// No WASM/external libs required.

import { getOrCreateAutoKey } from '../../keys/keystore-manager.js';

const SIG_ALG_RSA_PKCS1_SHA256 = 0x0103;
const V2_BLOCK_ID = 0x7109871a;

// --- helpers ---
function concat(...arrs) {
  let total = 0;
  for (const a of arrs) total += a.length;
  const out = new Uint8Array(total);
  let o = 0;
  for (const a of arrs) { out.set(a, o); o += a.length; }
  return out;
}
function le32(v) {
  const b = new Uint8Array(4);
  b[0] = v & 0xff; b[1] = (v >> 8) & 0xff; b[2] = (v >> 16) & 0xff; b[3] = (v >> 24) & 0xff;
  return b;
}
function le64(v) {
  const b = new Uint8Array(8);
  const lo = v >>> 0;
  const hi = Math.floor(v / 4294967296) >>> 0;
  b[0] = lo & 0xff; b[1] = (lo >> 8) & 0xff; b[2] = (lo >> 16) & 0xff; b[3] = (lo >> 24) & 0xff;
  b[4] = hi & 0xff; b[5] = (hi >> 8) & 0xff; b[6] = (hi >> 16) & 0xff; b[7] = (hi >> 24) & 0xff;
  return b;
}
function u32(b, o) {
  return (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0;
}
function w32(b, o, v) {
  b[o] = v & 0xff; b[o + 1] = (v >> 8) & 0xff;
  b[o + 2] = (v >> 16) & 0xff; b[o + 3] = (v >> 24) & 0xff;
}

async function sha256(bytes) {
  return new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
}

// --- ASN.1 DER encoding ---
function derLen(n) {
  if (n < 0x80) return [n];
  const bytes = [];
  while (n > 0) { bytes.unshift(n & 0xff); n >>= 8; }
  return [0x80 | bytes.length, ...bytes];
}
function der(tag, content) {
  const l = derLen(content.length);
  const out = new Uint8Array(1 + l.length + content.length);
  out[0] = tag;
  out.set(l, 1);
  out.set(content, 1 + l.length);
  return out;
}
const derSeq = (...items) => der(0x30, concat(...items));
const derSet = (...items) => der(0x31, concat(...items));
const derNull = () => new Uint8Array([0x05, 0x00]);
function derInt(v) {
  let bytes;
  if (typeof v === 'number') {
    if (v === 0) return new Uint8Array([0x02, 0x01, 0x00]);
    const tmp = [];
    let n = v;
    while (n > 0) { tmp.unshift(n & 0xff); n = Math.floor(n / 256); }
    bytes = new Uint8Array(tmp);
  } else bytes = v;
  if (bytes[0] & 0x80) {
    const padded = new Uint8Array(bytes.length + 1);
    padded.set(bytes, 1);
    return der(0x02, padded);
  }
  return der(0x02, bytes);
}
const derOid = (bytes) => der(0x06, bytes);
const derUtf8 = (s) => der(0x0c, new TextEncoder().encode(s));
const derUtc = (s) => der(0x17, new TextEncoder().encode(s));
function derBitString(b) {
  const c = new Uint8Array(1 + b.length);
  c.set(b, 1);
  return der(0x03, c);
}
const derExplicit0 = (content) => der(0xA0, content);

// OIDs
const OID_SHA256_RSA = new Uint8Array([0x2a, 0x86, 0x48, 0x86, 0xf7, 0x0d, 0x01, 0x01, 0x0b]);
const OID_CN = new Uint8Array([0x55, 0x04, 0x03]);

async function generateSelfSignedCert(publicKey, privateKey, cn = 'Android-APK Maker') {
  const spki = new Uint8Array(await crypto.subtle.exportKey('spki', publicKey));
  const sigAlg = derSeq(derOid(OID_SHA256_RSA), derNull());
  const name = derSeq(derSet(derSeq(derOid(OID_CN), derUtf8(cn))));
  const validity = derSeq(derUtc('240101000000Z'), derUtc('491231235959Z'));
  let serial = new Uint8Array(8);
  crypto.getRandomValues(serial);
  serial[0] &= 0x7f;
  if (serial[0] === 0) serial[0] = 1;

  const tbs = derSeq(
    derExplicit0(derInt(2)),
    derInt(serial),
    sigAlg, name, validity, name, spki
  );

  const sig = new Uint8Array(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', privateKey, tbs));
  return derSeq(tbs, sigAlg, derBitString(sig));
}

// --- APK structure ---
function findEocd(bytes) {
  for (let i = bytes.length - 22; i >= 0; i--) {
    if (bytes[i] === 0x50 && bytes[i + 1] === 0x4b && bytes[i + 2] === 0x05 && bytes[i + 3] === 0x06) {
      return i;
    }
  }
  throw new Error('EOCD signature not found');
}

async function chunkedDigest(bytes) {
  const CHUNK = 1024 * 1024;
  if (bytes.length <= CHUNK) return sha256(bytes);
  const hashes = [];
  for (let i = 0; i < bytes.length; i += CHUNK) {
    hashes.push(await sha256(bytes.slice(i, Math.min(i + CHUNK, bytes.length))));
  }
  const combined = new Uint8Array(5 + hashes.length * 32);
  combined[0] = 0x5a;
  w32(combined, 1, bytes.length);
  let o = 5;
  for (const h of hashes) { combined.set(h, o); o += 32; }
  return sha256(combined);
}

function buildSignedDataContent(contentDigest, certDer, algId) {
  const digests = concat(le32(algId), le32(contentDigest.length), contentDigest);
  const certs = concat(le32(certDer.length), certDer);
  return concat(
    le32(digests.length), digests,
    le32(certs.length), certs,
    le32(0)
  );
}

function buildSignerContent(signedDataContent, signature, spkiDer, algId) {
  const sdSection = concat(le32(signedDataContent.length), signedDataContent);
  const sigContent = concat(le32(algId), le32(signature.length), signature);
  const sigsSection = concat(le32(sigContent.length), sigContent);
  const pkSection = concat(le32(spkiDer.length), spkiDer);
  return concat(sdSection, sigsSection, pkSection);
}

function buildSigningBlock(signersContent) {
  const v2Value = concat(le32(signersContent.length), signersContent);
  const pair = concat(le64(V2_BLOCK_ID), le64(v2Value.length), v2Value);
  const blockSize = 8 + pair.length + 8;
  return concat(le64(blockSize), pair, le64(blockSize));
}

export async function signApk(apkBytes, state) {
  const keyInfo = await getOrCreateAutoKey();
  const privateKey = keyInfo.pair.privateKey;
  const publicKey = keyInfo.pair.publicKey;

  // Parse EOCD
  const eocdPos = findEocd(apkBytes);
  const cdSize = u32(apkBytes, eocdPos + 12);
  const cdOffset = u32(apkBytes, eocdPos + 16);

  const entries = apkBytes.slice(0, cdOffset);
  const cd = apkBytes.slice(cdOffset, eocdPos);
  const eocd = apkBytes.slice(eocdPos);

  // Generate cert + SPKI
  const certDer = await generateSelfSignedCert(publicKey, privateKey);
  const spkiDer = new Uint8Array(await crypto.subtle.exportKey('spki', publicKey));

  // Compute fixed signing block size using dummy signature (same size as real: 256 for RSA 2048)
  const dummySig = new Uint8Array(256);
  const dummySD = buildSignedDataContent(new Uint8Array(96), certDer, SIG_ALG_RSA_PKCS1_SHA256);
  const dummySigner = buildSignerContent(dummySD, dummySig, spkiDer, SIG_ALG_RSA_PKCS1_SHA256);
  const dummySigners = concat(le32(dummySigner.length), dummySigner);
  const dummyBlock = buildSigningBlock(dummySigners);
  const signingBlockSize = dummyBlock.length;

  // Update EOCD: CD offset = old + signingBlockSize
  const updatedEocd = new Uint8Array(eocd);
  w32(updatedEocd, 16, cdOffset + signingBlockSize);

  // Compute digests
  const d1 = await chunkedDigest(entries);
  const d3 = await chunkedDigest(cd);
  const d4 = await chunkedDigest(updatedEocd);
  const contentDigest = new Uint8Array(96);
  contentDigest.set(d1, 0); contentDigest.set(d3, 32); contentDigest.set(d4, 64);

  // Build signed data, sign it
  const signedData = buildSignedDataContent(contentDigest, certDer, SIG_ALG_RSA_PKCS1_SHA256);
  const signature = new Uint8Array(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', privateKey, signedData));

  // Build final signing block
  const signerContent = buildSignerContent(signedData, signature, spkiDer, SIG_ALG_RSA_PKCS1_SHA256);
  const signersContent = concat(le32(signerContent.length), signerContent);
  const signingBlock = buildSigningBlock(signersContent);

  // Sanity check: sizes must match
  if (signingBlock.length !== signingBlockSize) {
    throw new Error(`Signing block size mismatch: ${signingBlock.length} vs ${signingBlockSize}`);
  }

  // Assemble final APK: entries + signingBlock + cd + updatedEocd
  const out = new Uint8Array(entries.length + signingBlock.length + cd.length + updatedEocd.length);
  let off = 0;
  out.set(entries, off); off += entries.length;
  out.set(signingBlock, off); off += signingBlock.length;
  out.set(cd, off); off += cd.length;
  out.set(updatedEocd, off);

  console.log(`[apk-signer] signed OK (${(out.length / 1024 / 1024).toFixed(2)} MB)`);
  return out;
}
