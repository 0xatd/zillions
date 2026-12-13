import * as THREE from 'three';
import { stageEffects } from './hero-stage-effects.js';
import { briarfordUnit } from './briarford-art.js';

// The longest axis of a box misses objects swept out to one side,
// e.g. a hand-held crystal turning towards the camera. Measure the radial
// extent of the actual mesh before yaw to fit the full turn, even on mobile.
export function framingRadius(node) {
  node.updateMatrixWorld(true);
  const v = new THREE.Vector3();
  let squared = 0;
  node.traverse(mesh => {
    const position = mesh.geometry?.attributes.position;
    if (!position) return;
    for (let i=0; i<position.count; i++) {
      v.fromBufferAttribute(position,i).applyMatrix4(mesh.matrixWorld);
      squared = Math.max(squared,v.x*v.x+v.z*v.z);
    }
  });
  return Math.sqrt(squared);
}

// One shared portrait renderer. The dialog owns its canvas only while open.
// A turntable parent keeps drag independent from the animation rig's lean.
export function heroStage(renderer, mount, hero, dispose, audio) {
  if (!renderer) return null;
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 40);
  const { key } = hero;
  const model = briarfordUnit({ key, hero:true }, false);
  const pivot = new THREE.Group();
  pivot.add(model.node);
  pivot.rotation.y = -.38;
  scene.add(pivot, new THREE.HemisphereLight(0xe0f1ff, 0x967451, 1.68));
  function light(color, strength, x, y, z) {
    const l = new THREE.DirectionalLight(color, strength);
    l.position.set(x, y, z);
    scene.add(l);
  }
  light(0xffdeb2, 2.15, -3, 5, 4);
  light(0x61d9ff, 3.1, 2, 3, -4);
  light(0xffc675, 1.35, -2, 1, -3);
  const bounds = new THREE.Box3().setFromObject(model.node, true);
  const size = bounds.getSize(new THREE.Vector3());
  const span = Math.max(size.y, 1);
  const extent = Math.max(framingRadius(model.node)*1.09, span*.415);
  const center = bounds.min.y + span * .54;
  camera.position.set(0, center + 1.8, 11);
  camera.lookAt(0, center, 0);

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
  contact.position.y = Math.min(0, bounds.min.y) + .006;
  scene.add(contact);

  const controller = new AbortController();
  const { signal } = controller;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const effects = stageEffects(scene, pivot, hero, audio, reduced);
  const period = 1 / hero.rof;
  const windup = Math.min(period * .3, hero.attackWindup ?? (hero.melee ? .28 : key === 'sniper' ? .24 : .18));
  let pointer, x, action = 'idle', began = 0, skill;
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
    if (!dirty && (now - last < 1000 / 40 || (reduced.matches && action === 'idle'))) return;
    if (dirty) {
      const w = mount.clientWidth, h = mount.clientHeight;
      if (!w || !h) return;
      if (w !== width || h !== height) {
        width = w;
        height = h;
        const aspect = w / h;
        const half = Math.max(span * .72, extent / aspect);
        camera.top = half;
        camera.bottom = -half;
        camera.right = half * aspect;
        camera.left = -camera.right;
        camera.updateProjectionMatrix();
        renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
        renderer.setSize(w, h, false);
      }
      dirty = false;
    }
    last = now;
    const elapsed = (now - began) / 1000;
    if (action === 'cast' && elapsed > .75) {
      action = 'idle';
      mount.parentElement.querySelector('[data-pose=idle]')?.setAttribute('aria-pressed', 'true');
    }
    const strike = action === 'attack' ? elapsed % period : -1;
    const pose = {
      time:reduced.matches && action === 'idle' ? 0 : now / 1000,
      move:action === 'run' ? 1 : 0,
      charge:strike >= 0 && strike < windup ? strike / windup : 0,
      recovery:strike >= windup ? Math.max(0, 1 - (strike - windup) / .31) : 0,
      cast:action === 'cast' ? Math.max(0, 1 - elapsed / .64) : 0, skill,
      hit:0, down:0, reduced:reduced.matches && action === 'idle',
    };
    model.pose?.(pose);
    effects.update(action, elapsed, pose);
    renderer.render(scene, camera);
  }
  draw(performance.now());
  return {
    sound:effects.sound,
    muted:effects.muted,
    play(name, spell) {
      effects.start(name, spell);
      action = name;
      began = performance.now();
      skill = spell;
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
