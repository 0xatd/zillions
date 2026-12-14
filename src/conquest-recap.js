import { SIM_DT } from './config.js';

// A local damage history for the death recap. Never store unit IDs,
// locations, orders, or a source name that could reveal a hidden rival.
// No simulation code reads these rows. A restored hero starts fresh.
const life = new WeakMap();
const duration = Math.round(8 / SIM_DT);

function category(source) {
  if (source?.hero) return 'Heroes';
  if (source?.kind === 'tower' || source?.kind === 'hq') return 'Defenses';
  if (source?.type) return 'Guards';
  if (source?.key) return 'Troops';
  return 'Other';
}

export function noteFieldHit(hero, source, damage, step) {
  const hp = Math.min(hero.hp,damage);
  if (!(hp > 0)) return;
  let history = life.get(hero);
  if (!history || history.finished) {
    history = { hits:[], finished:false };
    life.set(hero,history);
  }
  const hits = history.hits;
  while (hits.length && hits[0].step <= step-duration) hits.shift();
  const kind = category(source);
  const last = hits.at(-1);
  if (last && last.step === step && last.kind === kind) last.amount += hp;
  else hits.push({ step, kind, amount:hp });
  if (hero.hp <= damage) history.finished = true;
}

export function fieldRecap(hero) {
  const history = life.get(hero);
  if (!hero.dead || !history?.finished) return null;
  if (history.result) return history.result;
  const totals = new Map();
  for (const {kind,amount} of history.hits) totals.set(kind,(totals.get(kind)||0)+amount);
  const rows = Array.from(totals,([kind,amount])=>({kind,amount})).sort((a,b)=>b.amount-a.amount);
  history.result = { rows, total:rows.reduce((sum,row)=>sum+row.amount,0) };
  return history.result;
}
