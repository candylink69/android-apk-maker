import { getState } from '../core/state.js';

export function renderPreview(iframe) {
  const s = getState();
  const st = s.content.source_type;
  if (st === 'web_url' || st === 'url') {
    iframe.removeAttribute('srcdoc');
    iframe.src = s.content.url || 'about:blank';
    return;
  }
  const cf = s.contentFiles || {};
  const key = s.content.start_file || 'index.html';
  const data = cf[key] || cf['index.html'];
  if (!data) {
    iframe.removeAttribute('src');
    iframe.srcdoc = '<p style="color:#888;padding:16px;font-family:sans-serif">No preview available</p>';
    return;
  }
  try {
    const text = new TextDecoder().decode(data);
    iframe.removeAttribute('src');
    iframe.srcdoc = text;
  } catch (_) {
    iframe.srcdoc = '<p style="color:#888;padding:16px">Preview error</p>';
  }
}
