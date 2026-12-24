// A small stage for an interlude. Nothing here receives a live battle or
// changes a game camera. Frame a fixed wide aperture, including on resize.
import * as T from 'three';
import { finishes } from './scene-paint.js';
import { ease } from '../captains/rig.js';
import { collapse, grate } from './film-siege.js';
import { direction, features, gesture, knock, vesperSpeech } from './film-acting.js';
import { fen, protagonist } from './scene-actors-heroes.js';
import { rival } from './scene-opponents.js';
import { riverGate } from './scene-env-keep.js';
import { swept, copper, gold, ink, dusk, rock, ember } from './scene-env-spires.js';
import { Stonework } from '../briarford-heraldry.js';
import { sister } from './film-sisters.js';
import { shade } from '../captains/sculpt.js';
import { flames } from './scene-flame.js';
import { infantry } from './scene-actors-line.js';
import { wagon } from './scene-company.js';

export function put(world,node,x=0,y=0,z=0,s=1,yaw=0) {
  node.position.set(x,y,z);
  node.rotation.y=yaw;
  node.scale.multiplyScalar(s);
  world.add(node);
  return node;
}

export function disposeSet(world) {
  const used=new Set();
  world.traverse(o=>{
    if(o.shadow?.dispose)used.add(o.shadow);
    if(o.geometry)used.add(o.geometry);
    if(o.material)used.add(o.material);
    if(o.isInstancedMesh)used.add(o);
  });
  for(const obj of used)obj.dispose();
  world.background?.dispose?.();
}

export function sky(world,colors,sun) {
  const c=document.createElement('canvas');
  c.width=1536;c.height=672;
  const ctx=c.getContext('2d'), g=ctx.createLinearGradient(0,0,0,c.height);
  colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));
  ctx.fillStyle=g;
  ctx.fillRect(0,0,c.width,c.height);
  if(sun) {
    const [x,y,r,color]=sun;
    const aura=ctx.createRadialGradient(x,y,0,x,y,r*4.5);
    for(const [at,a] of [[0,'ff'],[.23,'cf'],[.4,'66'],[1,'00']])aura.addColorStop(at,color+a);
    ctx.fillStyle=aura;
    ctx.fillRect(0,0,c.width,c.height);
    ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fillStyle='#fffad8';ctx.fill();
  }
  world.background=new T.CanvasTexture(c);
  world.background.colorSpace=T.SRGBColorSpace;
}

export function lightSet(world,haze,range,back,fill=0x9397ff) {
  world.fog=new T.Fog(haze,5,range);
  const key=put(world,new T.DirectionalLight(0xffdaa2,1.83),-6,7,6);
  key.castShadow=true;
  Object.assign(key.shadow.camera,{left:-6,right:6,bottom:-6,top:6,near:.2,far:27});
  key.shadow.mapSize.set(1024,1024);
  key.shadow.normalBias=.015;
  key.shadow.bias=-.00032;
  put(world,new T.DirectionalLight(back,3.27),5,3,-6);
  world.add(new T.HemisphereLight(0xffebfc,fill,.83));
}

// Sparse, deterministic embers, fireflies or sheets of rain.
export function drift(world,tick,color,rain=false) {
  const mesh=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({color}),
    rain?540:136);
  const m=new T.Object3D();
  mesh.frustumCulled=false;
  world.add(mesh);
  tick.push((t)=>{
    for(let i=0;i<mesh.count;i++) {
      const h=(31*i%103)/103;
      const phase=(h+t*(rain?.95:.11+.025*Math.cos(i)))%1;
      const x=(i*13.972%24)-12;
      const y=rain?13-17*phase:-1+phase*10;
      const k=rain?.011:.026*Math.sin(Math.PI*phase)*(.67+.4*Math.cos(9*t+i));
      m.position.set(x+(rain?y*.36:Math.sin(i+t)+phase),y,3-i*7.87%20);
      m.rotation.z=rain?-.35:t*3+i;
      m.scale.set(k,rain?.18:k*1.8,k);
      m.updateMatrix();
      mesh.setMatrixAt(i,m.matrix);
    }
    mesh.instanceMatrix.needsUpdate=true;
  });
}

export function actor(world,role,x,z,yaw,dungeon=true,eyes=0) {
  const player=role==='sniper'?fen(dungeon,gesture,eyes,features):
    role==='gaoler'?rival({kind:'boss'},{kind:'delve'}):
    typeof role==='function'?role():protagonist({key:role},{kind:'delve'},{gesture,features});
  const node=put(world,player.node,x,0,z,1,yaw);
  const head=node.getObjectByName('head');
  const speaker=head?.userData.speaker||({sniper:'Fen',turtle:'Pell',danny:'Nix',vesper:'Vesper'})[role];
  const speak=role==='vesper'?vesperSpeech(head):null;
  let scene=world;
  while(scene.parent)scene=scene.parent;
  if(speaker==='Fen')scene.userData.heroHead=head;
  const target=new T.Vector3();
  const shadow=put(world,new T.Mesh(new T.CircleGeometry(1,28),
    new T.MeshBasicMaterial({color:0x0c0520,transparent:true,opacity:.55,depthWrite:false})),x,.024,z);
  shadow.rotation.x=-Math.PI/2;
  shadow.scale.y=.65;
  return (t,pose={})=>{
    const {turn=0,walk=0,offset=0,step=0}=pose;
    node.rotation.y=yaw+turn;
    node.position.z=shadow.position.z=z+offset;
    node.position.x=shadow.position.x=x+step;
    if(speaker){
      const d=direction(speaker,scene.userData.frame,pose,t);
      if(pose.handle) {
        // Solve the wrist in the actor's own space. Keep the same
        // handle in each palm throughout the turn.
        const fen=speaker==='Fen';
        target.set(fen?.727:-1.03,fen?.727:0,.034);
        pose.handle.localToWorld(target);
        d.handle=node.worldToLocal(target);
      }else if(pose.gripOther){
        const fen=speaker==='Fen';
        target.set(fen?-.11:-.24,fen?2.085:2.041,.212);
        d.handle=node.worldToLocal(target);
        d.take=pose.gripOther;
      }
      head.userData.direction=d;
      speak?.(d);
    }
    player.pose({time:t,move:walk,...pose});
  };
}

export function torches(world,tick,lights,palette={}) {
  const show=flames(world,lights,palette);
  const view={visible:()=>true},empty={hp:0};
  tick.push(t=>show(t,view,empty));
}

export function city(world,tick) {
  sky(world,['#141341','#54356f','#f9683b','#ffb55a'],[371,153,41,'#ffc59d']);
  lightSet(world,0x573167,49,0xff5918);
  const metal=grate(world);
  collapse(world,tick);
  world.userData.views={
    promise:[[.38,2.47,5.42,-.85,2.16,.12],[-.81,2.97,4.41,-.9,2.13,.36]],
    order:[[-3.12,3.64,10.43,0,2.42,-1],[1.21,2.83,9.41,0,2.03,-.52]]
  };
  const gate=put(world,riverGate(()=>{}),-3,-.62,-13,1.06);
  const roof=new Stonework();
  const flame=shade(0xff8423,2.1);
  for(let j=0;j<30;j++) {
    const x=(j%15-7)*3.5, z=-24-Math.floor(j/15)*6;
    const h=4+Math.sin(j*23)*2+Math.cos(j*j*7)*2+(j>=15?2:0);
    roof.block(j<15?dusk:ink,x,-1,z,2.52,h+1,2);
    swept(roof,x,h,z,1.71,1.6,2.512);
    for(let i=0;i<3;i++)roof.block(i%2?ember:flame,x-.73+i*.73,h-1,z+1.02,.204,.88,.08);
  }
  for(let i=-8;i<9;i++) {
    const x=i*1.71;
    for(let j=-2;j<6;j++)roof.block((i+j)%2?0x484265:0x554d6e,x,-.4,1.34*j,1.702,.4,1.338,0,.019);
    roof.block(ink,x,0,-3,1.71,.54,1.26);
    roof.block(copper,x,.464,-3,1.704,.114,1.284);
    roof.block(dusk,x,.54,-3,.88,.769,1.266);
    roof.block(rock,x,1.218,-3,1.05,.152,1.366);
    roof.block(gold,x,1.121,-3,.986,.092,1.36);
  }
  roof.block(0x543452,0,-3.27,-18.77,60,3.69,12.7);
  roof.block(0x302951,0,-4.4,-13,62,3.45,24.4);
  world.add(roof.finish('Highmere'));
  torches(world,tick,Array.from({length:24},(_,i)=>({
    x:1.41*(i-12),y:-.52,z:-22-i%2,size:3.14+Math.sin(i*293)*1.31
  })));
  drift(world,tick,0xffb42e);
  for(let i=0;i<6;i++){
    const raider=infantry({kind:'raider',side:1},{kind:'hold'});
    const node=put(world,raider.node,4.2-1.41*i,0,-1.89,.9+.1*Math.cos(i*19),.14*Math.sin(i));
    tick.push((t,id,u)=>{
      node.visible=id==='order'||id==='fall';
      if(node.visible) {
        const q=id==='order'?.24+.57*u:u<.306?.811:(u-.306)*2.14+.811;
        node.position.y=-2.7+4.006*ease(0,1,q-i*.049)-1.29*ease(1.1,1.49,q-.17*Math.sin(i));
        node.position.z=-4.28+q*(1.43+.15*Math.cos(i*23));
        raider.pose({time:t,phase:t*1.82+i,move:1});
      }
    });
  }
  const car=wagon();
  put(world,car.node,0,0,-1.47,1.32,1.57);
  const fire=put(world,new T.PointLight(0xff520c,160,18),-2,3,-7);
  const bess=actor(world,()=>sister('bess'),-1.69,0,.64);
  const play=actor(world,'sniper',1.25,0,-.59,false);
  tick.push((t,id,u)=>{
    const fall=id==='fall'?ease(.28,.98,u):0;
    const listen=id==='listen'?ease(.12,.43,u):0;
    const then=u*world.userData.frame.shot.duration;
    const tap=(id==='promise'||id==='listen')?knock(then-.64):0;
    const grip=id==='promise'?ease(0,.117,u)*ease(.71,.46,u):0;
    const danger=id==='order'?ease(.12,.74,u):id==='fall'?ease(.27,0,u):0;
    metal(t,tap);
    gate.rotation.z=fall*.38;
    gate.position.y=-.62-8.7*fall;
    fire.intensity=(156+31*Math.sin(t*5))*(1+fall*2);
    car.node.position.x=-5.8+1.68*t;
    car.turn(t*1.27);
    bess(t,{turn:id==='fall'?-1.12*ease(0,.3,u):.65*danger,
      offset:id==='fall'?u*7:0,step:id==='fall'?-u*3:0,walk:id==='fall'?1:0,
      bow:grip*.34,look:grip*.28+.42*danger,grip,tap});
    const lie=id==='lie'?ease(.1,.66,u):0;
    play(t,{bow:.05+listen*.51+lie*.21+.36*grip-.052*tap,look:-.16+.19*listen+.38*lie-.41*danger,
      turn:-.85*danger,down:fall,reach:id==='hold'?ease(.04,.4,u)*ease(.95,.72,u):0});
  });
}

export function frameSet(world,camera,tick) {
  finishes(world).update();
  world.traverse(part=>{
    if(!part.material?.isMeshLambertMaterial)return;
    part.castShadow=part.material.name.startsWith('captain_');
    part.receiveShadow=true;
  });
  const focus=new T.Vector3();
  return (shot,t,u,speech)=>{
    world.userData.frame={shot,u,speech};
    const [a,b=a]=world.userData.views?.[shot.id]||shot.camera;
    const [x,y,z,i,j,k,roll=0]=a.map((v,n)=>v+(b[n]-v)*u);
    const shock=shot.id==='fall'?ease(.288,.312,u)*ease(.78,.344,u):0;
    camera.position.set(x+.086*shock*Math.sin(51*t),y+.14*shock*Math.cos(39*t),z);
    for(const update of tick)update(t,shot.id,u);
    if(shot.id==='wake'&&world.userData.heroHead){
      world.userData.heroHead.getWorldPosition(focus);
      focus.y-=.153;
    }else focus.set(i,j,k);
    camera.lookAt(focus);
    camera.rotateZ(roll+.021*shock*Math.sin(44*t));
    return camera.position.distanceTo(focus);
  };
}
