// Patterns live in terrain coordinates. A square of stone keeps its
// dimensions when the renderer changes resolution or the camera zooms.
export function surface(c,image,span,angle=0) {
  if (!image?.naturalWidth || !image.naturalHeight) return null;
  const pattern=c.createPattern(image,'repeat');
  if(!pattern)return null;
  pattern.setTransform(new DOMMatrix().rotate(angle)
    .scale(span/image.naturalWidth,span/image.naturalHeight));
  return pattern;
}

export function glaze(c,pattern,alpha,x=0,z=0,w=80,d=64) {
  c.save();
  c.globalAlpha=alpha;
  c.fillStyle=pattern;
  c.fillRect(x,z,w,d);
  c.restore();
}

// Feather the paving with progressively wider, ragged paths. All passes
// sample the same pattern so half-buried stones still align at the edges.
export function avenue(c,road,x,bend,rand) {
  c.save();
  c.lineJoin='round';
  c.strokeStyle=road;
  c.beginPath();
  for(let z=-1;z<=65;z+=.32) {
    const off=.18*Math.sin(z*1.7)+.117*Math.sin(z*4.28)+.154*(rand()-.5);
    c.lineTo(x+bend(z)+off,z);
  }
  for(const [width,alpha] of [[7.72,.08],[7.23,.14],[6.89,.19],[6.42,.23],
    [6.014,.25],[5.563,.34],[5.04,.58],[4.612,.74],[4.239,.98]]) {
    c.lineWidth=width;
    c.globalAlpha=alpha;
    c.stroke();
  }
  c.restore();
}

// Shallow pools, fractured by the stone beneath. Strokes stretch toward
// the viewer, reflecting either skylight or the glow of nearby sconces.
export function wetStone(c,rand,x,z,w,d,tint) {
  c.save();
  c.translate(x,z);
  c.scale(w,d);
  c.beginPath();
  for(let j=0;j<26;j++) {
    const a=j*Math.PI/13,r=.62+.42*rand();
    c.lineTo(r*Math.cos(a),r*Math.sin(a));
  }
  c.closePath();
  c.clip();
  const wash=c.createLinearGradient(0,-1,.24,.9);
  wash.addColorStop(0,'#141c2d88');
  wash.addColorStop(.48,'#1c343f69');
  wash.addColorStop(1,tint+'47');
  c.fillStyle=wash;
  c.fillRect(-1.1,-1.1,2.2,2.2);
  for(let i=0;i<13;i++) {
    const u=rand()-.5,v=rand()-.5;
    c.fillStyle=i%9?tint+'3a':'#ffe4c27a';
    c.fillRect(u*1.18-v*.35,v*2,.074+rand()*.41,.041/d+rand()*.033);
  }
  c.restore();
}
