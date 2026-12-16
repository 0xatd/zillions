// A map, portrait or objective click is a short inspection. Keep the view
// steady during a drag or while aiming, then give the player time to look.
const inspection=3.5;
export function fieldCamera(scene) {
  let mode='self',remaining=0;
  function look(p,track=false) {
    mode=p ? track?'ally':'free' : 'self';
    remaining=p ? inspection : 0;
    if (p) scene.center(p.x,p.z);
    else scene.center();
  }
  function pan(dx,dz) {
    if (!dx && !dz) return;
    mode='free';
    remaining=inspection;
    scene.pan(dx,dz);
  }
  function update(dt,ally,busy) {
    if (mode==='self') return;
    if (busy) remaining=inspection;
    else remaining-=dt;
    if (remaining<=0 || (mode==='ally' && !ally?.hp)) look();
    else if (mode==='ally') scene.center(ally.x,ally.z);
  }
  return {look,pan,update,get mode(){return mode;},get followIn(){return Math.ceil(remaining);}};
}

// Keep the capture owner, not just the ID. A key press, lost focus or
// modal can finish a gesture before a pointerup reaches the surface.
export function capture(e,data) {
  const el=e.currentTarget,id=e.pointerId;
  el.setPointerCapture(id);
  return {...data,el,id,buttons:[1,4,2][e.button]};
}
export function ungrab(drag) {
  if (drag?.el.hasPointerCapture?.(drag.id)) drag.el.releasePointerCapture(drag.id);
}

const heights={hero:3.58,boss:6.34,champion:3.57,brute:2.89,mage:2.87,guard:2,raider:2.29};

// Project the visible model, including the interpolation between simulation
// ticks. In both orthographic cameras the head is directly above the feet.
// Hidden actors must be filtered before consulting the scene.
export function fieldTarget(scene,units,eligible,spot,sx,sy,coarse=false) {
  // A raised health bar may sit over another actor in a crowd. Confirm
  // its owner is still targetable in the current tick before using it.
  const id=scene.barAt?.(sx,sy);
  if (id!=null) {
    const marked=units.find(u=>u.id===id);
    if (marked && eligible(marked)) return marked;
  }
  const base=scene.project(0,0);
  const tile=Math.abs(scene.project(1,0).x-base.x);
  const lift=base.y-scene.project(0,0,1).y;
  let best=Infinity,depth=-Infinity,target=null;
  for (const u of units) {
    if (!eligible(u)) continue;
    const body=scene.body?.(u.id) || u;
    const foot=scene.project(body.x,body.z);
    if (!foot) continue;
    const radius=u.radius || .75;
    const height=body.height || heights[u.kind] || 2.25;
    const top=foot.y-lift*height*.84;
    const dy=Math.max(0,top-sy,sy-(foot.y-.54*lift));
    const width=Math.max(coarse?26:13,tile*(radius*.73+.15)+(coarse?9:4));
    const pixels=Math.hypot(foot.x-sx,dy);
    const ground=Math.hypot(spot.x-body.x,spot.z-body.z);
    if (pixels>width && ground>radius+.18) continue;
    // Favor a precise central hit over the edge of a much larger foe.
    // Where two bodies overlap, their feet determine draw order.
    const rank=Math.max(0,Math.min(pixels,ground*tile)-.16*tile)/Math.sqrt(width);
    if (rank<best || (rank===best && foot.y>depth)) {
      best=rank;
      depth=foot.y;
      target=u;
    }
  }
  return target;
}

export function stance(h) {
  if (h.holdFire) return 'Fire stopped';
  if (h.holdPosition) return 'Holding';
  if (h.target!=null && h.moving) return 'Pursuing';
  return '';
}
