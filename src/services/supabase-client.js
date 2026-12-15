import { SUPABASE_CONFIG } from './supabase-config.js?v=12.0.2';

let sbClient = null;
let currentSession = null;
let syncTimer = null;
let hasPendingSync = false;
let lastSyncedUserId = null;
let flushListenersBound = false;

export function isSupabaseConfigured() {
  return Boolean(SUPABASE_CONFIG.url && SUPABASE_CONFIG.anonKey);
}

export async function getSupabase() {
  if (!isSupabaseConfigured()) return null;
  if (sbClient) return sbClient;
  const mod = await import('https://esm.sh/@supabase/supabase-js@2');
  sbClient = mod.createClient(SUPABASE_CONFIG.url, SUPABASE_CONFIG.anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  });
  return sbClient;
}

export function getAuthStatus() {
  if (!isSupabaseConfigured()) {
    return { mode: 'offline', label: 'Lưu trên máy (chưa nối Cloud)', isGuest: true, isGoogle: false, email: '' };
  }
  if (!currentSession?.user) {
    return { mode: 'signed_out', label: 'Chưa đăng nhập', isGuest: false, isGoogle: false, email: '' };
  }
  const u = currentSession.user;
  const isAnon = Boolean(u.is_anonymous || u.app_metadata?.provider === 'anonymous');
  return {
    mode: isAnon ? 'guest' : 'google',
    label: isAnon ? 'Khách · Đã lưu Cloud' : `Gmail · ${u.email || 'Đã đồng bộ'}`,
    isGuest: isAnon,
    isGoogle: !isAnon,
    email: u.email || '',
    userId: u.id,
  };
}

function mergeUniqueStrings(a = [], b = []) {
  const out = [];
  const seen = new Set();
  for (const item of [...a, ...b]) {
    if (typeof item === 'string' && !seen.has(item)) {
      seen.add(item);
      out.push(item);
    }
  }
  return out;
}

function mergeUniqueStamps(a = [], b = []) {
  const out = [];
  const seen = new Set();
  for (const s of [...a, ...b]) {
    const key = typeof s === 'string' ? s : (s?.id || s?.name || JSON.stringify(s));
    if (!seen.has(key)) {
      seen.add(key);
      out.push(s);
    }
  }
  return out;
}

function mergeUniquePhrases(a = [], b = []) {
  const out = [];
  const seen = new Set();
  for (const ph of [...a, ...b]) {
    const key = ph?.en || JSON.stringify(ph);
    if (!seen.has(key)) {
      seen.add(key);
      out.push(ph);
    }
  }
  return out;
}

function applyCloudBundleToStore(store, bundle, { preserveLocalProfile = false } = {}) {
  if (!bundle?.profile) return { needsPushBack: false };
  const pr = bundle.profile;
  const cp = (pr.progress && typeof pr.progress === 'object') ? pr.progress : {};
  const lp = store.data.progress || {};

  const cloudResetAt = Number(cp.resetAt || 0);
  const localResetAt = Number(lp.resetAt || 0);
  const cloudUpdatedAt = Number(cp.updatedAt || 0);
  const localUpdatedAt = Number(lp.updatedAt || 0);

  const cloudCompleted = Array.isArray(cp.completedEpisodes) ? cp.completedEpisodes : [];
  const localCompleted = Array.isArray(lp.completedEpisodes) ? lp.completedEpisodes : [];
  const cloudStamps = Array.isArray(cp.stamps) ? cp.stamps : [];
  const localStamps = Array.isArray(lp.stamps) ? lp.stamps : [];
  const cloudPhrases = Array.isArray(cp.savedPhrases) ? cp.savedPhrases : [];
  const localPhrases = Array.isArray(lp.savedPhrases) ? lp.savedPhrases : [];
  const cloudMastered = Array.isArray(cp.masteredPhrases) ? cp.masteredPhrases : [];
  const localMastered = Array.isArray(lp.masteredPhrases) ? lp.masteredPhrases : [];
  const cloudUnlocked = Array.isArray(cp.unlockedItems) ? cp.unlockedItems : [];
  const localUnlocked = Array.isArray(lp.unlockedItems) ? lp.unlockedItems : [];
  const cloudClaimedGifts = Array.isArray(cp.claimedGiftIds) ? cp.claimedGiftIds : [];
  const localClaimedGifts = Array.isArray(lp.claimedGiftIds) ? lp.claimedGiftIds : [];
  const cloudClaimedCodes = Array.isArray(cp.claimedCodes) ? cp.claimedCodes : [];
  const localClaimedCodes = Array.isArray(lp.claimedCodes) ? lp.claimedCodes : [];

  const cloudResetNewerThanLocal = cloudResetAt > 0 && cloudResetAt > localUpdatedAt;

  store.data.player.playerCode = pr.player_code || store.data.player.playerCode;

  let needsPushBack = false;

  if (!preserveLocalProfile) {
    if (cloudResetNewerThanLocal) {
      store.data.player.name = typeof pr.display_name === 'string' ? pr.display_name : '';
    } else if (typeof pr.display_name === 'string' && pr.display_name.trim()) {
      store.data.player.name = pr.display_name;
    } else if (store.data.player.name && store.data.player.name.trim()) {
      needsPushBack = true;
    }
    if (pr.avatar_id) store.data.player.avatarId = pr.avatar_id;
    if (pr.age_group) store.data.player.ageGroup = pr.age_group;
    if (pr.gender) store.data.player.gender = pr.gender;
  } else {
    needsPushBack = true;
  }

  if (pr.settings && typeof pr.settings === 'object') {
    store.data.settings = { ...store.data.settings, ...pr.settings };
  }

  if (cloudResetNewerThanLocal) {
    store.data.progress = {
      completedEpisodes: cloudCompleted,
      storyFlags: (cp.storyFlags && typeof cp.storyFlags === 'object') ? cp.storyFlags : {},
      stamps: cloudStamps,
      savedPhrases: cloudPhrases,
      masteredPhrases: cloudMastered,
      unlockedItems: mergeUniqueStrings(cloudUnlocked, localUnlocked),
      claimedGiftIds: mergeUniqueStrings(cloudClaimedGifts, localClaimedGifts),
      claimedCodes: mergeUniqueStrings(cloudClaimedCodes, localClaimedCodes),
      updatedAt: Math.max(cloudUpdatedAt, cloudResetAt),
      resetAt: cloudResetAt,
    };
  } else {
    const mergedEpisodes = mergeUniqueStrings(cloudCompleted, localCompleted);
    const mergedStamps = mergeUniqueStamps(cloudStamps, localStamps);
    const mergedPhrases = mergeUniquePhrases(cloudPhrases, localPhrases);
    const resolvedMastered = localUpdatedAt > cloudUpdatedAt ? localMastered : (cloudUpdatedAt > localUpdatedAt ? cloudMastered : mergeUniqueStrings(cloudMastered, localMastered));
    const mergedUnlocked = mergeUniqueStrings(cloudUnlocked, localUnlocked);
    const mergedClaimedGifts = mergeUniqueStrings(cloudClaimedGifts, localClaimedGifts);
    const mergedClaimedCodes = mergeUniqueStrings(cloudClaimedCodes, localClaimedCodes);
    const mergedFlags = {
      ...((cp.storyFlags && typeof cp.storyFlags === 'object') ? cp.storyFlags : {}),
      ...((lp.storyFlags && typeof lp.storyFlags === 'object') ? lp.storyFlags : {}),
    };

    if (
      mergedEpisodes.length > cloudCompleted.length ||
      mergedStamps.length > cloudStamps.length ||
      mergedPhrases.length > cloudPhrases.length ||
      mergedUnlocked.length > cloudUnlocked.length ||
      mergedClaimedGifts.length > cloudClaimedGifts.length ||
      mergedClaimedCodes.length > cloudClaimedCodes.length ||
      localUpdatedAt > cloudUpdatedAt
    ) {
      needsPushBack = true;
    }

    store.data.progress = {
      completedEpisodes: mergedEpisodes,
      storyFlags: mergedFlags,
      stamps: mergedStamps,
      savedPhrases: mergedPhrases,
      masteredPhrases: resolvedMastered,
      unlockedItems: mergedUnlocked,
      claimedGiftIds: mergedClaimedGifts,
      claimedCodes: mergedClaimedCodes,
      updatedAt: Math.max(cloudUpdatedAt, localUpdatedAt),
      resetAt: Math.max(cloudResetAt, localResetAt),
    };
  }

  const cloudOwned = Array.isArray(pr.owned_items) ? pr.owned_items : [];
  const progUnlocked = Array.isArray(store.data.progress.unlockedItems) ? store.data.progress.unlockedItems : [];
  store.data.inventory.ownedItems = mergeUniqueStrings(cloudOwned, progUnlocked);

  if (pr.equipped && typeof pr.equipped === 'object') {
    if (!(localUpdatedAt > cloudUpdatedAt)) {
      store.data.inventory.equipped = { ...store.data.inventory.equipped, ...pr.equipped };
    }
  }
  if (typeof pr.hearts_given === 'number') {
    store.data.heartsGiven = Math.max(store.data.heartsGiven || 0, pr.hearts_given);
  }
  if (Array.isArray(bundle.gifts)) {
    const claimedSet = new Set(store.data.progress.claimedGiftIds || []);
    store.data.inventory.giftInbox = bundle.gifts.map((g) => claimedSet.has(g.id) ? { ...g, claimed: true } : g);
  }

  return { needsPushBack };
}

function bindFlushListeners(store) {
  if (flushListenersBound || typeof window === 'undefined') return;
  flushListenersBound = true;
  const flushIfNeeded = () => {
    if (hasPendingSync && currentSession?.user) {
      pushProfileToCloudNow(store).catch(() => {});
    }
  };
  window.addEventListener('pagehide', flushIfNeeded);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flushIfNeeded();
  });
}

export async function initAuthAndSync(store, saveLocalFn) {
  const sb = await getSupabase();
  if (!sb) return getAuthStatus();

  bindFlushListeners(store);

  const { data: { session } } = await sb.auth.getSession();
  currentSession = session;

  if (currentSession?.user) {
    lastSyncedUserId = currentSession.user.id;
    await ensureAndPullCloud(store, saveLocalFn);
  }

  sb.auth.onAuthStateChange(async (event, sess) => {
    currentSession = sess;
    if (!sess?.user) {
      lastSyncedUserId = null;
      return;
    }
    if (event === 'SIGNED_IN' && sess.user.id !== lastSyncedUserId) {
      lastSyncedUserId = sess.user.id;
      await ensureAndPullCloud(store, saveLocalFn);
    }
  });

  return getAuthStatus();
}

export async function ensureAndPullCloud(store, saveLocalFn, opts = {}) {
  const sb = await getSupabase();
  if (!sb || !currentSession?.user) return null;
  const p = store.data.player;
  const { data, error } = await sb.rpc('ensure_profile', {
    p_display_name: p.name || '',
    p_avatar_id: p.avatarId || 'teen_f',
    p_age_group: p.ageGroup || 'teen',
    p_gender: p.gender || 'female',
  });
  if (!error && data) {
    const { needsPushBack } = applyCloudBundleToStore(store, data, opts);
    if (saveLocalFn) saveLocalFn(true);
    if (needsPushBack) {
      await pushProfileToCloudNow(store);
    }
  }
  return data;
}

export async function signInAsGuest(store, saveLocalFn) {
  const sb = await getSupabase();
  if (!sb) {
    return { ok: true, mode: 'offline' };
  }
  if (!currentSession?.user) {
    const { data, error } = await sb.auth.signInAnonymously();
    if (error) return { ok: false, error: error.message };
    currentSession = data.session;
  }
  lastSyncedUserId = currentSession?.user?.id || null;
  store.data.progress.updatedAt = Date.now();
  await ensureAndPullCloud(store, saveLocalFn, { preserveLocalProfile: true });
  await pushProfileToCloudNow(store);
  const auth = getAuthStatus();
  return { ok: true, mode: auth.mode };
}

export async function signInWithGoogle() {
  const sb = await getSupabase();
  if (!sb) {
    return { ok: false, error: 'Chưa điền Supabase URL/Key trong src/services/supabase-config.js' };
  }
  const redirectTo = window.location.origin + window.location.pathname;
  const { error } = await sb.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo },
  });
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function linkGuestToGoogle() {
  const sb = await getSupabase();
  if (!sb || !currentSession?.user) return { ok: false, error: 'Chưa có phiên Khách Cloud.' };
  const redirectTo = window.location.origin + window.location.pathname;
  const { error } = await sb.auth.linkIdentity({
    provider: 'google',
    options: { redirectTo },
  });
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function signOutCloud() {
  const sb = await getSupabase();
  if (sb) await sb.auth.signOut();
  currentSession = null;
  lastSyncedUserId = null;
}

export async function pushProfileToCloudNow(store) {
  clearTimeout(syncTimer);
  hasPendingSync = false;
  const sb = await getSupabase();
  if (!sb || !currentSession?.user) return { ok: true, offline: true };
  const p = store.data.player;
  const { error } = await sb.from('profiles').update({
    display_name: p.name ?? '',
    avatar_id: p.avatarId || 'teen_f',
    age_group: p.ageGroup || 'teen',
    gender: p.gender || 'female',
    settings: store.data.settings,
    progress: store.data.progress,
    equipped: store.data.inventory.equipped,
    hearts_given: store.data.heartsGiven || 0,
  }).eq('id', currentSession.user.id);
  if (error) {
    console.warn('Cloud sync failed:', error.message);
    return { ok: false, error: error.message };
  }
  return { ok: true };
}

export function scheduleCloudSync(store) {
  if (!isSupabaseConfigured() || !currentSession?.user) return;
  hasPendingSync = true;
  clearTimeout(syncTimer);
  syncTimer = setTimeout(() => {
    pushProfileToCloudNow(store).catch(() => {});
  }, 500);
}

export async function cloudClaimGift(giftId) {
  const sb = await getSupabase();
  if (!sb || !currentSession?.user) return null;
  const { data, error } = await sb.rpc('claim_gift', { p_gift_id: giftId });
  if (error) return { ok: false, error: error.message };
  return data;
}

export async function cloudRedeemCode(code) {
  const sb = await getSupabase();
  if (!sb || !currentSession?.user) return null;
  const { data, error } = await sb.rpc('redeem_gift_code', { p_code: code });
  if (error) return { ok: false, error: error.message };
  return data;
}

export async function cloudIsAdmin() {
  const sb = await getSupabase();
  if (!sb || !currentSession?.user) return false;
  const { data } = await sb.rpc('is_admin');
  return Boolean(data);
}

export async function cloudAdminFindPlayer(query) {
  const sb = await getSupabase();
  if (!sb) return [];
  const { data, error } = await sb.rpc('admin_find_player', { p_query: query });
  if (error) return [];
  return data || [];
}

export async function cloudAdminSendGift(playerCode, itemIds, message) {
  const sb = await getSupabase();
  if (!sb) return { ok: false, error: 'Offline' };
  const { data, error } = await sb.rpc('admin_send_gift', {
    p_player_code: playerCode,
    p_item_ids: itemIds,
    p_message: message,
  });
  if (error) return { ok: false, error: error.message };
  return data;
}

export async function cloudAdminRenamePlayer(playerCode, newName) {
  const sb = await getSupabase();
  if (!sb) return { ok: false, error: 'Offline' };
  const { data, error } = await sb.rpc('admin_rename_player', {
    p_player_code: playerCode,
    p_new_name: newName,
  });
  if (error) return { ok: false, error: error.message };
  return data;
}

export async function cloudAdminDeletePlayer(playerCode) {
  const sb = await getSupabase();
  if (!sb) return { ok: false, error: 'Offline' };
  const { data, error } = await sb.rpc('admin_delete_player', { p_player_code: playerCode });
  if (error) return { ok: false, error: error.message };
  return data;
}
