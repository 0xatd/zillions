import * as THREE from 'three';
import { Stonework, facing } from '../briarford-heraldry.js';
import { shade, TAU, sides } from '../captains/sculpt.js';
import { copper, gold, flash } from '../crown/scene-env-spires.js';
import { soot, steel, iron, glint } from '../crown/scene-env-gaoler.js';

function wings(a,moon) {
  const plum=moon?0x654196:0x355884,rim=moon?0xe09bed:0x9adcee;
  for(const sign of sides) {
    for(let j=0;j<3;j++) {
      // Scalloped cobalt feathers inset on the golden scrollwork.
      const y=.62+j*.26,width=1.866+j*.37;
      const pt=(u,h,z,c)=>[sign*u,h,z,c];
      const tip=moon?2.516+j*.605:1.557+j*.651;
      a.facet(copper,[pt(.286,y,.233),pt(width-.413,y+.148,.187),
        pt(width,tip-.371,.036),pt(width-.153,tip+.406,-.246,flash),
        pt(width-.627,tip-.276,-.196,gold),pt(.316,y+.536,.14,flash)],
      pt(width-.643,y+.432,.311,gold));
      a.facet(plum,[pt(.513,y+.109,.362),pt(width-.507,y+.218,.315),
        pt(width-.139,tip-.184,.087,rim),pt(width-.546,tip-.37,.163,steel),
        pt(.521,y+.446,.293,rim)],pt(width-.774,y+.407,.476));
    }
    const x=sign*2.884;
    a.drum(x,0,[[-.11,.579,soot],[.374,.462,steel],[.496,.512,gold],
      [.517,.43,iron],[1.11,.311,steel],[1.223,.432,copper],[1.321,.487,gold],
      [1.426,.49,iron],[1.467,.421,rim]],7);
  }
}

function shrine(world,s,blue,add) {
  const moon=s.z>32,a=new Stonework();
  const x=s.x,z=s.z-s.r*.921;
  a.drum(0,0,[[-.13,1.55,soot],[.174,1.486,steel],[.254,1.431,copper],[.317,1.463,gold],
    [.429,1.176,iron],[.593,.914,steel],[.749,.822,copper],[.831,.976,gold],[.884,.91,iron],
    [.897,.747,moon?0xf282ec:0x62deea]],10);
  for(let j=0;j<10;j++) {
    const t=j*TAU/10;
    a.block(gold,Math.sin(t)*1.22,.342,Math.cos(t)*1.22,.208,.118,.232,-t);
  }
  wings(a,moon);
  if(moon) {
    const arc=Array.from({length:17},(_,i)=>{
      const t=(i/16-.5)*4.597,r=.036+.146*Math.sin(Math.PI*i/16);
      return [Math.sin(t)*1.301,2.198-Math.cos(t)*1.154,-.128,r,r,i%2?flash:gold];
    });
    a.tube(gold,arc,6,{flat:true});
  } else {
    for(let i=0;i<7;i++) {
      const t=TAU*(i/6-.5)*.625;
      const pt=(r,w,c)=>[r*Math.sin(t),2.073+r*Math.cos(t),-.156,w,w,c];
      a.tube(gold,[pt(1.051,.085,copper),pt(1.31,.294,gold),pt(i===3?2.15:1.893,.004,flash)],5,{flat:true});
    }
  }
  const mesh=a.finish(moon?'moon-shrine':'sun-shrine');
  mesh.position.set(x,0,z);
  add(mesh);
  for(const sign of sides)blue.push({x:x+sign*2.884,z,y:1.487,size:.813});
  const b=new Stonework();
  b.stack(0xfcfcff,[[-1.205,.018],[-.23,.623],[.182,.774],[.807,.41],[1.267,.016]],6,{flat:true});
  const gem=b.finish('shrine-heart');
  add(gem);
  return (current,time)=>{
    const side=current.side;
    const paint=side===0?0x2ffff2:side===1?0xff316f:moon?0xb962ec:0x68aeff;
    gem.material.color.setHex(paint);
    gem.material.emissive.setHex(paint).multiplyScalar(.196+.063*Math.sin(time*2.46));
    gem.position.set(x,2.259+.123*Math.cos(time*2.46),z+.286);
    gem.rotation.y=time*.76;
  };
}

function vaultGears(world,vault) {
  // The lock rim and twelve sliding catches are part of the floor. Once
  // the seal is broken the Warden takes the center of this same dial.
  const a=new Stonework();
  for(let j=0;j<36;j++) {
    const t=j*TAU/36,sx=Math.sin(t),sz=Math.cos(t);
    const big=j%3===0;
    const stud=big?.634:.346;
    a.block(iron,sx*2.472,-.056,sz*2.472,stud,big?.186:.093,.973,-t);
    a.block(big?gold:copper,sx*2.546,big?.094:.032,sz*2.546,stud*.81,big?.069:.053,.639,-t);
    if(big) {
      a.drum(sx*2.382,sz*2.382,[[.156,.144,copper],[.198,.147,gold],[.239,.079,flash]],5);
      a.block(steel,sx*4.915,-.078,sz*4.915,.356,.151,1.209,-t);
      a.block(gold,sx*4.846,.063,sz*4.846,.194,.058,1.316,-t);
    }
  }
  const teeth=a.finish('vault-catches');
  teeth.position.set(vault.x,0,vault.z);
  teeth.castShadow=false;
  world.add(teeth);
  return (open,time)=>{
    teeth.rotation.y=open?0:Math.sin(time*.46)*.029;
    teeth.position.y=open?-.124:0;
  };
}

// A smaller crown travels with the carrier. Unlike an overhead label, it
// remains a world-space silhouette when the carrier is hit or changes stance.
function crown(world) {
  const a=new Stonework();
  a.drum(0,0,[[0,.487,copper],[.079,.531,flash],[.138,.534,gold]],9);
  for(let i=0;i<7;i++) {
    const k=i*TAU/7,s=Math.sin(k),c=Math.cos(k);
    a.tube(gold,[[s*.431,.124,c*.431,.187],[s*.526,.32,c*.526,.118,.109,flash],
      [s*.689,.629,c*.689,.013]],4);
    a.oval(shade(0xffcf4e,2.7),s*.689,.629,c*.689,.065,.078,.065,5,3);
  }
  a.crest(facing(0,.61),.268,.208,.011);
  const jewel=a.finish('carrier');
  jewel.material.emissive.setHex(0x6a2700);
  jewel.castShadow=false;
  world.add(jewel);
  return (state,actors,time)=>{
    const bearer=actors.get(state.vault.carrier);
    jewel.visible=!!bearer?.node.visible;
    if(!jewel.visible)return;
    const p=bearer.node.position;
    jewel.position.set(p.x,bearer.height+.092+Math.sin(time*3.43)*.073,p.z-.167);
    jewel.rotation.y=Math.sin(time*2)*.24;
  };
}

export function altars(world,g,blue,add) {
  const list=g.shrines.map(s=>shrine(world,s,blue,add));
  const vault=vaultGears(world,g.vault),carried=crown(world);
  return (state,actors,time)=>{
    list.forEach((update,i)=>update(state.shrines[i],time));
    vault(state.vault.open,time);
    carried(state,actors,time);
  };
}
