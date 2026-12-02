import test from 'node:test';
import assert from 'node:assert/strict';
import {CASTLE_FLAGSHIP_ID as id,CASTLE_RECONSTRUCTION_ID as study,CASTLE_TRIAL_ID as trial,LEVELS,levelById} from '../src/config.js';
import {customCategory} from '../src/custom-categories.js';
import {publicRoomMapAllowed,publicRoomSetup,committedSetupPatch} from '../src/lobby-reliability.js';
import {OnlineLobby,LOBBY_PROTOCOL_VERSION as protocolVersion,roomCompatibility} from '../src/online.js';
import {UI} from '../src/ui.js';
test('the ordinary map browser lists one Iron Rain row with two rules and leaves out review maps', () => {
  const maps = UI.prototype._arcadeMaps();
  const [flagship] = maps.filter(map => map.level === id);
  assert.deepEqual(maps.filter(map => [id, trial, study].includes(map.level)), [flagship]);
  assert.ok(flagship);
  assert.deepEqual(flagship.rulesets.map(rule => [rule.key, rule.label]), [
    ['siege', 'The Long Siege'],
    ['battle-or-ally', 'Battle or Ally'],
  ]);
  const select = key => UI.prototype.selectedLobbyMap.call({
    _selectedArcadeMap: flagship,
    _pickedMapRules: { [flagship.id]: key },
  });
  assert.equal(select('siege').mode, 'campaign');
  assert.equal(select('siege').supportsSolo, true);
  assert.equal(select('battle-or-ally').mode, 'battle-or-ally');
  assert.equal(select('battle-or-ally').supportsSolo, false);
  assert.equal(select('battle-or-ally').supportsHosting, true);
  assert.equal(customCategory('campaign', levelById(id)), 'iron-rain');
  assert.equal(LEVELS.some(level => level.id === id), false);
});
test('both flagship configurations survive persisted public room read and updates',()=>{
 for(const mode of ['campaign','battle-or-ally']){
  const room={metadata:{kind:'custom',mode,level:id,protocolVersion}};
  assert.equal(roomCompatibility(room).compatible,true);
  assert.equal(publicRoomSetup(room).mode,mode);
  assert.equal(committedSetupPatch(room,{difficulty:'brutal'}).mode,mode);
 }
 for(const [level,mode,custom] of [[study,'campaign',true],[trial,'campaign',true],[id,'survival',true],[id,'labyrinth',true],[1,'battle-or-ally',true],[id,'battle-or-ally',false],[id,'campaign',false]]){
  assert.equal(publicRoomMapAllowed(level,mode,custom),false);
  assert.equal(roomCompatibility({metadata:{protocolVersion,level,mode,...(custom?{kind:'custom'}:{})}}).compatible,false);
 }
});

test('public room insert sends the actual flagship rule and map, rejects private IDs before any insert',async()=>{
 const writes=[], stop=new Error('fixture stops after recording the outgoing row');
 const context={me:{id:'host',name:'Alex'},sb:{from(table){assert.equal(table,'rooms');return {insert(row){writes.push(row);throw stop;}};}}};
 for(const mode of ['campaign','battle-or-ally']){
  await assert.rejects(()=>OnlineLobby.prototype.createGame.call(context,{kind:'custom',level:id,mode}),e=>e===stop);
  assert.equal(writes.at(-1).metadata.level,id);assert.equal(writes.at(-1).metadata.mode,mode);
  assert.equal(writes.at(-1).metadata.kind,'custom');
 }
 await assert.rejects(()=>OnlineLobby.prototype.createGame.call(context,{kind:'custom',level:trial,mode:'campaign'}),/cannot be hosted/);
 assert.equal(writes.length,2);
});
