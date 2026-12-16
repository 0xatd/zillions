import * as THREE from 'three';
import { Stonework, gold, brass, sun } from '../briarford-heraldry.js';
import { captainSight } from './scene-env-sight.js';
import { protectSight } from '../briarford-clearance.js';
import { shade, TAU } from '../captains/sculpt.js';
import { partition, portcullis, altar, threshold, cellCage } from './scene-prison-art.js';
import { prisonFloor } from './scene-prison-floor.js';

const baseline={
  haze:0x111322, sky:0x9db4e7, sun:0x9cb5d2, accent:0xff922e,
  dark:0x2f2250, stone:0x8877b8, tile:'#6f777d', inlay:'#c89b587e', mist:'#83c6e8',
};

const rooms={
  cells: {cells:true,stone:0x7975bd,sky:0x7f9abe},
  kiln: {fire:true,sky:0xba9199,sun:0xffb081,dark:0x49224a,stone:0xbb667e,
    tile:'#826461',inlay:'#ed8836ab',mist:'#ff8244'},
  crypt: {ghost:true,sky:0x5dc4d6,sun:0x91bdbd,accent:0x43ffed,dark:0x262052,
    stone:0x687bb6,tile:'#526e74',mist:'#4af0ec',inlay:'#75f7ce8d'},
  sluice:{cells:true,stone:0x626eac,sky:0x7899ce,tile:'#586e79',mist:'#92ddf3',inlay:'#c1874cc4'},
  choir: {ghost:true,sky:0xa2b3f9,sun:0xd8b2ed,accent:0xba85ff,dark:0x3f205a,
    stone:0x995ebf,tile:'#766686',mist:'#cb94ff',inlay:'#f9ce77b3'},
  bridge:{bridge:true,fire:true,sky:0x838bae,sun:0xffb87c,stone:0x986f9c,
    dark:0x46225a,tile:'#8d695c',mist:'#ffaf78',inlay:'#fabb69bc'},
  warden:{fire:true,sky:0x8295ba,sun:0xffbda6,stone:0x8d679f,dark:0x401947,
    tile:'#756b75',mist:'#db6551',inlay:'#e7ac46ba'},
};

export function prisonTheme(room) {
  return {...baseline,...rooms[room],room,prison:true};
}

function treasure(kind) {
  const a=new Stonework();
  if(kind==='gold') {
    for(let j=0;j<16;j++) {
      const x=.341*Math.cos(j*1.236),z=.254*Math.sin(j*.963),y=.033*j;
      a.drum(x,z,[[y,.209,brass],[y+.076,.217,gold],[y+.092,.187,sun]],10);
    }
  } else if(kind==='key') {
    a.block(gold,0,-.576,0,.168,1.032,.135);
    for(let i=0;i<2;i++)a.block(sun,.134,-.576+.257*i,0,.393,.141,.141);
    a.tube(gold,Array.from({length:13},(_,i)=>[Math.cos(TAU*i/12)*.307,.643+.307*Math.sin(TAU*i/12),0,.097]));
  } else {
    const red=shade(0xf83459,1.373);
    for(const x of [-.211,.211])a.oval(red,x,.161,0,.291,.304,.286,7,4);
    a.stack(red,[[-.476,.029,.043,0,0],[.127,.483,.252,0,0]],8,{flat:true});
  }
  return a.finish('pickup-'+kind);
}

function wallFacing(b,p) {
  let {x,z,w,d}=b;
  const vertical=d>w&&!(p.room==='warden'&&d<=6);
  const outer=x-w/2<=0||x+w/2>=80||z-d/2<=0||z+d/2>=64;
  const angle=vertical?(x<40?Math.PI/2:-Math.PI/2):outer&&z>32?Math.PI:0;
  if(p.bridge&&outer&&vertical) {
    x=x<40?w:80-w;
    w=.67;
  }
  return {angle,x,z,outer,width:vertical?d:w,depth:vertical?w:d};
}

function pieces(world,g,p,lights) {
  const exit={...g.exit,kind:'exit'};
  return [...g.structures,exit].map(b=>{
    const wall=b.kind==='wall';
    const cage=p.room==='cells'&&wall&&Math.max(b.w,b.d)<=4;
    // Each ritual's guard starts at the exact center of its circle.
    // Set the bell or capstan on the far side of the same inlay.
    const frame=wall&&!cage ? wallFacing(b,p)
      : {angle:0,x:b.x,z:b.kind==='post'?b.z-b.r*.43:b.z};
    const {angle,x,z,width,depth,outer}=frame;
    const co=Math.cos(angle),si=Math.sin(angle);
    const add=(u,v,y,size)=>{
      const lx=x+co*u+si*v, lz=z-si*u+co*v;
      lights.push({x:lx,z:lz,y,size,ghost:p.ghost});
    };
    const object=cage?cellCage(p,add):wall ? partition(b,width,depth,p,add,outer)
      : b.kind==='gate'?portcullis(b,p,add)
      : b.kind==='post'?altar(b,p,add):threshold(p,add);
    const mesh=object.mesh;
    mesh.position.set(x,0,z);
    mesh.rotation.y=angle;
    protectSight(mesh);
    world.add(mesh);
    return {...object,b,open:0};
  });
}

// The concealment boundary is always one radius from the simulation
// center. Only the inner wisps drift. A dashed edge separates safe cover
// from the toothed red telegraph of a trap, even with reduced motion.
function mist(world,g) {
  const clock={value:0};
  const material=new THREE.ShaderMaterial({
    uniforms:{time:clock},transparent:true,depthWrite:false,
    vertexShader:`
      varying vec2 local;
      void main(){
        local=uv*2.-1.;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }
    `,
    fragmentShader:`
      uniform float time;
      varying vec2 local;
      float wave(vec2 p){
        return sin(p.y*7.+cos(p.x*4.+time*.7)+time*.4)
          *cos(p.x*6.+sin(p.y*5.-time*.56));
      }
      void main(){
        vec2 p=local;
        float r=length(p);
        if(r>1.)discard;
        float angle=atan(p.y,p.x+.0001);
        float sigil=smoothstep(.962,.984,r)*step(-.56,sin(angle*36.));
        float tendril=wave(p)+.52*wave(p*1.76)+.19*wave(p*3.28);
        float haze=smoothstep(-1.5,1.5,tendril);
        vec3 fog=mix(vec3(.008,.022,.069),vec3(.129,.441,.739),haze*haze);
        fog=mix(fog,vec3(.193,.674,.792),sigil);
        gl_FragColor=vec4(fog,.46+.243*haze+.24*sigil);
        #include <colorspace_fragment>
      }
    `,
  });
  for(const b of g.brush) {
    const cloud=new THREE.Mesh(new THREE.PlaneGeometry(2*b.r,2*b.r),material);
    cloud.name='concealing-mist';cloud.renderOrder=-1;
    cloud.rotation.x=-Math.PI/2;
    cloud.position.set(b.x,.023,b.z);
    world.add(cloud);
  }
  return t=>{clock.value=t;};
}

function escapePortal(world,door) {
  const clock={value:0};
  const material=new THREE.ShaderMaterial({
    uniforms:{time:clock},
    vertexShader:`
      varying vec2 local;
      void main() {
        local=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }
    `,
    fragmentShader:`
      varying vec2 local;
      uniform float time;
      void main() {
        vec2 p=local;
        float x=2.*p.x-1.;
        float arch=.621+.379*sqrt(max(0.,1.-x*x));
        if(p.y>arch)discard;
        float t=time*1.361;
        float beam=sin(x*12.+sin(t+p.y*5.41))*.45+sin(x*23.-p.y*4.+t*.72)*.2;
        float edge=max(smoothstep(.648,1.,abs(x)),1.-smoothstep(.0,.198,arch-p.y));
        vec3 color=mix(vec3(.01,.166,.199),vec3(.31,.96,.78),.351+beam*.436+edge*.585);
        gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
      }
    `,
  });
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(3.742,4.168),material);
  mesh.name='open-exit';
  mesh.position.set(door.x,2.711,door.z-1.246);
  world.add(mesh);
  return (door,time)=>{mesh.visible=door.open;clock.value=time;};
}

export function prison(world,g,p,lights,paint={}) {
  const buildings=pieces(world,g,p,lights);
  world.add(prisonFloor(g,p,lights,paint));
  const items=new Map(), fog=mist(world,g), portal=escapePortal(world,g.exit);
  function update(state,dt,time,reduced) {
    fog(time);
    portal(state.exit,time);
    const hero=state.hero;
    for(const {mesh} of buildings) {
      captainSight(mesh,hero);
    }
    for(const object of buildings) {
      const {b,lock}=object;
      if(!lock)continue;
      if((b.kind==='exit'?state.exit.open:b.hp<=0)) {
        object.open=reduced?1:Math.min(1,object.open+dt*1.84);
        lock.position.y=object.open*3.82;
        lock.scale.y=1-object.open;
        lock.visible=object.open<1;
      }
    }
    for(const item of items.values())item.visible=false;
    for(const pickup of state.pickups) {
      let mesh=items.get(pickup.id);
      if(!mesh) {
        mesh=treasure(pickup.kind);
        world.add(mesh);
        items.set(pickup.id,mesh);
      }
      mesh.visible=true;
      const lift=pickup.kind==='gold'?.086:.978;
      mesh.position.set(pickup.x,lift+(reduced?0:.081*Math.cos(time*2.7+pickup.id)),pickup.z);
      mesh.rotation.x=-.484;
      mesh.rotation.y=reduced?0:.676*Math.sin(time*2.162+pickup.id);
    }
  }
  return {buildings,update};
}
