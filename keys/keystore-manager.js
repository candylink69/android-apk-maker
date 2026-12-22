import {
  generateRsaKeyPair,
  exportKeyPair,
  importKeyPair
} from '../js/signing/crypto-utils.js';

const STORAGE_KEY = 'android-apk-maker:keystore:v1';

export async function getOrCreateAutoKey() {
  let stored = loadStored();

  if (stored && stored.publicKey && stored.privateKey) {
    return {
      ...stored,
      pair: await importKeyPair(stored),
      isNew: false
    };
  }

  const pair = await generateRsaKeyPair();
  const exported = await exportKeyPair(pair);

  const record = {
    ...exported,
    alias: 'webapp-auto',
    createdAt: new Date().toISOString(),
    label: 'Auto-generated (Android-APK Maker)'
  };

  saveStored(record);
  return { ...record, pair, isNew: true };
}

export function loadStored() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (_) {
    return null;
  }
}

export function saveStored(record) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(record));
  } catch (e) {
    console.warn('Keystore save failed', e);
  }
}

export function clearStored() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (_) {}
}

export function exportAutoKeyFile() {
  const rec = loadStored();
  if (!rec) return null;

  const blob = new Blob([JSON.stringify(rec, null, 2)], {
    type: 'application/json'
  });

  return { blob, filename: 'android-apk-maker-key.json' };
}

export async function importAutoKeyFile(text) {
  const rec = JSON.parse(text);
  if (!rec.publicKey || !rec.privateKey) {
    throw new Error('Invalid key file');
  }

  saveStored(rec);
  return { ...rec, pair: await importKeyPair(rec), isNew: false };
}
