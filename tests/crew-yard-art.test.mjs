import "../scripts/resolve-three.mjs";
import test from 'node:test';
import assert from 'node:assert/strict';
import { levelById } from '../src/config.js';
import { Game } from '../src/game.js';
import { TerrainField } from '../src/terrain.js';
const { buildCrewYard, crewYardTiles } = await import('../src/crew-yard-art.js');

test('working surfaces fit built Workshops and authored Keep approaches', () => {
  for (const [id, site] of [[1, 0], [3, 0], [1000003, 'P25'], [1000003, 'played-SW']]) {
    const level = levelById(id);
    const map = new TerrainField(level.seed, level.theme, { size: level.size, nests: level.nests });
    const index = typeof site === 'string' ? map.sites.findIndex(s => s.referenceId === site) : site;
    const game = new Game(map, 'normal', 'scott', null, id, 'campaign', { builderOpening: true });
    game.foundCity(index);
    const keep = game.plots.find(p => p.kind === 'hq');
    const facilities = game.plots.filter(p => p.kind === 'workshop');
    for (const p of facilities) game._construct(p, true);
    if (!facilities.length) facilities.push(keep);
    const slots = JSON.stringify(game.plots);
    const occupancy = game.occ.slice();
    const terrain = map.tiles.slice();

    const tiles = facilities.flatMap(p => crewYardTiles(map, game.plots, keep, p));
    assert.ok(tiles.length >= facilities.length, `${level.name} ${site} has a working approach`);
    const mesh = buildCrewYard(map, tiles, level.theme.terrain);
    const vertices = mesh.geometry.getAttribute('position');
    for (let i = 0; i < vertices.count; i++) {
      const x = Math.floor(vertices.getX(i)), z = Math.floor(vertices.getZ(i));
      assert.ok(tiles.some(cell => cell.x === x && cell.z === z), 'art fits inside a marked tile');
      assert.ok(map.isWalkable(x, z) && game.occ[z * map.size + x] === 0);
    }
    if (!keep.plan?.roads) {
      assert.ok(tiles.every(cell => cell.x !== keep.x + 1 && cell.x !== keep.x + 2), 'Keep center stays clear');
    }
    mesh.geometry.dispose();
    mesh.material.dispose();
    assert.equal(JSON.stringify(game.plots), slots);
    assert.deepEqual(game.occ, occupancy);
    assert.deepEqual(map.tiles, terrain);
  }
});
