import * as THREE from 'three';

// Raid commands aim at the center of the Keep. End the visible projectile
// and place its impact on the near wall, outside the solid masonry.
export function heroContactPoint(event) {
  if (event.targetKind !== 'building' || !event.targetSize) return event;
  const dx = event.fx - event.tx, dz = event.fz - event.tz;
  const radius = event.targetSize / 2 + .12;
  const scale = radius / Math.max(radius, Math.abs(dx), Math.abs(dz));
  return { ...event, tx: event.tx + dx * scale, tz: event.tz + dz * scale };
}

// Put the newest values on opposite shoulders before using farther
// slots. Project nearby text onto the axes of the field camera so
// simultaneous hits cannot accidentally read as a larger number.
function fieldLabel(active, event, sprite, width) {
  const yaw=event.fieldYaw || 0;
  const c=Math.cos(yaw), s=Math.sin(yaw);
  const {position}=sprite;
  let cost=Infinity, best=.79;
  for (const shift of [.79,-.79,1.94,-1.94]) {
    let overlap=0;
    for (const other of active) {
      const p=other.sprite.position;
      const x=p.x-position.x, z=p.z-position.z;
      const gap=Math.abs(x*c-z*s-shift);
      const height=Math.abs(.64*(p.y-position.y)-.77*(x*s+z*c));
      if (height>.29*(sprite.scale.y+other.sprite.scale.y)) continue;
      const space=(width+other.width)*.5+.12;
      if (gap<space) overlap+=(space-gap)*other.sprite.material.opacity;
    }
    if (overlap<cost) {
      best=shift;
      cost=overlap;
      if (!cost) break;
    }
  }
  position.x+=c*best;
  position.z-=s*best;
}

// Bounded, presentation-only hero hit numbers. Inspired by the useful portion
// of PR #124; no HUD rewrite, hidden indicators, or simulation hit-stop.
export class HitFeedback {
  constructor(scene, groundY = () => 0) { this.scene=scene;this.groundY=groundY;this.active=[];this.spellTicks=new Map(); }
  addSpellHit(event) {
    if (!event.continuous) { this.show(event); return; }
    const key = event.fromId + ':' + event.targetId;
    const previous = this.spellTicks.get(key);
    if (!previous && this.spellTicks.size >= 24) this.spellTicks.delete(this.spellTicks.keys().next().value);
    this.spellTicks.set(key, { event: { ...event, damage: (previous?.event.damage || 0) + event.damage }, age: previous?.age ?? 0 });
  }
  show(event) {
    if (!(event.damage>0) || !Number.isFinite(event.damage)) return;
    while(this.active.length>=24)this._remove(this.active[0]);
    const canvas=document.createElement('canvas');canvas.width=256;canvas.height=96;
    const ctx=canvas.getContext('2d');
    ctx.font='bold 52px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';
    const hero=!!event.heroKey;
    ctx.lineWidth=7;ctx.strokeStyle='#111820';
    const spellColor = { faultline: '#9fffe1', phase_brake: '#d1f9ff', compression_well: '#eac7ff' }[event.abilityKey];
    ctx.fillStyle=event.crit?'#ffd75e':spellColor || (hero?'#edf3ff':'#ffd0c4');
    const amount=Math.round(event.damage);
    const text=`${amount>9999 ? (amount/1000).toFixed(1)+'k' : Math.max(1,amount)}${event.crit?'!':''}`;
    ctx.strokeText(text,128,48);ctx.fillText(text,128,48);
    const texture=new THREE.CanvasTexture(canvas);
    // A far-side strike is still visible to the defending side. Keep numbers
    // legible over the roof, subject to the ordinary fog checks.
    const material=new THREE.SpriteMaterial({map:texture,transparent:true,depthWrite:false,depthTest:!event.field&&event.targetKind!=='building'});
    const sprite=new THREE.Sprite(material);
    const scale=event.crit?1.35:hero?1:0.82;
    sprite.scale.set(2.4*scale,.9*scale,1);
    const y=this.groundY(event.tx,event.tz)+(event.field ? 2.1 : 1.8)+(event.targetAirHeight || 0);
    // A captain's head and overhead name leave very little vertical room.
    // Keep the label just beside the shoulder, still gated on the real hit.
    sprite.position.set(event.tx,y,event.tz);
    const width=(text.length*.31+.08)*scale;
    if (event.field) {
      sprite.renderOrder=41;
      fieldLabel(this.active,event,sprite,width);
    }
    this.scene.add(sprite);
    this.active.push({sprite,width,age:0,x:event.tx,z:event.tz,y});
  }
  update(dt,visible=()=>true) {
    for (const [key, pending] of this.spellTicks) {
      if (!visible(pending.event.tx, pending.event.tz)) { this.spellTicks.delete(key); continue; }
      pending.age += dt;
      if (pending.age >= .36) {
        this.spellTicks.delete(key);
        this.show(pending.event);
      }
    }
    for(const item of [...this.active]) {
      item.age+=dt;
      if(item.age>=.65 || !visible(item.x,item.z)){this._remove(item);continue;}
      item.sprite.position.y=item.y+item.age*1.7;
      item.sprite.material.opacity=Math.min(1,(.65-item.age)/.25);
    }
  }
  _remove(item) {
    this.scene.remove(item.sprite);
    item.sprite.material.map.dispose();item.sprite.material.dispose();
    this.active.splice(this.active.indexOf(item),1);
  }
  clear() { this.spellTicks.clear(); for(const item of [...this.active])this._remove(item); }
}
