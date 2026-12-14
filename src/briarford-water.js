// Paint shallow shelves from the actual shore. Pack distance and noise
// together so even the low tier gets moving water in a single surface pass.
import * as THREE from 'three';
import { TILE } from './config.js';
import { makeRNG } from './utils.js';

function riverField(map) {
  const n=map.size, data=new Uint8Array(n*n*4), rng=makeRNG(map.seed+4731);
  for(let z=0;z<n;z++) for(let x=0;x<n;x++) {
    let d2=16;
    for(let j=Math.max(0,z-3);j<=Math.min(n-1,z+3);j++) {
      for(let i=Math.max(0,x-3);i<=Math.min(n-1,x+3);i++) {
        if(map.tiles[j*n+i]!==TILE.WATER) d2=Math.min(d2,(x-i)**2+(z-j)**2);
      }
    }
    const k=(z*n+x)*4;
    data[k]=Math.sqrt(d2)*63.75;
    data[k+1]=rng()*255;
    data[k+2]=rng()*255;
    data[k+3]=rng()*255;
  }
  const field=new THREE.DataTexture(data,n,n);
  field.wrapS=field.wrapT=THREE.RepeatWrapping;
  field.magFilter=field.minFilter=THREE.LinearFilter;
  field.needsUpdate=true;
  return field;
}

const surface=/* glsl */`
  vec2 p=waterPoint;
  vec2 uv=clamp(p/fieldSize,.01,.99);
  float shelf=texture2D(riverField,uv).r;
  vec3 drift=texture2D(riverField,p*vec2(.009,.017)+tide*vec2(.0007,-.001)).gba;
  vec3 fleck=texture2D(riverField,p*vec2(.018,.067)+drift.r*.009+vec2(-.002,.001)*tide).gba;
  float depth=shelf+.15*(drift.b-.5)+.035*(fleck.r-.5);
  vec3 shallows=vec3(.067,.433,.359);
  vec3 current=vec3(.008,.174,.218);
  vec3 river=vec3(.014,.080,.168);
  vec3 water=mix(shallows,current,smoothstep(.21,.54,depth));
  water=mix(water,river,smoothstep(.38,1.0,depth));
  // Staggered brush strokes break up the reflected sky. The darker edge
  // beneath each line gives it a little relief without a normal map.
  float roll=p.y*7.+p.x*2.+tide*1.55+4.*drift.g+fleck.g;
  float crest=sin(roll);
  float lip=smoothstep(.16,.23,depth)*(1.-smoothstep(.22,.27,depth));
  float glitter=smoothstep(.53,.89,fleck.r)*smoothstep(.68,.97,crest);
  water*=.75+.32*drift.r+.18*fleck.b+.10*sin(roll-1.3);
  water+=vec3(.24,.38,.32)*(lip*fleck.g+glitter*.89);
  water+=vec3(.019,.049,.062)*smoothstep(.4,.68,drift.b);
  // Broken rings beneath the bronze outlet in the eastern pool.
  vec2 delta=p-vec2(45.36,50.17);
  if(dot(delta,delta)<1.) {
    float d=length(delta);
    float splash=smoothstep(.56,1.,sin(d*21.-tide*3.+fleck.r*.7));
    water+=vec3(.24,.38,.32)*splash*(1.-smoothstep(.17,.93,d))*smoothstep(.14,.56,fleck.g);
  }
  diffuseColor.rgb=water;
`;

export function briarfordWater(map) {
  const field=riverField(map), time={value:0};
  const motion=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const material=new THREE.MeshLambertMaterial({
    transparent:true,opacity:.94,depthWrite:false,
  });
  Object.assign(material.userData,{
    time,tiered:true,pbrRoughness:.26,pbrMetalness:.05,pbrEnv:.35,
  });
  material.addEventListener('dispose',()=>field.dispose());
  material.onBeforeCompile=shader=>{
    shader.uniforms.riverField={value:field};
    shader.uniforms.fieldSize={value:map.size};
    shader.uniforms.tide={ get value() { return motion?.matches ? 0 : time.value; } };
    shader.vertexShader='varying vec2 waterPoint;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\nwaterPoint=(modelMatrix*vec4(position,1.)).xz;');
    shader.fragmentShader=`
      varying vec2 waterPoint;
      uniform sampler2D riverField;
      uniform float fieldSize;
      uniform float tide;
    `+shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+surface);
  };
  material.customProgramCacheKey=()=> 'briarford-water';
  return material;
}
