import * as THREE from 'three';
import { previewClip, previewMotion } from './hero-preview.js';
import { stageEffects } from './hero-stage-effects.js';
import { briarfordUnit } from './briarford-art.js';

// The longest axis of a box misses objects swept out to one side,
// e.g. a hand-held crystal turning towards the camera. Measure the radial
// extent of the actual mesh before yaw to fit the full turn, even on mobile.
export function framingRadius(node, x = 0, z = 0) {
  node.updateMatrixWorld(true);
  const v = new THREE.Vector3();
  let squared = 0;
  node.traverse(mesh => {
    const position = mesh.geometry?.attributes.position;
    if (!position) return;
    for (let i=0; i<position.count; i++) {
      v.fromBufferAttribute(position,i).applyMatrix4(mesh.matrixWorld);
      squared = Math.max(squared,(v.x-x)**2+(v.z-z)**2);
    }
  });
  return Math.sqrt(squared);
}

// A circle around the entire swing is often smaller than one centered
// between the feet. Measure each captain through the running, attack and
// cast poses offline. Entries are radius, projected peak, circle X and Z.
const clearance = {
  aaron: [1.60, 3.15, 0.1, 0.2],
  alexander: [1.45, 2.85, -0.1, 0.25],
  axe: [2.15, 3.30, -0.15, 0.35],
  corvin: [1.80, 2.85, 0, 0.1],
  danny: [1.65, 2.40, 0.05, -0.05],
  draco: [1.75, 2.95, -0.1, 0.3],
  iska: [1.40, 2.85, -0.1, 0.15],
  john: [1.50, 2.45, 0.05, 0.25],
  kesh: [1.85, 2.60, -0.05, -0.15],
  lina: [1.55, 2.70, -0.05, 0.25],
  nightshed: [1.80, 3.00, -0.15, 0.3],
  rowan: [1.45, 2.70, -0.1, 0.2],
  scott: [1.45, 2.75, -0.05, 0.25],
  sniper: [1.40, 2.90, -0.05, 0.05],
  sven: [2.15, 3.25, 0.05, 0.35],
  tiger: [1.45, 2.85, 0.1, 0.25],
  torren: [1.75, 2.55, -0.2, 0.25],
  turtle: [1.65, 2.80, 0, 0.3],
  tynor: [1.30, 2.90, 0, 0.1],
  vesper: [1.65, 3.00, 0, -0.1],
};

export function stageFit(node,key) {
  const bounds = new THREE.Box3().setFromObject(node,true);
  const span = Math.max(bounds.max.y-bounds.min.y,1);
  const [radius,rise,x,z] = clearance[key] || [0,span,0,0];
  const sweep = 1.035*Math.max(radius,framingRadius(node,x,z));
  return {
    span, ground:bounds.min.y,
    // Distance is independent of both yaw and clip. Use the spare space
    // in wide views to keep the actor centered. Anchor boots on the dais.
    frame(aspect,yaw) {
      const half = Math.max(span*.72,rise*.594,sweep/aspect);
      const room = Math.max(0,half*aspect-sweep);
      const offset = x*Math.cos(yaw)+z*Math.sin(yaw);
      const shift = offset-THREE.MathUtils.clamp(offset,-room,room);
      return {half,center:half*.746,shift};
    },
  };
}

// Choose each archer’s clear side. Near-frontal views separate the
// marshal’s palm from his beard, Pell’s swing from his shield and
// Rowan’s blossoming palm from her eyes. Turning Kesh the other way
// shows both his open jaw and the full sweep of his tail. Cairn
// needs room for the shards that leave his right hand.
const openingYaw = {
  sniper:.433, tynor:-.55, draco:-.143, turtle:.22, rowan:-.128, kesh:.748, scott:-.183,
};

// One shared portrait renderer. The dialog owns its canvas only while open.
// A turntable parent keeps drag independent from the animation rig's lean.
export function heroStage(renderer, mount, hero, dispose, audio) {
  if (!renderer) return null;
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 40);
  const { key } = hero;
  const model = briarfordUnit({ key, hero:true }, false);
  const fit = stageFit(model.node,key);
  const pivot = new THREE.Group();
  pivot.add(model.node);
  pivot.rotation.y = openingYaw[key] ?? -.38;
  scene.add(pivot, new THREE.HemisphereLight(0xe0f1ff, 0x967451, 1.68));
  function light(color, strength, x, y, z) {
    const l = new THREE.DirectionalLight(color, strength);
    l.position.set(x, y, z);
    scene.add(l);
  }
  light(0xffdeb2, 2.15, -3, 5, 4);
  light(0x61d9ff, 3.1, 2, 3, -4);
  light(0xffc675, 1.35, -2, 1, -3);
  const {span,ground} = fit;

  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const paint = canvas.getContext('2d');
  const shadow = paint.createRadialGradient(64, 64, 0, 64, 64, 64);
  shadow.addColorStop(0, '#031623fc');
  shadow.addColorStop(.45, '#030a14b9');
  shadow.addColorStop(1, '#03091700');
  paint.fillStyle = shadow;
  paint.fillRect(0, 0, 128, 128);
  const contact = new THREE.Mesh(new THREE.PlaneGeometry(span, span * .8),
    new THREE.MeshBasicMaterial({ map:new THREE.CanvasTexture(canvas), transparent:true, depthWrite:false }));
  contact.rotation.x = -Math.PI / 2;
  contact.position.y = Math.min(0, ground) + .006;
  scene.add(contact);

  const controller = new AbortController();
  const { signal } = controller;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const effects = stageEffects(scene, pivot, hero, audio, reduced);
  let pointer, x, began = 0, clip = previewClip(hero, 'idle');
  let frame, last = -Infinity, width, height, dirty = true;
  mount.replaceChildren(renderer.domElement);
  const resize = new ResizeObserver(() => { dirty = true; });
  resize.observe(mount);
  mount.addEventListener('pointerdown', event => {
    if (event.button || pointer != null) return;
    pointer = event.pointerId;
    x = event.clientX;
    mount.setPointerCapture(pointer);
  }, { signal });
  mount.addEventListener('pointermove', event => {
    if (pointer !== event.pointerId) return;
    pivot.rotation.y += (event.clientX - x) * .016;
    x = event.clientX;
    dirty = true;
  }, { signal });
  mount.addEventListener('lostpointercapture', () => { pointer = null; }, { signal });
  mount.addEventListener('keydown', event => {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
    event.preventDefault();
    pivot.rotation.y += event.key === 'ArrowRight' ? .38 : -.38;
    dirty = true;
  }, { signal });

  function draw(now) {
    frame = requestAnimationFrame(draw);
    const still = reduced.matches && (clip.action === 'idle' || clip.action === 'triumph');
    if (!dirty && (now - last < 1000 / 40 || still)) return;
    if (dirty) {
      const w = mount.clientWidth, h = mount.clientHeight;
      if (!w || !h) return;
      if (w !== width || h !== height) {
        width = w;
        height = h;
        renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
        renderer.setSize(w, h, false);
      }
      const aspect = w/h;
      const {half,center,shift} = fit.frame(aspect,pivot.rotation.y);
      camera.position.set(0,center+1.8,11);
      camera.lookAt(0,center,0);
      camera.top = half;
      camera.bottom = -half;
      camera.right = shift+half*aspect;
      camera.left = shift-half*aspect;
      camera.updateProjectionMatrix();
      dirty = false;
    }
    last = now;
    const elapsed = (now - began) / 1000;
    if (elapsed >= clip.end) {
      clip = previewClip(hero, 'idle');
      mount.parentElement.querySelector('[data-pose=idle]')?.setAttribute('aria-pressed', 'true');
    }
    const pose = previewMotion(clip, elapsed);
    pose.reduced = still;
    if (still && clip.action === 'triumph') pose.triumph = 1;
    pose.time = pose.reduced ? 0 : now / 1000;
    model.pose?.(pose);
    effects.update(clip.action, elapsed, pose, clip);
    renderer.render(scene, camera);
  }
  draw(performance.now());
  return {
    suspend(hidden) {
      cancelAnimationFrame(frame);
      if (hidden) effects.silence();
      else {
        dirty = true;
        frame = requestAnimationFrame(draw);
      }
    },
    get volume() { return audio?.volMult ?? 1; },
    sound:effects.sound,
    muted:effects.muted,
    play(name, spell) {
      effects.start(name, spell);
      clip = previewClip(hero, name, spell);
      began = performance.now();
      dirty = true;
    },
    dispose() {
      cancelAnimationFrame(frame);
      controller.abort();
      resize.disconnect();
      renderer.domElement.remove();
      effects.dispose();
      dispose(scene);
    },
  };
}
