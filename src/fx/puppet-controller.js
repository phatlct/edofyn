import { store, getPlayerAvatarImg, getDofynImg } from '../core/state.js?v=12.0.2';

const SPEAKER_IMG_MAP = {
  dofyn: 'assets/images/dofyn/dofyn_main.webp?v=12.0.2',
  dofyn_sailor: 'assets/images/dofyn/dofyn_sailor.webp?v=12.0.2',
  dofyn_lifejacket: 'assets/images/dofyn/dofyn_lifejacket.webp?v=12.0.2',
  tourist: 'assets/images/npcs/tourist.webp?v=12.0.2',
  vendor: 'assets/images/npcs/vendor_hanoi.webp?v=12.0.2',
  vendor_dongxuan: 'assets/images/npcs/vendor_dongxuan.webp?v=12.0.2',
  driver_hanoi: 'assets/images/npcs/driver_hanoi.webp?v=12.0.2',
  emma_ukulele: 'assets/images/npcs/emma_ukulele.webp?v=12.0.2',
  captain_tuan: 'assets/images/npcs/captain_tuan.webp?v=12.0.2',
  guide_hanh: 'assets/images/npcs/guide_hanh.webp?v=12.0.2',
  auntie_mai_sea: 'assets/images/npcs/auntie_mai_sea.webp?v=12.0.2',
  photographer_nam: 'assets/images/npcs/photographer_nam.webp?v=12.0.2',
  lantern_lan: 'assets/images/npcs/lantern_lan.webp?v=12.0.2',
  chef_ba_hoian: 'assets/images/npcs/chef_ba_hoian.webp?v=12.0.2',
  historian_minh: 'assets/images/npcs/historian_minh.webp?v=12.0.2',
  tea_host_thao: 'assets/images/npcs/tea_host_thao.webp?v=12.0.2',
  barista_khoa: 'assets/images/npcs/barista_khoa.webp?v=12.0.2',
  vendor_tu_saigon: 'assets/images/npcs/vendor_tu_saigon.webp?v=12.0.2',
  boatman_sau_mekong: 'assets/images/npcs/boatman_sau_mekong.webp?v=12.0.2',
  orchard_owner_bay: 'assets/images/npcs/orchard_owner_bay.webp?v=12.0.2',
  airport_staff_linh: 'assets/images/npcs/airport_staff_linh.webp?v=12.0.2',
  mia_vlogger: 'assets/images/npcs/mia_vlogger.webp?v=12.0.2',
  receptionist_vy: 'assets/images/npcs/receptionist_vy.webp?v=12.0.2',
  beach_vendor_hanh: 'assets/images/npcs/beach_vendor_hanh.webp?v=12.0.2',
  dive_guide_dung: 'assets/images/npcs/dive_guide_dung.webp?v=12.0.2',
  seafood_chef_hung: 'assets/images/npcs/seafood_chef_hung.webp?v=12.0.2',
  dalat_stall_lan: 'assets/images/npcs/dalat_stall_lan.webp?v=12.0.2',
  dalat_pharmacist_minh: 'assets/images/npcs/dalat_pharmacist_minh.webp?v=12.0.2',
  dalat_barista_thao: 'assets/images/npcs/dalat_barista_thao.webp?v=12.0.2',
  dalat_photographer_khoa: 'assets/images/npcs/dalat_photographer_khoa.webp?v=12.0.2',
  phuquoc_driver_binh: 'assets/images/npcs/phuquoc_driver_binh.webp?v=12.0.2',
  phuquoc_shop_mai: 'assets/images/npcs/phuquoc_shop_mai.webp?v=12.0.2',
  phuquoc_guard_tuan: 'assets/images/npcs/phuquoc_guard_tuan.webp?v=12.0.2',
  phuquoc_host_linh: 'assets/images/npcs/phuquoc_host_linh.webp?v=12.0.2',
  sapa_ticket_may: 'assets/images/npcs/sapa_ticket_may.webp?v=12.0.2',
  sapa_guide_pao: 'assets/images/npcs/sapa_guide_pao.webp?v=12.0.2',
  sapa_craft_mo: 'assets/images/npcs/sapa_craft_mo.webp?v=12.0.2',
  sapa_chef_son: 'assets/images/npcs/sapa_chef_son.webp?v=12.0.2',
  noibai_staff_minh: 'assets/images/npcs/noibai_staff_minh.webp?v=12.0.2',
  kenji_traveler: 'assets/images/npcs/kenji_traveler.webp?v=12.0.2',
  ninhbinh_host_lan: 'assets/images/npcs/ninhbinh_host_lan.webp?v=12.0.2',
  ninhbinh_boatman_binh: 'assets/images/npcs/ninhbinh_boatman_binh.webp?v=12.0.2',
  ninhbinh_chef_hoa: 'assets/images/npcs/ninhbinh_chef_hoa.webp?v=12.0.2',
  ninhbinh_guide_nam: 'assets/images/npcs/ninhbinh_guide_nam.webp?v=12.0.2',
  danang_cashier_my: 'assets/images/npcs/danang_cashier_my.webp?v=12.0.2',
  danang_coach_tuan: 'assets/images/npcs/danang_coach_tuan.webp?v=12.0.2',
  danang_stylist_vy: 'assets/images/npcs/danang_stylist_vy.webp?v=12.0.2',
  danang_friend_linh: 'assets/images/npcs/danang_friend_linh.webp?v=12.0.2',
  muine_coach_bao: 'assets/images/npcs/muine_coach_bao.webp?v=12.0.2',
  muine_pharmacist_thao: 'assets/images/npcs/muine_pharmacist_thao.webp?v=12.0.2',
  muine_grocer_sau: 'assets/images/npcs/muine_grocer_sau.webp?v=12.0.2',
  muine_driver_hung: 'assets/images/npcs/muine_driver_hung.webp?v=12.0.2',
  hagiang_rental_dung: 'assets/images/npcs/hagiang_rental_dung.webp?v=12.0.2',
  hagiang_mechanic_tung: 'assets/images/npcs/hagiang_mechanic_tung.webp?v=12.0.2',
  hagiang_traveler_emma: 'assets/images/npcs/hagiang_traveler_emma.webp?v=12.0.2',
  hagiang_host_may: 'assets/images/npcs/hagiang_host_may.webp?v=12.0.2',
  chloe_photographer: 'assets/images/npcs/chloe_photographer.webp?v=12.0.2',
  caobang_driver_hung: 'assets/images/npcs/caobang_driver_hung.webp?v=12.0.2',
  caobang_boatman_son: 'assets/images/npcs/caobang_boatman_son.webp?v=12.0.2',
};

const CLOVER_SVG = `
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <circle cx="9.2" cy="8.8" r="4.2" fill="#34C759"/>
    <circle cx="14.8" cy="8.8" r="4.2" fill="#2EB854"/>
    <circle cx="9.2" cy="14.2" r="4.2" fill="#28A745"/>
    <circle cx="14.8" cy="14.2" r="4.2" fill="#3BD162"/>
    <circle cx="12" cy="11.5" r="1.8" fill="#FDE047"/>
    <path d="M12 15.5 Q12 20 9.5 22" stroke="#1E7E34" stroke-width="2" stroke-linecap="round"/>
  </svg>
`;

export function renderPlayerRig(size = 'story') {
  const eq = store.data.inventory.equipped || {};
  const hasClover = eq.effect === 'effect_clover';
  const animClass = size === 'mini' ? '' : 'puppet-idle';

  const cloverAuraHtml = hasClover
    ? `<div class="equip-clover-aura">
         <span class="aura-clover c1">${CLOVER_SVG}</span>
         <span class="aura-clover c2">${CLOVER_SVG}</span>
         ${size !== 'mini' ? `<span class="aura-clover c3">${CLOVER_SVG}</span><span class="aura-clover c4">${CLOVER_SVG}</span>` : ''}
       </div>`
    : '';

  return `
    <div class="puppet-rig puppet-rig--${size} ${animClass}">
      <img class="puppet-rig-img" src="${getPlayerAvatarImg()}" alt="Nhân vật của bạn" />
      ${cloverAuraHtml}
    </div>
  `;
}

export function renderChibiPuppet(speaker = 'player') {
  if (speaker === 'player') {
    return renderPlayerRig('story');
  }
  if (speaker === 'dofyn') {
    return `<img class="chibi-puppet-img puppet-idle" src="${getDofynImg()}" alt="Bé Dofyn" />`;
  }
  const src = SPEAKER_IMG_MAP[speaker] || getDofynImg();
  return `<img class="chibi-puppet-img puppet-idle" src="${src}" alt="${speaker}" />`;
}

export function getSpeakerAvatarImg(speaker = 'player') {
  if (speaker === 'player') return getPlayerAvatarImg();
  if (speaker === 'dofyn') return getDofynImg();
  return SPEAKER_IMG_MAP[speaker] || getDofynImg();
}
