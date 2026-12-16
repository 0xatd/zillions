import * as THREE from 'three';
import { shade } from '../captains/sculpt.js';
import { Stonework, granite, oak, brass, iron, gold, cut, glass } from '../briarford-heraldry.js';

// A shallow ribbon crosses the walkable map. Reflections run underneath
// causeways and occupied sites, so terrain never suggests a false barrier.
function channel(world,g,p,clock,ford) {
  const posts=g.lanes.map((_,lane)=>
    g.structures.find(s=>s.kind==='post'&&s.lane===lane)?.z ?? -18);
  const [level,width]=ford||[32,220];
  const color=g.mission.id===29 ? 0x192a42 : p.fire ? 0x125660 : 0x12656c;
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
        float wash=0.;
        float glints=0.;
        float opacity=1.;
        #ifdef SHALLOWS
          float spindrift=sin(st.x*2.39+surface*3.1+st.y*.75-clock*.26);
          float edge=breadth-abs(st.y-mid)+.47*sin(st.x*.536)+drift*.35+spindrift*.155;
          float release=edge;
          for(int i=0;i<3;i++) {
            float nearRoad=abs(st.x-lanes[i])-2.27;
            float nearPost=length(st-vec2(lanes[i],plaza[i]))-4.4;
            release=min(release,min(nearRoad,nearPost));
            glints+=1.-smoothstep(.06,1.32,abs(nearRoad-.346+spindrift*.258));
          }
          if(release<.01)discard;
          shallow=1.-smoothstep(0.,1.52,release);
          opacity=(.88+.075*drift)*smoothstep(0.,.61,release);
          wash=1.-smoothstep(.041,.335,abs(release-.36));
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
        float speck=sin(st.x*7.73+st.y*5.88+surface*3.73+clock*.636);
        float longWave=sin(st.y*8.26+st.x*1.32+surface*2.76+clock+.94*chop);
        float shortWave=sin(st.y*22.21-st.x*.36+drift*4.5+clock*1.1-chop*.69+speck*.52);
        float breeze=sin(st.x*2.442+drift*6.48-clock*.541+speck*.43);
        float glimmer=longWave+shortWave*.694+.41*speck+.362*breeze;
        float ripple=smoothstep(1.24,1.94,glimmer)*(.637+.28*chop);
        float foam=ripple*(.36+.46*shallow)+shallow*.091+wash*(.137+.061*glimmer);
        float pool=smoothstep(-1.,1.1,drift+surface*.57+.14*longWave+.09*speck);
        vec3 tint=mix(riverColor*.53,vec3(.038,.223,.226),pool);
        tint+=foam*vec3(.338,.743,.691);
        tint+=vec3(.062,.121,.138)*smoothstep(.51,1.,shortWave)*smoothstep(-.36,1.,speck);
        tint+=vec3(.052,.082,.123)*smoothstep(.41,1.87,glimmer);
        tint+=glints*vec3(.88,.385,.082)*(.06+.4*smoothstep(.9,1.9,glimmer));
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
    const wood=shade(0x855532,.74+.26*Math.sin(5.1*j+x));
    a.block(wood,x+(gap ? .232:0),-.19,z+w*offset,4.62-(gap ? .624:0),.181,w/planks-.023,0,.012);
  }
  for(const s of [-1,1]) {
    a.block(granite,x+s*2.288,-.315,z,.196,.325,w);
    for(let j=0;j<planks;j+=2) {
      a.block(j%3?cut:granite,x+s*2.212,-.057,z+w*((j+.5)/planks-.5),.282,.168,2*w/planks-.021);
    }
    const count=Math.max(4,Math.ceil(w/2));
    for(let j=0;j<=count;j++) {
      const u=x+s*2.283,v=z+w*(j/count-.5);
      const h=broken ? .176 : j===0||j===count ? .687:.268;
      a.drum(u,v,[[-.71,.157,iron],[h-.087,.156,oak],[h-.036,.181,brass],[h,.158,iron]],6);
      if(!broken&&(j===0||j===count)) {
        a.course(u,v,.271,.271,.061,[[-.38,.074,iron],[.18,.067,granite],[.35,0,cut],
          [.819,-.04,granite],[.901,.056,cut],[.957,.024,brass]]);
        a.drum(u,v,[[.955,.127,iron],[1.057,.183,brass],[1.309,.183,glass],
          [1.33,.195,gold],[1.379,.243,iron],[1.56,.081,brass],[1.704,.033,gold]],6);
      }
      if(j<count&&!broken) {
        const step=w/count, low=j===0||j===count-1?.126:.184;
        a.tube(oak,[[u,h-.078,v,.038],[u+s*.071,low,v+step*.54,.043],
          [u,j===count-1?.587:.193,v+step,.038]],4);
      }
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
