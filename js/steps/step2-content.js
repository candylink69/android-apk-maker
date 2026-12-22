import { h, field, clear, selectInput } from '../core/dom.js';
import { getState, setPath } from '../core/state.js';
import { toast, readFileBytes, readFileText } from '../core/ui-utils.js';
import { validateStep } from '../core/validation.js';
import { readFolderFiles, readZipFiles } from '../content/folder-reader.js';
import { packPastedHtml } from '../content/html-packer.js';
import { packPdf } from '../content/pdf-handler.js';
import { renderPreview } from '../content/live-preview.js';

const SOURCE_OPTIONS = [
  ['html_file', 'HTML File'],
  ['web_url', 'Web URL'],
  ['paste_html', 'Paste HTML'],
  ['project_folder', 'Project Folder'],
  ['website_zip', 'Website ZIP'],
  ['pdf_document', 'PDF document']
];

export default {
  num: 2,
  title: 'Content',
  render(root) {
    const s = getState();
    const card = h('div', { class: 'card' }, h('h2', {}, 'Content Source'));
    const dynamic = h('div', { class: 'dynamic-area' });
    const previewWrap = h('div', { class: 'preview-wrap' });
    const previewBtn = h('button', { class: 'btn btn-ghost', onClick: () => {
      if (!previewWrap.firstChild) {
        const iframe = h('iframe', { class: 'preview-frame', sandbox: 'allow-scripts allow-forms allow-same-origin' });
        previewWrap.appendChild(iframe);
        renderPreview(iframe);
      } else {
        renderPreview(previewWrap.firstChild);
      }
    } }, 'Load Preview');

    const sourceSelect = selectInput(SOURCE_OPTIONS, s.content.source_type, v => {
      setPath('content.source_type', v);
      buildDynamic();
    });

    card.append(
      field('Source Type', sourceSelect, ''),
      dynamic,
      h('div', { class: 'preview-actions' }, previewBtn),
      previewWrap
    );
    root.appendChild(card);

    function fileCountLabel(map) {
      const keys = Object.keys(map || {});
      if (!keys.length) return 'कोई फ़ाइल नहीं चुनी';
      return `${keys.length} फ़ाइलें: ` + keys.slice(0, 4).join(', ') + (keys.length > 4 ? '…' : '');
    }

    function buildDynamic() {
      clear(dynamic);
      const st = getState().content.source_type;

      if (st === 'web_url' || st === 'url') {
        const input = h('input', { type: 'url', value: getState().content.url || '', placeholder: 'https://example.com', onInput: e => setPath('content.url', e.target.value) });
        dynamic.appendChild(field('Web URL', input, 'वेबसाइट का पूरा https:// URL'));
        return;
      }

      if (st === 'paste_html') {
        const ta = h('textarea', { rows: 8, placeholder: '<!doctype html>...', onInput: e => {
          setPath('contentFiles', packPastedHtml(e.target.value));
          setPath('content.start_file', 'index.html');
        } });
        const cur = getState().contentFiles?.['index.html'];
        if (cur) ta.value = new TextDecoder().decode(cur);
        dynamic.appendChild(field('HTML Code', ta, 'पूरा HTML यहाँ पेस्ट करें'));
        return;
      }

      if (st === 'html_file') {
        const input = h('input', { type: 'file', accept: '.html,.htm', onChange: async e => {
          const f = e.target.files[0];
          if (!f) return;
          const bytes = await readFileBytes(f);
          setPath('contentFiles', { 'index.html': bytes });
          setPath('content.start_file', 'index.html');
          info.textContent = 'index.html (' + f.name + ')';
          toast('HTML फ़ाइल लोड हुई');
        } });
        const info = h('div', { class: 'field-help' }, fileCountLabel(getState().contentFiles));
        dynamic.appendChild(field('HTML File', input, ''));
        dynamic.appendChild(info);
        return;
      }

      if (st === 'website_zip') {
        const input = h('input', { type: 'file', accept: '.zip', onChange: async e => {
          const f = e.target.files[0];
          if (!f) return;
          try {
            const map = await readZipFiles(await f.arrayBuffer());
            setPath('contentFiles', map);
            if (!map[getState().content.start_file] && map['index.html']) setPath('content.start_file', 'index.html');
            info.textContent = fileCountLabel(map);
            toast('ZIP खुल गई');
          } catch (err) { toast(err.message); }
        } });
        const info = h('div', { class: 'field-help' }, fileCountLabel(getState().contentFiles));
        dynamic.appendChild(field('Website ZIP', input, ''));
        dynamic.appendChild(info);
        return;
      }

      if (st === 'pdf_document') {
        const input = h('input', { type: 'file', accept: '.pdf', onChange: async e => {
          const f = e.target.files[0];
          if (!f) return;
          const bytes = await readFileBytes(f);
          setPath('pdfFile', bytes);
          setPath('contentFiles', packPdf(bytes));
          setPath('content.start_file', 'index.html');
          info.textContent = 'file.pdf + viewer index.html';
          toast('PDF लोड हुआ (व्यूअर के लिए इंटरनेट चाहिए)');
        } });
        const info = h('div', { class: 'field-help' }, getState().pdfFile ? 'file.pdf loaded' : 'कोई PDF नहीं');
        dynamic.appendChild(field('PDF Document', input, ''));
        dynamic.appendChild(info);
        return;
      }

      // project_folder
      const folderInput = h('input', { type: 'file', webkitdirectory: '', multiple: true, onChange: async e => {
        try {
          const map = await readFolderFiles(e.target.files);
          setPath('contentFiles', map);
          if (!map[getState().content.start_file]) {
            if (map['index.html']) setPath('content.start_file', 'index.html');
            else setPath('content.start_file', Object.keys(map)[0] || 'index.html');
          }
          info.textContent = fileCountLabel(map);
          startInput.value = getState().content.start_file || 'index.html';
          toast('फ़ोल्डर लोड हुआ');
        } catch (err) { toast(err.message); }
      } });
      const startInput = h('input', { type: 'text', value: getState().content.start_file || 'index.html', onInput: e => setPath('content.start_file', e.target.value) });
      const info = h('div', { class: 'field-help' }, fileCountLabel(getState().contentFiles));
      dynamic.appendChild(field('Project Folder', folderInput, 'पूरा फ़ोल्डर चुनें (HTML/CSS/JS/इमेज)'));
      dynamic.appendChild(field('Start File', startInput, 'मुख्य HTML फ़ाइल'));
      dynamic.appendChild(info);
    }

    buildDynamic();
  },
  validate() { return validateStep(2); }
};
