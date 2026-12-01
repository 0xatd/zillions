import {CUSTOM_LEVELS,enableLocalCastleTrial,CASTLE_FLAGSHIP_ID} from '../src/config.js';import {Game} from '../src/game.js';import {TerrainField} from '../src/terrain.js';import {writeFileSync} from 'node:fs';enableLocalCastleTrial();const l=CUSTOM_LEVELS.find(l=>l.id===CASTLE_FLAGSHIP_ID),m=new TerrainField(l.seed,l.theme,{size:l.size,nests:l.nests}),g=new Game(m,'normal','scott',null,l.id,'campaign');g.foundCity(m.sites.findIndex(s=>s.referenceId==='defended-west-cove')); const full=(()=>{const h=g.heroes[0],receipts=[];
 const targets=g.plots.filter(p=>!p.tier).sort((a,b)=>({mill:0,mine:1,farm:2,tower:3}[a.kind]??4)-({mill:0,mine:1,farm:2,tower:3}[b.kind]??4));
 for(const p of targets){
  const cost=g.tierDef(p,1).cost;let n=0;
  while(g.gold<cost+.001&&n++<18000&&!g.over)g.update(1/30);
  console.log(p.id,p.kind,n,g.gold,g.over);const old=g.stats.spent;
  if(p.ruinSection){h.x=p.cx;h.z=p.cz-1;g.exec({t:'restoreRuin',id:p.id,p:0});}
  else{
   let found=false;for(let dz=-2;dz<=p.size+1&&!found;dz++)for(let dx=-2;dx<=p.size+1&&!found;dx++){
    const x=p.x+dx+.5,z=p.z+dz+.5;if(!g._safeTile(x,z))continue;
    h.x=x;h.z=z;found=g.buildTargetFor(h)?.plot.id===p.id;
   }
   if(found){g.exec({t:'raise',p:0,id:g.buildTargetFor(g.heroes[0])?.plot.id});for(let k=0;k<300&&!p.tier;k++)g.update(1/30);}
  }
  receipts.push({id:p.id,kind:p.kind,tier:p.tier,spent:g.stats.spent-old,cost,time:g.time});
 }
 g.setStance('defend',0);return {receipts,unbuilt:g.plots.filter(p=>!p.tier).map(p=>p.id),over:g.over};
 })();
writeFileSync(process.env.QA_OUTPUT+'/paid-save.json',JSON.stringify(g.snapshot()));writeFileSync(process.env.QA_OUTPUT+'/payments.json',JSON.stringify(full));