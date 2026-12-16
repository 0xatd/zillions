import { freeKeys } from './sim-objectives.js';
import { HEROES, canBuy, item } from './heroes.js';
import { actor, clear, closest, direction, dist, visible } from './sim-field.js';

// The bot chooses normal player orders. It gets no bonus resources, map
// shortcuts or information about an unseen hero's position or intentions.
const builds={
  sniper:['talon','blood','oak','oath','comet'],
  turtle:['blood','oak','talon','oath','comet'],
  danny:['talon','comet','blood','oak','oath'],
  vesper:['comet','oak','blood','talon','oath'],
  lina:['comet','blood','oak','talon','oath'],
  axe:['blood','talon','oak','oath','comet'],
};

function shop(h,submit) {
  const want=builds[h.key].find(k=>!h.items.includes(k) &&
    !((k==='talon' || k==='oak') && h.items.includes('oath')));
  if (!want) return;
  const part=item(want).recipe.find(k=>!h.items.includes(k));
  const key=canBuy(h,want) ? want : part;
  if (key && canBuy(h,key)) submit({type:'buy',key});
}

function activate(h,ally,submit) {
  const life=h.hp/h.maxHp;
  const aid=ally.hp>0 && dist(h,ally)<9 && ally.hp/ally.maxHp<.6;
  const key=h.items.find(k=>!h.itemCd[k] && (
    (k==='oak' && life<.65) || (k==='oath' && (life<.68 || aid)) ||
    (k==='comet' && h.cd[0]>2 && (h.cd[1]>3 || h.cd[2]>3) && h.mana>55)
  ));
  if (key) submit({type:'use',slot:h.items.indexOf(key)});
}

function spell(g,h,ally,enemy,plan,submit,relaxed) {
  if (g.time<h.nextSpell) return;
  const cast=(slot,p=h)=>{
    const s=HEROES[h.key].skills[slot];
    if (h.cd[slot] || h.level<s.level || h.mana<s.mana || (s.range && dist(h,p)>s.range+.1)) return false;
    if (!submit({type:'cast',slot,x:p.x,z:p.z})) return false;
    h.nextSpell=g.time+(relaxed ? 2 : 1.2);
    return true;
  };
  const near=ally.hp && dist(h,ally)<7;
  const wounded=near && ally.hp/ally.maxHp<h.hp/h.maxHp ? ally : h;
  const hurt=wounded.hp<wounded.maxHp*.7;
  const running=plan.rush || plan.retreat;
  if (h.key==='turtle' && hurt && cast(2)) return;
  if (h.key==='vesper') {
    if (hurt && enemy && cast(3,wounded)) return;
    if ((running || h.slow || h.root || (near && ally.slow)) && cast(1)) return;
    if (hurt && enemy && cast(2,wounded)) return;
    if (!enemy && wounded===ally && hurt) cast(0,ally);
  }
  if (h.key==='axe' && (running || h.slow || h.root) && cast(1)) return;
  if (running && enemy) {
    if (h.key==='danny' && !h.treasure && cast(1)) return;
    if (h.key==='sniper' && (cast(2) || cast(1,direction(h,plan.to,7)))) return;
    if (h.key==='lina' && cast(2,direction(h,plan.to,7))) return;
    if (h.key==='turtle' && cast(0,direction(h,plan.to,8))) return;
  }
  if (!enemy || h.vanish) return;
  const v=enemy, d=dist(h,v), heavy=v.kind==='hero' || v.kind==='boss' || v.kind==='brute';
  switch (h.key) {
    case 'sniper':
      if (v.slow && heavy && cast(3,v)) return;
      if (cast(0,v)) return;
      if (d<6 || hurt) cast(2);
      break;
    case 'turtle':
      if (d<6 && heavy && !v.stun && cast(3)) return;
      if (!v.stun && cast(0,v)) return;
      if (d<6 && (hurt || v.kind==='hero')) cast(1);
      break;
    case 'danny':
      if (!v.curse && cast(0,v)) return;
      if (v.curse && heavy && !running && cast(3,v)) return;
      if (cast(2,v)) return;
      if (d<=h.range && !h.treasure) cast(1);
      break;
    case 'vesper':
      if (cast(0,v)) return;
      if (d<5) cast(2,v);
      break;
    case 'lina':
      if (!v.burn && cast(1,v)) return;
      if (heavy && v.burn && cast(3,v)) return;
      if (cast(0,v)) return;
      if (!running && d<3) cast(2,v);
      break;
    case 'axe':
      if (running) break;
      if (heavy && v.hp<v.maxHp*.4 && cast(3,v)) return;
      if (d<4.6 && cast(0)) return;
      if (d>h.range && v.kind!=='boss' && cast(2,v)) return;
      if (d<=5 && hurt) cast(1);
      break;
  }
}

function danger(g,h,submit) {
  const danger=g.zones.find(p=>p.kind==='danger' && p.side!==h.side && dist(p,h)<p.r+.6);
  if (!danger || danger.start+.35>g.time || (danger.id+h.seat+g.seed)%4===0) return false;
  const vx=h.x-danger.x, vz=h.z-danger.z;
  const home=g.bases[h.side], sign=h.side ? 1 : -1;
  // If two meteors overlap, don't flee one circle straight into the other.
  const exits=[[vx,vz],[sign,0],[0,1],[0,-1],[-sign,0],[sign,1],[sign,-1],[-sign,1],[-sign,-1]];
  let best=null, score=Infinity;
  for (const [x,z] of exits) {
    if (!x && !z) continue;
    const p=direction(h,{x:h.x+x,z:h.z+z},5,true);
    if (!clear(g,h,p)) continue;
    const risk=g.zones.filter(z=>z.side!==h.side && z.kind==='danger' && dist(z,p)<=z.r).length;
    const cost=risk*10-dist(p,danger)+.1*dist(p,home);
    if (score>cost) { score=cost; best=p; }
  }
  if (!best) return false;
  const type=!h.dodgeCd && danger.end-g.time<.8 ? 'dodge' : 'move';
  return submit({type,...best});
}

function route(g,h,ally,foes) {
  const home=g.bases[h.side];
  const carrier=actor(g,g.vault.carrier);
  const treasure=g.drops.find(d=>d.kind==='treasure');
  const ping=g.pings[h.side];
  const aid=ping && ping.seat===ally.seat && g.time-ping.time<11;
  if (h.treasure || (h.keys && !g.vault.defeated)) return {to:home,rush:true};
  if (carrier) return {to:carrier,escort:carrier.side===h.side};
  if (treasure) return {to:treasure,rush:true};
  if (ally.keys && !freeKeys(g,h) && !g.vault.open) return {to:ally,escort:true};
  const key=freeKeys(g,h)>0 && closest(g.drops,h,d=>d.kind==='key');
  if (key && dist(h,key)<6) return {to:key,rush:true};
  if (h.hp<h.maxHp*.34) h.retreat=true;
  if (h.hp>=h.maxHp*.9) h.retreat=false;
  if (h.retreat) return {to:home,retreat:true};
  if (aid) return {to:ping};
  if (g.vault.open) return {to:g.vault};
  if (key) return {to:key,rush:true};
  const thief=foes.find(v=>v.keys && dist(h,v)<20);
  if (thief) return {to:thief};
  // Peel for a threatened partner. Stay near a human teammate on the move
  // so they can choose a route without having to ping every turn.
  const underFire=ally.hitAt>g.time-3 && dist(h,ally)<18;
  const leading=!g.bots[ally.seat] && dist(home,ally)>6 &&
    (ally.moving || ally.attack>g.time-3 || g.shrines.some(s=>s.side!==h.side && dist(ally,s)<s.r));
  if (ally.hp && (underFire || leading || (ally.keys && dist(h,ally)<10))) return {to:ally,escort:true};
  const camp=closest(g.camps,h,c=>c.kind==='key' && c.alive);
  if (camp) return {to:camp};
  const preparing=closest(g.camps,h,c=>c.kind==='key' && c.respawn<10);
  if (preparing) return {to:preparing};
  // During the gap between keys, send one hero to claim a shrine while
  // the other earns gold, then meet up to pressure the opposite shrine.
  const shrine=closest(g.shrines,h,s=>s.side!==h.side || s.progress>0);
  const gold=closest(g.camps,h,c=>c.kind==='gold' && c.alive);
  const scout=(h.seat%2)===((g.seed>>1)&1);
  if (shrine && (!gold || scout || dist(h,shrine)<8 || dist(h,gold)>26)) return {to:shrine};
  if (gold) return {to:gold};
  if (shrine) return {to:shrine};
  return {to:closest(g.camps,h,c=>c.kind==='key' && dist(c,home)<30)};
}

function threat(g,h,plan,foes,relaxed) {
  const rivalHome=g.bases[1-h.side];
  const possible=v=>dist(v,rivalHome)>8.8 || v.treasure;
  const carrier=foes.find(v=>v.treasure);
  if (carrier) return carrier;
  if (relaxed) {
    const nearby=closest(g.units,h,u=>u.hp && u.side===2 && u.camp===plan.to.id,9);
    if (nearby) return nearby;
  }
  const thief=foes.find(v=>v.keys && possible(v) && dist(h,v)<(relaxed ? 8 : 16));
  if (thief) return thief;
  const foe=closest(foes,h,possible,relaxed ? Math.max(5,h.range) : Math.max(9,h.range+1));
  if (foe) return foe;
  const bodyguard=closest(g.units,h,u=>u.side===1-h.side && !u.hidden && u.hp,6);
  if (bodyguard) return bodyguard;
  const support=plan.escort && closest(g.units,h,u=>u.hp && u.side===2 && dist(u,plan.to)<10,12);
  if (support) return support;
  const camp=closest(g.units,h,u=>u.hp && u.camp===plan.to.id,14);
  if (camp) return camp;
  if (plan.to===g.vault) return closest(g.units,h,u=>u.warden && u.hp) || g.units.find(u=>u.kind==='boss');
  return closest(g.units,h,u=>u.hp && u.side===2 && u.target===h.id,7);
}

export function botTick(g,h,order) {
  const relaxed=g.practiceSeat>=0 && g.heroes[g.practiceSeat].side!==h.side;
  if (!h.hp || h.stun || h.taunt || (g.steps+h.seat*3+g.seed)%(relaxed?16:10)!==0) return;
  const submit=cmd=>order(g,h.seat,cmd);
  const ally=g.heroes[h.seat^1];
  const foes=g.heroes.filter(v=>v.side!==h.side && v.hp && visible(g,h.seat,v));
  shop(h,submit);
  if (!relaxed || h.hp<h.maxHp*.5) activate(h,ally,submit);
  const plan=route(g,h,ally,foes);
  if (!relaxed && danger(g,h,submit)) return;
  const enemy=threat(g,h,plan,foes,relaxed);
  spell(g,h,ally,enemy && clear(g,h,enemy) ? enemy : null,plan,submit,relaxed);
  if (!plan.retreat && !plan.rush && enemy?.hp) {
    submit({type:'attack',target:enemy.id});
    return;
  }
  if (h.treasure && !h.dodgeCd && dist(h,plan.to)>3) {
    submit({type:'dodge',x:plan.to.x,z:plan.to.z});
  }
  const stop=plan.escort ? 3 : plan.to.spawnIn!==undefined ? 2 : .7;
  if (dist(h,plan.to)<=stop) submit({type:'hold'});
  else submit({type:'move',x:plan.to.x,z:plan.to.z});
}
