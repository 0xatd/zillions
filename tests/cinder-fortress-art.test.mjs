import test from 'node:test';
import assert from 'node:assert/strict';
import '../scripts/resolve-three.mjs';
import { Game } from '../src/game.js';
import { TerrainField } from '../src/terrain.js';
import { levelById } from '../src/config.js';
import { stateHash } from '../src/lockstep-hash.js';
import { gateSupports } from '../src/rampart-art-plan.js';
import { cinderGateLandmarks } from '../src/cinder-fortress-plan.js';

const { buildBuildingMesh } = await import('../src/building-art.js');
const { buildCinderCourtyard } = await import('../src/cinder-fortress-art.js');

function foundedCinder(site) {
  const level = levelById(3);
  const map = new TerrainField(level.seed, level.theme, { size: level.size, nests: level.nests });
  const game = new Game(map, 'normal', 'scott', null, 3);
  game.foundCity(site, 0);
  const walls = game.plots.filter(plot => plot.kind === 'wall');
  return { game, map, walls };
}

function visitVertices(group, visit) {
  let count = 0;
  group.traverse(mesh => {
    if (!mesh.isMesh || mesh.userData.skirt) return;
    const points = mesh.geometry.getAttribute('position');
    for (let i = 0; i < points.count; i++) {
      visit(points.getX(i), points.getY(i), points.getZ(i));
      count++;
    }
    mesh.geometry.dispose();
    mesh.material.dispose();
  });
  return count;
}

test('Cinder landmarks select the west and east entrances on every founded base perimeter', () => {
  assert.deepEqual(cinderGateLandmarks([]), []);
  for (const site of [0, 1, 2]) {
    const { game, walls } = foundedCinder(site);
    const landmarks = cinderGateLandmarks(game.plots);
    assert.deepEqual(landmarks.map(entry => entry.side), ['west', 'east']);
    const { tiles } = game.plots[0].plan.perimeters.find(ring => ring.kind === 'base');
    const baseGates = walls.filter(plot => plot.gate && tiles.some(tile =>
      tile.kind === 'gate' && tile.x === plot.gate[0] && tile.z === plot.gate[1]));
    assert.equal(landmarks[0].x, Math.min(...baseGates.map(plot => plot.gate[0] + 0.5)));
    assert.equal(landmarks[1].x, Math.max(...baseGates.map(plot => plot.gate[0] + 0.5)));
    for (const { plotId, x, z } of landmarks) {
      assert.deepEqual(walls.find(plot => plot.id === plotId).gate, [x - 0.5, z - 0.5]);
    }
  }
});

test('Cinder gate art keeps all walking lanes clear, including broken abutments', () => {
  for (const site of [0, 1, 2]) {
    const { game, map, walls } = foundedCinder(site);
    const before = stateHash(game);
    const key = (x, z) => z * map.size + x;
    const wallTiles = new Set(walls.flatMap(plot => plot.tiles.map(([x, z]) => key(x, z))));
    const silhouettes = {};
    for (const { side, plotId } of cinderGateLandmarks(game.plots)) {
      const plot = walls.find(entry => entry.id === plotId);
      const [x, z] = plot.gate;
      const groundY = map.groundY.bind(map);
      const supports = gateSupports(plot, map);
      const arch = new Set(plot.arch.map(([ax, az]) => key(ax, az)));
      assert.equal(supports.length, 2);
      const gateKey = key(x, z);
      const context = {
        cinderFortress: true, mapSize: map.size, wallTiles, groundY,
        gateSide: side, gatePlot: plot, gateMain: new Set([gateKey]),
        gateSupports: new Map([[gateKey, supports]]),
      };
      const supportKeys = new Set(supports.map(([sx, sz]) => key(sx, sz)));
      const y = groundY(x + 0.5, z + 0.5);
      for (const tier of [1, 2, 3]) {
        const mesh = buildBuildingMesh({ kind: 'wall', x, z, gate: true, plotTier: tier }, context);
        assert.equal(mesh.name, `cinder-${side}-gate`);
        let height = 0;
        const count = visitVertices(mesh, (vx, vy, vz) => {
          height = Math.max(height, vy);
          const wx = vx + x + 0.5;
          const wz = vz + z + 0.5;
          if (vy + y - groundY(wx, wz) >= 2.65) return;
          const tile = key(Math.floor(wx), Math.floor(wz));
          assert.ok(!arch.has(tile), 'gate art blocks a walking lane');
          assert.ok(supportKeys.has(tile), 'low gate art extends outside its supports');
        });
        assert.ok(count > 0 && count < 7500, 'gate stays within 2500 triangles');
        silhouettes[side] = height;
      }

      const supported = supports.filter(([sx, sz]) => wallTiles.has(key(sx, sz)));
      if (supported.length === 2) {
        const [sx, sz] = supports[1];
        const broken = buildBuildingMesh({ kind: 'wall', x, z, gate: true, plotTier: 1 }, {
          ...context, liveWallTiles: new Set([key(sx, sz)]),
        });
        assert.ok(visitVertices(broken, (vx, _vy, vz) => {
          assert.equal(key(Math.floor(vx + x + 0.5), Math.floor(vz + z + 0.5)), key(sx, sz));
        }) > 0);
      }
    }
    assert.ok(silhouettes.east > silhouettes.west + 1, 'sensor pylons stand higher than the blast gate');
    assert.equal(stateHash(game), before);
  }
});

test('Cinder walls own their footprints and the Keep leaves the landing pad clear', () => {
  const { game, map, walls } = foundedCinder(0);
  const keep = game.buildings.find(building => building.kind === 'hq');
  const wallTiles = new Set(walls.flatMap(plot => plot.tiles.map(([x, z]) => z * map.size + x)));
  for (const [x, z] of walls.flatMap(plot => plot.tiles).slice(0, 100)) {
    const mesh = buildBuildingMesh({ kind: 'wall', x, z, plotTier: 3, branch: 'bastion' }, {
      cinderFortress: true, wallTiles, mapSize: map.size,
    });
    assert.ok(visitVertices(mesh, (vx, vy, vz) => {
      assert.ok(Math.abs(vx) < 0.5 && Math.abs(vz) < 0.5, 'wall plate crosses a tile edge');
      assert.ok(vy >= -1e-6, 'wall sinks below ground');
    }) > 0);
  }
  for (const tier of [1, 2, 3, 4]) {
    const mesh = buildBuildingMesh({ ...keep, plotTier: tier }, { cinderFortress: true });
    assert.equal(mesh.name, 'cinder-armored-keep');
    const count = visitVertices(mesh, (x, _y, z) => {
      assert.ok(Math.abs(x) < keep.size / 2 && Math.abs(z) < keep.size / 2);
    });
    assert.ok(count > 0 && count < 54000, 'Keep stays within 18000 triangles');
  }
  const court = buildCinderCourtyard(map, keep.cx, keep.cz);
  assert.equal(court.children.length, 3);
  assert.ok(visitVertices(court, (x, y, z) => {
    const lift = y - map.groundY(x, z);
    assert.ok(lift > 0 && lift < 0.09, 'plaza geometry becomes raised scenery');
  }) > 0);
});
