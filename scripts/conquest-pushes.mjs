// Scripted 2v2 comparisons. No stat overrides or direct damage. The same
// starting lineup runs four times. Compare only after an identical opening.
//   node scripts/conquest-pushes.mjs sniper normal 123456 [--verify] [--rivals]
// --rivals runs the adaptive policy against each distinct opponent lineup.
// --verify independently replays the input log and resumes a 90s JSON save.
import assert from 'node:assert/strict';
import { CONQUEST_ID, DIFFICULTY, HEROES, SIM_DT, levelById } from '../src/config.js';
import { Game } from '../src/game.js';
import { TerrainField } from '../src/terrain.js';
import { stateHash } from '../src/lockstep-hash.js';
import { castleSideResult } from '../src/castle-relations.js';
import { fieldTeam } from '../src/briarford.js';
import { nextRivals } from '../src/conquest-rivals.js';
import { buildShareReplay, replayShare } from '../src/share-replay.js';
import { FIELD_COST } from '../src/field-orders.js';

const args = process.argv.slice(2);
const [hero = 'sniper', difficulty = 'normal', value = '123456'] = args.filter(a=>!a.startsWith('--'));
const verify = args.includes('--verify'), rivals = args.includes('--rivals');
const seed = Number(value);
assert.ok(Object.hasOwn(HEROES,hero) && Object.hasOwn(DIFFICULTY,difficulty) && (seed>>>0) === seed);
const level = levelById(CONQUEST_ID);
const distance = (a,b) => Math.hypot(a.x-b.x,a.z-b.z);
const second = Math.round(1/SIM_DT);
const decision = 120 * second;
const limit = (rivals ? 1000 : 720) * second;

function play(g, policy, held) {
  const h = g.hero;
  const issue = command => g.exec({p:0,...command});
  const enemy = u => !u.dead && !g.alliedUnits(u,h);
  const nearest = (a,b) => distance(h,a)-distance(h,b);
  if (g.steps >= decision && policy !== 'save' && g.goldFor(0) >= FIELD_COST
      && g.time >= g.conquest.orders.ready[0]) {
    const ready = held.filter(p=>!p.contested && p.claimant == null && !g.conquest.orders.pending[p.id]);
    const post = ready.sort(nearest)[0];
    const keep = g.hqFor(0);
    const danger = g.units.some(u=>enemy(u) && Math.hypot(u.x-keep.cx,u.z-keep.cz) < 14);
    if (policy !== 'banner' && danger) issue({t:'fieldOrder',site:-1});
    else if (post && (policy === 'banner' || (policy === 'smart' && distance(h,post)<11))) {
      issue({t:'fieldOrder',site:post.id});
    }
  }
  const target = g.units.find(u=>enemy(u) && distance(h,u)<12);
  if (target && h.abilCd<=0) issue({t:'cast',slot:0,x:target.x,z:target.z,id:target.id});
  if (h.skillPoints) {
    const next = g.heroUpgradeChoices(h).find(i=>i.rank<i.max && h.level>=(i.requiredLevel||1));
    if (next) issue({t:'heroUpgrade',key:next.key});
  }
  const camp = g.plots.find(p=>p.kind==='camp_militia' && p.ownerSeat===0);
  if (g.plotOffers(camp).some(v=>g.goldFor(0)>=v.cost)) issue({t:'raise',id:camp.id});
  let aim;
  if (held.length >= 2) {
    if (h.raidSeat!==2) issue({t:'horder',k:'attack',rival:2});
    if (h.raidSeat!==2) aim = {x:60.5,z:40.5};
  } else aim = g.conquest.sites.filter(post=>post.owner!==0).sort(nearest)[0];
  if (aim && (h.orderX!==aim.x || h.orderZ!==aim.z) && distance(h,aim)>1)
    issue({t:'horder',k:'attack',x:aim.x,z:aim.z});
}

function match(roster, policy) {
  const start = (save=null) => new Game(new TerrainField(level.seed,level.theme,level),
    difficulty,roster,save,level.id,'campaign',{rngSeed:seed});
  const g = start();
  g.inputLog = [];
  let saved, hash, opening, lead, zero=false, banner=0, reserve=0;
  while (g.steps < limit && !g.over) {
    if (verify && g.steps === 90*second+1) {
      saved = JSON.parse(JSON.stringify(g.snapshot()));
      hash = stateHash(g);
    }
    if (g.steps%second === 0) {
      const held = g.conquest.sites.filter(post=>post.owner===0);
      const other = g.conquest.sites.filter(post=>post.owner===1);
      if (g.steps===decision) {
        opening = stateHash(g);
        lead = Math.sign(held.length-other.length);
      }
      if (g.steps>=decision && !held.length && other.length) zero=true;
      if (!g.hero.dead) play(g,policy,held);
    }
    g.update(SIM_DT);
    for (const e of g.events) if (e.type==='fieldOrder' && e.seat===0) {
      if (e.site < 0) reserve++;
      else banner++;
    }
    g.events.length=0;
  }
  if (verify) {
    assert.equal(replayShare(buildShareReplay(g)).status,'verified','Recorded inputs must reproduce the game');
    assert.ok(saved,'Match ended before the checkpoint');
    const restored = start(saved);
    assert.equal(stateHash(restored),hash);
    let i = g.inputLog.findIndex(([step])=>step>=restored.steps);
    while (restored.steps<g.steps && !restored.over) {
      while (i>=0 && g.inputLog[i]?.[0]===restored.steps) restored.exec(g.inputLog[i++][1],{record:false});
      restored.update(SIM_DT);
      restored.events.length=0;
    }
    assert.equal(restored.steps,g.steps);
    assert.equal(stateHash(restored),stateHash(g),'The saved match must resume through the same result');
  }
  const outcome = castleSideResult(g.castleRelations);
  const result = !g.over ? 'cutoff' : outcome.draw ? 'draw' : outcome.winners.includes(0) ? 'win' : 'loss';
  const pair = g.heroKeys.slice(2).join('-');
  console.log(JSON.stringify({hero,difficulty,seed,pair,policy,result,seconds:Math.round(g.time),
    opening,postLead:lead,zero,banner,reserve,damage:g.conquest.orders.damage[0],verify}));
  return { opening, next:nextRivals(g) };
}

let roster = fieldTeam([{k:hero}],difficulty);
if (rivals) {
  const seen = new Set();
  while (roster) {
    const duo = roster.slice(2).map(h=>h.k).join('-');
    if (seen.has(duo)) break;
    seen.add(duo);
    roster = match(roster,'smart').next;
  }
} else {
  const starts = ['save','banner','reserve','smart'].map(p=>match(roster,p).opening);
  assert.equal(new Set(starts).size,1,'Policies diverged before minute two');
}
