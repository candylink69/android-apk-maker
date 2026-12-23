import { h, field, clear } from '../core/dom.js';
import { getState, setPath } from '../core/state.js';
import { fileToDataURL, toast } from '../core/ui-utils.js';
import { validateStep } from '../core/validation.js';

const DISPLAY = 300;
const MIPMAPS = { mdpi: 48, hdpi: 72, xhdpi: 96, xxhdpi: 144, xxxhdpi: 192 };

let img = null, zoom = 1, offX = 0, offY = 0;
let canvasEl = null;

export default {
  num: 5,
  title: 'Icon',
  render(root) {
    const card = h('div', { class: 'card' }, h('h2', {}, 'App Icon'));
    card.appendChild(h('div', { class: 'field-help' }, 'Choose a square image. This will be your app\'s icon on the phone.'));

    const pickWrap = h('div', { class: 'icon-pick-row' });
    const previewBox = h('div', { class: 'icon-preview-box' });
    const pickInput = h('input', { type: 'file', accept: 'image/*', onChange: async e => {
      const f = e.target.files[0];
      if (!f) return;
      const dataUrl = await fileToDataURL(f);
      setPath('icon.sourceDataUrl', dataUrl);
      setPath('icon.sourceName', f.name);
      setPath('icon.cropped', null);
      loadImage(dataUrl);
    } });
    pickWrap.append(previewBox, h('label', { class: 'btn btn-secondary' }, 'Pick from Gallery', pickInput));
    card.appendChild(pickWrap);

    const nameInfo = h('div', { class: 'field-help' }, getState().icon.sourceName ? 'Selected: ' + getState().icon.sourceName : '');
    card.appendChild(nameInfo);

    const cropperWrap = h('div', { class: 'cropper-wrap' });
    card.appendChild(cropperWrap);

    const bgLabel = h('div', { class: 'field-label' }, 'Background');
    card.appendChild(bgLabel);
    card.appendChild(h('div', { class: 'field-help' }, 'Shows behind the icon and through its see-through areas.'));

    const bgColors = ['#2196F3', '#121212', '#ffffff', '#7C4DFF', '#009688', '#D32F2F', '#FF6D00', '#FFC107', '#EC407A'];
    const sw = h('div', { class: 'swatches' });
    for (const c of bgColors) {
      sw.appendChild(h('button', {
        class: 'swatch' + (getState().icon.background_color === c ? ' active' : ''),
        style: { background: c },
        onClick: () => { setPath('icon.background_color', c); setPath('icon.background_type', 'custom'); setPath('icon.cropped', null); root.replaceChildren(); this.render(root); }
      }));
    }
    card.appendChild(sw);

    const bgTypeRow = h('div', { class: 'segmented' });
    for (const [v, label] of [['automatic', 'Automatic'], ['transparent', 'Transparent'], ['custom', 'Custom']]) {
      bgTypeRow.appendChild(h('button', {
        class: 'seg-btn' + (getState().icon.background_type === v ? ' active' : ''),
        onClick: () => { setPath('icon.background_type', v); setPath('icon.cropped', null); root.replaceChildren(); this.render(root); }
      }, label));
    }
    card.appendChild(bgTypeRow);

    root.appendChild(card);

    if (getState().icon.sourceDataUrl) {
      loadImage(getState().icon.sourceDataUrl, cropperWrap);
    } else if (getState().icon.cropped) {
      const done = h('div', { class: 'field-help' }, 'क्रॉप किया हुआ आइकन तैयार है (दोबारा बदलने के लिए ऊपर से इमेज चुनें)');
      cropperWrap.appendChild(done);
    }
  },
  validate() { return validateStep(5); }
};

function loadImage(dataUrl, wrap) {
  img = new Image();
  img.onload = () => {
    zoom = 1; offX = 0; offY = 0;
    const w = wrap || document.querySelector('.cropper-wrap');
    if (!w) return;
    buildCropper(w);
  };
  img.src = dataUrl;
}

function buildCropper(wrap) {
  clear(wrap);
  canvasEl = h('canvas', { class: 'crop-canvas', width: DISPLAY, height: DISPLAY });
  const zoomInput = h('input', { type: 'range', min: '1', max: '3', step: '0.01', value: String(zoom), onInput: e => { zoom = Number(e.target.value); draw(); } });
  const applyBtn = h('button', { class: 'btn btn-primary', onClick: () => applyCrop() }, 'Apply Crop');
  const resetBtn = h('button', { class: 'btn btn-ghost', onClick: () => { zoom = 1; offX = 0; offY = 0; zoomInput.value = '1'; draw(); } }, 'Reset');

  wrap.append(canvasEl, h('div', { class: 'crop-controls' }, zoomInput, resetBtn, applyBtn));
  setupDrag(canvasEl);
  draw();
}

function setupDrag(canvas) {
  let dragging = false, lastX = 0, lastY = 0;
  canvas.addEventListener('pointerdown', e => {
    dragging = true; lastX = e.clientX; lastY = e.clientY;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', e => {
    if (!dragging) return;
    const k = canvas.width / canvas.getBoundingClientRect().width;
    offX += (e.clientX - lastX) * k;
    offY += (e.clientY - lastY) * k;
    lastX = e.clientX; lastY = e.clientY;
    draw();
  });
  const end = e => { dragging = false; };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
}

function draw() {
  if (!img || !canvasEl) return;
  const ctx = canvasEl.getContext('2d');
  const S = DISPLAY;
  ctx.clearRect(0, 0, S, S);
  const base = Math.max(S / img.width, S / img.height);
  const scale = base * zoom;
  const dw = img.width * scale, dh = img.height * scale;
  let dx = (S - dw) / 2 + offX;
  let dy = (S - dh) / 2 + offY;
  dx = Math.min(0, Math.max(S - dw, dx));
  dy = Math.min(0, Math.max(S - dh, dy));
  offX = dx - (S - dw) / 2;
  offY = dy - (S - dh) / 2;
  ctx.drawImage(img, dx, dy, dw, dh);
}

function renderToCanvas(size) {
  const c = document.createElement('canvas');
  c.width = size; c.height = size;
  const ctx = c.getContext('2d');
  const { background_type, background_color } = getState().icon;
  if (background_type === 'custom') {
    ctx.fillStyle = background_color;
    ctx.fillRect(0, 0, size, size);
  }
  const ratio = size / DISPLAY;
  const base = Math.max(DISPLAY / img.width, DISPLAY / img.height);
  const scale = base * zoom;
  const dw = img.width * scale * ratio;
  const dh = img.height * scale * ratio;
  const dx = ((DISPLAY - img.width * scale) / 2 + offX) * ratio;
  const dy = ((DISPLAY - img.height * scale) / 2 + offY) * ratio;
  ctx.drawImage(img, dx, dy, dw, dh);
  return c;
}

function applyCrop() {
  if (!img) return;
  const cropped = {};
  for (const [name, size] of Object.entries(MIPMAPS)) {
    cropped[name] = renderToCanvas(size).toDataURL('image/png');
  }
  setPath('icon.cropped', cropped);
  const box = document.querySelector('.icon-preview-box');
  if (box) {
    box.classList.add('has-image');
    box.style.backgroundImage = `url(${cropped.xxxhdpi})`;
    box.style.backgroundSize = 'cover';
  }
  toast('आइकन तैयार (सभी साइज़)');
}
