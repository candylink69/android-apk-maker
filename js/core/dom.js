export function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  setProps(el, props || {});
  append(el, children);
  return el;
}
function setProps(el, props) {
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k === 'dataset') Object.assign(el.dataset, v);
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (['checked','disabled','selected','multiple','indeterminate'].includes(k)) el[k] = !!v;
    else if (k === 'value') el.value = v;
    else el.setAttribute(k, v);
  }
}
function append(el, kids) {
  for (const c of kids.flat(Infinity)) {
    if (c == null || c === false) continue;
    el.appendChild(c instanceof Node ? c : document.createTextNode(String(c)));
  }
}
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
export const clear = (el) => el.replaceChildren();
export const on = (el, ev, fn, opts) => {
  el.addEventListener(ev, fn, opts);
  return () => el.removeEventListener(ev, fn, opts);
};
export function field(label, control, help) {
  return h('label', { class: 'field' },
    h('span', { class: 'field-label' }, label),
    control,
    help ? h('span', { class: 'field-help' }, help) : null
  );
}
export function toggle(title, help, checked, onChange) {
  return h('label', { class: 'toggle-row' },
    h('input', { type: 'checkbox', checked: !!checked, onChange: e => onChange(e.target.checked) }),
    h('span', { class: 'toggle-text' },
      h('span', { class: 'toggle-title' }, title),
      help ? h('span', { class: 'field-help' }, help) : null
    )
  );
}
export function selectInput(options, value, onChange) {
  const sel = h('select', { onChange: e => onChange(e.target.value) });
  for (const opt of options) {
    const [v, label] = Array.isArray(opt) ? opt : [opt, opt];
    sel.appendChild(h('option', { value: v, selected: v === value }, label));
  }
  return sel;
}
