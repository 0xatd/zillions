import assert from 'node:assert/strict';
import {CUSTOM_LEVELS,SIEGE} from '../src/config.js';import {Game} from '../src/game.js';import {TerrainField} from '../src/terrain.js';
const l=CUSTOM_LEVELS.find(r=>r.reconstruction),m=new TerrainField(l.seed,l.theme,{size:l.size,nests:l.nests}),g=new Game(m,'normal','scott',null,l.id,'campaign'),i=m.sites.findIndex(s=>s.referenceId==='P05'),s=m.sites[i];
g.foundCity(i);for(let z=78;z<=104;z++){let l='';for(let x=135;x<=185;x++){let p=g.plots.find(v=>x>=v.x&&x<v.x+v.size&&z>=v.z&&z<v.z+v.size);l+=p?p.kind[0].toUpperCase():m.isWalkable(x,z)?'.':'#';}console.log(z,l);}console.log(g.plots.map(p=>[p.kind,p.x,p.z]));
