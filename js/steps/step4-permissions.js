import { h, clear, toggle } from '../core/dom.js';
import { getState, setPath } from '../core/state.js';
import { toast } from '../core/ui-utils.js';
import { validateStep } from '../core/validation.js';

let catalogCache = null;

async function loadCatalog() {
  if (catalogCache) return catalogCache;
  try {
    const res = await fetch('./data/permissions-catalog.json');
    if (!res.ok) throw new Error('catalog fetch failed');
    catalogCache = await res.json();
  } catch (_) {
    catalogCache = [
      { label: 'Internet', api: 'android.permission.INTERNET', category: 'Network', desc: 'Open network sockets.' },
      { label: 'Local Network', api: 'android.permission.ACCESS_NETWORK_STATE', category: 'Network', dialog: true, desc: 'Reach devices on local network.' },
      { label: 'Precise Location', api: 'android.permission.ACCESS_FINE_LOCATION', category: 'Location', dialog: true, runtime: true, desc: 'Precise location access' },
      { label: 'Approximate Location', api: 'android.permission.ACCESS_COARSE_LOCATION', category: 'Location', dialog: true, runtime: true, desc: 'Approximate location access' },
      { label: 'Camera', api: 'android.permission.CAMERA', category: 'Camera & media', dialog: true, runtime: true, desc: 'Take pictures and record video.' },
      { label: 'Record Audio', api: 'android.permission.RECORD_AUDIO', category: 'Camera & media', dialog: true, runtime: true, desc: 'Record audio.' },
      { label: 'Notifications', api: 'android.permission.POST_NOTIFICATIONS', category: 'Notifications', dialog: true, runtime: true, desc: 'Show notifications on Android 13+.' }
    ];
  }
  return catalogCache;
}

function scanContentKeywords(catalog) {
  const s = getState();
  const cf = s.contentFiles || {};
  let text = '';
  const keys = Object.keys(cf).slice(0, 10);
  for (const k of keys) {
    try {
      const dec = new TextDecoder().decode(cf[k].slice(0, 50000));
      text += '\n' + dec;
    } catch (_) {}
    if (text.length > 250000) break;
  }
  if (s.content.url) text += '\n' + s.content.url;
  text = text.toLowerCase();
  const found = new Set();
  for (const e of catalog) {
    const kws = e.kw || [];
    for (const kw of kws) {
      if (kw && text.includes(String(kw).toLowerCase())) { found.add(e.api); break; }
    }
  }
  return found;
}

export default {
  num: 4,
  title: 'Permissions',
  render(root) {
    const card = h('div', { class: 'card' }, h('h2', {}, 'Permissions'));
    card.appendChild(h('div', { class: 'field-help' }, 'Only select what your app needs. More permissions = less user trust.'));
    card.appendChild(toggle('Ask permissions at launch',
      'Off (recommended): asked only when needed.',
      getState().permissions.ask_at_launch,
      v => setPath('permissions.ask_at_launch', v)
    ));
    const loading = h('div', { class: 'field-help' }, 'Loading permissions...');
    card.appendChild(loading);
    root.appendChild(card);

    loadCatalog().then(catalog => {
      loading.remove();
      buildUI(card, catalog);
    });
  },
  validate() { return validateStep(4); }
};

function buildUI(card, catalog) {
  let filter = 'all';
  let query = '';
  let expanded = new Set();
  let foundInCode = scanContentKeywords(catalog);

  const search = h('input', { type: 'search', placeholder: 'Search: name, API or keyword', onInput: e => { query = e.target.value.trim().toLowerCase(); refresh(); } });
  const filterRow = h('div', { class: 'chip-row' });
  const filters = [['all', 'All'], ['selected', 'Selected'], ['found', 'Found in code'], ['high', 'High']];
  for (const [v, label] of filters) {
    filterRow.appendChild(h('button', {
      class: 'chip' + (v === 'all' ? ' active' : ''),
      onClick: e => {
        filter = v;
        [...filterRow.children].forEach(b => b.classList.remove('active'));
        e.currentTarget.classList.add('active');
        refresh();
      }
    }, label));
  }

  const selectedBox = h('div', { class: 'perm-selected' });
  const catsBox = h('div', { class: 'perm-cats' });

  card.append(search, filterRow, h('div', { class: 'field-label' }, 'Selected'), selectedBox, catsBox);

  function currentSelectedSet() {
    return new Set(getState().permissions.manifest_permissions || []);
  }

  function togglePerm(entry, checked) {
    const s = getState();
    const sel = new Set(s.permissions.manifest_permissions || []);
    if (checked) sel.add(entry.api); else sel.delete(entry.api);

    const runtime = [];
    const overrides = { ...(s.permissions.max_sdk_overrides || {}) };
    for (const e of catalog) {
      if (!sel.has(e.api)) {
        if (e.maxSdk) delete overrides[e.api];
        continue;
      }
      if (e.runtime) runtime.push(e.api);
      if (e.maxSdk) overrides[e.api] = e.maxSdk;
    }
    setPath('permissions.manifest_permissions', [...sel]);
    setPath('permissions.runtime_permissions', runtime);
    setPath('permissions.max_sdk_overrides', overrides);
    refresh();
  }

  function matches(entry) {
    if (query) {
      const hay = (entry.label + ' ' + entry.api + ' ' + (entry.desc || '') + ' ' + (entry.kw || []).join(' ')).toLowerCase();
      if (!hay.includes(query)) return false;
    }
    if (filter === 'selected') return currentSelectedSet().has(entry.api);
    if (filter === 'found') return foundInCode.has(entry.api);
    if (filter === 'high') return !!entry.highRisk;
    return true;
  }

  function refresh() {
    const sel = currentSelectedSet();

    // Selected list
    clear(selectedBox);
    const selectedEntries = catalog.filter(e => sel.has(e.api));
    if (!selectedEntries.length) selectedBox.appendChild(h('div', { class: 'field-help' }, 'कोई परमिशन नहीं चुनी'));
    for (const e of selectedEntries) {
      selectedBox.appendChild(permRow(e, true, sel, catalog, togglePerm));
    }

    // Categories
    clear(catsBox);
    const cats = {};
    for (const e of catalog) {
      if (!cats[e.category]) cats[e.category] = [];
      cats[e.category].push(e);
    }
    for (const [cat, entries] of Object.entries(cats)) {
      const visible = entries.filter(matches);
      if (filter !== 'all' && visible.length === 0 && !expanded.has(cat)) continue;
      const selectedCount = entries.filter(e => sel.has(e.api)).length;
      const header = h('div', {
        class: 'perm-cat-head',
        onClick: () => { if (expanded.has(cat)) expanded.delete(cat); else expanded.add(cat); refresh(); }
      },
        h('span', {}, `${cat} · ${selectedCount}/${entries.length}`),
        h('span', { class: 'chev' }, expanded.has(cat) ? '⌃' : '⌄')
      );
      catsBox.appendChild(header);
      if (expanded.has(cat)) {
        const inner = h('div', { class: 'perm-cat-body' });
        const list = (filter === 'all' && !query) ? entries : visible;
        for (const e of list) inner.appendChild(permRow(e, sel.has(e.api), sel, catalog, togglePerm));
        catsBox.appendChild(inner);
      }
    }
  }

  refresh();
}

function permRow(entry, checked, sel, catalog, togglePerm) {
  const cb = h('input', {
    type: 'checkbox',
    checked,
    onChange: e => togglePerm(entry, e.target.checked)
  });
  const title = h('div', { class: 'perm-title' }, entry.label,
    entry.dialog ? h('span', { class: 'badge' }, 'Dialog') : null
  );
  const desc = h('div', { class: 'field-help' }, entry.desc || '');
  const info = h('button', { class: 'info-btn', onClick: e => { e.preventDefault(); toast(entry.api); } }, 'ⓘ');
  return h('label', { class: 'perm-row' },
    cb,
    h('div', { class: 'perm-main' }, title, desc),
    info
  );
}
