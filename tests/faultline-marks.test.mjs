import assert from 'node:assert/strict';
import test from 'node:test';
import { CONQUEST_ID, levelById } from '../src/config.js';
import { Game } from '../src/game.js';
import { TerrainField } from '../src/terrain.js';
import { heroAbilityEntries } from '../src/hero-abilities.js';
import { spellAfterAttack, spellState } from '../src/hero-spells.js';
import { spellStateForBar } from '../src/spell-bar.js';
import { fieldCondition } from '../src/field-combat-art.js';
import { faultlineMarks } from '../src/faultline-marks.js';
import { stateHash } from '../src/lockstep-hash.js';

const level = levelById(CONQUEST_ID);
const map = new TerrainField(level.seed, level.theme, level);

function encounter(seat = 0, key = 'tynor', saved = null) {
  const team = ['danny','tynor','danny','tynor'];
  team[seat] = key;
  const g = new Game(map, 'normal', team, saved, level.id, 'campaign', { rngSeed:13579 });
  const hero = g.heroes[seat], enemy = g.heroes[seat ^ 2];
  if (!saved) {
    g.zombies = [];
    g.units = [...g.heroes];
    for (const [i,h] of g.heroes.entries()) {
      Object.assign(h, { x:i === seat ? 30 : i === (seat ^ 2) ? 33 : 18, z:40, level:4 });
      spellState(h);
    }
    spellAfterAttack(g, hero, enemy, 9);
  }
  const entry = heroAbilityEntries(hero.def)[0];
  const read = pending => spellStateForBar(hero, entry, pending, null, g);
  const tag = () => fieldCondition(enemy, g.heroes, g.time, hero);
  const marks = () => faultlineMarks(g, hero, entry.ability);
  return { g, hero, enemy, tag, read, marks };
}

test('Tynor reads the near and far transitions from either seat without writing to the match', () => {
  for (const seat of [0,2]) {
    const {g,hero,enemy,read,tag,marks} = encounter(seat);
    for (const [before,range] of [[0,3.99],[0,4],[1,4],[1,7],[2,7],[2,6.99]]) {
      hero.spells.fractureBands[enemy.id] = before;
      enemy.x = hero.x + range;
      const changed = before !== (range < 4 ? 0 : range < 7 ? 1 : 2);
      const hash = stateHash(g);
      assert.deepEqual(marks(),[{ target:enemy, crossed:changed }]);
      assert.equal(tag(), (changed ? 'Mark+ ' : 'Mark ') + '6.0');
      assert.equal(read().meta,changed?'Crossed':'Marked');
      assert.equal(read(0).counter.full, changed);
      assert.equal(read().counter.badge, changed?'+35':'◇');
      assert.equal(stateHash(g),hash);
    }
    const restored=encounter(seat,'tynor',JSON.parse(JSON.stringify(g.snapshot())));
    assert.equal(restored.tag(),tag());
    assert.deepEqual(restored.read(),read());
    assert.equal(stateHash(restored.g),stateHash(g));
  }
});

test('no early hint about a hidden target, a dead rival or a mark too late to catch', () => {
  const {g,hero,enemy,read,marks} = encounter();
  const hide = () => {
    assert.deepEqual(marks(),[]);
    assert.equal(read().counter,null);
  };
  enemy.x=36;
  assert.equal(read().meta,'Crossed');
  enemy.weaveT=1;
  hide();
  enemy.weaveT=0;
  enemy.dead=true;
  hide();
  enemy.dead=false;
  enemy.x=47;
  hide();
  enemy.x=37;
  const until=hero.spells.fractures[enemy.id];
  g.time=until-.18;
  hide();
  g.time=until+.01;
  hide();
  g.time=0;
  hero.dead=true;
  hide();
});

test('Nightshed keeps her essence and venom even though both kits share Faultline’s slot key', () => {
  const {tag,read,marks} = encounter(0,'nightshed');
  assert.deepEqual(marks(),[]);
  assert.match(tag(),/^Venom /);
  assert.match(read().counter.text,/essence/);
});
