// Original Zillions encounters. The recording's forest hunts (25–26),
// supply convoys (27,31), gunship repairs (30,32–33), northern march (15),
// east warlord (18) and landing/revenge (17,34) inform roles, not exact timings.
export const CASTLE_OPERATIONS = [
  {id:'blackbox',breaches:1,min:6,title:'Downlink Black Box',uv:[.46,.68],kind:'cargo',reward:100},
  {id:'breaker',breaches:1,min:18,title:'Riftbreaker',uv:[.72,.03],kind:'miniboss',type:'brute',hp:1250,reward:160},
  {id:'skiff',breaches:2,min:31,title:'Grounded Survey Skiff',uv:[.10,.53],kind:'repair',duration:36,reward:230},
  {id:'corsair',breaches:2,min:48,title:'Corsair Chorus',uv:[.08,.08],kind:'miniboss',type:'caller',hp:1550,guards:['runner','spitter','runner','spitter'],reward:250},
  {id:'relay',breaches:3,min:68,title:'Dark Forest Relay',uv:[.65,.22],kind:'hold',duration:60,guards:['burrower','brute','spitter'],reward:320},
  {id:'ram',breaches:4,min:87,title:'Bastion Eater',uv:[.98,.46],kind:'miniboss',type:'sieger',hp:3100,reward:370},
  {id:'coil',breaches:5,min:102,title:'Extract the Phase Coil',uv:[.41,.43],kind:'cargo',guards:['burrower','burrower','spitter'],reward:420},
];
const byId=Object.fromEntries(CASTLE_OPERATIONS.map(q=>[q.id,q]));
const near=(a,b,r)=>a&&!a.dead&&(a.x-b.x)**2+(a.z-b.z)**2<=r*r;
function turnInKeep(g,seat){return g.hqFor?.(seat) || g.hq;}
function headPoint(keep){return keep?{x:keep.cx,z:keep.cz}:null;}
function head(g,seat){return headPoint(turnInKeep(g,seat));}
function cargoInstruction(g,seat,keep){
 const carrier=g.heroes[seat]?.def?.name || 'Commander '+(seat+1);
 if(!keep)return carrier+' has the cargo. No Keep is available for delivery.';
 const idx=keep.expansionSite ?? g.commanderBases?.[keep.ownerSeat]?.site ?? g.site;
 const site=g.map?.sites?.[idx]?.name, kind=keep.expansionHall?'outpost':'Keep';
 return 'Bring '+carrier+' to the '+kind+(site?' at '+site:'')+'.';
}
// One flood per activation. Avoid unreachable scenery even when a colony is
// founded at an alternate site. Select the closest reachable tile to source UV.
function placement(g,[u,v]){
 const n=g.map.size,h=n-4,w=h*190/238,cx=(n-w)/2+w*u,cz=2+h*v;
 const start=g.heroes.find(h=>!h.dead)||head(g)||g.map.sites?.[0];if(!start)return null;const sx=start.x|0,sz=start.z|0;
 const seen=new Uint8Array(n*n),queue=[sz*n+sx];seen[queue[0]]=1;
 let best,dist=Infinity;
 for(let i=0;i<queue.length;i++){
  const k=queue[i],x=k%n,z=(k/n)|0,d=(x+.5-cx)**2+(z+.5-cz)**2;
  if(!g.occ[k]&&g.map.isWalkable(x,z)&&d<dist){dist=d;best={x:x+.5,z:z+.5};}
  for(const [a,b] of [[x+1,z],[x-1,z],[x,z+1],[x,z-1]]){
   const j=b*n+a;if(a<0||b<0||a>=n||b>=n||seen[j]||g.occ[j]||!g.map.isWalkable(a,b))continue;
   seen[j]=1;queue.push(j);
  }
 }
 return best;
}
function spawn(g,q,type){return g._spawnZombie(type,q.x,q.z,true,true);}
function complete(g,q){
 if(q.stage==='done')return;
 q.stage='done';const d=byId[q.id];if(g._partyReward)g._partyReward(d.reward);else g.gold+=d.reward;
 g.msg(d.title+' complete · +'+d.reward+' colony credits','info');
}
export function onCastleQuestKill(g,z){
 if(!g.castleQuests)return;
 const q=g.castleQuests.ops.find(q=>q.stage==='fight'&&q.enemy===z.id);
 if(q)complete(g,q);
}
export function tickCastleQuests(g,dt){
 const state=g.castleQuests??={ops:[],next:0};
 // Use integer simulation seconds; no wall clock, lost fractional channel
 // progress, or ever-growing event log. All persistent data is JSON-safe.
 const now=Math.floor(g.time);if(now<state.next)return;state.next=now+1;
 const breaches=g.stats?.nests||0;
 for(const d of CASTLE_OPERATIONS){
  if(now<d.min*60 && breaches<d.breaches)break;
  let q=state.ops.find(q=>q.id===d.id);
  if(!q){
   const at=placement(g,d.uv);if(!at)continue;
   q={id:d.id,...at,stage:'field',work:0};state.ops.push(q);
   g.msg((d.kind==='miniboss'?'Incoming elite: ':'Optional operation: ')+d.title,'info');
  }
  if(q.stage==='done'||q.stage==='fight')continue;
  if(d.kind==='miniboss'){
   const enemy=spawn(g,q,d.type);if(!enemy)continue;
   enemy.hp=enemy.maxHp=d.hp;q.enemy=enemy.id;q.stage='fight';
   for(const type of d.guards||[])spawn(g,q,type);
   continue;
  }
  const pilot=g.heroes.find(h=>near(h,q,4));
  if(d.kind==='cargo'){
   if(q.stage==='return'){
    const carrier=g.heroes[q.carrier];
    if(!carrier||carrier.dead){q.stage='field';delete q.carrier;}
    else if(head(g,q.carrier)&&near(carrier,head(g,q.carrier),7))complete(g,q);
   }else if(pilot){
    // Picking up the coil wakes a one-time ambush; carrying it again
    // after a defeat or restore must not duplicate the guards.
    if(d.guards&&!q.guards){q.guards=true;for(const type of d.guards)spawn(g,q,type);}
    q.stage='return';q.carrier=g.heroes.indexOf(pilot);g.msg(d.title+': bring the cargo back to the Keep.','info');}
  }else if(pilot){
   if(d.guards&&!q.guards){q.guards=true;for(const t of d.guards)spawn(g,q,t);}
   if(d.kind==='hold'&&g.zombies.some(z=>near(z,q,6)))continue;
   if(++q.work>=d.duration)complete(g,q);
  }
 }
}
export function castleQuestObjectives(g){
 const ops=g.castleQuests?.ops||[];
 return ops.filter(q=>q.stage!=='done').map(q=>{
  const d=byId[q.id],elite=q.stage==='fight',zb=elite?g.zombies.find(z=>z.id===q.enemy&&!z.dead):null;
  const keep=q.stage==='return'?turnInKeep(g,q.carrier):null;
  const p=q.stage==='return'?(headPoint(keep)||q):zb||q;
  const text=elite?({brute:'Intercept its march; dodge the ground smash.',caller:'Break its escort, then silence the caller.',sieger:'Intercept before it reaches colony buildings.'}[d.type]):
   q.stage==='return'?cargoInstruction(g,q.carrier,keep):d.kind==='cargo'?'Send a hero to retrieve the cargo.':
   d.kind==='hold'?'Keep a hero at the relay and clear nearby enemies.':'Station a hero at the skiff to repair it.';
  const payout=g.commanderBases?.length>1 ? d.reward+' gold split across '+g.commanderBases.length+' commanders.' : d.reward+' gold.';
  return {title:d.title,text:text+' Reward: '+payout,x:p.x,z:p.z,originX:q.x,originZ:q.z,kind:elite?'miniboss':'quest',progress:elite?(zb?Math.ceil(zb.hp)+' HP':''):d.duration?q.work+'/'+d.duration+' s':q.stage==='return'?'Returning':'Uncollected'};
 }).sort((a,b)=>Number(b.kind==='miniboss')-Number(a.kind==='miniboss')||distance(g,a)-distance(g,b));
}
function distance(g,p){return Math.min(...g.heroes.filter(h=>!h.dead).map(h=>(h.x-p.x)**2+(h.z-p.z)**2),Infinity);}
export function castleQuestObjective(g){return castleQuestObjectives(g)[0]||null;}
