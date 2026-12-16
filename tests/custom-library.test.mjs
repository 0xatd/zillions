import test from 'node:test';
import assert from 'node:assert/strict';
import { UI } from '../src/ui.js';
import { customMapCatalog } from '../src/custom-map-catalog.js';
import { LANE_DUEL_ID } from '../src/lane-test.js';

function library() {
  const ui = Object.create(UI.prototype);
  const maps = customMapCatalog();
  const groups = (filter = 'all', query = '') => ui._customSections(maps, filter, query);
  const search = query => groups('all', query).flatMap(section => section.maps);
  return { ui, maps, groups, search };
}

test('the public library displays every scenario once, in route order, without altering the catalog', () => {
  const { maps, groups } = library();
  const before = structuredClone(maps);
  const visible = groups().filter(section => section.total);
  assert.deepEqual(visible.map(section => [section.title, section.total]), [
    ['Sieges', 5], ['Dungeon trials', 3], ['Lane battles', 1], ['Survival', 3], ['Iron Rain', 1],
  ]);
  assert.equal(new Set(visible.flatMap(section => section.maps)).size, maps.length);
  for (const { key, maps: rows } of visible) {
    const source = maps.filter(map => map.route.key === key);
    assert.deepEqual(groups(key).flatMap(section => section.maps), rows);
    rows.forEach((map, i) => assert.equal(map, source[i]));
  }
  assert.deepEqual(maps, before);
});

test('current and previous names, individual rules and local previews remain discoverable', () => {
  const { ui, search } = library();
  assert.equal(search('dungeon')[0], search('trial of the howling depth')[0]);
  assert.equal(search('lane test')[0], search('duel')[0]);
  assert.equal(search('battle or ally')[0], search('ccd')[0]);
  assert.equal(search('campaign').length, 6);
  assert.deepEqual(search('no matching map'), []);
  const all = customMapCatalog({ includeLocal: true });
  const titles = all.map(map => ui._customMapTitle(map));
  assert.equal(new Set(titles).size, all.length);
  assert.ok(titles.every(title => !/Lane Test|Terrain Study/.test(title)));
  const previews = ui._customSections(all, 'explore', '').flatMap(section => section.maps);
  assert.ok(previews.some(map => map.localOnly));
  assert.ok(previews.every(map => !map.route));
});

test('start guidance and lobby labels reflect the chosen rules, without changing a saved pick', () => {
  const { ui, search } = library();
  const siege = search('greenfall')[0];
  assert.equal(ui._customRoomMode(siege), 'Sieges');
  assert.match(ui._customStartGuide(siege)[0], /co-op.*1–4/);
  assert.match(ui._customStartGuide(search('howling depth')[0])[0], /co-op.*1–3/);
  for (const [query, rules, type] of [['duel', 'duel', '1v1'], ['ccd', 'battle-or-ally', '2–4']]) {
    const map = search(query)[0];
    ui._selectedArcadeMap = map;
    ui._pickedMapRules = { [map.id]: rules };
    const active = ui.selectedLobbyMap();
    assert.ok(ui._customStartGuide(active)[0].includes(type));
    assert.doesNotMatch(ui._customStartGuide(active)[0], /solo|co-op/i);
    if (active.level === LANE_DUEL_ID) assert.equal(ui._customRoomMode(active), 'Duel');
    assert.equal(ui._selectedArcadeMap, map);
    assert.equal(ui._pickedMapRules[map.id], rules);
  }
});
