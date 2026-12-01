import assert from 'node:assert/strict';import fs from 'node:fs';
import{levelById,enableLocalCastleTrial,CASTLE_FLAGSHIP_ID}from'../src/config.js';import{Game}from'../src/game.js';import{TerrainField}from'../src/terrain.js';
enableLocalCastleTrial();const l=levelById(CASTLE_FLAGSHIP_ID),m=new TerrainField(l.seed,l.theme,{size:l.size,nests:l.nests}),out=process.env.QA_OUTPUT||'/tmp';
const book={};for(const ref of ['P12','P11']){
 const lines=ref==='P12'?[[150.5,216.5,0,-1],[156.5,233.5,0,1]]:[[187.5,190.5,-1,0],[213.5,190.5,1,0]];
 const range=ref==='P12'?[129,202,168,239]:[182,177,222,206],record=book[ref]={range,map:[],lines,versions:{}};
 for(let z=range[1];z<=range[3];z++)record.map.push(Array.from({length:range[2]-range[0]+1},(_,i)=>m.isWalkable(i+range[0],z)?'.':'#').join(''));
 for(const version of ['before','after']){
 const g=new Game(m,'normal','scott',null,l.id,'campaign');if(version==='before')g.protectedGateTowers=false;g.foundCity(m.sites.findIndex(s=>s.referenceId===ref));
 const towers=g.plots.filter(p=>p.kind==='tower'),walls=g.plots.filter(p=>p.ruinSection),wallset=new Set(walls.flatMap(p=>p.tiles.map(String))),h=g.heroes[0];const inside=new Set(),q=[[g.hq.cx|0,g.hq.cz|0]];
 for(let i=0;i<q.length;i++){const [x,z]=q[i],k=String(q[i]);if(inside.has(k)||wallset.has(k)||!m.isWalkable(x,z)||x<range[0]||x>range[2]||z<range[1]||z>range[3])continue;inside.add(k);q.push([x+1,z],[x-1,z],[x,z+1],[x,z-1]);}
 const ts=towers.map(p=>({id:p.id,x:p.x,z:p.z,keepConnected:inside.has(String([p.x,p.z])),range:g.tierDef(p,1).range,distance:lines.map(([x,z])=>+Math.hypot(p.cx-x,p.cz-z).toFixed(2))}));
 const mine=g.plots.find(p=>p.kind==='mine');const result=record.versions[version]={mine:{id:mine.id,x:mine.x,z:mine.z,keepConnected:inside.has(String([mine.x,mine.z])),upgrade:g.tierDef(mine,2)?.name},ts,walls:walls.flatMap(p=>p.tiles.map(tile=>[...tile,!!p.gate])),hq:[g.hq.cx,g.hq.cz],drills:[]};
 if(ref==='P12'&&version==='after')for(let i=0;i<2;i++)assert.equal(ts.filter(t=>t.distance[i]<=t.range).length,2);
 if(ref==='P12')assert.equal(ts.filter(t=>t.keepConnected).length,version==='before'?0:4);
 if(version==='after')for(const p of towers)for(let x=p.x;x<p.x+p.size;x++)for(let z=p.z;z<p.z+p.size;z++){assert.ok(m.isBuildable(x,z),'unbuildable '+[ref,x,z]);assert.ok(!g.plots.some(o=>o!==p&&(o.tiles?o.tiles.some(([a,b])=>a===x&&b===z):x>=o.x&&x<o.x+o.size&&z>=o.z&&z<o.z+o.size)),'overlap '+[ref,x,z]);}
 
 const baseSpend=g.stats.spent;
 for(const p of towers){
 const cost=g.tierDef(p,1).cost;let t=0;while(g.gold<cost&&t++<18000)g.update(1/30);
 let ok=false;for(let z=p.z-2;z<p.z+p.size+2&&!ok;z++)for(let x=p.x-2;x<p.x+p.size+2&&!ok;x++){if(!g._safeTile(x+.5,z+.5))continue;h.x=x+.5;h.z=z+.5;ok=g.buildTargetFor(h)?.plot.id===p.id;}
 assert.ok(ok);g.exec({t:'raise',p:0,id:g.buildTargetFor(g.heroes[0])?.plot.id});for(let t=0;t<300&&!p.tier;t++)g.update(1/30);assert.equal(p.tier,1);
 }
 result.towerSpend=g.stats.spent-baseSpend;assert.ok(Math.abs(result.towerSpend-80)<.01);
 if(version==='before'){const snap=g.snapshot();delete snap.protectedGateTowers;const restored=new Game(m,'normal','scott',snap,l.id,'campaign');assert.deepEqual(restored.plots.filter(p=>p.kind==='tower').map(p=>[p.id,p.x,p.z,p.tier]),towers.map(p=>[p.id,p.x,p.z,p.tier]));for(const p of towers){const b=restored.buildings.find(b=>b.plotId===p.id);assert.equal(b.cx,p.cx);assert.equal(b.cz,p.cz);}continue;}
 for(const p of walls){const cost=g.tierDef(p,1).cost;while(g.gold<cost)g.update(1/30);h.x=p.cx+.5;h.z=p.cz;g.exec({t:'restoreRuin',id:p.id,p:0});assert.equal(p.tier,1);}
 const snap=g.snapshot();for(const [gx,gz,dx,dz]of lines)for(const stress of [false,true]){
 const run=new Game(m,'normal','scott',snap,l.id,'campaign'),towerBs=run.buildings.filter(b=>towers.some(p=>p.id===b.plotId)),gate=run.buildings.find(b=>walls.find(p=>p.id===b.plotId&&p.gate&&Math.abs(p.cx-gx)<2&&Math.abs(p.cz-gz)<2));
 const wallBs=run.buildings.filter(b=>walls.some(p=>p.id===b.plotId)),hits=[];const wave=[],events=[],track=[];let gateHit=null;for(let t=0;t<900;t++){if(t%22===0&&wave.length<7){let e=run._spawnZombie(stress||!wave.length?'brute':'walker',gx+dx*5.6,gz+dz*5.6,true,true);wave.push(e);}
 run.events=[];run.update(1/30);for(const e of run.events)if(e.type==='shot'&&towerBs.some(b=>b.id===e.buildingId))events.push(e);
 if(!hits.length){const b=wallBs.find(b=>b.hp<b.maxHp);if(b)hits.push({wall:b.plotId,t:t/30});}if(t%15===0&&!wave[0].dead)track.push([+wave[0].x.toFixed(2),+wave[0].z.toFixed(2)]);if(!gateHit&&gate.hp<gate.maxHp)gateHit=t/30;}
 const shotsFrom=[...new Set(events.map(e=>towerBs.find(b=>b.id===e.buildingId).plotId))];result.drills.push({stress,firstWallDamage:hits[0],from:[gx+dx*5.6,gz+dz*5.6],firstHitOnGate:gateHit,shots:events.length,shotsFrom,track,towerHP:towerBs.map(b=>[b.plotId,b.hp,b.maxHp]),gateHP:[gate.hp,gate.maxHp]});if(!stress)assert.ok(events.length>0,[ref,gx,gz]);
 }
 }fs.writeFileSync(out+'/gate-towers.json',JSON.stringify(book,null,2));}
