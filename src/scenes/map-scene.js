import { store, saveState, showToast, resetProgress, getEquippedFrameClass, syncMilestoneGifts, getAdminQaFlags } from '../core/state.js?v=12.0.2';
import { getVietnameseCall } from '../core/text-template.js?v=12.0.2';
import { sfx } from '../fx/sfx-synth.js?v=12.0.2';
import { renderPlayerRig } from '../fx/puppet-controller.js?v=12.0.2';
import { mountScene } from '../core/scene-manager.js?v=12.0.2';
import { renderStoryScene } from './story-scene.js?v=12.0.2';
import { renderHanoiReviewScene } from './hanoi-review-scene.js?v=12.0.2';
import { renderHalongReviewScene } from './halong-review-scene.js?v=12.0.2';
import { renderCentralReviewScene } from './central-review-scene.js?v=12.0.2';
import { renderSouthReviewScene } from './south-review-scene.js?v=12.0.2';
import { renderNhatrangReviewScene } from './nhatrang-review-scene.js?v=12.0.2';
import { renderDalatReviewScene } from './dalat-review-scene.js?v=12.0.2';
import { renderPhuquocReviewScene } from './phuquoc-review-scene.js?v=12.0.2';
import { renderSapaReviewScene } from './sapa-review-scene.js?v=12.0.2';
import { renderNinhbinhReviewScene } from './ninhbinh-review-scene.js?v=12.0.2';
import { renderDanangReviewScene } from './danang-review-scene.js?v=12.0.2';
import { renderMuineReviewScene } from './muine-review-scene.js?v=12.0.2';
import { renderHagiangReviewScene } from './hagiang-review-scene.js?v=12.0.2';
import { renderSeasonGuideScene } from './season-guide-scene.js?v=12.0.2';
import { renderWardrobeScene } from './wardrobe-scene.js?v=12.0.2';
import { renderPassportScene } from './passport-scene.js?v=12.0.2';
import { renderTitleScene } from './title-scene.js?v=12.0.2';
import { getAuthStatus, linkGuestToGoogle, signInWithGoogle, signOutCloud, isSupabaseConfigured } from '../services/supabase-client.js?v=12.0.2';

const SEASONS_CONFIG = {
  1: {
    id: 1,
    title: 'Season 1 · Xuyên Việt',
    mapTitle: 'Bản Đồ Season 1 · Cùng Leo',
    mapBg: 'assets/images/backgrounds/bg_vietnam_worldmap.webp?v=12.0.2',
    trailPath: 'M 34 16 Q 58 20 71 34 T 63 55 Q 64 72 48 82',
    regions: [
      { num: '1', shortName: 'Hà Nội', subtitle: 'Level 0–1 · Phở, Chợ Đồng Xuân, Văn Miếu', rewardId: 'outfit_nonla', rewardText: 'Nón Lá Phố Cổ & Khung Sen Vàng', x: 34, y: 16, color: '#d9483b', banner: 'assets/images/backgrounds/bg_hanoi.webp?v=12.0.2' },
      { num: '2', shortName: 'Vịnh Hạ Long', subtitle: 'Level 1+–2- · Du Thuyền, Hang Động, Đảo Ti Tốp', rewardId: 'frame_ocean_pearl', rewardText: 'Khung Sóng Ngọc Hạ Long', x: 71, y: 34, color: '#0e8a7d', banner: 'assets/images/backgrounds/bg_halong_deck.webp?v=12.0.2' },
      { num: '3', shortName: 'Huế & Hội An', subtitle: 'Level 2–2+ · Đèn Lồng, Cao Lầu, Đại Nội, Sông Hương', rewardId: 'title_lantern_keeper', rewardText: 'Danh hiệu Người Thắp Đèn Hội An', x: 63, y: 55, color: '#7c3aed', banner: 'assets/images/backgrounds/bg_hoian_bridge_night.webp?v=12.0.2' },
      { num: '4', shortName: 'Sài Gòn & Miền Tây', subtitle: 'Level 3 · Cà Phê Bệt, Bến Thành, Chợ Nổi, Cần Thơ', rewardId: 'outfit_khanran', rewardText: 'Khăn Rằn Miền Tây', x: 48, y: 82, color: '#d97706', banner: 'assets/images/backgrounds/bg_mekong_sunset_farewell.webp?v=12.0.2' },
    ],
  },
  2: {
    id: 2,
    title: 'Season 2 · Mùa Hè',
    mapTitle: 'Bản Đồ Season 2 · Cùng Mia',
    mapBg: 'assets/images/backgrounds/bg_vietnam_worldmap_s2.webp?v=12.0.2',
    trailPath: 'M 70 47 Q 72 60 65 71 Q 46 82 27 84 Q 26 48 34 18',
    regions: [
      { num: '5', shortName: 'Nha Trang', subtitle: 'Đời sống · Khách sạn, Wi-Fi, Biển & Hải sản', rewardId: 'outfit_sunglasses', rewardText: 'Kính Râm Biển Nha Trang (Mở ở bài 5.2)', x: 70, y: 47, color: '#0284c7', banner: 'assets/images/backgrounds/bg_nhatrang_ocean_balcony.webp?v=12.0.2' },
      { num: '6', shortName: 'Đà Lạt', subtitle: 'Đời sống · Mua áo ấm, Nhà thuốc, Cà phê săn mây', rewardId: 'outfit_dalat_scarf', rewardText: 'Bộ Khăn Choàng Len Đà Lạt (Mở ở bài 6.1)', x: 65, y: 71, color: '#16a34a', banner: 'assets/images/backgrounds/bg_dalat_night_market.webp?v=12.0.2' },
      { num: '7', shortName: 'Phú Quốc', subtitle: 'Đời sống · Đặt xe, Đổi size, Tìm đồ thất lạc & Đặt bàn', rewardId: 'outfit_phuquoc_island', rewardText: 'Bộ Đồ Đảo Ngọc Phú Quốc (Mở ở bài 7.1)', x: 27, y: 84, color: '#ea580c', banner: 'assets/images/backgrounds/bg_phuquoc_baisao_beach.webp?v=12.0.2' },
      { num: '8', shortName: 'Sa Pa', subtitle: 'Đời sống · Mua vé cáp treo, Thời tiết & Quà tặng', rewardId: 'outfit_sapa_brocade', rewardText: 'Bộ Đồ Thổ Cẩm Sa Pa (Mở ở bài 8.1)', x: 34, y: 18, color: '#7c3aed', banner: 'assets/images/backgrounds/bg_sapa_cablecar_view.webp?v=12.0.2' },
    ],
  },
  3: {
    id: 3,
    title: 'Season 3 · Sống Thật',
    mapTitle: 'Bản Đồ Season 3 · Hội Thoại 3 Người',
    mapBg: 'assets/images/backgrounds/bg_vietnam_worldmap_s3.webp?v=12.0.2',
    trailPath: 'M 38 26 Q 56 36 56 47 Q 65 58 68 69 Q 42 42 36 12',
    regions: [
      { num: '9', shortName: 'Ninh Bình', subtitle: 'Hội thoại 3 người · Homestay, Tràng An, Cơm Cháy & Hang Múa', rewardId: 'outfit_ninhbinh_trangan', rewardText: 'Bộ Đồ Chèo Đò Tràng An (Mở ở bài 9.2)', x: 38, y: 26, color: '#15803d', banner: 'assets/images/backgrounds/bg_ninhbinh_homestay_yard.webp?v=12.0.2' },
      { num: '10', shortName: 'Đà Nẵng', subtitle: 'Hội thoại 3 người · Siêu thị, Gym, Cắt tóc & Cầu Rồng', rewardId: 'outfit_danang_sporty', rewardText: 'Bộ Đồ Thể Thao Biển Đà Nẵng (Mở ở bài 10.2)', x: 56, y: 47, color: '#0284c7', banner: 'assets/images/backgrounds/bg_danang_supermarket_aisle.webp?v=12.0.2' },
      { num: '11', shortName: 'Mũi Né', subtitle: 'Hội thoại 3 người · Lướt ván, Sức khỏe, Tạp hóa & Đồi Cát Bay', rewardId: 'outfit_muine_surfer', rewardText: 'Bộ Đồ Biển Nắng Gió Mũi Né (Mở ở bài 11.2)', x: 68, y: 69, color: '#d97706', banner: 'assets/images/backgrounds/bg_muine_dunes_sunrise.webp?v=12.0.2' },
      { num: '12', shortName: 'Hà Giang', subtitle: 'Hội thoại 3 người · Thuê xe, Đổ xăng, Cà phê Cổng Trời & Lửa trại Đồng Văn', rewardId: 'outfit_hagiang_pass', rewardText: 'Bộ Áo Phượt Đèo Hà Giang (Mở ở bài 12.2)', x: 36, y: 12, color: '#7c3aed', banner: 'assets/images/backgrounds/bg_hagiang_campfire_stars.webp?v=12.0.2' },
    ],
  },
  4: {
    id: 4,
    title: 'Season 4 · Viên Ngọc Ẩn',
    mapTitle: 'Bản Đồ Season 4 · 4 Người (Kenji & Chloe)',
    mapBg: 'assets/images/backgrounds/bg_vietnam_worldmap_s4.webp?v=12.0.2',
    trailPath: 'M 42 12 Q 52 26 52 38 Q 62 50 64 63 Q 62 76 56 86',
    regions: [
      { num: '13', shortName: 'Cao Bằng', subtitle: 'Hội thoại 4 người · Hội ngộ Chloe, Thác Bản Giốc, Làng Rèn & Bản Làng', x: 42, y: 12, color: '#059669', banner: 'assets/images/backgrounds/bg_caobang_bangioc_waterfall.webp?v=12.0.2' },
      { num: '14', shortName: 'Phong Nha', subtitle: 'Hội thoại 4 người · Hang động, Trekking & Suối Moọc (Sắp mở)', x: 52, y: 38, color: '#0d9488', banner: 'assets/images/backgrounds/bg_caobang_bangioc_waterfall.webp?v=12.0.2' },
      { num: '15', shortName: 'Tây Nguyên', subtitle: 'Hội thoại 4 người · Rẫy cà phê, Măng Đen & Cồng chiêng (Sắp mở)', x: 64, y: 63, color: '#b45309', banner: 'assets/images/backgrounds/bg_dalat_night_market.webp?v=12.0.2' },
      { num: '16', shortName: 'Côn Đảo', subtitle: 'Hội thoại 4 người · Tàu cao tốc, Xe đạp & Bảo tồn rùa biển (Sắp mở)', x: 56, y: 86, color: '#0284c7', banner: 'assets/images/backgrounds/bg_phuquoc_baisao_beach.webp?v=12.0.2' },
    ],
  },
};

function openRegionModal(region, items, done) {
  const modalRoot = document.getElementById('modal-root');
  if (!modalRoot) return;

  const doneCount = items.filter((ch) => done.includes(ch.id)).length;
  const owned = store.data.inventory.ownedItems || [];
  const hasRegionGift = region.rewardId && owned.includes(region.rewardId);

  modalRoot.innerHTML = `
    <div class="modal-overlay" id="region-detail-overlay">
      <div class="region-modal-box">
        <div class="region-modal-hero" style="background-image:url('${region.banner}');">
          <button type="button" class="region-modal-close" id="btn-close-region" aria-label="Đóng">✕</button>
          <div style="position:relative;z-index:2;">
            <span class="badge-pill" style="background:${region.color};color:#fff;border-color:rgba(255,255,255,0.7);font-size:11px;margin-bottom:4px;display:inline-block;">
              Chặng ${region.num} · ${doneCount}/${items.length} hoàn thành
            </span>
            <div style="font-size:18px;font-weight:800;text-shadow:0 2px 6px rgba(0,0,0,0.5);">${region.shortName}</div>
            <div style="font-size:12px;opacity:0.94;margin-top:2px;">${region.subtitle}</div>
            ${region.rewardText ? `<div style="margin-top:6px;display:inline-flex;align-items:center;gap:5px;padding:3px 9px;border-radius:999px;font-size:11px;font-weight:700;background:${hasRegionGift ? 'rgba(22,163,74,0.92)' : 'rgba(15,23,42,0.72)'};color:#fff;border:1px solid rgba(255,255,255,0.45);">${hasRegionGift ? '✓ Đã nhận quà:' : '🎁 Quà chặng:'} ${region.rewardText}</div>` : ''}
          </div>
        </div>

        <div class="region-modal-list">
          ${items.map((ch) => {
            const isCompleted = done.includes(ch.id);
            const isUnlocked = getAdminQaFlags().unlockAll || ch.unlocked_by_default || done.includes(ch.requires);
            const isReview = ch.type === 'review_hub';
            const isPlayable = isUnlocked && !ch.coming_soon;
            const action = isReview
              ? (ch.id === 'hagiang_review_hub' ? 'review_hagiang'
                : ch.id === 'muine_review_hub' ? 'review_muine'
                : ch.id === 'danang_review_hub' ? 'review_danang'
                : ch.id === 'ninhbinh_review_hub' ? 'review_ninhbinh'
                : ch.id === 'sapa_review_hub' ? 'review_sapa'
                : ch.id === 'phuquoc_review_hub' ? 'review_phuquoc'
                : ch.id === 'dalat_review_hub' ? 'review_dalat'
                : ch.id === 'nhatrang_review_hub' ? 'review_nhatrang'
                : ch.id === 'south_review_hub' ? 'review_south'
                : ch.id === 'central_review_hub' ? 'review_central'
                : ch.id === 'halong_review_bay' ? 'review_halong'
                : 'review_hanoi')
              : 'story';

            return `
              <div class="chapter-card ${isPlayable && !isCompleted ? 'active-next' : ''} ${!isPlayable ? 'locked' : ''}" style="${isReview ? 'border-color:#7bc9a0;background:#f4fcf7;' : ''}">
                <div style="display:flex;align-items:center;gap:10px;min-width:0;">
                  <div style="width:38px;height:38px;border-radius:12px;background:${isReview ? '#dcf5e7' : (isCompleted ? '#e7f8ee' : '#fff3d6')};border:1.5px solid ${isReview ? '#7bc9a0' : 'var(--border-gold)'};display:flex;align-items:center;justify-content:center;font-weight:800;font-size:13px;color:${isReview ? '#1f7045' : 'var(--accent-warm-dark)'};flex-shrink:0;">
                    ${isCompleted ? '✓' : ch.order}
                  </div>
                  <div style="min-width:0;">
                    <div style="font-weight:800;font-size:13.5px;line-height:1.25;">${ch.city}: ${ch.title}</div>
                    <div style="font-size:11.5px;color:var(--text-muted);margin-top:2px;">${ch.level}</div>
                  </div>
                </div>
                ${
                  isPlayable
                    ? `<button class="btn ${isReview ? 'btn-green' : 'btn-primary'}" data-action="${action}" data-ep="${ch.file || ''}" style="min-height:38px;padding:7px 11px;font-size:12.5px;flex-shrink:0;">${isReview ? 'Ôn bài' : (isCompleted ? 'Chơi lại' : 'Đi ngay')}</button>`
                    : `<span class="badge-pill" style="flex-shrink:0;font-size:11px;">${ch.coming_soon ? 'Sắp mở' : 'Khóa'}</span>`
                }
              </div>
            `;
          }).join('')}
        </div>
      </div>
    </div>
  `;

  const closeModal = () => { modalRoot.innerHTML = ''; };
  modalRoot.querySelector('#btn-close-region').onclick = () => { sfx.pop(); closeModal(); };
  modalRoot.querySelector('#region-detail-overlay').onclick = (e) => {
    if (e.target.id === 'region-detail-overlay') { sfx.pop(); closeModal(); }
  };

  modalRoot.querySelectorAll('button[data-action]').forEach((btn) => {
    btn.onclick = () => {
      sfx.pop();
      closeModal();
      const act = btn.dataset.action;
      if (act === 'review_hanoi') mountScene(renderHanoiReviewScene);
      else if (act === 'review_halong') mountScene(renderHalongReviewScene);
      else if (act === 'review_central') mountScene(renderCentralReviewScene);
      else if (act === 'review_south') mountScene(renderSouthReviewScene);
      else if (act === 'review_nhatrang') mountScene(renderNhatrangReviewScene);
      else if (act === 'review_dalat') mountScene(renderDalatReviewScene);
      else if (act === 'review_phuquoc') mountScene(renderPhuquocReviewScene);
      else if (act === 'review_sapa') mountScene(renderSapaReviewScene);
      else if (act === 'review_ninhbinh') mountScene(renderNinhbinhReviewScene);
      else if (act === 'review_danang') mountScene(renderDanangReviewScene);
      else if (act === 'review_muine') mountScene(renderMuineReviewScene);
      else if (act === 'review_hagiang') mountScene(renderHagiangReviewScene);
      else mountScene(renderStoryScene, { episodeFile: btn.dataset.ep });
    };
  });
}

export function renderMapScene(root) {
  const done = store.data.progress.completedEpisodes;
  const unclaimedCount = store.data.inventory.giftInbox.filter((g) => !g.claimed).length;
  const auth = getAuthStatus();
  syncMilestoneGifts(store.data);
  const eq = store.data.inventory.equipped || {};
  const frameClass = getEquippedFrameClass(eq);
  const eqTitle = store.catalog.find((i) => i.id === eq.title);

  const rawSeason = Number(store.data.settings.activeSeason || 1);
  const activeSeason = SEASONS_CONFIG[rawSeason] ? rawSeason : 1;
  const seasonCfg = SEASONS_CONFIG[activeSeason];

  const s1Chapters = store.chapters.filter((ch) => (ch.season || 1) === 1);
  const s2Chapters = store.chapters.filter((ch) => ch.season === 2);
  const s3Chapters = store.chapters.filter((ch) => ch.season === 3);
  const s4Chapters = store.chapters.filter((ch) => ch.season === 4);
  const s1Done = s1Chapters.filter((ch) => done.includes(ch.id)).length;
  const s2Done = s2Chapters.filter((ch) => done.includes(ch.id)).length;
  const s3Done = s3Chapters.filter((ch) => done.includes(ch.id)).length;
  const s4Done = s4Chapters.filter((ch) => done.includes(ch.id)).length;

  const curChapters = activeSeason === 4 ? s4Chapters : (activeSeason === 3 ? s3Chapters : (activeSeason === 2 ? s2Chapters : s1Chapters));
  const curDone = activeSeason === 4 ? s4Done : (activeSeason === 3 ? s3Done : (activeSeason === 2 ? s2Done : s1Done));

  const regionGroups = seasonCfg.regions.map((meta) => {
    const items = curChapters.filter((ch) => (ch.province || '').startsWith(`Chặng ${meta.num}`));
    const doneCount = items.filter((ch) => done.includes(ch.id)).length;
    const adminUnlockAll = getAdminQaFlags().unlockAll;
    const hasUnlocked = items.some((ch) => (adminUnlockAll || ch.unlocked_by_default || done.includes(ch.requires)) && !ch.coming_soon);
    const hasNextPlayable = items.some((ch) => (adminUnlockAll || ch.unlocked_by_default || done.includes(ch.requires)) && !ch.coming_soon && !done.includes(ch.id));
    const allComingSoon = items.length > 0 && items.every((ch) => ch.coming_soon);
    const allDone = items.length > 0 && doneCount === items.length;
    return { meta, items, doneCount, hasUnlocked, hasNextPlayable, allComingSoon, allDone };
  });

  const epilogue = curChapters.find((ch) => ch.type === 'epilogue') || null;
  const epiDone = epilogue ? done.includes(epilogue.id) : false;
  const epiUnlocked = epilogue ? (getAdminQaFlags().unlockAll || epilogue.unlocked_by_default || done.includes(epilogue.requires)) && !epilogue.coming_soon : false;

  root.innerHTML = `
    <div class="map-wrap">
      <div class="card ${frameClass}" style="display:flex;flex-direction:column;gap:8px;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;">
          <div style="display:flex;align-items:center;gap:10px;">
            ${renderPlayerRig('mini')}
            <div>
              <div style="font-weight:800;font-size:16px;display:flex;align-items:center;gap:6px;flex-wrap:wrap;"><span>Chào ${getVietnameseCall()}!</span>${eqTitle ? `<span class="badge-pill" style="font-size:10.5px;background:${eqTitle.badge_color || '#d97706'};color:#fff;border-color:transparent;">${eqTitle.name}</span>` : ''}</div>
              <div style="font-size:12px;color:var(--text-muted);">Hộ chiếu: <strong>${store.data.player.playerCode}</strong> · ${auth.label}</div>
            </div>
          </div>
          <button class="btn btn-secondary" id="btn-edit-profile" style="min-height:40px;padding:6px 12px;font-size:13px;">Đổi</button>
        </div>
        ${!auth.isGoogle ? `
          <button class="btn btn-secondary" id="btn-link-gmail" style="width:100%;min-height:38px;font-size:12.5px;background:#fffdf8;">
            Liên kết Gmail để đồng bộ điện thoại & máy tính
          </button>
        ` : ''}
      </div>

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
        <button class="btn btn-secondary" id="btn-open-passport">
          Hộ Chiếu ${unclaimedCount ? `(+${unclaimedCount} quà)` : ''}
        </button>
        <button class="btn btn-secondary" id="btn-open-wardrobe">
          Tủ Đồ (${store.data.inventory.ownedItems.length})
        </button>
      </div>

      <div class="season-switcher">
        <button type="button" class="season-tab-btn ${activeSeason === 1 ? 'is-active' : ''}" data-season="1">
          <span class="season-tab-title">Season 1</span>
          <span class="season-tab-sub">Leo · ${s1Done}/${s1Chapters.length}</span>
        </button>
        <button type="button" class="season-tab-btn ${activeSeason === 2 ? 'is-active' : ''}" data-season="2">
          <span class="season-tab-title">Season 2</span>
          <span class="season-tab-sub">Mia · ${s2Done}/${s2Chapters.length}</span>
        </button>
        <button type="button" class="season-tab-btn ${activeSeason === 3 ? 'is-active' : ''}" data-season="3">
          <span class="season-tab-title">Season 3</span>
          <span class="season-tab-sub">Kenji · ${s3Done}/${s3Chapters.length}</span>
        </button>
        <button type="button" class="season-tab-btn ${activeSeason === 4 ? 'is-active' : ''}" data-season="4">
          <span class="season-tab-title">S4 <span class="season-new-badge">MỚI</span></span>
          <span class="season-tab-sub">4 Người · ${s4Done}/${s4Chapters.length}</span>
        </button>
      </div>

      <div class="vn-map-board" style="background-image:url('${seasonCfg.mapBg}');">
        <div class="vn-map-topbar">
          <span class="vn-map-title-pill">${seasonCfg.mapTitle}</span>
          <span class="vn-map-progress-pill">★ ${curDone}/${curChapters.length} bài</span>
        </div>

        <svg class="vn-map-trail" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <path d="${seasonCfg.trailPath}" fill="none" stroke="rgba(255,255,255,0.88)" stroke-width="1.3" stroke-dasharray="2.4 2.2" stroke-linecap="round" />
        </svg>

        ${regionGroups.map((g, idx) => {
          const statusText = g.allDone
            ? '★ Hoàn thành'
            : g.allComingSoon
              ? 'Sắp mở'
              : !g.hasUnlocked
                ? '🔒 Chưa mở'
                : `${g.doneCount}/${g.items.length} bài · Mở ngay`;
          return `
            <button
              type="button"
              class="vn-region-pin ${(!g.hasUnlocked || g.allComingSoon) ? 'is-locked' : ''} ${g.hasNextPlayable ? 'is-active-region' : ''}"
              data-region-idx="${idx}"
              style="left:${g.meta.x}%;top:${g.meta.y}%;--pin-color:${g.meta.color};"
            >
              <span class="vn-pin-num">${g.allDone ? '★' : g.meta.num}</span>
              <span class="vn-pin-text">
                <span class="vn-pin-name">${g.meta.shortName}</span>
                <span class="vn-pin-meta">${statusText}</span>
              </span>
            </button>
          `;
        }).join('')}

        <div class="vn-map-hint">Chạm vào từng vùng trên bản đồ để xem bài học</div>
      </div>

      <div class="card" style="background:linear-gradient(135deg,#f0f9ff 0%,#fffdf8 100%);border:1.5px solid #7dd3fc;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:11px 13px;">
        <div style="display:flex;align-items:center;gap:10px;min-width:0;">
          <div style="width:40px;height:40px;border-radius:12px;background:linear-gradient(135deg,#0284c7,#0369a1);color:#fff;display:flex;align-items:center;justify-content:center;font-size:18px;flex-shrink:0;">
            📖
          </div>
          <div style="min-width:0;">
            <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;">
              <span style="font-weight:800;font-size:13.5px;color:#0c4a6e;">Phụ Bản: Cẩm Nang Season ${activeSeason}</span>
              <span class="badge-pill" style="font-size:10px;padding:1px 7px;background:#e0f2fe;color:#0369a1;border-color:#7dd3fc;">Tùy chọn</span>
            </div>
            <div style="font-size:11.5px;color:var(--text-muted);margin-top:2px;">Đọc song ngữ 4 địa điểm · Có giọng đọc & chạm từ tra từ điển</div>
          </div>
        </div>
        ${activeSeason <= 3 ? `<button type="button" class="btn btn-primary" id="btn-open-season-guide" style="min-height:38px;padding:7px 11px;font-size:12.5px;flex-shrink:0;">Đọc ngay</button>` : `<span class="badge-pill" style="flex-shrink:0;font-size:11px;">Sắp mở</span>`}
      </div>

      ${epilogue ? (() => {
        const isS2 = activeSeason === 2;
        const isS3 = activeSeason === 3;
        const cardBg = isS3
          ? 'linear-gradient(135deg,#ecfdf5 0%,#fef3c7 58%,#fde68a 100%)'
          : (isS2
            ? 'linear-gradient(135deg,#eef2ff 0%,#e0e7ff 52%,#fef3c7 100%)'
            : 'linear-gradient(135deg,#fff8e6 0%,#ffe9c2 100%)');
        const cardBorder = isS3 ? '#059669' : (isS2 ? '#6366f1' : '#e0a33a');
        const iconBg = epiDone ? '#1f7045' : (isS3 ? '#059669' : (isS2 ? '#4f46e5' : '#d97706'));
        const tagColor = isS3 ? '#047857' : (isS2 ? '#4338ca' : '#9a4a00');
        const subColor = isS3 ? '#065f46' : (isS2 ? '#3730a3' : '#6e4720');
        const epiIcon = epiDone ? '★' : (isS3 ? '🌅' : '✈');
        const epiTitle = epilogue.title || (isS3 ? 'Bữa Sáng Đồng Văn & Lời Mời Sang Season 4' : (isS2 ? 'Giải Cứu Vali Quá Cân' : 'Tạm Biệt Leo'));
        const unlockHint = epilogue.unlock_hint || (isS3 ? 'Hoàn thành Bài 12.4 Hà Giang để mở khóa' : (isS2 ? 'Hoàn thành Bài 8.4 Sa Pa để mở khóa' : 'Hoàn thành Bài 4.4 Cần Thơ để mở khóa'));
        const ctaLabel = epilogue.cta_label || (isS3 ? 'Ăn Sáng Đồng Văn' : (isS2 ? 'Ra Nội Bài' : 'Đi tiễn Leo'));
        return `
        <div class="card" style="background:${cardBg};border:2px solid ${cardBorder};display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 14px;${!epiUnlocked ? 'opacity:0.78;' : ''}">
          <div style="display:flex;align-items:center;gap:10px;min-width:0;">
            <div style="width:42px;height:42px;border-radius:14px;background:${iconBg};color:#fff;display:flex;align-items:center;justify-content:center;font-size:18px;font-weight:800;flex-shrink:0;box-shadow:0 3px 8px rgba(45,25,10,0.22);">
              ${epiIcon}
            </div>
            <div style="min-width:0;">
              <div style="font-size:11px;font-weight:800;color:${tagColor};text-transform:uppercase;letter-spacing:0.3px;">Phụ Bản Kết Season ${activeSeason}</div>
              <div style="font-weight:800;font-size:14px;color:#2f1b0c;">${epilogue.city}: ${epiTitle}</div>
              <div style="font-size:11.5px;color:${subColor};">${epiUnlocked ? epilogue.level : unlockHint}</div>
            </div>
          </div>
          ${
            epiUnlocked
              ? `<button class="btn btn-primary" id="epilogue-card-btn" style="min-height:38px;padding:7px 12px;font-size:12.5px;flex-shrink:0;">${epiDone ? 'Chơi lại' : ctaLabel}</button>`
              : `<span class="badge-pill" style="flex-shrink:0;font-size:11px;">🔒 Khóa</span>`
          }
        </div>
        `;
      })() : ''}

      <div style="margin-top:4px;padding-top:10px;border-top:1.5px dashed var(--border-soft);display:grid;grid-template-columns:1fr 1fr;gap:8px;">
        <button class="btn btn-secondary" id="btn-reset-game" style="min-height:42px;font-size:13px;color:#a83b24;border-color:#ebc1b6;background:#fff8f6;">
          Chơi lại từ đầu
        </button>
        <button class="btn btn-secondary" id="btn-signout-game" style="min-height:42px;font-size:13px;">
          Đăng xuất
        </button>
      </div>
    </div>
  `;

  const guideBtn = root.querySelector('#btn-open-season-guide');
  if (guideBtn) {
    guideBtn.onclick = () => {
      sfx.pop();
      mountScene(renderSeasonGuideScene, { season: activeSeason });
    };
  }

  root.querySelectorAll('.season-tab-btn').forEach((btn) => {
    btn.onclick = () => {
      const nextSeason = Number(btn.dataset.season);
      if (nextSeason === activeSeason) return;
      sfx.pop();
      store.data.settings.activeSeason = nextSeason;
      saveState(true);
      renderMapScene(root);
    };
  });

  const epiBtn = root.querySelector('#epilogue-card-btn');
  if (epiBtn && epilogue) {
    epiBtn.onclick = () => {
      sfx.pop();
      mountScene(renderStoryScene, { episodeFile: epilogue.file });
    };
  }

  root.querySelectorAll('.vn-region-pin').forEach((btn) => {
    btn.onclick = () => {
      sfx.pop();
      const group = regionGroups[Number(btn.dataset.regionIdx)];
      if (group) openRegionModal(group.meta, group.items, done);
    };
  });

  const linkBtn = root.querySelector('#btn-link-gmail');
  if (linkBtn) {
    linkBtn.onclick = async () => {
      sfx.pop();
      if (!isSupabaseConfigured()) {
        showToast('Chưa nối Supabase (dán URL & Key vào supabase-config.js trước nhé!)');
        return;
      }
      const res = auth.mode === 'guest' ? await linkGuestToGoogle() : await signInWithGoogle();
      if (!res.ok) showToast(res.error);
    };
  }

  root.querySelector('#btn-open-passport').onclick = () => { sfx.pop(); mountScene(renderPassportScene); };
  root.querySelector('#btn-open-wardrobe').onclick = () => { sfx.pop(); mountScene(renderWardrobeScene); };
  root.querySelector('#btn-edit-profile').onclick = () => { sfx.pop(); mountScene(renderTitleScene); };

  root.querySelector('#btn-reset-game').onclick = () => {
    sfx.pop();
    const modalRoot = document.getElementById('modal-root');
    modalRoot.innerHTML = `
      <div class="modal-overlay" id="reset-overlay">
        <div class="modal-box" style="text-align:center;">
          <strong style="font-size:16px;color:#8c2d19;">Chơi lại từ đầu?</strong>
          <div style="font-size:13px;color:var(--text-muted);">
            Toàn bộ bài đã học, con dấu hộ chiếu và tên nhân vật sẽ được đặt lại về ban đầu (các món quà VIP đã nhận vẫn được giữ nguyên).
          </div>
          <div style="display:flex;gap:8px;margin-top:6px;">
            <button class="btn btn-secondary" id="btn-cancel-reset" style="flex:1;">Hủy</button>
            <button class="btn btn-pink" id="btn-confirm-reset" style="flex:1;">Đặt lại ngay</button>
          </div>
        </div>
      </div>
    `;
    modalRoot.querySelector('#btn-cancel-reset').onclick = () => (modalRoot.innerHTML = '');
    modalRoot.querySelector('#reset-overlay').onclick = (e) => {
      if (e.target.id === 'reset-overlay') modalRoot.innerHTML = '';
    };
    modalRoot.querySelector('#btn-confirm-reset').onclick = async () => {
      const btn = modalRoot.querySelector('#btn-confirm-reset');
      btn.disabled = true;
      btn.textContent = 'Đang xóa trên Cloud...';
      const res = await resetProgress();
      modalRoot.innerHTML = '';
      if (res && !res.ok) {
        showToast('Lỗi đồng bộ Cloud: ' + res.error);
      } else {
        showToast('Đã xóa tiến độ trên cả máy & Cloud!');
      }
      mountScene(renderTitleScene);
    };
  };

  root.querySelector('#btn-signout-game').onclick = async () => {
    sfx.pop();
    await signOutCloud();
    localStorage.removeItem('dofyn_eng_state_v2');
    window.location.reload();
  };
}
