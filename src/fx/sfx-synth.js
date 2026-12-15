let ctx = null;

export function initSfx() {
  if (!ctx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (AudioCtx) ctx = new AudioCtx();
  }
  if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
}

function playTone(freq, duration, type = 'sine', vol = 0.12) {
  initSfx();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  gain.gain.setValueAtTime(vol, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + duration);
}

export const sfx = {
  pop: () => playTone(520, 0.08, 'triangle', 0.11),
  correct: () => {
    playTone(587, 0.12, 'sine', 0.12);
    setTimeout(() => playTone(880, 0.22, 'sine', 0.13), 90);
  },
  wrong: () => playTone(220, 0.16, 'triangle', 0.1),
  stamp: () => playTone(150, 0.22, 'square', 0.13),
  heart: () => {
    playTone(720, 0.1, 'sine', 0.1);
    setTimeout(() => playTone(1040, 0.16, 'sine', 0.1), 80);
  },
};
