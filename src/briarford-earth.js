// The three approach roads are narrow at the shoulder and open up around
// each muster point. Paint their wear, shade and moisture into a single
// field. The underlying cells, heights, movement and fog are untouched.
import * as THREE from 'three';
import { TILE } from './config.js';
import { makeRNG } from './utils.js';

const distance=(x,z)=>Math.sqrt(x*x+z*z);
const saturate=v=>Math.max(0,Math.min(1,v));

function wear(x,z,width) {
  const edge=Math.min(x,width-x), mid=width*.5;
  const dx=mid-edge, dz=Math.abs(z-40.5);
  const flank=Math.abs(dz-(edge-16.5)*.85)*.76;
  // The center and flank roads share the first few paving stones. Both
  // roads broaden into a fan as they enter their respective courts.
  const road=Math.min(
    Math.max(dz-2.04,10.5-edge),
    Math.max(flank-1.45,17-edge,edge-36.6),
    Math.max(dx-1.58,dz-17),
    Math.sqrt(dx**2+Math.min(dz,Math.abs(dz-17))**2)-4.85,
  );
  const district=Math.min(
    distance(edge-10.5,dz)-4.78,
    distance(edge-16.9,dz-3.58)-1.88,
    distance(edge-12,dz-6.5)-1.91,
    Math.max(Math.abs(edge-12)-.95,dz-6.5),
    Math.max(Math.abs((edge-13.5)*.55+(dz-6.15)*.835)-.73,13.05-edge,edge-16.7),
  );
  return saturate(.5-Math.min(road,district)*.38);
}

// Stamp each obstacle once. Precompute a 7x7-tile fringe, half a tile
// per texel. The displaced soft shadow points away from the sun.
function margins(map,data,n) {
  const shade=[], wet=[];
  for(let j=-6;j<8;j++) for(let i=-6;i<8;i++) {
    const x=(i-.5)*.5, z=(j-.5)*.5;
    const root=x*x+z*z, cast=(x-.67)**2+(z+.45)**2;
    shade.push(145*saturate(1-root*.43)+110*saturate(1-cast*.112));
    wet.push(255*saturate(1-Math.sqrt(root)/3));
  }
  for(let z=0;z<map.size;z++) for(let x=0;x<map.size;x++) {
    const tile=map.tiles[z*map.size+x];
    const water=tile===TILE.WATER;
    if(!water && tile!==TILE.FOREST && tile!==TILE.MOUNTAIN) continue;
    const stamp=water ? wet : shade;
    for(let j=Math.max(0,z*2-6);j<Math.min(n,z*2+8);j++) {
      const start=Math.max(0,x*2-6);
      let f=(j-2*z+6)*14+start-2*x+6;
      let k=(j*n+start)*4+(water ? 2 : 1);
      for(let i=start;i<Math.min(n,x*2+8);i++,k+=4,f++) {
        data[k]=Math.max(data[k],stamp[f]);
      }
    }
  }
}

function valleyField(map) {
  const n=map.size*2, data=new Uint8Array(n*n*4);
  const rng=makeRNG(397*map.seed);
  margins(map,data,n);
  for(let j=0;j<n;j++) for(let i=0;i<n;i++) {
    const k=(j*n+i)*4;
    data[k]=255*wear((i+.5)*.5,(j+.5)*.5,map.size);
    data[k+3]=255*rng();
  }
  const field=new THREE.DataTexture(data,n,n);
  field.magFilter=THREE.LinearFilter;
  field.minFilter=THREE.LinearMipmapLinearFilter;
  field.generateMipmaps=true;
  field.wrapS=field.wrapT=THREE.RepeatWrapping;
  field.needsUpdate=true;
  return field;
}

const pigment=/* glsl */`
  vec2 p=fieldPoint;
  vec2 q=mat2(.81,.59,-.59,.81)*p;
  float light=grain(q*.11+vec2(.25,.99));
  float tuft=grain(p*.39+vec2(.04,.46));
  float brush=grain((q+tuft*.5)*vec2(1.26,2.46));
  float speck=grain(p*5.27+light*.21);
  float blade=grain((q+vec2(.93,-.51)*light+vec2(.44,.31)*tuft)*vec2(11.5,6.8));
  float cut=smoothstep(.40,.61,blade);
  float fleck=smoothstep(.64,.78,speck);
  float broken=tuft*.54+brush*.22+speck*.24-.5;
  vec2 drift=vec2(tuft-.5,brush-.5);
  vec3 guide=texture2D(valley,(p+.47*drift)/fieldSize).rgb;
  float road=guide.r+broken*.46;
  float edge=smoothstep(.424,.528,road);
  float runs=smoothstep(.63,.76,road);
  float wet=guide.b+broken*.38;
  float north=1.-smoothstep(26.,43.,p.y);
  float sun=light*.32+tuft*.34+brush*.26+cut*.08;
  vec3 low=mix(vec3(.046,.157,.091),vec3(.078,.137,.091),north);
  vec3 high=mix(vec3(.188,.377,.096),vec3(.265,.409,.115),north);
  vec3 grass=mix(low,high,smoothstep(.20,.81,sun));
  // Dry seed heads catch the sun in distinct pockets, with damp grass
  // and a thin strip of river silt on the very edge of the water.
  grass+=vec3(.043,.027,.008)*smoothstep(.61,.73,sun);
  grass+=vec3(.012,.022,-.008)*smoothstep(.40,.47,brush);
  grass+=vec3(.128,.129,.023)*smoothstep(.53,.74,sun)*fleck*cut;
  grass=mix(grass,vec3(.032,.165,.122),smoothstep(.22,.61,wet)*.75);
  vec3 soil=mix(vec3(.252,.16,.088),vec3(.39,.242,.134),runs);
  soil=mix(soil,vec3(.268,.226,.191),north*.35);
  soil*=.85+light*.24+tuft*.12;
  vec3 ground=mix(grass,soil,edge);
  ground=mix(ground,vec3(.247,.195,.129),smoothstep(.51,.74,wet));
  ground=mix(ground,vec3(.048,.081,.075),smoothstep(.68,.92,wet));
  // Small chips of gravel collect on the worn verge.
  float verge=1.-smoothstep(.08,.26,abs(road-.57));
  ground=mix(ground,vec3(.416,.351,.247),verge*fleck*cut*.63);
  float dapple=guide.g*(.92+.15*brush);
  ground=mix(ground,vec3(.022,.046,.055),dapple*.83);
  ground*=.805+speck*.18+brush*.13+blade*.08;
  diffuseColor.rgb=ground;
`;

export function briarfordEarth(map) {
  const field=valleyField(map), material=new THREE.MeshLambertMaterial();
  Object.assign(material.userData,{tiered:true,pbrRoughness:.96,pbrMetalness:0,pbrEnv:.27});
  material.addEventListener('dispose',()=>field.dispose());
  material.onBeforeCompile=shader=>{
    shader.uniforms.valley={value:field};
    shader.uniforms.fieldSize={value:map.size};
    shader.vertexShader='varying vec2 fieldPoint;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\nfieldPoint=(modelMatrix*vec4(position,1.)).xz;');
    shader.fragmentShader=`
      varying vec2 fieldPoint;
      uniform sampler2D valley;
      uniform float fieldSize;
      float grain(vec2 p) { return texture2D(valley,p/(fieldSize*2.)).a; }
    `+shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+pigment);
  };
  material.customProgramCacheKey=()=>'briarford-earth';
  return material;
}
