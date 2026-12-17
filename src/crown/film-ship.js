import * as T from 'three';
import { Stonework, oak, ash, iron } from '../briarford-heraldry.js';
import { shade, sides, TAU } from '../captains/sculpt.js';
import { ease } from '../captains/rig.js';
import { copper, gold, ink, flash } from './scene-env-spires.js';
import { actor, drift, lightSet, put, sky } from './film-stage.js';
import { sister } from './film-sisters.js';
import { altar } from './scene-prison-art.js';
import { prisonTheme } from './scene-prison.js';

const oxblood=0x782037,poppy=0xef2041,night=0x09173d,canvas=0xffdfa2;
const cord=0x391937;

// Broadside. The bow rises at +X. The heel of the mast is a separate
// pivot so it can carry its canvas over the rail when the keel strikes.
export function hull(passengers=false) {
  const a=new Stonework();
  const rail=(rise,fat,c)=>Array.from({length:28},(_,i)=>{
    const t=i*TAU/28,u=Math.cos(t);
    return [4.32*u*fat+.42*rise,rise+(.24+.26*rise)*u**4,
      1.21*Math.sin(t)*fat,c];
  });
  a.patch(oak,[rail(-.96,.36,cord),rail(-.4,.82,oak),rail(.19,.951,oxblood),
    rail(.281,.976,gold),rail(.397,.98,night),rail(.909,1,night),rail(.958,1.016,copper),
    rail(1.044,1.02,flash),rail(1.177,1.032,oxblood),rail(1.21,1.026,ash)],{caps:true,closed:true,flat:true});
  for(const s of sides)for(let i=-4;i<=4;i++) {
    const u=i*.19;
    a.block(i%2?copper:gold,.29+u*4.32,.483+.326*u**4,s*1.215*Math.sqrt(1-u*u),.38,.33,.095,-s*Math.asin(u)*.33);
    a.block(ink,.29+u*4.32,.523+.326*u**4,s*1.216*Math.sqrt(1-u*u)+s*.056,.267,.25,.104,-s*Math.asin(u)*.33);
  }
  a.course(-2.71,0,.91,.776,.134,[[1.24,.101,oak],[1.86,.117,night],
    [1.95,.16,gold],[2.019,.19,oxblood],[2.39,-.114,poppy],[2.56,-.504,gold]]);
  for(let i=-2;i<=2;i++)a.block(shade(0xffbc4f,2),-2.705+.333*i,1.447,.877,.197,.32,.12);
  a.tube(oak,[[3.33,1.05,0,.134],[5.92,2.561,0,.052]]);
  a.tube(gold,[[3.59,1.176,.647,.133],[4.47,1.472,.43,.156],[4.94,2.354,0,.037]]);
  for(let j=0;j<4;j++)a.tube(0xffcb30,[[4.539,1.908,.26,.076],[3.98-.19*j,2.334-j*.309,.53,.043]]);
  for(const s of sides) {
    const points=[];
    for(let i=-5;i<=9;i++) {
      const u=i*.094,z=1.19*s*Math.sqrt(1-u*u),x=.54+4.44*u,h=1.2+.584*u**4;
      points.push([x,h+.315,z,.057]);
      a.drum(x,z,[[h-.12,.047,night],[h+.318,.043,oak]],5);
    }
    a.tube(copper,points,5);
    if(passengers)for(let i=-4;i<8;i++){
      const x=i*.41,z=s*(.61-.201*Math.cos(i*4)),h=1.62+.29*(x/3.4)**4+.071*Math.sin(i*7.8);
      const c=[0x198879,0x5d1936,0x3a4171,0xc27931,0x813544][(i+5)%5];
      a.drum(x,z,[[1.19,.176,night],[h-.085,.151,c],[h,.091,canvas]],6);
      a.oval(c,x,h+.066,z,.119,.134,.119,7,4);
    }
  }
  return a.finish('Magpie');
}

function rigging() {
  const a=new Stonework();
  a.drum(0,0,[[0,.151,oak],[5.78,.083,copper],[6.1,.041,gold]],9);
  a.drum(0,0,[[4.884,.24,ink],[5.218,.488,oak],[5.327,.506,gold]],10);
  const y=4.82,r=2.56,h=2.688;
  {
    a.tube(oak,[[-r,y,0,.077],[0,y,0,.101],[r,y,0,.069]]);
    const surface=(j,k)=>{
      const u=j/8-1,v=k/9;
      const z=.122+.643*Math.sin(v*2.72)+.169*(1-u*u);
      return [r*u*(.942-.068*v)+v*.313,y-h*v-.278*v*(1-u*u),z];
    };
    for(let i=0;i<16;i++){
      const strip=(j)=>Array.from({length:10},(_,k)=>[...surface(j,k),
        i===0||i===15||k===9?gold:i%2?0xa31933:0x8c1029]);
      a.patch(oxblood,[strip(i),strip(i+1)],{flat:true});
    }
    // Gold wings on the red sail, including in the live fallback.
    for(const s of sides) {
      for(let k=0;k<3;k++){
        const wing=[[.16,3.554-k*.315],[1.12-k*.121,3.93-k*.503],[1.79-k*.34,4.43-k*.683],
          [1.318-k*.297,3.687-k*.505],[.37,3.204-k*.301]];
        a.facet(gold,wing.map(([x,b])=>[s*x+.159,b,1.002]),[s*.841+.16,3.776-k*.421,1.019,flash]);
      }
      a.tube(cord,[[0,5.461,.09,.026],[s*3.46,.302,.48,.039]],5);
      a.tube(cord,[[s*r,y,.04,.036],[s*2.16,.285,.611,.032]],5);
      a.tube(ash,[[s*r,y,.04,.079],[s*(r+.152),y,.04,.068]],6);
    }
    a.oval(gold,.149,3.25,1.021,.27,.522,.124,6,3);
    a.tube(gold,[[.172,3.641,1.016,.094],[.173,4.038,1.011,.013]]);
  }
  const banner=(i,y)=>[-i*.552,6.047+y-.14*Math.sin(i*1.74),.14*Math.sin(i*1.64)];
  a.patch(poppy,Array.from({length:6},(_,i)=>[banner(i,0),banner(i,i===5?-.032:-.473)]),{flat:true});
  return a.finish('wings');
}

function surf(world,tick,rough,sand=false) {
  const geometry=new T.PlaneGeometry(75,65,156,109);
  geometry.rotateX(-Math.PI/2);
  const pos=geometry.getAttribute('position'),colors=new T.BufferAttribute(new Float32Array(pos.count*3),3);
  geometry.setAttribute('color',colors);
  const mesh=new T.Mesh(geometry,new T.MeshLambertMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide}));
  put(world,mesh,0,sand?-.31:0,0);
  const low=new T.Color(rough?0x0b1641:0x004a73),high=new T.Color(rough?0x087ca1:0x00cbcf);
  const white=new T.Color(0xbbfff5),tint=new T.Color();
  tick.push(t=>{
    for(let i=0;i<pos.count;i++) {
      const x=pos.getX(i),z=pos.getZ(i);
      const crest=Math.sin(x*.96+z*.72+2.3*t)+.44*Math.cos(z*2.09-t*1.82)+.13*Math.sin(x*5+t*2);
      const y=crest*(rough?.399:.157)+.056*Math.sin(z*6.33+x+t*5);
      pos.setY(i,y);
      tint.copy(low).lerp(high,ease(-1.02,1.01,crest));
      tint.lerp(white,ease(1.13,1.43,crest)*.76);
      colors.setXYZ(i,tint.r,tint.g,tint.b);
    }
    pos.needsUpdate=colors.needsUpdate=true;
  });
}

function voyage(world,tick,storm) {
  lightSet(world,storm?0x353484:0xa66077,53,storm?0x62deff:0xff7621);
  if(storm){
    sky(world,['#0f1033','#353079','#6a75cb','#75f3fb']);
    drift(world,tick,0x8bb6ed,true);
  }else sky(world,['#54398d','#ff9663','#ffe6a6','#ec4668'],[1154,213,93,'#ffcd78']);
  surf(world,tick,storm);
  const boat=put(world,hull(true));
  const mast=put(boat,rigging(),-.217,1.17);
  if(storm) {
    const fleet=hull();
    const chase=new Stonework();
    for(const x of [-1.31,1.31]) {
      chase.drum(x,0,[[0,.079,oak],[5,.069,iron]],7);
      chase.facet(oxblood,[[x-1.223,1.01,0],[x-1.26,4.7,0],[x+1.278,4.7,0],[x+1.197,1.24,0]],
        [x,2.72,.351,poppy]);
      chase.tube(gold,[[x,1.55,.427,.114],[x,4.1,.427,.114]]);
      chase.oval(gold,x,3.396,.46,.409,.483,.111,8,5);
      chase.oval(ink,x,3.396,.57,.22,.254,.064,8,5);
    }
    put(fleet,chase.finish('prison-sails'),0,1.17);
    for(let i=0;i<4;i++)put(world,i?fleet.clone():fleet,i*12-19,0,-16-i*2,.66,-.59);
  }
  const flashLight=put(world,new T.DirectionalLight(0xa2daff,0),-3,4,2);
  if(storm) {
    const reef=new Stonework();
    for(let i=0;i<11;i++)reef.drum(i*.704+2,-1.5+Math.sin(2.7*i)*3,
      [[-1,1.32,ink],[.27,.72,0x165067],[.46+Math.sin(i*13)*.48,.446,0x254173],[.99+.51*Math.cos(i),.046,0x5773a3]],5);
    const rock=put(world,reef.finish('the-reef'));
    tick.push((t,id,u)=>{rock.position.x=id==='break'?4.6-7*u:20;});
  }
  tick.push((t,id,u)=>{
    const hit=id==='break'?ease(.26,.62,u):0;
    boat.position.set((u-.55)*3.17,.07+Math.sin(t*1.9)*(storm?.32:.093)-hit*.58,0);
    boat.rotation.set(.091*Math.cos(t*1.3)+.608*hit,-.39+u*.3,Math.sin(t*2.13)*(storm?.102:.044)-.33*hit);
    mast.rotation.z=.032*Math.cos(t*2.9)+1.317*hit;
    flashLight.intensity=storm?3.6*Math.exp(-(((u-.39)/.09)**2)):0;
  });
}

function deck(world,tick) {
  sky(world,['#0f1033','#353079','#6a75cb','#75f3fb']);
  lightSet(world,0x393173,28,0x5bbfff);
  drift(world,tick,0x8bb6ed,true);
  const boards=new Stonework();
  for(let j=0;j<17;j++){
    const x=(j-8)*.874;
    boards.block(j%2?0x502747:0x6f3637,x,-.28,0,.867,.28,8.72);
    boards.drum(x,-2.8,[[.016,.121,gold],[.093,.156,ink],[1.12,.116,copper]]);
  }
  boards.block(ash,0,1.017,-2.8,15,.207,.324);
  boards.drum(0,-3.49,[[0,.81,gold],[.39,.716,oak],[4.27,.512,cord],[5,.58,copper]]);
  for(const s of sides)for(let i=0;i<4;i++)boards.tube(ash,[[0,5.58,-2.74,.068],[s*(3.36+i*.667),.73,-2.72,.034]]);
  world.add(boards.finish('helm'));
  const wheel=altar({role:'lock'},prisonTheme('sluice'),()=>{}).mesh;
  put(world,wheel,0,0,-1.17,.91);
  const play=actor(world,'sniper',1.25,0,-.65);
  const helm=actor(world,()=>sister('captain'),-1.57,-.52,.71);
  tick.push((t,id,u)=>{
    const turn=id==='helm'?ease(.2,.82,u):0;
    play(t,{look:-.19,turn:-.83*turn,reach:turn,step:-.323*turn,bank:.089*Math.sin(t*2)});
    helm(t+.8,{turn:.28*turn,bank:.103*Math.sin(t*2)});
  });
}

export function seaSet(world,tick,place,j) {
  if(place==='deck')return deck(world,tick);
  if(place==='strand')return strand(world,tick,j);
  voyage(world,tick,place==='storm');
}

export function palms(a,x,z,h,v) {
  const top=x+v*h;
  a.tube(cord,[[x,-.21,z,.369],[x+.12*v*h,h*.43,z,.261],[top,h,z,.15]],7);
  for(let n=0;n<11;n++) {
    const angle=n*2.39996, len=h*(.53+.115*Math.sin(n*9));
    const dx=Math.sin(angle),dz=Math.cos(angle);
    const blade=(u,w,c)=>[top+len*(dx*u-dz*w),h+len*(.274*Math.sin(u*3)-.36*u*(n%3-1)-Math.abs(w)*.54),
      z+len*(dz*u+dx*w),c];
    a.patch(n%3===0?0x008178:0x07544e,[0,.34,.72,.99].map(u=>{
      const span=.148*Math.sin(u*Math.PI);
      return [blade(u,-span),blade(u,0,n%2?0x6ae133:0x29ac64),blade(u,span)];
    }),{flat:true});
  }
}

// The copper coast predates Highmere. Each knock stirs another seal.
function islandDoor(world,tick) {
  const a=new Stonework(), basalt=0x123653,jade=0x027564;
  a.block(night,0,-.38,-13.93,8,8,1.6);
  for(const s of sides) {
    a.block(basalt,s*1.46,0,-12.84,2.91,7,.58);
    a.tube(copper,[[2.83*s,0,-12.45,.166],[2.83*s,4.7,-12.45,.166],[.04*s,6.62,-12.45,.186]]);
    for(let k=0;k<6;k++) {
      const z=-12.11+k*.19,x=s*(2.39-.16*k),y=k*.703+.84;
      const tusk=[[x,y,z],[x*.39,y+.66,z+.12],[x*.39,y+1.04,z],[x*1.14,y+.696,z]];
      a.facet(k%2?jade:0x174473,tusk,[x*.823,y+.56,z+.226,0x37c1a0]);
    }
    for(let i=0;i<3;i++){
      const x=s*(3.81+i*1.25),h=7.3-i*1.21;
      a.drum(x,-12.81,[[-.24,1.21,basalt],[h-.99,1.03,jade],[h-.56,1.19,copper],
        [h,1.06,basalt],[h+.24,1.33,jade],[h+1,.21,0x27898a]],6);
    }
    const eye=[[0,5.6,-11.36],[s*1.22,5.22,-11.36],[s*3.42,6.81,-11.4],[s*1.6,6.37,-11.7]];
    a.facet(gold,eye,[s*1.38,5.93,-11.04,flash]);
  }
  world.add(a.finish('basalt-tusks'));
  for(let i=0;i<3;i++){
    const stone=new T.Mesh(new T.OctahedronGeometry(.39),new T.MeshBasicMaterial({color:0x28ffcf}));
    put(world,stone,0,4.55-i*1.17,-10.88);
    stone.scale.y=1.23;
    tick.push((t,id,u)=>{
      stone.material.color.setHex(id==='forest'&&u>.26+.116*i?0x76ffdf:0x17595c);
      stone.rotation.y=t*.9;
    });
  }
}

function strand(world,tick,j) {
  lightSet(world,0x349396,39,0xffb83c);
  sky(world,['#1870ae','#ffcb93','#f6fff2'],[1074,163,62,'#ffebb5']);
  const a=new Stonework();
  a.block(0xdd9052,0,-1.06,-11,72,1.06,31);
  for(let i=1;i<60;i++) {
    const x=Math.sin(95*i)*23;
    const z=-10-16*(i%7)/6;
    const r=1.36+.96*Math.cos(i);
    const h=3.17+Math.cos(7*i)*2+(i%7)*1.46;
    if(Math.abs(x)<3.61)continue;
    a.drum(x,z,[[-.16,r*2,0x235971],[h*.64,r,0x283958],[h*.87,r*.97,0x15625f],
      [h,r*1.17,0x157963],[h+.331,r*.71,0x66cb38]],6);
  }
  for(const s of sides) {
    for(let i=0;i<10;i++)palms(a,s*(4.38+i%4*1.66),-3.16-i*1.52,4.541+2.19*Math.sin(i*22.7+s),s*Math.sin(i*32)*.34);
    for(let i=0;i<7;i++)a.block(i%2?cord:oak,5*s-i*.367,-.05,-1.17+Math.cos(i)*2,.25,.24,1+i*.43,i*57);
  }
  world.add(a.finish('Orosythos'));
  drift(world,tick,0xffdf6a);
  islandDoor(world,tick);
  const light=put(world,new T.PointLight(0x47ffeb,71,13),0,2.48,-10);
  const wreck=put(world,hull(),-6,.34,-4,.93,.21);
  wreck.rotation.z=-.223;
  const broken=put(wreck,rigging(),-.21,1.14);
  broken.rotation.z=1.53;
  const group=new T.Group();
  world.add(group);
  const hero=actor(group,'sniper',1.25,0,-.58);
  const other=actor(group,j.companion,-1.57,-.52,.69);
  tick.push((t,id,u)=>{
    light.intensity=id==='forest'?72+48*Math.sin(7*t):32;
    group.visible=id!=='forest';
    const turn=id==='hear'?0:id==='beach'?1-ease(.32,.83,u):id==='shore'?ease(.73,.94,u):1;
    other(t,{turn:turn*2});
    hero(t,{turn:-turn*2.58,look:-.167,bow:id==='shore'?.276*(1-turn):0});
  });
}
