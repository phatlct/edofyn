import { store } from '../core/state.js?v=12.0.2';

const CLOVER_PARTICLE_SVG = `<svg viewBox="0 0 24 24" width="26" height="26" fill="none"><circle cx="9.2" cy="8.8" r="4.2" fill="#34C759"/><circle cx="14.8" cy="8.8" r="4.2" fill="#2EB854"/><circle cx="9.2" cy="14.2" r="4.2" fill="#28A745"/><circle cx="14.8" cy="14.2" r="4.2" fill="#3BD162"/><circle cx="12" cy="11.5" r="1.8" fill="#FDE047"/><path d="M12 15.5 Q12 20 9.5 22" stroke="#1E7E34" stroke-width="2" stroke-linecap="round"/></svg>`;

export function renderAmbientFx(container, type) {
  const layer = document.createElement('div');
  layer.className = 'ambient-layer';
  const isLite = store.data.settings.liteMode;

  if (type === 'hanoi_morning') {
    const leafCount = isLite ? 3 : 6;
    for (let i = 0; i < leafCount; i++) {
      const leaf = document.createElement('div');
      leaf.className = 'ambient-leaf';
      leaf.style.left = `${12 + i * 15}%`;
      leaf.style.animationDelay = `${i * 1.1}s`;
      layer.appendChild(leaf);
    }
  }
  container.appendChild(layer);
}

export function spawnHearts(count = 7) {
  const total = store.data.settings.liteMode ? 3 : count;
  for (let i = 0; i < total; i++) {
    const el = document.createElement('div');
    el.className = 'heart-particle';
    el.innerHTML = `<svg viewBox="0 0 24 24" width="24" height="24" fill="${i % 2 === 0 ? '#e84c7c' : '#2c8a56'}"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.8 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>`;
    el.style.left = `${20 + Math.random() * 60}%`;
    el.style.bottom = `${18 + Math.random() * 20}%`;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 1250);
  }
}

export function spawnCloverRain(count = 12) {
  const total = store.data.settings.liteMode ? 5 : count;
  for (let i = 0; i < total; i++) {
    const el = document.createElement('div');
    el.className = 'clover-particle';
    el.innerHTML = CLOVER_PARTICLE_SVG;
    el.style.left = `${10 + Math.random() * 80}%`;
    el.style.top = `${6 + Math.random() * 22}%`;
    el.style.animationDelay = `${(i * 0.07).toFixed(2)}s`;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 1900);
  }
}

export function spawnCorrectFx() {
  if (store.data.inventory?.equipped?.effect === 'effect_clover') {
    spawnCloverRain(11);
  }
}
