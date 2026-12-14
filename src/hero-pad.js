import { setBannerAim } from './conquest-hud.js';
import { resolveSpellAim } from './field-aim.js';
import { heroAbility, heroAbilitySlot } from './hero-abilities.js';
import { playerPad } from './player-pad.js';

// Standard Gamepad layout. The face buttons and D-pad already belong to
// upgrades and orders. Keep their edge detection in conquest-hud.
export const shoulderLabels = ['LB','RB','LT','RT'];
const down = (pad,i) => !!pad.buttons[i]?.pressed;
const idle = Object.freeze({ x:0, z:0, amount:0 });

function readStick(axes, base) {
  const x = axes[base], z = axes[base+1];
  const length = Math.hypot(x,z);
  if (!Number.isFinite(length) || length < .22) return idle;
  return { x:x/length, z:z/length, amount:Math.min(1, (length-.22)/.73) };
}

// The simulation normalizes movement. Distinct, stable bearings avoid
// filling the network queue and replay with noise from a held stick.
function heading(stick, previous) {
  if (!stick.amount) return idle;
  if (previous?.amount && stick.x*previous.x + stick.z*previous.z > .988) return previous;
  const turn = Math.PI/16;
  const angle = Math.round(Math.atan2(stick.z,stick.x)/turn)*turn;
  const snap = n => Math.round(n*1024)/1024 || 0;
  return { x:snap(Math.cos(angle)), z:snap(Math.sin(angle)), amount:1 };
}

export class HeroPad {
  owns(pad) {
    return !!pad && this.index === pad.index && this.id === pad.id;
  }
  reset() {
    this.armed = false;
    this.held = 0;
    this.walk = idle;
    this.sprint = false;
  }
  sample(pad, hero, allowed, handoff = false) {
    if (!allowed || !pad || pad.mapping !== 'standard' || pad.axes?.length < 4
        || !pad.axes || !pad.buttons || !hero || hero.dead) {
      this.reset();
      return null;
    }
    if (hero !== this.hero || !this.owns(pad)) {
      const ready = handoff && this.armed && hero === this.hero;
      this.hero = hero;
      this.index = pad.index;
      this.id = pad.id;
      this.reset();
      this.armed = ready;
    }
    const move = readStick(pad.axes,0);
    const aim = readStick(pad.axes,2);
    let held = 0;
    for (let i=4; i<=11; i++) {
      const bit = 1 << i;
      const trigger = i === 6 || i === 7;
      const value = pad.buttons[i]?.value;
      if (trigger && Number.isFinite(value)
        ? value >= (this.held & bit ? .3 : .56)
        : down(pad,i)) held |= bit;
    }
    // An open picker, held trigger on reconnect or a menu transition must
    // never carry a cast or a march across the boundary.
    if (!this.armed) {
      if (!held && !move.amount) this.armed = true;
      return null;
    }
    const pressed = held & ~this.held;
    const released = this.held & ~held;
    this.held = held;
    this.walk = heading(move, this.walk);
    this.sprint = move.amount > (this.sprint ? .77 : .92);
    const cancel = [0,1,2,3,12,13,14,15].some(i=>down(pad,i));
    const buttons = cancel ? 0 : pressed;
    let position = null;
    for (let i=0; i<4; i++) if (buttons & (1 << (i+4))) { position = i; break; }
    return { move:this.walk, sprint:this.sprint, aim, cancel, position, released,
      center:!!(buttons & 256), dodge:!!(buttons & 1024), attack:!!(buttons & 2048) };
  }
}

// The knobs choose a world point or a bearing. A unit still has to pass
// the ordinary visibility, occlusion, range and approach tests. No target
// is cached across frames, so a hidden enemy can't be followed by the pad.
export function padAim(game, hero, ab, vision, stick, project, covered) {
  const directional = ab.spell === 'fan' || (ab.spell === 'wave' && !ab.landAtAim);
  const radius = ab.range || 12;
  const distance = directional ? radius : radius*stick.amount;
  const x = stick.amount ? stick.x : Math.sin(hero.facing || 0);
  const z = stick.amount ? stick.z : Math.cos(hero.facing || 0);
  const clamp = n => Math.max(.001,Math.min(game.map.size-.001,n));
  const ground = { x:clamp(hero.x+distance*x), z:clamp(hero.z+distance*z) };
  return resolveSpellAim(game, hero, ab, vision, {
    stepIn:true,
    ground:()=>ground,
    covered,
    project(unit) {
      const dx=unit.x-hero.x, dz=unit.z-hero.z;
      const d=Math.hypot(dx,dz);
      const cosine = !d || !stick.amount ? 1 : (dx*x+dz*z)/d;
      if (ab.target !== 'enemy' || d>radius+3.5 || cosine < .79) return null;
      const world=project(unit);
      if (!world) return null;
      // Keep scores under the close-pick threshold for out-of-range orders.
      return {world,distance: Math.min(14, (1-cosine)*36 + d*.21 + (unit.hero ? 0 : 2))};
    },
  });
}

// Sample once per input frame, including through a pause and while the
// user is typing, so release events cannot be replayed later.
export function readHeroPad(app, editing) {
  const active = playerPad();
  const pad = active?.mapping === 'standard' ? active : null;
  if (!pad && !app._heroPad) return null;
  if (app._heroPad && !app._heroPad.owns(pad)) {
    if (app._padCast) app._cancelAim();
    app._padActive = false;
  }
  const allowed = pad && !editing && !app.paused && !document.hidden && document.hasFocus()
    && app.ui.overlayHidden() && !app.ui._upgradesOpen && !app.ui.banners?.calling()
    && !document.querySelector('dialog[open]');
  // The shared selector has already observed both controllers at rest.
  const frame = (app._heroPad ||= new HeroPad()).sample(pad,app.myHero(),allowed,true);
  if (app._padCast && (!frame || frame.cancel || app._padCast.hero !== app.myHero())) app._cancelAim();
  if (!pad) {
    app._heroPad = null;
    app._padActive = false;
  }
  return frame;
}

export function applyHeroPad(app, frame) {
  const {move, aim, cancel, position, released, center, attack, dodge} = frame;
  const hero = app.myHero();
  if (move.amount || position != null || center || attack || dodge) {
    app._padActive = true;
    if (!app._cameraPinned && !app._cameraLock) app._centerOnHero();
  }
  if (cancel) return;
  if (center) app._centerOnHero();
  if (dodge || attack) {
    app._cancelAim();
    const dir = aim.amount ? aim : move;
    if (dodge) app.issue({ t:'dodge',p:app.myPlayer,x:dir.x,z:dir.z });
    else {
      const reach = app.game.heroRange(hero);
      const ab = { target:'enemy', range:reach };
      const pick = app._padAim(hero,ab,aim);
      // A focus or hold takes over from the stick until it returns to
      // center or turns. Keep the same bearing from cancelling the order.
      if (pick.target) app.issue({t:'horder',p:app.myPlayer,k:'attack',id:pick.target.id,x:pick.target.x,z:pick.target.z});
      else app.issue({t:'hhalt',p:app.myPlayer,k:'hold'});
    }
    return;
  }
  if (position != null) {
    const slot = heroAbilitySlot(hero.def,position);
    if (!heroAbility(hero.def,slot)?.passive) {
      app._cancelAim();
      app.tryCast(slot);
      if (app.pendingAbility === slot) {
        app._padCast = { hero, slot, position, aim };
        setBannerAim(app.ui, heroAbility(hero.def,slot).name + ' · Aim with right stick · Release ' + shoulderLabels[position] + ' · B cancels');
      }
    }
  }
  const cast = app._padCast;
  if (!cast) return;
  if (app.pendingAbility !== cast.slot) { app._padCast = null; return; }
  cast.aim = aim;
  if (released & (1 << (cast.position+4))) {
    app._battlePick(null,true);
    app._cancelAim();
  }
}
