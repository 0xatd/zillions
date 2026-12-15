// One field label repeats the active instruction's destination. Coordinates
// come only from public landmarks. The renderer has already culled hidden
// heroes before handing us the visible nameplates.
// The post standard sits on the back edge of its public capture ring.
const postTip = 4.42;
const postPole = post => post.z - post.radius + .63;
const clamp = (x, lo, hi) => Math.max(lo, Math.min(x, hi));

export function placeWaypoint(goal, flag, width, height, hud, heroes, here = false, flags = []) {
  if (!Number.isFinite(goal.x + goal.y + flag.x + flag.y)) return null;
  const compact = height <= 480 || width <= 600;
  const w = here ? 24 : hud.large ? 136 : compact ? 96 : 116;
  const h = here ? 24 : hud.large ? 32 : compact ? 24 : 28;
  // Clear the brass pointer, including when it turns along a short edge.
  const padX = here ? 18 : w / 2 + 24, padY = here ? 18 : h / 2 + 24;
  if (width <= 2 * padX || height <= 2 * padY) return null;
  let bottom = height - padY;
  // Keep even a distant destination in the field above the command deck.
  for (const b of hud.labels) {
    if (b.top > height/2 && b.right-b.left > width/3) bottom = Math.min(bottom, Math.floor(b.top-padY-6));
  }
  const boxes = [...hud.labels, ...flags];
  for (const {x,y,foot,radius,px,py,height,half} of heroes) {
    boxes.push({ left:px-half, right:px+half, top:py-height, bottom:py },
      { left:x-radius, right:x+radius, top:y, bottom:foot+radius/2 });
  }
  // Even on a tiny landscape screen leave the middle of the ring clear.
  boxes.push({ left:goal.x-12, right:goal.x+12, top:goal.y-12, bottom:goal.y+12 });

  // Slide from a compass bearing at the screen edge to just above the
  // flag as the court comes into view, including approaches from the south.
  const dx = goal.x - width/2, dy = goal.y - height/2;
  const edge = 1 / Math.max(1, Math.abs(dx)/(width/2-padX), Math.abs(dy)/(height/2-padY));
  const anchor = clamp((Math.min(flag.x,width-flag.x)+80)/160, 0, 1);
  const x = Math.round(clamp((width/2+dx*edge)*(1-anchor) + flag.x*anchor, padX, width-padX));
  const y = Math.round(clamp((height/2+dy*edge)*(1-anchor) + (flag.y-padY-5)*anchor, padY, bottom));
  let best = null, score = Infinity;
  function consider(cx, cy) {
    if (cx < padX || cx > width-padX || cy < padY || cy > bottom) return;
    const cost = (cx-x)**2 + (cy-y)**2;
    if (cost >= score) return;
    for (const b of boxes) {
      if (cx+padX > b.left && cx-padX < b.right && cy+padY > b.top && cy-padY < b.bottom) return;
    }
    score = cost;
    best = {x:cx, y:cy, w, h, angle:Math.atan2(goal.y-cy,goal.x-cx)};
  }
  consider(x,y);
  if (!best) {
    // Slide along a blocked edge, preferring the spot nearest the flag.
    for (const b of boxes) {
      consider(x, Math.ceil(b.bottom+padY));
      consider(x, Math.floor(b.top-padY));
      consider(Math.ceil(b.right+padX), y);
      consider(Math.floor(b.left-padX), y);
    }
    for (const other of flags) {
      // A different post can line up exactly beneath the objective strip.
      for (const b of boxes) {
        const cy = Math.ceil(b.bottom+padY);
        consider(Math.floor(other.left-padX),cy);
        consider(Math.ceil(other.right+padX),cy);
      }
    }
    if (!best) {
      for (const cx of [width-padX,padX]) {
        consider(cx, Math.round(height/2));
        consider(cx, bottom);
        for (const b of boxes) {
          consider(cx, Math.floor(b.top-padY));
          consider(cx, Math.ceil(b.bottom+padY));
        }
      }
    }
  }
  return best;
}

function project(app, point, x, y, z) {
  point.set(x,y,z).project(app.camera);
  // Perspective reverses the bearing behind the camera.
  const sign = point.z > 1 ? -1 : 1;
  return { x:(1+sign*point.x)*innerWidth/2, y:(1-sign*point.y)*innerHeight/2 };
}

function mount(app) {
  const el = document.createElement('div');
  el.id = 'field-waypoint';
  el.setAttribute('aria-hidden','true');
  el.innerHTML = '<span></span><svg viewBox="0 0 20 20"><path d="M1 1 19 10 1 19 5 10Z"/><path d="M6 10 16 10 3 17Z"/></svg>';
  app.ui.root.append(el);
  return { game:app.game, point:app.camera.position.clone(), el, arrow:el.lastChild, name:el.firstChild };
}

export function updateFieldWaypoint(app) {
  const { game, ui, _hudInsetsCache:hud } = app;
  const guide = ui.guide;
  const active = game?.conquest && !game.over && !app.replay && !app.mpRole && !app.netMode
    && guide?.game === game && ui.root.classList.contains('learning-conquest');
  if (ui.fieldWaypoint && (!active || ui.fieldWaypoint.game !== game)) {
    ui.fieldWaypoint.el.remove();
    ui.fieldWaypoint = null;
  }
  if (!active) return;
  const target = guide.target;
  const hero = app.myHero();
  const hide = () => { if (ui.fieldWaypoint?.el.hidden === false) ui.fieldWaypoint.el.hidden = true; };
  if (!Number.isInteger(target) || target < -2 || target > 2 || !hud || guide.waiting || ui.banners?.objective?.hidden
      || app.paused || app._preparingBattlefield || !ui.overlayHidden() || ui._upgradesOpen
      || app.pendingAbility != null || app._attackMoveArmed || app._rallyArmed || app._zoneArmed
      || !hero || hero.dead || (ui._heroIndicatorEl && !ui._heroIndicatorEl.classList.contains('hidden'))) return hide();

  const mark = ui.fieldWaypoint ||= mount(app);
  const home = app.myPlayer >> 1;
  const site = target < 0 ? game.map.sites[target === -1 ? home : 1-home] : game.conquest.sites[target];
  const {x,z} = site;
  const ground = app.map.groundY(x,z);
  const goal = project(app,mark.point,x,ground,z);
  // Finials of makeStandard and the Keep's pennant pole.
  const flag = target < 0 ? project(app,mark.point,x,ground+8.14,z-.055)
    : project(app,mark.point,x,ground+postTip,postPole(site));
  // Once standing in the ring the instruction already names it. Keep
  // only a small point above the pennant, leaving the fight unobscured.
  const here = target >= 0 && Math.hypot(hero.x-x,hero.z-z) <= site.radius;
  // All three posts line up north to south. Avoid labeling one pennant
  // with the name of a different post beyond it.
  const flags = [];
  if (!here) for (const post of game.conquest.sites) {
    if (post === site) continue;
    const y = app.map.groundY(post.x,post.z), pole = postPole(post);
    const top = project(app,mark.point,post.x-.2,y+postTip,pole);
    const base = project(app,mark.point,post.x+2.2,y,pole);
    if (top.y < innerHeight && base.y > 0 && top.x < innerWidth && base.x > 0) {
      flags.push({left:top.x, right:base.x, top:top.y, bottom:base.y});
    }
  }
  const pos = placeWaypoint(goal,flag,innerWidth,innerHeight,hud,app.fieldArt?.labels || [],here,flags);
  if (!pos) return hide();
  const title = target === -1 ? 'Your Keep' : target === -2 ? 'Enemy Keep' : site.name;
  if (mark.name.textContent !== title) mark.name.textContent = title;
  const resized = mark.width !== pos.w;
  if (resized) {
    mark.width = pos.w;
    mark.el.classList.toggle('here',here);
    mark.el.style.width = pos.w + 'px';
    mark.el.style.height = pos.h + 'px';
  }
  if (mark.el.hidden) mark.el.hidden = false;
  if (resized || mark.x !== pos.x || mark.y !== pos.y) {
    mark.x = pos.x;
    mark.y = pos.y;
    mark.el.style.transform = 'translate(' + (pos.x-pos.w/2) + 'px,' + (pos.y-pos.h/2) + 'px)';
  }
  // Put the arrow on the edge the bearing intersects. Round away
  // sub-degree camera drift so a stationary marker needs no DOM writes.
  const angle = Math.round(pos.angle * 180 / Math.PI);
  if (resized || mark.angle !== angle) {
    mark.angle = angle;
    const radians = angle * Math.PI / 180;
    const distance = here ? 0 : Math.min((pos.w/2+10) / Math.abs(Math.cos(radians)),
      (pos.h/2+10) / Math.abs(Math.sin(radians)));
    mark.arrow.style.transform = 'rotate(' + angle + 'deg) translateX(' + distance + 'px)';
  }
}
