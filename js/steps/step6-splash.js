import { h, field, toggle } from '../core/dom.js';
import { getState, setPath } from '../core/state.js';
import { fileToDataURL } from '../core/ui-utils.js';

export default {
  num: 6,
  title: 'Splash',
  render(root) {
    const s = getState();
    const card = h('div', { class: 'card' }, h('h2', {}, 'Splash Screen'));

    card.appendChild(toggle('Enable splash screen',
      'Shows your logo and loading animation when the app opens',
      s.splash.enabled,
      v => setPath('splash.enabled', v)
    ));

    if (!s.splash.enabled) {
      card.appendChild(h('div', { class: 'info-banner' }, 'Splash screen is disabled. The app will launch directly into main content.'));
    } else {
      const fileInput = h('input', { type: 'file', accept: 'image/*', onChange: async e => {
        const f = e.target.files[0];
        if (!f) return;
        const dataUrl = await fileToDataURL(f);
        setPath('splash.logoDataUrl', dataUrl);
        root.replaceChildren(); this.render(root);
      } });
      card.appendChild(field('Splash Logo (optional)', fileInput, 'न दें तो ऐप आइकन दिखेगा'));

      const dur = h('input', { type: 'number', min: 500, max: 10000, step: 100, value: s.splash.duration_ms, onInput: e => setPath('splash.duration_ms', Number(e.target.value) || 1500) });
      card.appendChild(field('Duration (ms)', dur, 'स्प्लैश कितनी देर दिखे (1000–3000 ठीक है)'));

      if (s.splash.logoDataUrl) {
        const preview = h('img', { src: s.splash.logoDataUrl, class: 'splash-preview-img' });
        card.appendChild(h('div', { class: 'field-label' }, 'Preview'));
        card.appendChild(preview);
      }
    }

    root.appendChild(card);
  }
};
