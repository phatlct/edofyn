import { store, saveState, AVATAR_PRESETS, applySettingsToDOM, showToast } from '../core/state.js?v=12.0.2';
import { getVietnameseCall } from '../core/text-template.js?v=12.0.2';
import { unlockMobileAudio } from '../core/audio-player.js?v=12.0.2';
import { initSfx, sfx } from '../fx/sfx-synth.js?v=12.0.2';
import { mountScene } from '../core/scene-manager.js?v=12.0.2';
import { renderMapScene } from './map-scene.js?v=12.0.2';
import { getAuthStatus, signInAsGuest, signInWithGoogle, isSupabaseConfigured } from '../services/supabase-client.js?v=12.0.2';

export function renderTitleScene(root) {
  const p = store.data.player;
  const auth = getAuthStatus();

  root.innerHTML = `
    <div class="title-hero" style="background-image:url('assets/images/backgrounds/bg_hanoi.webp?v=12.0.2');">
      <div class="title-header">
        <span class="badge-pill">Nhung nói tiếng Trung · Nhà em Dofyn</span>
        <h1 class="title-logo">Hành Trình Xuyên Việt</h1>
        <div style="font-size:13px;font-weight:700;color:#4e2c14;text-shadow:0 1px 0 rgba(255,255,255,0.85);">
          Vừa học chữ · Vừa thực hành · Vừa khám phá Việt Nam
        </div>
      </div>

      <div class="title-dofyn-stage">
        <img class="title-dofyn-img puppet-idle" src="assets/images/dofyn/dofyn_main.webp?v=12.0.2" alt="Bé Dofyn" />
      </div>

      <div class="card" style="display:flex;flex-direction:column;gap:9px;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
          <div style="font-weight:800;font-size:14px;">Chọn nhân vật đồng hành:</div>
          <span class="badge-pill" style="font-size:11px;">${auth.label}</span>
        </div>
        <div class="avatar-grid" id="avatar-grid"></div>

        <input id="player-name-input" class="name-input" type="text" maxlength="20" placeholder="Nhập tên của bạn (VD: Minh, Lan, Cô Hoa...)" value="${p.name}" />
        <div id="pronoun-preview" style="font-size:12px;color:var(--accent-green);font-weight:700;"></div>

        <button id="btn-start-guest" class="btn btn-primary" style="width:100%;">
          ${auth.isGoogle ? 'Vào Bản Đồ Hành Trình' : 'Chơi Nhanh (Khách · Tự Lưu Cloud)'}
        </button>

        ${!auth.isGoogle ? `
          <button id="btn-login-google" class="btn btn-secondary" style="width:100%;font-size:14px;">
            <svg class="ui-svg" viewBox="0 0 24 24"><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.8 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58l3.7 2.87c2.16-1.99 3.72-4.92 3.72-8.69z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.7-2.87c-.98.66-2.23 1.06-3.58 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.8 23 12 23z"/></svg>
            Đăng Nhập Bằng Gmail (Đồng bộ mọi máy)
          </button>
        ` : ''}
      </div>
    </div>
  `;

  const grid = root.querySelector('#avatar-grid');
  const input = root.querySelector('#player-name-input');
  const preview = root.querySelector('#pronoun-preview');

  function updatePreview() {
    const tmp = { ...store.data.player, name: input.value.trim() || 'Minh' };
    preview.textContent = `Xưng hô trong truyện: "Chào ${getVietnameseCall(tmp)}, đi khám phá Hà Nội nhé!"`;
  }

  function renderGrid() {
    grid.innerHTML = AVATAR_PRESETS.map(
      (a) => `
      <button type="button" class="avatar-tile ${store.data.player.avatarId === a.id ? 'selected' : ''}" data-id="${a.id}" aria-label="${a.id}">
        <img src="${a.img}" alt="Nhân vật Chibi" loading="eager" />
      </button>
    `
    ).join('');
    grid.querySelectorAll('.avatar-tile').forEach((btn) => {
      btn.onclick = () => {
        sfx.pop();
        const found = AVATAR_PRESETS.find((x) => x.id === btn.dataset.id);
        if (found) {
          store.data.player.avatarId = found.id;
          store.data.player.ageGroup = found.ageGroup;
          store.data.player.gender = found.gender;
          saveState();
          renderGrid();
          updatePreview();
        }
      };
    });
  }

  input.oninput = updatePreview;
  renderGrid();
  updatePreview();

  root.querySelector('#btn-start-guest').onclick = async () => {
    initSfx();
    unlockMobileAudio();
    const entered = input.value.trim();
    if (!entered) {
      showToast('Hãy nhập tên của bạn trước nhé!');
      input.focus();
      return;
    }
    store.data.player.name = entered;
    saveState(true);
    const btn = root.querySelector('#btn-start-guest');
    btn.disabled = true;
    btn.textContent = 'Đang lưu hồ sơ...';
    const res = await signInAsGuest(store, saveState);
    if (!res.ok) {
      showToast(`Chơi cục bộ (Cloud chưa sẵn sàng: ${res.error})`);
    } else if (res.mode === 'guest') {
      showToast('Đã tạo hồ sơ Khách trên Cloud!');
    }
    sfx.correct();
    applySettingsToDOM();
    mountScene(renderMapScene);
  };

  const googleBtn = root.querySelector('#btn-login-google');
  if (googleBtn) {
    googleBtn.onclick = async () => {
      initSfx();
      sfx.pop();
      if (input.value.trim()) {
        store.data.player.name = input.value.trim();
        saveState(true);
      }
      if (!isSupabaseConfigured()) {
        showToast('Bạn cần dán Supabase URL & Anon Key vào src/services/supabase-config.js trước nhé!');
        return;
      }
      const res = await signInWithGoogle();
      if (!res.ok) showToast(res.error);
    };
  }
}
