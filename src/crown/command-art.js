// The campaign uses the same enamel spell tiles and cast performances as
// the Hall. Items have their own silhouettes so a small slot stays readable.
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

export function emblem(hero,index) {
  const {tone,svg} = spellEmblem(...spells[hero][index]);
  return enamel(tone,svg);
}

const shapes = {
  tonic: ['jade', 'M21 5H39V13H36V19C36 23 49 26 49 39Q49 54 38 56H22Q11 54 11 39C11 26 24 23 24 19V13H21Z',
    'M15 34L22 43 36 31 45 34Q30 25 15 34 M26 21V14H31L30 23 21 28Z',
    'M22 6H38V12H22Z M27 33H33V39H39V45H33V51H27V45H21V39H27Z'],
  ward: ['sun','M13 21L20 15A10 10 0 1 1 40 15L47 21 43 46 48 51 31 57 12 51 17 46Z',
    'M16 22L29 24 44 22 40 44 30 48 20 44Z M24 14Q30 -2 36 14Z',
    'M31 24L21 36 30 43 39 36Z M12 18L30 12 48 18 46 21 30 24 14 21Z'],
  thorn:['amber','M9 11L20 18 30 3 38 18 53 10 49 25 55 34 50 33Q50 51 30 57Q10 51 10 33L5 35 12 24Z',
    'M18 31Q29 25 42 31Q44 48 30 50Q16 46 18 31',
    'M29 7L33 22 22 17Z M6 33L22 25 13 25Z M36 25L48 15 44 26Z M12 32Q14 49 29 53Q17 49 12 32'],
  brooch:['ruby','M30 4L39 13 52 14 49 28 55 38 42 43 37 55 30 49 22 55 18 43 5 38 11 26 8 14 22 13Z',
    'M30 10L38 20 47 18 42 35 30 44 18 35 13 18 22 20Z',
    'M30 41L17 28Q13 15 30 22Q47 15 43 28Z M12 35L23 41 14 33Z M23 14L30 7 37 14 30 11Z'],
  boots:['sky','M17 8L49 4 42 26 43 39 51 42 50 50 38 53 31 48 9 55 5 47 19 36 24 22Z',
    'M25 15L44 9 41 18 28 23Z M26 30L40 23 40 27 24 36Z M10 48L38 40 31 46 11 52Z',
    'M18 8L48 5 46 10 22 15Z M10 40L24 29 24 38Z M40 35L43 42 37 42Z'],
  amber:['violet','M31 3L51 19 46 42 28 56 9 41 11 20Z',
    'M13 21L30 12 48 20 42 38 29 51 15 39Z',
    'M31 6L29 15 14 20Z M19 25L29 15 40 23 30 38Z M42 27L40 38 29 50Z'],
  talon:['sky','M29 22L12 11 3 7 7 24 14 31 6 30 20 42 29 55 41 41 53 30 45 31 53 21 57 6 43 11Z',
    'M30 22L9 13 19 28 30 33 47 23 53 12Z M20 36L32 41 42 32 30 51Z',
    'M23 19L30 9 40 19 33 20 30 33Z M9 15L25 25 15 23Z M48 16L37 27 47 23Z'],
  oak:['jade','M31 3L46 11 54 10 49 34 39 47 30 56 16 45 7 33 4 10 18 12Z',
    'M30 8L46 17 48 16 44 33 30 51 15 32 11 17 21 16Z',
    'M30 14L43 28H38L42 34H33L38 43 30 39 23 43 27 34H18L22 28H17Z'],
  blood:['plum','M30 2L47 22 57 16 51 34 48 45 30 57 14 47 9 32 4 14 14 20Z',
    'M30 5L45 27 49 25 43 43 30 53 16 42 11 24 21 28Z',
    'M29 13C30 23 48 38 30 43C10 39 29 23 29 13 M12 35L28 50 16 44Z M36 45L44 39 42 44Z'],
  comet:['violet','M29 2L36 15 54 9 47 26 58 35 40 39 33 57 23 44 6 50 15 32 1 20 21 20Z',
    'M30 6L36 21 47 15 39 29 53 34 35 36 33 52 27 37 12 46 22 32 9 24 26 27Z',
    'M30 13L34 25 43 26 36 31 32 44 28 33 18 30 28 27Z'],
  oath:['sun','M4 11L19 23 31 3 42 23 57 11 52 36 40 48 31 56 13 40Z',
    'M10 20L22 28 31 11 39 28 51 19 46 32 31 41 16 32Z M13 36L31 45 47 36 31 53Z',
    'M29 12L35 25 31 36 24 27Z M12 27L22 31 17 34Z M48 25L37 31 44 35Z'],
};

export function equipment(key) {
  const [tone,outer,cut,light] = shapes[key] || shapes.amber;
  return enamel(tone,`<svg viewBox="0 0 60 60" aria-hidden="true"><path d="${outer}" fill="var(--spell-tone)" stroke="var(--spell-edge)" stroke-width="3" stroke-linejoin="round"/><path d="${cut}" fill="var(--spell-edge)"/><path d="${light}" fill="var(--spell-light)"/></svg>`);
}

const lines = {
  wave:'M2 8Q6 1 12 8T22 8M2 14Q6 7 12 14T22 14M2 20Q6 13 12 20T22 20',
  crown:'M2 7L7 11 12 4 17 11 22 7 19 17H5ZM6 20H18',
  coin:'M21 12a9 9 0 1 1-18 0a9 9 0 1 1 18 0ZM12 7L16 12 12 17 8 12Z',
  shop:'M4 10H20L22 21H2ZM8 10V7A4 4 0 1 1 16 7V10M8 14L12 17 16 14',
  flag:'M5 21V3M5 5Q9 2 13 5T21 5V15Q17 18 13 15T5 15',
  shield:'M12 2L21 6Q21 17 12 22Q3 17 3 6ZM12 6V17',
  heart:'M12 21C7 17 2 12 2 8C2 2 9 1 12 6C15 1 22 2 22 8C22 12 17 17 12 21Z',
  pause:'M8 5V19M16 5V19',
  cross:'M5 5L19 19M5 19L19 5',
  dodge:'M3 19L10 6 16 6 9 19ZM13 19L20 6M2 9H7M1 13H5',
  focus:'M20 12a8 8 0 1 1-16 0a8 8 0 1 1 16 0ZM12 1V7M12 17V23M1 12H7M17 12H23',
};
export function sigil(name) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${name === 'pause' ? 4 : 1.8}" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${lines[name]}"/></svg>`;
}
