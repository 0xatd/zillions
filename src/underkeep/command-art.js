import { portrait, emblem } from '../crown/command-art.js';
import { spellEmblem } from '../spell-emblems.js';

export function face(key) {
  if (key!=='lina' && key!=='axe') return portrait(key);
  const top=key==='lina'?1:3;
  return `<span class="rc-portrait rc-tile" aria-hidden="true">
    <img src="assets/menu/briarford-captains.webp" style="width:408%;height:408%;left:-103%;top:-${102*top+1}%" alt="" draggable="false"></span>`;
}

const symbols={
  lina:['dragon_slave','light_strike_array','fiery_soul','laguna_blade'],
  axe:['berserkers_call','battle_hunger','counter_helix','culling_blade'],
  vesper:['moon_stitch','silk_stream','silver_thread','moonwake'],
};

export function icon(hero,slot) {
  if (slot===4 || !symbols[hero]) return emblem(hero,slot);
  const {tone,svg}=spellEmblem(hero,symbols[hero][slot]);
  return `<span class="rc-enamel uk-${tone}">${svg}</span>`;
}

export const keyIcon=`<svg viewBox="0 0 24 24" aria-hidden="true">
  <path fill="#ff9a16" fill-rule="evenodd" d="M1 18 11 8 12 4 17 1 22 3 24 9 20 14 15 14 12 17 14 19 11 22 9 20 7 22 8 23 3 23 1 21ZM16 7 18 5 20 7 18 10Z"/>
  <path fill="#ffe16b" d="M2 19 12 9 12 4 17 1 22 3 23 7 21 11 16 13 12 16 10 15 5 21 2 21ZM15 7 18 11 21 7 18 4Z"/>
  <path fill="#fffbc1" d="M12 4 17 1 21 3 17 3 13 7ZM3 19 11 11 8 16Z"/>
  <path fill="#552464" d="M15 7 18 11 21 7 18 4Z"/>
</svg>`;
