import { h, field } from '../core/dom.js';
import { getState, setPath } from '../core/state.js';
import { validateStep } from '../core/validation.js';

export default {
  num: 1,
  title: 'Info',
  render(root) {
    const s = getState();
    const card = h('div', { class: 'card' }, h('h2', {}, 'App Information'));

    const txt = (label, key, help, type = 'text') => {
      const val = key.split('.').reduce((o, k) => (o == null ? undefined : o[k]), s);
      const input = h('input', {
        type,
        value: val ?? '',
        onInput: e => {
          let v = e.target.value;
          if (type === 'number') v = v === '' ? '' : Number(v);
          setPath(key, v);
        }
      });
      return field(label, input, help);
    };

    const auto = h('input', {
      type: 'checkbox',
      checked: !!s.app.auto_increment_version_code,
      onChange: e => setPath('app.auto_increment_version_code', e.target.checked)
    });
    const autoRow = h('label', { class: 'toggle-row' },
      auto,
      h('span', { class: 'toggle-text' },
        h('span', { class: 'toggle-title' }, 'Auto-increment version code'),
        h('span', { class: 'field-help' }, 'Automatically increase version code on each build')
      )
    );

    card.append(
      txt('App Name', 'app.app_name', 'This is what users will see under your app icon.'),
      txt('Package Name', 'app.package_name', 'A unique ID like com.yourname.yourapp. Use only lowercase letters and dots.'),
      h('div', { class: 'grid-2' },
        txt('Version Code', 'app.version_code', 'A number. Increase this for every update (e.g. 1, 2, 3...).', 'number'),
        txt('Version Name', 'app.version_name', 'The version users see (e.g. 1.0, 1.1, 2.0).')
      ),
      autoRow,
      h('div', { class: 'grid-2' },
        txt('Min SDK', 'app.min_sdk', 'The oldest Android version (API level) supported.', 'number'),
        txt('Target SDK', 'app.target_sdk', 'The Android version the app targets.', 'number')
      )
    );
    root.appendChild(card);
  },
  validate() { return validateStep(1); }
};
