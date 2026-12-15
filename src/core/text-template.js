import { store } from './state.js?v=12.0.2';

export function getVietnameseCall(player = store.data.player) {
  const name = (player.name || 'bạn').trim();
  const { ageGroup, gender } = player;
  if (ageGroup === 'child') return `bé ${name}`;
  if (ageGroup === 'middle') return gender === 'male' ? `anh ${name}` : `chị ${name}`;
  if (ageGroup === 'senior') return gender === 'male' ? `ông ${name}` : `bà ${name}`;
  return name;
}

export function formatText(template) {
  if (!template) return '';
  const name = (store.data.player.name || 'friend').trim();
  const call = getVietnameseCall();
  return template.replaceAll('{{name}}', name).replaceAll('{{call}}', call);
}
