import { DIFFICULTY, HEROES, SIM_DT } from './config.js';
import { completeHistory } from './post-history.js';
import { castleSideResult } from './castle-relations.js';

// These numbers stay on this browser. No profile, room ID, rewards or raw
// commands. Keep aggregates per hero and only the most recent five results.
const key = 'zillions:conquest:career:1';
const stats = ['games', 'wins', 'draws', 'kills', 'deaths', 'assists', 'captures', 'troops'];
const count = n => Number.isSafeInteger(n) && n >= 0 ? n : 0;
const totals = data => Object.fromEntries(stats.map(k => [k, count(data?.[k])]));
function add(a, b) {
  for (const k of stats) a[k] += b[k];
  return a;
}

export function conquestCareer() {
  const heroes = {};
  let recent = [];
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    for (const hero of Object.keys(HEROES)) {
      const row = totals(saved?.heroes?.[hero]);
      if (row.games && row.wins + row.draws <= row.games) heroes[hero] = row;
    }
    if (Array.isArray(saved?.recent)) recent = saved.recent.slice(0,5)
      .filter(row => typeof row?.hero === 'string' && typeof row.diff === 'string'
        && Object.hasOwn(heroes, row.hero) && Object.hasOwn(DIFFICULTY, row.diff))
      .map(row => ({ hero: row.hero, diff: row.diff, seconds: count(row.seconds), network: !!row.network,
        won: !!row.won, draw: !!row.draw, captures: count(row.captures), troops: count(row.troops),
        kills: count(row.kills), deaths: count(row.deaths), assists: count(row.assists) }));
  } catch { /* Missing or blocked storage must never hold up the game. */ }
  return { heroes, recent };
}

export function clearConquestCareer() {
  try { localStorage.removeItem(key); return true; }
  catch { return false; }
}

export function conquestMilestones(heroes) {
  const total = Object.values(heroes).reduce(add, totals());
  const badges = [
    ['First victory', total.wins >= 1],
    ['10 takedowns', total.kills + total.assists >= 10],
    ['25 team captures', total.captures >= 25],
    ['100 troops from posts', total.troops >= 100],
    ['Wins with 3 heroes', Object.values(heroes).filter(h => h.wins > 0).length >= 3],
  ].filter(([,earned]) => earned).map(([name]) => name);
  return { total, badges };
}

// Observe presentation events before the catch-up filter. Keeping timestamps
// outside the simulation leaves snapshots, lockstep checks and replays alone.
const observed = new WeakMap();
// The post history lives only until this match is released. No raw events
// are written to the player's record or uploaded.
const holds = new WeakMap();
function noteWave(game, event) {
  const site = game.conquest.sites?.[event.site];
  if (!site || !(event.count > 0)) return;
  if (!holds.has(game)) holds.set(game,{ active:[], best:[], waves:[] });
  const { active, best, waves } = holds.get(game);
  const time = event.time ?? game.time;
  waves.push({ time, site:event.site, side:event.side, count:event.count,
    capture:event.type==='conquestCapture' });
  if (event.type === 'conquestCapture') {
    active[event.site] = { side:event.side, name:site.name, time:Math.floor(time), troops:0 };
  }
  const run = active[event.site];
  if (!run || run.side !== event.side) return;
  run.troops += event.count;
  if (run.troops > (best[run.side]?.troops || 0)) best[run.side] = run;
}
export function noteConquestMoments(game, seat) {
  if (!Array.isArray(game.inputLog)) return; // Mid-match rejoins lack the opening.
  let moments = observed.get(game);
  if (!moments) observed.set(game, moments = {});
  for (const event of game.events) {
    if (event.type === 'conquestCapture' || event.type === 'conquestWave') noteWave(game,event);
    if ((event.type === 'heroimpact' || event.type === 'spellhit') && event.damage > 0
        && event.fromId === game.heroes[seat]?.id) moments.hit ??= game.time;
    if (event.type === 'conquestCapture' && event.side === game.castleRelations.sides[seat]) moments.post ??= game.time;
    if (event.type === 'heroElimination' && (event.player === seat || event.assists?.includes(seat))) moments.takedown ??= game.time;
  }
}

const recorded = new WeakMap();
export function finishConquest(game, seat, network) {
  if (recorded.has(game)) return recorded.get(game);
  const result = castleSideResult(game.castleRelations);
  const hero = game.heroes[seat];
  if (!game.over || !result || !hero || game.computerSeats[seat]) return null;
  // Refreshing an invite can restore the same final frame into a new Game.
  // Remember only the last guest result for this tab, without the invite.
  const receipt = network && seat > 0 && Number.isInteger(game.rngSeed)
    ? [game.rngSeed, game.steps, seat].join('/') : null;
  try {
    if (receipt && sessionStorage.getItem(key) === receipt) return null;
  } catch { /* A blocked session store must not prevent the report. */ }
  const side = game.castleRelations.sides[seat];
  const row = {
    hero: hero.key, diff: game.diffKey, seconds: Math.ceil(game.time), network,
    won: result.winners.includes(seat), draw: result.draw,
    captures: game.conquest.captures[side], troops: game.conquest.reinforcements[side],
    kills: hero.heroKills, deaths: hero.heroDeaths, assists: hero.heroAssists,
  };
  const first = game.inputLog?.find(([,c]) => (c.p ?? 0) === seat && (c.t !== 'hdir' || c.x || c.z));
  const moments = { ...observed.get(game), order: first && first[0] * SIM_DT };
  const { heroes, recent } = conquestCareer();
  const prior = conquestMilestones(heroes).badges;
  heroes[row.hero] = add(totals(heroes[row.hero]), { ...row, games: 1, wins: +row.won, draws: +row.draw });
  const updated = { heroes, recent: [row, ...recent.slice(0,4)] };
  let display;
  try {
    localStorage.setItem(key, JSON.stringify(updated));
    try { if (receipt) sessionStorage.setItem(key, receipt); } catch { /* optional */ }
    const { total, badges } = conquestMilestones(heroes);
    display = { ...updated, total, badges, earned: badges.filter(name => !prior.includes(name)), moments };
  } catch { display = { unavailable: true, moments }; }
  const run = holds.get(game)?.best[game.castleRelations.sides[result.winners[0]]];
  if (run && run.troops > 3) display.highlight = { ...run };
  const history = completeHistory(game,holds.get(game)?.waves,side);
  if (history) display.history = history;
  recorded.set(game, display);
  return display;
}
