import * as THREE from 'three';

// Draw contact shade, spell boundaries and selection rings in that order
// as a single batch under the actors. In particular, several overlapping
// warning discs must never bury the player in the middle of a boss fight.
const vertexShader=`
attribute vec3 mark;
varying vec3 signal;
varying vec3 pigment;
varying vec2 local;
void main() {
  signal=mark;
  pigment=instanceColor;
  local=uv*2.-1.;
  gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
}`;

const fragmentShader=`
varying vec3 signal;
varying vec3 pigment;
varying vec2 local;
void main() {
  float radius=length(local);
  float pixel=clamp(fwidth(radius),.002,.082);
  if(radius>1.)discard;
  float kind=signal.x;
  float sweep=signal.y;
  float alpha;
  vec3 color=pigment;
  if(kind<.5) {
    float falloff=1.-radius*radius;
    alpha=.85*falloff*falloff;
  } else if(kind<1.5) {
    float angle=atan(local.y,local.x+.0001);
    float notch=pow(max(0.,cos(angle*4.)),28.);
    float stroke=abs(radius-.895);
    float inlay=abs(radius-.744)-.035*notch;
    if(sweep>.5)stroke=min(stroke,inlay+.007);
    float dark=smoothstep(pixel*.53,pixel*1.44,stroke);
    color=mix(color,vec3(.008,.012,.019),dark);
    alpha=1.-smoothstep(pixel*1.48,pixel*2.35,stroke);
    if(sweep>.5)alpha=max(alpha,.33*smoothstep(.54,.84,radius)*(1.-smoothstep(.87,.99,radius)));
  } else {
    float line=1.-smoothstep(pixel,2.64*pixel,1.-radius);
    float edge=smoothstep(.78,1.,radius);
    float clock=1.-smoothstep(.21*pixel,1.89*pixel,abs(sweep-radius));
    float arc=atan(local.y,local.x+.0001);
    // A toothed boundary distinguishes a hostile spell even in grayscale.
    if(kind<2.5) {
      float teeth=pow(.5+.5*cos(arc*24.),5.);
      float spike=smoothstep(.942-pixel,.945+pixel,radius+teeth*.094);
      float heat=clamp(.75*clock+.56*spike+.16*edge,0.,1.);
      color=mix(color,vec3(1.,.56,.141),heat);
      alpha=.247+.125*step(radius,sweep)+.44*line+.219*edge+.46*clock+.273*spike;
    } else {
      float coil=radius+.026*sin(arc*10.);
      float braid=1.-smoothstep(.973*pixel,.017+pixel,abs(coil-.941));
      float shoot=pow(.5+.5*cos(arc*19.+radius*4.),14.)*smoothstep(.73,.876,radius);
      color=mix(color,vec3(.451,1.,.14),.37*edge+shoot*.51);
      alpha=.113+.16*edge+.41*line+.41*shoot+.41*braid;
    }
  }
  gl_FragColor=vec4(color,clamp(alpha,0.,1.)*signal.z);
  #include <colorspace_fragment>
}`;

export function groundMarks(world) {
  const capacity=256;
  const stamp=new THREE.Matrix4(), color=new THREE.Color();
  const geometry=new THREE.PlaneGeometry(2,2).rotateX(-Math.PI/2);
  const mark=new THREE.InstancedBufferAttribute(new Float32Array(capacity*3),3);
  geometry.setAttribute('mark',mark);
  const material=new THREE.ShaderMaterial({vertexShader,fragmentShader,depthWrite:false,transparent:true});
  const batch=new THREE.InstancedMesh(geometry,material,capacity);
  batch.name='ground-marks';
  batch.frustumCulled=false;
  batch.setColorAt(0,color);
  world.add(batch);
  let n;
  function add(u,w,d,tint,kind=0,progress=0,fade=1) {
    if(n>=capacity)return;
    batch.setMatrixAt(n,stamp.makeScale(w,1,d).setPosition(u.x,.014,u.z));
    batch.setColorAt(n,color.setHex(tint));
    mark.setXYZ(n++,kind,progress,fade);
  }
  return (g,visible,hover)=>{
    n=0;
    for(const u of g.units) {
      if((u.side===1&&u.hidden)||!visible(u.x,u.z))continue;
      const s=u.kind==='hero'||u.kind==='companion'?1.39:u.kind==='wagon'?1.65:Math.max(.83,u.radius*1.71);
      add(u,s,s*.87,0x100e1e);
    }
    for(const zone of g.zones) {
      const left=zone.until-g.time;
      if(zone.side===1) {
        const duration=zone.kind==='boss'?1.65:zone.kind==='fire'?1.4:zone.kind==='bell'?1.7:1.3;
        add(zone,zone.r,zone.r,0xff3523,2,Math.max(0,1-left/duration));
      } else if(zone.kind!=='bloom') {
        add(zone,zone.r,zone.r,g.powers?.includes('frost')?0x88eaff:0x55bc3c,3,0,Math.min(1,left*3.5));
      }
    }
    for(const u of g.units) {
      if(!u.hp||(u.side===1&&u.hidden)||!visible(u.x,u.z))continue;
      const hero=u.id===g.hero.id, target=u.id===hover||u.id===g.hero.target;
      if(hero||target||u.kind==='companion'||u.kind==='boss'||u.kind==='champion'||u.wardFor) {
        const r=(u.radius+.21)*1.108;
        const foe=u.id===g.hero.target?0xff563d:u.id===hover?0xffbd55:u.wardFor?0xff9844:0xff634b;
        add(u,r,r,hero?0xffd372:u.side?foe:0x75ffda,1,hero?1:0);
      }
    }
    batch.count=n;
    mark.needsUpdate=batch.instanceMatrix.needsUpdate=batch.instanceColor.needsUpdate=true;
  };
}
