import { h, clear } from '../core/dom.js';
import { getState } from '../core/state.js';
import { validateStep } from '../core/validation.js';
import { toast, downloadBlob, formatBytes } from '../core/ui-utils.js';

let building = false;

export default {
  num: 10,
  title: 'Build',
  render(root) {
    const card = h('div', { class: 'card' }, h('h2', {}, 'Build APK'));
    card.appendChild(h('div', { class: 'field-help' }, 'अब नीचे Start Build दबाएँ। पूरी प्रक्रिया आपके ब्राउज़र में होगी—कोई डेटा सर्वर पर नहीं जाता।'));
    const progress = h('div', { class: 'build-progress' }, h('div', { class: 'build-progress-fill' }));
    const logBox = h('pre', { class: 'build-log' }, 'Waiting for build...');
    const startBtn = h('button', { class: 'btn btn-primary', onClick: () => startBuild() }, 'Start Build');
    card.append(progress, startBtn, logBox);
    root.appendChild(card);

    window.__buildUI = { progress, logBox, startBtn };
  },
  validate() { return []; },
  onNext() { startBuild(); }
};

async function startBuild() {
  if (building) return;
  const errors = [1, 2, 8].flatMap(validateStep);
  if (errors.length) { toast(errors[0]); return; }
  building = true;
  const ui = window.__buildUI;
  const { progress, logBox, startBtn } = ui || {};
  if (startBtn) startBtn.disabled = true;
  if (logBox) clearLog(logBox);
  log(logBox, 'Starting build...');
  setProgress(progress, 2);

  try {
    const mod = await import('../build/build-pipeline.js');
    await mod.runBuild({
      onProgress: (p, msg) => { setProgress(progress, p); if (msg) log(logBox, `[${p}%] ${msg}`); },
      onLog: msg => log(logBox, msg),
      onDone: ({ blob, filename }) => {
        setProgress(progress, 100);
        log(logBox, `Done: ${filename} (${formatBytes(blob.size)})`);
        downloadBlob(blob, filename);
        toast('APK तैयार! डाउनलोड शुरू हो गया।');
        building = false;
        if (startBtn) startBtn.disabled = false;
      }
    });
  } catch (e) {
    console.error(e);
    log(logBox, 'ERROR: ' + (e && e.message ? e.message : String(e)));
    toast('Build failed: ' + (e && e.message ? e.message : e));
    building = false;
    if (startBtn) startBtn.disabled = false;
  }
}

function clearLog(el) { el.textContent = ''; }
function log(el, msg) {
  if (!el) return;
  const line = document.createElement('div');
  line.textContent = msg;
  el.appendChild(line);
  el.scrollTop = el.scrollHeight;
}
function setProgress(el, p) {
  if (el && el.firstChild) el.firstChild.style.width = `${Math.max(0, Math.min(100, p))}%`;
}
