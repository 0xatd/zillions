import { actionFor, bindKey, CROWN_ITEM_KEYS, keyLabel, loadBinds } from '../keybinds.js';
import { mapPoint } from '../crown/command-map.js';
import { HEROES } from './heroes.js';
import { visible } from './sim.js';
import { clear, direction, dist, place, point as floorPoint, slide } from './sim-field.js';
import { castError, dashes } from './sim-spells.js';

export const label = action => keyLabel(loadBinds()[action]);
export const keyForSlot = slot => {
  const key = CROWN_ITEM_KEYS[slot];
  const action = actionFor(loadBinds(),key,'battle');
  return !action || action.startsWith('workers_') ? key : '';
};

export function helpKeys() {
  return [
    ['Right-click', 'Move or target an enemy'],
    [[1,2,3,4].map(n=>label('ability'+n)).join(' '), 'Use a spell. Left-click to aim, right-click to cancel.'],
    [label('dodge'), 'Dodge toward the cursor'],
    [label('attack_move')+' / '+label('hero_stop'), 'Attack on the way / stop'],
    [label('build'), 'Field shop · the fight continues'],
    [CROWN_ITEM_KEYS.map((_,i)=>keyForSlot(i)).filter(Boolean).join(' '), 'Use an active item'],
    [label('stance_rally')+' / Shift+click', 'Signal your partner on the field or map'],
    [label('camera_center')+' / '+label('camera_ally'), 'Follow yourself / your partner'],
    ['Wheel / middle drag', 'Zoom / pan'],
    [label('menu'), 'Cancel aim, close a panel or open the menu'],
    [label('character_sheet'), 'Scoreboard'],
  ];
}

const vectors={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]};
const point=p=>floorPoint(p.x,p.z);

// Actor heights in tiles. In the orthographic field each silhouette is
// upright on screen. Pick the full body at any zoom, plus the footprint.
const height={hero:3.58,boss:6.34,brute:2.89,mage:2.87,guard:2,raider:2};
export function pickTarget(g,seat,scene,p,sx,sy) {
  const base=scene.project(0,0);
  const tile=Math.abs(scene.project(1,0).x-base.x);
  const lift=base.y-scene.project(0,0,1).y;
  let best=1, target=null, depth=-Infinity;
  for (const u of [...g.heroes,...g.units]) {
    if (u.side===g.heroes[seat].side || u.hp<=0 || !visible(g,seat,u)) continue;
    const foot=scene.project(u.x,u.z), radius=u.radius || .8;
    const top=foot.y-lift*(height[u.kind] || 2)*.8;
    const dy=Math.max(0,top-sy,sy-(foot.y-.6*lift));
    const width=Math.max(12,tile*(radius*.64+.25));
    // For overlapping torsos the actor standing in front wins. At the
    // edge of a silhouette a direct hit on its neighbor still wins.
    const rank=Math.max(.28,Math.min(Math.hypot(foot.x-sx,dy)/width,dist(p,u)/(radius+.18)));
    if (rank<best || (rank===best && foot.y>depth)) {
      best=rank;
      depth=foot.y;
      target=u;
    }
  }
  return target;
}

export const dodge={name:'Dodge',level:1,detail:'Roll toward the cursor to evade danger.',mana:0,cooldown:9,range:5,radius:.75};
export function skill(h,slot) {
  return slot===4 ? dodge : HEROES[h.key].skills[slot];
}
export const cooldown=(h,slot)=>slot===4 ? h.dodgeCd : h.cd[slot];
function blocked(g,h,slot) {
  if (slot!==4) return castError(g,h,slot);
  if (h.root || h.stun || h.taunt) return 'Cannot dodge yet';
  if (h.dodgeCd>0) return 'Dodge in '+Math.ceil(h.dodgeCd)+'s';
  return '';
}

// Use the same wall and distance math as the order. A temporary coordinate
// pair lets the slider calculate the landing spot without moving a hero.
export function preview(g,h,slot,cursor) {
  const spell=skill(h,slot), line=!!spell.line;
  const moves=slot===4 || dashes[h.key]===slot;
  const range=moves && h.treasure ? 2 : spell.range;
  const target=point(cursor);
  const end=moves ? place(h) : direction(h,target,range,line);
  const moved=moves && slide(g,end,target,range);
  // Landing effects can fire in place. Only a dodge needs displacement,
  // while a line spell (including Blackthorn) still needs a direction.
  const reach=slot===4 ? moved : line ? dist(h,target)>=.05 : moves || clear(g,h,end);
  return {x:end.x,z:end.z,radius:spell.radius,range,slot,line,valid:reach && !blocked(g,h,slot)};
}

export function controls({canvas,map,scene,seat,on,read,send,panel,toggle,use,tell,pause}) {
  let arm=null, cursor=null, drag=null, nextMove=0, camera='self';
  const held=new Set(), doc=canvas.ownerDocument, view=doc.defaultView;
  const hero=()=>read().heroes[seat];
  const active=()=>read() && !read().outcome;
  const world=(x,y)=>scene.ground(x,y);
  const position=e=>e.currentTarget===map ? mapPoint(map,e) : world(e.clientX,e.clientY);
  const target=(e,p)=>pickTarget(read(),seat,scene,p,e.clientX,e.clientY);

  function cancel() {
    arm=scene.aim=scene.hover=null;
    canvas.style.cursor='';
  }
  function reset() {
    held.clear();
    cursor=drag=null;
    cancel();
  }
  function look(p) {
    camera=p ? 'free' : 'self';
    if (p) scene.center(p.x,p.z);
    else scene.center();
  }
  function partner() {
    const friend=read().heroes[seat^1];
    if (camera==='ally') return look();
    if (!friend.hp) return tell(friend.name+' returns in '+Math.ceil(friend.respawn)+'s');
    camera='ally';
    scene.center(friend.x,friend.z);
  }
  function pan(dx,dz) {
    camera='free';
    scene.pan(dx,dz);
  }
  function aim(type,slot) {
    if (type!=='ping' && hero().hp<=0) return tell('Wait for your return');
    const spell=slot==null ? null : skill(hero(),slot);
    const reason=spell && blocked(read(),hero(),slot);
    if (reason) return tell(reason);
    cancel();
    toggle('');
    drag=null;
    if (spell?.aim==='self') {
      send({type,slot,x:hero().x,z:hero().z});
      return;
    }
    arm={type,slot,spell};
    canvas.style.cursor='crosshair';
  }
  function release(p) {
    const {type,slot}=arm;
    cancel();
    const cmd={type,...point(p)};
    if (type==='cast') cmd.slot=slot;
    if (send(cmd)!==false && type==='attack') scene.mark(cmd.x,cmd.z,true);
  }
  function move(p,enemy) {
    const cmd=enemy ? {type:'attack',target:enemy.id} : {type:'move',...point(p)};
    if (send(cmd)!==false) scene.mark(enemy?enemy.x:cmd.x,enemy?enemy.z:cmd.z,!!enemy);
    nextMove=read().time+.13;
  }
  function destination(p,signal,march) {
    if (!active() || !p) return;
    if (signal) return send({type:'ping',...point(p)});
    if (march && arm) return cancel();
    if (arm) return release(p);
    if (march) return move(p);
    look(p);
  }
  function press(e) {
    if (!active() || drag) return;
    e.preventDefault();
    if (doc.activeElement?.closest('.uk-hud')) doc.activeElement.blur();
    const mini=e.currentTarget===map;
    const p=position(e);
    if (!p) return;
    if (e.button===2 && arm) return cancel();
    if (e.button===1 || (mini && !arm && !e.shiftKey && e.button===0)) {
      drag={id:e.pointerId,kind:mini?'map':'pan',p};
      e.currentTarget.setPointerCapture(e.pointerId);
      if (mini) look(p);
      return;
    }
    if (e.button!==0 && e.button!==2) return;
    if (e.shiftKey) {
      send({type:'ping',...point(p)});
      return;
    }
    if (arm) return release(p);
    if (!hero().hp) return;
    const enemy=!mini && target(e,p);
    move(p,enemy);
    if (e.button===2 && !enemy) {
      drag={id:e.pointerId,kind:'move',p};
      e.currentTarget.setPointerCapture(e.pointerId);
    }
  }
  function pointer(e) {
    if (!active()) return;
    if (e.currentTarget===canvas) cursor={clientX:e.clientX,clientY:e.clientY};
    if (!drag || e.pointerId!==drag.id) return;
    const p=position(e);
    if (!p) return;
    if (drag.kind==='map') look(p);
    else if (drag.kind==='pan') pan(drag.p.x-p.x,drag.p.z-p.z);
    else if (read().time>=nextMove && Math.hypot(drag.p.x-p.x,drag.p.z-p.z)>.5) {
      drag.p=p;
      move(p);
    }
  }
  for (const surface of [canvas,map]) {
    on(surface,'contextmenu',e=>e.preventDefault());
    on(surface,'pointerdown',press);
    on(surface,'pointermove',pointer);
    on(surface,'pointerleave',()=>{cursor=scene.hover=scene.aim=null;});
    for (const kind of ['pointerup','lostpointercapture','pointercancel']) {
      on(surface,kind,e=>{if (e.pointerId===drag?.id) drag=null;});
    }
  }
  on(canvas,'wheel',e=>{
    if (!active() || e.ctrlKey) return;
    e.preventDefault();
    scene.zoom(Math.sign(e.deltaY));
  },{passive:false});
  on(view,'blur',reset);
  on(view,'keydown',e=>{
    if (!active() || e.defaultPrevented || e.isComposing || e.altKey || e.ctrlKey || e.metaKey ||
        e.target.closest?.('input,select,textarea,[contenteditable="true"]')) return;
    const key=bindKey(e), action=actionFor(loadBinds(),key,'battle');
    const item=CROWN_ITEM_KEYS.indexOf(key);
    let run;
    if (action==='menu') run=arm ? cancel : panel() ? ()=>toggle('',true) : pause;
    else if (action==='pause') run=pause;
    else if (action==='build') run=()=>toggle('shop',true);
    else if (action==='character_sheet') run=()=>toggle('scores',true);
    else if (action==='camera_center' || action==='select_hero') run=()=>look();
    else if (action==='camera_ally') run=partner;
    else if (action==='camera_keep') run=()=>look(read().bases[hero().side]);
    else if (action==='stance_rally') run=()=>aim('ping');
    else if (action==='hero_stop' || action==='hero_hold') run=()=>{reset();send({type:'stop'});};
    else if (action==='attack_move') run=()=>aim('attack');
    else if (action==='dodge') run=()=>{
      aim('dodge',4);
      const p=cursor && world(cursor.clientX,cursor.clientY);
      if (arm?.type==='dodge' && p) release(p);
    };
    else if (action?.startsWith('ability')) run=()=>aim('cast',Number(action.at(-1))-1);
    else if (item>=0 && keyForSlot(item)) run=()=>use(item);
    else if (vectors[action?.split('_')[1]]) run=()=>held.add(action);
    if (!run) return;
    e.preventDefault();
    if (!e.repeat) run();
  },{capture:true});
  on(view,'keyup',e=>held.delete(actionFor(loadBinds(),bindKey(e),'battle')));
  function update(dt) {
    const g=read(), h=hero(), ally=g.heroes[seat^1];
    if (camera==='ally') {
      if (!ally.hp) look();
      else scene.center(ally.x,ally.z);
    }
    if (!h.hp && arm?.type!=='ping') cancel();
    if (held.size) {
      for (const kind of ['camera','move']) {
        let dx=0,dz=0;
        for (const [dir,[x,z]] of Object.entries(vectors)) {
          if (held.has(kind+'_'+dir)) {dx+=x;dz+=z;}
        }
        const length=Math.hypot(dx,dz);
        if (!length) continue;
        if (kind==='camera') pan(dx*dt*22/length,dz*dt*22/length);
        else if (h.hp && g.time>=nextMove) move(point({x:h.x+dx*2.2/length,z:h.z+dz*2.2/length}));
      }
    }
    const p=cursor && world(cursor.clientX,cursor.clientY);
    const spell=arm?.spell;
    scene.aim=p && spell ? preview(g,h,arm.slot,p) : null;
    const enemy=!arm && p && target(cursor,p);
    scene.hover=enemy?.id ?? null;
    canvas.style.cursor=arm ? 'crosshair' : enemy ? 'pointer' : '';
  }
  return {cancel,reset,aim,look,partner,destination,update,get arm(){return arm;},get camera(){return camera;}};
}
