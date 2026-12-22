import { h } from '../core/dom.js';
import { getState } from '../core/state.js';
import { buildContentPlan } from '../content/content-builder.js';

const HIGH_RISK = [
  'android.permission.ACCESS_BACKGROUND_LOCATION',
  'android.permission.REQUEST_INSTALL_PACKAGES',
  'android.permission.SEND_SMS',
  'android.permission.READ_SMS',
  'android.permission.RECEIVE_SMS',
  'android.permission.MANAGE_EXTERNAL_STORAGE',
  'android.permission.REQUEST_IGNORE_BATTERY_OPTIMIZATIONS'
];

export default {
  num: 9,
  title: 'Review',
  render(root) {
    const s = getState();
    const plan = buildContentPlan(s);
    const card = h('div', { class: 'card' }, h('h2', {}, 'Review & Warnings'));

    const warnings = [];
    if ((s.app.package_name || '') === 'com.webapp.shell' || !s.app.package_name) {
      warnings.push('Package name खाली या shell के समान है—यूनिक पैकेज नाम रखें, वरना दो ऐप conflict करेंगे।');
    }
    const perms = s.permissions.manifest_permissions || [];
    for (const p of perms) {
      if (HIGH_RISK.includes(p)) warnings.push('High-risk permission चुनी है: ' + p);
    }
    if (perms.includes('android.permission.CAMERA') || perms.includes('android.permission.RECORD_AUDIO')) {
      warnings.push('Camera/Microphone चुना है, लेकिन shell में WebView का onPermissionRequest हैंडलर अभी नहीं है—HTML पेज से कैमरा/माइक शायद काम न करे।');
    }
    if (s.content.source_type === 'web_url' || s.content.source_type === 'url') {
      warnings.push('Web URL मोड में बाहरी वेबसाइट window.AndroidAPI कॉल कर सकती है—भरोसेमंद URL ही दें।');
    }
    if (s.content.source_type === 'pdf_document') {
      warnings.push('PDF व्यूअर pdf.js CDN से लोड होता है—ऐप में इंटरनेट चाहिए होगा।');
    }
    if (s.signing.mode === 'auto') {
      warnings.push('Auto signing key ब्राउज़र में बनेगी—इसे सुरक्षित रखें, भविष्य के अपडेट के लिए ज़रूरी है।');
    }

    if (warnings.length) {
      const ul = h('ul', { class: 'warning-list' });
      for (const w of warnings) ul.appendChild(h('li', {}, w));
      card.appendChild(h('div', { class: 'field-label' }, 'Warnings'));
      card.appendChild(ul);
    }

    const summary = {
      app: s.app,
      content: { ...plan.contentConfig, files: Object.keys(plan.files).slice(0, 20), fileCount: Object.keys(plan.files).length },
      display: s.display,
      colors: s.colors,
      permissions: s.permissions,
      icon: { sourceName: s.icon.sourceName, hasCropped: !!s.icon.cropped, background_type: s.icon.background_type, background_color: s.icon.background_color },
      splash: { enabled: s.splash.enabled, duration_ms: s.splash.duration_ms, hasLogo: !!s.splash.logoDataUrl },
      navigation: s.navigation,
      background: s.background,
      signing: { mode: s.signing.mode, alias: s.signing.alias, keystore_name: s.signing.keystore_name }
    };

    const pre = h('pre', { class: 'summary-pre' }, JSON.stringify(summary, null, 2));
    card.appendChild(h('div', { class: 'field-label' }, 'Final Settings'));
    card.appendChild(pre);
    root.appendChild(card);
  }
};
