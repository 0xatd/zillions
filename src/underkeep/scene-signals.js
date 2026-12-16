import { brackets, cadence, healthBars } from '../crown/scene-target.js';
import { markers } from './scene-marks.js';
import { effects } from './scene-effects.js';
import { HEROES } from './heroes.js';
import { barLayout, edgeAlarm } from './scene-labels.js';

const gilt='#ffdd65',mint='#74f9cd',red='#ff546a',dark='#0e0a24',ivory='#fff5cd';
const team=['#60dae9','#ff5388',gilt];
const tau=Math.PI*2;

function label(c,text,x,y,color,size=14) {
  c.font='bold '+size+'px Rajdhani, sans-serif';
  c.textAlign='center';c.textBaseline='middle';
  c.fillStyle=color;c.strokeStyle=dark;c.lineWidth=3.4;
  c.strokeText(text,x,y);c.fillText(text,x,y);
}

function key(c,x,y) {
  c.save();
  c.translate(x,y);c.rotate(.76);
  c.beginPath();c.arc(0,-5,4,0,tau);c.moveTo(0,-1);c.lineTo(0,8);
  c.moveTo(0,4);c.lineTo(3,4);c.moveTo(0,7.5);c.lineTo(3,7.5);
  c.lineWidth=5;c.strokeStyle=dark;c.stroke();
  c.lineWidth=2.4;c.strokeStyle=gilt;c.stroke();
  c.restore();
}

function status(c,h,bar,now,hits) {
  const {avatar,boss,me,u,w,full,a}=bar;
  const x=Math.round(bar.x-w/2),y=Math.round(bar.y),hh=avatar?6:boss?7:4;
  const tone=me?mint:u.side===h.side?team[0]:u.side===2?'#ff965a':red;
  c.fillStyle=dark;
  c.fillRect(x-2,y-2,w+4,hh+(avatar?8:4));
  c.fillStyle='#553049';c.fillRect(x,y,w,hh);
  if(a.recent>u.hp) {
    c.fillStyle='#ffddb2';c.fillRect(x,y,w*Math.min(1,a.recent/u.maxHp),hh);
  }
  c.fillStyle=tone;c.fillRect(x,y,w*u.hp/u.maxHp,hh);
  c.fillStyle='#fff6';c.fillRect(x,y,w*u.hp/u.maxHp,1);
  if(u.shield>0) {
    c.fillStyle='#fff3b0';c.fillRect(x,y-4,w*Math.min(1,u.shield/u.maxHp),2);
  }
  if(u.side!==h.side)hits.add(u.id,x,y,w,hh);
  if(me)cadence(c,h,now,x,y+hh+6,w);
  if(bar.mode)brackets(c,bar.mode,x-(avatar?18:0),y+hh/2,w+(avatar?18:0)+(u.keys?31:boss&&u.warded?19:0));
  if(boss&&u.warded) {
    c.fillStyle='#b64bff';c.fillRect(x,y-4,w,3);
    const right=x+w+13;
    c.beginPath();
    for(const [dx,dy] of [[0,-7],[8,-4],[6,6],[0,12],[-6,6],[-8,-4]])c.lineTo(right+dx,y+dy);
    c.closePath();
    c.strokeStyle='#f2ceff';c.lineWidth=2;c.stroke();c.fill();
  }
  if(avatar) {
    c.fillStyle='#3375fd';c.fillRect(x,y+hh+1,w*u.mana/u.maxMana,3);
    c.fillStyle=me?gilt:team[u.side];c.fillRect(x-18,y-5,18,19);
    c.fillStyle=dark;c.fillRect(x-17,y-4,16,17);
    label(c,u.level,x-9,y+5,me?gilt:team[u.side],13);
    if(u.keys) {
      key(c,x+w+12,y+3);
      label(c,u.keys,x+w+24,y+4,gilt);
    }
  }
  const condition=u.stun>0?'Stunned':u.root>0?'Rooted':u.treasure?'Treasure':u.hidden?'Hidden':null;
  if(full) {
    label(c,condition||u.name,bar.x,y-12,condition||me||boss?gilt:u.side===h.side?mint:ivory,boss?17:14);
  } else if(u.stun||u.root) {
    // A tiny lock marker replaces repeated status captions in a pack.
    c.fillStyle=u.stun?gilt:mint;
    c.fillRect(x+w-4,y-2,6,8);
  }
}

// Keep the guidance arrow within the playable area above the handbar.
function guide(c,view,h,goal,time) {
  if(!goal||!h.hp||!Number.isFinite(goal.x)||Math.hypot(goal.x-h.x,goal.z-h.z)<3.3)return;
  const {width:w,height:d}=view.rect;
  const p=view.project(goal.x,goal.z,1.55),dx=p.x-w*.5,dy=p.y-d*.46;
  const f=Math.min(1,(w*.5-48)/Math.abs(dx),(dy<0?d*.46-112:d*.54-Math.min(199,d*.293))/Math.abs(dy));
  if(f>=1||Math.hypot(goal.x-h.x,goal.z-h.z)<9&&p.x>36&&p.x<w-36&&p.y>95&&p.y<d-134)return;
  const x=w*.5+dx*f,y=d*.46+dy*f;
  c.save();c.translate(x,y);
  c.rotate(Math.atan2(dy,dx)-Math.PI/2);
  c.translate(0,-7+Math.sin(time*4)*3);
  c.beginPath();
  for(const [u,v] of [[-4,-15],[4,-15],[4,-5],[12,-10],[0,15],[-12,-10],[-4,-5]])c.lineTo(u,v);
  c.closePath();
  c.strokeStyle=dark;c.lineWidth=5;c.stroke();
  c.fillStyle=gilt;c.fill();c.restore();
}

function target(c,view,api,h) {
  const spell=HEROES[h.key].skills[api.aim?.slot];
  if(!spell?.line)return;
  const {x,z}=api.aim,dx=x-h.x,dz=z-h.z;
  const d=Math.hypot(dx,dz)||1,ux=dx/d,uz=dz/d;
  c.beginPath();
  for(const [t,v] of [[0,-1],[1,-1],[1,1],[0,1]]) {
    const p=view.project(h.x+t*dx+v*uz*spell.radius,h.z+t*dz-v*ux*spell.radius);
    c.lineTo(p.x,p.y);
  }
  c.closePath();
  c.strokeStyle=api.aim.valid?mint:red;c.lineWidth=1.6;c.stroke();
  c.fillStyle=api.aim.valid?'#57efed38':'#ff4a7438';c.fill();
}

export function signals(canvas,world,view) {
  const hits=healthBars();
  const layer=document.createElement('canvas');
  layer.setAttribute('aria-hidden','true');
  layer.style.cssText='position:fixed;pointer-events:none;z-index:2';
  canvas.parentNode.append(layer);
  const c=layer.getContext('2d'),ground=markers(world,view.visible);
  const fx=effects(c,view,label);
  let markAt=null,time=0;
  function size(rect,ratio) {
    layer.width=Math.round(rect.width*ratio);layer.height=Math.round(rect.height*ratio);
    Object.assign(layer.style,{top:rect.top+'px',left:rect.left+'px',width:rect.width+'px',height:rect.height+'px'});
    c.setTransform(ratio,0,0,ratio,-rect.left*ratio,-rect.top*ratio);
    c.lineJoin=c.lineCap='round';
  }
  function update(api,g,h,units,actors,events,goal,t,calm) {
    hits.clear();
    time=t;
    const clock=calm?0:t,rect=view.rect;
    c.clearRect(rect.left,rect.top,rect.width,rect.height);
    ground(api,g,h,units,actors,clock);
    if(markAt&&time-markAt.when<.51) {
      const f=(time-markAt.when)/.51,p=view.project(markAt.x,markAt.z);
      c.globalAlpha=1-f*f;
      c.beginPath();c.ellipse(p.x,p.y,23-11*f,17-8*f,0,0,tau);
      c.strokeStyle=markAt.attack?red:mint;c.lineWidth=3;c.stroke();
      c.globalAlpha=1;
    }
    target(c,view,api,h);
    // Fixed labels yield to live bars, particularly when a group joins
    // its carrier at home or fights directly over a camp's upper lip.
    const {list,occupied}=barLayout(view,h,units,actors,api.hover);
    const open=p=>!occupied.some(r=>Math.abs(r.x-p.x)<r.width/2+51&&p.y>r.top-11&&p.y<r.bottom+11);
    for(const b of g.bases) {
      const p=view.project(b.x,b.z-b.r-2.5);
      if(open(p))label(c,b.name,p.x,p.y,team[b.side],16);
    }
    for(const shrine of g.shrines) {
      const p=view.project(shrine.x,shrine.z-shrine.r-.67,3.65);
      if(!open(p)&&!shrine.progress)continue;
      label(c,shrine.contested?'Contested':shrine.name,p.x,p.y,team[shrine.side]||ivory,16);
      if(shrine.progress>0&&shrine.claimant>=0) {
        c.fillStyle=dark;c.fillRect(p.x-46,p.y+9,92,7);
        c.fillStyle=team[shrine.claimant];c.fillRect(p.x-44,p.y+11,88*shrine.progress,3);
      }
    }
    for(const camp of g.camps) {
      if(!view.visible(camp.x,camp.z))continue;
      const keys=camp.kind==='key',closed=keys&&Math.min(...g.bank)>=3;
      if(closed&&!camp.alive)continue;
      const p=view.project(camp.x,camp.z-(camp.alive?6.55:0));
      if(!open(p))continue;
      const soon=keys&&!camp.alive&&camp.respawn<=15;
      const seconds=Math.ceil(camp.respawn);
      const eta=seconds>=60?Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0'):seconds+'s';
      const title=(keys?'Key':'Gold')+(camp.alive?' camp':' · '+eta);
      const hot=soon||camp.alive;
      label(c,title,p.x,p.y,hot?gilt:'#c8bfe2',hot?16:14);
      if(hot&&keys)key(c,p.x-c.measureText(title).width*.5-12,p.y);
    }
    if(!g.vault.open) {
      const p=view.project(g.vault.x,g.vault.z-1.91,1.9);
      if(open(p))label(c,'Warden’s vault',p.x,p.y,gilt,17);
    }
    edgeAlarm(c,rect.width,rect.height,h.hp/h.maxHp,t,calm);
    fx(g,h,events,units,t,calm,occupied);
    guide(c,view,h,goal,clock);
    for(const bar of list)if(bar.full&&Math.hypot(bar.x-bar.head.x,bar.y-bar.head.y)>29) {
      c.beginPath();c.moveTo(bar.x,bar.y+4);c.lineTo(bar.head.x,bar.head.y+6);
      c.strokeStyle='#100819cc';c.lineWidth=3;c.stroke();
      c.strokeStyle='#fff3cd82';c.lineWidth=1;c.stroke();
    }
    for(let i=list.length-1;i>=0;i--)status(c,h,list[i],g.time,hits);
  }
  return {size,update,barAt:hits.at,mark(x,z,attack){markAt={x,z,attack,when:time};},dispose(){layer.remove();}};
}
