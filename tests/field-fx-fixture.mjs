// A tiny renderer with independent seats, a sloped field and real
// fog checks. It exercises the same event and frame paths as the app.
import '../scripts/resolve-three.mjs';
import assert from 'node:assert/strict';
import { setFogViewer, visibleInFog } from '../src/fog-of-war.js';

const { Scene } = await import('three');
const { consumeFieldEvent, syncFieldMagic } = await import('../src/field-magic.js');
const fighters = new Set(['axe','sven','john','turtle','corvin','torren','kesh']);

export function fixture(key,seat=0,reduced=false) {
  const hero = { hero:true,key,id:4,def:{melee:fighters.has(key),abilities:[]},
    x:21,z:18,facing:Math.PI/2,attackSerial:1,attackShots:[],hp:300,spells:{effects:[]} };
  const rival = { hero:true,key:'turtle',id:5,x:27,z:18,hp:300,def:{} };
  const units = [hero,rival];
  const game = { conquest:{}, castleRelations:{sides:[0,1]}, heroes:units, units,
    zombies:[], buildings:[], time:0, events:[] };
  setFogViewer(game,seat);
  const labels = [], sounds = [];
  const app = {
    scene:new Scene(), game, myHero:()=>units[seat], unitMeshes:new Map(),
    map:{ groundY:(x,z)=>.01*x+.002*z }, motionPreference:{matches:reduced},
    hitFeedback:{show:e=>labels.push(e),addSpellHit:e=>labels.push(e)},
    audio:{hitConfirm:()=>sounds.push('confirm')},
  };
  const vision = [{x:21,z:18,radius:16}];
  const visible = (x,z)=>visibleInFog(vision,x,z);
  const draw = () => syncFieldMagic(app,visible);
  const send = e => consumeFieldEvent(app,{fromId:4,heroKey:key,heroId:4,...e},vision);
  const path = {fx:21,fz:18,tx:27,tz:18,targetId:5,serial:1,kind:hero.def.melee?'melee':'hero'};
  function fire() {
    const duration = hero.def.melee ? 0 : .28;
    if (duration) hero.attackShots = [{fx:21,fz:18,t:.18,duration,id:5,rival:true,serial:1}];
    return send({type:'herorelease',duration,...path});
  }
  function impact() {
    hero.attackShots=[];
    return send({type:'heroimpact',damage:35,...path});
  }
  const shape = () => app.scene.children.flatMap(mesh=>{
    if (!mesh.visible) return [];
    const {drawRange,attributes} = mesh.geometry;
    const p = attributes.position.array.subarray(0,drawRange.count*3);
    const c = attributes.color.array.subarray(0,drawRange.count*4);
    assert.ok(p.every(Number.isFinite),'finite positions');
    assert.ok(c.every(Number.isFinite),'finite colors');
    return [...p,...c];
  });
  return {hero,rival,game,app,draw,send,fire,impact,shape,vision,labels,sounds};
}
