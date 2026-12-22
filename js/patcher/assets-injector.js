import { buildContentPlan } from '../content/content-builder.js';

export function injectAssets(filesMap, state) {
  const plan = buildContentPlan(state);
  const added = [];

  for (const [relPath, bytes] of Object.entries(plan.files || {})) {
    const clean = relPath.replace(/^\/+/, '');
    if (!clean) continue;
    const target = 'assets/www/' + clean;
    filesMap.set(target, bytes);
    added.push(target);
  }

  if (state.splash.enabled && state.splash.logoDataUrl) {
    const bytes = dataUrlToBytes(state.splash.logoDataUrl);
    filesMap.set('assets/splash_logo.png', bytes);
    added.push('assets/splash_logo.png');
  }

  return added;
}

function dataUrlToBytes(dataUrl) {
  const base64 = dataUrl.split(',')[1] || '';
  const bin = atob(base64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
