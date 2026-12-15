import { store, saveStateNow, showToast } from '../core/state.js?v=12.0.2';
import { playVoice } from '../core/audio-player.js?v=12.0.2';
import { sfx } from '../fx/sfx-synth.js?v=12.0.2';
import { spawnCorrectFx, spawnHearts } from '../fx/ambient-fx.js?v=12.0.2';
import { mountScene } from '../core/scene-manager.js?v=12.0.2';
import { renderMapScene } from './map-scene.js?v=12.0.2';
import { renderTappableEnglish } from '../core/word-dictionary.js?v=12.0.2';

const NHATRANG_PHRASES = [
  { en: 'I have a reservation under Mia.', vi: 'Mình có đặt phòng trước dưới tên Mia.' },
  { en: 'What is the Wi-Fi password here?', vi: 'Mật khẩu Wi-Fi ở đây là gì vậy ạ?' },
  { en: 'Two fresh coconuts, please.', vi: 'Cho mình hai trái dừa tươi nhé.' },
  { en: 'How much is it for two hours?', vi: 'Thuê hai tiếng thì bao nhiêu tiền ạ?' },
  { en: 'Can I borrow a snorkel mask?', vi: 'Mình có thể mượn một bộ kính lặn ống thở không ạ?' },
  { en: 'This mask is a little too tight.', vi: 'Cái kính này hơi chật một chút ạ.' },
  { en: 'Please make it not too spicy.', vi: 'Làm ơn nấu đừng cay quá nhé ạ.' },
  { en: 'Can we have the bill, please?', vi: 'Cho tụi mình tính tiền nhé ạ.' },
];

export function renderNhatrangReviewScene(root) {
  const savedSet = new Set((store.data.progress.savedPhrases || []).map((p) => p.en));
  const matched = NHATRANG_PHRASES.filter((p) => savedSet.has(p.en));
  const phrases = matched.length >= 4 ? matched : NHATRANG_PHRASES;

  let qIdx = 0;
  let score = 0;
  let mode = 'cards';

  function render() {
    if (mode === 'cards') {
      root.innerHTML = `
        <div class="map-wrap" style="background:linear-gradient(180deg,#e0f7fa 0%,#fffdf5 100%);min-height:100%;">
          <div style="display:flex;align-items:center;justify-content:space-between;">
            <button class="btn btn-secondary" id="btn-back-map" style="min-height:40px;padding:6px 12px;font-size:13px;">← Bản đồ</button>
            <span class="badge-pill" style="background:#cffafe;color:#0e7490;border-color:#67e8f9;">★ Góc Ôn Bài Biển Nha Trang</span>
          </div>

          <div style="position:relative;border-radius:20px;overflow:hidden;border:2px solid var(--border-gold);min-height:190px;background-image:url('assets/images/backgrounds/bg_nhatrang_tranphu_beach.webp?v=12.0.2');background-size:cover;background-position:center;display:flex;align-items:flex-end;padding:12px;gap:10px;box-shadow:var(--shadow-soft);">
            <div style="position:absolute;inset:0;background:linear-gradient(180deg,rgba(8,47,73,0.12) 0%,rgba(8,47,73,0.72) 100%);pointer-events:none;"></div>
            <img src="assets/images/dofyn/dofyn_main.webp?v=12.0.2" alt="Bé Dofyn" class="puppet-idle" style="position:relative;z-index:2;width:88px;height:88px;object-fit:contain;flex-shrink:0;filter:drop-shadow(0 6px 10px rgba(0,0,0,0.35));" />
            <div style="position:relative;z-index:2;color:#fff;text-shadow:0 1px 4px rgba(0,0,0,0.55);">
              <div style="font-weight:800;font-size:15px;">Góc Ôn Bài Biển Nha Trang · Cùng Mia</div>
              <div style="font-size:12.5px;opacity:0.95;margin-top:2px;">Ôn trọn bộ câu thực chiến Chặng 5 (Khách sạn, Bãi biển, Hòn Mun & Hải sản) để rinh <strong>Con Dấu Sóng Xanh</strong> nhé!</div>
            </div>
          </div>

          <div style="display:flex;flex-direction:column;gap:8px;">
            ${phrases.map((ph, i) => `
              <button type="button" class="card phrase-play-btn" data-idx="${i}" style="text-align:left;cursor:pointer;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 14px;">
                <div>
                  <div style="font-weight:800;font-size:15px;color:#0e7490;">${renderTappableEnglish(ph.en)}</div>
                  <div style="font-size:13px;color:var(--text-muted);">${ph.vi}</div>
                </div>
                <span class="badge-pill">Nghe</span>
              </button>
            `).join('')}
          </div>

          <button class="btn btn-green" id="btn-start-quiz" style="width:100%;margin-top:4px;">
            Bắt Đầu Ôn Phản Xạ (${Math.min(phrases.length, 4)} câu)
          </button>
        </div>
      `;

      root.querySelector('#btn-back-map').onclick = () => { sfx.pop(); mountScene(renderMapScene); };
      root.querySelectorAll('.phrase-play-btn').forEach((btn) => {
        btn.onclick = () => {
          sfx.pop();
          const ph = phrases[Number(btn.dataset.idx)];
          playVoice({ fallbackText: ph.en, lang: 'en-US' });
        };
      });
      root.querySelector('#btn-start-quiz').onclick = () => {
        sfx.correct();
        qIdx = 0;
        score = 0;
        mode = 'quiz';
        render();
      };
      return;
    }

    const quizList = phrases.slice(0, 4);
    if (mode === 'quiz' && qIdx < quizList.length) {
      const cur = quizList[qIdx];
      const distractors = phrases.filter((p) => p.en !== cur.en).slice(0, 2);
      const options = [cur, ...distractors].sort(() => Math.random() - 0.5);

      root.innerHTML = `
        <div class="map-wrap" style="background:linear-gradient(180deg,#e0f7fa 0%,#fffdf5 100%);min-height:100%;">
          <div style="display:flex;align-items:center;justify-content:space-between;">
            <button class="btn btn-secondary" id="btn-back-cards" style="min-height:40px;padding:6px 12px;font-size:13px;">← Xem lại thẻ</button>
            <span class="badge-pill">Câu ${qIdx + 1} / ${quizList.length}</span>
          </div>

          <div class="card" style="text-align:center;display:flex;flex-direction:column;align-items:center;gap:10px;padding:18px;">
            <div style="font-size:13px;color:var(--text-muted);font-weight:700;">Muốn nói câu này ở Nha Trang, bạn chọn câu nào?</div>
            <div style="font-size:19px;font-weight:800;color:#0e7490;">"${cur.vi}"</div>
            <button class="btn btn-secondary" id="btn-hint-audio" style="min-height:40px;font-size:13px;">Nghe gợi ý tiếng Anh</button>
          </div>

          <div style="display:flex;flex-direction:column;gap:9px;">
            ${options.map((opt) => `
              <button type="button" class="btn btn-secondary quiz-opt" data-en="${opt.en.replace(/"/g, '&quot;')}" style="width:100%;justify-content:flex-start;text-align:left;padding:14px;">
                ${opt.en}
              </button>
            `).join('')}
          </div>
        </div>
      `;

      root.querySelector('#btn-back-cards').onclick = () => { sfx.pop(); mode = 'cards'; render(); };
      root.querySelector('#btn-hint-audio').onclick = () => playVoice({ fallbackText: cur.en, lang: 'en-US' });
      let quizLocked = false;
      root.querySelectorAll('.quiz-opt').forEach((btn) => {
        btn.onclick = async () => {
          if (quizLocked) return;
          if (btn.dataset.en === cur.en) {
            quizLocked = true;
            root.querySelectorAll('.quiz-opt').forEach((b) => { b.disabled = true; if (b !== btn) b.style.opacity = '0.45'; });
            sfx.correct(); spawnCorrectFx();
            score += 1;
            showToast('Chuẩn luôn! Nghe lại câu vừa chọn nhé!');
            await playVoice({ fallbackText: cur.en, lang: 'en-US' });
            qIdx += 1;
            if (qIdx >= quizList.length) mode = 'done';
            render();
          } else {
            sfx.pop();
            showToast('Gần đúng rồi, bấm nghe gợi ý thử lại nhé!');
          }
        };
      });
      return;
    }

    const prog = store.data.progress;
    if (!prog.completedEpisodes.includes('nhatrang_review_hub')) {
      prog.completedEpisodes.push('nhatrang_review_hub');
    }
    const stampObj = { id: 'stamp_nhatrang_master', name: 'Con Dấu Sóng Xanh', subtitle: 'Hoàn thành Chặng 5 · Biển Nha Trang' };
    if (!prog.stamps.some((s) => (typeof s === 'string' ? s === stampObj.name : s.id === stampObj.id))) {
      prog.stamps.push(stampObj);
    }
    saveStateNow().catch(() => {});
    sfx.stamp();
    spawnHearts(10);

    root.innerHTML = `
      <div class="map-wrap" style="background:linear-gradient(180deg,#e0f7fa 0%,#fffdf5 100%);min-height:100%;justify-content:center;">
        <div class="card" style="text-align:center;display:flex;flex-direction:column;align-items:center;gap:12px;padding:22px 16px;">
          <img src="assets/images/dofyn/dofyn_main.webp?v=12.0.2" alt="Bé Dofyn" class="puppet-idle" style="width:110px;height:110px;object-fit:contain;" />
          <div class="fx-stamp-slam badge-pill" style="font-size:16px;padding:8px 18px;border-width:2px;background:#cffafe;color:#0e7490;border-color:#06b6d4;">
            ★ Con Dấu Sóng Xanh
          </div>
          <div style="font-size:18px;font-weight:800;color:#0e7490;">Hoàn Thành Xuất Sắc Chặng 5 · Nha Trang!</div>
          <div style="font-size:14px;color:var(--text-muted);line-height:1.5;">
            Bạn đã ôn vững toàn bộ mẫu câu thực chiến tại phố biển Nha Trang (${score}/${quizList.length} câu chuẩn ngay). Chuẩn bị cùng Mia và Bé Dofyn lên xe đi Chặng 6 · Đà Lạt săn mây nhé!
          </div>
          <button class="btn btn-primary" id="btn-review-done" style="width:100%;margin-top:4px;">Về Bản Đồ Season 2</button>
        </div>
      </div>
    `;
    root.querySelector('#btn-review-done').onclick = () => { sfx.pop(); mountScene(renderMapScene); };
  }

  render();
}
