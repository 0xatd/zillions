import { breached } from './command-banner.js';

// Brief, optional prompts for Fen's first two battles. Observe successful
// orders and the mission clock only. Nothing here belongs to the simulation.
export function lessons(g, spell, starter, seen = new Set()) {
  const gate = g.mission.room === 'gate';
  if ((!gate && g.mission.room !== 'cells') || g.hero.key !== 'sniper') return null;
  const h = g.hero;
  let current = '', until = 0, next = .45, cursor = 0;

  function used(id) {
    seen.add(id);
    if (id === current) clear();
  }
  function clear() {
    if (current) next = g.time + 1.6;
    current = '';
    return '';
  }
  function observe() {
    while (cursor < g.log.length) {
      const [, cmd] = g.log[cursor++];
      if (cmd.type === 'move' || cmd.type === 'attack') {
        used('move');
        if (current === 'lane') clear();
      }
      if (cmd.type === 'cast' && cmd.slot === 0) used('rain');
      if (cmd.type === 'buy') used('shop');
    }
    if (!gate && g.count) used('key');
  }

  function applicable(id) {
    switch (id) {
      case 'rain':
        return !h.cd[0] && h.mana >= spell.mana && g.time < 20 &&
          g.units.some(u => u.side === 1 && u.hp > 0 && !u.hidden &&
            Math.hypot(h.x - u.x, h.z - u.z) <= spell.range + spell.radius / 2);
      case 'move':
        return g.time >= 2 && g.time < 35 && !h.moving;
      case 'lane':
        return g.wave > 1 && !h.moving && Math.abs(h.x - g.focus.x) > 10;
      case 'shop':
        return g.time > 3 && !h.items.length && h.gold >= starter.cost && !h.moving;
      case 'locate':
        return g.time >= 6 && !g.count && !h.moving && !h.target &&
          g.units.some(u => u.keyBearer && !u.hidden && u.x === g.focus.x && u.z === g.focus.z);
      case 'key':
        return g.pickups.some(p => p.kind === 'key') && !h.moving;
    }
  }

  const order = gate ? ['rain','move','lane','shop'] : ['key','locate','rain','shop'];
  function step(busy) {
    observe();
    const danger = (!gate && g.units.some(u => u.strike || u.openUntil > g.time)) ||
      h.hp < h.maxHp * .4 || h.hitAt + 1.5 > g.time ||
      g.zones.some(z => z.side === 1 && Math.hypot(h.x-z.x,h.z-z.z) <= z.r + 1) ||
      (gate && (g.keep.hp < g.keep.maxHp * .35 || breached(g)));
    if (busy || danger || g.outcome) return clear();
    if (current) return g.time < until && applicable(current) ? current : clear();
    if (g.time < next) return '';
    current = order.find(id => !seen.has(id) && applicable(id)) || '';
    if (current) {
      seen.add(current);
      until = g.time + 5;
    }
    return current;
  }
  return {step,used};
}
