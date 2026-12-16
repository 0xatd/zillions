import { TAU } from '../captains/sculpt.js';

// Static, shallow reflections between slabs. A broken double rim and
// flattened, incomplete arcs keep them distinct from command rings.
export function pool(c,rand,x,z,w,d,ink) {
  c.save();
  c.translate(x,z);
  c.beginPath();
  for(let i=0;i<31;i++) {
    const t=i*TAU/31;
    const r=.798+rand()*.18+.131*Math.sin(t*3+.91);
    c.lineTo(w*r*Math.cos(t),d*r*Math.sin(t));
  }
  c.closePath();
  const tint=c.createLinearGradient(-w*.19,-d,w*.16,d);
  tint.addColorStop(0,'#0c274465');
  tint.addColorStop(.47,'#03558199');
  tint.addColorStop(.84,ink+'79');
  tint.addColorStop(1,'#0c326865');
  c.fillStyle=tint;
  c.fill();
  c.clip();
  for(let j=0;j<4;j++) {
    c.beginPath();
    const depth=d*(-.68+j*.491);
    for(let i=0;i<21;i++) {
      const u=w*(i*.1-1);
      c.lineTo(u,depth+.165*Math.cos(i*.611+j*1.89));
    }
    for(let i=20;i>=0;i--) {
      const u=w*(i*.1-1);
      c.lineTo(u,depth+.165*Math.cos(i*.611+j*1.89)+.183*rand());
    }
    c.fillStyle=ink+'61';c.fill();
  }
  for(let i=0;i<12;i++) {
    const u=(rand()-.5)*w*1.743,v=(rand()-.5)*d*1.679;
    for(let j=0;j<3;j++) {
      const t=i+j*.473;
      c.beginPath();
      c.ellipse(u,v,.19+j*.25,.076+j*.16,0,t,t+TAU*rand()*.642);
      c.strokeStyle=j===1?'#9ff9ffc1':ink+'94';
      c.lineWidth=.039;
      c.stroke();
    }
  }
  c.restore();
}

export function abyss(c,rand) {
  for(const s of [-1,1]) {
    c.save();
    c.translate(40+s*14,0);
    c.scale(s,1);
    const mist=c.createLinearGradient(0,0,26,0);
    mist.addColorStop(0,'#1d1736');
    mist.addColorStop(.196,'#5c2e59');
    mist.addColorStop(.548,'#bc4d61');
    mist.addColorStop(1,'#e68752');
    c.fillStyle=mist;c.fillRect(0,0,26,64);
    for(let i=0;i<80;i++) {
      const x=rand()*23,r=.756+rand()*3.214,z=rand()*64;
      const color=x<8?'#9451725c':'#ffbd855b';
      const g=c.createRadialGradient(x,z,0,x,z,r);
      g.addColorStop(0,color);
      g.addColorStop(1,'#aa3d6700');
      c.fillStyle=g;
      c.fillRect(Math.max(0,x-r),z-r,2*r,2*r);
    }
    // Buttresses descend in perspective towards the sunset haze.
    for(let i=-2;i<13;i++) {
      const z=i*5.128;
      for(const [h,tint] of [[9.127,'#34204274'],[5.224,'#25173b9a'],[2.512,'#1b1436d2']]) {
        c.beginPath();
        c.moveTo(0,z-.924);c.lineTo(1.18,z-.892);
        c.lineTo(2.002,z+h*.729);c.lineTo(1.81,z+h);
        c.lineTo(.462,z+h*1.165);c.lineTo(0,z+1.316);c.closePath();
        c.fillStyle=tint;c.fill();
      }
    }
    c.restore();
  }
}
