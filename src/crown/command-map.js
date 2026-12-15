// Map north is always screen up. The miniature never discloses a concealed foe.
const WIDTH = 80, HEIGHT = 64;

export function mapPoint(canvas,event) {
  const rect = canvas.getBoundingClientRect();
  return { x: (event.clientX-rect.x)*WIDTH/rect.width, z: (event.clientY-rect.y)*HEIGHT/rect.height };
}
export function drawMap(canvas,g,scene) {
  const pen = canvas.getContext('2d');
  if (!pen) return;
  const delve=g.mission.kind==='delve';
  pen.setTransform(canvas.width/WIDTH,0,0,canvas.height/HEIGHT,0,0);
  pen.fillStyle = '#0d2224';
  pen.fillRect(0,0,WIDTH,HEIGHT);
  function circle(x,z,r,color) {
    pen.beginPath(); pen.arc(x,z,r,0,Math.PI*2); pen.fillStyle=color; pen.fill();
  }
  if (delve) {
    for (const p of g.traps) {
      pen.strokeStyle='#b4604a';pen.lineWidth=.5;
      pen.beginPath();pen.arc(p.x,p.z,p.r,0,2*Math.PI);pen.stroke();
    }
    for (const item of g.pickups) {
      const color=item.kind==='gold' ? '#da9f44' : item.kind==='key' ? '#ffeb8b' : '#ff9cac';
      circle(item.x,item.z,item.kind==='key'?1.7:1.2,color);
    }
    const exit=g.exit;
    pen.fillStyle=exit.open?'#92ffcd':'#99895e';
    pen.fillRect(exit.x-3,exit.z-2,6,4);
  } else for (const x of g.lanes) {
    pen.beginPath();
    pen.moveTo(x,0);
    pen.lineTo(x,g.wallZ || 44);
    pen.lineTo(40,53);
    pen.lineWidth = 2.4;
    pen.strokeStyle = '#253734';
    pen.stroke();
  }
  for (const b of g.brush) circle(b.x,b.z,b.r,delve?'#306788':'#275347');
  for (const s of g.structures) {
    if (s.hp <= 0 && s.kind !== 'post') continue;
    pen.fillStyle = s.side === 0 ? '#54bfb1' : s.side === 1 ? '#e0694e' : '#cabe93';
    if (delve && s.kind==='wall') pen.fillStyle='#405157';
    if (delve && s.kind==='gate') pen.fillStyle='#be854d';
    pen.fillRect(s.x-s.w/2,s.z-s.d/2,s.w,s.d);
  }
  for (const u of g.units) {
    if (u.hp <= 0 || (u.hidden && u.side===1)) continue;
    if (u.kind === 'companion') {
      pen.fillStyle='#65ffd9';
      pen.beginPath();pen.moveTo(u.x,u.z-2.5);pen.lineTo(u.x+2.5,u.z);
      pen.lineTo(u.x,u.z+2.5);pen.lineTo(u.x-2.5,u.z);pen.closePath();pen.fill();
    } else if (u.kind === 'wagon') circle(u.x,u.z,1.8,'#ffcf78');
    else if (u.kind === 'boss' || u.kind === 'champion') {
      circle(u.x,u.z,2.4,'#ffbf8b');
      circle(u.x,u.z,1.6,'#ad263a');
    } else circle(u.x,u.z,.95,u.side===1?'#fc765e':'#69dcc1');
  }
  // A light frame reflects camera pan and zoom.
  pen.lineWidth=.55; pen.strokeStyle='#c8ebe697'; pen.beginPath();
  for (const [x,y] of [[0,0],[innerWidth,0],[innerWidth,innerHeight],[0,innerHeight]]) {
    const pt = scene.ground(x,y);
    if (pt) pen.lineTo(pt.x,pt.z);
  }
  pen.closePath(); pen.stroke();
  if (g.focus) {
    const {x,z} = g.focus;
    pen.lineWidth=.95; pen.strokeStyle='#ffd980';
    pen.beginPath(); pen.moveTo(x,z-3); pen.lineTo(x+3,z);
    pen.lineTo(x,z+3); pen.lineTo(x-3,z); pen.closePath(); pen.stroke();
  }
  if (g.hero.hp>0) {
    const {x,z} = g.hero;
    circle(x,z,2.55,'#061319');
    circle(x,z,1.85,'#fff');
  }
}
