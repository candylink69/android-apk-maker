import { getState } from './state.js';
import { isValidUrl } from '../content/url-handler.js';

const PKG_RE = /^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/;

export function validateStep(num) {
  const s = getState();
  const errors = [];

  if (num === 1) {
    if (!s.app.app_name || !s.app.app_name.trim()) errors.push('App Name खाली है');
    if (!PKG_RE.test(s.app.package_name || '')) errors.push('Package Name गलत है (जैसे com.yourname.app)');
    if (!Number.isFinite(Number(s.app.version_code)) || Number(s.app.version_code) < 1) errors.push('Version Code 1 या उससे बड़ा होना चाहिए');
    if (!s.app.version_name || !s.app.version_name.trim()) errors.push('Version Name खाली है');
    const min = Number(s.app.min_sdk), tgt = Number(s.app.target_sdk);
    if (!Number.isFinite(min) || min < 21) errors.push('Min SDK गलत है');
    if (!Number.isFinite(tgt) || tgt < min) errors.push('Target SDK, Min SDK से कम नहीं हो सकता');
  }

  if (num === 2) {
    const st = s.content.source_type;
    const cf = s.contentFiles || {};
    if (st === 'web_url' || st === 'url') {
      if (!isValidUrl(s.content.url || '')) errors.push('सही http(s) URL डालें');
    } else if (st === 'paste_html') {
      if (!cf['index.html']) errors.push('HTML पेस्ट करें');
    } else if (st === 'html_file') {
      if (!cf['index.html'] && !Object.keys(cf).length) errors.push('HTML फ़ाइल चुनें');
    } else if (st === 'project_folder' || st === 'website_zip') {
      if (!Object.keys(cf).length) errors.push('प्रोजेक्ट फ़ोल्डर/ZIP चुनें');
    } else if (st === 'pdf_document') {
      if (!s.pdfFile && !cf['file.pdf']) errors.push('PDF चुनें');
    }
  }

  if (num === 5) {
    if (s.icon.sourceDataUrl && !s.icon.cropped) {
      errors.push('आइकन क्रॉप करके Apply दबाएँ');
    }
  }

  if (num === 8) {
    if (s.signing.mode === 'custom') {
      if (!s.signing.keystore_data_url) errors.push('Keystore फ़ाइल (.jks/.p12) चुनें');
      if (!s.signing.alias) errors.push('Alias खाली है');
      if (!s.signing.store_password) errors.push('Store Password खाली है');
      if (!s.signing.key_password) errors.push('Key Password खाली है');
    }
  }

  return errors;
}
