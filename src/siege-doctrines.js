// The Long Siege. Time is relative to the first occupied Keep. Only simulation
// steps and accepted host orders advance the campaign, never HUD polling.
import { CASTLE_FLAGSHIP_ID, SIM_DT } from './config.js';
import { makeRNG } from './utils.js';

const ticks = seconds => Math.round(seconds / SIM_DT);
const option = (key, name, detail) => Object.freeze({ key, name, detail });
const milestones = [
  { title: 'First orders', detail: 'Choose a doctrine for this siege.', at: 0, fronts: 0, options: [
    option('muster', 'Rapid muster', 'Camps train troops 25% faster.'),
    option('bulwark', 'Bulwark', 'Buildings take 20% less damage.'),
    option('chest', 'War chest', 'Gain 40 gold at each occupied Keep.'),
  ] },
  { title: 'Battle lines', detail: 'Choose how your army holds the line.', at: 240, fronts: 2, options: [
    option('volley', 'Rolling volley', 'Troops deal 30% more damage.'),
    option('crossfire', 'Crossfire', 'Towers deal 40% more damage.'),
    option('armor', 'Field armor', 'Troops take 25% less damage.'),
  ] },
  { title: 'Break the siege', detail: 'Choose your final doctrine.', at: 540, fronts: 5, options: [
    option('sappers', 'Siege corps', 'Troops deal 60% more damage to strongholds.'),
    option('repair', 'Repair drones', 'Buildings recover 2% health every 5 seconds.'),
    option('reserve', 'Home guard', 'Each Keep gains two rangers now and every minute.'),
  ] },
];

const incidents = [
  { title: 'Supply skiffs', detail: 'The pilots have room for one shipment.', options: [
    option('gold', 'Take gold', 'Gain 30 gold at each occupied Keep.'),
    option('rangers', 'Call rangers', 'Two rangers join each Keep.'),
  ] },
  { title: 'Stranded convoy', detail: 'The convoy can spare one crew.', options: [
    option('engineers', 'Send engineers', 'Repair 35% building health. Gain 12 gold per Keep.'),
    option('soldiers', 'Call soldiers', 'Three soldiers join each Keep.'),
  ] },
  { title: 'Orbital relief', detail: 'One shuttle can reach the surface.', options: [
    option('medics', 'Send medics', 'Heal all heroes and troops. Gain 12 gold per Keep.'),
    option('gold', 'Take gold', 'Gain 30 gold at each occupied Keep.'),
  ] },
];

const arrivals = [50, 190, 340, 480, 670, 855];
const windowTicks = ticks(25);

export function createSiegeDoctrine(game, snap) {
  if (game.levelId !== CASTLE_FLAGSHIP_ID || game.mode !== 'campaign' || !game.builderOpening
    || !game.ironRain?.longSiege || game.castleRelations || game.worldArmy.length) return null;
  if (snap) return structuredClone(snap.siegeDoctrine ?? null);

  // Deal each incident once per cycle, without repeating across the boundary.
  const rng = makeRNG(game.rngSeed ^ 0x517ea9ed);
  let bag = [], last = -1;
  const events = arrivals.map(at => {
    if (!bag.length) bag = incidents.map((_, i) => i);
    const choices = bag.filter(i => i !== last);
    last = choices[Math.floor(rng() * choices.length)];
    bag.splice(bag.indexOf(last), 1);
    return { at: ticks(at + Math.floor(rng() * 20)), type: last, choice: null };
  });
  return { start: null, choices: [], finalAt: null, events };
}

function prompt(id, spec, seconds) {
  return { id, title: spec.title, detail: spec.detail, options: [...spec.options], seconds };
}

export function siegeBriefing(game) {
  const state = game.siegeDoctrine;
  if (!state) return null;
  const chosen = state.choices.map((key, i) => milestones[i].options.find(o => o.key === key));
  const briefing = { offer: null, event: null, chosen, nextSeconds: null };
  if (game.over || state.start == null) return briefing;
  const age = game.steps - state.start;
  const next = milestones[chosen.length];
  if (next) {
    const remaining = ticks(next.at) - age;
    if (remaining <= 0 || game.stats.nests >= next.fronts) {
      briefing.offer = prompt('orders-' + chosen.length, next, null);
    } else briefing.nextSeconds = Math.ceil(remaining * SIM_DT);
  }
  const index = state.events.findIndex(e => !e.choice && e.at <= age && age < e.at + windowTicks);
  if (index >= 0) {
    const event = state.events[index];
    briefing.event = prompt('event-' + index, incidents[event.type], Math.ceil((event.at + windowTicks - age) * SIM_DT));
  }
  return briefing;
}

export function validSiegeOrder(c) {
  if (c.p !== 0 || typeof c.choice !== 'string' || Object.keys(c).length !== 4) return false;
  const offers = milestones.find((_, i) => c.id === 'orders-' + i);
  if (offers) return offers.options.some(o => o.key === c.choice);
  return arrivals.some((_, i) => c.id === 'event-' + i)
    && incidents.some(event => event.options.some(o => o.key === c.choice));
}

function repair(game, fraction) {
  for (const b of game.buildings) {
    if (b.alive) b.hp = Math.min(b.maxHp, b.hp + b.maxHp * fraction);
  }
}

function deliver(game, key) {
  if (key === 'engineers') repair(game, 0.35);
  if (key === 'medics') {
    for (const u of game.units) if (!u.dead && u.hp > 0) u.hp = u.maxHp;
  }
  const amount = { chest: 40, gold: 30, engineers: 12, medics: 12 }[key];
  for (let seat = 0; seat < (game.commanderBases?.length ?? 1); seat++) {
    const keep = game.hqFor(seat);
    if (!keep?.alive) continue;
    if (amount) {
      game._creditSeat(seat, amount);
      game.stats.coins += amount;
    } else if (key === 'soldiers' || key === 'rangers' || key === 'reserve') {
      const soldiers = key === 'soldiers';
      for (let i = 0; i < (soldiers ? 3 : 2); i++) {
        const [x, z] = game._keepStand(keep);
        game._spawnUnit(soldiers ? 'soldier' : 'ranger', x, z, null, seat);
      }
    }
  }
}

export function resolveSiegeOrder(game, command) {
  if (!game.siegeDoctrine || !validSiegeOrder(command)) return false;
  const { offer, event } = siegeBriefing(game);
  const request = [offer, event].find(item => item?.id === command.id);
  const selected = request?.options.find(o => o.key === command.choice);
  if (!selected) return false;
  const state = game.siegeDoctrine;
  if (request === offer) {
    state.choices.push(selected.key);
    if (state.choices.length === milestones.length) state.finalAt = game.steps;
  } else {
    state.events[Number(event.id.slice('event-'.length))].choice = selected.key;
  }
  deliver(game, selected.key);
  game.msg(request.title + ' · ' + selected.name + ' · ' + selected.detail, 'info');
  return true;
}

export function tickSiegeDoctrine(game) {
  const state = game.siegeDoctrine;
  const age = game.steps - state.finalAt;
  if (state.choices[2] === 'repair' && age % ticks(5) === 0) repair(game, 0.02);
  if (state.choices[2] === 'reserve' && age % ticks(60) === 0) deliver(game, 'reserve');
}
