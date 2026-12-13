import { DIFFICULTY } from './config.js';

function shortName(map) {
  return map.name.replace(/^(Trial of the |Iron Rain — |Lane Test — )/, '');
}

// A Trial uses the original kit. Six heroes change abilities in Briarford,
// and three fight under another name. Teach the move that carries across.
const trialTips = {
  scott: 'Scott swings Gravity Hammer up close. Leap with Stonebound before Earthfall.',
  alexander: 'Stagger a foe with Trueflight. Alexander’s Kickback Charge becomes Vault.',
  danny: 'Walk through foes with Daniel’s Weave. Nightthorn ends stealth.',
  turtle: 'Draw attacks with Turtle’s Last Stand. Bastion gives nearby allies armor.',
  john: 'Slow a crowd with John’s Last Call. Hearthmist heals allies in its circle.',
  tiger: 'Slow foes in Tiger’s Dread Well, then stun them with Stillpoint.',
  aaron: 'Call Aaron’s Astral Sentinel. Stay close to heal it with Mending Pulse.',
  lina: 'Line up a crowd for Lina’s Dragon Slave. Mira does it with Wildfire.',
  sniper: 'Rykus slows groups with Microdrone Field. Windstep replaces Longglass.',
  axe: 'Axe draws foes with Berserker’s Call. Brann uses Challenge.',
  sven: 'Stun a group with Sven’s Storm Hammer. Aldren uses Thunderclap.',
  tynor: 'Mark enemies with Tynor’s shots. Change range before casting Faultline.',
  nightshed: 'Detonate venom with Nightshed’s Faultline. Soulbloom replaces Compression Well.',
  draco: 'Heal allies in Draco’s Relay Field. Look for War Banner in Briarford.',
  rowan: 'Plant Rowan’s Thorn Seed where the horde will stop. Grow it with basic hits before Wild Bloom.',
  iska: 'Send Iska’s Rime Lance down the corridor. Freeze chilled targets with Ice Break.',
  corvin: 'Pass through a crowd with Corvin’s Raven Step. Land a hit before Wing Recall takes you back.',
  torren: 'Shield Torren’s party with Iron Fleece. Rush through a line of foes for more armor.',
  vesper: 'Spin thread with Vesper’s basic hits. Save Moon Stitch for a wounded friend.',
  kesh: 'Catch a group in Kesh’s Cinder Fan. Spend the heat with Kiln Heart to recover health.',
};

export function trialPractice(hero) {
  return trialTips[hero] || 'Dodge heavy hits and look for an opening.';
}

export function soloRoutePanel(progress, escape, results = false, hero = null) {
  if (!progress) return results ? '<p class="tagline">Solo progress could not be saved on this device.</p>' : '';
  const { route, label, steps, difficulty, suggested } = progress;
  const link = !results && suggested && (suggested.route.key === route.key
    ? 'Next · ' + shortName(suggested) : 'Explore ' + suggested.route.title);
  const advice = route.key === 'labyrinth'
    ? `<span class="trial-practice">${escape(trialPractice(hero))}</span>` : escape(route.practice);
  const marks = steps.map(step => `<i class="${step.done ? 'done' : ''}"></i>`).join('');
  return `<section class="solo-route" aria-label="Solo progress on this device">
    <div><strong>${escape(route.title)} · ${label}</strong>
      <span class="route-marks" aria-hidden="true">${marks}</span>
      <span>${DIFFICULTY[difficulty].label}</span></div>
    <p><b>Briarford practice</b> · ${advice}</p>
    ${link ? `<button type="button" id="cu-suggested">${escape(link)} <span aria-hidden="true">→</span></button>` : ''}
  </section>`;
}

// Finishing the fourth chamber opens the final fight. It is never a
// substitute for beating the champion or a reason to mark the map clear.
export function soloTrialLoss(game, { cleared, total }) {
  const champion = game.level.boss.name;
  const exhausted = game.defeatCause === 'party_exhausted' && game.lives === 0;
  const allClear = total > 0 && cleared === total;
  const remaining = total - cleared;
  const summary = allClear
    ? `You cleared all ${total} chambers. ${champion} still stands.`
    : `${exhausted ? 'You ran out of lives. ' : ''}Clear ${total} chambers, then defeat ${champion}.`;
  const cause = {
    icon: '❤️',
    title: exhausted ? 'You ran out of lives' : 'Trial unfinished',
    detail: allClear ? 'The champion must fall to win the Trial.'
      : `${remaining} ${remaining === 1 ? 'chamber' : 'chambers'} left before the final fight.`,
  };
  return { summary, cause, action: allClear
    ? 'Save a spell for the champion. Back away when your health runs low.'
    : 'Choose a blessing after each chamber and save a spell for the next wave.' };
}

// Keep DOM order in lockstep with the first action offered to controllers.
// The Long Siege already owns a dedicated Rematch and harder option.
export function soloRouteActions(solo, won, rematch, escape) {
  if (!solo) return '';
  const { map, next, nextSaved, progress } = solo;
  const browse = !next && progress?.suggested;
  const button = (id, label, primary) =>
    `<button class="startbtn${primary ? ' primary' : ''}" id="${id}" type="button">${escape(label)}</button>`;
  const play = rematch ? '' : button('b-solo-retry', won ? 'Play again' : 'Retry · ' + shortName(map), !won || (!next && !browse));
  let onward = '';
  if (next) {
    const prefix = nextSaved ? 'View saved · ' : won || map.mode === 'survival' ? 'Next · ' : 'Skip to ';
    onward = button('b-next-scenario', prefix + shortName(next), won);
  } else if (browse) {
    const name = browse.route.key === map.route.key ? shortName(browse) : browse.route.title;
    onward = button('b-browse-route', 'Explore ' + name, won && !rematch);
  }
  return won ? onward + play : play + onward;
}
