import test from 'node:test';
import assert from 'node:assert/strict';
import {CUSTOM_LEVELS} from '../src/config.js';
import {TerrainField} from '../src/terrain.js';
import {Game} from '../src/game.js';
import {castleSiteStrategy} from '../src/castle-site-strategy.js';
import {HIGHLAND_RUINS} from '../src/castle-highland-stories.js';
test('Quiet Line rock abutments frame a real switchback and preserve both routes, tower and HQ apron',()=>{
 const l=CUSTOM_LEVELS.find(l=>l.reconstruction),m=new TerrainField(l.seed,l.theme,{size:l.size,nests:l.nests});
 const idx=m.sites.findIndex(s=>s.referenceId==='P06'),s=m.sites[idx],p=castleSiteStrategy(m,s),g=new Game(m,'normal','scott',null,l.id,'campaign');
 const rise=(x,z)=>m.ledgeH[m.idx(s.x+x,s.z+z)];
 assert.equal(p.type,'switchback');assert.ok(p.primary.walk>p.secondary.walk*2);assert.ok(p.primary.width>0&&p.secondary.width>0);
 assert.deepEqual([s.x,s.z],[211,103]);
 assert.ok(rise(6,-16)>rise(0,0)+1.5);assert.ok(rise(15,-6)>rise(0,0)+1.5);
 for(const z of [-1,0,1])for(const x of [-1,0,1])assert.equal(m.isBuildable(s.x+x,s.z+z),true);
 g.foundCity(idx);assert.equal(g.site,idx);assert.equal(g.phase,'live');assert.ok(g.hq.hp>0);
 assert.ok(g.plots.some(plot=>plot.kind===HIGHLAND_RUINS.P06.rebuildKind));
});
