import { h, field, toggle, selectInput } from '../core/dom.js';
import { getState, setPath } from '../core/state.js';

function swatchRow(colors, current, onPick) {
  const row = h('div', { class: 'swatches' });
  for (const c of colors) {
    row.appendChild(h('button', {
      class: 'swatch' + (c.toLowerCase() === (current || '').toLowerCase() ? ' active' : ''),
      style: { background: c },
      onClick: () => onPick(c)
    }));
  }
  row.appendChild(h('label', { class: 'swatch add' },
    '+',
    h('input', {
      type: 'color',
      value: current || '#000000',
      onInput: e => onPick(e.target.value)
    })
  ));
  return row;
}

export default {
  num: 3,
  title: 'Display',
  render(root) {
    const s = getState();
    const card = h('div', { class: 'card' }, h('h2', {}, 'Display Settings'));

    card.appendChild(field('Orientation', selectInput(
      [['portrait', 'Portrait'], ['landscape', 'Landscape'], ['auto', 'Auto']],
      s.display.orientation,
      v => setPath('display.orientation', v)
    ), ''));

    card.appendChild(toggle('Show status bar', 'Keep the top system status bar visible', s.display.show_status_bar, v => setPath('display.show_status_bar', v)));
    card.appendChild(toggle('Show action bar', 'Keep the app title bar visible', s.display.show_action_bar, v => setPath('display.show_action_bar', v)));
    card.appendChild(toggle('Keep screen on', 'Prevent the screen from turning off', s.display.keep_screen_on, v => setPath('display.keep_screen_on', v)));
    card.appendChild(toggle('Show camera cutout', 'Allow content to extend into the camera notch or punch hole area', s.display.show_camera_cutout, v => setPath('display.show_camera_cutout', v)));
    card.appendChild(toggle('Desktop mode', 'Load web pages in desktop browser layout', s.display.desktop_mode, v => setPath('display.desktop_mode', v)));

    card.appendChild(h('div', { class: 'locked-row' },
      h('div', {}, h('div', { class: 'toggle-title' }, 'Show watermark'), h('div', { class: 'field-help' }, 'No watermark — free for everyone')),
      h('span', { class: 'lock-badge' }, 'Free')
    ));

    root.appendChild(card);

    const colorsCard = h('div', { class: 'card' }, h('h2', {}, 'Colors'));
    colorsCard.appendChild(h('div', { class: 'field-help' }, 'Choose the colors of your app.'));

    const themeWrap = h('div', { class: 'segmented' });
    const themes = [['automatic', 'Automatic'], ['night', 'Night'], ['day', 'Day']];
    for (const [v, label] of themes) {
      themeWrap.appendChild(h('button', {
        class: 'seg-btn' + (s.colors.website_theme === v ? ' active' : ''),
        onClick: e => {
          setPath('colors.website_theme', v);
          [...themeWrap.children].forEach(b => b.classList.remove('active'));
          e.currentTarget.classList.add('active');
        }
      }, label));
    }
    colorsCard.appendChild(h('div', { class: 'field-label' }, 'Website theme'));
    colorsCard.appendChild(themeWrap);

    colorsCard.appendChild(h('div', { class: 'field-label' }, 'Status and navigation bar color'));
    colorsCard.appendChild(h('div', { class: 'field-help' }, 'Both bars use the same color.'));
    colorsCard.appendChild(swatchRow(['#000000', '#ffffff', '#2196F3', '#607D8B', '#00E5C0'], s.colors.status_nav_bar_color, c => {
      setPath('colors.status_nav_bar_color', c);
      root.replaceChildren(); this.render(root);
    }));

    colorsCard.appendChild(h('div', { class: 'field-label' }, 'Loading background'));
    colorsCard.appendChild(h('div', { class: 'field-help' }, 'Shown while your page loads.'));
    colorsCard.appendChild(swatchRow(['#ffffff', '#000000', '#121212', '#1E1E1E'], s.colors.loading_background, c => {
      setPath('colors.loading_background', c);
      root.replaceChildren(); this.render(root);
    }));

    root.appendChild(colorsCard);
  }
};
