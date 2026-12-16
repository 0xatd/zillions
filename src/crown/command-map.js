// North is screen up. Paint terrain and brush once, independently of the
// changing gates, enemies, pickups and camera. World units on both layers.
const WIDTH = 80, HEIGHT = 64;
const parchment = new WeakMap();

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
  const cache=parchment.get(canvas);
  if (cache?.game===g) return cache.paper;
  const paper=document.createElement('canvas');
  paper.width=canvas.width;paper.height=canvas.height;
  const p=paper.getContext('2d');
  p.scale(canvas.width/WIDTH,canvas.height/HEIGHT);
  const wall=delve?0:g.wallZ || 44;
  let seed=374;
  const random=()=>((seed=seed*16807%2147483647)/2147483647);

  // The open floor is lighter than impassable masonry. Roads appear in
  // ochre so a crossing is still visible under the two colors of troops.
  p.fillStyle=delve?'#3e4949':'#233d30';
  p.fillRect(0,0,WIDTH,HEIGHT);
  if (!delve) {
    for (let i=0;i<420;i++) {
      const x=random()*WIDTH, z=random()*wall;
      const outer=x<14 || x>66;
      circle(p,x,z,random()*3+1,outer?'#081e1ac0':random()>.5?'#75854248':'#0b262141');
      if (outer) circle(p,x,z-.8,random()*2,'#7f93483b');
    }
    p.fillStyle='#3d3531';
    p.fillRect(0,wall,WIDTH,HEIGHT-wall);
    for (const [i,x] of g.lanes.entries()) {
      p.beginPath();
      for (let z=0;z<wall;z++) p.lineTo(x+Math.sin(z*.247+i*.61)*Math.sin(z*.11+i)*1.2,z);
      p.lineTo(x,wall);
      p.lineTo(x,HEIGHT);
      for (const [w,c] of [[5.4,'#19201c'],[4.5,'#7e704d'],[3.6,'#594b37']]) {
        p.lineWidth=w;p.strokeStyle=c;p.stroke();
      }
      circle(p,x,wall-5,3.6,'#85724b');
      circle(p,x,wall-5,3,'#514232');
    }
  }
  p.lineWidth=.2;
  p.strokeStyle='#cabf9926';
  for (let z=wall;z<HEIGHT;z+=3.3) for (let x=-random()*4;x<WIDTH;x+=4.7) {
    p.strokeRect(x,z,4.7,3.3);
  }
  for (let i=0;i<4200;i++) {
    p.fillStyle=random()>.4?'#d5bc7a29':'#0b131941';
    p.fillRect(random()*WIDTH,random()*HEIGHT,random()*1.2,.47);
  }
  for (const b of g.brush) {
    circle(p,b.x,b.z,b.r,delve?'#275470':'#173c2c');
    for(let i=0;i<18;i++){
      const angle=random()*6.28,r=random()*b.r;
      circle(p,b.x+Math.sin(angle)*r,b.z+Math.cos(angle)*r,.8,delve?'#5dacc5aa':'#769a4bbd');
    }
  }
  parchment.set(canvas,{game:g,paper});
  return paper;
}

function structure(p,s,delve) {
  const x=s.x-s.w/2,z=s.z-s.d/2;
  const rampart=s.kind==='wall' && delve;
  const color=rampart?'#131e24':s.kind==='gate'?'#f5b257':
    s.side===0?'#479b8b':s.side===1?'#cb563c':'#cabe93';
  p.fillStyle=color;
  p.fillRect(x,z,s.w,s.d);
  p.lineWidth=.5;p.strokeStyle=rampart?'#847760':'#151c1e';
  p.strokeRect(x,z,s.w,s.d);
  p.fillStyle=rampart?'#040b10':'#fff1a179';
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
  if (delve) {
    for (const trap of g.traps) {
      p.strokeStyle='#fb8659';p.lineWidth=.65;
      p.beginPath();p.arc(trap.x,trap.z,trap.r,0,2*Math.PI);p.stroke();
    }
    const exit=g.exit;
    p.fillStyle=exit.open?'#92ffcd':'#caae7d';
    p.fillRect(exit.x-3,exit.z-2,6,4);
  }
  for (const s of g.structures) if (s.hp>0 || s.kind==='post') structure(p,s,delve);
  if (delve) for (const item of g.pickups) {
    const color=item.kind==='gold' ? '#ffd766' : item.kind==='key' ? '#fff2a1' : '#ff9cac';
    const r=item.kind==='key'?2:1.4;
    diamond(p,item.x,item.z,r+.6,'#211915');
    diamond(p,item.x,item.z,r,color);
  }
  // A thin frame follows camera pan and zoom behind the unit markers.
  p.lineWidth=.55; p.strokeStyle='#daf8f4ac'; p.beginPath();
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
      circle(p,u.x,u.z,1.34,'#161613');
      circle(p,u.x,u.z,.96,u.side===1?'#ff6d56':'#69f8d6');
    }
  }
  if (g.focus) {
    const {x,z} = g.focus;
    p.beginPath(); p.moveTo(x,z-3.8); p.lineTo(x+3.8,z);
    p.lineTo(x,z+3.8); p.lineTo(x-3.8,z); p.closePath();
    p.lineWidth=1.9; p.strokeStyle='#392405'; p.stroke();
    p.lineWidth=1.1; p.strokeStyle='#ffe282'; p.stroke();
  }
  if (g.hero.hp>0) {
    const {x,z} = g.hero;
    circle(p,x,z,2.9,'#071215');
    circle(p,x,z,2,'#fff');
  }
}
