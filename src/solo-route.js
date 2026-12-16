import { CAULDRON_ID, DIFFICULTY, SPILLWAY_ID } from './config.js';

function shortName(map) {
  return map.name.replace(/^(Trial of the |Iron Rain — |Lane Test — )/, '');
}

// Trials use the original scenario roster, including saved hero picks.
const trialTips = {
  scott: 'Let a pack surround Scott before swinging Gravity Hammer to hit the whole group.',
  alexander: 'Use Alexander’s Kickback Charge as foes close in. The retreat gives his rifle more room.',
  danny: 'Use The Weave to move Daniel through a pack, cutting enemies on the way to safety.',
  turtle: 'Use Turtle’s Last Stand when a pack closes in. Its thorns punish attackers.',
  john: 'Drop John’s Last Call in a doorway. Keep enemies in the puddle to slow them.',
  tiger: 'Slow a group with Tiger’s Dread Well, then place Stillpoint inside it for a stun.',
  aaron: 'Summon Aaron’s Astral Sentinel before a fight. Stay close to heal it with Mending Pulse.',
  lina: 'Cast Lina’s Dragon Slave down a corridor to hit every enemy in line.',
  sniper: 'Aim Rykus’s Microdrone Field ahead of the pack. It takes a moment to open.',
  axe: "As Axe, draw a pack in with Berserker's Call. Each hit brings Counter Helix closer to a spin.",
  sven: 'Aim Sven’s Storm Hammer at the center of a group to stun nearby enemies.',
  tynor: 'Mark enemies with Tynor’s basic attacks. Change range before firing Faultline.',
  nightshed: 'Mark a pack with Nightshed’s venom. Back away before using Faultline to burst the marks.',
  draco: 'Place Draco’s Relay Field across a doorway to heal allies and slow enemies.',
  rowan: 'Plant Rowan’s Thorn Seed where the horde will stop. Grow it with basic hits before Wild Bloom.',
  iska: 'Send Iska’s Rime Lance down the corridor. Freeze chilled targets with Ice Break.',
  corvin: 'Pass through a crowd with Corvin’s Raven Step. Land a hit before Wing Recall takes you back.',
  torren: 'Shield Torren’s party with Iron Fleece. Rush through a line of foes for more armor.',
  vesper: 'Spin thread with Vesper’s basic hits. Save Moon Stitch for a wounded friend.',
  kesh: 'Catch a group in Kesh’s Cinder Fan. Spend the heat with Kiln Heart to recover health.',
};

// The same terrain can host a siege or survival, each with a different tip.
const fieldTips = {
  'campaign-1': 'Build a camp for reinforcements. Follow the first wave to the nearest hive.',
  'campaign-2': 'Secure the closest deposit before sending your hero to defend a richer one.',
  'campaign-3': 'Keep troops near your towers. The Shrieker can silence them with a scream.',
  'campaign-4': 'Save a crowd attack for the walkers the Gravelord raises.',
  'campaign-5': 'Check the other two passes before you lead a push through the third.',
  'survival-1': 'Keep building defenses after the last hive falls. The waves keep coming.',
  [`survival-${CAULDRON_ID}`]: 'Use the ramps to reach the walls and switch between gates as the horde turns.',
  [`survival-${SPILLWAY_ID}`]: 'Watch both river crossings. Keep a reserve between the bridge and the causeway.',
};

export function collectionName(route) {
  if (route.key === 'labyrinth') return 'Dungeon trials';
  if (route.key === 'outposts') return 'Lane battles';
  return route.title;
}

export function trialPractice(hero) {
  return trialTips[hero] || 'Dodge heavy hits and look for an opening.';
}

export function soloRoutePanel(progress, escape, results = false, hero = null) {
  if (!progress) return results ? '<p class="tagline">Solo progress could not be saved on this device.</p>' : '';
  const { route, label, steps, difficulty, suggested } = progress;
  const link = !results && suggested && (suggested.route.key === route.key
    ? 'Next · ' + shortName(suggested) : 'Explore ' + collectionName(suggested.route));
  const advice = route.key === 'labyrinth'
    ? `<span class="trial-practice">${escape(trialPractice(hero))}</span>` : escape(fieldTips[progress.current?.map.id] || route.practice);
  const marks = steps.map(step => `<i class="${step.done ? 'done' : ''}"></i>`).join('');
  return `<section class="solo-route" aria-label="Solo progress on this device">
    <div><strong>${escape(collectionName(route))} · ${label}</strong>
      <span class="route-marks" aria-hidden="true">${marks}</span>
      <span>${DIFFICULTY[difficulty].label}</span></div>
    <p><b>Tip</b> · ${advice}</p>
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
    const name = browse.route.key === map.route.key ? shortName(browse) : collectionName(browse.route);
    onward = button('b-browse-route', 'Explore ' + name, won && !rematch);
  }
  return won ? onward + play : play + onward;
}
