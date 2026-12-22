import { h } from './dom.js';

export function toast(message, ms = 2600) {
  let box = document.getElementById('toastBox');
  if (!box) {
    box = h('div', { id: 'toastBox', class: 'toast-box' });
    document.body.appendChild(box);
  }
  const item = h('div', { class: 'toast' }, message);
  box.appendChild(item);
  setTimeout(() => { item.classList.add('hide'); setTimeout(() => item.remove(), 300); }, ms);
}

export function modal({ title, body, actions = [] }) {
  const overlay = h('div', { class: 'modal-overlay' });
  const box = h('div', { class: 'modal-box' });
  const close = () => overlay.remove();
  box.appendChild(h('div', { class: 'modal-head' }, title || ''));
  const content = h('div', { class: 'modal-body' });
  if (body instanceof Node) content.appendChild(body); else content.innerHTML = body || '';
  box.appendChild(content);
  const foot = h('div', { class: 'modal-foot' });
  for (const a of actions) {
    foot.appendChild(h('button', {
      class: 'btn ' + (a.primary ? 'btn-primary' : 'btn-ghost'),
      onClick: async () => {
        const keep = a.onClick ? await a.onClick() : false;
        if (!keep) close();
      }
    }, a.label));
  }
  if (!actions.length) foot.appendChild(h('button', { class: 'btn btn-primary', onClick: close }, 'OK'));
  box.appendChild(foot);
  overlay.appendChild(box);
  overlay.addEventListener('click', e => { if (e.target === overlay) close(); });
  document.body.appendChild(overlay);
  return { close };
}

export function confirmDialog(title, message) {
  return new Promise(resolve => {
    modal({
      title,
      body: h('p', {}, message),
      actions: [
        { label: 'Cancel', onClick: () => { resolve(false); } },
        { label: 'OK', primary: true, onClick: () => { resolve(true); } }
      ]
    });
  });
}

export function fileToDataURL(file) {
  return new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => resolve(fr.result);
    fr.onerror = () => reject(fr.error);
    fr.readAsDataURL(file);
  });
}

export function dataUrlToUint8(dataUrl) {
  const base64 = dataUrl.split(',')[1] || '';
  const bin = atob(base64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export function readFileBytes(file) {
  return file.arrayBuffer().then(ab => new Uint8Array(ab));
}

export function readFileText(file) {
  return file.text();
}

export function downloadBlob(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = h('a', { href: url, download: name });
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 1500);
}

export function debounce(fn, ms = 200) {
  let t;
  return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
}

export function formatBytes(n) {
  if (!n && n !== 0) return '';
  if (n < 1024) return n + ' B';
  if (n < 1024 * 1024) return (n / 1024).toFixed(1) + ' KB';
  return (n / 1024 / 1024).toFixed(2) + ' MB';
}
