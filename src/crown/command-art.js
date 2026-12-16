import { spellEmblem } from '../spell-emblems.js';

export const spells = {
  sniper:[['sniper','shrapnel'],['sniper','windstep'],['rowan','heartwood'],['sniper','assassinate']],
  turtle:[['turtle','bastion'],['turtle','fortify'],['turtle','iron_circle'],['torren','bell_quake']],
  danny:[['danny','nightthorn'],['danny','weave'],['danny','briar_snare'],['danny','ambush','release']],
};
const paint = {
  amber:['#ffa241','#fff1b2','#451604','#ce501f'],
  ruby:['#ff6043','#ffdf88','#470b1f','#d32839'],
  sun:['#fbb93b','#fff8cd','#412315','#b68832'],
  jade:['#34e1b8','#e9ffac','#002a28','#008a73'],
  sky:['#54bbff','#ddfffc','#0a2344','#116ab5'],
  violet:['#b68cff','#ffefff','#240a48','#6633ac'],
  plum:['#fb64ae','#fff2ae','#470e3c','#b01263'],
};

function enamel(tone,svg) {
  const [base, facet, edge, glow] = paint[tone] || paint.sun;
  return `<span class="rc-enamel" style="--spell-tone:${base};--spell-light:${facet};--spell-edge:${edge};--spell-glow:${glow}">${svg}</span>`;
}

// Painted sheets run left to right. Keep the artwork order independent of
// shop sorting, input remaps and the spell identifiers used by battle audio.
const loot=['tonic','ward','thorn','brooch','boots','amber','talon','oak','blood','comet','oath','coins'];
// An img element gets filtered when scaled down in Chromium, while a
// repeating CSS sprite can alias at the size of a pack slot.
function tile(sheet,index,columns,rows) {
  const bleed=sheet==='treasure'?5:1;
  const size=100+bleed*2;
  const left=-(index%columns)*size-bleed;
  const top=-Math.floor(index/columns)*size-bleed;
  const style=`width:${columns*size}%;height:${rows*size}%;left:${left}%;top:${top}%`;
  const role=sheet==='faces'?'rc-portrait':'rc-enamel';
  return `<span class="${role} rc-tile" aria-hidden="true"><img src="assets/crown/${sheet}.webp" style="${style}" alt="" draggable="false"></span>`;
}

export function portrait(key) {
  const index=['sniper','turtle','danny','vesper'].indexOf(key);
  return tile('faces',Math.max(0,index),2,2);
}

export function emblem(hero,index) {
  if (hero==='sniper' || index===4) return tile('spells',index,3,2);
  const {tone,svg} = spellEmblem(...spells[hero][index]);
  return enamel(tone,svg);
}

export function equipment(key) {
  return tile('treasure',loot.indexOf(key),4,3);
}

const lines = {
  wave:'M2 8Q6 1 12 8T22 8M2 14Q6 7 12 14T22 14M2 20Q6 13 12 20T22 20',
  crown:'M2 7L7 11 12 4 17 11 22 7 19 17H5ZM6 20H18',
  coin:'M21 12a9 9 0 1 1-18 0a9 9 0 1 1 18 0ZM12 7L16 12 12 17 8 12Z',
  flag:'M5 21V3M5 5Q9 2 13 5T21 5V15Q17 18 13 15T5 15',
  shield:'M12 2L21 6Q21 17 12 22Q3 17 3 6ZM12 6V17',
  heart:'M12 21C7 17 2 12 2 8C2 2 9 1 12 6C15 1 22 2 22 8C22 12 17 17 12 21Z',
  pause:'M8 5V19M16 5V19',
  cross:'M5 5L19 19M5 19L19 5',
  focus:'M20 12a8 8 0 1 1-16 0a8 8 0 1 1 16 0ZM12 1V7M12 17V23M1 12H7M17 12H23',
};
export function sigil(name) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${name === 'pause' ? 4 : 1.8}" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${lines[name]}"/></svg>`;
}
