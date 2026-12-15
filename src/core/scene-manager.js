import { stopVoice } from './audio-player.js?v=12.0.2';

let currentCleanup = null;

export function mountScene(renderFn, params = {}) {
  stopVoice();
  if (typeof currentCleanup === 'function') {
    currentCleanup();
    currentCleanup = null;
  }
  const root = document.getElementById('scene-root');
  root.innerHTML = '';
  const cleanup = renderFn(root, params);
  if (typeof cleanup === 'function') currentCleanup = cleanup;
}
