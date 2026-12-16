import { visible } from './sim.js';

const dark='#0b0825', allied='#58ffda', hostile='#ff6259', sun='#ffe15e';
function dot(c,x,z,r,color) {
  c.beginPath();
  c.arc(x,z,r,0,Math.PI*2);
  c.fillStyle=color;
  c.fill();
}
function ring(c,x,z,r,color,width) {
  c.beginPath();
  c.arc(x,z,r,0,Math.PI*2);
  c.lineWidth=width;
  c.strokeStyle=color;
  c.stroke();
}
function gem(c,{x,z},r,color) {
  c.beginPath();
  c.moveTo(x,z-r); c.lineTo(x+r,z); c.lineTo(x,z+r); c.lineTo(x-r,z);
  c.closePath();
  c.strokeStyle=dark;c.lineWidth=1.2;c.stroke();
  c.fillStyle=color;c.fill();
}
function key(c,{x,z},color) {
  c.lineCap='round';
  for (const [ink,width] of [[dark,2.35],[color,1.12]]) {
    ring(c,x+1,z-1,1.18,ink,width);
    c.beginPath();c.moveTo(x+.15,z-.15);c.lineTo(x-1.8,z+1.8);c.lineTo(x-1,z+2.6);c.stroke();
  }
  c.lineCap='butt';
}

function ground(canvas,g) {
  const paper=document.createElement('canvas');
  paper.width=canvas.width;paper.height=canvas.height;
  const c=paper.getContext('2d');
  c.scale(canvas.width/80,canvas.height/64);
  c.fillStyle='#424f7d';
  c.fillRect(0,0,80,64);
  for (const b of g.brush) {
    dot(c,b.x,b.z,b.r,'#22676f');
    dot(c,b.x+1,b.z-1,b.r*.6,'#398782');
  }
  for (const {x,z,w,d} of g.structures) {
    c.fillStyle='#121530';c.fillRect(x-w/2,z-d/2,w,d);
    c.strokeStyle='#7d8abc';c.lineWidth=.34;c.strokeRect(x-w/2,z-d/2,w,d);
  }
  return paper;
}

// A fixed clock above the map lets allies plan their route between waves.
// Never sort the shared array. Its order matters to the next simulation tick.
export function nextCamp(g) {
  if (g.vault.defeated || g.bank.every(n=>n>=3)) return null;
  let next=null;
  for (const c of g.camps) {
    if (c.kind!=='key' || c.alive || c.respawn<=0) continue;
    if (!next || c.respawn<next.respawn) next=c;
  }
  return next;
}
export const corner=c=>(c.z<32?'N':'S')+(c.x<40?'W':'E');

// The terrain is static for one match. Actors, fog, pings and camera
// are sampled from the latest snapshot, even across an online rejoin.
export function minimap(canvas,seat,scene) {
  const c=canvas.getContext('2d');
  let terrain=null;
  return (g,goal,ping)=>{
    const self=g.heroes[seat], side=self.side;
    const color=team=>team===side?allied:team===-1?'#c7cdfa':hostile;
    terrain??=ground(canvas,g);
    c.setTransform(1,0,0,1,0,0);
    c.drawImage(terrain,0,0);
    c.scale(canvas.width/80,canvas.height/64);
    g.bases.forEach((b,i)=>{
      dot(c,b.x,b.z,b.r,color(i)+'61');
      ring(c,b.x,b.z,b.r,color(i),.7);
    });
    for (const s of g.shrines) {
      ring(c,s.x,s.z,s.r,s.contested ? sun : color(s.side),.64);
      gem(c,s,1.6,color(s.side));
    }
    const v=g.vault;
    ring(c,v.x,v.z,v.r,v.open ? sun : '#aeb8d5',.68);
    if (!v.defeated) gem(c,v,2.8,v.open?'#ff9259':'#8589bd');
    // A camera frame under all actor dots so it never hides a target.
    c.lineWidth=.55;c.strokeStyle='#eef6ffe0';c.beginPath();
    for (const [x,y] of [[0,0],[innerWidth,0],[innerWidth,innerHeight],[0,innerHeight]]) {
      const p=scene.ground(x,y);
      if (p) c.lineTo(p.x,p.z);
    }
    c.closePath();c.stroke();
    for (const u of g.units) {
      if (u.hp<=0 || !visible(g,seat,u)) continue;
      if (u.kind==='boss') gem(c,u,2.75,'#ffa66e');
      else {
        dot(c,u.x,u.z,1.12,dark);
        dot(c,u.x,u.z,.78,u.side===2?'#ffa780':color(u.side));
      }
    }
    for (const p of g.camps) {
      if (p.kind==='key' && p.alive) key(c,p,sun);
      else if (p.alive) {
        dot(c,p.x,p.z,1.48,dark);
        dot(c,p.x,p.z,1,sun);
      }
    }
    const soon=nextCamp(g);
    if (soon) {
      c.setLineDash([1.15,1.02]);
      ring(c,soon.x,soon.z,3.7,soon.respawn<=15?sun:'#f1eeff',.68);
      c.setLineDash([]);
    }
    for (const d of g.drops) {
      if (d.kind==='key') key(c,d,'white');
      else gem(c,d,3.4,sun);
    }
    for (const h of g.heroes) {
      if (h.hp<=0 || h===self || !visible(g,seat,h)) continue;
      gem(c,h,2.5,color(h.side));
      if (h.treasure) ring(c,h.x,h.z,3.4,sun,.95);
    }
    if (self.hp>0) {
      dot(c,self.x,self.z,2.75,dark);
      dot(c,self.x,self.z,2,'white');
      if (self.treasure) ring(c,self.x,self.z,3.5,sun,.95);
    }
    if (goal) {
      ring(c,goal.x,goal.z,4.2,dark,1.95);
      ring(c,goal.x,goal.z,4.2,sun,1.06);
    }
    if (ping) {
      ring(c,ping.x,ping.z,3.6,dark,2);
      ring(c,ping.x,ping.z,3.6,allied,1.08);
      dot(c,ping.x,ping.z,1.28,allied);
    }
  };
}
