import { store, saveStateNow, applySettingsToDOM, showToast, getEquippedFrameClass, getDofynImg } from '../core/state.js?v=12.0.2';
import { sfx } from '../fx/sfx-synth.js?v=12.0.2';
import { mountScene } from '../core/scene-manager.js?v=12.0.2';
import { renderMapScene } from './map-scene.js?v=12.0.2';
import { renderPlayerRig } from '../fx/puppet-controller.js?v=12.0.2';
import { spawnCloverRain } from '../fx/ambient-fx.js?v=12.0.2';

const CAT_META = {
  all: { label: 'Tất cả', icon: '🎒', short: 'Tất cả' },
  outfit: { label: 'Trang phục', icon: '👕', short: 'Trang phục' },
  frame: { label: 'Khung', icon: '🖼️', short: 'Khung' },
  title: { label: 'Danh hiệu', icon: '🏷️', short: 'Danh hiệu' },
  special: { label: 'Đặc biệt', icon: '✨', short: 'Đặc biệt' },
};

const OUTFIT_PREVIEWS = {
  outfit_nonla: 'assets/images/dofyn/dofyn_nonla.webp?v=12.0.2',
  outfit_khanran: 'assets/images/dofyn/dofyn_khanran.webp?v=12.0.2',
  outfit_sunglasses: 'assets/images/dofyn/dofyn_nhatrang.webp?v=12.0.2',
  outfit_dalat_scarf: 'assets/images/dofyn/dofyn_dalat.webp?v=12.0.2',
  outfit_phuquoc_island: 'assets/images/dofyn/dofyn_phuquoc.webp?v=12.0.2',
  outfit_sapa_brocade: 'assets/images/dofyn/dofyn_sapa.webp?v=12.0.2',
  outfit_ninhbinh_trangan: 'assets/images/dofyn/dofyn_ninhbinh.webp?v=12.0.2',
};

let activeTab = 'all';
let selectedItemId = null;

function getItemCategory(item) {
  return item.category || item.slot || 'special';
}

function getTabKey(item) {
  const c = getItemCategory(item);
  if (c === 'outfit' || c === 'frame' || c === 'title') return c;
  return 'special';
}

function renderSlotVisual(item, large = false) {
  const cat = getItemCategory(item);
  const sz = large ? 62 : 56;

  if (cat === 'outfit') {
    const src = item.preview || OUTFIT_PREVIEWS[item.id] || 'assets/images/dofyn/dofyn_main.webp?v=12.0.2';
    return `
      <div style="width:${sz}px;height:${sz}px;border-radius:14px;background:radial-gradient(circle at 50% 40%,#fffdf6 0%,#fdecc8 100%);display:flex;align-items:center;justify-content:center;overflow:hidden;border:1.5px solid #e7c98f;flex-shrink:0;">
        <img src="${src}" alt="${item.name}" style="width:${sz - 4}px;height:${sz - 4}px;object-fit:contain;filter:drop-shadow(0 3px 4px rgba(45,25,10,0.2));" />
      </div>
    `;
  }

  if (cat === 'frame') {
    const isOcean = item.id === 'frame_ocean_pearl';
    const isSkyWings = item.id === 'frame_s2_sky_wings';
    const borderCol = isSkyWings ? '#6366f1' : (isOcean ? '#0ea5e9' : '#f59e0b');
    const bgGrad = isSkyWings
      ? 'linear-gradient(135deg,#e0e7ff 0%,#fef3c7 100%)'
      : (isOcean
          ? 'linear-gradient(135deg,#e0f2fe 0%,#ccfbf1 100%)'
          : 'linear-gradient(135deg,#fef3c7 0%,#fde68a 100%)');
    const glyph = isSkyWings ? '✈️' : (isOcean ? '🌊' : '🪷');
    const labelCol = isSkyWings ? '#4338ca' : (isOcean ? '#0369a1' : '#92400e');
    return `
      <div style="width:${sz}px;height:${sz}px;border-radius:14px;background:${bgGrad};border:3px solid ${borderCol};box-shadow:inset 0 0 0 2px rgba(255,255,255,0.85),0 2px 6px rgba(0,0,0,0.1);display:flex;flex-direction:column;align-items:center;justify-content:center;flex-shrink:0;">
        <span style="font-size:${large ? 22 : 20}px;line-height:1;">${glyph}</span>
        <span style="font-size:8.5px;font-weight:800;color:${labelCol};margin-top:2px;letter-spacing:0.3px;">KHUNG</span>
      </div>
    `;
  }

  if (cat === 'title') {
    const col = item.badge_color || '#d97706';
    return `
      <div style="width:${sz}px;height:${sz}px;border-radius:14px;background:linear-gradient(145deg,${col}22 0%,${col}10 100%);border:1.5px solid ${col}66;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;flex-shrink:0;padding:4px;">
        <span style="font-size:${large ? 20 : 18}px;line-height:1;">🏅</span>
        <span style="display:inline-block;padding:2px 6px;border-radius:999px;background:${col};color:#fff;font-size:8px;font-weight:800;letter-spacing:0.2px;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">TITLE</span>
      </div>
    `;
  }

  return `
    <div style="width:${sz}px;height:${sz}px;border-radius:14px;background:linear-gradient(145deg,#dcfce7 0%,#fef9c3 100%);border:1.5px solid #86efac;display:flex;align-items:center;justify-content:center;font-size:${large ? 26 : 24}px;flex-shrink:0;">
      ${item.id === 'effect_clover' ? '🍀' : '✨'}
    </div>
  `;
}

export function renderWardrobeScene(root) {
  const owned = store.data.inventory.ownedItems || [];
  const equipped = store.data.inventory.equipped || {};
  const frameClass = getEquippedFrameClass(equipped);
  const eqOutfit = store.catalog.find((i) => i.id === equipped.outfit);
  const eqFrame = store.catalog.find((i) => i.id === equipped.frame);
  const eqTitle = store.catalog.find((i) => i.id === equipped.title);

  const visibleItems = store.catalog.filter((item) => {
    if (item.status && item.status !== 'active') return false;
    if (item.visibility === 'hidden_until_owned' && !owned.includes(item.id)) return false;
    return true;
  });

  // Sort: outfits first, then frames, then titles, then special; owned before locked within same category
  const catOrder = { outfit: 0, frame: 1, title: 2, special: 3 };
  visibleItems.sort((a, b) => {
    const ca = catOrder[getTabKey(a)] ?? 9;
    const cb = catOrder[getTabKey(b)] ?? 9;
    if (ca !== cb) return ca - cb;
    const oa = owned.includes(a.id) ? 0 : 1;
    const ob = owned.includes(b.id) ? 0 : 1;
    return oa - ob;
  });

  const hasSpecial = visibleItems.some((i) => getTabKey(i) === 'special');
  const tabs = hasSpecial ? ['all', 'outfit', 'frame', 'title', 'special'] : ['all', 'outfit', 'frame', 'title'];
  if (!tabs.includes(activeTab)) activeTab = 'all';

  const filteredItems = activeTab === 'all'
    ? visibleItems
    : visibleItems.filter((i) => getTabKey(i) === activeTab);

  if (!selectedItemId || !filteredItems.some((i) => i.id === selectedItemId)) {
    selectedItemId = filteredItems[0]?.id || null;
  }
  const selectedItem = filteredItems.find((i) => i.id === selectedItemId) || null;
  const ownedVisibleCount = visibleItems.filter((i) => owned.includes(i.id)).length;

  const toggleEquip = (item) => {
    const cat = getItemCategory(item);
    const turningOn = store.data.inventory.equipped[cat] !== item.id;
    store.data.inventory.equipped[cat] = turningOn ? item.id : null;
    saveStateNow().catch(() => {});
    applySettingsToDOM();
    if (turningOn && item.id === 'effect_clover') spawnCloverRain(14);
    showToast(turningOn ? `Đã trang bị: ${item.name}!` : `Đã tháo: ${item.name}`);
    renderWardrobeScene(root);
  };

  root.innerHTML = `
    <div class="map-wrap" style="gap:10px;">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
        <button class="icon-btn" id="btn-wardrobe-back">← Bản đồ</button>
        <strong style="font-size:17px;">🎒 Rương Đồ Du Lịch</strong>
        <span class="badge-pill" style="font-size:11.5px;background:#fef3c7;color:#92400e;border-color:#f59e0b;">${ownedVisibleCount}/${visibleItems.length}</span>
      </div>

      <!-- Compact Stage Preview -->
      <div class="card ${frameClass}" style="text-align:center;padding:14px 12px 12px;">
        <div style="display:flex;align-items:flex-end;justify-content:center;gap:14px;">
          ${renderPlayerRig('wardrobe')}
          <img src="${getDofynImg()}" alt="Bé Dofyn" class="puppet-idle" style="width:88px;height:104px;object-fit:contain;filter:drop-shadow(0 6px 10px rgba(45,25,10,0.2));" />
        </div>
        ${eqTitle ? `<div style="margin-top:6px;"><span class="badge-pill" style="background:${eqTitle.badge_color || '#d97706'};color:#fff;border-color:transparent;font-size:12px;">🏅 ${eqTitle.name}</span></div>` : ''}
        <div style="display:flex;flex-wrap:wrap;justify-content:center;gap:6px;margin-top:8px;">
          <span class="badge-pill" style="font-size:11px;background:${eqOutfit ? '#fff7ed' : '#f8fafc'};color:${eqOutfit ? '#c2410c' : '#64748b'};border-color:${eqOutfit ? '#fdba74' : '#e2e8f0'};">👕 ${eqOutfit ? eqOutfit.name : 'Mặc định'}</span>
          <span class="badge-pill" style="font-size:11px;background:${eqFrame ? '#ecfeff' : '#f8fafc'};color:${eqFrame ? '#0e7490' : '#64748b'};border-color:${eqFrame ? '#67e8f9' : '#e2e8f0'};">🖼️ ${eqFrame ? eqFrame.name : 'Chưa gắn khung'}</span>
        </div>
      </div>

      <!-- Chest Category Tabs -->
      <div style="display:flex;gap:6px;overflow-x:auto;padding:2px 0;-webkit-overflow-scrolling:touch;">
        ${tabs.map((key) => {
          const meta = CAT_META[key];
          const count = key === 'all' ? visibleItems.length : visibleItems.filter((i) => getTabKey(i) === key).length;
          const isAct = activeTab === key;
          return `
            <button type="button" class="btn ${isAct ? 'btn-primary' : 'btn-secondary'}" data-tab="${key}" style="min-height:36px;padding:6px 11px;font-size:12.5px;border-radius:999px;white-space:nowrap;flex-shrink:0;">
              ${meta.icon} ${meta.short} (${count})
            </button>
          `;
        }).join('')}
      </div>

      <!-- Treasure Chest Visual Grid -->
      <div style="background:linear-gradient(180deg,#fdf4e1 0%,#f5e3be 100%);border:2px solid #d9b372;border-radius:20px;padding:12px;box-shadow:inset 0 2px 8px rgba(120,76,20,0.12);">
        <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px;">
          ${filteredItems.map((item) => {
            const hasIt = owned.includes(item.id);
            const cat = getItemCategory(item);
            const isEq = equipped[cat] === item.id;
            const isSel = selectedItemId === item.id;
            return `
              <button
                type="button"
                data-slot-id="${item.id}"
                style="
                  position:relative;
                  display:flex;
                  flex-direction:column;
                  align-items:center;
                  justify-content:flex-start;
                  gap:6px;
                  padding:9px 6px 8px;
                  border-radius:16px;
                  border:2px solid ${isSel ? '#ea580c' : (isEq ? '#16a34a' : '#e4c896')};
                  background:${isSel ? '#fffaf0' : (hasIt ? '#fffdf8' : '#f3ead8')};
                  box-shadow:${isSel ? '0 0 0 3px rgba(234,88,12,0.18), 0 4px 10px rgba(120,76,20,0.14)' : '0 2px 5px rgba(120,76,20,0.08)'};
                  cursor:pointer;
                  text-align:center;
                  opacity:${hasIt ? '1' : '0.62'};
                  transition:transform 0.12s ease, border-color 0.12s ease;
                "
              >
                ${
                  isEq
                    ? `<span style="position:absolute;top:-6px;right:-6px;background:#16a34a;color:#fff;font-size:10px;font-weight:800;padding:2px 6px;border-radius:999px;border:2px solid #fff;box-shadow:0 2px 4px rgba(0,0,0,0.15);">✓ Dùng</span>`
                    : (!hasIt
                        ? `<span style="position:absolute;top:5px;right:5px;font-size:12px;line-height:1;">🔒</span>`
                        : '')
                }
                ${renderSlotVisual(item, false)}
                <div style="font-weight:800;font-size:11.5px;line-height:1.25;color:#4a2f15;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;min-height:28px;">
                  ${item.name}
                </div>
              </button>
            `;
          }).join('')}
        </div>

        <!-- Inspector Bar inside Chest -->
        ${selectedItem ? (() => {
          const hasIt = owned.includes(selectedItem.id);
          const cat = getItemCategory(selectedItem);
          const isEq = equipped[cat] === selectedItem.id;
          const meta = CAT_META[getTabKey(selectedItem)] || CAT_META.special;
          return `
            <div style="margin-top:12px;background:#fffdf8;border:1.5px solid #e2c286;border-radius:16px;padding:11px 12px;display:flex;align-items:center;gap:11px;box-shadow:0 3px 8px rgba(120,76,20,0.08);">
              ${renderSlotVisual(selectedItem, true)}
              <div style="flex:1;min-width:0;">
                <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                  <strong style="font-size:14px;color:#3d240e;">${selectedItem.name}</strong>
                  <span style="font-size:10.5px;font-weight:700;padding:1px 7px;border-radius:999px;background:#fef3c7;color:#92400e;">${meta.icon} ${meta.label}</span>
                </div>
                <div style="font-size:12px;color:var(--text-muted);margin-top:3px;line-height:1.35;">${selectedItem.desc}</div>
              </div>
              <div style="flex-shrink:0;">
                ${
                  hasIt
                    ? `<button type="button" class="btn ${isEq ? 'btn-secondary' : 'btn-primary'}" id="btn-inspector-equip" style="min-height:40px;padding:7px 13px;font-size:13px;white-space:nowrap;">${isEq ? 'Tháo' : 'Dùng'}</button>`
                    : `<span class="badge-pill" style="font-size:11px;white-space:nowrap;">🔒 Chưa mở</span>`
                }
              </div>
            </div>
          `;
        })() : ''}
      </div>
    </div>
  `;

  root.querySelector('#btn-wardrobe-back').onclick = () => { sfx.pop(); mountScene(renderMapScene); };

  root.querySelectorAll('[data-tab]').forEach((btn) => {
    btn.onclick = () => {
      sfx.pop();
      activeTab = btn.dataset.tab;
      selectedItemId = null;
      renderWardrobeScene(root);
    };
  });

  root.querySelectorAll('[data-slot-id]').forEach((btn) => {
    btn.onclick = () => {
      const id = btn.dataset.slotId;
      const item = visibleItems.find((i) => i.id === id);
      if (!item) return;
      if (selectedItemId === id && owned.includes(id)) {
        sfx.pop();
        toggleEquip(item);
      } else {
        sfx.pop();
        selectedItemId = id;
        renderWardrobeScene(root);
      }
    };
  });

  const eqBtn = root.querySelector('#btn-inspector-equip');
  if (eqBtn && selectedItem) {
    eqBtn.onclick = () => {
      sfx.pop();
      toggleEquip(selectedItem);
    };
  }
}
