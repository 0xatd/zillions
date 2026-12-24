import * as T from 'three';
import { Stonework, oak, iron, ash, brass, gold } from '../briarford-heraldry.js';
import { TAU, sides } from '../captains/sculpt.js';
import { ease } from '../captains/rig.js';
import { knock } from './film-acting.js';

export function lastDoor(world,tick,lock) {
  lock.visible=false;
  const a=new Stonework();
  for(let i=-4;i<=4;i++) {
    const x=.6*i;
    a.block(i%2?0x502031:0x642839,x,.206,0,.59,4.98-i*i*.079,.41);
    for(const y of [.37,1.92,3.24]){
      a.block(iron,x,y,.222,.601,.274,.162);
      a.block(brass,x,y,.303,.601,.043,.065);
      a.oval(gold,x,y+.154,.307,.066,.061,.071,7,4);
    }
  }
  for(const s of sides){
    a.tube(iron,[[s*2.45,3.15,.344,.164],[.23*s,2.24,.344,.16],[2.5*s,.48,.344,.144]]);
    a.tube(brass,[[s*2.45,3.15,.49,.061],[.23*s,2.24,.49,.072],[2.5*s,.48,.49,.052]]);
  }
  a.block(iron,0,.187,.113,5.46,.109,.38);
  a.block(brass,0,.198,.309,5.462,.037,.086);
  const door=a.finish('The last door');
  door.position.z=-4;
  world.add(door);
  const light=new T.PointLight(0xffb243,3,6);
  light.position.set(0,.19,-3.87);
  world.add(light);
  const shaft=new T.Mesh(new T.PlaneGeometry(5.84,1),new T.MeshBasicMaterial({color:0xffc874}));
  shaft.position.z=-4.7;
  const feet=new T.Group();
  for(const s of sides){
    const boot=new T.Mesh(new T.BoxGeometry(.49,.38,.27),new T.MeshBasicMaterial({color:0x160c1b}));
    boot.position.set(.473*s,.07,-4.39);
    feet.add(boot);
  }
  world.add(feet);
  world.add(shaft);
  tick.push((t,id,u)=>{
    const sec=u*world.userData.frame.shot.duration;
    const answer=id==='knocks'?knock(sec-2.41)-knock(sec-.2):0;
    door.position.z=-4+.036*answer;
    const step=id==='knocks'?ease(.24,.58,u):0;
    feet.position.x=2.91-3.06*step;
    feet.position.z=-.23+.21*step;
    feet.visible=id==='knocks';
    light.intensity=3.2+.36*Math.sin(3*t)+1.87*answer-1.9*step;
  });
}

export function flooded(world,tick) {
  const water=new T.Mesh(new T.PlaneGeometry(14,12),new T.MeshBasicMaterial({
    color:0x0c7ab5,transparent:true,opacity:.31,depthWrite:false}));
  water.rotation.x=-Math.PI/2;
  water.position.y=.051;
  world.add(water);
  for(let i=0;i<8;i++){
    const ring=new T.Mesh(new T.RingGeometry(.976,1,42),
      new T.MeshBasicMaterial({color:0x88faff,transparent:true,depthWrite:false}));
    ring.rotation.x=-Math.PI/2;
    ring.position.set(i%2?1.12:-1.94,.069,i%2?-.23:.62);
    world.add(ring);
    tick.push(t=>{
      const p=(i*.239+t*.396)%1;
      ring.scale.setScalar(.09+1.462*p);
      ring.material.opacity=p*(1-p)*.92;
    });
  }
  const a=new Stonework();
  a.tube(iron,[[.25,.03,1.57,.17],[.25,.39,1.57,.17],[.25,.39,1.71,.15]]);
  for(let j=0;j<7;j++) {
    const z=1.62-.185*j,x=.267+.085*j;
    a.tube(brass,Array.from({length:13},(_,i)=>{
      const angle=TAU*i/12;
      return [x+.061*Math.cos(angle),.132+.041*(j%2)*Math.sin(angle),z+.145*Math.sin(angle),.026];
    }));
  }
  const irons=a.finish('Broken irons');
  world.add(irons);
  tick.push((t,id)=>irons.visible=id==='wake');
}

// The wheel rotates about the capstan, keeping the curved drum fixed.
export function sluiceWheel(world,tick) {
  const base=new Stonework(),a=new Stonework();
  base.drum(0,0,[[.02,.78,iron],[.14,.81,brass],[.27,.69,oak],[.37,.66,brass],[.43,.62,iron]]);
  base.drum(0,0,[[.37,.182,iron],[1.41,.16,brass],[1.55,.193,iron]],8);
  const ring=(r,z,c)=>Array.from({length:24},(_,i)=>{
    const angle=TAU*i/24;
    return [r*Math.cos(angle),r*Math.sin(angle),z,c];
  });
  a.patch(oak,[ring(.74,-.07,iron),ring(.92,-.07,brass),ring(.94,.06,gold),
    ring(.87,.119,brass),ring(.76,.127,oak),ring(.7,.071,gold),ring(.74,-.07,iron)],{closed:true,flat:true});
  a.patch(brass,[ring(.24,-.133,iron),ring(.32,.114,brass),ring(.236,.188,gold),ring(.157,.201,iron)],{closed:true,caps:true});
  for(let i=0;i<8;i++){
    const p=(d,r,c)=>[d*Math.cos(TAU*i/8),d*Math.sin(TAU*i/8),0,r,r,c];
    a.tube(oak,[p(.15,.11,brass),p(.48,.075,ash),p(.743,.095,oak),
      p(.936,.066,iron),p(1.067,.077,ash),p(1.15,.102,gold)],8);
  }
  const stand=base.finish('Capstan'),wheel=a.finish('Sluice wheel');
  stand.position.set(-.18,0,.33);
  wheel.position.set(0,1.49,.18);
  wheel.rotation.x=-.49;
  wheel.rotation.order='XYZ';
  stand.add(wheel);
  world.add(stand);
  tick.push((t,id,u)=>{
    const turn=id==='wheel'||id==='lastWord';
    stand.visible=turn||id==='wait';
    wheel.rotation.z=turn?-.74*ease(.12,.82,u)+.025*Math.sin(8*t):0;
    world.userData.wheel=stand.visible?wheel:null;
  });
}
