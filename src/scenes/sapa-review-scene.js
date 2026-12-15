import { store, saveStateNow, showToast, getDofynImg } from '../core/state.js?v=12.0.2';
import { playVoice } from '../core/audio-player.js?v=12.0.2';
import { sfx } from '../fx/sfx-synth.js?v=12.0.2';
import { spawnCorrectFx, spawnHearts } from '../fx/ambient-fx.js?v=12.0.2';
import { mountScene } from '../core/scene-manager.js?v=12.0.2';
import { renderMapScene } from './map-scene.js?v=12.0.2';
import { renderTappableEnglish } from '../core/word-dictionary.js?v=12.0.2';

const SAPA_PHRASES = [
  { en: 'Two round-trip tickets, please.', vi: 'Cho mình hai vé khứ hồi nhé ạ.' },
  { en: 'How long is the wait?', vi: 'Thời gian xếp hàng chờ khoảng bao lâu ạ?' },
  { en: 'What is the weather like today?', vi: 'Thời tiết hôm nay thế nào ạ?' },
  { en: 'When is the best time to see the clouds?', vi: 'Lúc nào là đẹp nhất để ngắm biển mây ạ?' },
  { en: 'Is this handmade?', vi: 'Món này là làm thủ công bằng tay phải không ạ?' },
  { en: 'Can you wrap it as a gift?', vi: 'Cô gói nó lại thành hộp quà giúp mình được không ạ?' },
  { en: 'Let us keep in touch!', vi: 'Tụi mình nhớ giữ liên lạc nhé!' },
  { en: 'See you on our next adventure!', vi: 'Hẹn gặp lại bạn ở chuyến phiêu lưu tiếp theo nhé!' },
];

export function renderSapaReviewScene(root) {
  const savedSet = new Set((store.data.progress.savedPhrases || []).map((p) => p.en));
  const matched = SAPA_PHRASES.filter((p) => savedSet.has(p.en));
  const phrases = matched.length >= 4 ? matched : SAPA_PHRASES;
  const dofynSrc = getDofynImg(store.data);

  let qIdx = 0;
  let score = 0;
  let mode = 'cards';

  function render() {
    if (mode === 'cards') {
      root.innerHTML = `
        <div class="map-wrap" style="background:linear-gradient(180deg,#f5f3ff 0%,#fffdf5 100%);min-height:100%;">
          <div style="display:flex;align-items:center;justify-content:space-between;">
            <button class="btn btn-secondary" id="btn-back-map" style="min-height:40px;padding:6px 12px;font-size:13px;">← Bản đồ</button>
            <span class="badge-pill" style="background:#ede9fe;color:#6d28d9;border-color:#c4b5fd;">★ Góc Ôn Bài Tây Bắc · Sa Pa</span>
          </div>

          <div style="position:relative;border-radius:20px;overflow:hidden;border:2px solid var(--border-gold);min-height:190px;background-image:url('assets/images/backgrounds/bg_sapa_hotpot_restaurant.webp?v=12.0.2');background-size:cover;background-position:center;display:flex;align-items:flex-end;padding:12px;gap:10px;box-shadow:var(--shadow-soft);">
            <div style="position:absolute;inset:0;background:linear-gradient(180deg,rgba(46,16,101,0.14) 0%,rgba(46,16,101,0.78) 100%);pointer-events:none;"></div>
            <img src="${dofynSrc}" alt="Bé Dofyn" class="puppet-idle" style="position:relative;z-index:2;width:88px;height:88px;object-fit:contain;flex-shrink:0;filter:drop-shadow(0 6px 10px rgba(0,0,0,0.35));" />
            <div style="position:relative;z-index:2;color:#fff;text-shadow:0 1px 4px rgba(0,0,0,0.55);">
              <div style="font-weight:800;font-size:15px;">Góc Ôn Bài Tây Bắc · Tổng Kết Season 2</div>
              <div style="font-size:12.5px;opacity:0.95;margin-top:2px;">Ôn trọn bộ câu thực chiến Chặng 8 (Cáp treo, Thời tiết, Chọn quà & Hẹn gặp lại) để rinh <strong>Con Dấu Mùa Hè S2</strong> và tốt nghiệp 100% Season 2 nhé!</div>
            </div>
          </div>

          <div style="display:flex;flex-direction:column;gap:8px;">
            ${phrases.map((ph, i) => `
              <button type="button" class="card phrase-play-btn" data-idx="${i}" style="text-align:left;cursor:pointer;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 14px;">
                <div>
                  <div style="font-weight:800;font-size:15px;color:#6d28d9;">${renderTappableEnglish(ph.en)}</div>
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
        <div class="map-wrap" style="background:linear-gradient(180deg,#f5f3ff 0%,#fffdf5 100%);min-height:100%;">
          <div style="display:flex;align-items:center;justify-content:space-between;">
            <button class="btn btn-secondary" id="btn-back-cards" style="min-height:40px;padding:6px 12px;font-size:13px;">← Xem lại thẻ</button>
            <span class="badge-pill">Câu ${qIdx + 1} / ${quizList.length}</span>
          </div>

          <div class="card" style="text-align:center;display:flex;flex-direction:column;align-items:center;gap:10px;padding:18px;">
            <div style="font-size:13px;color:var(--text-muted);font-weight:700;">Muốn nói câu này ở Sa Pa, bạn chọn câu nào?</div>
            <div style="font-size:19px;font-weight:800;color:#6d28d9;">"${cur.vi}"</div>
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
    if (!prog.completedEpisodes.includes('sapa_review_hub')) {
      prog.completedEpisodes.push('sapa_review_hub');
    }
    const stampObj = { id: 'stamp_s2_summer_graduate', name: 'Con Dấu Mùa Hè S2', subtitle: 'Tốt nghiệp 100% Season 2 · Nha Trang → Đà Lạt → Phú Quốc → Sa Pa' };
    if (!prog.stamps.some((s) => (typeof s === 'string' ? s === stampObj.name : s.id === stampObj.id))) {
      prog.stamps.push(stampObj);
    }
    saveStateNow().catch(() => {});
    sfx.stamp();
    spawnHearts(14);

    root.innerHTML = `
      <div class="map-wrap" style="background:linear-gradient(180deg,#f5f3ff 0%,#fffdf5 100%);min-height:100%;justify-content:center;">
        <div class="card" style="text-align:center;display:flex;flex-direction:column;align-items:center;gap:12px;padding:22px 16px;">
          <img src="${dofynSrc}" alt="Bé Dofyn" class="puppet-idle" style="width:116px;height:116px;object-fit:contain;" />
          <div class="fx-stamp-slam badge-pill" style="font-size:16px;padding:8px 18px;border-width:2px;background:#ede9fe;color:#6d28d9;border-color:#8b5cf6;">
            ★ Con Dấu Mùa Hè S2
          </div>
          <div style="font-size:19px;font-weight:800;color:#6d28d9;">Chúc Mừng Tốt Nghiệp 100% Season 2!</div>
          <div style="font-size:14px;color:var(--text-muted);line-height:1.5;">
            Bạn đã chinh phục trọn vẹn 4 chặng đường Season 2 — <strong>Nha Trang · Đà Lạt · Phú Quốc · Sa Pa</strong> (${score}/${quizList.length} câu chuẩn ngay) cùng Mia và Bé Dofyn! Hẹn gặp lại ở những hành trình mới thật rực rỡ nhé!
          </div>
          <button class="btn btn-primary" id="btn-review-done" style="width:100%;margin-top:4px;">Về Bản Đồ Season 2</button>
        </div>
      </div>
    `;
    root.querySelector('#btn-review-done').onclick = () => { sfx.pop(); mountScene(renderMapScene); };
  }

  render();
}
