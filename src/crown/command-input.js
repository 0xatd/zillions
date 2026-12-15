import { actionFor, bindKey, CROWN_ITEM_KEYS, keyLabel, loadBinds } from '../keybinds.js';
import { mapPoint } from './command-map.js';

const binds = () => loadBinds();
export const label = action => keyLabel(binds()[action]);
const rebound = action => action && !action.startsWith('workers_');

export function slotLabel(slot) {
  const key = CROWN_ITEM_KEYS[slot];
  return rebound(actionFor(binds(),key,'battle')) ? '' : key;
}

// Prefer a visible opponent under the cursor to the patch of ground behind
// the model. Ignore the hidden entries also excluded by the renderer.
export function pickFoe(g,scene,spot,sx,sy,coarse) {
  let pick = null, best = Infinity;
  for (const unit of g.units) {
    if (unit.side !== 1 || unit.hidden || unit.hp <= 0) continue;
    const height = unit.kind === 'boss' ? 1.5 : .85;
    const center = scene.project(unit.x,unit.z,height);
    if (!center) continue;
    const pixels = Math.hypot(center.x-sx,center.y-sy);
    const radius = (coarse ? 23 : 14) + 6 * unit.radius;
    const gap = Math.hypot(unit.x-spot.x,unit.z-spot.z);
    const rank = Math.min(pixels / radius, gap / (unit.radius + .24));
    if (rank <= 1 && rank < best) { best=rank; pick=unit; }
  }
  if (pick) return pick;
  return g.structures.find(b => b.side===1 && b.hp > 0 && !['wall','post'].includes(b.kind)
    && Math.abs(b.x-spot.x) <= b.w/2 && Math.abs(b.z-spot.z) <= b.d/2);
}

const vectors = {up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]};

export function battleInput(api) {
  const {canvas,map,g,scene,send,books,tell,audio,signal,readPanel,menu,shop,use,mute,announce} = api;
  let point = null, arm = null, pressed = null, nextMove = 0, free = false;
  let tracking = false, portrait = false;
  const held = new Set(), touches = new Map();
  const accepts = () => !readPanel() && !g.outcome;
  function camera(x,z) {
    tracking=false;
    if (!portrait) scene.hover=null;
    free = x != null;
    scene.center(x,z);
  }
  function locateAlly() {
    const c=g.companion;
    if (!c || tracking) return camera();
    if (c.hp<=0) return tell(c.name+' returns in '+Math.ceil(c.respawn)+'s');
    camera(c.x,c.z);
    tracking=true;
    scene.hover=c.id;
  }
  function highlightAlly(value) {
    portrait=value;
    scene.hover=(portrait || tracking) && g.companion.hp>0 ? g.companion.id : null;
  }
  function pan(dx,dz) {
    scene.pan(dx,dz);
    tracking=false;
    free=true;
  }
  function reset() {
    held.clear();
    touches.clear();
    pressed = null;
    point = null;
    cancel();
  }
  function span() {
    const [a,b]=touches.values();
    return a && b ? Math.hypot(a.x-b.x,a.y-b.y) : 0;
  }
  // A second finger owns the gesture until both fingers lift. Releasing
  // a pinch must never cast the armed spell or issue a movement order.
  function pinch(e) {
    if (e.currentTarget!==canvas || e.pointerType!=='touch') return false;
    const before=span();
    touches.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if (touches.size<2) return false;
    if (e.type==='pointerdown') canvas.setPointerCapture(e.pointerId);
    pressed=point=scene.hover=scene.aim=null;
    const distance=span();
    if (before>5 && distance>5) scene.zoom(700*Math.log(before/distance));
    return true;
  }
  function cancel() {
    arm = scene.aim = scene.hover = null;
    canvas.style.cursor='';
  }
  function preview() {
    const c=g.companion;
    const highlight=c?.hp>0 && (portrait || tracking) && !arm;
    if (!point) {
      scene.hover=highlight?c.id:null;
      return;
    }
    const {x,y,coarse} = point;
    const spot = scene.ground(x,y);
    if (!spot) { scene.aim = scene.hover = null; return; }
    const foe=arm && arm.type!=='attack' ? null : pickFoe(g,scene,spot,x,y,coarse);
    scene.hover=foe?.id ?? null;
    if (c?.hp>0 && !foe && !arm) {
      const at=scene.project(c.x,c.z,.9);
      if (highlight || Math.hypot(at.x-x,at.y-y)<23) scene.hover=c.id;
    }
    if (arm) {
      const h = g.hero;
      const distance = Math.hypot(spot.x-h.x,spot.z-h.z);
      const scale = arm.range && distance > arm.range ? arm.range/distance : 1;
      scene.aim = {x:h.x+(spot.x-h.x)*scale,z:h.z+(spot.z-h.z)*scale,
        range:arm.range,r:arm.radius,valid:true,slot:arm.slot};
    }
    canvas.style.cursor = arm || foe ? 'crosshair' : '';
  }
  function act(spot,foe) {
    if (!spot) return;
    const {x,z}=spot;
    let command;
    if (arm && arm.type!=='attack') command = { type:arm.type,slot:arm.slot,x,z };
    else if (foe) command = { type:'attack',target:foe.id,x:foe.x,z:foe.z };
    else command = { type:arm ? 'attack' : 'move',x,z };
    if (send(command)) {
      if (command.type==='attack' || command.type==='move') scene.mark?.(command.x,command.z);
      cancel();
    }
  }
  function select(type,slot,quick=false) {
    if (!accepts()) return;
    const h = g.hero;
    if (h.hp<=0) return;
    if (arm && arm.type===type && arm.slot===slot) {
      if (quick && point) act(scene.ground(point.x,point.y));
      else cancel();
      return;
    }
    cancel();
    let def;
    if (type === 'cast') {
      def = books[slot];
      if (h.level < def.level) return tell(def.name + ' unlocks at level ' + def.level);
      if (h.cd[slot] > 0) return tell(def.name + ' ready in ' + Math.ceil(h.cd[slot]) + 's');
      if (h.mana < def.mana) return tell('Need ' + Math.ceil(def.mana-h.mana) + ' more mana');
      if (def.aim==='self') { send({type,slot}); return; }
    } else if (type==='dodge') {
      if (h.dodgeCd>0) return tell('Dodge ready in ' + Math.ceil(h.dodgeCd) + 's');
      def = {name:'Dodge',range:5,radius:.7};
    } else def = {name:'Attack move',range:0,radius:.7};
    arm = { type,slot,...def };
    if (quick && point && type === 'dodge') act(scene.ground(point.x,point.y));
    else preview();
  }
  function field(e) {
    if (!accepts() || e.button > 2 || pinch(e) || !e.isPrimary) return;
    e.preventDefault();
    audio.start();
    const onMap = e.currentTarget===map;
    if (e.button===2 && arm) { cancel(); return; }
    if (e.button===2) {
      const spot=onMap?mapPoint(map,e):scene.ground(e.clientX,e.clientY);
      if (!spot) return;
      const target=onMap?null:pickFoe(g,scene,spot,e.clientX,e.clientY,false);
      act(spot,target);
      if (!onMap && !target) {
        pressed={id:e.pointerId,x:e.clientX,y:e.clientY,walk:true,next:g.time+.16};
        canvas.setPointerCapture(e.pointerId);
      }
      return;
    }
    if (onMap) {
      const at = mapPoint(map,e);
      if (arm) { act(at); return; }
      camera(at.x,at.z);
    }
    pressed = {onMap,id:e.pointerId,x:e.clientX,y:e.clientY,pan:e.button===1};
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function move(e) {
    if (!accepts() || pinch(e) || !e.isPrimary) return;
    const x=e.clientX, y=e.clientY, coarse=e.pointerType!=='mouse';
    if (pressed && pressed.id===e.pointerId) {
      if (pressed.walk) {
        if (!arm && g.time>=pressed.next && Math.hypot(x-pressed.x,y-pressed.y)>8) {
          act(scene.ground(x,y));
          Object.assign(pressed,{x,y,next:g.time+.14});
        }
        point={x,y,coarse};
        return;
      }
      if (pressed.onMap) {
        const at = mapPoint(map,e);
        camera(Math.min(80,Math.max(0,at.x)),Math.min(64,Math.max(0,at.z)));
        return;
      }
      if ((!arm && Math.hypot(x-pressed.x,y-pressed.y) > (coarse ? 15 : 8)) || pressed.pan) {
        const from=scene.ground(pressed.x,pressed.y), to=scene.ground(x,y);
        if (from && to) pan(from.x-to.x,from.z-to.z);
        Object.assign(pressed,{pan:true,x,y});
        return;
      }
    }
    if (e.currentTarget===canvas) point={x,y,coarse};
  }
  function release(e) {
    touches.delete(e.pointerId);
    if (e.pointerId !== pressed?.id || !e.isPrimary) return;
    const previous = pressed;
    pressed = null;
    if (!accepts() || previous.pan || previous.onMap || previous.walk) return;
    const x=e.clientX, y=e.clientY, coarse=e.pointerType!=='mouse';
    const spot = scene.ground(x,y);
    if (spot) act(spot,pickFoe(g,scene,spot,x,y,coarse));
    if (coarse) point = null;
  }
  function keydown(e) {
    if (e.defaultPrevented || e.isComposing || e.altKey || e.metaKey || e.ctrlKey || g.outcome) return;
    const key=bindKey(e), action=actionFor(binds(),key,'battle');
    const panel=readPanel();
    let call;
    if (action==='menu' || action==='pause') {
      call=()=>action==='menu' && arm ? cancel() : menu();
    } else if (action==='mute') call=mute;
    else if (action==='build' || action==='character_sheet') call=shop;
    else if (!panel) {
      const slot = CROWN_ITEM_KEYS.indexOf(key);
      if (slot>=0 && !rebound(action)) call=()=>use(slot);
      else if (action?.startsWith('ability')) call=()=>select('cast',Number(action.slice(-1))-1,true);
      else if (action==='camera_center' || action==='select_hero') call=()=>camera();
      else if (g.companion && (action==='camera_keep' || action==='camera_ally')) call=locateAlly;
      else if (action==='camera_keep' && g.keep) call=()=>camera(g.keep.x,g.keep.z);
      else if (action==='attack_move') call=()=>select('attack');
      else if (action==='dodge') call=()=>select('dodge',undefined,true);
      else if (action==='hero_stop' || action==='hero_hold') call=()=>{ cancel(); send({type:'stop'}); };
      else if (vectors[action?.split('_')[1]]) call=()=>held.add(action);
    }
    if (!call) return;
    e.preventDefault(); e.stopPropagation();
    if (e.repeat) return;
    audio.start(); call();
  }
  function update(dt) {
    if (!accepts()) return;
    if (g.hero.hp<=0) cancel();
    if (tracking) {
      if (g.companion.hp>0) scene.center(g.companion.x,g.companion.z);
      else camera();
    }
    if (held.size) {
      for (const kind of ['camera','move']) {
        let dx=0,dz=0;
        for (const action of held) {
          if (!action.startsWith(kind+'_')) continue;
          const [x,z]=vectors[action.split('_')[1]];
          dx+=x; dz+=z;
        }
        if (!dx && !dz) continue;
        const norm=Math.hypot(dx,dz);
        if (kind==='camera') pan(dx*26*dt/norm,dz*26*dt/norm);
        else if (nextMove <= g.time && g.hero.hp>0) {
          nextMove=g.time+.13;
          send({type:'move',x:g.hero.x+dx*1.65/norm,z:g.hero.z+dz*1.65/norm});
        }
      }
    }
    preview();
  }
  const on=(el,name,fn,options) => el.addEventListener(name,fn,{signal,...options});
  function lost(e) {
    touches.delete(e.pointerId);
    if (pressed?.id===e.pointerId) pressed=null;
  }
  for (const el of [canvas,map]) {
    on(el,'pointerdown',field);
    on(el,'pointermove',move);
    on(el,'pointerup',release);
    on(el,'pointercancel',lost);
    on(el,'lostpointercapture',lost);
    on(el,'contextmenu',e=>e.preventDefault());
  }
  on(canvas,'pointerleave',()=>{ point=scene.aim=scene.hover=null;canvas.style.cursor=''; });
  on(canvas,'wheel',e=>{ if (accepts() && !e.ctrlKey) {e.preventDefault();scene.zoom(e.deltaY);} },{passive:false});
  on(window,'keydown',keydown,{capture:true});
  on(window,'keyup',e=>held.delete(actionFor(binds(),bindKey(e),'battle')));
  on(window,'blur',reset);
  on(document,'visibilitychange',()=>{ if (document.hidden && accepts()) announce(); });
  return { select, cancel, reset, camera, update, locateAlly, highlightAlly,
    get arm(){return arm;},get free(){return free;}, get tracking(){return tracking;} };
}
