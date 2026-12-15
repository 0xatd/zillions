import * as THREE from 'three';
import { shade } from '../captains/sculpt.js';
import { Stonework, granite, oak, brass, iron } from '../briarford-heraldry.js';

// A shallow ribbon crosses the walkable map. Reflections run underneath
// causeways and occupied sites, so terrain never suggests a false barrier.
function channel(world,g,p,clock,ford) {
  const posts=g.lanes.map((_,lane)=>
    g.structures.find(s=>s.kind==='post'&&s.lane===lane)?.z ?? -18);
  const [level,width]=ford||[32,220];
  const color=g.mission.id===29 ? 0x192a42 : p.fire ? 0x25435b : 0x2e7482;
  const uniforms={
    clock,
    mid:{value:level},
    breadth:{value:width*.5},
    lanes:{value:new THREE.Vector3(...(p.arena?[-10,-20,-30]:g.lanes))},
    plaza:{value:new THREE.Vector3(...posts)},
    riverColor:{value:new THREE.Color(color)},
  };
  const material=new THREE.ShaderMaterial({
    uniforms,transparent:!!ford,depthWrite:false,
    defines:ford?{SHALLOWS:1}:{},
    vertexShader:`
      varying vec2 river;
      void main() {
        vec4 positionWorld=modelMatrix*vec4(position,1.);
        river=positionWorld.xz;
        gl_Position=projectionMatrix*viewMatrix*positionWorld;
      }
    `,
    fragmentShader:`
      varying vec2 river;
      uniform vec3 lanes,plaza,riverColor;
      uniform float mid,breadth,clock;
      void main() {
        vec2 st=river;
        float surface=sin(st.x*.73+st.y*1.53-clock*1.53);
        float drift=sin(st.x*.37+st.y*.62+surface*.44-clock*.76);
        float shallow=1.;
        float opacity=1.;
        #ifdef SHALLOWS
          float edge=breadth-abs(st.y-mid)+.47*sin(st.x*.536)+drift*.35;
          float release=edge;
          for(int i=0;i<3;i++) {
            float nearRoad=abs(st.x-lanes[i])-2.27;
            float nearPost=length(st-vec2(lanes[i],plaza[i]))-4.4;
            release=min(release,min(nearRoad,nearPost));
          }
          if(release<.01)discard;
          shallow=1.-smoothstep(0.,1.52,release);
          opacity=(.738+.16*drift)*smoothstep(.0,.79,release);
        #else
          float d=max(abs(st.x-40.)-40.,abs(st.y-32.)-32.);
          shallow=1.-smoothstep(.0,2.25,min(d,8.46-d));
          if(d>8.22+.53*sin(st.y*.633+st.x*.715)) {
            gl_FragColor=vec4(vec3(.028,.063,.054)*(.92+.076*sin(st.x+st.y)),1.);
            #include <colorspace_fragment>
            return;
          }
        #endif
        float chop=sin(st.x*3.8+drift+clock*.623);
        float longWave=sin(st.y*9.73+st.x*1.12+surface*2.+clock+.73*chop);
        float shortWave=sin(st.y*14.21-st.x*.36+drift*4.5+clock*1.1-chop*.47);
        float ripple=smoothstep(1.55,2.,longWave+shortWave)*(.61+.34*chop);
        float foam=ripple*(.26+.33*shallow)+shallow*.068;
        vec3 tint=riverColor*(.81+.13*surface+.22*drift)+foam*vec3(.389,.752,.81);
        gl_FragColor=vec4(tint,opacity);
        #include <colorspace_fragment>
      }
    `,
  });
  const water=new THREE.Mesh(new THREE.PlaneGeometry(ford?80:260,width+2),material);
  water.position.set(40,ford?-.012:-.658,level);
  water.rotation.x=-Math.PI/2;
  water.name=ford?'floodplain':'river';
  water.renderOrder=-2;
  world.add(water);
}

function crossing(a,x,z,w,broken) {
  const planks=Math.ceil(w/.396);
  for(let j=0;j<planks;j++) {
    const offset=(j+.5)/planks-.5;
    const gap=broken && j%5===1;
    const wood=shade(0x976643,.93+.155*Math.sin(5.1*j+x));
    a.block(wood,x+(gap ? .232:0),-.19,z+w*offset,4.62-(gap ? .624:0),.181,w/planks-.023,0,.012);
  }
  for(const s of [-1,1]) {
    a.block(granite,x+s*2.288,-.315,z,.196,.325,w);
    const count=Math.max(4,Math.ceil(w/2));
    for(let j=0;j<=count;j++) {
      const u=x+s*2.283,v=z+w*(j/count-.5);
      const h=broken ? .176 : j===0||j===count ? .687:.268;
      a.drum(u,v,[[-.71,.139,iron],[h-.087,.136,oak],[h-.036,.157,brass],[h,.145,iron]],6);
    }
  }
}

export function riverbanks(world,g,p) {
  const clock={value:0}, a=new Stonework();
  channel(world,g,p,clock,null);
  if(p.ford)channel(world,g,p,clock,p.ford);
  for(const x of g.lanes) {
    crossing(a,x,68.39,8.8,false);
    crossing(a,x,-4.39,8.8,false);
    if(p.ford&&!p.arena)crossing(a,x,p.ford[0],p.ford[1]+.83,g.mission.id===3);
  }
  world.add(a.finish('river-crossings'));
  return time=>{clock.value=time;};
}
