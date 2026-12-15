import { store, showToast } from '../core/state.js?v=12.0.2';
import { playVoice, stopVoice } from '../core/audio-player.js?v=12.0.2';
import { renderTappableEnglish } from '../core/word-dictionary.js?v=12.0.2';
import { sfx } from '../fx/sfx-synth.js?v=12.0.2';
import { mountScene } from '../core/scene-manager.js?v=12.0.2';
import { renderMapScene } from './map-scene.js?v=12.0.2';

const BILINGUAL_PREF_KEY = 'dofyn_guide_bilingual_v1';

function getBilingualPref() {
  try {
    const val = localStorage.getItem(BILINGUAL_PREF_KEY);
    return val === null ? true : val === '1';
  } catch {
    return true;
  }
}

function setBilingualPref(val) {
  try {
    localStorage.setItem(BILINGUAL_PREF_KEY, val ? '1' : '0');
  } catch {}
}

export function renderSeasonGuideScene(root, { season = 1 } = {}) {
  let activeSeason = [1, 2, 3].includes(Number(season)) ? Number(season) : 1;
  let showBilingual = getBilingualPref();
  let playingId = null;
  let peekIds = new Set();
  let playSeq = 0;

  root.innerHTML = `<div style="padding:32px;text-align:center;font-weight:700;">Đang mở Cẩm Nang Địa Điểm...</div>`;

  async function ensureGuidesLoaded() {
    if (store.seasonGuides) return store.seasonGuides;
    const res = await fetch('data/season-guides.json?v=12.0.2', { cache: 'no-store' });
    store.seasonGuides = await res.json();
    return store.seasonGuides;
  }

  function render() {
    const allGuides = store.seasonGuides;
    if (!allGuides) return;
    const data = allGuides[String(activeSeason)] || allGuides['1'];

    root.innerHTML = `
      <div class="map-wrap" style="background:${data.bgTint};min-height:100%;gap:12px;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
          <button class="btn btn-secondary" id="btn-guide-back" style="min-height:40px;padding:6px 12px;font-size:13px;">← Bản đồ</button>
          <span class="badge-pill" style="background:#fff;color:${data.accent};border-color:${data.accent};font-size:12px;">
            📖 Phụ Bản Tùy Chọn · Season ${activeSeason}
          </span>
        </div>

        <div class="card" style="padding:12px 14px;display:flex;flex-direction:column;gap:8px;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
            <div>
              <div style="font-weight:800;font-size:16px;color:${data.accent};">${data.title}</div>
              <div style="font-size:12.5px;color:var(--text-muted);margin-top:2px;">${data.subtitle}</div>
            </div>
          </div>

          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;">
            ${[1, 2, 3].map((s) => `
              <button type="button" class="btn ${activeSeason === s ? 'btn-primary' : 'btn-secondary'} guide-season-tab" data-season="${s}" style="min-height:36px;padding:5px 8px;font-size:12.5px;">
                Season ${s}
              </button>
            `).join('')}
          </div>

          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding-top:6px;border-top:1px dashed var(--border-gold);flex-wrap:wrap;">
            <span style="font-size:12.5px;font-weight:800;color:var(--text-main);">Chế độ đọc:</span>
            <div style="display:flex;gap:6px;flex:1;max-width:260px;">
              <button type="button" id="btn-mode-bilingual" class="btn ${showBilingual ? 'btn-green' : 'btn-secondary'}" style="flex:1;min-height:36px;padding:4px 8px;font-size:12px;">
                Song ngữ (EN+VI)
              </button>
              <button type="button" id="btn-mode-en-only" class="btn ${!showBilingual ? 'btn-primary' : 'btn-secondary'}" style="flex:1;min-height:36px;padding:4px 8px;font-size:12px;">
                Chỉ Tiếng Anh
              </button>
            </div>
          </div>

          <div style="font-size:11.5px;color:var(--text-muted);background:#fffdf6;border:1px solid var(--border-gold);border-radius:10px;padding:7px 10px;line-height:1.4;">
            💡 Chạm trực tiếp vào <strong>từng từ tiếng Anh màu xanh</strong> để mở từ điển + nghe phát âm riêng từng từ. Bấm <strong>🔊 Nghe đọc</strong> để nghe giọng đọc chuẩn (hỗ trợ nút tốc độ 0.75x / 1x trên thanh trên cùng).
          </div>
        </div>

        <div style="display:flex;flex-direction:column;gap:14px;">
          ${data.places.map((p) => {
            const isPlaying = playingId === p.id;
            const showViNow = showBilingual || peekIds.has(p.id);
            return `
              <article class="card" style="padding:0;overflow:hidden;border:1.5px solid var(--border-gold);">
                <div style="position:relative;min-height:132px;background-image:url('${p.banner}');background-size:cover;background-position:center;display:flex;align-items:flex-end;padding:12px 14px;">
                  <div style="position:absolute;inset:0;background:linear-gradient(180deg,rgba(15,23,42,0.12) 0%,rgba(15,23,42,0.82) 100%);pointer-events:none;"></div>
                  <div style="position:relative;z-index:2;color:#fff;width:100%;">
                    <span class="badge-pill" style="background:${data.accent};color:#fff;border-color:rgba(255,255,255,0.65);font-size:10.5px;margin-bottom:4px;display:inline-block;">
                      Chặng ${p.regionNum}
                    </span>
                    <div style="font-weight:800;font-size:16px;text-shadow:0 1px 4px rgba(0,0,0,0.5);">${p.nameVi}</div>
                    <div style="font-size:12px;opacity:0.92;">${p.nameEn}</div>
                  </div>
                </div>

                <div style="padding:12px 14px;display:flex;flex-direction:column;gap:10px;">
                  <div style="display:flex;flex-wrap:wrap;gap:5px;">
                    ${p.highlights.map((h) => `<span class="badge-pill" style="font-size:11px;background:#fff8ea;color:#78350f;">✦ ${h}</span>`).join('')}
                  </div>

                  <div style="display:flex;align-items:center;gap:8px;">
                    <button type="button" class="btn ${isPlaying ? 'btn-pink' : 'btn-primary'} btn-guide-voice" data-id="${p.id}" style="flex:1;min-height:40px;font-size:13px;">
                      ${isPlaying ? '⏹ Dừng giọng đọc' : '🔊 Nghe đọc đoạn này'}
                    </button>
                    ${!showBilingual ? `
                      <button type="button" class="btn btn-secondary btn-guide-peek" data-id="${p.id}" style="min-height:40px;padding:6px 10px;font-size:12px;">
                        ${peekIds.has(p.id) ? 'Ẩn dịch' : '👁 Xem dịch'}
                      </button>
                    ` : ''}
                  </div>

                  <div class="text-en" style="font-size:15.5px;line-height:1.68;color:#143a5e;background:#f8fbff;border:1px solid #dbeafe;border-radius:12px;padding:11px 12px;">
                    ${renderTappableEnglish(p.textEn)}
                  </div>

                  ${showViNow ? `
                    <div class="text-vi" style="font-size:13.5px;line-height:1.58;color:#4a3728;background:#fffdf6;border-left:3px solid ${data.accent};border-radius:8px;padding:9px 11px;">
                      ${p.textVi}
                    </div>
                  ` : ''}

                  ${p.tipVi ? `
                    <div style="font-size:12px;color:var(--text-muted);line-height:1.45;">
                      📌 ${p.tipVi}
                    </div>
                  ` : ''}
                </div>
              </article>
            `;
          }).join('')}
        </div>

        <button class="btn btn-secondary" id="btn-guide-bottom-back" style="width:100%;margin-top:2px;">
          ← Quay lại Bản Đồ Season ${activeSeason}
        </button>
      </div>
    `;

    const goBack = () => {
      playSeq += 1;
      playingId = null;
      stopVoice();
      sfx.pop();
      mountScene(renderMapScene);
    };
    root.querySelector('#btn-guide-back').onclick = goBack;
    root.querySelector('#btn-guide-bottom-back').onclick = goBack;

    root.querySelectorAll('.guide-season-tab').forEach((btn) => {
      btn.onclick = () => {
        const nextS = Number(btn.dataset.season);
        if (nextS === activeSeason) return;
        playSeq += 1;
        playingId = null;
        peekIds.clear();
        stopVoice();
        sfx.pop();
        activeSeason = nextS;
        render();
      };
    });

    root.querySelector('#btn-mode-bilingual').onclick = () => {
      if (showBilingual) return;
      sfx.pop();
      showBilingual = true;
      setBilingualPref(true);
      peekIds.clear();
      showToast('Đã bật chế độ Song ngữ (Anh + Việt)');
      render();
    };

    root.querySelector('#btn-mode-en-only').onclick = () => {
      if (!showBilingual) return;
      sfx.pop();
      showBilingual = false;
      setBilingualPref(false);
      peekIds.clear();
      showToast('Đã chuyển sang Chỉ Tiếng Anh — chạm từng từ để tra từ điển!');
      render();
    };

    root.querySelectorAll('.btn-guide-peek').forEach((btn) => {
      btn.onclick = () => {
        sfx.pop();
        const id = btn.dataset.id;
        if (peekIds.has(id)) peekIds.delete(id);
        else peekIds.add(id);
        render();
      };
    });

    root.querySelectorAll('.btn-guide-voice').forEach((btn) => {
      btn.onclick = async () => {
        const id = btn.dataset.id;
        if (playingId === id) {
          playSeq += 1;
          playingId = null;
          stopVoice();
          sfx.pop();
          render();
          return;
        }
        const place = data.places.find((x) => x.id === id);
        if (!place) return;
        const mySeq = ++playSeq;
        stopVoice();
        playingId = id;
        render();
        await playVoice({ fileUrl: place.audio, fallbackText: place.textEn, lang: 'en-US' });
        if (mySeq !== playSeq) return;
        playingId = null;
        render();
      };
    });
  }

  ensureGuidesLoaded()
    .then(() => render())
    .catch(() => {
      root.innerHTML = `<div style="padding:24px;text-align:center;">Không tải được Cẩm Nang Địa Điểm. Vui lòng thử lại!</div>`;
    });

  return () => {
    playSeq += 1;
    playingId = null;
    stopVoice();
  };
}
