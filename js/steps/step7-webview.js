import { h, field, toggle, selectInput } from '../core/dom.js';
import { getState, setPath } from '../core/state.js';

export default {
  num: 7,
  title: 'WebView',
  render(root) {
    const s = getState();

    const card1 = h('div', { class: 'card' }, h('h2', {}, 'Navigation & Experience'));
    card1.appendChild(toggle('Back button history navigation',
      'Navigate back in web history on back button press',
      s.navigation.back_history_navigation,
      v => setPath('navigation.back_history_navigation', v)
    ));
    card1.appendChild(toggle('Exit confirmation dialog',
      'Show a confirmation popup before closing the app',
      s.navigation.exit_confirmation_dialog,
      v => setPath('navigation.exit_confirmation_dialog', v)
    ));

    if (s.navigation.exit_confirmation_dialog) {
      card1.appendChild(field('Dialog Title',
        h('input', { type: 'text', value: s.navigation.exit_title, onInput: e => setPath('navigation.exit_title', e.target.value) }), ''));
      card1.appendChild(h('div', { class: 'grid-2' },
        field('Yes Button', h('input', { type: 'text', value: s.navigation.exit_yes, onInput: e => setPath('navigation.exit_yes', e.target.value) }), ''),
        field('No Button', h('input', { type: 'text', value: s.navigation.exit_no, onInput: e => setPath('navigation.exit_no', e.target.value) }), '')
      ));
    }
    root.appendChild(card1);

    const card2 = h('div', { class: 'card' }, h('h2', {}, 'Sound & background'));
    card2.appendChild(toggle('Pause sound in the background',
      'Sound and video stop when the app leaves the screen and continue on return.',
      s.background.pause_sound_in_background,
      v => setPath('background.pause_sound_in_background', v)
    ));
    card2.appendChild(toggle('Keep running in the background',
      'The app stays alive off screen with a permanent notification, and uses more battery.',
      s.background.keep_running_in_background,
      v => setPath('background.keep_running_in_background', v)
    ));
    if (s.background.keep_running_in_background) {
      card2.appendChild(field('Service type',
        selectInput([['specialUse', 'Special use']], s.background.service_type || 'specialUse', v => setPath('background.service_type', v)),
        'Shell manifest Special Use के लिए तैयार है'
      ));
    }
    root.appendChild(card2);
  }
};
