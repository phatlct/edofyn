import { store, saveState, applySettingsToDOM, showToast } from './core/state.js?v=12.0.2';
import { mountScene } from './core/scene-manager.js?v=12.0.2';
import { renderTitleScene } from './scenes/title-scene.js?v=12.0.2';
import { renderMapScene } from './scenes/map-scene.js?v=12.0.2';
import { openSocialDonateModal } from './scenes/social-donate-modal.js?v=12.0.2';
import { openHiddenAdminModal } from './admin/admin-panel.js?v=12.0.2';
import { sfx } from './fx/sfx-synth.js?v=12.0.2';
import { initAuthAndSync } from './services/supabase-client.js?v=12.0.2';
import { initWordTapDelegation } from './core/word-dictionary.js?v=12.0.2';
import { initBgm, syncBgmState } from './core/audio-player.js?v=12.0.2';

function setSplashProgress(pct, text) {
  const bar = document.getElementById('splash-bar-fill');
  const st = document.getElementById('splash-status');
  if (bar) bar.style.width = `${pct}%`;
  if (st && text) st.textContent = text;
}

function hideSplash() {
  const el = document.getElementById('splash-screen');
  if (!el) return;
  el.classList.add('fade-out');
  setTimeout(() => el.remove(), 500);
}

async function bootstrap() {
  const startTime = Date.now();
  setSplashProgress(28, 'Đang tải bản đồ & bài học...');

  try {
    const [brandRes, chaptersRes, catalogRes, dictRes] = await Promise.all([
      fetch('data/brand-config.json?v=12.0.2'),
      fetch('data/chapters.json?v=12.0.2'),
      fetch('data/items-catalog.json?v=12.0.2'),
      fetch('data/word-dictionary.json?v=12.0.2'),
    ]);
    store.brand = await brandRes.json();
    store.chapters = await chaptersRes.json();
    store.catalog = await catalogRes.json();
    store.dictionary = await dictRes.json();
    initWordTapDelegation();
  } catch {
    hideSplash();
    document.getElementById('scene-root').innerHTML = `<div style="padding:24px;">Hãy chạy game qua <code>python -m http.server 8000</code> hoặc GitHub Pages!</div>`;
    return;
  }

  setSplashProgress(68, 'Đang đồng bộ hồ sơ Cloud...');
  try {
    await Promise.race([initAuthAndSync(store, saveState), new Promise((r) => setTimeout(r, 3500))]);
  } catch (e) {
    console.warn('Supabase init fallback offline:', e);
  }

  applySettingsToDOM();
  initBgm();

  document.getElementById('btn-font-toggle').onclick = () => {
    sfx.pop();
    store.data.settings.largeText = !store.data.settings.largeText;
    saveState();
    applySettingsToDOM();
  initBgm();
    showToast(store.data.settings.largeText ? 'Đã bật Chữ Lớn' : 'Đã về cỡ chữ mặc định');
  };

  const bgmBtn = document.getElementById('btn-bgm-toggle');
  if (bgmBtn) {
    bgmBtn.onclick = () => {
      sfx.pop();
      store.data.settings.bgmEnabled = store.data.settings.bgmEnabled === false ? true : false;
      saveState();
      applySettingsToDOM();
      syncBgmState();
      showToast(store.data.settings.bgmEnabled ? 'Đã bật nhạc nền (tự giảm khi đọc)' : 'Đã tắt nhạc nền');
    };
  }

  document.getElementById('btn-speed-toggle').onclick = () => {
    sfx.pop();
    store.data.settings.audioSpeed = store.data.settings.audioSpeed < 1 ? 1.0 : 0.75;
    saveState();
    applySettingsToDOM();
  initBgm();
    showToast(store.data.settings.audioSpeed < 1 ? 'Giọng đọc chậm (0.75x)' : 'Tốc độ đọc chuẩn (1x)');
  };

  document.getElementById('btn-lite-toggle').onclick = () => {
    sfx.pop();
    store.data.settings.liteMode = !store.data.settings.liteMode;
    saveState();
    applySettingsToDOM();
  initBgm();
    showToast(store.data.settings.liteMode ? 'Đã bật Chế Độ Máy Nhẹ' : 'Đã bật đầy đủ hiệu ứng');
  };

  document.getElementById('btn-donate-open').onclick = () => {
    sfx.pop();
    openSocialDonateModal();
  };

  let tapCount = 0;
  let tapTimer = null;
  document.getElementById('btn-dofyn-secret').onclick = () => {
    tapCount += 1;
    clearTimeout(tapTimer);
    tapTimer = setTimeout(() => (tapCount = 0), 1500);
    if (tapCount >= 5) {
      tapCount = 0;
      sfx.correct();
      openHiddenAdminModal();
    }
  };

  if (store.data.player.name) mountScene(renderMapScene);
  else mountScene(renderTitleScene);

  setSplashProgress(100, 'Sẵn sàng lên đường cùng Bé Dofyn!');
  const elapsed = Date.now() - startTime;
  const waitMs = Math.max(0, 1250 - elapsed);
  setTimeout(hideSplash, waitMs);
}

bootstrap();
