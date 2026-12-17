import * as T from 'three';
import { Stonework, iron, ash, brass, gold, oak, sun } from '../briarford-heraldry.js';
import { sides, shade } from '../captains/sculpt.js';
import { knock } from './film-acting.js';
import { ease } from '../captains/rig.js';

// The first door is built of salvaged hull planks. Its buckle hangs from
// one brass pin, free to lift against the keeper on the other jamb.
export function latch(world,tick,views) {
  const a=new Stonework(),pink=0x8a2a36,night=0x271438;
  for(let i=-6;i<=6;i++){
    const x=i*.56,h=4.15-Math.abs(i)*.068;
    const c=Math.abs(i)<3?i%2?oak:0x76363a:i%2?night:0x452534;
    a.block(c,x,0,-.16,.546,h,.264);
    for(let k=0;k<6;k++){
      const d=.29+k*.61,xx=x+Math.sin(i*3+k*9)*.25;
      a.triangle(shade(c,1.36),[xx,d-.22,-.024],[xx+.043,d+.13,-.024],
        [xx-.026,d+.44,-.024]);
    }
  }
  for(const s of sides){
    a.block(iron,s*1.49,0,0,.26,4.08,.53);
    a.block(brass,s*1.49,.218,.014,.341,.28,.62);
    a.block(pink,s*1.49,3.48,.014,.35,.46,.62);
    a.block(gold,s*1.49,3.74,.014,.38,.106,.65);
    for(const y of [.68,3.12]){
      a.block(ash,0,y,.066,2.7,.247,.15);
      a.block(brass,0,y,.152,2.7,.051,.066);
      for(let i=0;i<3;i++)a.oval(gold,s*(.32+i*.421),y+.129,.148,.053,.062,.049,6,4);
    }
    for(let i=0;i<3;i++){
      const x=s*(1.98+i*.549);
      a.block(ash,x,0,.045,.067,3.8,.19);
    }
    a.tube(ash,[[0,4.77,.15,.182],[s*3.79,3.49,.17,.185]]);
    a.tube(brass,[[0,4.88,.161,.071],[s*3.79,3.61,.174,.071]]);
  }
  // A dark, eye-shaped knot in the timber above the hinge.
  const eye=(x,y,c)=>[x,y,.041,c];
  a.facet(night,[eye(-.707,2.56),eye(0,2.96),eye(.707,2.56),eye(0,2.248)],[0,2.57,.095]);
  for(const s of sides)a.tube(pink,[[-.72,2.56,.078,.019],[0,2.58+.36*s,.062,.064],[.72,2.56,.078,.018]]);
  a.block(iron,-1.18,1.794,.12,.39,.38,.211);
  a.block(brass,-1.21,1.821,.298,.139,.18,.218);
  const gate=a.finish('Magpie planks');
  gate.position.set(.46,0,-4.15);
  world.add(gate);
  const b=new Stonework();
  b.block(iron,-.54,-.066,0,1.29,.136,.107);
  b.block(gold,-.54,.008,.058,1.25,.046,.055);
  b.oval(brass,0,0,.052,.152,.144,.142,10,6);
  b.oval(sun,0,0,.162,.067,.07,.066,8,5);
  for(const s of sides){
    b.block(gold,-.74,.164*s,.081,.57,.084,.084);
    b.block(gold,-.74+.253*s,-.164,.081,.085,.395,.087);
  }
  b.block(brass,-.679,-.018,.153,.431,.069,.088);
  b.oval(gold,-.894,.012,.191,.051,.049,.052,7,4);
  const bolt=b.finish('Buckle');
  bolt.position.set(.182,1.993,.228);
  gate.add(bolt);
  const iris=new T.Mesh(new T.OctahedronGeometry(.213),new T.MeshBasicMaterial({color:0xb6ff44}));
  iris.position.set(0,2.579,.089);
  gate.add(iris);
  const light=new T.PointLight(0x3bff89,0,6);
  light.position.set(0,2.57,.59);
  gate.add(light);
  const warm=new T.PointLight(0xff973b,5,6);
  warm.position.set(-1.3,2.32,1.57);
  gate.add(warm);
  views.door=[[-2.03,2.49,2.93,-.57,2.19,-3.23],[-1.39,2.32,1.76,-.49,2.27,-3.13]];
  views.eyne=[[.03,1.5,2.36,.42,2.14,-3.98],[.59,2.31,-1.47,.46,2.42,-4]];
  tick.push((t,id,u)=>{
    const end=id==='eyne';
    const thump=end?knock(u*world.userData.frame.shot.duration-.64):0;
    const open=end?ease(.419,.751,u):0;
    const lift=id==='door'?ease(.28,.42,u)*ease(.74,.53,u):0;
    bolt.rotation.z=-.183*lift-.146*thump-.025*open;
    gate.position.z=-4.15+.066*thump;
    light.intensity=2.117*thump+open*(3.7+.51*Math.sin(t*5));
    iris.visible=open>0;
    iris.scale.set(.68,open,.32);
    warm.intensity=(end?4.3-3.91*open:5.2)+.32*Math.sin(4*t);
  });
}

// On the second morning only the third window lights. Its matching
// shape returns in the grain of Bess’s door the following day.
export function upperRoom(world,tick,views) {
  views.eyne=[[-6,13.71,-3.8,-1,11.81,-22],[-.87,11,-11,0,11.93,-21]];
  const tower=new Stonework();
  const stone=0x191735;
  tower.block(stone,0,0,-22,4.58,15,2.4);
  for(const s of sides) {
    tower.drum(s*2.12,-20.77,[[0,.31,stone],[13.68,.32,iron],[14,.47,brass],[15,.08,iron]],5);
    tower.tube(brass,[[0,16.71,-20.54,.092],[s*2.82,14.36,-20.54,.114]]);
  }
  tower.drum(0,-22,[[14.3,3,iron],[14.41,3.24,brass],[14.69,3,iron],[16.84,.14,stone]],4);
  for(let i=0;i<3;i++) {
    const y=6+i*3;
    for(const s of sides){
      tower.tube(0x306c72,[[0,y-.943,-20.6,.101],[1.44*s,y,-20.6,.117],[0,y+.94,-20.63,.095]]);
      tower.tube(iron,[[0,y-1.18,-20.6,.109],[1.81*s,y,-20.6,.117],[0,y+1.13,-20.63,.095]]);
    }
    tower.block(0x070612,0,y-.5,-20.798,.58,1,.09);
  }
  world.add(tower.finish('Window tower'));
  const light=new T.PointLight(0x5bffac,0,10);
  light.position.set(0,12,-19.66);
  world.add(light);
  const eye=new T.Mesh(new T.OctahedronGeometry(.43),new T.MeshBasicMaterial({color:0xe0ff66}));
  eye.position.set(0,12,-20.663);
  world.add(eye);
  tick.push((t,id,u)=>{
    const open=ease(.197,.51,u);
    light.intensity=open*(11.5+2*Math.sin(t*7));
    eye.scale.set(open*.63,open*1.59,open*.24);
    eye.visible=id==='eyne';
  });
}
