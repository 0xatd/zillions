import { HEROES } from './heroes.js';
import { windup } from '../crown/scene-timing.js';

const TAU=2*Math.PI;
const gold='#ffcd52',aqua='#6cfff1',rose='#ff668b',cream='#fff6b0';
const motes={sniper:'#a7fc52',turtle:'#ffd570',danny:'#eb67ff',vesper:'#82fffd',
  axe:'#ff7f43',lina:'#ff5315',mage:'#72f5ff',boss:'#dd6aff',brute:'#ffa885'};
const clamp=f=>Math.min(1,Math.max(0,f));
const lerp=(a,b,f)=>a+(b-a)*f;
const plot=(x,y)=>({x,y});

function path(c,stroke,width,...points) {
  c.strokeStyle=stroke;c.lineWidth=width;
  c.beginPath();
  for(const p of points)c.lineTo(p.x,p.y);
  c.stroke();
}
function sparkle(c,p,r,tint) {
  const g=c.createRadialGradient(p.x,p.y,0,p.x,p.y,r);
  g.addColorStop(0,'#ffffdf');g.addColorStop(.151,tint);g.addColorStop(1,tint+'00');
  c.fillStyle=g;
  c.fillRect(p.x-r,p.y-r,r*2,r*2);
}
function burst(c,p,size,k,tint,n=8) {
  if(k<=0||k>=1)return;
  c.save();c.globalAlpha*=1-k;
  sparkle(c,p,size*(.61+.4*k),tint);
  for(let j=0;j<n;j++) {
    const dx=size*Math.cos(j*2.399),dy=size*Math.sin(j*2.399);
    const r=(.36+.64*(j*3%7)/7)*(1.33-Math.pow(1-k,2));
    const ray=d=>plot(p.x+dx*d,p.y+dy*d+.36*size*k*k);
    path(c,j%3?tint:cream,1.5+(j%4)*.53,ray(r),ray(r-.23*(1-k)));
  }
  c.restore();
}

// A narrow bright edge, broad translucent body and tapered tail give
// each swing a readable direction even at the widest camera.
function sweep(c,view,x,z,y,angle,radius,age,tint,span=2.44) {
  const extent=Math.min(1,age*3)*Math.min(1,(1-age)*2);
  if(extent<=0)return;
  const blade=(j,r)=>{
    const t=angle+span*(age*1.164-.222-(1-j)*.47*extent);
    return view.project(x+Math.sin(t)*r,z+Math.cos(t)*r,y+.151*Math.sin(t*2));
  };
  const rim=[];
  c.beginPath();
  for(let j=0;j<=16;j++) {
    const p=blade(j/16,radius);
    c.lineTo(p.x,p.y);rim.push(p);
  }
  for(let j=16;j>=0;j--) {
    const p=blade(j/16,radius*(1-j*.021*extent));
    c.lineTo(p.x,p.y);
  }
  c.fillStyle=tint+'98';c.fill();
  path(c,tint,view.pixels*.124*extent,...rim);
  path(c,cream,view.pixels*.053*extent,...rim.slice(6));
  sparkle(c,rim[16],.43*view.pixels*extent,tint);
}

function strike(c,view,e,age,tint) {
  const launch=windup(e.kind);
  if(age<launch*.74)return;
  const k=clamp((age-launch*.74)/.192);
  const r=Math.hypot(e.tx-e.x,e.tz-e.z);
  if(e.range>3) {
    const origin=e.kind==='boss'?3.94:e.kind==='base'?3.44:1.73;
    const arc=f=>view.project(lerp(e.x,e.tx,f),lerp(e.z,e.tz,f),lerp(origin,1.17,f)+Math.sin(f*Math.PI)*.62);
    const tip=arc(k),tail=arc(Math.max(0,k-.417));
    const mid=arc(Math.max(0,k-.179));
    path(c,tint+'61',8,tail,mid,tip);path(c,tint,3,tail,mid,tip);path(c,cream,1.51,mid,tip);
    sparkle(c,tip,e.kind==='boss'?27:14,tint);
    if(e.key==='sniper') {
      const t=Math.atan2(tip.y-mid.y,tip.x-mid.x);
      for(const s of [-1,1])path(c,cream,2,tip,plot(tip.x-8*Math.cos(t+s*.38),tip.y-8*Math.sin(t+s*.38)));
    }
  } else {
    const dir=Math.atan2(e.tx-e.x,e.tz-e.z);
    sweep(c,view,e.x,e.z,1.14,dir,Math.max(1.12,r),k,tint);
  }
  burst(c,view.project(e.tx,e.tz,1.13),view.pixels*.876,(age-.225)/.202,tint);
}

function arrowfall(c,view,e,k,tint) {
  for(let j=0;j<16;j++) {
    const f=clamp(k*1.56-(j%7)*.105);
    if(!f)continue;
    const r=e.r*Math.sqrt((j+.3)/16),x=e.tx+Math.sin(2.39*j)*r,z=e.tz+Math.cos(2.39*j)*r;
    const fall=v=>view.project(x-(1-v)*2,z-.66*(1-v),.26+5.41*(1-v));
    const tip=fall(f);
    c.globalAlpha=clamp((1-k)*4)*(f===1?.418:.907);
    path(c,tint,3.9,fall(f-.266),tip);
    path(c,cream,1.4,fall(f-.189),tip);
    sparkle(c,tip,10,tint);
  }
}

function spell(c,view,e,age,tint) {
  const k=clamp(age/.654),px=view.pixels;
  if(k>=1)return;
  const skill=HEROES[e.key]?.skills[e.slot];
  const leap=e.type==='dodge'||e.key==='sniper'&&e.slot===1||e.key==='lina'&&e.slot===2;
  const at=view.project(e.tx,e.tz,1.27);
  if(skill?.line||leap) {
    const n=e.key==='vesper'?4:3;
    const pathAt=(j,f)=>{
      const wave=(j-1)*Math.sin(f*Math.PI)*.317*Math.cos(f*8+k*9);
      return view.project(lerp(e.x,e.tx,f)+wave,lerp(e.z,e.tz,f),1.37+wave+Math.sin(f*Math.PI)*.37);
    };
    const head=clamp(k*2.73);
    for(let j=0;j<n;j++) {
      const ribbon=[];
      c.globalAlpha=1-k*k;
      const from=clamp(k*1.271-.314);
      for(let i=0;i<=16;i++)ribbon.push(pathAt(j,lerp(from,head,i/16)));
      path(c,tint+'4d',px*.25,...ribbon);
      path(c,j===1?cream:tint,j===1?2:4,...ribbon);
    }
    sparkle(c,pathAt(1,head),px*(1-k),tint);
    burst(c,at,px*1.56,(k-.347)/.653,tint,14);
    if(skill?.line)return;
  }
  if(e.key==='sniper'&&e.slot===0)arrowfall(c,view,e,k,tint);
  if(e.key==='lina'&&e.slot===3)return; // impact belongs to the one-second danger zone
  const radius=Math.max(1.34,e.r||0);
  c.globalAlpha=1-k*k;
  const arc=radius*(.37+.63*Math.sin(Math.min(1,k*1.87)*Math.PI*.5));
  const blades=e.slot===3||e.key==='axe'?4:2;
  for(let j=0;j<blades;j++)sweep(c,view,e.tx,e.tz,.408,j*TAU/blades,arc,k,tint,TAU*.76);
  burst(c,at,px*1.43,k,tint);
}

function eruption(c,view,zone,k,time) {
  const px=view.pixels;
  if(zone.kind==='danger') {
    if(zone.side!==2) {
      const to=view.project(zone.x+(1-k)*2.2,zone.z,1.19+9.37*(1-k));
      sparkle(c,to,px*(1.36+k),'#ff4a0c');
      sparkle(c,to,px*.676,'#ffdf21');
    } else {
      for(let j=0;j<9;j++) {
        const u=zone.r*Math.sin(TAU*j/9),v=zone.r*Math.cos(TAU*j/9);
        const at=h=>view.project(zone.x+u,zone.z+v,h);
        path(c,'#ff5688',1.8,at(0),at(.51+2.48*k));
        sparkle(c,at(.51+2.48*k),9,'#ff6046');
      }
    }
  } else if(zone.kind==='ward') {
    sparkle(c,view.project(zone.x,zone.z,.57),16,'#58abff');
  } else {
    const heal=zone.kind==='heal';
    const color=heal?aqua:zone.kind==='burn'?'#ff7622':'#a07cff';
    for(let j=0;j<16;j++) {
      const f=(time*.734+j*.417)%1;
      const r=zone.r*(.33+.631*(j%7)/7);
      const t=TAU*j/16+time*.194;
      const to=view.project(zone.x+r*Math.sin(t),zone.z+r*Math.cos(t),.22+1.53*f);
      c.globalAlpha=Math.sin(Math.PI*f)*.736;
      sparkle(c,to,px*(heal?.17:.268),color);
      if(heal) {
        path(c,aqua,2,plot(to.x-3,to.y),plot(to.x+3,to.y));
        path(c,aqua,2,plot(to.x,to.y-3),plot(to.x,to.y+3));
      }
    }
  }
}

// The ward's energy travels from each living mage into the Warden.
// Keep the tether at shoulder height so the hero's target ring stays clear.
function tethers(c,view,units,time) {
  const boss=units.find(u=>u.kind==='boss'&&u.warded);
  if(!boss)return;
  c.save();
  for(const u of units) {
    if(!u.hp||u.warden!==boss.id)continue;
    const point=(f,sign=0)=>{
      const arc=Math.sin(Math.PI*f);
      const wave=Math.sin(time*4.1-f*18)*arc*sign*.13;
      return view.project(lerp(u.x,boss.x,f)+wave,lerp(u.z,boss.z,f),lerp(1.72,3.68,f)+arc*.72+wave);
    };
    for(const s of [-1,1]) {
      const points=Array.from({length:33},(_,j)=>point(j/32,s));
      path(c,'#33155672',6,...points);
      path(c,s>0?'#eda6ff':'#ab57ff',1.9,...points);
    }
    c.globalCompositeOperation='lighter';
    for(let j=0;j<2;j++) {
      const p=point((time*.684+u.id*.123+j*.5)%1);
      sparkle(c,p,12,'#c642ff');
    }
    sparkle(c,point(0),17,'#a943f3');
    c.globalCompositeOperation='source-over';
  }
  c.restore();
}

const announce={level:'Level up',drop:'Dropped',pickup:'Key taken',bank:'Key banked',respawn:'Returned'};
export function effects(c,view,label) {
  let effects=[];
  const tells=new Map();
  return (g,h,events,units,time,calm,occupied)=>{
    const index=new Map([...units,...g.bases].map(u=>[u.id,u]));
    tethers(c,view,units,calm?0:time);
    for(const e of events) {
      const source=index.get(e.source);
      if(e.type==='hit'&&e.by!==h.id&&e.source!==h.id)continue;
      if(!['strike','cast','dodge','hit','heal','gold','ping','capture','slain','death','unlock','camp','warning'].includes(e.type)
        &&!announce[e.type])continue;
      if((e.type==='gold'||e.type==='heal')&&e.source!==h.id&&e.by!==h.id)continue;
      effects.push({...e,kind:e.kind||source?.kind,key:e.key||source?.key,range:source?.range,when:time});
    }
    effects=effects.filter(e=>time-e.when<1.14).slice(-112);
    for(const zone of g.zones) {
      if(zone.kind==='ward'&&zone.side!==h.side)continue;
      if(zone.kind==='danger'&&!tells.has(zone.id))tells.set(zone.id,{x:zone.x,z:zone.z,r:zone.r,end:zone.end});
      if(zone.start>g.time||!view.visible(zone.x,zone.z))continue;
      c.save();
      c.globalCompositeOperation='lighter';
      eruption(c,view,zone,clamp((g.time-zone.start)/(zone.end-zone.start)),calm?0:time);
      c.restore();
    }
    for(const [id,tell] of tells)if(g.time>=tell.end) {
      effects.push({...tell,type:'impact',when:time});
      tells.delete(id);
    }
    for(const e of effects) {
      const age=time-e.when;
      if(!view.visible(e.x,e.z)&&(!Number.isFinite(e.tx)||!view.visible(e.tx,e.tz)))continue;
      const tint=motes[e.key||e.kind]||(e.side===h.side?aqua:rose);
      const at=view.project(e.x,e.z,1.16),px=view.pixels;
      c.save();
      c.globalCompositeOperation='lighter';
      const flash=['impact','death','capture','slain','unlock','ping','camp','warning'].includes(e.type);
      if(e.type==='cast'||e.type==='dodge')spell(c,view,e,age,tint);
      if(e.type==='strike'&&age<.416)strike(c,view,e,age,tint);
      if(flash&&age<.61) {
        const r=e.r|| (e.type==='death'?1.53:3.31);
        burst(c,at,px*r,age/.61,e.type==='impact'?rose:e.type==='ping'?aqua:gold,calm?4:18);
      }
      c.restore();
      let text=announce[e.type],color=gold,dx=0;
      if(e.type==='pickup'&&e.kind==='treasure')text='Treasure taken';
      if(e.type==='hit') {text=Math.round(e.amount);color=e.source===h.id?rose:cream;dx=38;}
      if(e.type==='heal') {text='+'+e.amount;color=aqua;dx=-27;}
      if(e.type==='gold') {text='+'+e.amount+' gold';dx=57;}
      if(!text||age>1.045)continue;
      // Reserve a lane once. Reflowing numbers in flight causes visible
      // jumps when another hit lands or the target's bar moves away.
      const width=String(text).length*9+4;
      const x=at.x+dx;
      const y=at.y-px*.72-(calm?48:age*75);
      if(e.offset===undefined) {
        e.offset=0;
        for(let j=0;j<6;j++) {
          if(!occupied.some(b=>Math.abs(b.x-x)<(b.width+width)/2&&y-e.offset>b.top-11&&y-e.offset<b.bottom+11))break;
          e.offset+=19;
        }
      }
      occupied.push({x,width,top:y-e.offset-9,bottom:y-e.offset+9});
      c.save();c.globalAlpha=clamp((1.045-age)*3.5);
      label(c,text,x,y-e.offset,color,dx?17:19);
      c.restore();
    }
  };
}
