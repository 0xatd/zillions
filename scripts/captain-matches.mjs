// A reproducible input driver for Briarford. The pilot uses normal commands,
// team vision and the same spell targeting as opponents. Its results compare
// simulations and opening policies. They cannot predict human win rates.
//
// node scripts/captain-matches.mjs all normal 1213 --verify
// node scripts/captain-matches.mjs sniper casual 1213 --opening=south --learn
// node scripts/captain-matches.mjs corvin brutal 1213 --rivals --seconds=360
// node scripts/captain-matches.mjs rowan normal 1213 --team=corvin,kesh,vesper --verify
//
// --solo uses the current single-player starting lineup.
// --east plays the opposite side as a guest against a scripted host.
// node scripts/captain-matches.mjs all normal 1213 --solo --east --verify
// node scripts/captain-matches.mjs corvin normal 2231 --solo --windups --rotate
// --learn submits only the first skill and decides once per second.
// --cadence=N sets ticks between decisions (9 by default, 30 with --learn).
// --call asks the partner to join the pilot at the opening post once.
// --dodge rolls in response to visible incoming shots and delayed blasts.
// --windups also reacts to aimed bolts and melee swings about to land.
// --rotate seeks open posts away from the ally and secures all three before a raid.
// --outpost=camp or --outpost=spring builds at the closest secure, vacant post.
// --recover waits at a safe allied Keep until 70% health.
// --verify checks a mid-fight JSON save and the full share replay for each row.
// --team specifies three other captains in ally, rival, rival order.
// --rivals cycles all available paired opponents, preserving the player's ally.
import assert from 'node:assert/strict';
import { CONQUEST_ID, DIFFICULTY, HEROES, SIM_DT, levelById } from '../src/config.js';
import { Game } from '../src/game.js';
import { TerrainField } from '../src/terrain.js';
import { fieldTeam } from '../src/briarford.js';
import { soloLineup } from '../src/solo-teams.js';
import { dodgeInput } from './captain-dodge.mjs';
import { eastRoom, issuePilotOrder, scriptedHost } from './captain-seats.mjs';
import { outpostBlock, ownOutpost } from '../src/outposts.js';
import { atHomeKeep } from '../src/conquest.js';
import { nextRivals } from '../src/conquest-rivals.js';
import { castleSideResult } from '../src/castle-relations.js';
import { castInLane, chooseLaneUpgrade } from '../src/conquest-combat-ai.js';
import { fieldOrderBlock } from '../src/field-orders.js';
import { fogVisionSources, visibleInFog } from '../src/fog-of-war.js';
import { heroAbilityEntries } from '../src/hero-abilities.js';
import { spellManaCost } from '../src/hero-spells.js';
import { unitBuffMod } from '../src/combat-buffs.js';
import { stateHash } from '../src/lockstep-hash.js';
import { buildShareReplay, replayShare } from '../src/share-replay.js';

const args = process.argv.slice(2);
const [captain = 'sniper', difficulty = 'normal', seedArg = '1213'] = args.filter(a => !a.startsWith('--'));
const option = (name, fallback) => args.find(s => s.startsWith('--' + name + '='))?.split('=')[1] ?? fallback;
const verify = args.includes('--verify'), rivals = args.includes('--rivals'), learn = args.includes('--learn');
const call = args.includes('--call');
const outpost = option('outpost','');
assert.ok(['','camp','spring'].includes(outpost),'Select --outpost=camp or --outpost=spring');
const cadence = Number(option('cadence',learn ? 30 : 9));
assert.ok(Number.isSafeInteger(cadence) && cadence > 0, 'Use a positive tick count for --cadence');
const windups = args.includes('--windups');
const dodge = windups || args.includes('--dodge'), rotate = args.includes('--rotate'), recover = args.includes('--recover');
const east = args.includes('--east'), solo = args.includes('--solo');
assert.ok(!east || !rivals, '--rivals rotates computer opponents in a West-hosted solo game');
const seat = east ? 2 : 0, rival = 2 - seat, side = seat >> 1, forward = east ? -1 : 1;
const seed = Number(seedArg), seconds = Number(option('seconds', 480)), opening = option('opening', 'center');
const lane = ['center', 'north', 'south'].indexOf(opening);
const keys = captain === 'all' ? Object.keys(HEROES) : [captain];
const team = option('team', '').split(',').filter(Boolean);
if (team.length) {
  assert.ok(!rivals && captain !== 'all', '--team uses one captain and one opposing pair');
  assert.ok(team.length === 3 && team.every(k => Object.hasOwn(HEROES, k))
    && new Set([captain, ...team]).size === 4, 'Use --team=ally,rival,rival with four distinct captains');
}
assert.ok(keys.every(key => Object.hasOwn(HEROES, key)) && Object.hasOwn(DIFFICULTY, difficulty));
assert.ok(lane >= 0 && (seed >>> 0) === seed && Number.isInteger(seconds) && seconds > 0);
const level = levelById(CONQUEST_ID);
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const json = value => JSON.parse(JSON.stringify(value));
const round = value => Math.round(value * 10) / 10;

function decide(g) {
  const h = g.heroes[seat];
  if (h.dead || unitBuffMod(h, 'stun') || unitBuffMod(h, 'taunt') || h.spells?.effects.some(e => e.channel)) return;
  const issue = command => issuePilotOrder(g, seat, command);
  const choice = chooseLaneUpgrade(g, h, learn ? 'casual' : 'brutal');
  if (choice) issue({ t:'heroUpgrade', key:choice.key });
  const camp = g.plots.find(p => p.ownerSeat === seat && p.kind === 'camp_militia');
  if (!camp.work && g.plotOffers(camp).some(o => o.cost <= g.goldFor(seat))) issue({ t:'raise', id:camp.id });
  const nearest = (a, b) => distance(h, a) - distance(h, b) || a.id - b.id;
  const allies = g.units.filter(u => !u.dead && g.alliedUnits(h, u));
  const sight = fogVisionSources({ units:allies, buildings:g.buildings.filter(b => g.alliedUnits(h, b)) });
  const foes = g.units.filter(u => !u.dead && !(u.weaveT > 0) && !g.alliedUnits(h, u) && visibleInFog(sight, u.x, u.z));
  const targets = [...foes, ...g.zombies].filter(u => !u.dead && distance(h, u) < 10).sort(nearest);
  const home = g.hqFor(seat);
  const danger = foes.some(u => Math.hypot(u.x - home.cx, u.z - home.cz) < 13);
  const held = g.conquest.sites.filter(s => s.owner === side).sort(nearest);
  if (outpost && !ownOutpost(g, seat)) {
    const site = held.find(s => !outpostBlock(g, seat, s.id, outpost));
    if (site) issue({t:'outpost',site:site.id,kind:outpost});
  }
  const banner = held.find(s => !fieldOrderBlock(g, seat, s.id));
  if (danger && !fieldOrderBlock(g, seat, -1)) issue({ t:'fieldOrder', site:-1 });
  else if (banner) issue({ t:'fieldOrder', site:banner.id });
  const roll = dodge && dodgeInput(h, foes, windups);
  if (roll) {
    issue(roll);
    return;
  }
  if (learn) {
    const target = targets[0];
    if (target && !h.abilCd) issue({ t:'cast', slot:0, x:target.x, z:target.z, id:target.id });
  } else {
    castInLane(g, h, 'brutal', allies, targets, issue);
    if (h.spells?.effects.some(e => e.channel)) return;
    const weak = targets.find(u => u.hero && g.canFocusEnemy(h, u));
    if (weak && h.focusId !== weak.id && h.raidSeat == null) issue({ t:'focus', id:weak.id });
  }

  const toward = ({ x, z }, k = 'attack') => {
    if (distance(h, { x, z }) > 1.5 && (h.orderKind !== k || h.orderX !== x || h.orderZ !== z)) {
      issue({ t:'horder', k, x, z });
    }
  };
  const cover = { x:home.cx + 5 * forward, z:home.cz };
  const fleeing = h.orderKind === 'move' && h.orderX === cover.x && h.orderZ === cover.z;
  if (fleeing && distance(h, cover) > 1.5) return;
  if (recover && !danger && atHomeKeep(g, h, seat) && h.hp < h.maxHp * .7) {
    if (h.orderKind !== 'hold') issue({ t:'hhalt', k:'hold' });
    return;
  }
  if (h.hp < h.maxHp * .23 && targets.length && distance(h, cover) > 9) return toward(cover, 'move');
  const partner = g.heroes[seat + 1];
  // The allied captain already responds to a threatened Keep. A rotating
  // pilot covers for a fallen partner if the defenses are in trouble.
  if (danger && !held.length && (!rotate || (partner.dead && home.hp < home.maxHp * .5))) return toward(cover);
  const first = g.conquest.sites[lane];
  if (g.time < 25 && first.owner !== side) return toward(first);
  if (held.length >= (rotate ? 3 : 2)) {
    const keep = g.hqFor(rival);
    if (h.raidSeat !== rival) issue({ t:'horder', k:'attack', rival, x:keep.cx, z:keep.cz });
    if (h.raidSeat === rival) return;
    return toward({ x:keep.cx - 7 * forward, z:keep.cz });
  }
  const open = g.conquest.sites.filter(s => s.owner !== side);
  const risk = s => distance(h, s) + 12 * foes.filter(u => distance(s, u) < 10).length
    + (!partner.dead && distance(partner, s) < 10 ? 18 : 0);
  const post = rotate
    ? open.find(s => distance(h, s) <= s.radius) || open.sort((a, b) => risk(a) - risk(b) || a.id - b.id)[0]
    : open.sort(nearest)[0];
  const range = distance(h, post);
  const claim = !learn && !post.guards && range > post.radius && range < 9 && h.hp > h.maxHp * .5;
  toward(post, claim ? 'move' : 'attack');
}

function match(roster) {
  const start = (saved = null) => new Game(new TerrainField(level.seed, level.theme, level),
    difficulty, roster, saved, level.id, 'campaign', { rngSeed:seed });
  const g = start(), hero = g.heroes[seat];
  const host = east && scriptedHost(g, difficulty);
  g.inputLog = [];
  const active = heroAbilityEntries(hero.def).filter(e => !e.ability.passive);
  const casts = {}, first = {}, levels = {};
  let dead = 0, low = 0, rolls = 0, evaded = 0, saved, hash, nextCommand;
  while (!g.over && g.steps < seconds / SIM_DT) {
    if (host) host();
    if (call && g.steps === 0) issuePilotOrder(g,seat,{ t:'callPost', site:lane });
    if (g.steps % cadence === 0) decide(g);
    g.update(SIM_DT);
    if (hero.dead) dead++;
    else if (hero.def.mana && hero.spells?.mana < spellManaCost(hero, 0)) low++;
    levels[hero.level] ??= round(g.time);
    for (const event of g.events) {
      if (event.type === 'dodge' && event.heroKey === hero.key) rolls++;
      if (event.type === 'heroimpact' && event.targetId === hero.id && event.evaded) evaded++;
      if (event.type !== 'cast' || event.heroId !== hero.id) continue;
      first[event.key] ??= round(g.time);
      casts[event.key] = (casts[event.key] || 0) + 1;
    }
    g.events.length = 0;
    if (verify && !saved && (g.time >= 90 || (g.time >= Math.min(30, seconds / 3)
        && (hero.attackShots?.length || hero.spells?.effects.length)) || g.steps >= seconds / SIM_DT / 2 || g.over)) {
      saved = json(g.snapshot());
      hash = stateHash(g);
      nextCommand = g.inputLog.length;
    }
  }
  if (verify) {
    const restored = start(saved);
    assert.equal(stateHash(restored), hash, hero.key + ' saved state');
    while (!restored.over && restored.steps < g.steps) {
      while (g.inputLog[nextCommand]?.[0] === restored.steps) {
        restored.exec(json(g.inputLog[nextCommand++][1]), { record:false });
      }
      restored.update(SIM_DT);
      restored.events.length = 0;
    }
    assert.equal(nextCommand, g.inputLog.length);
    assert.equal(restored.steps, g.steps);
    assert.equal(stateHash(restored), stateHash(g), hero.key + ' continuation');
    assert.equal(replayShare(json(buildShareReplay(g))).status, 'verified', hero.key + ' full replay');
  }
  const outcome = castleSideResult(g.castleRelations);
  const result = !g.over ? 'cutoff' : outcome.draw ? 'draw' : outcome.winners.includes(seat) ? 'win' : 'loss';
  console.log(JSON.stringify({ key:hero.key, roster:g.heroKeys, seat, difficulty, seed, opening, learn, cadence, call, dodge, windups, rotate, recover, rolls, evaded, result,
    outpost, posts:g.conquest.captures, troops:g.conquest.reinforcements,
    scouts:g.conquest.scouts, springHealing:g.conquest.springHealing?.map(n=>round(n/100)),
    time:round(g.time), levels, casts, first, missed:active.map(e => e.ability.key).filter(key => !casts[key]),
    kills:hero.heroKills, deaths:hero.heroDeaths, assists:hero.heroAssists,
    deadSeconds:round(dead * SIM_DT), belowFirstSkillCostSeconds:round(low * SIM_DT),
    orders:g.inputLog.length, hash:stateHash(g), verified:verify }));
  return nextRivals(g);
}

for (const key of keys) {
  const seen = new Set();
  let roster = solo ? soloLineup(key, difficulty) : fieldTeam([key], difficulty);
  if (team.length) roster = roster.map((seat, i) => i ? { ...seat, k:team[i - 1] } : seat);
  if (east) roster = eastRoom(roster, difficulty);
  while (roster && !seen.has(roster.slice(2).map(h => h.k).join())) {
    seen.add(roster.slice(2).map(h => h.k).join());
    roster = match(roster);
    if (!rivals) break;
  }
}
