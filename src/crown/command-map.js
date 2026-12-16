import { fireside, spring, idol, campRadius } from './settlement.js';
import { riverGate, RIVER_Z, RIVER_DEPTH, DECK_WIDTH } from './river.js';

// North is screen up. Paint terrain and brush once, independently of the
// changing gates, enemies, pickups and camera. World units on both layers.
const WIDTH = 80, HEIGHT = 64;
const terrainCache = new WeakMap();

export function mapPoint(canvas,event) {
  const rect = canvas.getBoundingClientRect();
  return { x: (event.clientX-rect.x)*WIDTH/rect.width, z: (event.clientY-rect.y)*HEIGHT/rect.height };
}

function circle(p,x,z,r,color) {
  p.beginPath(); p.arc(x,z,r,0,Math.PI*2); p.fillStyle=color; p.fill();
}
function diamond(p,x,z,r,color) {
  p.beginPath(); p.moveTo(x,z-r); p.lineTo(x+r,z);
  p.lineTo(x,z+r); p.lineTo(x-r,z); p.closePath();
  p.fillStyle=color; p.fill();
}
function terrain(canvas,g,delve) {
  const cache=terrainCache.get(canvas);
  if (cache?.game===g) return cache.paper;
  const paper=document.createElement('canvas');
  paper.width=canvas.width;paper.height=canvas.height;
  const p=paper.getContext('2d');
  p.scale(canvas.width/WIDTH,canvas.height/HEIGHT);
  const wall=delve?0:g.wallZ || 44;
  let seed=374;
  const random=()=>((seed=seed*16807%2147483647)/2147483647);

  // Large blocks of color survive the shrink to 100px at laptop sizes.
  // Reserve the brightest greens and yellows for troops and objectives.
  p.fillStyle=g.coast?'#34634f':delve?'#414c7b':'#24644f';
  p.fillRect(0,0,WIDTH,HEIGHT);
  if (!delve) {
    for (let i=0;i<195;i++) {
      const x=random()*WIDTH, z=random()*wall;
      const outer=x<14 || x>66;
      const size=random()*3+2;
      diamond(p,x,z,size,outer?'#102a39':'#307547');
      diamond(p,x,z-size*.2,size*.83,outer?'#16463f':'#20614b');
    }
    p.fillStyle='#39436a';
    p.fillRect(0,wall,WIDTH,HEIGHT-wall);
    for (const [i,x] of g.lanes.entries()) {
      p.beginPath();
      for (let z=0;z<wall;z++) p.lineTo(x+Math.sin(z*.247+i*.61)*Math.sin(z*.11+i)*1.2,z);
      p.lineTo(x,wall);
      p.lineTo(x,HEIGHT);
      for (const [w,c] of [[6,'#15233b'],[4.8,'#b7783e'],[3.4,'#8a5a46']]) {
        p.lineWidth=w;p.strokeStyle=c;p.stroke();
      }
      diamond(p,x,wall-5,4,'#de9441');
      diamond(p,x,wall-5,3.1,'#835345');
    }
  }
  for (const b of g.brush) {
    circle(p,b.x,b.z,b.r,delve?'#165089':'#155038');
    for(let i=0;i<7;i++) {
      const angle=i*.9,r=random()*b.r*.9;
      diamond(p,b.x+Math.sin(angle)*r,b.z+Math.cos(angle)*r,1.15,delve?'#468dc6':'#52a543');
    }
  }
  if (riverGate(g.mission)) {
    const bank=RIVER_Z-RIVER_DEPTH/2;
    p.fillStyle='#50bad0';
    p.fillRect(0,bank,WIDTH,RIVER_DEPTH);
    p.fillStyle='#12437a';
    p.fillRect(0,bank+.6,WIDTH,RIVER_DEPTH-1.2);
    for (const x of g.lanes) {
      p.fillStyle='#ffce7c';
      p.fillRect(x-DECK_WIDTH/2,bank-.5,DECK_WIDTH,RIVER_DEPTH+1);
      p.fillStyle='#995436';
      p.fillRect(x-DECK_WIDTH/2+.75,bank-.5,DECK_WIDTH-1.5,RIVER_DEPTH+1);
    }
  }
  terrainCache.set(canvas,{game:g,paper});
  return paper;
}

function structure(p,s,delve) {
  const x=s.x-s.w/2,z=s.z-s.d/2;
  const rampart=s.kind==='wall' && delve;
  const color=rampart?'#101333':s.kind==='gate'?'#ffb528':
    s.side===0?'#28b498':s.side===1?'#ff5938':'#cabe93';
  p.fillStyle=color;
  p.fillRect(x,z,s.w,s.d);
  p.lineWidth=.5;p.strokeStyle=rampart?'#808fde':'#13122e';
  p.strokeRect(x,z,s.w,s.d);
  p.fillStyle=rampart?'#6174bc':'#fff1a179';
  p.fillRect(x+.2,z+.2,s.w-.4,.47);
  if (s.kind==='keep') {
    diamond(p,s.x,s.z,3.6,'#1d302a');
    diamond(p,s.x,s.z,2.6,'#ffe199');
  }
}
export function drawMap(canvas,g,scene) {
  const p=canvas.getContext('2d');
  if (!p) return;
  const delve=g.mission.kind==='delve';
  p.setTransform(1,0,0,1,0,0);
  p.drawImage(terrain(canvas,g,delve),0,0);
  p.scale(canvas.width/WIDTH,canvas.height/HEIGHT);
  if (delve && !g.coast) {
    for (const trap of g.traps) {
      p.strokeStyle='#fb8659';p.lineWidth=.65;
      p.beginPath();p.arc(trap.x,trap.z,trap.r,0,2*Math.PI);p.stroke();
    }
    const exit=g.exit;
    p.fillStyle=exit.open?'#92ffcd':'#caae7d';
    p.fillRect(exit.x-3,exit.z-2,6,4);
  }
  for (const s of g.structures) if (s.hp>0 || s.kind==='post') structure(p,s,delve);
  if(g.coast) {
    const c=g.coast;
    circle(p,fireside.x,fireside.z,campRadius,'#fa9746');
    diamond(p,idol.x,idol.z,3.4,'#aff26e');
    circle(p,spring.x,spring.z,3,'#4bf0ff');
    if(c.wood<g.total)for(const pile of c.piles)diamond(p,pile.x,pile.z,2.64,'#ffdc49');
  }
  if (delve) for (const item of g.pickups) {
    const color=item.kind==='gold' ? '#ffd766' : item.kind==='key' ? '#fff2a1' : '#ff9cac';
    const r=item.kind==='key'?2:1.4;
    diamond(p,item.x,item.z,r+.6,'#211915');
    diamond(p,item.x,item.z,r,color);
  }
  // A thin frame follows camera pan and zoom behind the unit markers.
  p.lineWidth=.55; p.strokeStyle='#def6ffca'; p.beginPath();
  for (const [x,y] of [[0,0],[innerWidth,0],[innerWidth,innerHeight],[0,innerHeight]]) {
    const pt = scene.ground(x,y);
    if (pt) p.lineTo(pt.x,pt.z);
  }
  p.closePath(); p.stroke();
  for (const u of g.units) {
    if (u.hp<=0 || (u.hidden && u.side===1)) continue;
    if (u.kind==='companion') {
      diamond(p,u.x,u.z,3.1,'#0f1b20');
      diamond(p,u.x,u.z,2.4,'#65ffd9');
    } else if (u.kind==='wagon') circle(p,u.x,u.z,1.8,'#ffcf78');
    else if (u.kind==='boss' || u.kind==='champion') {
      circle(p,u.x,u.z,2.5,'#ffbf8b');
      circle(p,u.x,u.z,1.7,'#ad263a');
    } else {
      circle(p,u.x,u.z,1.34,'#0a0721');
      circle(p,u.x,u.z,.96,u.side===1?'#ff5037':'#68ffcf');
    }
  }
  if (g.focus) {
    const {x,z} = g.focus;
    p.beginPath(); p.moveTo(x,z-3.8); p.lineTo(x+3.8,z);
    p.lineTo(x,z+3.8); p.lineTo(x-3.8,z); p.closePath();
    p.lineWidth=1.9; p.strokeStyle='#301336'; p.stroke();
    p.lineWidth=1.1; p.strokeStyle='#ffdf48'; p.stroke();
  }
  if (g.hero.hp>0) {
    const {x,z} = g.hero;
    circle(p,x,z,2.9,'#071215');
    circle(p,x,z,2,'#fff');
  }
}
