import { h, clear } from './dom.js';
import { getState, setPath } from './state.js';
import { saveDraft } from './storage.js';
import { toast } from './ui-utils.js';
import step1 from '../steps/step1-info.js';
import step2 from '../steps/step2-content.js';
import step3 from '../steps/step3-display.js';
import step4 from '../steps/step4-permissions.js';
import step5 from '../steps/step5-icon.js';
import step6 from '../steps/step6-splash.js';
import step7 from '../steps/step7-webview.js';
import step8 from '../steps/step8-signing.js';
import step9 from '../steps/step9-review.js';
import step10 from '../steps/step10-build.js';

const STEPS = [step1, step2, step3, step4, step5, step6, step7, step8, step9, step10];

let rootEl, bodyEl, backBtn, nextBtn, titleEl, pctEl, progressFill;

export function initStepManager(root) {
  rootEl = root;
  rootEl.innerHTML = '';

  titleEl = h('div', { class: 'wizard-title' });
  pctEl = h('div', { class: 'wizard-pct' });
  progressFill = h('div', { class: 'wizard-progress-fill' });

  const header = h('div', { class: 'wizard-header' },
    h('div', { class: 'wizard-top' }, titleEl, pctEl),
    h('div', { class: 'wizard-progress' }, progressFill)
  );

  bodyEl = h('div', { class: 'wizard-body' });
  backBtn = h('button', { class: 'btn btn-outline', onClick: goBack }, 'Back');
  nextBtn = h('button', { class: 'btn btn-primary', onClick: goNext }, 'Next');
  const footer = h('div', { class: 'wizard-footer' }, backBtn, nextBtn);

  rootEl.appendChild(header);
  rootEl.appendChild(bodyEl);
  rootEl.appendChild(footer);

  renderCurrent();
}

function currentStep() {
  return Math.min(10, Math.max(1, Number(getState().meta.step) || 1));
}

function renderCurrent() {
  const step = currentStep();
  const mod = STEPS[step - 1];
  clear(bodyEl);
  try {
    mod.render(bodyEl, {});
  } catch (e) {
    console.error(e);
    bodyEl.appendChild(h('div', { class: 'card' }, 'Render error: ' + e.message));
  }
  titleEl.textContent = `Step ${step} / 10 · ${mod.title}`;
  pctEl.textContent = `${step * 10}%`;
  progressFill.style.width = `${step * 10}%`;
  backBtn.disabled = step === 1;
  nextBtn.textContent = step === 10 ? 'Start Build' : 'Next';
}

function goNext() {
  const step = currentStep();
  const mod = STEPS[step - 1];
  try { if (mod.collect) mod.collect(bodyEl); } catch (e) { console.error(e); }
  const errors = mod.validate ? mod.validate() : [];
  if (errors && errors.length) {
    toast(errors[0]);
    return;
  }
  if (step === 10) {
    if (mod.onNext) mod.onNext(bodyEl);
    return;
  }
  setPath('meta.step', step + 1);
  saveDraft();
  renderCurrent();
  window.scrollTo(0, 0);
}

function goBack() {
  const step = currentStep();
  if (step <= 1) return;
  setPath('meta.step', step - 1);
  saveDraft();
  renderCurrent();
  window.scrollTo(0, 0);
}
