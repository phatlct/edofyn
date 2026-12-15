import { store, saveState, applySettingsToDOM, showToast, getAdminQaFlags, setAdminQaFlags } from '../core/state.js?v=12.0.2';
import { sfx } from '../fx/sfx-synth.js?v=12.0.2';
import { mountScene } from '../core/scene-manager.js?v=12.0.2';
import { renderMapScene } from '../scenes/map-scene.js?v=12.0.2';
import {
  isSupabaseConfigured,
  cloudIsAdmin,
  cloudAdminFindPlayer,
  cloudAdminSendGift,
  cloudAdminRenamePlayer,
  cloudAdminDeletePlayer,
} from '../services/supabase-client.js?v=12.0.2';

export async function openHiddenAdminModal() {
  const modalRoot = document.getElementById('modal-root');
  const activeItems = store.catalog.filter((i) => i.status === 'active');
  const cloudMode = isSupabaseConfigured();
  const isAdmin = cloudMode ? await cloudIsAdmin() : true;

  if (cloudMode && !isAdmin) {
    showToast('Tài khoản này chưa được cấp quyền Admin trong Supabase.');
    return;
  }

  function renderAdminModal() {
    const qa = getAdminQaFlags();
    modalRoot.innerHTML = `
      <div class="modal-overlay" id="admin-overlay">
        <div class="modal-box" style="max-height:90vh;overflow-y:auto;">
          <div style="display:flex;align-items:center;justify-content:space-between;">
            <strong style="font-size:16px;">Cửa Admin (${cloudMode ? 'Supabase Cloud' : 'Test Cục Bộ'})</strong>
            <button class="icon-btn" id="btn-close-admin">✕</button>
          </div>

          <div style="background:linear-gradient(135deg,#eef2ff,#f5f3ff);border:1.5px solid #a5b4fc;border-radius:14px;padding:10px 12px;display:flex;flex-direction:column;gap:8px;">
            <div style="font-weight:800;font-size:13px;color:#3730a3;">⚡ Chế độ Admin QA (Duyệt nội dung nhanh)</div>
            <button type="button" class="btn ${qa.skipAudio ? 'btn-green' : 'btn-secondary'}" id="btn-admin-skip-audio" style="width:100%;min-height:42px;font-size:13px;">
              ⚡ Skip Audio & Vào nhanh Câu chuyện: ${qa.skipAudio ? 'ĐANG BẬT' : 'ĐANG TẮT'}
            </button>
            <div style="display:flex;gap:6px;">
              <button type="button" class="btn ${qa.unlockAll ? 'btn-primary' : 'btn-secondary'}" id="btn-admin-unlock-all" style="flex:1;min-height:42px;font-size:12.5px;">
                🔓 Unlock All Màn
              </button>
              <button type="button" class="btn ${!qa.unlockAll ? 'btn-primary' : 'btn-secondary'}" id="btn-admin-lock-all" style="flex:1;min-height:42px;font-size:12.5px;">
                🔒 Lock All (Mặc định)
              </button>
            </div>
            <div style="font-size:11.5px;color:#4338ca;line-height:1.4;">
              Trạng thái: <strong>${qa.unlockAll ? 'Đang mở khóa tất cả 62 màn' : 'Khóa theo tiến độ thật'}</strong> · Không làm mất tiến độ đã lưu.
            </div>
          </div>

          <div style="font-weight:700;font-size:13px;margin-top:2px;">Mã Hộ chiếu người nhận (VD: DF-12345):</div>
          <div style="display:flex;gap:6px;">
            <input id="admin-target-code" class="name-input" value="${store.data.player.playerCode}" style="flex:1;" />
            ${cloudMode ? `<button class="btn btn-secondary" id="btn-admin-find" style="min-height:44px;padding:0 12px;">Tìm</button>` : ''}
          </div>
          <div id="admin-search-results" style="font-size:12px;color:var(--text-muted);"></div>

          <div style="font-weight:700;font-size:13px;">1. Tặng quà / Nhân vật VIP ẩn:</div>
          <select id="admin-item-select" class="name-input">
            ${activeItems.map((i) => `<option value="${i.id}">${i.name} (${i.category})</option>`).join('')}
          </select>
          <input id="admin-gift-msg" class="name-input" value="Quà tri ân độc quyền từ Team Nhung nói tiếng Trung!" />
          <button class="btn btn-primary" id="btn-admin-send-gift">Gửi Quà Vào Hòm Thư</button>

          <div style="font-weight:700;font-size:13px;margin-top:4px;">2. Đổi tên / Xóa hồ sơ:</div>
          <div style="display:flex;gap:6px;">
            <input id="admin-rename-input" class="name-input" value="${store.data.player.name}" style="flex:1;" />
            <button class="btn btn-secondary" id="btn-admin-rename" style="min-height:44px;">Đổi tên</button>
          </div>
          ${cloudMode ? `<button class="btn btn-pink" id="btn-admin-delete" style="width:100%;min-height:42px;font-size:13px;">Xóa Hồ Sơ Mã Này</button>` : ''}
        </div>
      </div>
    `;

    modalRoot.querySelector('#btn-close-admin').onclick = () => (modalRoot.innerHTML = '');
    modalRoot.querySelector('#admin-overlay').onclick = (e) => {
      if (e.target.id === 'admin-overlay') modalRoot.innerHTML = '';
    };

    modalRoot.querySelector('#btn-admin-skip-audio').onclick = () => {
      const next = setAdminQaFlags({ skipAudio: !getAdminQaFlags().skipAudio });
      sfx.pop();
      showToast(next.skipAudio ? '⚡ Đã BẬT Skip Audio & Vào nhanh Câu chuyện!' : 'Đã TẮT Skip Audio (về mặc định).');
      renderAdminModal();
      mountScene(renderMapScene);
    };

    modalRoot.querySelector('#btn-admin-unlock-all').onclick = () => {
      setAdminQaFlags({ unlockAll: true });
      sfx.correct();
      showToast('🔓 Đã mở khóa tất cả 62 màn chơi (Season 1–3)!');
      renderAdminModal();
      mountScene(renderMapScene);
    };

    modalRoot.querySelector('#btn-admin-lock-all').onclick = () => {
      setAdminQaFlags({ unlockAll: false });
      sfx.pop();
      showToast('🔒 Đã khóa lại tất cả màn theo tiến độ mặc định!');
      renderAdminModal();
      mountScene(renderMapScene);
    };

    const findBtn = modalRoot.querySelector('#btn-admin-find');
    if (findBtn) {
      findBtn.onclick = async () => {
        const q = modalRoot.querySelector('#admin-target-code').value.trim();
        const rows = await cloudAdminFindPlayer(q);
        const box = modalRoot.querySelector('#admin-search-results');
        if (!rows.length) { box.textContent = 'Không tìm thấy người chơi nào.'; return; }
        box.innerHTML = rows.map((r) => `<div><strong>${r.playerCode}</strong> · ${r.displayName || '(chưa đặt tên)'} · ${r.authProvider} ${r.email ? '('+r.email+')' : ''}</div>`).join('');
      };
    }

    modalRoot.querySelector('#btn-admin-send-gift').onclick = async () => {
      const code = modalRoot.querySelector('#admin-target-code').value.trim();
      const itemId = modalRoot.querySelector('#admin-item-select').value;
      const msg = modalRoot.querySelector('#admin-gift-msg').value.trim() || 'Quà từ Admin!';
      if (cloudMode) {
        const res = await cloudAdminSendGift(code, [itemId], msg);
        if (!res?.ok) { showToast(res?.error || 'Lỗi gửi quà'); return; }
        sfx.correct();
        showToast(`Đã gửi quà Cloud cho ${code}!`);
      } else {
        store.data.inventory.giftInbox.push({ id: `gift_${Date.now()}`, message: msg, itemIds: [itemId], claimed: false });
        saveState();
        sfx.correct();
        showToast('Đã gửi quà cục bộ! Mở Hộ Chiếu để nhận nhé.');
      }
    };

    modalRoot.querySelector('#btn-admin-rename').onclick = async () => {
      const code = modalRoot.querySelector('#admin-target-code').value.trim();
      const newName = modalRoot.querySelector('#admin-rename-input').value.trim();
      if (!newName) return;
      if (cloudMode) {
        const res = await cloudAdminRenamePlayer(code, newName);
        if (!res?.ok) { showToast(res?.error || 'Lỗi đổi tên'); return; }
        showToast(`Đã đổi tên ${code} thành "${newName}" trên Cloud!`);
      } else {
        store.data.player.name = newName;
        saveState();
        applySettingsToDOM();
        showToast(`Đã đổi tên thành "${newName}"!`);
      }
      sfx.pop();
    };

    const delBtn = modalRoot.querySelector('#btn-admin-delete');
    if (delBtn) {
      delBtn.onclick = async () => {
        const code = modalRoot.querySelector('#admin-target-code').value.trim();
        if (!confirm(`Chắc chắn xóa vĩnh viễn hồ sơ ${code}?`)) return;
        const res = await cloudAdminDeletePlayer(code);
        showToast(res?.ok ? `Đã xóa hồ sơ ${code}!` : (res?.error || 'Lỗi xóa'));
      };
    }
  }

  renderAdminModal();
}
