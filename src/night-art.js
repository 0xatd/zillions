// Night surges, drawn: searchlights from the towers sweeping the approaches,
// and flare lights hanging over the press. Reads the sim's nightLevel and
// flares; owns only lights and a few additive beam meshes. Lights stay in
// the scene at zero intensity when it is light, so the light count (and the
// compiled shaders) never change mid-match.
import * as THREE from 'three';

const BEAMS = 6, FLARES = 4;
const _up = new THREE.Vector3(0, 1, 0), _v = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3();

export class NightArt {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.beams = [];
    for (let i = 0; i < BEAMS; i++) {
      const light = new THREE.SpotLight(0xdde8ff, 0, 46, 0.2, 0.55, 0);
      light.castShadow = false;
      const target = new THREE.Object3D();
      light.target = target;
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(1, 1, 18, 1, true),
        new THREE.MeshBasicMaterial({ color: 0xcfe0ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }),
      );
      cone.renderOrder = 5;
      cone.visible = false;
      this.group.add(light, target, cone);
      this.beams.push({ light, target, cone });
    }
    this.flares = [];
    for (let i = 0; i < FLARES; i++) {
      const light = new THREE.PointLight(0xffa860, 0, 22, 1);
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffd7a0 }));
      ball.visible = false;
      this.group.add(light, ball);
      this.flares.push({ light, ball });
    }
    scene.add(this.group);
  }

  dispose() {
    this.scene.remove(this.group);
    for (const b of this.beams) { b.cone.geometry.dispose(); b.cone.material.dispose(); }
    for (const f of this.flares) { f.ball.geometry.dispose(); f.ball.material.dispose(); }
  }

  update(g, map, t) {
    const n = g?.nightLevel || 0;
    const towers = n > 0 ? g.buildings.filter((b) => b.alive && b.kind === 'tower').slice(0, BEAMS) : [];
    const hx = g?.hq?.cx ?? 0, hz = g?.hq?.cz ?? 0;
    this.beams.forEach((beam, i) => {
      const tw = towers[i];
      if (!tw) { beam.light.intensity = 0; beam.cone.visible = false; return; }
      // Out from the Keep over the approach, sweeping slowly back and forth.
      const out = Math.atan2(tw.cz - hz, tw.cx - hx) + Math.sin(t * 0.42 + i * 1.9) * 0.75;
      const reach = 15 + Math.sin(t * 0.31 + i) * 4;
      const sx = tw.cx, sz = tw.cz, sy = map.groundY(sx, sz) + 4.6;
      const tx = sx + Math.cos(out) * reach, tz = sz + Math.sin(out) * reach, ty = map.groundY(tx, tz);
      beam.light.position.set(sx, sy, sz);
      beam.target.position.set(tx, ty, tz);
      beam.target.updateMatrixWorld();
      beam.light.intensity = 9 * n;
      // The visible shaft: a cone from the lamp to the ground.
      _a.set(sx, sy, sz); _b.set(tx, ty, tz);
      const len = _a.distanceTo(_b);
      const r = Math.tan(beam.light.angle) * len;
      beam.cone.visible = true;
      beam.cone.scale.set(r, len, r);
      beam.cone.position.copy(_a).add(_b).multiplyScalar(0.5);
      beam.cone.quaternion.setFromUnitVectors(_up, _v.copy(_a).sub(_b).normalize());
      beam.cone.material.opacity = 0.11 * n;
    });
    const fl = g?.flares || [];
    this.flares.forEach((f, i) => {
      const fx = fl[fl.length - 1 - i];
      if (!fx || n <= 0) { f.light.intensity = 0; f.ball.visible = false; return; }
      const age = g.time - fx.t;
      const life = Math.max(0, 1 - age / 7);
      const y = map.groundY(fx.x, fx.z) + 7.5 - age * 0.7;
      const flick = 0.85 + 0.15 * Math.sin(t * 23 + i * 3.1) * Math.sin(t * 7.3 + i);
      f.light.position.set(fx.x, y, fx.z);
      f.light.intensity = 14 * life * flick;
      f.ball.position.set(fx.x, y, fx.z);
      f.ball.visible = life > 0;
    });
  }
}
