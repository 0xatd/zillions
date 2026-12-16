import * as THREE from 'three';
import { DECK_WIDTH, riverGate } from './river.js';
import { shade } from '../captains/sculpt.js';
import { Stonework } from '../briarford-heraldry.js';
import { ink, rock, chalk, copper, gold, deep, sea, flash } from './scene-env-spires.js';

// Keep the animated edge inside the river cells. Reflections run beneath
// the three decks and stop at the edge of each bank.
function channel(world,g,p,clock,ford) {
  const posts=g.lanes.map((_,lane)=>
    g.structures.find(s=>s.kind==='post'&&s.lane===lane)?.z ?? -18);
  const [level,width]=ford||[32,220];
  const color=g.mission.id===29 ? 0x192a42 : p.fire ? 0x123968 : 0x155789;
  const gate=riverGate(g.mission);
  const uniforms={
    clock,
    mid:{value:level},
    breadth:{value:width*.5-(gate ? .27 : 0)},
    bankMotion:{value:gate ? .27 : 1},
    deck:{value:DECK_WIDTH/2},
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
      uniform float mid,breadth,clock,bankMotion,deck;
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
          float ripple=.47*sin(st.x*.536)+drift*.35+spindrift*.155;
          float edge=breadth-abs(st.y-mid)+bankMotion*ripple;
          float release=edge;
          for(int i=0;i<3;i++) {
            float nearRoad=abs(st.x-lanes[i])-deck;
            float nearPost=length(st-vec2(lanes[i],plaza[i]))-4.4;
            release=min(release,min(nearRoad,nearPost));
            glints+=1.-smoothstep(.06,1.32,abs(nearRoad-.346+spindrift*.258));
          }
          if(release<.01)discard;
          shallow=1.-smoothstep(0.,1.52,release);
          opacity=(.947+.041*drift)*smoothstep(0.,.451,release);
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
        // Wide, bent strips of light in the current. Group reflections
        // in broad shapes and keep the sparkling lip close to the bank.
        float chop=sin(st.x*1.21+drift+clock*.623);
        float longWave=sin(st.y*4.97+st.x*.657+surface*1.62+clock*.93+.711*chop);
        float shortWave=sin(st.y*13.1-st.x*.28+drift*2.49+clock*1.1-chop*.97);
        float breeze=sin(st.x*2.27+drift*4.8-clock*.615);
        float glimmer=longWave+.491*shortWave+.48*breeze;
        float flicker=smoothstep(1.29,1.72,glimmer)*(.58+.414*chop);
        float crest=wash*(.242+.117*glimmer)*smoothstep(-1.1,.361,.4*chop+.6*breeze);
        float pool=smoothstep(-1.1,1.38,drift+.68*surface+.161*longWave);
        vec3 tint=mix(riverColor,vec3(.009,.347,.483),pool);
        tint+=vec3(.004,.087,.098)*smoothstep(.13,.38,longWave)*pool;
        tint+=vec3(.041,.361,.278)*shallow;
        tint+=vec3(.274,.713,.738)*(crest+flicker*(.669+.42*shallow));
        tint+=vec3(.061,.147,.238)*smoothstep(.721,.916,shortWave)*smoothstep(.42,.934,breeze);
        tint+=glints*vec3(.948,.496,.092)*(.073+.472*smoothstep(.74,1.38,glimmer));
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
  const planks=Math.ceil(w/.694);
  for(let j=0;j<planks;j++) {
    const offset=(j+.5)/planks-.5;
    const gap=broken && j%5===1;
    const wood=shade(0xae5e37,.871+.204*Math.sin(5.1*j+x));
    // Block heights start at the base. Leave the deck below the ground marks.
    a.block(wood,x+(gap?.232:0),-.263,z+w*offset,DECK_WIDTH+.18-(gap?.624:0),.252,w/planks-.021,0,.063);
  }
  for(const s of [-1,1]) {
    a.block(ink,x+s*2.306,-.371,z,.356,.412,w);
    for(let j=0;j<planks;j+=2) {
      const span=Math.min(2,planks-j);
      a.block(j%3?rock:chalk,x+s*2.257,-.096,z+w*((j+span*.5)/planks-.5),
        .35,.262,span*w/planks-.037,0,.081);
    }
    const count=Math.max(3,Math.ceil(w/2.478));
    for(let j=0;j<=count;j++) {
      const u=x+s*2.349,v=z+w*(j/count-.5);
      const end=j===0||j===count;
      const h=broken?.177:end?.871:.391;
      a.drum(u,v,[[-.67,.196,ink],[h-.136,.193,deep],[h-.074,.219,copper],[h,.216,gold]],6);
      if(!broken&&end) {
        a.course(u,v,.368,.367,.141,[[-.348,.084,ink],[.17,.092,rock],[.319,.046,chalk],
          [.417,.019,copper],[.497,.029,gold],[.746,-.033,rock],[.869,.058,deep],[.976,.06,gold]]);
        a.drum(u,v,[[.974,.243,copper],[1.091,.31,gold],[1.347,.264,flash],
          [1.389,.341,deep],[1.45,.354,sea],[1.626,.189,deep],[1.797,.084,gold]],6);
      }
      if(j<count&&!broken) {
        const step=w/count;
        a.tube(copper,[[u,h-.116,v,.077],[u+s*.159,.201,v+step*.526,.075],
          [u,j===count-1?.754:.282,v+step,.081]],5);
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
