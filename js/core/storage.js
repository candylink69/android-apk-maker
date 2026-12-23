import { getState, replaceState } from './state.js';

const KEY = 'android-apk-maker:draft:v1';

export function saveDraft() {
  try {
    const s = getState();
    const safe = {
      meta: s.meta,
      app: s.app,
      content: s.content,
      display: s.display,
      colors: s.colors,
      permissions: s.permissions,
      icon: { ...s.icon, sourceDataUrl: null, cropped: null },
      splash: { ...s.splash, logoDataUrl: null },
      navigation: s.navigation,
      background: s.background,
      signing: { ...s.signing, keystore_data_url: null, store_password: '', key_password: '' }
    };
    localStorage.setItem(KEY, JSON.stringify(safe));
  } catch (e) {
    console.warn('Draft save failed', e);
  }
}

export function loadDraft() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw);
    replaceState(parsed);
    return true;
  } catch (e) {
    console.warn('Draft load failed', e);
    return false;
  }
}

export function clearDraft() {
  try { localStorage.removeItem(KEY); } catch (_) {}
}
