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

export function plotUnderPointer(view, e) {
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
  const candidates = new Map();
  for (const [id, rec] of view.plotMeshes) {
    if (rec.group?.visible) candidates.set(rec.group, { id, building: false });
  }
  for (const rec of view.buildingMeshes.values()) {
    if (rec.b?.plotId != null && rec.mesh?.visible) candidates.set(rec.mesh, { id: rec.b.plotId, building: true });
  }
  let marker = null;
  const hits = ray.intersectObjects([...candidates.keys()], true);
  findMarker: for (const hit of hits) {
    for (let node = hit.object; node; node = node.parent) {
      if (combinedArms && !node.visible) break;
      const found = candidates.get(node);
      if (!found) continue;
      const plot = game.plots.find(item => item.id === found.id);
      if (!eligible(plot)) break;
      if (found.building || !combinedArms) return plot;
      marker = plot;
      break findMarker;
    }
  }

  const hit = ray.intersectObject(view.terrain, true)[0];
  if (!hit) return marker;
  const { x, z } = hit.point;
  if (combinedArms) {
    // A neighboring cost sprite can project over a production pad at phone
    // zoom. A tap inside the foundation's footprint selects that pad.
    const pad = game.plots.find(plot => plot.tier === 0
      && (plot.kind === 'motor_pool' || plot.kind === 'airfield')
      && x >= plot.x && x < plot.x + plot.size && z >= plot.z && z < plot.z + plot.size
      && eligible(plot));
    if (pad) return pad;
  }
  if (marker) return marker;
  // Zoomed out, a plot is a dozen pixels wide: a click a little off its ring
  // should still take it. The pad stays about ten screen pixels.
  const pad = plotPickPad(view, hit.point);
  let best = null;
  let bestDist = Infinity;
  for (const plot of view.game.plots) {
    if (!eligible(plot)) continue;
    let dist = Infinity;
    if (plot.kind === 'wall') {
      const anchor = plot.anchor || plot.gate || [plot.cx, plot.cz];
      dist = Math.hypot(x - (anchor[0] + 0.5), z - (anchor[1] + 0.5));
      const onTile = plot.tiles?.some(([tx, tz]) => Math.abs(x - tx - 0.5) < 0.75 && Math.abs(z - tz - 0.5) < 0.75);
      if (!onTile && dist > Math.max(1.6, pad)) continue;
    } else if (x < plot.x - pad || x > plot.x + plot.size + pad || z < plot.z - pad || z > plot.z + plot.size + pad) {
      continue;
    } else dist = Math.hypot(x - plot.cx, z - plot.cz);
    if (dist < bestDist) { bestDist = dist; best = plot; }
  }
  return best;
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
