import * as THREE from 'three';
import { captainBust } from './captain-bust.js';
import { unitArtState, unitPose, twoHandedArmPitch } from './art-state.js';
import { poseTynorSerpent } from './tynor-serpent-art.js';
import { rykusRiflePose } from './rykus-animation.js';

const IDLE_INTERVAL = 1000 / 12;
const ACTION_INTERVAL = 1000 / 20;
const CAST_MS = 560;
const BUST_DIRECTION = new THREE.Vector3(.012, .042, 1).normalize();
const CAMERA_DIRECTION = new THREE.Vector3(0.26, 0.09, 0.96).normalize();
const HALF_FOV_TANGENT = Math.tan(THREE.MathUtils.degToRad(14));

export class LiveHeroPortrait {
  constructor(canvas, { makeModel, disposeModel, renderer }) {
    this.canvas = canvas;
    this.makeModel = makeModel;
    this.disposeModel = disposeModel;
    this.renderer = renderer;
    this.context = canvas.getContext('2d');
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(28, 1, 0.05, 64);
    this.pivot = new THREE.Group();
    this.scene.add(this.pivot, new THREE.HemisphereLight(0xe7f8ff, 0x404051, 1.85));
    const key = new THREE.DirectionalLight(0xffe5bb, 2.45);
    key.position.set(-3, 5, 5);
    const rim = new THREE.DirectionalLight(0xa7e9ff, 1.8);
    rim.position.set(3, 3, -4);
    this.scene.add(key, rim);
  }

  noteCast(hero, key, now) {
    this.cast = { hero, key, until: now + CAST_MS };
  }

  clear() {
    if (this.model) {
      this.model.node.removeFromParent();
      this.disposeModel(this.model.node);
      this.model = null;
    }
    this.bust = null;
    this.hero = null;
    this.limbs = [];
    this.cast = null;
    this.lastDraw = null;
    this.canvas.classList.remove('portrait-live');
    this.context?.clearRect(0, 0, this.canvas.width, this.canvas.height);
  }

  setModel(hero, revision) {
    if (this.model) {
      this.model.node.removeFromParent();
      this.disposeModel(this.model.node);
      this.model = null;
    }
    this.pivot.position.set(0, 0, 0);
    this.pivot.rotation.set(0, 0, 0);
    this.model = this.makeModel(hero);
    this.hero = hero;
    this.revision = revision;
    this.lastDraw = null;

    const { node, limbs, rig } = this.model;
    this.pivot.add(node);
    node.updateWorldMatrix(true, true);
    const bounds = new THREE.Box3().setFromObject(node);
    const length = Math.max(0.4, bounds.max.y - bounds.min.y);
    const head = rig?.head || node.getObjectByName('head');
    const center = head ? head.getWorldPosition(new THREE.Vector3()) : bounds.getCenter(new THREE.Vector3());
    if (!head) center.y = bounds.min.y + length * 0.8;
    this.center = center;
    this.bust = this.model.kind === 'briarford' && this.model.pose && head
      ? captainBust(hero,this.model,this.pivot,center) : null;
    this.cropHeight = this.bust?.height || length * (rig ? 0.61 : 0.56);
    this.limbs = Object.entries(limbs || {}).filter(([, limb]) => limb)
      .map(([name, limb]) => ({ name, limb, rest: limb.rotation.x }));
  }

  render(hero, { now, revision, paused }) {
    if (!this.context || !hero || this.failed) return;
    const width = this.canvas.clientWidth;
    const height = this.canvas.clientHeight;
    if (width < 2 || height < 2 || !this.canvas.getClientRects().length) return;
    const changed = hero !== this.hero || revision !== this.revision;
    const resized = width !== this.width || height !== this.height;
    if (paused && !changed && !resized && this.lastDraw != null) return;

    const channel = hero.spells?.effects?.find(effect => effect.channel && effect.delay > 0);
    const casting = channel || (this.cast?.hero === hero && this.cast.until > now ? this.cast : null);
    const state = unitArtState(hero, {
      castT: casting ? 1 : 0,
      attackT: hero.attack?.t || hero.attackRecovery,
    });
    const interval = state === 'idle' || state === 'down' ? IDLE_INTERVAL : ACTION_INTERVAL;
    if (!changed && !resized && state === this.state && now - this.lastDraw < interval) return;
    const renderer = this.renderer();
    if (!renderer || renderer.getContext().isContextLost()) {
      this.canvas.classList.remove('portrait-live');
      return;
    }

    if (changed) {
      try {
        this.setModel(hero, revision);
      } catch {
        this.clear();
        this.failed = true;
        return;
      }
    }
    const phase = now / 1000;
    if (this.bust) {
      this.bust.animate(phase, !!casting, channel, casting?.key,
        this.cast ? (now + CAST_MS - this.cast.until)/1000 : 0);
    } else this.animate(hero, state, casting, channel, phase, now);

    if (changed || resized || this.bust) {
      this.camera.aspect = width / height;
      const fitWidth = this.cropHeight * 0.65;
      const fitHeight = Math.max(this.cropHeight, fitWidth / this.camera.aspect);
      const distance = fitHeight / (2 * HALF_FOV_TANGENT);
      this.camera.position.copy(this.center).addScaledVector(this.bust ? BUST_DIRECTION : CAMERA_DIRECTION, distance);
      this.camera.lookAt(this.center);
      this.camera.updateProjectionMatrix();
    }
    this.paint(renderer, width, height, now, state);
  }

  animate(hero, state, casting, channel, phase, now) {
    const elapsed = Math.min(0.15, Math.max(0, (now - (this.lastDraw ?? now)) / 1000));
    const windup = hero.attack ? 1 - hero.attack.t / (hero.attack.duration || 1) : 0;
    const recoil = hero.attack ? 0 : Math.min(1, (hero.attackRecovery || 0) / 0.24);
    const charge = channel ? 0.55 : casting ? Math.sin((casting.until - now) / CAST_MS * Math.PI) : 0;
    const pose = unitPose(state, phase * (state === 'run' ? 9 : 1.8), {
      pulse: casting ? charge : Math.max(windup, recoil), melee: !!hero.def.melee,
    });
    if (hero.key === 'sniper' && state === 'attack') {
      Object.assign(pose, rykusRiflePose(hero.attack ? 'aim' : 'recoil', hero.attack ? windup : 1 - recoil));
    }
    if (this.model.rig) {
      poseTynorSerpent(this.model.rig, { dt: elapsed, moving: state === 'run', windup, recoil, cast: casting?.key, charge });
    }
    this.pivot.position.set(0, pose.y, pose.z);
    this.pivot.rotation.set(pose.pitch * 0.5, -0.17 + Math.sin(phase * 1.3) * 0.09, pose.roll * 0.38);
    for (const { name, limb, rest } of this.limbs) {
      const side = name.endsWith('L') ? -1 : 1;
      limb.rotation.x = rest + (name.startsWith('leg') ? side * pose.stride * 0.45
        : hero.def.two_handed ? pose.armPitch ?? twoHandedArmPitch(pose.stride, recoil, windup, charge)
          : side * pose.stride * 0.42 - charge * 0.7);
    }

  }

  paint(renderer, width, height, now, state) {
    const scale = Math.min(1.5, 144 / Math.max(width, height));
    const w = Math.max(2, Math.round(width * scale)), h = Math.max(2, Math.round(height * scale));
    try {
      if (renderer.getPixelRatio() !== 1 || renderer.domElement.width !== w || renderer.domElement.height !== h) {
        renderer.setDrawingBufferSize(w, h, 1);
      }
      renderer.render(this.scene, this.camera);
      if (this.canvas.width !== w || this.canvas.height !== h) {
        this.canvas.width = w;
        this.canvas.height = h;
      }
      this.context.clearRect(0, 0, w, h);
      this.context.drawImage(renderer.domElement, 0, 0);
    } catch {
      this.clear();
      this.failed = true;
      return;
    }
    this.canvas.classList.add('portrait-live');
    this.width = width;
    this.height = height;
    this.state = state;
    this.lastDraw = now;
  }
}
