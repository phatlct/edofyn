import { store } from './state.js?v=12.0.2';
import { formatText } from './text-template.js?v=12.0.2';
import { playVoice } from './audio-player.js?v=12.0.2';
import { sfx } from '../fx/sfx-synth.js?v=12.0.2';

const SPEAKER_MINI = `<svg class="ui-svg" style="width:16px;height:16px;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>`;

export function renderTappableEnglish(template) {
  const text = formatText(template || '');
  // Split preserving words vs spaces/punctuation
  return text.replace(/([A-Za-z]+(?:'[A-Za-z]+)?)/g, (match) => {
    const key = match.toLowerCase();
    const hasEntry = Boolean(store.dictionary && store.dictionary[key]);
    return `<span class="tap-word ${hasEntry ? 'has-def' : ''}" role="button" tabindex="0" data-word="${key}" data-raw="${match}">${match}</span>`;
  });
}

export function openWordPopover(rawWord, key) {
  const entry = store.dictionary ? store.dictionary[key] : null;
  const modalRoot = document.getElementById('modal-root');
  if (!modalRoot) return;
  sfx.pop();

  const titleWord = rawWord || key;
  modalRoot.innerHTML = `
    <div class="modal-overlay" id="word-dict-overlay" style="background:rgba(30,18,8,0.42);">
      <div class="modal-box" style="max-width:360px;gap:10px;padding:18px;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <strong style="font-size:22px;color:#194a7a;">${titleWord}</strong>
            ${entry ? `<span class="badge-pill" style="font-size:11px;">${entry.pos}</span>` : ''}
          </div>
          <button class="icon-btn" id="btn-close-dict" style="min-width:36px;min-height:36px;">✕</button>
        </div>

        ${
          entry
            ? `
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;background:#fff8ea;border:1.5px solid var(--border-gold);border-radius:14px;padding:10px 12px;">
                <div>
                  <div style="font-size:14px;font-weight:800;color:var(--accent-warm-dark);">Đọc nhanh: ${entry.ph || entry.phonetic || ''}</div>
                  <div style="font-size:12px;color:var(--text-muted);">IPA: ${entry.ipa}</div>
                </div>
                <button class="btn btn-secondary" id="btn-speak-word" style="min-height:38px;padding:6px 10px;font-size:12.5px;">
                  ${SPEAKER_MINI} Nghe từ
                </button>
              </div>
              <div style="font-size:16px;font-weight:800;color:var(--text-main);">Nghĩa: ${entry.vi}</div>
              <div class="grammar-drawer" style="margin-top:2px;">
                <img class="grammar-dofyn-mini" src="assets/images/dofyn/dofyn_main.webp?v=12.0.2" alt="Bé Dofyn" />
                <div><strong>Mẹo dùng:</strong> ${entry.tip}</div>
              </div>
            `
            : `
              <div style="font-size:14px;color:var(--text-muted);">Từ riêng hoặc tên nhân vật: <strong>${titleWord}</strong></div>
              <button class="btn btn-secondary" id="btn-speak-word" style="width:100%;min-height:40px;font-size:13px;">
                ${SPEAKER_MINI} Nghe phát âm từ này
              </button>
            `
        }
      </div>
    </div>
  `;

  modalRoot.querySelector('#btn-close-dict').onclick = () => (modalRoot.innerHTML = '');
  modalRoot.querySelector('#word-dict-overlay').onclick = (e) => {
    if (e.target.id === 'word-dict-overlay') modalRoot.innerHTML = '';
  };
  const speakBtn = modalRoot.querySelector('#btn-speak-word');
  if (speakBtn) {
    speakBtn.onclick = () => playVoice({ fallbackText: titleWord, lang: 'en-US' });
  }
}

let bound = false;
export function initWordTapDelegation() {
  if (bound) return;
  bound = true;
  document.body.addEventListener('click', (e) => {
    const el = e.target.closest('.tap-word');
    if (!el) return;
    e.stopPropagation();
    openWordPopover(el.dataset.raw || el.textContent, el.dataset.word);
  });
}
