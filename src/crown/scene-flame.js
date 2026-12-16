import * as THREE from 'three';

// One batch of camera-facing plumes rooted at the fire bowls. Keeping
// their depth lets a crossing archer pass in front of a distant flame.
const vertexShader=`
attribute vec4 lamp;
varying vec2 wick;
varying vec3 variation;
void main() {
  wick=vec2(uv.x*2.-1.,uv.y*1.14-.14);
  variation=lamp.yzw;
  vec4 at=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
  #ifdef HALO
    wick=uv*2.-1.;
    at.xy+=lamp.x*(wick*2.16+vec2(0.,.17));
  #else
    at.xy+=wick*lamp.x*vec2(.65+.46*lamp.y,1.39+.70*lamp.y);
  #endif
  gl_Position=projectionMatrix*at;
}`;

const fragmentShader=`
uniform float clock;
uniform vec3 ember;
varying vec2 wick;
varying vec3 variation;
float hash(vec2 point) {
  vec3 p=fract(point.xyx*vec3(.1031,.1030,.0973));
  p+=dot(p,p.yzx+33.33);
  return fract((p.x+p.y)*p.z);
}
float cloud(vec2 p) {
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
             mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
}
void main() {
  float time=clock*2.73+variation.y;
  float y=max(0.,wick.y);
  float drift=y*(.1+.32*variation.x+.23*sin(5.*y-time));
  vec2 p=vec2(wick.x+drift,y);
  vec2 flow=vec2(p.x*3.8+variation.y,y*2.29-time);
  float shape=cloud(flow);
  float rough=cloud(flow*2.47+vec2(0.,time*.41));
  float heat=1.11-1.34*length(p*vec2(1.11,1.13))
    +.91*(shape-.5)+.54*(rough-.5)+.28*(cloud(flow*4.7)-.5);
  heat*=smoothstep(-.13,.035,wick.y);
  float alpha=smoothstep(.105,.31,heat)*(1.-smoothstep(.81,1.,abs(wick.x)));
  vec3 pigment=mix(ember,vec3(1.,.93,.42),smoothstep(.24,.79,heat));
  pigment=mix(pigment,vec3(1.,1.,.9),smoothstep(.69,.92,heat));
  gl_FragColor=vec4(pigment,alpha*variation.z);
  #include <colorspace_fragment>
}`;

// A separate depth-tested additive pass stops glare from lighting up
// the face of a character standing between the lamp and the camera.
const glowShader=`
uniform float clock;
uniform vec3 ember;
varying vec2 wick;
varying vec3 variation;
void main() {
  float falloff=max(0.,1.-length(wick));
  float heat=falloff*falloff*(.38+.74*falloff);
  float flicker=.82+.095*sin(7.*clock+variation.y);
  gl_FragColor=vec4(ember+vec3(.085,.18,.035)*heat,heat*flicker*variation.z);
  #include <colorspace_fragment>
}`;

// Keep the cutaway in front of Fen clear across camera sizes. Fade the
// full column from wick to tip as a unit, including the smoke overlay.
export function plumeOpacity(dx,dy,size,smoke) {
  const height=(smoke?2.16:1.08)*size;
  const y=dy-Math.max(0,Math.min(dy,height));
  const gap=Math.hypot(dx,y*.83);
  return .035+.965*THREE.MathUtils.smoothstep(gap,.79+.46*size,1.61+size);
}

export function flames(world,lights,palette) {
  const uniforms={clock:{value:0},ember:{value:new THREE.Color(palette.ghost?palette.accent:0xff4204)}};
  const geo=new THREE.PlaneGeometry();
  const lamps=new THREE.InstancedBufferAttribute(new Float32Array(lights.length*4),4);
  geo.setAttribute('lamp',lamps);
  const material=new THREE.ShaderMaterial({vertexShader,fragmentShader,uniforms,transparent:true,depthWrite:false});
  const fire=new THREE.InstancedMesh(geo,material,lights.length);
  const pos=new THREE.Matrix4();
  const halo=new THREE.InstancedMesh(geo,new THREE.ShaderMaterial({
    uniforms,vertexShader,fragmentShader:glowShader,defines:{HALO:1},
    blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,
  }),lights.length);
  halo.instanceMatrix=fire.instanceMatrix;
  halo.renderOrder=1;
  fire.frustumCulled=halo.frustumCulled=false;
  world.add(fire,halo);
  return (seconds,view,hero)=>{
    const head=hero.hp>0?view.project(hero.x,hero.z,1.48):null;
    uniforms.clock.value=seconds;
    let n=0;
    for(const source of lights) {
      const {x,y,z,size,smoke}=source;
      if(source.off||!view.visible(x,z))continue;
      source.opacity=1;
      if(head) {
        const at=view.project(x,z,y);
        source.opacity=plumeOpacity((at.x-head.x)/view.pixels,(at.y-head.y)/view.pixels,size,smoke);
      }
      fire.setMatrixAt(n,pos.makeTranslation(x,y,z));
      lamps.setXYZW(n++,size,smoke?1:0,x+z*4,source.opacity);
    }
    halo.count=fire.count=n;
    halo.visible=fire.visible=n>0;
    if(n)lamps.needsUpdate=fire.instanceMatrix.needsUpdate=true;
  };
}
