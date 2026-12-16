import * as THREE from 'three';
import { HEROES } from './heroes.js';

// One ground decal draw. Scale is the actual simulation radius, including
// the concealing mist. Screen derivatives keep boundary lines hair-thin
// at close zoom but visible at the widest camera.
const vertexShader=`
  attribute vec4 decal;
  varying vec4 ink;
  varying vec2 p;
  varying vec3 tint;
  void main() {
    ink=decal;
    tint=instanceColor;
    p=uv*2.-1.;
    gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
  }
`;
const fragmentShader=`
  uniform float time;
  varying vec2 p;
  varying vec3 tint;
  varying vec4 ink;
  void main() {
    float r=length(p),angle=atan(p.x,p.y+.0001);
    float px=clamp(fwidth(r),.001,.09);
    float line=1.-smoothstep(.95*px,2.4*px,1.-r);
    if(r>1.)discard;
    float shape=ink.x,progress=ink.y,opacity=ink.z,shade=0.;
    vec3 color=tint;
    if(shape<.5){
      shade=.96*(1.-r*r)*(1.-r*r);
    } else if(shape<1.5){
      vec2 u=p*4.+ink.w;
      float ripple=sin(u.x*1.92+cos(u.y*1.36-time*.86))+
        cos(u.y*1.63+sin(2.38*u.x+time*.47))+.39*sin(2.16*(u.y-u.x)+time*.68);
      float clouds=smoothstep(-2.,2.,ripple);
      color=mix(vec3(.011,.014,.066),tint,clouds*clouds*.62);
      float dashes=step(-.41,cos(angle*33.))*line;
      color+=dashes*tint;
      shade=.336+.271*clouds+dashes*.34;
    } else if(shape<2.5){
      float darts=pow(.5+.5*cos(angle*4.),36.);
      float ring=abs(.875-r);
      float rim=abs(.739-r+.043*darts);
      if(progress>.5)ring=min(ring,rim+.009);
      shade=1.-smoothstep(px*1.42,px*2.32,ring);
      color=mix(tint,vec3(.006,.008,.027),smoothstep(px*.56,px*1.28,ring));
    } else if(shape<3.5){
      float tooth=pow(.5+.5*cos(angle*28.),5.);
      float teeth=smoothstep(.965-px,.97+px,r+.107*tooth);
      float clock=1.-smoothstep(0.,px*2.21,abs(progress-r));
      color=mix(tint,vec3(1.,.653,.176),.71*clock+.47*teeth);
      shade=.235+.19*step(r,progress)+.46*clock+.69*line+.38*teeth;
    } else if(shape>4.5) {
      // Stone dims while a camp rests. Its last fifteen seconds fill a
      // gold dial clockwise, distinct from the toothed damage telegraph.
      float dial=fract(angle/6.2831853+1.);
      float track=smoothstep(.821,.871,r)*(1.-smoothstep(.936,.956,r));
      float stroke=smoothstep(.961,.985,r);
      if(shape>5.5) {
        color=mix(vec3(.013,.009,.043),tint,step(dial,progress)*track+.087*stroke);
        shade=.542+.373*track+.16*stroke;
      } else {
        shade=step(dial,progress)*track*.907;
      }
    } else {
      float edge=pow(r,6.);
      float dashes=pow(.5+.5*cos(angle*14.+time*.766),9.);
      float dots=smoothstep(.875,.941,r)*dashes;
      float crown=1.-smoothstep(.5*px,1.5*px,abs(.94-r));
      shade=.072+.193*edge+.68*line+.34*dots+progress*.427*crown;
      color+=tint*dots*1.46;
    }
    gl_FragColor=vec4(color,opacity*clamp(shade,0.,1.));
    #include <colorspace_fragment>
  }
`;

export const colors=[0x52ffdf,0xff4778,0xffca61];

export function markers(world,visible) {
  const max=256,tint=new THREE.Color(),matrix=new THREE.Matrix4();
  const clock={value:0};
  const material=new THREE.ShaderMaterial({uniforms:{time:clock},vertexShader,fragmentShader,
    transparent:true,depthWrite:false});
  const geom=new THREE.PlaneGeometry(2,2).rotateX(-Math.PI/2);
  const decal=new THREE.InstancedBufferAttribute(new Float32Array(max*4),4);
  geom.setAttribute('decal',decal);
  const batch=new THREE.InstancedMesh(geom,material,max);
  batch.name='underkeep-ground';
  batch.frustumCulled=false;
  world.add(batch);
  let n;
  function disc(u,r,color,kind,progress=0,opacity=1) {
    if(n>=max||r<=0||!visible(u.x,u.z))return;
    batch.setMatrixAt(n,matrix.makeScale(r,1,r).setPosition(u.x,.017,u.z));
    batch.setColorAt(n,tint.setHex(color));
    decal.setXYZW(n++,kind,progress,opacity,u.x+u.z);
  }
  return (api,g,h,units,actors,time)=>{
    n=0;
    clock.value=time;
    for(const b of g.brush)disc(b,b.r,0x20d1cf,1);
    for(const b of g.bases)disc(b,b.r,colors[b.side],4,1);
    for(const p of g.shrines) {
      disc(p,p.r,p.side<0?0xce9eff:colors[p.side],4);
      if(p.claimant>=0&&p.progress>0)disc(p,p.r,colors[p.claimant],5,p.progress);
    }
    for(const camp of g.camps) {
      const key=camp.kind==='key';
      const ready=key&&Math.min(...g.bank)<3;
      if(!camp.alive)disc(camp,3.84,colors[2],6,ready?1-camp.respawn/15:0);
      else if(ready)disc(camp,3.81,colors[2],4,1,.91);
    }
    disc(g.vault,g.vault.r,g.vault.open?0xff8025:0xffca51,4,1,g.vault.defeated?.21:.673);
    for(const d of g.drops)disc(d,1.06,0xffcc3e,4,1);
    for(const zone of g.zones) {
      if(zone.end<=g.time||zone.start>g.time)continue;
      const warn=zone.side!==h.side&&(zone.kind==='danger'||zone.kind==='burn');
      if(zone.kind==='ward'&&zone.side!==h.side)continue;
      const color=warn?(zone.kind==='burn'?0xff7830:0xff2e41):zone.kind==='heal'?0x64ff93:0x6fcaff;
      disc(zone,zone.r,color,warn?3:4,(g.time-zone.start)/(zone.end-zone.start),zone.kind==='ward'?.24:1);
    }
    for(const u of units) {
      if(!u.hp)continue;
      const point=actors.get(u.id).node.position;
      const hero=u.kind==='hero',r=Math.max(hero?1.39:.87,u.radius*1.73);
      disc(point,r,0x090819,0);
      const me=u.id===h.id,target=api.hover===u.id||h.target===u.id;
      const tint=me?0xffdd56:target?(h.target===u.id?0xff563d:0xffbd55):u.warden||u.warded?0xc66eff:u.side===2?colors[2]:u.side===h.side?colors[0]:colors[1];
      if(hero||target||u.warden||u.kind==='boss')disc(point,r*.923,tint,2,me||target?1:0);
    }
    if(api.aim) {
      const {aim}=api;
      if(aim.range)disc(h,aim.range,0x87d2ff,4,0,.58);
      if(!HEROES[h.key].skills[aim.slot]?.line)disc(aim,aim.radius,aim.valid===false?0xff5853:0x6dffc9,4,1);
    }
    batch.count=n;
    decal.needsUpdate=batch.instanceMatrix.needsUpdate=batch.instanceColor.needsUpdate=true;
  };
}
