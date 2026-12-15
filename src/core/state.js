import { scheduleCloudSync, pushProfileToCloudNow } from '../services/supabase-client.js?v=12.0.2';
const STORAGE_KEY = 'dofyn_eng_state_v2';

export const AVATAR_PRESETS = [
  { id: 'child_m', ageGroup: 'child', gender: 'male', img: 'assets/images/avatars/child_m.webp?v=12.0.2' },
  { id: 'child_f', ageGroup: 'child', gender: 'female', img: 'assets/images/avatars/child_f.webp?v=12.0.2' },
  { id: 'teen_m', ageGroup: 'teen', gender: 'male', img: 'assets/images/avatars/teen_m.webp?v=12.0.2' },
  { id: 'teen_f', ageGroup: 'teen', gender: 'female', img: 'assets/images/avatars/teen_f.webp?v=12.0.2' },
  { id: 'mid_m', ageGroup: 'middle', gender: 'male', img: 'assets/images/avatars/mid_m.webp?v=12.0.2' },
  { id: 'mid_f', ageGroup: 'middle', gender: 'female', img: 'assets/images/avatars/mid_f.webp?v=12.0.2' },
  { id: 'senior_m', ageGroup: 'senior', gender: 'male', img: 'assets/images/avatars/senior_m.webp?v=12.0.2' },
  { id: 'senior_f', ageGroup: 'senior', gender: 'female', img: 'assets/images/avatars/senior_f.webp?v=12.0.2' },
];

function detectLowEndDevice() {
  return (navigator.hardwareConcurrency || 4) <= 4;
}

function generateLocalPlayerCode() {
  return `DF-${Math.floor(10000 + Math.random() * 89999)}`;
}

function getDefaultState() {
  return {
    player: {
      playerCode: generateLocalPlayerCode(),
      name: '',
      avatarId: 'teen_f',
      ageGroup: 'teen',
      gender: 'female',
    },
    settings: {
      largeText: false,
      audioSpeed: 1.0,
      bgmEnabled: true,
      activeSeason: 1,
      liteMode: detectLowEndDevice(),
    },
    progress: {
      completedEpisodes: [],
      storyFlags: {},
      stamps: [],
      savedPhrases: [],
      masteredPhrases: [],
      unlockedItems: [],
      claimedGiftIds: [],
      claimedCodes: [],
      updatedAt: 0,
      resetAt: 0,
    },
    inventory: {
      ownedItems: [],
      equipped: { outfit: null, title: null, effect: null, frame: null, character: null },
      claimedCodes: [],
      giftInbox: [
        {
          id: 'welcome_gift_01',
          message: 'Quà chào mừng từ Bé Dofyn & Team Nhung nói tiếng Trung!',
          itemIds: ['frame_gold_lotus'],
          claimed: false,
        },
      ],
    },
    heartsGiven: 0,
  };
}


const MILESTONE_REWARD_MAP = {
  ep01_hanoi: ['outfit_nonla', 'title_pho_lover'],
  ep01_2_dongxuan: ['frame_gold_lotus'],
  ep02_4_titop_sunset: ['frame_ocean_pearl'],
  ep03_4_hue_river: ['title_lantern_keeper'],
  ep04_4_mekong_garden: ['outfit_khanran'],
  ep_s1_finale_farewell: ['title_s1_graduate'],
  ep05_2_nhatrang_beach: ['outfit_sunglasses'],
  ep06_1_dalat_jacket: ['outfit_dalat_scarf'],
  ep07_1_phuquoc_resort: ['outfit_phuquoc_island'],
  ep08_1_sapa_ticket: ['outfit_sapa_brocade'],
  ep_s2_finale_noibai: ['frame_s2_sky_wings'],
  ep09_2_ninhbinh_trangan: ['outfit_ninhbinh_trangan'],
  ep10_2_danang_gym: ['outfit_danang_sporty'],
  ep11_2_muine_sunburn: ['outfit_muine_surfer'],
  ep12_2_hagiang_gas: ['outfit_hagiang_pass'],
};

export function syncMilestoneGifts(data) {
  if (!data?.progress?.completedEpisodes || !data?.inventory?.ownedItems) return false;
  let changed = false;
  const done = data.progress.completedEpisodes;
  const owned = data.inventory.ownedItems;
  Object.entries(MILESTONE_REWARD_MAP).forEach(([epId, itemIds]) => {
    if (done.includes(epId)) {
      itemIds.forEach((id) => {
        if (!owned.includes(id)) {
          owned.push(id);
          changed = true;
        }
      });
    }
  });
  return changed;
}

export function getEquippedFrameClass(equipped) {
  if (equipped?.frame === 'frame_gold_lotus') return 'frame-gold-lotus';
  if (equipped?.frame === 'frame_ocean_pearl') return 'frame-ocean-pearl';
  if (equipped?.frame === 'frame_s2_sky_wings') return 'frame-s2-sky-wings';
  return '';
}

export const store = {
  data: loadState(),
  catalog: [],
  chapters: [],
  brand: null,
};

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultState();
    const parsed = JSON.parse(raw);
    const def = getDefaultState();
    const merged = {
      ...def,
      ...parsed,
      player: { ...def.player, ...(parsed.player || {}) },
      settings: { ...def.settings, ...(parsed.settings || {}) },
      progress: { ...def.progress, ...(parsed.progress || {}) },
      inventory: {
        ...def.inventory,
        ...(parsed.inventory || {}),
        equipped: { ...def.inventory.equipped, ...(parsed.inventory?.equipped || {}) },
      },
    };
    syncMilestoneGifts(merged);
    return merged;
  } catch {
    return getDefaultState();
  }
}

export function saveState(skipCloud = false) {
  if (!skipCloud) {
    store.data.progress.updatedAt = Date.now();
  }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store.data));
  } catch {}
  if (!skipCloud) scheduleCloudSync(store);
}

export async function saveStateNow() {
  store.data.progress.updatedAt = Date.now();
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store.data));
  } catch {}
  return pushProfileToCloudNow(store);
}

const PLAYER_OUTFIT_SKINS = {
  outfit_nonla: { male: 'assets/images/avatars/outfit_nonla_m.webp?v=12.0.2', female: 'assets/images/avatars/outfit_nonla_f.webp?v=12.0.2' },
  outfit_khanran: { male: 'assets/images/avatars/outfit_khanran_m.webp?v=12.0.2', female: 'assets/images/avatars/outfit_khanran_f.webp?v=12.0.2' },
  outfit_sunglasses: { male: 'assets/images/avatars/outfit_sunglasses_m.webp?v=12.0.2', female: 'assets/images/avatars/outfit_sunglasses_f.webp?v=12.0.2' },
  outfit_dalat_scarf: { male: 'assets/images/avatars/outfit_dalat_m.webp?v=12.0.2', female: 'assets/images/avatars/outfit_dalat_f.webp?v=12.0.2' },
  outfit_phuquoc_island: { male: 'assets/images/avatars/outfit_phuquoc_m.webp?v=12.0.2', female: 'assets/images/avatars/outfit_phuquoc_f.webp?v=12.0.2' },
  outfit_sapa_brocade: { male: 'assets/images/avatars/outfit_sapa_m.webp?v=12.0.2', female: 'assets/images/avatars/outfit_sapa_f.webp?v=12.0.2' },
  outfit_ninhbinh_trangan: { male: 'assets/images/avatars/player_male_ninhbinh.webp?v=12.0.2', female: 'assets/images/avatars/player_female_ninhbinh.webp?v=12.0.2' },
  outfit_danang_sporty: { male: 'assets/images/avatars/player_male_danang.webp?v=12.0.2', female: 'assets/images/avatars/player_female_danang.webp?v=12.0.2' },
  outfit_muine_surfer: { male: 'assets/images/avatars/player_male_muine.webp?v=12.0.2', female: 'assets/images/avatars/player_female_muine.webp?v=12.0.2' },
  outfit_hagiang_pass: { male: 'assets/images/avatars/player_male_hagiang.webp?v=12.0.2', female: 'assets/images/avatars/player_female_hagiang.webp?v=12.0.2' },
};

const DOFYN_OUTFIT_SKINS = {
  outfit_nonla: 'assets/images/dofyn/dofyn_nonla.webp?v=12.0.2',
  outfit_khanran: 'assets/images/dofyn/dofyn_khanran.webp?v=12.0.2',
  outfit_sunglasses: 'assets/images/dofyn/dofyn_nhatrang.webp?v=12.0.2',
  outfit_dalat_scarf: 'assets/images/dofyn/dofyn_dalat.webp?v=12.0.2',
  outfit_phuquoc_island: 'assets/images/dofyn/dofyn_phuquoc.webp?v=12.0.2',
  outfit_sapa_brocade: 'assets/images/dofyn/dofyn_sapa.webp?v=12.0.2',
  outfit_ninhbinh_trangan: 'assets/images/dofyn/dofyn_ninhbinh.webp?v=12.0.2',
  outfit_danang_sporty: 'assets/images/dofyn/dofyn_danang.webp?v=12.0.2',
  outfit_muine_surfer: 'assets/images/dofyn/dofyn_muine.webp?v=12.0.2',
  outfit_hagiang_pass: 'assets/images/dofyn/dofyn_hagiang.webp?v=12.0.2',
};

export function getPlayerAvatarImg() {
  const eqOutfit = store.data.inventory?.equipped?.outfit;
  if (eqOutfit && PLAYER_OUTFIT_SKINS[eqOutfit]) {
    const g = store.data.player?.gender === 'male' ? 'male' : 'female';
    return PLAYER_OUTFIT_SKINS[eqOutfit][g];
  }
  const found = AVATAR_PRESETS.find((a) => a.id === store.data.player.avatarId);
  return found ? found.img : 'assets/images/avatars/teen_f.webp?v=12.0.2';
}

export function getDofynImg() {
  const eqOutfit = store.data.inventory?.equipped?.outfit;
  if (eqOutfit && DOFYN_OUTFIT_SKINS[eqOutfit]) {
    return DOFYN_OUTFIT_SKINS[eqOutfit];
  }
  return 'assets/images/dofyn/dofyn_main.webp?v=12.0.2';
}

export function applySettingsToDOM() {
  document.body.classList.toggle('large-text', !!store.data.settings.largeText);
  document.body.classList.toggle('lite-mode', !!store.data.settings.liteMode);
  const topDofyn = document.querySelector('.topbar-dofyn-thumb');
  if (topDofyn) topDofyn.src = getDofynImg();
  const speedBtn = document.getElementById('btn-speed-toggle');
  const fontBtn = document.getElementById('btn-font-toggle');
  const liteBtn = document.getElementById('btn-lite-toggle');
  if (speedBtn) {
    speedBtn.textContent = store.data.settings.audioSpeed < 1 ? '0.75x' : '1x';
    speedBtn.classList.toggle('active', store.data.settings.audioSpeed < 1);
  }
  if (fontBtn) fontBtn.classList.toggle('active', store.data.settings.largeText);
  if (liteBtn) liteBtn.classList.toggle('active', store.data.settings.liteMode);
  const bgmBtn = document.getElementById('btn-bgm-toggle');
  if (bgmBtn) {
    const bgmOn = store.data.settings.bgmEnabled !== false;
    bgmBtn.classList.toggle('active', bgmOn);
    bgmBtn.title = bgmOn ? 'Nhạc nền đang bật (tự nhỏ khi đọc)' : 'Nhạc nền đang tắt';
    bgmBtn.innerHTML = bgmOn
      ? '<svg class="ui-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>'
      : '<svg class="ui-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/><line x1="3" y1="3" x2="21" y2="21"/></svg>';
  }

  const meta = document.getElementById('topbar-player-meta');
  if (meta) {
    const p = store.data.player;
    const eqTitle = store.catalog.find((i) => i.id === store.data.inventory.equipped.title);
    meta.textContent = p.name
      ? `${p.name} · ${p.playerCode}${eqTitle ? ' · ' + eqTitle.name : ''}`
      : `Mã: ${p.playerCode}`;
  }
}

export function showToast(msg) {
  const root = document.getElementById('toast-root');
  if (!root) return;
  root.innerHTML = `<div class="toast">${msg}</div>`;
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => { root.innerHTML = ''; }, 2400);
}

export async function resetProgress() {
  const now = Date.now();
  store.data.player.name = '';
  const keepUnlocked = Array.isArray(store.data.progress.unlockedItems) ? store.data.progress.unlockedItems : [];
  const keepClaimedGifts = Array.isArray(store.data.progress.claimedGiftIds) ? store.data.progress.claimedGiftIds : [];
  const keepClaimedCodes = Array.isArray(store.data.progress.claimedCodes) ? store.data.progress.claimedCodes : [];
  store.data.progress = {
    completedEpisodes: [],
    storyFlags: {},
    stamps: [],
    savedPhrases: [],
    masteredPhrases: [],
    unlockedItems: keepUnlocked,
    claimedGiftIds: keepClaimedGifts,
    claimedCodes: keepClaimedCodes,
    updatedAt: now,
    resetAt: now,
  };
  saveState(true);
  const res = await pushProfileToCloudNow(store);
  applySettingsToDOM();
  return res;
}

const ADMIN_QA_KEY = 'dofyn_admin_qa_v1';

export function getAdminQaFlags() {
  try {
    const raw = localStorage.getItem(ADMIN_QA_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return {
      skipAudio: Boolean(parsed.skipAudio),
      unlockAll: Boolean(parsed.unlockAll),
    };
  } catch {
    return { skipAudio: false, unlockAll: false };
  }
}

export function setAdminQaFlags(patch = {}) {
  const cur = getAdminQaFlags();
  const next = {
    skipAudio: patch.skipAudio !== undefined ? Boolean(patch.skipAudio) : cur.skipAudio,
    unlockAll: patch.unlockAll !== undefined ? Boolean(patch.unlockAll) : cur.unlockAll,
  };
  try {
    localStorage.setItem(ADMIN_QA_KEY, JSON.stringify(next));
  } catch {}
  return next;
}
