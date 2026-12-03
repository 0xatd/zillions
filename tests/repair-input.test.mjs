import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/game.js';
import {TerrainField} from '../src/terrain.js';
import {levelById,SIM_DT} from '../src/config.js';
import {placeCrewAtWork} from '../src/builders.js';

function fresh(){
 const l=levelById(5),map=new TerrainField(l.seed,l.theme,{size:l.size,nests:l.nests});
 const g=new Game(map,'normal','scott',null,5);g.foundCity(0,0);g.gold=10000;
 const p=g.plots.find(p=>p.kind==='tower');g._construct(p,true);g._construct(p,true);
 const h=g.heroes[0];h.x=p.cx;h.z=p.cz;
 const b=g.buildings.find(b=>b.plotId===p.id);b.hp-=35;
 return {g,p,b,h};
}

test('a repair order works from anywhere, and walking away does not cancel it',()=>{
 const {g,p,h}=fresh();
 // The base runs without the hero: a repair from across the map starts.
 h.x=0;h.z=0;
 g.exec({t:'raise',p:0,id:p.id});
 assert.equal(p.work.mode,'repair');
 assert.equal(p.work.owner,'crew');
 const left=p.work.left;
 h.x=p.cx+150;h.z=p.cz;
 g._updatePlots(SIM_DT);
 assert.ok(p.work);assert.equal(p.work.left,left,'the hero leaving does not cancel or finish the repair');
 assert.equal(placeCrewAtWork(g,g.builders,p),true);
 g._updatePlots(SIM_DT);
 assert.ok(p.work.left<left,'the timer moves once a builder is on the plot');
});
