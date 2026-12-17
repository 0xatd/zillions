import * as T from 'three';
import { Stonework, brass, gold, iron, granite, ash } from '../briarford-heraldry.js';
import { sides } from '../captains/sculpt.js';
import { ease } from '../captains/rig.js';

// A speaking grate from the cell pipes rises to the parapet.
export function grate(world) {
  const a=new Stonework();
  a.drum(0,0,[[0,.37,granite],[.26,.41,iron],[.31,.43,brass],[.39,.33,iron],
    [1.46,.28,0x434052],[1.57,.38,brass],[1.69,.4,iron],[1.74,.38,gold],[1.77,.34,iron]],8);
  for(let i=-3;i<=3;i++){
    const depth=2*Math.sqrt(.314**2-(i*.092)**2);
    a.block(brass,i*.092,1.771,0,.047,.044,depth);
    a.block(0x121023,i*.092+.038,1.769,0,.044,.017,depth*.83);
  }
  for(const s of sides)for(const y of [.54,1.21]) {
    a.drum(0,0,[[y,.318,brass],[y+.118,.32,ash],[y+.139,.322,gold]],8);
    a.oval(iron,.124*s,y+.07,.289,.041,.041,.037,7,4);
  }
  const box=a.finish('Grate');
  box.position.set(-.48,0,.518);
  world.add(box);
  const fire=new T.PointLight(0xff862b,0,3);
  fire.position.set(-.51,1.91,.58);
  world.add(fire);
  return (t,impact)=>{
    box.position.y=.021*impact;
    fire.intensity=.33+.093*Math.sin(t*8)+1.76*impact;
  };
}

// One volley of stone. Each chunk has a ballistic arc and a single
// low bounce on the flagstones before coming to rest.
export function collapse(world,tick) {
  const rock=new T.InstancedMesh(new T.DodecahedronGeometry(.25),
    new T.MeshLambertMaterial({color:0x76506a,flatShading:true}),52);
  rock.frustumCulled=false;
  const flash=new T.PointLight(0xff982c,0,14);
  flash.position.set(0,3.55,-2.4);
  const p=new T.Object3D();
  world.add(rock,flash);
  tick.push((t,id,u)=>{
    const age=(u-.306)*world.userData.frame.shot.duration;
    rock.visible=id==='fall'&&age>=0;
    flash.intensity=rock.visible?427*Math.exp(-age*4):0;
    if(!rock.visible)return;
    for(let i=0;i<rock.count;i++){
      const a=age-.244*Math.abs(Math.sin(i*7));
      const speed=3.89+Math.cos(i*17)*3.09;
      const fall=(speed+Math.sqrt(speed*speed+26.4))/12;
      const bounce=Math.max(0,a-fall);
      const y=a<fall?1.1+a*(speed-6*a):.11+Math.max(0,bounce*(speed*.31-6*bounce));
      const k=a<0?0:.249+.637*Math.abs(Math.cos(i*37));
      const flight=Math.min(a,fall+.24);
      p.position.set((i%11-5)*.87+flight*Math.sin(i*91)*1.32,y,-3+flight*(2.31+1.596*Math.cos(i*71)));
      p.rotation.set(flight*4,flight*7+i,-flight*3);
      p.scale.set(k,k*.61,k*1.27);
      p.updateMatrix();
      rock.setMatrixAt(i,p.matrix);
    }
    rock.instanceMatrix.needsUpdate=true;
  });
}
