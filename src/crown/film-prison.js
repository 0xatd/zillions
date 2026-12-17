import * as T from 'three';
import { Stonework, iron } from '../briarford-heraldry.js';
import { shade, sides } from '../captains/sculpt.js';
import { ease } from '../captains/rig.js';
import { copper, gold, flash, ink } from './scene-env-spires.js';
import { altar, portcullis, partition } from './scene-prison-art.js';
import { prisonTheme } from './scene-prison.js';
import { actor, drift, lightSet, put, sky, torches } from './film-stage.js';
import { flooded, lastDoor, sluiceWheel } from './film-locks.js';
import { sister } from './film-sisters.js';

function evidence(world,tick,lights,mint) {
  const a=new Stonework();
  if(mint) {
    // The ship emblem on the ferry token is the silhouette of the folded letter.
    a.drum(0,0,[[-.044,.431,copper],[.009,.432,gold],[.036,.427,flash],[.061,.389,gold],
      [.046,.347,copper],[.032,.332,0x863116]],24);
    a.facet(flash,[[-.27,.04,.078],[.27,.04,.078],[.162,.04,.198],[-.148,.04,.198]],[0,.085,.157]);
    for(const s of sides)a.triangle(gold,[s*.021,.061,.024],[s*.182,.074,.028],[s*.021,.05,s<0?-.153:-.255]);
    a.drum(0,-.37,[[.05,.021,iron],[.065,.021,ink]],6);
    const token=put(world,a.finish('fare'),-1.14,1.54,.13);
    const thread=new Stonework();
    thread.tube(iron,[[-1.14,1.909,.094,.016],[-1.14,3,.146,.012]]);
    const threadMesh=thread.finish('cord');
    world.add(threadMesh);
    tick.push((t,id)=>{
      token.rotation.set(Math.PI/2,0,.25*Math.sin(t),'YXZ');
      token.visible=threadMesh.visible=id==='coin';
    });
    return;
  }
  for(const s of sides){
    const leaf=[[-.68,.36,0],[-.46,0,s*.156],[.431,0,s*.156],[.68,.36,0]];
    a.facet(s>0?0xffdfa6:0xdaa76f,leaf,[.016,.288,s*.247,flash]);
    a.triangle(0xffffab,[s*.34,.25,.01],[.019,.693,.013],[0,.225,s*.078]);
    for(let i=0;i<4;i++)a.block(copper,s*(.227+i*.034),.163+i*.039,.228,.131,.014,.012);
  }
  const letter=a.finish('paper-boat');
  for(let i=0;i<9;i++) {
    const x=i?Math.sin(i*6.89)*2.42:-1,z=i?-i*.818:.54;
    const boat=put(world,i?letter.clone():letter,x,.068,z);
    const wick={x,y:.68,z,size:.25};
    lights.push(wick);
    tick.push(t=>{
      boat.position.x=x+.141*Math.cos(t+i);
      boat.position.y=.085+.063*Math.sin(t*2.7+i);
      boat.rotation.set(.052*Math.sin(t),.22*Math.cos(i*.78+t),.091*Math.sin(t*2.2+i));
      wick.x=boat.position.x;
      wick.y=boat.position.y+.616;
    });
  }
}

function crossing(world,tick,p) {
  const a=new Stonework();
  for(let i=-7;i<=8;i++){
    const z=.89*i;
    a.block(i%2?0x52304b:0x32203f,0,-.28,z,5.22,.28,.87,Math.sin(i*31)*.02);
    for(const s of sides) {
      a.block(copper,s*2.19,-.07,z,.152,.1,.863);
      a.drum(s*2.21,z,[[.02,.083,gold],[.11,.043,iron]],5);
    }
  }
  world.add(a.finish('iron-walk'));
  for(const s of sides)put(world,partition({id:1,z:2},15,.88,p,()=>{},true).mesh,s*2.67,0,0,1,Math.PI/2);
  drift(world,tick,0xffab56);
}

function props(world,tick,key,p,lights) {
  if(key==='bridge')return crossing(world,tick,p);
  const a=new Stonework();
  for(let x=-6;x<7;x++)for(let j=-5;j<=4;j++)
    a.block((j+x)%2?p.dark:shade(p.stone,.4),x*1.26,-.37,j*1.31,1.254,.37,1.303);
  world.add(a.finish('flagstones'));
  if(key==='kiln'||key==='crypt'){
    evidence(world,tick,lights,key==='kiln');
    if(key==='crypt') {
      put(world,new T.Mesh(new T.PlaneGeometry(19,19),
        new T.MeshBasicMaterial({color:0x1dc0cc,transparent:true,opacity:.29})),0,.035).rotation.x=-Math.PI/2;
    } else {
      for(const s of sides) {
        const pan=new Stonework();
        pan.drum(0,0,[[0,1.47,ink],[.34,1.122,copper],[1.347,1.53,iron],
          [1.536,1.56,gold],[1.62,1.447,shade(0xff4906,2.45)]]);
        put(world,pan.finish('forge'),s*2.88,0,-1.87);
        lights.push({x:s*2.88,y:1.58,z:-1.87,size:2.74});
      }
    }
  }
  if(key==='sluice')sluiceWheel(world,tick);
  if(key==='cells')flooded(world,tick);
  if(key==='choir')for(const i of [-3.9,-1.19,1.51]){
    const site=altar({role:'bell'},p,()=>{}).mesh;
    put(world,site,i,0,-1.69,.93);
    tick.push((t,id)=>site.rotation.z=id==='chimes'?.093*Math.sin(t*6+i):0);
  }
  drift(world,tick,p.fire?0xffaa28:p.accent);
}

export function prisonSet(world,tick,film,j) {
  const {key}=film,p=prisonTheme(key),lights=[];
  world.userData.views={
    paper:[[-2.81,1.83,2.76,-1.14,.437,.61],[-.92,.514,2.28,-.964,.381,.55]],
    chimes:[[-2.91,1.69,5.44,-1.39,1.91,-1.79],[-.77,2.38,4.04,-1.19,1.87,-1.92]],
    silence:[[-.79,1.78,4.04,-1.56,2.11,-.41],[.33,2.33,3.23,-1.41,2.41,-.38]],
    rope:[[-1.36,2.45,5.08,.11,2.13,.46],[-.07,2.17,3.8,-.23,2.16,.29]],
    wake:[[-1.72,2.19,1.52,1.8,.82,-.59,-.117],[-1.19,2.57,3.78,.73,2.31,0,0]],
    reply:[[-1.76,2.42,5.55,.67,2.12,-.04],[-2.4,2.61,4.83,.812,2.23,-.13]],
    wheel:[[-1.24,2.99,6.31,-.578,1.74,.38],[.73,2.09,5.86,-.79,1.88,.11]],
    outside:[[.17,1.53,-.42,0,1.41,-4],[-.19,.67,-.84,0,.57,-4]],
    slide:[[.84,1.37,3,.31,.2,-.21],[-.72,.52,-.57,.13,.29,-3.52]],
    knocks:[[-.79,.21,-1.13,-.09,.41,-3.86],[.31,.37,-1.79,.13,.39,-3.59]],
  };
  const quay=key==='dawn',fire=p.fire;
  sky(world,quay?['#2e4eff','#ff9651','#ffe395']:[p.mist,'#311a60','#130b29']);
  lightSet(world,fire?0x551951:p.dark,21,fire?0xff601e:p.sky);
  const entrance=portcullis({w:7},p,(x,z,y,size)=>lights.push({x,y,z:z-4,size}));
  put(world,entrance.mesh,0,0,-4);
  if(!['cells','warden','dawn'].includes(key)){
    entrance.lock.visible=false;
    for(let i=1;i<5;i++)put(world,entrance.mesh.clone(),0,0,-4-i*3.44);
  }
  if(quay||key==='cells') {
    const path=new Stonework();
    for(let i=0;i<15;i++)path.block(i%2?p.dark:ink,0,-.42,-5-i,6.24,.42,.987);
    put(world,path.finish('passage'));
    for(let i=0;i<5;i++)put(world,partition({id:13+i,z:8},5,1,p,()=>{},true).mesh,
      (i%2?1:-1)*3.1,0,-7-i*2.91,1,Math.PI/2);
  }
  for(const s of sides) {
    const wall=partition({id:72,z:9},12.62,1.38,p,()=>{},true).mesh;
    put(world,wall,9.36*s,0,-4.29,1.24);
    put(world,wall.clone(),6.42*s,0,2,1.24,Math.PI/2);
  }
  const gate=put(world,new T.PointLight(quay?0xffd37f:p.accent,31,11),-.21,2.94,-2.56);
  props(world,tick,key,p,lights);
  torches(world,tick,lights,p);

  const ranger=put(world,new T.Group());
  const hero=quay?null:actor(ranger,'sniper',1.25,0,-.63);
  if(key==='warden') {
    if(film.shots.some(s=>s.id==='slide'))lastDoor(world,tick,entrance.lock);
    const a=new Stonework();
    a.tube(gold,[[0,0,0,.067],[0,0,.662,.069],[0,0,.712,.131]],8);
    a.drum(0,.94,[[-.058,.24,copper],[.052,.244,gold],[.077,.18,flash],[.076,.147,ink]],8);
    for(const z of [.04,.229])a.block(gold,.113,-.048,z,.25,.101,.114);
    const keyMesh=put(world,a.finish('last-key'),0,.09,0);
    tick.push((t,id,u)=>{
      keyMesh.visible=id==='slide';
      keyMesh.position.z=-.438-4.65*ease(.05,.91,u);
      keyMesh.rotation.y=-.14+.37*u;
    });
  }
  const cast=new Map();
  for(const id of new Set(film.shots.map(shot=>role(key,shot.id)))){
    if(!id)continue;
    const group=new T.Group();
    world.add(group);
    const type=['bess','rill'].includes(id)?()=>sister(id):id==='ally'?j.companion:id;
    const play=actor(group,type,-1.57,id==='gaoler'?-1.15:-.52,.71);
    cast.set(id,{group,play});
  }
  const rill=quay?actor(world,()=>sister('rill'),1.25,-.1,-.63):null;
  tick.push((t,id,u)=>{
    const open=id==='open'||id==='free'?ease(.06,.86,u):Number(quay||id==='reply');
    entrance.lock.position.y=4.256*open;
    gate.intensity=26+4*Math.sin(t*5)+46*open;
    const who=role(key,id);
    const grip=id==='rope'?ease(.09,.69,u):0;
    for(const [name,{group,play}] of cast) {
      group.visible=who===name;
      const meet=id==='reunion'?ease(.1,.83,u):0;
      const help=id==='rope'||id==='lastWord'||id==='wheel';
      if(group.visible)play(t+.9,{turn:id==='threat'?.3*u:.43*meet,step:.79*meet+.29*grip,
        gripOther:grip,handle:world.userData.wheel,reach:id==='rope'?grip:help?.76*ease(0,.29,u):.46*meet,bow:id==='wheel'?.29*(1-u):.057,look:.13*meet,
        charge:id==='threat'?.88*ease(.24,.78,u):0});
    }
    if(rill){
      const meet=id==='reunion'?ease(.13,.83,u):0;
      return rill(t,{turn:-.51*meet,step:-.93*meet,reach:.51*meet,look:-.16*meet,bow:.127*meet});
    }
    ranger.visible=!['light','paper','coin','chimes','outside','knocks'].includes(id);
    if(!ranger.visible)return;
    const wake=id==='wake'?1-ease(.055,.85,u):0;
    const shame=['wait','confess','ink','fare','know','memory','reckon'].includes(id);
    hero(t,{gripOther:grip,step:-.32*grip,handle:id==='wheel'?null:world.userData.wheel,down:id==='slide'||id==='knocks'?.33:wake,bow:shame?.44-.36*ease(.31,.8,u):.043,look:shame?.2*Math.cos(t):-.177,
      turn:id==='knocks'?-1.88:id==='slide'?-1.88*ease(0,.72,u):id==='reply'?-.61*ease(.57,.95,u):0,
      reach:['reply','rope','lastWord','wait'].includes(id)?ease(.04,.43,u):0});
  });
}

function role(key,id) {
  if(key==='dawn')return 'bess';
  if(['outside','knocks','slide','coin','light','paper','water','chimes','wake'].includes(id))return null;
  if(key==='warden')return ['offer','know','threat'].includes(id)?'gaoler':'ally';
  if(id==='reckon')return 'ally';
  return ['sluice','choir','bridge'].includes(key)?'rill':'ally';
}
