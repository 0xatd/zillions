import * as THREE from 'three';
import { combinedArmsFor } from './combined-arms.js';
import { pickPadForPixels } from './combat-input.js';

const padProbe = new THREE.Vector3();

// A founding flag under the pointer: anywhere inside its gold ring counts,
// so the flag is easy to hit from the usual camera distance.
export function siteUnderPointer(view, e) {
  if (!view.game || view.game.castleCapture || view.game.phase !== 'found' || !view.terrain || !view.camera) return null;
  const rect = view.canvas.getBoundingClientRect();
  const pointer = new THREE.Vector2((e.clientX - rect.left) / rect.width * 2 - 1, 1 - (e.clientY - rect.top) / rect.height * 2);
  const ray = new THREE.Raycaster();
  ray.setFromCamera(pointer, view.camera);
  const hit = ray.intersectObject(view.terrain, true)[0];
  if (!hit) return null;
  // The site marker's ring is 6 tiles across.
  let best = -1;
  let bestDist = 6 * 6;
  view.map.sites.forEach((s, i) => {
    const d = (hit.point.x - s.x) ** 2 + (hit.point.z - s.z) ** 2;
    if (d <= bestDist) { bestDist = d; best = i; }
  });
  return best < 0 ? null : best;
}

export function plotUnderPointer(view, e, { exactOnly = false } = {}) {
  if (!view.game || !view.terrain || !view.camera) return null;
  const rect = view.canvas.getBoundingClientRect();
  const pointer = new THREE.Vector2((e.clientX - rect.left) / rect.width * 2 - 1, 1 - (e.clientY - rect.top) / rect.height * 2);
  const ray = new THREE.Raycaster();
  ray.setFromCamera(pointer, view.camera);
  // Tall visible buildings take precedence over the ground behind them.
  const game = view.game;
  const combinedArms = combinedArmsFor(game.levelId, game.mode);
  const eligible = plot => plot && game._ownsPlot(view.myPlayer, plot)
    && game.firstSiegePlotVisible(plot) && !game.plotLocked(plot);
  const plotsById = new Map(game.plots.map(plot => [plot.id, plot]));
  const candidates = new Map();
  for (const [id, rec] of view.plotMeshes) {
    if (rec.group?.visible) candidates.set(rec.group, { id, building: false });
  }
  for (const rec of view.buildingMeshes.values()) {
    if (rec.b?.plotId != null && rec.mesh?.visible) candidates.set(rec.mesh, { id: rec.b.plotId, building: true });
  }

  const land = view.terrain.getObjectByName('terrain');
  const landHit = land ? ray.intersectObject(land, false)[0] : null;
  const terrainHits = ray.intersectObject(view.terrain, true);
  const groundHit = landHit || terrainHits[0];
  const landDistance = landHit?.distance ?? Infinity;
  let builtHit = null;
  let marker = null;
  for (const hit of ray.intersectObjects([...candidates.keys()], true)) {
    if (hit.distance > landDistance + .04) break;
    for (let node = hit.object; node?.visible; node = node.parent) {
      const found = candidates.get(node);
      if (!found) continue;
      const plot = plotsById.get(found.id);
      if (eligible(plot)) {
        if (found.building) builtHit = { plot, distance: hit.distance };
        else marker ??= plot;
      }
      break;
    }
    if (builtHit) break;
  }

  // Authored fortifications sit in the terrain scene, outside the regular
  // building mesh pool. Walk up from the actual mesh to its section tag.
  for (const hit of terrainHits) {
    if (hit.distance > Math.min(landDistance + .04, builtHit?.distance ?? Infinity)) break;
    let plot = null;
    let visible = true;
    for (let node = hit.object; node && node !== view.terrain; node = node.parent) {
      if (!node.visible) { visible = false; break; }
      if (node.userData.plotId != null && !plot) plot = plotsById.get(node.userData.plotId);
    }
    if (visible && plot?.ruinSection && eligible(plot)) return plot;
  }
  if (builtHit) return builtHit.plot;
  if (!groundHit) return exactOnly ? null : marker;
  const { x, z } = groundHit.point;
  if (combinedArms) {
    // A neighboring cost sprite can project over a production pad at phone
    // zoom. A tap inside the foundation's footprint selects that pad.
    const pad = game.plots.find(plot => plot.tier === 0
      && (plot.kind === 'motor_pool' || plot.kind === 'airfield')
      && x >= plot.x && x < plot.x + plot.size && z >= plot.z && z < plot.z + plot.size
      && eligible(plot));
    if (pad) return pad;
  }
  // Prefer the footprint under the cursor to a nearby glow or cost marker.
  // A wall segment at the end of a long plot uses the clicked tile, not the
  // plot's central banner, when resolving nearby structures.
  const pad = plotPickPad(view, groundHit.point);
  let exact = null, exactDist = Infinity, nearby = null, nearbyDist = Infinity;
  for (const plot of game.plots) {
    if (!eligible(plot)) continue;
    let dist = Infinity;
    let inside = false;
    if (plot.kind === 'wall') {
      for (const [tx, tz] of plot.tiles || []) {
        const dx = Math.abs(x - tx - .5), dz = Math.abs(z - tz - .5);
        dist = Math.min(dist, Math.hypot(dx, dz));
        if (dx <= .5 && dz <= .5) inside = true;
      }
      if (!inside && dist > Math.max(1.6, pad)) continue;
    } else {
      if (x < plot.x - pad || x > plot.x + plot.size + pad || z < plot.z - pad || z > plot.z + plot.size + pad) continue;
      inside = x >= plot.x && x < plot.x + plot.size && z >= plot.z && z < plot.z + plot.size;
      dist = Math.hypot(x - plot.cx, z - plot.cz);
    }
    if (inside && dist < exactDist) { exact = plot; exactDist = dist; }
    if (dist < nearbyDist) { nearby = plot; nearbyDist = dist; }
  }
  return exact || (exactOnly ? null : marker || nearby);
}

// How many world tiles ten screen pixels cover at a ground point. Used as
// the pick pad so a zoomed-out camera keeps plots clickable.
function plotPickPad(view, point) {
  const rect = view.canvas.getBoundingClientRect();
  const a = point.clone().project(view.camera);
  const b = point.clone().add(padProbe.set(1, 0, 0)).project(view.camera);
  const pxPerTile = Math.hypot((b.x - a.x) * rect.width / 2, (b.y - a.y) * rect.height / 2);
  return pickPadForPixels(pxPerTile);
}
