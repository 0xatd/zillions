// Cooldowns are seconds, ranges are in floor tiles. The HUD and bots read the
// same data that gates casts. Players get the next skill on levels two to four.
function skills(...rows) {
  return rows.map(([name,detail,mana,cooldown,range,radius,line],i) => ({
    name,detail,mana,cooldown,range,radius,level:i+1,aim:range?'point':'self',
    ...(line ? { line:true } : {}),
  }));
}

export const HEROES = {
  sniper:{
    name:'Fen', role:'Ranger', hp:510, mana:175, damage:31, range:10, speed:5.6, interval:.84,
    passive:'Shooting from cover slows your target for 2s.',
    skills:skills(
      ['Thorn Rain','Rain thorns over a circle for 78 damage and a 3s slow.',24,5,13,4],
      ['Windstep','Dash away. Leave a slowing field behind for 4s.',20,9,7,3.8],
      ['Briar Ward','Shield nearby allies for 130 and reveal hidden enemies for 5s.',32,13,0,8],
      ['Hawkeye','Pierce a line for 165 damage. Double damage against slowed foes.',52,25,21,1.7,true],
    ),
  },
  turtle:{
    name:'Pell', role:'Sentinel', hp:725, mana:155, damage:40, range:2.5, speed:5, interval:.94,
    passive:'Each strike cleaves other enemies within 3 tiles for half damage.',
    skills:skills(
      ['Bastion','Leap for 82 damage on landing. Stun foes for 1s.',21,6,8,3.6],
      ['Last Stand','Taunt nearby foes for 2s. Shield yourself for 180 for 5s.',24,12,0,6],
      ['Iron Circle','Heal nearby allies for 85 and shield them for 85 for 5s.',30,14,0,7],
      ['Bellfall','Shatter the floor for 175 damage and stun foes for 2s.',46,25,0,6],
    ),
  },
  danny:{
    name:'Nix', role:'Assassin', hp:490, mana:180, damage:24, range:6.5, speed:6.1, interval:.61,
    passive:'Striking a cursed foe restores 8 mana and deals 19 extra damage.',
    skills:skills(
      ['Nightthorn','Deal 75 damage and curse foes in a circle for 5s.',23,5,11,3.6],
      ['The Weave','Vanish for 4s. Strike to ambush for triple damage.',22,12,0,0],
      ['Briar Snare','Root foes for 1.6s. Drain 55 health from each. Heal up to 165 total.',29,10,10,4],
      ['Blackthorn','Dash through foes for 155 damage. Cursed foes take 280.',48,22,11,2.1,true],
    ),
  },
  vesper:{
    name:'Vesper', role:'Moth weaver', hp:520, mana:210, damage:26, range:8, speed:5.5, interval:.8,
    passive:'Every third strike heals your most wounded nearby ally for 48, including you.',
    skills:skills(
      ['Silver Thread','Send a thread through both teams. Heal for 70 or deal 78 damage.',24,5,14,1.8,true],
      ['Wingbeat','Free nearby allies from roots and slows and give them 3s of haste.',24,10,0,7],
      ['Moon Silk','Shield allies for 145 for 5s and slow foes for 3s.',29,11,11,4.5],
      ['Sanctuary','Weave a haven for 6s. Allies inside heal for 60 each second.',55,29,10,5],
    ),
  },
  lina:{
    name:'Mira', role:'Pyromancer', hp:505, mana:220, damage:25, range:8.5, speed:5.4, interval:.85,
    passive:'Spells against burning enemies deal 35% more damage.',
    skills:skills(
      ['Flamewake','Scorch a line for 115 damage and ignite enemies for 4s.',26,5,14,1.9,true],
      ['Cinder Garden','Burn the ground for 5s. Ignite foes and deal 38 damage each second.',36,10,12,4.5],
      ['Emberstep','Dash to safety. Deal 65 damage at your landing and slow foes for 2s.',24,9,7,3.5],
      ['Falling Sun','Call a meteor down after 1s for 300 damage and a 1s stun.',60,27,14,4.6],
    ),
  },
  axe:{
    name:'Brann', role:'Berserker', hp:675, mana:145, damage:41, range:2.6, speed:5.3, interval:.86,
    passive:'Below half health, basic strikes restore 40% of the damage dealt.',
    skills:skills(
      ['Whirlwind','Sweep nearby foes for 92 damage. Gain 25 health per foe, up to 100.',20,5,0,4.6],
      ['War Cry','Break roots and slows. Gain haste and a 125 shield for 4s.',22,11,0,0],
      ['Undertow','Pull the first enemy in a line toward you for 60 damage and a 2s slow.',26,9,10,1.5,true],
      ['Last Ember','Leap for 150 damage. Double against foes below 40% health.',45,21,8,3.5],
    ),
  },
};

export const ITEMS = [
  { key:'tonic', name:'Spring tonic', cost:30, detail:'Drink for 180 health and 70 mana.', active:true, consumable:true, cooldown:20 },
  { key:'ward', name:'Watch lantern', cost:35, detail:'Place at your feet. Reveal hidden foes within 13 tiles for 60s.', active:true, consumable:true, cooldown:10 },
  { key:'thorn', name:'Thorn ring', cost:125, detail:'+11 attack damage.', damage:11 },
  { key:'brooch', name:'Hearth brooch', cost:125, detail:'+120 health and +2 health per second.', hp:120, regen:2 },
  { key:'boots', name:'River boots', cost:125, detail:'+10% movement and attack speed.', speed:.1, haste:.1 },
  { key:'amber', name:'Wild amber', cost:125, detail:'+20% spell power and +2 mana per second.', power:.2, mana:2 },
  { key:'talon', name:'Falcon signet', cost:395, recipe:['thorn','boots'],
    detail:'+20 attack, +20% attack speed and +12% movement. Every fourth attack deals double damage.', damage:20, haste:.2, speed:.12 },
  { key:'oak', name:'Oakheart', cost:405, recipe:['brooch','amber'],
    detail:'+230 health, +4 health and +3 mana per second. Activate for a 230 shield for 6s.', hp:230, regen:4, mana:3, active:true, cooldown:25 },
  { key:'blood', name:'Red briar', cost:425, recipe:['thorn','brooch'],
    detail:'+23 attack and +160 health. Heal for 20% of basic strike damage.', damage:23, hp:160, drain:.2 },
  { key:'comet', name:'Star of the Ford', cost:435, recipe:['amber','boots'],
    detail:'+50% spell power, +15% movement and +3 mana per second. Activate to refresh your first three spells.', power:.5, mana:3, speed:.15, active:true, cooldown:28 },
  { key:'oath', name:'The Unbroken Oath', cost:1025, recipe:['talon','oak'],
    detail:'+36 attack, +25% attack speed, +16% speed, +330 HP. Regen 5 HP and 4 mana/s. Every fourth hit deals double. Use to heal nearby allies for 300.', hp:330, damage:36, haste:.25, speed:.16, active:true, cooldown:36, mana:4, regen:5 },
];

export const item = key => ITEMS.find(entry => entry.key === key);

// Buying an upgrade credits its owned components even when the intermediate
// item is missing. One component may only be credited once.
export function quote(h,key) {
  const entry = item(key);
  const consumes = [];
  if (!entry) return { price:0, consumes, reason:'Unknown item' };
  let price = entry.cost;
  function apply(part) {
    const index = h.items.findIndex((k,i) => k === part && !consumes.includes(i));
    if (index < 0) {
      item(part).recipe?.forEach(apply);
      return;
    }
    price -= item(part).cost;
    consumes.push(index);
  }
  entry.recipe?.forEach(apply);
  let reason = '';
  if (!entry.consumable && h.items.includes(key)) reason = 'Already equipped';
  else if (h.items.length - consumes.length >= 6) reason = 'Use or sell an item to free a slot';
  else if (price > h.gold) reason = 'Need ' + (price-h.gold) + ' more gold';
  return { price, consumes, reason };
}

export const price = (h,key) => quote(h,key).price;
export const sellPrice = key => Math.floor((item(key)?.cost || 0)/2);
export const canBuy = (h,key) => !quote(h,key).reason;
