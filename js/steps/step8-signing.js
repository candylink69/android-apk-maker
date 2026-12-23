import { h, field } from '../core/dom.js';
import { getState, setPath } from '../core/state.js';
import { fileToDataURL } from '../core/ui-utils.js';
import { validateStep } from '../core/validation.js';

export default {
  num: 8,
  title: 'Signing',
  render(root) {
    const s = getState();
    const card = h('div', { class: 'card' }, h('h2', {}, 'APK Signing (Keystore)'));

    card.appendChild(h('div', { class: 'field-help' },
      'APK को डिजिटल मुहर (signature) चाहिए होती है। Auto mode में ब्राउज़र खुद key बनाकर साइन करेगा (सबसे आसान)। Custom में अपनी .jks/.p12 फ़ाइल दे सकते हैं।'));

    const seg = h('div', { class: 'segmented' });
    for (const [v, label] of [['auto', 'Auto-generate key'], ['custom', 'Use my keystore']]) {
      seg.appendChild(h('button', {
        class: 'seg-btn' + (s.signing.mode === v ? ' active' : ''),
        onClick: () => { setPath('signing.mode', v); root.replaceChildren(); this.render(root); }
      }, label));
    }
    card.appendChild(seg);

    if (s.signing.mode === 'custom') {
      const fileInput = h('input', { type: 'file', accept: '.jks,.keystore,.p12,.pfx', onChange: async e => {
        const f = e.target.files[0];
        if (!f) return;
        setPath('signing.keystore_name', f.name);
        setPath('signing.keystore_data_url', await fileToDataURL(f));
        info.textContent = 'Loaded: ' + f.name;
      } });
      const info = h('div', { class: 'field-help' }, s.signing.keystore_name ? 'Loaded: ' + s.signing.keystore_name : '');
      card.appendChild(field('Keystore file', fileInput, ''));
      card.appendChild(info);

      card.appendChild(field('Alias', h('input', { type: 'text', value: s.signing.alias, onInput: e => setPath('signing.alias', e.target.value) }), ''));
      card.appendChild(field('Store Password', h('input', { type: 'password', value: s.signing.store_password, onInput: e => setPath('signing.store_password', e.target.value) }), ''));
      card.appendChild(field('Key Password', h('input', { type: 'password', value: s.signing.key_password, onInput: e => setPath('signing.key_password', e.target.value) }), ''));
    } else {
      card.appendChild(h('div', { class: 'info-banner' },
        'Auto mode: ब्राउज़र में RSA key जनरेट होगी और APK v2 सिग्नेचर से साइन होगी। इसे संभालकर रखें (भविष्य के अपडेट के लिए)।'));
    }

    root.appendChild(card);
  },
  validate() { return validateStep(8); }
};
