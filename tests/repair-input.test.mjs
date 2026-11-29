import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/game.js';
import {TerrainField} from '../src/terrain.js';
import {levelById,SIM_DT} from '../src/config.js';

function fresh(){
 const l=levelById(5),map=new TerrainField(l.seed,l.theme,{size:l.size,nests:l.nests});
 const g=new Game(map,'normal','scott',null,5);g.foundCity(0,0);g.gold=10000;
 const p=g.plots.find(p=>p.kind==='tower');g._construct(p,true);g._construct(p,true);
 const h=g.heroes[0];h.x=p.cx;h.z=p.cz;
 const b=g.buildings.find(b=>b.plotId===p.id);b.hp-=35;
 return {g,p,b,h};
}

test('an out-of-range repair order does nothing, and walking away does not cancel it',()=>{
 const {g,p,h}=fresh();
 const x=h.x,z=h.z;h.x=0;h.z=0;
 g.exec({t:'raise',p:0,id:p.id});
 assert.ok(!p.work);
 h.x=x;h.z=z;
 g.exec({t:'raise',p:0,id:p.id});
 assert.equal(p.work.mode,'repair');
 const left=p.work.left;
 h.x=0;h.z=0;
 g._updatePlots(SIM_DT);
 assert.ok(p.work);assert.ok(p.work.left<left);
});
