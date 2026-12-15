import { store, saveStateNow, showToast } from '../core/state.js?v=12.0.2';
import { playVoice } from '../core/audio-player.js?v=12.0.2';
import { sfx } from '../fx/sfx-synth.js?v=12.0.2';
import { spawnCorrectFx } from '../fx/ambient-fx.js?v=12.0.2';
import { mountScene } from '../core/scene-manager.js?v=12.0.2';
import { renderMapScene } from './map-scene.js?v=12.0.2';
import { renderTappableEnglish } from '../core/word-dictionary.js?v=12.0.2';

const HALONG_PHRASES = [
  { en: "It's so beautiful!", vi: 'Đẹp quá trời luôn!' },
  { en: 'The weather is great!', vi: 'Thời tiết hôm nay tuyệt quá!' },
  { en: "Be careful, it's slippery!", vi: 'Cẩn thận nhé, đường trơn đấy!' },
  { en: 'Which way is the exit?', vi: 'Lối ra đi đường nào vậy?' },
  { en: 'Put on your life jacket!', vi: 'Mặc áo phao vào nhé!' },
  { en: 'Grilled squid, please!', vi: 'Cho một đĩa mực nướng nhé!' },
  { en: 'Look at that sunset!', vi: 'Nhìn hoàng hôn kia đẹp chưa kìa!' },
  { en: 'I had a wonderful day!', vi: 'Hôm nay mình có một ngày thật tuyệt vời!' },
];

export function renderHalongReviewScene(root) {
  const savedSet = new Set((store.data.progress.savedPhrases || []).map((p) => p.en));
  const matched = HALONG_PHRASES.filter((p) => savedSet.has(p.en));
  const phrases = matched.length >= 4 ? matched : HALONG_PHRASES;

  let qIdx = 0;
  let score = 0;
  let mode = 'cards'; // 'cards' | 'quiz' | 'done'

  function render() {
    if (mode === 'cards') {
      root.innerHTML = `
        <div class="map-wrap" style="background:linear-gradient(180deg,#e6f5fb 0%,#fff9ec 100%);min-height:100%;">
          <div style="display:flex;align-items:center;justify-content:space-between;">
            <button class="btn btn-secondary" id="btn-back-map" style="min-height:40px;padding:6px 12px;font-size:13px;">← Bản đồ</button>
            <span class="badge-pill" style="background:#dff4fc;color:#115e7a;border-color:#93d5ed;">Góc Ôn Bài Vịnh Hạ Long</span>
          </div>

          <div style="position:relative;border-radius:20px;overflow:hidden;border:2px solid var(--border-gold);min-height:190px;background-image:url('assets/images/backgrounds/bg_titop_sunset.webp?v=12.0.2');background-size:cover;background-position:center;display:flex;align-items:flex-end;padding:12px;gap:10px;box-shadow:var(--shadow-soft);">
            <div style="position:absolute;inset:0;background:linear-gradient(180deg,rgba(40,24,10,0.08) 0%,rgba(40,24,10,0.65) 100%);pointer-events:none;"></div>
            <img src="assets/images/dofyn/dofyn_sailor.webp?v=12.0.2" alt="Bé Dofyn" class="puppet-idle" style="position:relative;z-index:2;width:88px;height:88px;object-fit:contain;flex-shrink:0;filter:drop-shadow(0 6px 10px rgba(0,0,0,0.35));" />
            <div style="position:relative;z-index:2;color:#fff;text-shadow:0 1px 4px rgba(0,0,0,0.55);">
              <div style="font-weight:800;font-size:15px;">Góc Ôn Bài Hoàng Hôn Vịnh Xanh</div>
              <div style="font-size:12.5px;opacity:0.95;margin-top:2px;">Ngắm hoàng hôn trên đỉnh Ti Tốp, ôn nhanh các câu Chặng 2 để nhận <strong>Con Dấu Rồng Hạ Long</strong> nhé!</div>
            </div>
          </div>

          <div style="display:flex;flex-direction:column;gap:8px;">
            ${phrases.map((ph, i) => `
              <button type="button" class="card phrase-play-btn" data-idx="${i}" style="text-align:left;cursor:pointer;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 14px;">
                <div>
                  <div style="font-weight:800;font-size:15px;color:#194a7a;">${renderTappableEnglish(ph.en)}</div>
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
        <div class="map-wrap" style="background:linear-gradient(180deg,#e6f5fb 0%,#fff9ec 100%);min-height:100%;">
          <div style="display:flex;align-items:center;justify-content:space-between;">
            <button class="btn btn-secondary" id="btn-back-cards" style="min-height:40px;padding:6px 12px;font-size:13px;">← Xem lại thẻ</button>
            <span class="badge-pill">Câu ${qIdx + 1} / ${quizList.length}</span>
          </div>

          <div class="card" style="text-align:center;display:flex;flex-direction:column;align-items:center;gap:10px;padding:18px;">
            <div style="font-size:13px;color:var(--text-muted);font-weight:700;">Muốn nói câu này ở Vịnh Hạ Long, bạn chọn câu nào?</div>
            <div style="font-size:19px;font-weight:800;color:#115e7a;">"${cur.vi}"</div>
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

    if (!store.data.progress.completedEpisodes.includes('halong_review_bay')) {
      store.data.progress.completedEpisodes.push('halong_review_bay');
    }
    if (!store.data.progress.stamps.some((s) => (typeof s === 'string' ? s === 'Con Dấu Rồng Hạ Long' : s.id === 'stamp_halong_dragon'))) {
      store.data.progress.stamps.push({ id: 'stamp_halong_dragon', name: 'Con Dấu Rồng Hạ Long' });
    }
    saveStateNow().catch(() => {});

    root.innerHTML = `
      <div class="map-wrap" style="background:linear-gradient(180deg,#e6f5fb 0%,#fff9ec 100%);min-height:100%;justify-content:center;align-items:center;text-align:center;">
        <div class="card" style="width:100%;display:flex;flex-direction:column;align-items:center;gap:12px;padding:22px;">
          <img src="assets/images/dofyn/dofyn_sailor.webp?v=12.0.2" alt="Bé Dofyn" class="puppet-idle" style="width:130px;height:130px;object-fit:contain;" />
          <span class="badge-pill" style="background:#dff4fc;color:#115e7a;">Hoàn thành Góc Ôn Bài Vịnh Hạ Long</span>
          <div style="font-size:20px;font-weight:800;">Nhận Con Dấu Rồng Hạ Long!</div>
          <div style="font-size:14px;color:var(--text-muted);">Bạn đã ôn trọn ${score} câu thực chiến ở Vịnh Hạ Long. Sẵn sàng tiến vào Chặng 3 Huế & Hội An!</div>
          <button class="btn btn-primary" id="btn-finish-review" style="width:100%;">Về Bản Đồ Xuyên Việt</button>
        </div>
      </div>
    `;
    root.querySelector('#btn-finish-review').onclick = () => { sfx.correct(); mountScene(renderMapScene); };
  }

  render();
}
