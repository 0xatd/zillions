import * as T from 'three';
import { Stonework, ash, gold, glass } from '../briarford-heraldry.js';
import { actor, drift, lightSet, put, sky, torches } from './film-stage.js';
import { sister } from './film-sisters.js';
import { frog, monolith, shelter } from './scene-coast.js';
import { ease } from '../captains/rig.js';
import { latch, upperRoom } from './film-latch.js';
import { palms } from './film-ship.js';

export function eyne(world,tick,film) {
  const dawn=film.eyes,views={};
  world.userData.views=views;
  if(dawn===2)upperRoom(world,tick,views);
  if(dawn===3)latch(world,tick,views);
  sky(world,['#0f133b','#297873','#f6b05c'],[1126,292,71,'#ffcb55']);
  lightSet(world,dawn===3?0x132142:0x185474,62,0x35ffbc);
  const a=new Stonework();
  a.block(0x684535,0,-1.06,-11,80,1.06,43);
  for(let i=0;i<27;i++) {
    const x=(i%9-4)*5.74+Math.sin(i*5)*3,z=-21-Math.floor(i/9)*6;
    const h=4+Math.abs(Math.sin(i*45.1))*11;
    if(dawn===2&&z===-21&&Math.abs(x)<3.52)continue;
    monolith(a,x,z,h,2.34);
    a.drum(x,z,[[h,1.64,0x243763],[h+.94,1.86,0x026764],[h+2.7,.078,0x0a153d]],4);
    if(i%4===dawn)a.block(glass,x,h-3.1,z+2.34,.44,1.91,.09);
  }
  for(const s of [-1,1])for(let i=0;i<7;i++)palms(a,s*(6.46+Math.sin(i*12)*3),-1.14-i*2.16,6+2*Math.cos(i),s*.21);
  for(let i=0;i<18;i++) {
    const side=i%2?1:-1;
    a.block(i%3===0?0x223359:0x13162b,2.46*side,-.078,-i,.61,.24,.934);
    a.block(0x332136,0,-.12,-i,4.33,.13,.97);
  }
  // A plank from the Magpie has become the lintel over the path.
  for(const s of [-1,1]) {
    a.block(ash,3*s,0,-5.6,.52,5.36,.51);
    a.block(gold,3*s,1.11,-5.6,.62,.21,.63);
  }
  a.block(ash,0,4.49,-5.6,7.6,.48,.4);
  for(const i of [-1,0,1])a.block(gold,i*.3,4.48,-5.37,.11,.48,.087);
  world.add(a.finish('The lost port of Eyne'));
  put(world,frog(),0,0,-14.9,1.24);
  film.houses.forEach((key,i)=>put(world,shelter(key),[-5.7,5.8,-8][i],0,[-4,-3,-9][i]));
  drift(world,tick,0xafff4a);
  if(!dawn)drift(world,tick,0x7fa7c5,true);
  torches(world,tick,[-3,3].map(x=>({x,z:-5.15,y:1.53,size:1.21})));
  const fire=put(world,new T.PointLight(0xff762a,21,9),0,1.47,2.25);
  const under=put(world,new T.PointLight(0x77ff47,110,15),0,4.32,-7.4);
  const company=new T.Group();
  world.add(company);
  const sisters=new T.Group();
  company.add(sisters);
  const bess=actor(company,()=>sister('bess'),-3.45,-2.91,.42);
  const hero=actor(sisters,'sniper',1.25,0,-.56,true,dawn);
  const rill=actor(sisters,()=>sister('captain',true),-1.57,-.52,.71);
  tick.push((t,id,u)=>{
    company.visible=id!=='idol' && id!=='eyne';
    sisters.visible=id!=='door';
    fire.intensity=12+2*Math.sin(t*6)+3*Math.cos(t*11);
    under.intensity=92+44*Math.sin(t*4);
    const door=id==='door',latch=dawn===3;
    const test=!latch?0:door?ease(.07,.33,u):id==='vow'?ease(.84,.56,u):1;
    bess(t,{reach:test,bow:.16*test,look:.27*test,step:latch?2.03:0,
      offset:latch?-.63:0,turn:latch?.41*test:0});
    const asking=id==='rill';
    if(!sisters.visible)return;
    const bow=asking?.16:.31*(1-u);
    hero(t,{bow,look:-.16-.21*Number(asking),reach:id==='vow'?.81*ease(.07,.33,u):0,
      turn:id==='vow'?-.65*ease(.31,.76,u):0});
    const back=asking&&dawn===3?ease(.19,.81,u):0;
    rill(t,{step:id==='vow'?-2.93:0,bow:asking?.14*Math.sin(u*Math.PI*2):.034,look:.07-.53*back,turn:-.33*back,reach:asking?.42:0});
  });
}
