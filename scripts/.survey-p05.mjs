import assert from 'node:assert/strict';
import {CUSTOM_LEVELS,SIEGE} from '../src/config.js';import {Game} from '../src/game.js';import {TerrainField} from '../src/terrain.js';
const l=CUSTOM_LEVELS.find(r=>r.reconstruction),m=new TerrainField(l.seed,l.theme,{size:l.size,nests:l.nests}),g=new Game(m,'normal','scott',null,l.id,'campaign'),i=m.sites.findIndex(s=>s.referenceId==='P05'),s=m.sites[i];
g.foundCity(i);console.log(s);for(let z=s.z-18;z<s.z+20;z++){let line='';for(let x=s.x-22;x<s.x+23;x++){const p=g.plots.find(p=>x>=p.x&&x<p.x+p.size&&z>=p.z&&z<p.z+p.size);line+=p?p.kind[0].toUpperCase():m.isWalkable(x,z)?'.':'#';}console.log(z,line)}console.log('left',s.x-22);
for(let z=47;z<=61;z++)console.log(z,Array.from({length:20},(_,i)=>[i+177,m.isWalkable(i+177,z)?Math.round(m.groundY(i+177+.5,z+.5)):null]).filter(q=>q[1]!=null).map(q=>q.join(':')).join(' '));
