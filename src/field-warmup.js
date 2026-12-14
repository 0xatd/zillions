import { Color } from 'three';
import { watchmen } from './briarford-watch.js';

// An empty InstancedMesh has no instanceColor until its first setColorAt.
// Compile the variant these pools actually draw, without showing a guard,
// overwriting a restored tint or applying a simulated hit.
function prepareFieldColors(app) {
  app._ensureProjectiles();
  const batches = [app.barFg, app.corpseMesh, app._projCore, app._projTrail];
  for (const type of Object.keys(watchmen)) {
    const set = app.horde.sets[type];
    if (set) batches.push(...set.meshes);
  }
  const white = new Color(0xffffff);
  for (const mesh of batches) {
    if (!mesh.count && !mesh.instanceColor) mesh.setColorAt(0, white);
  }
}

export function compileBattlefield(app) {
  const { renderer, scene, camera, tacticalVisuals } = app;
  if (app.game.conquest) prepareFieldColors(app);
  if (!app.game.conquest || tacticalVisuals.preset.post !== 'full') {
    return renderer.compileAsync(scene, camera);
  }
  // High draws into the composer's linear buffer. The output color
  // space is part of the shader cache key.
  // Three submits the programs synchronously and polls their readiness
  // asynchronously. Restore the target before yielding to the loading UI.
  const previous = renderer.getRenderTarget();
  try {
    renderer.setRenderTarget(tacticalVisuals.composer.readBuffer);
    return renderer.compileAsync(scene, camera);
  } finally {
    renderer.setRenderTarget(previous);
  }
}
