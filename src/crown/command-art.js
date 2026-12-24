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
function tile(sheet,index,columns,rows,aspect=1) {
  const bleed=1;
  const size=100+bleed*2;
  const width=size*aspect;
  const left=-(index%columns)*width-(width-100)/2;
  const top=-Math.floor(index/columns)*size-bleed;
  const style=`width:${columns*width}%;height:${rows*size}%;left:${left}%;top:${top}%`;
  const role=sheet==='faces'||sheet==='reels/mark'?'rc-portrait':'rc-enamel';
  return `<span class="${role} rc-tile" aria-hidden="true"><img src="assets/crown/${sheet}.webp" style="${style}" alt="" draggable="false"></span>`;
}

export function portrait(key,eyes=0) {
  if(key==='sniper')return tile('reels/mark',eyes,2,2,16/9);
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

// Small status marks use a solid silhouette, shaded facet and glint. Avoid
// gradients with shared SVG IDs because the coin appears once per reward.
const marks = {
  wave:['M1 9Q5 0 12 4T23 3Q21 11 12 8T1 9ZM1 15Q5 6 12 10T23 9Q21 17 12 14T1 15ZM1 21Q5 12 12 16T23 15Q21 23 12 20T1 21Z',
    'M12 4Q19 8 23 3Q21 11 12 8ZM12 10Q19 14 23 9Q21 17 12 14ZM12 16Q19 20 23 15Q21 23 12 20Z'],
  crown:['M1 5L7 10 12 2 17 10 23 5 20 17H4ZM4 18H20V21H4Z',
    'M1 5L7 10 4 17ZM12 2L17 10 12 16ZM23 5L20 17H15ZM4 20H20V21H4Z','M12 3L8 12 11 10Z'],
  coin:['M8 1H16L23 8V16L16 23H8L1 16V8Z',
    'M23 8V16L16 23H8L2 16 9 19 16 18 20 14ZM12 5L18 12 12 18 6 12Z','M2 10L9 2H16L9 6ZM12 8L15 12 12 16 9 12Z'],
  flag:['M3 22V3L5 1 7 3V4Q11 1 15 4L22 3V15Q18 17 14 15L7 16V22Z',
    'M11 3L15 4V15L11 14ZM5 13H7V22H5Z','M7 4L11 3V5L7 7ZM15 4L22 3 15 7Z'],
  shield:['M12 1L22 5 20 15 12 23 4 15 2 5Z',
    'M12 5L19 7 17 14 12 19ZM4 15L12 19 20 15 12 23Z','M3 5L12 1 21 5 12 4Z'],
  heart:['M12 22L1 11V5L6 2 12 6 18 2 23 5V11Z',
    'M1 11L12 17 23 11 12 22ZM12 6L18 2 12 12Z','M2 6L6 3 9 5 3 9Z'],
  pause:['M4 4H10V20H4ZM14 4H20V20H14Z','M8 7L10 4V20H4L8 17ZM18 7L20 4V20H14L18 17Z',
    'M4 4H10L4 9ZM14 4H20L14 9Z'],
  cross:['M2 5L5 2 12 9 19 2 22 5 15 12 22 19 19 22 12 15 5 22 2 19 9 12Z'],
  focus:['M12 2a10 10 0 1 1 0 20 10 10 0 1 1 0-20M12 5a7 7 0 1 0 0 14 7 7 0 1 0 0-14M12 8L16 12 12 16 8 12Z'],
};

export function sigil(name) {
  const [body,shade,shine] = marks[name];
  return `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="${body}"/>
    ${shade ? `<path fill="#9a2417" opacity=".54" d="${shade}"/>` : ''}
    ${shine ? `<path fill="#fff6bb" d="${shine}"/>` : ''}
  </svg>`;
}
