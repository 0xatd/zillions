// First-run presentation rules. This module never touches the simulation,
// the lockstep hash, or the seeded sim random source.
import { CULTURE_ARMIES, cultureKey, HEROES, PLOT_KINDS } from './config.js';
import { constructionPercent, constructionTimeLeft } from './plot-presentation.js';
import { isCastleBotMatch } from './lobby-computers.js';
import { KEEP_PRICE, nearbyTownClaim } from './claim.js';
import { castleClaimNotes } from './castle-claim.js';
import { heroAbilityEntries } from './hero-abilities.js';
import { fogVisionSources, visibleInFog } from './fog-of-war.js';
import { CHAPTER_COLORS, CHAPTER_EMBLEMS, CHAPTER_LEADERS, leaderRecord, recruitmentAllowed } from './chapter.js';

export function customGameHero(picked, legacy, worldHero) {
  if (Object.hasOwn(HEROES, picked)) return picked;
  if (legacy !== worldHero && Object.hasOwn(HEROES, legacy)) return legacy;
  return 'sniper';
}

export const PLAYABLE_LEADER_KEYS = Object.freeze(['vanguard', 'alexander', 'aaron', 'tiger']);

export const QUICK_DEFAULTS = Object.freeze({
  chapterName: 'First Landing',
  founderName: 'Vanguard',
  army: 'european',
  color: 'cobalt',
  emblem: 'star',
  difficulty: 'casual',
  leader: 'vanguard',
});

const CHAPTER_NAMES = ['First Landing', 'Greenfall Host', 'Ash Gate', 'North Watch', 'Low Keep'];
const FOUNDER_NAMES = ['Vanguard', 'Marshal', 'Warden', 'Captain', 'Herald'];
const DIFFICULTIES = ['casual', 'normal', 'brutal'];

export function randomizeQuickSetup(rng = Math.random) {
  const pick = (list) => list[Math.min(list.length - 1, Math.floor(rng() * list.length))];
  return {
    chapterName: pick(CHAPTER_NAMES),
    founderName: pick(FOUNDER_NAMES),
    army: pick(Object.keys(CULTURE_ARMIES)),
    color: pick(Object.keys(CHAPTER_COLORS)),
    emblem: pick(Object.keys(CHAPTER_EMBLEMS)),
    difficulty: pick(DIFFICULTIES),
    leader: 'vanguard',
  };
}

export function normalizeQuickSetup(raw = {}) {
  const chapterName = String(raw.chapterName || QUICK_DEFAULTS.chapterName).trim().slice(0, 32) || QUICK_DEFAULTS.chapterName;
  const founderName = String(raw.founderName || QUICK_DEFAULTS.founderName).trim().slice(0, 18) || QUICK_DEFAULTS.founderName;
  return {
    chapterName,
    founderName,
    army: cultureKey(raw.army),
    color: Object.hasOwn(CHAPTER_COLORS, raw.color) ? raw.color : QUICK_DEFAULTS.color,
    emblem: Object.hasOwn(CHAPTER_EMBLEMS, raw.emblem) ? raw.emblem : QUICK_DEFAULTS.emblem,
    difficulty: DIFFICULTIES.includes(raw.difficulty) ? raw.difficulty : QUICK_DEFAULTS.difficulty,
    leader: PLAYABLE_LEADER_KEYS.includes(raw.leader) ? raw.leader : QUICK_DEFAULTS.leader,
  };
}

// Heroes a guest retry may start. Signed-in retry stays on the selected character.
export function localRetryHeroes(profile = {}, selected = '') {
  const keys = new Set();
  if (selected) keys.add(selected);
  if (profile?.lastHero) keys.add(profile.lastHero);
  for (const key of PLAYABLE_LEADER_KEYS) keys.add(leaderHeroKey(key));
  return [...keys];
}

export function leaderHeroKey(key) {
  if (key === 'vanguard') return 'scott';
  return HEROES[key] ? key : 'scott';
}

// What a culture changes on the battlefield. European is the reference line.
export function cultureExplain(key) {
  const army = CULTURE_ARMIES[cultureKey(key)];
  const changes = ['soldier', 'ranger', 'sniper'].map((trade) => {
    const unit = army.units[trade];
    return unit ? `${unit.name}: ${unit.trait}` : null;
  }).filter(Boolean);
  return {
    name: army.name,
    banner: army.banner,
    summary: army.blurb,
    changes: changes.length
      ? `${changes.join(' · ')} Camps still train militia, rangers and snipers, and every culture's trooper drops a walker in the same number of shots.`
      : 'Reference line. Militia, rangers and snipers use the baseline health, damage, range and speed. No evade, armor or splash. The other cultures trade those numbers inside a narrow band.',
  };
}

// A new chapter starts with its founder; companions are recruited, not unfinished kits.
export function leaderRoster(profile = {}) {
  return [
    {
      key: 'vanguard',
      name: 'Vanguard',
      role: 'Your founder. Frontline command.',
      playable: true,
      soon: false,
    },
    ...CHAPTER_LEADERS.map((leader) => ({
      key: leader.key,
      name: HEROES[leader.key]?.name || leader.key,
      role: leader.role,
      playable: !!leaderRecord(profile, leader.key),
      soon: false,
      status: leaderRecord(profile, leader.key) ? 'Ready in chapter' : recruitmentAllowed(profile, leader.key) ? 'Recruit in chapter' : 'Unlock through exploration or conquest',
    })),
  ];
}

export function abilityBar(hero, labels = ['Q', 'W', 'E', 'R']) {
  return [
    { key: 'Auto', name: 'Weapon', icon: '🎯', detail: 'Attacks automatically in range. Right-click to move or attack-move.', state: 'ready' },
    ...heroAbilityEntries(hero).map(({ ability, position }) => ability && ({
      key: ability.passive ? 'Passive' : labels[position] || `Slot ${position + 1}`, name: ability.name,
      icon: ability.icon || '✦', detail: ability.desc || '', state: ability.passive ? 'passive' : 'ready',
    })).filter(Boolean),
  ];
}

export const COACH_STEPS = Object.freeze([
  { id: 'ride', title: 'Ride to a gold flag', body: 'Right-click the ground to move. A gold flag marks each place a town can stand — the rings blink on your minimap. Ride to the nearest flag and press {build} on its ground. Claiming costs 40 gold and takes 3 seconds.' },
  { id: 'move', title: 'Lead the landing', body: 'Right-click the ground to move. Right-click an enemy to attack-move. A marker shows the order. Ride toward a gold flag.' },
  { id: 'found', title: 'Claim your town', body: 'Click a gold flag, then press Claim (or {build}) while your hero stands on its ground. Hold it for 3 seconds — the first hero there owns the town.' },
  { id: 'build', title: 'Prepare your first defense', body: 'Select a Militia Camp for troops or a Tower for defense. Choose Build or press {build} to send a builder. A Cottage or Field earns gold instead.' },
  { id: 'stances', title: 'Hold the Keep', body: 'Choose Defend below or press {defend}. Your squads cover the approaches while you intercept the attackers.' },
  { id: 'attack', title: 'Meet the incoming wave', body: 'Right-click an enemy to attack. Pick off the acid spitters; step out of the brute’s orange ring. {ability}, {ability2}, {ability3} and {ability4} are your four abilities. {center} recenters the camera. You can cast while a building is under construction.' },
  { id: 'victory', title: 'Break the first siege', body: 'Protect the Keep and defeat the marked wave. Select a damaged defense and choose Repair.' },
  { id: 'push', title: 'Take the initiative', body: 'First siege broken. Choose Push lanes below or press {push}. Escort your squads to a node to claim income and new defenses.' },
]);

// The first siege (campaign level 1) is a scripted state machine, so only it
// carries the "break the siege" and "take the initiative" lessons: every other
// colony match opens with the same founding lessons and the coach steps aside
// after the first real hit. Labyrinth trials have no colony and no flags, and
// the Daily Siege is a clean leaderboard run — neither gets the coach.
export const COACH_SIEGE_PLAN = Object.freeze({ kicker: 'FIRST SIEGE', steps: COACH_STEPS });
export const COACH_COLONY_PLAN = Object.freeze({
  kicker: 'FIRST LESSONS',
  steps: Object.freeze(COACH_STEPS.filter((step) => !['victory', 'push'].includes(step.id))),
});

const TOUCH_COACH_COPY = {
  ride: 'Tap a gold flag, then choose Ride there and claim. You can also tap open ground to move. Claiming costs 40 gold and takes 3 seconds.',
  move: 'Tap open ground to move. Tap a visible enemy to inspect it, then choose Attack to pursue.',
  found: 'Tap a gold flag and choose Claim. Hold your ground for 3 seconds.',
  build: 'Tap a Militia Camp for troops or a Tower for defense. Tap Build to send a builder. A Cottage or Field earns gold instead.',
  stances: 'Tap Defend below. Your squads cover the approaches while you intercept the attackers.',
  attack: 'Tap a visible enemy, then choose Attack. Pick off acid spitters and move out of the brute’s orange ring. Use your abilities while construction continues.',
  push: 'First siege broken. Tap Push lanes below. Escort your squads to a node to claim income and new defenses.',
};

export function survivalGoldHelp(game) {
  if (game.mode !== 'survival' || game.economy?.income !== 0) return '';
  return 'Buildings earn no gold. Move your hero near dropped coins to collect them. Hold lane nodes for steady income.';
}

export function coachPlan(game, { touch = false } = {}) {
  if (!game || game.mode === 'labyrinth' || game.mode === 'daily') return null;
  const plan = game.firstSiege ? COACH_SIEGE_PLAN : COACH_COLONY_PLAN;
  const goldHelp = survivalGoldHelp(game);
  if (!touch && !game.instantTownClaim && !game.ironRain && !goldHelp) return plan;
  const copy = touch ? { ...TOUCH_COACH_COPY } : {};
  if (goldHelp) {
    copy.build = 'Build a Militia Camp for troops or a Tower for defense. Buildings earn no gold here.';
    copy.stances = (touch ? 'Tap Defend below. ' : 'Choose Defend or press {defend}. ') + goldHelp;
    if (game.level?.kitWaves?.includes('surge')) {
      copy.attack = (touch ? 'Tap a visible enemy, then choose Attack. ' : 'Right-click an enemy to attack. ')
        + 'Swarms can climb the walls on all sides. Use your abilities where they pile up.';
    }
  }
  if (game.ironRain) {
    const push = touch ? 'Tap Push' : 'Choose Push or press {push}';
    copy.push = `First siege broken. ${push} and escort your squads to a node. Build a Forward Camp there to earn gold and reinforce the lane.`;
  }
  if (game.instantTownClaim) {
    copy.ride = touch
      ? `Tap Claim to build your Keep for ${KEEP_PRICE} gold. Too far away? Tap a gold flag and choose Ride there and claim. Tap open ground to move.`
      : `Press {build} near a gold flag to build your Keep for ${KEEP_PRICE} gold. Right-click the ground to move. Rings on the minimap mark available sites.`;
    copy.found = touch ? 'Tap the gold flag and choose Claim.' : 'Stand near the gold flag and press {build} to claim the town.';
  }
  const steps = plan.steps.map(step => ({ ...step, body: copy[step.id] || step.body }));
  if (game.soloCastleExpansion && game.builderOpening) {
    // Solo starts in claim range, and the first paid building is the player's
    // choice. Offer automatic spending separately after that building stands.
    const byId = Object.fromEntries(steps.map(step => [step.id, step]));
    const { ride, build, stances, attack } = byId;
    return { kicker: 'IRON RAIN', steps: [
      ride, build,
      { id: 'approve', title: 'Choose builder orders', body: 'Use Builders to approve individual plots or skip this lesson to keep building manually.' },
      { ...stances, body: 'Builders can now spend on approved plots. Pause spending in Builders. Choose Defend to guard the Keep.' },
      attack,
    ] };
  }
  return { ...plan, steps };
}

export function freshCoach(plan = COACH_SIEGE_PLAN) {
  return { kicker: plan.kicker, steps: plan.steps, index: 0, moved: false, founded: false, built: false, approved: false,
    attacked: false, defended: false, won: false, pushed: false };
}

export function coachAdvance(coach, event) {
  if (!coach || coachComplete(coach)) return coach;
  const next = { ...coach,
    moved: coach.moved || event.type === 'move',
    founded: coach.founded || event.type === 'founded',
    built: coach.built || event.type === 'built',
    approved: coach.approved || event.type === 'approved',
    attacked: coach.attacked || event.type === 'attack',
    defended: coach.defended || (event.type === 'stance' && event.stance === 'defend'),
    won: coach.won || event.type === 'firstsiege',
    pushed: coach.pushed || (coach.won && event.type === 'stance' && event.stance === 'attack'),
  };
  // Founding a city is itself a move: a player who rode straight to the flag
  // and pressed build never needs the "lead the landing" lesson afterwards.
  // The starting stance is already Defend. A squad can win this wave
  // without a stance change or a personal hit from the hero.
  const satisfied = { ride: next.founded, move: next.moved || next.founded, found: next.founded, build: next.built,
    approve: next.approved, stances: next.defended || next.won, attack: next.attacked || next.won, victory: next.won, push: next.pushed };
  const steps = next.steps || COACH_STEPS;
  while (next.index < steps.length && satisfied[steps[next.index].id]) next.index++;
  return next;
}

export function coachApply(coach, events) {
  return events.reduce((state, event) => coachAdvance(state, event), coach);
}

export function coachComplete(coach) {
  return !coach || coach.index >= (coach.steps || COACH_STEPS).length;
}

export function coachStep(coach, labels = {}) {
  const step = (coach?.steps || COACH_STEPS)[coach?.index];
  if (!step) return null;
  return { ...step, body: step.body.replace(/\{(\w+)\}/g, (_, key) => labels[key] || key) };
}

// Recovery guidance takes precedence over the current lesson. The order
// itself stays in the normal building panel, with its own price and confirm.
function damagedDefense(game) {
  let target = null;
  for (const plot of game.plots) {
    const keep = plot.kind === 'hq';
    const defensive = keep || plot.kind === 'tower' || plot.kind === 'wall' || plot.kind.startsWith('camp_');
    if (!plot.tier || !defensive) continue;
    const { hp, maxHp } = game.plotHpState(plot);
    const fraction = maxHp > 0 ? hp / maxHp : 0;
    if (!plot.ruined && fraction > (keep ? 0.75 : 0.60)) continue;
    const pending = ['repair', 'rebuild'].includes(plot.work?.mode);
    const offer = pending ? null : game.plotOffers(plot).find(offer => ['repair', 'rebuild'].includes(offer.mode));
    if (!offer && !pending) continue;
    const priority = (keep ? 2 : 0) + 1 - fraction;
    if (!target || priority > target.priority) target = { plot, keep, pending, offer, priority, fraction };
  }
  if (!target) return null;

  const { plot, keep, pending, offer, fraction } = target;
  const name = keep ? 'The Keep' : PLOT_KINDS[plot.kind].name;
  if (pending) return {
    key: `repair:${plot.id}:pending`, keepRecovery: keep, title: 'Work underway',
    body: `${name} is being restored. Hold the line while the timer runs.`,
  };
  const rebuild = offer.mode === 'rebuild';
  const canPay = game.gold >= offer.cost;
  const label = rebuild ? 'Rebuild' : 'Repair';
  const critical = keep && fraction <= 0.35;
  return {
    key: `repair:${plot.id}:${offer.mode}:${offer.cost}:${canPay}:${critical}`,
    keepRecovery: keep,
    title: rebuild ? `${name} has fallen` : critical ? `${name} is critical` : `${name} needs repairs`,
    body: canPay
      ? `${label} for ${offer.cost} gold from anywhere. Keep your squads on Defend while the work finishes.`
      : `${label} costs ${offer.cost} gold. Hold with your army and hero abilities while you save up.`,
    action: { kind: 'plot', id: plot.id, label: canPay ? `Open ${label}` : 'Inspect defense' },
  };
}

function openingCamp(game, player, plots = game.plots) {
  if (!game.builderOpening) return null;
  for (const camp of plots) {
    if (camp.kind !== 'camp_militia' || !game._ownsPlot(player, camp)) continue;
    const offer = game.plotOffers(camp).find(o => o.mode === 'build' && o.cost <= game.gold);
    if (!offer) continue;
    return {
      key: `camp:${camp.id}:${offer.cost}`,
      title: 'Prepare your first defense',
      body: `Choose Build for ${offer.cost} gold to train troops. You can also start with a Tower for defense or a Field for income.`,
      action: { kind: 'plot', id: camp.id, label: 'View Militia Camp' },
    };
  }
  return null;
}

// Continue the ruin prompt through the first squad. Read the local plot and
// crew each time so a refund, delay or restored save needs no tutorial state.
export function botOpening(game, player, selectedPlot = null) {
  if (!isCastleBotMatch(game) || !game.castleCapture
    || game.computerSeats[player] || game.phase !== 'live' || game.over || !game.hqFor(player)) return null;
  const hero = game.heroes[player];
  if (!hero || hero.dead || hero.raidSeat != null) return null;
  const territory = game.captureStatus(player);
  if (territory && (territory.state !== 'held' || territory.site !== game.commanderBases[player].site)) return null;

  const camps = game.plots.filter(plot => plot.ownerSeat === player && PLOT_KINDS[plot.kind]?.unit);
  const camp = camps.find(plot => plot.tier) || camps.find(plot => plot.work);
  if (selectedPlot != null && camp && selectedPlot !== camp.id) return null;
  if (camp?.tier) {
    // The first reinforcement ends the lesson, including after a reload.
    if (camp.musterSeq !== 1 || camp.ruined || camp.work || camps.some(plot => plot !== camp && plot.tier)) return null;
    const troops = game.units.filter(u => !u.hero && !u.dead && u.ownerSeat === player && u.camp === camp.id).length;
    if (!troops) return null;
    const strength = troops === 1 ? '1 troop' : `${troops} troops`;
    const stance = game.stanceFor(player);
    if (!game.castleRelations) {
      if (stance === 'defend') return {
        title: strength + ' defending your Keep', detail: 'Push sends them toward enemy fronts.',
        action: 'push', label: 'Push', plot: camp,
      };
      if (stance !== 'attack') return null;
      return {
        title: strength + ' advancing',
        detail: 'Lead your troops to a front marked by a diamond on the minimap.',
      };
    }
    if (stance === 'defend') return {
      title: strength + ' defending your Keep', detail: 'Follow sends them with your hero.',
      action: 'follow', label: 'Follow', plot: camp,
    };
    if (stance !== 'guard') return null;
    return {
      title: strength + ' following your hero',
      detail: 'Scout an enemy Keep. When it’s visible, choose Teams → Attack.',
    };
  }

  if (camp?.work) {
    const delay = game.crewUpgradeStatus(camp);
    const remaining = constructionTimeLeft(camp.work, game.workRate(camp.work));
    return {
      title: PLOT_KINDS[camp.kind].name,
      detail: delay === 'Travelling' ? 'Builders on the way' : delay || `Building · ${remaining} left`,
      progress: constructionPercent(camp.work),
    };
  }

  // Prefer militia, but an overlapping claim can remove that foundation.
  camps.sort((a, b) => Number(b.kind === 'camp_militia') - Number(a.kind === 'camp_militia'));
  for (const plot of camps) {
    const offer = game.plotOffers(plot).find(o => o.mode === 'build');
    if (!offer) continue;
    if (selectedPlot != null && selectedPlot !== plot.id) return null;
    const price = Math.ceil(offer.cost) + ' gold';
    const afford = game.goldFor(player) + 1e-6 >= offer.cost;
    if (selectedPlot === plot.id) return {
      title: offer.label, detail: afford ? `Choose Build below · ${price}` : `You need ${price} to build.`,
    };
    return {
      title: 'Your Keep is ready', detail: `Train your first squad · ${price}`,
      action: 'view', label: 'View ' + offer.label, plot,
    };
  }
  return null;
}

function soloSiegeLesson(game, lesson) {
  if (lesson === 'ride' && game.phase === 'found') {
    const site = game.map.sites[nearbyTownClaim(game)];
    if (!site) return null;
    const name = castleClaimNotes[site.referenceId]?.[0] || site.name;
    return {
      key: 'claim:' + name, title: 'Found your Keep',
      body: `Choose Claim at ${name} for ${KEEP_PRICE} gold. Build a Militia Camp next to train troops.`,
    };
  }
  if ((lesson !== 'build' && lesson !== 'approve') || game.phase !== 'live'
      || !game.builders || game.builders.approved.length) return null;
  const home = game.plots.filter(plot => plot.expansionSite == null && plot.kind !== 'outpost'
    && plot.nodeId == null && plot.keep == null && plot.outerDefense == null && plot.role !== 'outer'
    && game._ownsPlot(0, plot));
  if (lesson === 'build') {
    const pending = home.find(plot => plot.work && !plot.tier);
    if (pending) return {
      key: 'raising:' + pending.id, title: 'Construction underway',
      body: 'Guard your Keep while the builder works. Each camp trains and replaces its troops automatically.',
    };
    return openingCamp(game, 0, home);
  }
  if (!home.length) return null;
  const crew = game.builders;
  if (crew.paused) return {
    key: 'paused', title: 'Builders paused', body: 'Resume automatic work in Builders, or skip this lesson to keep building manually.',
  };
  const ids = home.map(plot => plot.id);
  const key = [crew.order, crew.reserve, ...ids].join(':');
  return {
    key, title: 'Allow automatic building?',
    body: `Builders can spend gold on ${ids.length} home plots, keeping ${crew.reserve} in reserve. To pick plots, use Builders → Approve ground.`,
    action: { kind: 'approve-home', id: key, ids, label: 'Approve home plots' },
  };
}

export function firstSiegeRecovery(game, player = 0, lesson = null) {
  if (game?.soloCastleExpansion && game.builderOpening && !game.over && player === 0 && lesson) {
    return soloSiegeLesson(game, lesson);
  }
  const siege = game?.firstSiege;
  if (game?.levelId !== 1 || game.phase !== 'live' || game.over) return null;
  if (siege?.stage === 'opening') {
    const plot = game.plots.find(p => p.work && game.firstSiegePlotActionable(p));
    if (!plot) return openingCamp(game, player);
    const name = PLOT_KINDS[plot.kind].name;
    return {
      key: `opening:${plot.id}:${plot.kind}`,
      title: `${name} ordered`,
      body: 'The first wave waits for construction to finish. Move your hero toward the gold arrow to meet the attack.',
      action: { kind: 'plot', id: plot.id, label: 'View construction' },
    };
  }
  if (siege?.stage !== 'warning' && siege?.stage !== 'defend') return null;
  const repair = damagedDefense(game);
  if (repair) return repair;
  if (siege.stage !== 'defend' || !Number.isFinite(siege.startedAt) || !siege.waveIds.length) return null;

  // A small remainder is a cleanup problem. A larger force gets more time
  // to reach the city before the coach interrupts the normal defense lesson.
  const remaining = siege.waveIds.length;
  if (game.time - siege.startedAt < (remaining <= 3 ? 60 : 90)) return null;
  const wave = new Set(siege.waveIds);
  const vision = fogVisionSources(game);
  const enemy = game.zombies.find(unit => !unit.dead && wave.has(unit.id)
    && visibleInFog(vision, unit.x, unit.z));
  const approach = game.nests[siege.nestId];
  return {
    key: `search:${remaining}:${enemy?.id ?? 'approach'}`,
    title: remaining === 1 ? 'Find the last attacker' : `Find the first wave · ${remaining} left`,
    body: enemy
      ? 'Follow the gold contact on the minimap. Leave your squads on Defend while your hero pursues it.'
      : 'Scout toward the first hive with your hero. Gold contacts appear on the minimap when you spot them.',
    action: enemy
      ? { kind: 'attacker', id: enemy.id, label: 'View attacker', x: enemy.x, z: enemy.z }
      : approach && { kind: 'approach', id: siege.nestId, label: 'View approach', x: approach.x, z: approach.z },
  };
}

// The battlefield is north-up: the camera and the minimap both put -Z at the
// top, so a bearing reads straight off the world axes.
export function compassLabel(dx, dz) {
  const sectors = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
  const deg = (Math.atan2(dx, -dz) * 180 / Math.PI + 360) % 360;
  return sectors[Math.round(deg / 45) % 8];
}

// The flag lesson points at the closest site without a city yet so the rider
// can match the coach to a world label and a blinking minimap ring. `founded`
// is the game's chosen site index (game.site, -1 before founding) and is left
// out of the search; if that leaves nothing, every site is a candidate again.
// The key changes only when the pointer text would, so the card repaints on a
// new nearest flag, bearing or 10 tiles of distance — never every frame. World
// units are tiles, the same measure the HUD reports for enemy distance.
export function ridePointer(sites = [], x, z, founded = -1) {
  if (!Number.isFinite(x) || !Number.isFinite(z)) return null;
  const indexed = sites.map((site, index) => ({ site, index }));
  const open = indexed.filter(({ index }) => index !== founded);
  let near = null;
  (open.length ? open : indexed).forEach((candidate) => {
    const dist = Math.hypot(x - candidate.site.x, z - candidate.site.z);
    if (!near || dist < near.dist) near = { index: candidate.index, site: candidate.site, dist };
  });
  if (!near) return null;
  const dist = Math.max(10, Math.round(near.dist / 10) * 10);
  const bearing = compassLabel(near.site.x - x, near.site.z - z);
  return {
    key: `${near.index}:${dist}:${bearing}`,
    text: `Nearest flag: ${near.site.name || `Site ${near.index + 1}`} — about ${dist} tiles ${bearing}.`,
  };
}

// Pause follows the bound action. The mode action (build / dodge) can resume
// a pause, and only after the declared action has been resolved. A live match
// leaves that action to the battle switch, so rebinding Pause onto its key
// still pauses.
export function pauseIntent({ paused = false, menuOpen = false, action = null } = {}) {
  if (action === 'pause') {
    if (menuOpen) return 'resume-menu';
    if (paused) return 'resume';
    return 'ignore';
  }
  if (action === 'dodge' && (menuOpen || paused)) return menuOpen ? 'resume-menu' : 'resume';
  if (action === 'menu' && menuOpen) return 'resume-menu';
  if (action === 'menu' && paused) return 'open-menu';
  return 'ignore';
}

// Canvas labels are center-drawn. A fixed 34px face clips "OLD CROSSROADS"
// down to something like "LD CROSSROAD". Shrink until the whole string fits.
export function fittedLabel(text, maxWidth = 496, start = 34, min = 13) {
  const label = String(text || '');
  let size = start;
  while (size > min && label.length * size * 0.62 > maxWidth - 24) size -= 1;
  return { text: label, size, width: maxWidth };
}

// Clicks from the title to a controllable hero.
export const TITLE_CLICKS = Object.freeze({
  before: [
    'Continue with Google',
    'Claim username',
    'Save chapter',
    'Found the chapter',
    'Assault the first city',
    'Start the battle',
    'Enter battlefield',
  ],
  afterNew: ['Play', 'Start'],
  afterReturning: ['Play'],
});
