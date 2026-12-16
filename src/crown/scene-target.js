// Input and both HUDs use the actor's current pose, even during a leap.
export function body(actor) {
  if (!actor?.node.visible) return null;
  const {x,y,z}=actor.node.position;
  return {x,z,height:y+actor.height};
}

// Only call for a visible opponent. Hover previews an order, a direct
// order stays marked through pursuit and small ticks show automatic fire.
export function attention(hero,id,hover) {
  if (!hero.hp) return '';
  if (id===hero.target) return 'lock';
  if (id===hover) return 'hover';
  return id===hero.focusId?'auto':'';
}

export function brackets(c,mode,x,y,w) {
  if (!mode) return;
  const size=mode==='auto'?4:7;
  c.save();
  c.lineJoin='round';
  for (const side of [-1,1]) {
    const end=side===1?x+w+4:x-4;
    const edge=end+side*size;
    c.beginPath();
    c.moveTo(end,y);
    c.lineTo(edge,y-size);
    c.lineTo(edge-side*size*.23,y);
    c.lineTo(edge,y+size);
    c.closePath();
    c.strokeStyle='#210f22';c.lineWidth=3;c.stroke();
    c.fillStyle=mode==='hover'?'#ffdf76':mode==='auto'?'#ffc096':'#ff563d';c.fill();
    if (mode==='lock') {
      c.strokeStyle='#ffe9ac';c.lineWidth=1;c.stroke();
    }
  }
  c.restore();
}

// The shot has already landed. This line times the next basic attack.
// Do not leave a permanent extra bar over the hero when out of combat.
export function cadence(c,h,now,x,y,w) {
  const progress=(now-h.attack)/h.interval;
  if (h.holdFire || !(progress>=0 && progress<1.18)) return;
  c.fillStyle='#181023';
  c.fillRect(x-1,y-1,w+2,4);
  c.fillStyle=progress<1?'#ffbd42':'#fff6ba';
  c.fillRect(x,y,Math.round(w*Math.min(1,progress)),2);
}

// A label may be shifted away from the model to avoid a crowded row.
// Record only bars actually painted this frame, in CSS pixels and draw order.
export function healthBars() {
  const areas=[];
  return {
    clear(){areas.length=0;},
    add(id,x,y,width,height){
      areas.push({id,x,y,width,height});
    },
    at(x,y){
      for(let i=areas.length-1;i>=0;i--) {
        const b=areas[i];
        if(x>=b.x-2 && x<=b.x+b.width+2 && y>=b.y-3 && y<=b.y+b.height+3) return b.id;
      }
      return null;
    },
  };
}
