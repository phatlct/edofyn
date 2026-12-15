import { store } from './state.js?v=12.0.2';

let currentAudio = null;
let talkCallback = null;
let cachedVoices = [];
let playToken = 0;

// --- Background Music (BGM) with Auto-Ducking ---
const BGM_URL = 'assets/audio/bgm/bgm_adventure_main.mp3?v=12.0.2';
const BGM_NORMAL_VOL = 0.03;
const BGM_DUCKED_VOL = 0.015;

let bgmAudio = null;
let bgmDuckCount = 0;
let bgmFadeRaf = null;
let bgmRestoreTimer = null;
let bgmGestureBound = false;
let bgmPausedByHidden = false;

function ensureBgmElement() {
  if (bgmAudio) return bgmAudio;
  bgmAudio = new Audio(BGM_URL);
  bgmAudio.loop = true;
  bgmAudio.preload = 'auto';
  bgmAudio.volume = 0;
  return bgmAudio;
}

function fadeBgmTo(targetVol, durationMs = 260) {
  if (!bgmAudio) return;
  if (bgmFadeRaf) cancelAnimationFrame(bgmFadeRaf);
  const startVol = bgmAudio.volume;
  const clampedTarget = Math.max(0, Math.min(1, targetVol));
  if (Math.abs(startVol - clampedTarget) < 0.004 || durationMs <= 0) {
    bgmAudio.volume = clampedTarget;
    return;
  }
  const startTs = performance.now();
  const step = (now) => {
    const t = Math.min(1, (now - startTs) / durationMs);
    // Ease out quad
    const eased = 1 - (1 - t) * (1 - t);
    bgmAudio.volume = Math.max(0, Math.min(1, startVol + (clampedTarget - startVol) * eased));
    if (t < 1) {
      bgmFadeRaf = requestAnimationFrame(step);
    } else {
      bgmFadeRaf = null;
    }
  };
  bgmFadeRaf = requestAnimationFrame(step);
}

function getDesiredBgmVolume() {
  return bgmDuckCount > 0 ? BGM_DUCKED_VOL : BGM_NORMAL_VOL;
}

function setVoiceDucking(active) {
  if (active) {
    clearTimeout(bgmRestoreTimer);
    bgmDuckCount = 1;
    if (bgmAudio && !bgmAudio.paused) {
      fadeBgmTo(BGM_DUCKED_VOL, 140);
    }
  } else {
    bgmDuckCount = 0;
    clearTimeout(bgmRestoreTimer);
    bgmRestoreTimer = setTimeout(() => {
      if (bgmDuckCount === 0 && bgmAudio && !bgmAudio.paused && store.data.settings.bgmEnabled !== false) {
        fadeBgmTo(BGM_NORMAL_VOL, 520);
      }
    }, 220);
  }
}

export function syncBgmState() {
  const enabled = store.data.settings.bgmEnabled !== false;
  if (!enabled) {
    if (bgmAudio && !bgmAudio.paused) {
      fadeBgmTo(0, 180);
      setTimeout(() => {
        if (store.data.settings.bgmEnabled === false && bgmAudio) {
          try { bgmAudio.pause(); } catch {}
        }
      }, 200);
    }
    return;
  }
  if (document.hidden) return;
  const el = ensureBgmElement();
  if (el.paused) {
    el.play().then(() => {
      fadeBgmTo(getDesiredBgmVolume(), 600);
    }).catch(() => {
      // Waiting for first user gesture
    });
  } else {
    fadeBgmTo(getDesiredBgmVolume(), 300);
  }
}

export function initBgm() {
  if (bgmGestureBound) return;
  bgmGestureBound = true;

  const tryStartOnGesture = () => {
    if (store.data.settings.bgmEnabled !== false && !document.hidden) {
      syncBgmState();
    }
    if (bgmAudio && !bgmAudio.paused) {
      window.removeEventListener('pointerdown', tryStartOnGesture, true);
      window.removeEventListener('keydown', tryStartOnGesture, true);
    }
  };

  window.addEventListener('pointerdown', tryStartOnGesture, true);
  window.addEventListener('keydown', tryStartOnGesture, true);

  document.addEventListener('visibilitychange', () => {
    if (!bgmAudio) return;
    if (document.hidden) {
      if (!bgmAudio.paused) {
        bgmPausedByHidden = true;
        try { bgmAudio.pause(); } catch {}
      }
    } else if (bgmPausedByHidden) {
      bgmPausedByHidden = false;
      if (store.data.settings.bgmEnabled !== false) {
        syncBgmState();
      }
    }
  });
}

function refreshVoices() {
  if ('speechSynthesis' in window) {
    cachedVoices = window.speechSynthesis.getVoices() || [];
  }
}
if ('speechSynthesis' in window) {
  refreshVoices();
  window.speechSynthesis.onvoiceschanged = refreshVoices;
}

function pickBestVoice(lang) {
  refreshVoices();
  if (!cachedVoices.length) return null;
  const prefix = (lang || 'en-US').toLowerCase().slice(0, 2);
  const matching = cachedVoices.filter((v) => (v.lang || '').toLowerCase().startsWith(prefix));
  if (!matching.length) return null;
  const preferred = [
    'aria online (natural)', 'jenny online (natural)', 'ava online (natural)',
    'google us english', 'natural', 'aria', 'jenny', 'samantha', 'karen', 'zira',
  ];
  for (const kw of preferred) {
    const hit = matching.find((v) => v.name.toLowerCase().includes(kw));
    if (hit) return hit;
  }
  return matching.find((v) => !v.name.toLowerCase().includes('david')) || matching[0];
}

function slugifyPhrase(text) {
  return (text || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 48);
}

export function setTalkStateListener(cb) { talkCallback = cb; }

export function unlockMobileAudio() {
  if (store.data.settings.bgmEnabled !== false) {
    syncBgmState();
  }
  if ('speechSynthesis' in window) {
    try {
      const u = new SpeechSynthesisUtterance('');
      u.volume = 0;
      window.speechSynthesis.speak(u);
    } catch {}
  }
}

export function stopVoice() {
  playToken += 1;
  if (currentAudio) {
    try {
      currentAudio.onended = null;
      currentAudio.onerror = null;
      currentAudio.pause();
      currentAudio.src = '';
    } catch {}
    currentAudio = null;
  }
  if ('speechSynthesis' in window) {
    try { window.speechSynthesis.cancel(); } catch {}
  }
  setVoiceDucking(false);
  if (talkCallback) talkCallback(false);
}

export async function playVoice({ fileUrl, fallbackText, lang = 'en-US' }) {
  stopVoice();
  const myToken = playToken;
  const speed = store.data.settings.audioSpeed || 1.0;

  const cleanText = (fallbackText || '').replace(/{{name}}|{{call}}/g, '').trim();
  const candidateUrls = [];
  if (fileUrl) candidateUrls.push(fileUrl);
  if (cleanText && (lang || 'en').toLowerCase().startsWith('en')) {
    candidateUrls.push(`assets/audio/phrases/${slugifyPhrase(cleanText)}.mp3?v=12.0.2`);
  }

  for (const url of candidateUrls) {
    try {
      const res = await fetch(url, { method: 'HEAD' });
      if (myToken !== playToken) return { completed: false, cancelled: true };
      if (res.ok) {
        return await new Promise((resolve) => {
          if (myToken !== playToken) { resolve({ completed: false, cancelled: true }); return; }
          const audio = new Audio(url);
          audio.playbackRate = speed;
          audio.preservesPitch = true;
          currentAudio = audio;

          let settled = false;
          const finish = (info) => {
            if (settled) return;
            settled = true;
            if (myToken === playToken) setVoiceDucking(false);
            if (talkCallback) talkCallback(false);
            if (currentAudio === audio) currentAudio = null;
            resolve(info);
          };

          // Safety timeout (max 15s) so UI can never stay locked forever
          const safety = setTimeout(() => finish({ completed: true, timeout: true }), 15000);

          audio.onplay = () => {
            if (myToken === playToken) {
              setVoiceDucking(true);
              if (talkCallback) talkCallback(true);
            }
          };
          audio.onended = () => { clearTimeout(safety); finish({ completed: true }); };
          audio.onerror = () => { clearTimeout(safety); finish({ completed: true, error: true }); };

          audio.play().catch(() => {
            clearTimeout(safety);
            finish({ completed: false, blocked: true });
          });
        });
      }
    } catch {}
  }

  if (myToken !== playToken) return { completed: false, cancelled: true };

  if (cleanText && 'speechSynthesis' in window) {
    return await new Promise((resolve) => {
      const utter = new SpeechSynthesisUtterance(cleanText);
      const voice = pickBestVoice(lang);
      if (voice) { utter.voice = voice; utter.lang = voice.lang; }
      else { utter.lang = lang; }
      utter.rate = speed < 1 ? 0.74 : 0.94;
      utter.pitch = 1.04;

      let settled = false;
      const finish = (info) => {
        if (settled) return;
        settled = true;
        if (myToken === playToken) setVoiceDucking(false);
        if (talkCallback) talkCallback(false);
        resolve(info);
      };
      const safety = setTimeout(() => finish({ completed: true, timeout: true }), 10000);
      utter.onstart = () => {
        if (myToken === playToken) {
          setVoiceDucking(true);
          if (talkCallback) talkCallback(true);
        }
      };
      utter.onend = () => { clearTimeout(safety); finish({ completed: true }); };
      utter.onerror = () => { clearTimeout(safety); finish({ completed: true, error: true }); };
      window.speechSynthesis.speak(utter);
    });
  }

  return { completed: true };
}
