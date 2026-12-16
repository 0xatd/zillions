// The single-player campaign has its own purse. Nothing here belongs to
// an account, a shared battle, or an equipment slot in another scenario.
export const ITEMS = [
  { key:'tonic', name:'Spring tonic', cost:24, detail:'Drink for 170 health and 60 mana.', active:true, consumable:true },
  { key:'ward', name:'Watch lantern', cost:30, detail:'Reveal hidden enemies within 15 tiles for 60s. Place at your feet.', active:true, consumable:true },
  { key:'thorn', name:'Thorn ring', cost:64, detail:'+12 attack damage.', damage:12 },
  { key:'brooch', name:'Hearth brooch', cost:64, detail:'+100 health and 2 health per second.', hp:100, regen:2 },
  { key:'boots', name:'River boots', cost:64, detail:'+12% speed and +12% attack speed.', speed:0.12, haste:0.12 },
  { key:'amber', name:'Wild amber', cost:64, detail:'+25% spell damage and 2 mana per second.', power:0.25, mana:2 },
  { key:'talon', name:'Falcon signet', cost:205, recipe:['thorn','boots'],
    detail:'+25 attack, +25% attack speed, +15% speed. Critical strike on every fourth attack.', damage:25, haste:0.25, speed:0.15 },
  { key:'oak', name:'Oakheart', cost:215, recipe:['brooch','amber'],
    detail:'+210 health, +4 health and +3 mana per second. Activate for a 220 shield for 7s.', hp:210, regen:4, mana:3, cooldown:24, active:true },
  { key:'blood', name:'Red briar', cost:225, recipe:['thorn','brooch'],
    detail:'+26 attack and +150 health. Heal for 20% of your basic attack damage.', damage:26, hp:150, drain:0.2 },
  { key:'comet', name:'Star of the Ford', cost:235, recipe:['amber','boots'],
    detail:'+60% spell damage, +18% speed, +4 mana per second. Activate to refresh Q, W and E.', power:0.6, mana:4, speed:0.18, cooldown:25, active:true },
  { key:'oath', name:'The Unbroken Oath', cost:540, recipe:['talon','oak'],
    detail:'+55 attack, +30% attack speed, +20% speed and +300 health. Keep critical strikes. Activate to heal your army nearby.', hp:300, damage:55, haste:0.3, speed:0.2, cooldown:28, active:true, mana:4, regen:6 },
];

export function savedItems(items) {
  const pack=[];
  if (Array.isArray(items)) for (const key of items) {
    const item=ITEMS.find(i=>i.key===key);
    if (item && (item.consumable || !pack.includes(key))) pack.push(key);
    if (pack.length===6) break;
  }
  return pack;
}

export const KEY_GIFTS = {
  chain:{name:'Briar Chain',slot:0,detail:'Arrows hitting slowed foes bounce to two more enemies.'},
  toll:{name:'Hollow Bell',slot:4,detail:'Dodge blasts nearby foes on landing and heals up to 80 health.'},
};

export const POWERS = [
  {key:'bloom',name:'Double Bloom',slot:0,detail:'Thorn Rain bursts a second time after 1s.'},
  {key:'frost',name:'Rime Vines',slot:0,detail:'Thorn Rain roots enemies for 2s on impact.'},
  {key:'gale',name:'Second Wind',slot:1,detail:'Windstep heals Fen for 90 and recharges 3s faster.'},
  {key:'haven',name:'Green Haven',slot:2,detail:'Briar Ward also restores 120 health to each ally it shields.'},
  {key:'pierce',name:'Skybreaker',slot:3,detail:'Hawkeye deals 70% more damage and fires through a wider line.'},
  {key:'echo',name:'Eagle Echo',slot:3,detail:'Hawkeye resets Thorn Rain and Windstep.'},
];

const TRAITS = {
  sniper:'Shots from cover slow enemies for 2s.',
  turtle:'Strikes cleave nearby foes and deal 40% more to buildings.',
  danny:'Basic hits on cursed foes restore 15 mana.',
};

const SPELLS = {
  sniper: [
    ['Thorn Rain','Rain arrows over a circle. Slow anyone caught inside.', 5, 4.2, 14, 24],
    ['Windstep','Dash through danger and leave slowing thorns behind.', 8, 3.6, 8, 20],
    ['Briar Ward','Shield yourself and nearby allies. Reveal enemies in the brush.', 12, 7, 0, 30],
    ['Hawkeye','Fire through an entire line. Double damage to slowed enemies.', 19, 2, 22, 48],
  ],
  turtle: [
    ['Bastion','Leap toward the target and stun enemies on landing.', 5, 4, 9, 20],
    ['Last Stand','Force nearby foes to attack you. Shield yourself for 5s.', 8, 7, 0, 22],
    ['Iron Circle','Heal and shield friends nearby.', 12, 8, 0, 32],
    ['Bellfall','Shatter the ground around you and stun the horde.', 19, 8, 0, 46],
  ],
  danny: [
    ['Nightthorn','Curse a circle. Your next basic hit on each foe deals extra damage.', 5, 4, 12, 22],
    ['The Weave','Slip past foes unseen for 5s. Ambush deals triple attack damage.', 8, 0, 0, 20],
    ['Briar Snare','Root enemies and sap their life.', 11, 5, 12, 26],
    ['Blackthorn','Strike a line and leap through it. Extra damage to cursed foes.', 18, 3, 12, 46],
  ],
};
for (const [key, rows] of Object.entries(SPELLS)) {
  SPELLS[key] = rows.map(([name,detail,cooldown,radius,range,mana], i) =>
    ({ name, detail, cooldown, radius, range, mana, aim:range ? 'point' : 'self', level:i+1 }));
}

export function skills(key) {
  return Object.hasOwn(SPELLS, key) ? SPELLS[key] : SPELLS.sniper;
}

export function getPrice(g,key) {
  const item = ITEMS.find(i => i.key === key), bag = g.hero.items, consumes = [];
  if (!item) return { price:0, consumes, reason:'Unknown item' };
  let price = item.cost;
  for (const part of item.recipe || []) {
    const index = bag.findIndex((entry,i) => entry === part && !consumes.includes(i));
    if (index < 0) continue;
    price -= ITEMS.find(i => i.key === part).cost;
    consumes.push(index);
  }
  let reason = '';
  if (bag.length - consumes.length >= 6) reason = 'Sell or use an item to free a slot.';
  else if (!item.consumable && bag.includes(key)) reason = 'Already equipped';
  else if (price > g.hero.gold) reason = 'Need ' + (price - g.hero.gold) + ' more gold';
  return { price, consumes, reason };
}

export function refreshStats(g) {
  const h = g.hero;
  const sum = stat => h.items.reduce((n,k) => n + (ITEMS.find(i => i.key === k)?.[stat] || 0), 0);
  h.passive = TRAITS[h.key];
  const tank = h.key === 'turtle', quick = h.key === 'danny', rank = h.level - 1;
  const baseHp = tank ? 640 : quick ? 395 : 390;
  const old = h.maxHp;
  h.maxHp = baseHp + 38 * rank + sum('hp') + (g.relics.includes('bell') ? 60 : 0);
  // Preserve missing health across changes. A sale can never kill the hero.
  if (h.hp > 0) h.hp = Math.max(1, Math.min(h.maxHp, h.hp + h.maxHp - old));
  h.maxMana = 160 + rank * 15;
  h.damage = (tank ? 46 : quick ? 34 : 40) + 5 * rank + 3 * g.force + sum('damage');
  h.interval = (tank ? .85 : quick ? .55 : .72) / (1 + sum('haste'));
  h.power = 1 + sum('power') + rank * .14 + (g.relics.includes('crown') ? .18 : 0);
  h.speed = (tank ? 6.6 : quick ? 8.4 : 7.3) * (1 + sum('speed') + (g.relics.includes('cloak') ? .08 : 0));
  h.range = tank ? 2.5 : quick ? 6.5 : 10;
  h.regen = (tank ? 6 : 3) + sum('regen');
  h.manaRegen = 5 + sum('mana');
  h.drain = sum('drain');
  h.nextXp = h.level < 8 ? 72 + 20 * rank : 0;
}

export function emit(g,type,source,detail = {}) {
  const event={ seq:++g.seq, type, x:source.x, z:source.z, side:source.side ?? 0, t:g.time, ...detail };
  if (source.side===1 && source.hidden) event.concealed=true;
  g.events.push(event);
  if (g.events.length > 120) g.events.shift();
}

export function reject(g,reason) {
  g.notice = reason;
  return false;
}

export function heal(unit,n) {
  if (unit.hp > 0) unit.hp = Math.min(unit.maxHp, unit.hp + n);
}

export function protect(g,unit,size,seconds) {
  unit.shield = Math.max(unit.shield || 0, size);
  unit.coverUntil = g.time + seconds;
}

export function trade(g,cmd) {
  const h = g.hero;
  if (cmd.type === 'buy') {
    const { price, consumes, reason } = getPrice(g,cmd.key);
    if (reason) return reject(g,reason);
    const item = ITEMS.find(i => i.key === cmd.key);
    h.items = h.items.filter((_,i) => !consumes.includes(i));
    h.items.push(item.key);
    h.gold -= price;
    refreshStats(g);
    emit(g,'buy',h,{ key:item.key, text:item.name + ' · −' + price });
    return true;
  }
  const index = cmd.slot;
  if (!Number.isInteger(index) || index < 0 || index >= h.items.length) return false;
  const item = ITEMS.find(i => i.key === h.items[index]);
  if (cmd.type === 'sell') {
    h.items.splice(index,1);
    const price = Math.floor(item.cost * .6);
    h.gold += price;
    refreshStats(g);
    emit(g,'sell',h,{ key:item.key, text:item.name + ' · +' + price });
    return true;
  }
  if (h.respawn > 0 || !item.active) return false;
  if (h.itemCd[item.key] > 0) return reject(g,'Item is recharging.');
  switch (item.key) {
    case 'tonic':
      if (h.hp >= h.maxHp && h.mana >= h.maxMana) return reject(g,'Health and mana are full.');
      heal(h,170);
      h.mana = Math.min(h.maxMana,h.mana + 60);
      break;
    case 'ward':
      g.wards.push({ x:h.x, z:h.z, until:g.time + 60, r:15 });
      break;
    case 'oak': protect(g,h,220,7); break;
    case 'comet': h.cd.fill(0,0,3); break;
    case 'oath':
      for (const friend of g.units) if (!friend.side && Math.hypot(h.x-friend.x,h.z-friend.z) <= 11) heal(friend,225);
      break;
  }
  if (item.consumable) h.items.splice(index,1);
  if (item.cooldown) h.itemCd[item.key] = item.cooldown;
  emit(g,'use',h,{ key:item.key, text:item.name });
  return true;
}
