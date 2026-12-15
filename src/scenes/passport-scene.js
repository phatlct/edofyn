import { store, saveStateNow, showToast, getEquippedFrameClass } from '../core/state.js?v=12.0.2';
import { playVoice } from '../core/audio-player.js?v=12.0.2';
import { sfx } from '../fx/sfx-synth.js?v=12.0.2';
import { spawnHearts, spawnCorrectFx } from '../fx/ambient-fx.js?v=12.0.2';
import { mountScene } from '../core/scene-manager.js?v=12.0.2';
import { renderMapScene } from './map-scene.js?v=12.0.2';
import { renderTappableEnglish } from '../core/word-dictionary.js?v=12.0.2';
import { cloudClaimGift, cloudRedeemCode } from '../services/supabase-client.js?v=12.0.2';

const DEMO_GIFTCODES = {
  DOFYN11THANG: ['title_trasua_vip', 'effect_clover'],
};

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SPEAKER_MINI_SVG = `<svg class="ui-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>`;
const CHECK_MINI_SVG = `<svg class="ui-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`;

let activePhraseTab = 'learning'; // 'learning' | 'mastered'

export function renderPassportScene(root) {
  const p = store.data.player;
  const prog = store.data.progress;
  if (!Array.isArray(prog.masteredPhrases)) prog.masteredPhrases = [];
  if (!Array.isArray(prog.unlockedItems)) prog.unlockedItems = [];
  if (!Array.isArray(prog.claimedGiftIds)) prog.claimedGiftIds = [];
  if (!Array.isArray(prog.claimedCodes)) prog.claimedCodes = [];

  const masteredSet = new Set(prog.masteredPhrases);
  const inbox = store.data.inventory.giftInbox.filter((g) => !g.claimed && !prog.claimedGiftIds.includes(g.id));
  const frameClass = getEquippedFrameClass(store.data.inventory.equipped);

  const allPhrases = prog.savedPhrases || [];
  const learningPhrases = allPhrases.filter((ph) => !masteredSet.has(ph.en));
  const masteredPhrases = allPhrases.filter((ph) => masteredSet.has(ph.en));
  const shownPhrases = activePhraseTab === 'learning' ? learningPhrases : masteredPhrases;

  root.innerHTML = `
    <div class="map-wrap">
      <div style="display:flex;align-items:center;justify-content:space-between;">
        <button class="icon-btn" id="btn-pass-back">← Bản đồ</button>
        <strong style="font-size:17px;">Hộ Chiếu Du Lịch</strong>
        <span style="width:42px;"></span>
      </div>

      <div class="card ${frameClass}" style="display:flex;align-items:center;justify-content:space-between;gap:10px;">
        <div>
          <div style="font-size:12px;color:var(--text-muted);">Mã Hộ Chiếu cá nhân:</div>
          <div style="font-size:20px;font-weight:800;color:var(--accent-warm-dark);">${p.playerCode}</div>
        </div>
        <button class="btn btn-secondary" id="btn-copy-code" style="min-height:40px;padding:6px 12px;font-size:13px;">Sao chép</button>
      </div>

      ${
        inbox.length
          ? `<div class="card" style="border-color:#d94c7a;background:#fff5f8;">
              <div style="font-weight:800;color:#b83260;margin-bottom:8px;">Hộp Quà Bé Dofyn (${inbox.length})</div>
              ${inbox
                .map(
                  (g) => `
                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:6px;">
                  <span style="font-size:13px;">${g.message}</span>
                  <button class="btn btn-pink" data-claim="${g.id}" style="min-height:40px;padding:6px 12px;font-size:13px;">Mở quà</button>
                </div>
              `
                )
                .join('')}
            </div>`
          : ''
      }

      <div class="card" style="display:flex;flex-direction:column;gap:8px;">
        <div style="font-weight:800;">Nhập Mã Quà Tặng (Giftcode)</div>
        <div style="display:flex;gap:8px;">
          <input id="giftcode-input" class="name-input" placeholder="Thử nhập: DOFYN11THANG" style="flex:1;" />
          <button class="btn btn-green" id="btn-redeem-code">Nhận</button>
        </div>
      </div>

      <div class="card">
        <div style="font-weight:800;margin-bottom:8px;">Con Dấu Đã Sưu Tầm (${prog.stamps.length})</div>
        <div style="display:flex;flex-wrap:wrap;gap:8px;">
          ${
            prog.stamps.length
              ? prog.stamps.map((s) => `<span class="badge-pill" style="font-size:13px;padding:6px 12px;">${typeof s === 'string' ? s : s.name}</span>`).join('')
              : `<span style="font-size:13px;color:var(--text-muted);">Hoàn thành Tập 1 Hà Nội để nhận con dấu đầu tiên!</span>`
          }
        </div>
      </div>

      <div class="card">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px;">
          <div style="font-weight:800;">Sổ Tay Câu Đã Học (${allPhrases.length})</div>
          <span style="font-size:11.5px;color:var(--text-muted);">Chạm từng từ để tra nghĩa</span>
        </div>

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px;">
          <button type="button" id="tab-phrase-learning" class="btn ${activePhraseTab === 'learning' ? 'btn-primary' : 'btn-secondary'}" style="min-height:40px;padding:6px 10px;font-size:13px;">
            Chưa thuộc (${learningPhrases.length})
          </button>
          <button type="button" id="tab-phrase-mastered" class="btn ${activePhraseTab === 'mastered' ? 'btn-green' : 'btn-secondary'}" style="min-height:40px;padding:6px 10px;font-size:13px;">
            Đã thuộc (${masteredPhrases.length})
          </button>
        </div>

        <div style="display:flex;flex-direction:column;gap:8px;">
          ${
            !allPhrases.length
              ? `<span style="font-size:13px;color:var(--text-muted);">Các câu tiếng Anh thực chiến sẽ tự lưu vào đây sau mỗi tập.</span>`
              : !shownPhrases.length
              ? `<div style="padding:14px;border-radius:12px;background:#fff;text-align:center;font-size:13.5px;color:var(--text-muted);">
                  ${
                    activePhraseTab === 'learning'
                      ? 'Tuyệt vời! Bạn đã thuộc toàn bộ các câu trong sổ tay rồi!'
                      : 'Chưa có câu nào ở mục Đã thuộc. Bấm dấu tick ở tab "Chưa thuộc" khi bạn đã nhớ kỹ nhé!'
                  }
                </div>`
              : shownPhrases
                  .map(
                    (ph) => {
                      const idx = allPhrases.indexOf(ph);
                      const isMastered = masteredSet.has(ph.en);
                      return `
                        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px;border-radius:12px;background:#fff;border:1px solid ${isMastered ? '#bfe8cf' : '#f1e4cc'};">
                          <div style="min-width:0;flex:1;">
                            <div style="font-weight:800;color:#194a7a;line-height:1.35;">${renderTappableEnglish(ph.en)}</div>
                            <div style="font-size:13px;color:var(--text-muted);margin-top:2px;">${ph.vi}</div>
                          </div>
                          <div style="display:flex;align-items:center;gap:6px;flex-shrink:0;">
                            <button type="button" class="icon-btn" data-say="${idx}" title="Nghe đọc" style="min-height:38px;padding:6px 10px;">${SPEAKER_MINI_SVG}</button>
                            <button type="button" class="btn ${isMastered ? 'btn-secondary' : 'btn-green'}" data-toggle-master="${idx}" style="min-height:38px;padding:6px 10px;font-size:12px;">
                              ${isMastered ? 'Ôn lại' : `${CHECK_MINI_SVG} Thuộc`}
                            </button>
                          </div>
                        </div>
                      `;
                    }
                  )
                  .join('')
          }
        </div>
      </div>
    </div>
  `;

  root.querySelector('#btn-pass-back').onclick = () => { sfx.pop(); mountScene(renderMapScene); };
  root.querySelector('#btn-copy-code').onclick = () => {
    navigator.clipboard?.writeText(p.playerCode).catch(() => {});
    sfx.pop();
    showToast(`Đã sao chép mã ${p.playerCode}!`);
  };

  root.querySelector('#tab-phrase-learning').onclick = () => {
    sfx.pop();
    activePhraseTab = 'learning';
    renderPassportScene(root);
  };
  root.querySelector('#tab-phrase-mastered').onclick = () => {
    sfx.pop();
    activePhraseTab = 'mastered';
    renderPassportScene(root);
  };

  root.querySelectorAll('[data-claim]').forEach((btn) => {
    btn.onclick = async () => {
      const g = store.data.inventory.giftInbox.find((x) => x.id === btn.dataset.claim);
      if (!g || g.claimed) return;
      btn.disabled = true;
      btn.textContent = 'Đang mở...';

      if (UUID_RE.test(g.id)) {
        const res = await cloudClaimGift(g.id);
        if (res && res.ok && Array.isArray(res.ownedItems)) {
          res.ownedItems.forEach((id) => {
            if (!store.data.inventory.ownedItems.includes(id)) store.data.inventory.ownedItems.push(id);
          });
        }
      }

      g.claimed = true;
      if (!prog.claimedGiftIds.includes(g.id)) prog.claimedGiftIds.push(g.id);
      (g.itemIds || []).forEach((id) => {
        if (!store.data.inventory.ownedItems.includes(id)) store.data.inventory.ownedItems.push(id);
        if (!prog.unlockedItems.includes(id)) prog.unlockedItems.push(id);
      });
      await saveStateNow();
      sfx.correct();
      spawnHearts(6);
      showToast('Đã nhận quà vào Tủ Đồ & lưu lên Cloud!');
      renderPassportScene(root);
    };
  });

  root.querySelector('#btn-redeem-code').onclick = async () => {
    const codeInput = root.querySelector('#giftcode-input');
    const redeemBtn = root.querySelector('#btn-redeem-code');
    const code = codeInput.value.trim().toUpperCase();
    if (!code) { showToast('Hãy nhập mã quà tặng trước nhé!'); return; }

    redeemBtn.disabled = true;
    redeemBtn.textContent = 'Đang kiểm tra...';

    const cloudRes = await cloudRedeemCode(code);
    if (cloudRes && cloudRes.ok) {
      (cloudRes.ownedItems || cloudRes.added || []).forEach((id) => {
        if (!store.data.inventory.ownedItems.includes(id)) store.data.inventory.ownedItems.push(id);
        if (!prog.unlockedItems.includes(id)) prog.unlockedItems.push(id);
      });
      if (!prog.claimedCodes.includes(code)) prog.claimedCodes.push(code);
      await saveStateNow();
      sfx.correct();
      spawnHearts(8);
      showToast(cloudRes.message || 'Nhận quà Giftcode thành công! Mở Tủ Đồ xem ngay!');
      renderPassportScene(root);
      return;
    }

    if (DEMO_GIFTCODES[code]) {
      if (store.data.inventory.claimedCodes.includes(code) || prog.claimedCodes.includes(code)) {
        sfx.wrong();
        showToast('Bạn đã dùng mã này rồi!');
        renderPassportScene(root);
        return;
      }
      store.data.inventory.claimedCodes.push(code);
      prog.claimedCodes.push(code);
      DEMO_GIFTCODES[code].forEach((id) => {
        if (!store.data.inventory.ownedItems.includes(id)) store.data.inventory.ownedItems.push(id);
        if (!prog.unlockedItems.includes(id)) prog.unlockedItems.push(id);
      });
      await saveStateNow();
      sfx.correct();
      spawnHearts(8);
      showToast('Nhận quà Giftcode thành công! Mở Tủ Đồ xem ngay!');
      renderPassportScene(root);
      return;
    }

    sfx.wrong();
    showToast(cloudRes?.error || 'Mã quà tặng chưa đúng.');
    renderPassportScene(root);
  };

  root.querySelectorAll('[data-say]').forEach((btn) => {
    btn.onclick = () => {
      const ph = allPhrases[Number(btn.dataset.say)];
      if (ph) playVoice({ fallbackText: ph.en, lang: 'en-US' });
    };
  });

  root.querySelectorAll('[data-toggle-master]').forEach((btn) => {
    btn.onclick = () => {
      const ph = allPhrases[Number(btn.dataset.toggleMaster)];
      if (!ph) return;
      const idx = prog.masteredPhrases.indexOf(ph.en);
      if (idx === -1) {
        prog.masteredPhrases.push(ph.en);
        sfx.correct();
        spawnCorrectFx();
        showToast('Đã chuyển sang mục Đã thuộc!');
      } else {
        prog.masteredPhrases.splice(idx, 1);
        sfx.pop();
        showToast('Đã chuyển lại mục Chưa thuộc để ôn thêm!');
      }
      saveStateNow().catch(() => {});
      renderPassportScene(root);
    };
  });
}
