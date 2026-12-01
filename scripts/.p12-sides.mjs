import assert from 'node:assert/strict';
import {CUSTOM_LEVELS,SIEGE} from '../src/config.js';import {Game} from '../src/game.js';import {TerrainField} from '../src/terrain.js';
const l=CUSTOM_LEVELS.find(r=>r.reconstruction),m=new TerrainField(l.seed,l.theme,{size:l.size,nests:l.nests}),g=new Game(m,'normal','scott',null,l.id,'campaign'),i=m.sites.findIndex(s=>s.referenceId==='P12'),s=m.sites[i];
for(let z=212;z<=238;z++){let runs=[],last;for(let x=126;x<=169;x++){let y=m.isWalkable(x,z);if(y!==last){runs.push([x,y?'walk':'rock']);last=y;}}console.log(z,runs.map(s=>s.join(':')).join(' '))}
