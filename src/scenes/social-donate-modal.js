import { store, saveState, showToast } from '../core/state.js?v=12.0.2';
import { spawnHearts } from '../fx/ambient-fx.js?v=12.0.2';
import { sfx } from '../fx/sfx-synth.js?v=12.0.2';

export function openSocialDonateModal() {
  const brand = store.brand;
  if (!brand) return;
  const modalRoot = document.getElementById('modal-root');

  modalRoot.innerHTML = `
    <div class="modal-overlay" id="donate-overlay">
      <div class="modal-box" style="gap:10px;padding:16px;max-height:92vh;overflow-y:auto;">
        <div style="display:flex;align-items:center;gap:10px;">
          <img src="assets/images/dofyn/dofyn_main.webp?v=12.0.2" alt="Bé Dofyn" style="width:62px;height:62px;object-fit:contain;flex-shrink:0;" class="puppet-idle" />
          <div style="flex:1;min-width:0;">
            <strong style="font-size:16px;display:block;color:var(--text-main);">Góc Nhỏ Nhà Bé Dofyn</strong>
            <div style="font-size:12.5px;line-height:1.4;color:var(--text-muted);margin-top:2px;">
              Game 100% miễn phí! Mời team ly trà sữa tiếp sức làm tập mới hoặc thả tim cổ vũ nhé!
            </div>
          </div>
          <button class="icon-btn" id="btn-close-donate" style="align-self:flex-start;flex-shrink:0;">✕</button>
        </div>

        <div style="background:linear-gradient(135deg,#fffbeb 0%,#fef3c7 100%);border:2px solid #f59e0b;border-radius:16px;padding:12px;display:flex;flex-direction:column;gap:8px;box-shadow:0 6px 18px rgba(245,158,11,0.18);">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
            <span style="font-weight:800;font-size:13.5px;color:#92400e;">☕ Tiếp sức ra thêm tập mới</span>
            <span style="font-size:11px;font-weight:800;background:#f59e0b;color:#fff;padding:2px 8px;border-radius:999px;">Quà tri ân VIP</span>
          </div>
          <button class="btn" id="btn-toggle-qr" style="width:100%;min-height:46px;font-size:14.5px;font-weight:800;color:#fff;background:linear-gradient(135deg,#f59e0b 0%,#d97706 100%);border:none;box-shadow:0 4px 12px rgba(217,119,6,0.35);">
            🧋 Mời Team Ly Trà Sữa / Cà Phê (Mở Mã QR)
          </button>

          <div id="qr-expand-area" class="hidden" style="text-align:center;display:flex;flex-direction:column;gap:8px;padding-top:4px;border-top:1px dashed #f59e0b;">
            <div style="font-size:12.5px;color:#78350f;line-height:1.4;">
              Ghi Mã Hộ chiếu <strong>${store.data.player.playerCode}</strong> trong lời nhắn để team gửi quà tri ân độc quyền vào Hòm Thư nhé!
            </div>
            <div class="qr-frame" style="max-width:210px;margin:0 auto;">
              <img src="${brand.donate.qr_image}" alt="QR Mời ly trà sữa Nhà em Dofyn" />
            </div>
            <div style="display:flex;gap:8px;">
              <a class="btn btn-primary" href="${brand.donate.qr_download}" download="${brand.donate.qr_download_name}" style="flex:1;min-height:40px;font-size:12.5px;">
                Lưu ảnh QR
              </a>
              <button class="btn btn-secondary" id="btn-copy-code-donate" style="flex:1;min-height:40px;font-size:12.5px;">
                Copy ${store.data.player.playerCode}
              </button>
            </div>
          </div>
        </div>

        <button class="btn btn-pink" id="btn-free-heart" style="width:100%;min-height:42px;font-size:13.5px;">
          💖 Gửi 1 Tim Miễn Phí Cổ Vũ Bé Dofyn (${store.data.heartsGiven})
        </button>

        <div class="card" style="padding:10px 12px;display:flex;flex-direction:column;gap:8px;">
          ${brand.channels
            .map(
              (ch, idx) => `
            <div style="${idx > 0 ? 'padding-top:8px;border-top:1px dashed var(--border-gold);' : ''}">
              <div style="font-weight:800;font-size:12.5px;margin-bottom:5px;color:var(--text-main);">
                ${ch.name} <span style="font-weight:600;color:var(--text-muted);">(${ch.handle})</span>
              </div>
              <div style="display:flex;gap:6px;flex-wrap:nowrap;">
                ${ch.links.tiktok ? `<a class="social-link" href="${ch.links.tiktok}" target="_blank" rel="noopener" style="flex:1;padding:6px 8px;font-size:12px;min-height:34px;">TikTok</a>` : ''}
                ${ch.links.facebook ? `<a class="social-link" href="${ch.links.facebook}" target="_blank" rel="noopener" style="flex:1;padding:6px 8px;font-size:12px;min-height:34px;">Facebook</a>` : ''}
                ${ch.links.youtube ? `<a class="social-link" href="${ch.links.youtube}" target="_blank" rel="noopener" style="flex:1;padding:6px 8px;font-size:12px;min-height:34px;">YouTube</a>` : ''}
              </div>
            </div>
          `
            )
            .join('')}
        </div>
      </div>
    </div>
  `;

  modalRoot.querySelector('#btn-close-donate').onclick = () => (modalRoot.innerHTML = '');
  modalRoot.querySelector('#donate-overlay').onclick = (e) => {
    if (e.target.id === 'donate-overlay') modalRoot.innerHTML = '';
  };

  modalRoot.querySelector('#btn-free-heart').onclick = (e) => {
    store.data.heartsGiven += 1;
    saveState();
    sfx.heart();
    spawnHearts(8);
    e.currentTarget.textContent = `💖 Gửi 1 Tim Miễn Phí Cổ Vũ Bé Dofyn (${store.data.heartsGiven})`;
    showToast('Bé Dofyn cảm ơn tình cảm của bạn nhiều lắm!');
  };

  const toggleBtn = modalRoot.querySelector('#btn-toggle-qr');
  const qrArea = modalRoot.querySelector('#qr-expand-area');
  toggleBtn.onclick = () => {
    sfx.pop();
    const isHidden = qrArea.classList.toggle('hidden');
    toggleBtn.textContent = isHidden
      ? '🧋 Mời Team Ly Trà Sữa / Cà Phê (Mở Mã QR)'
      : '▲ Thu gọn mã QR';
    if (!isHidden) {
      qrArea.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  };

  modalRoot.querySelector('#btn-copy-code-donate').onclick = () => {
    navigator.clipboard?.writeText(store.data.player.playerCode).catch(() => {});
    sfx.pop();
    showToast(`Đã copy mã ${store.data.player.playerCode}!`);
  };
}
