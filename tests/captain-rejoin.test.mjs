import test from 'node:test';
import assert from 'node:assert/strict';
import { CONQUEST_ID, DODGE_CD, DODGE_IFRAMES, DODGE_TIME, HEROES, SIM_DT, levelById } from '../src/config.js';
import { Game } from '../src/game.js';
import { TerrainField } from '../src/terrain.js';
import { fieldTeam, guestPlayer } from '../src/briarford.js';
import { guestCommand } from '../src/multiplayer-command.js';
import { hostWindowCommands } from '../src/multiplayer-windows.js';
import { LOCKSTEP_WINDOW_TICKS } from '../src/share-lockstep.js';
import { buildShareReplay, replayShare, withGuestRecording } from '../src/share-replay.js';
import { setFogViewer } from '../src/fog-of-war.js';
import { recheckCast } from '../src/field-casting.js';
import { abilityCooldown } from '../src/hero-abilities.js';
import { stateHash } from '../src/lockstep-hash.js';

const level = levelById(CONQUEST_ID);
const map = new TerrainField(level.seed,level.theme,level);
const clone = value => JSON.parse(JSON.stringify(value));
function start(field, saved = null) {
  const g = new Game(map,'normal',field,saved,level.id,'campaign',{ rngSeed:36447 });
  g.inputLog = [];
  return g;
}
function restore(host, seat) {
  const packet = clone(withGuestRecording({ snap:host.snapshot() },host,{ relay:true }));
  const copy = start(host.heroKeys,packet.snap);
  copy.inputLog = packet.recording;
  setFogViewer(copy,seat);
  assert.equal(stateHash(copy),stateHash(host),'guest rebuild on tick ' + host.steps);
  return copy;
}

// Window order and seat identity come from the host, including the room
// variant where the only guest commands the first captain on the East.
function bundle(host,field,orders) {
  const guests = [];
  for (let i = 0; i < field.length - 1; i++) {
    const seat = guestPlayer(i,field);
    if (seat < 0) break;
    guests.push(orders(seat).map(input => {
      const cmd = guestCommand(input,seat,field.length,host);
      assert.ok(cmd);
      return cmd;
    }));
  }
  return hostWindowCommands(host.steps / LOCKSTEP_WINDOW_TICKS,
    orders(0).map(input => ({ ...input, p:0 })),guests,field);
}

test('held sprint changes the field hash before steering resumes after a roll', () => {
  const host = start(fieldTeam(['torren','corvin'],'normal',true));
  host.exec({t:'dodge',p:2,x:-1,z:0});
  host.exec({t:'hdir',p:2,x:0,z:1,s:true});
  host.update(SIM_DT);
  const guest = restore(host,2);
  assert.equal(guest.heroes[2].sprint,true);
  guest.exec({t:'hdir',p:2,x:0,z:1,s:false});
  assert.notEqual(stateHash(guest),stateHash(host));
});

test('all captains resume a held roll, release keys and roll again at the first legal window', () => {
  const keys = Object.keys(HEROES);
  const next = Math.round(DODGE_CD / SIM_DT);
  assert.equal(next % LOCKSTEP_WINDOW_TICKS,0);
  for (let offset = 0; offset < keys.length; offset += 4) {
    const field = fieldTeam(keys.slice(offset,offset+4),'normal');
    const host = start(field);
    let guest;
    function orders(p) {
      const x = field[p].team ? -1 : 1;
      switch (host.steps) {
        case 0: return [{ t:'hdir',x,z:0,s:true },{ t:'dodge',x,z:0 }];
        case 4: return [{ t:'horder',k:'attack',x:40,z:40.5 }];
        case 6: return [{ t:'hdir',x:0,z:0,s:false }];
        case 18: return [{ t:'hhalt',k:'hold' }];
        case next: return [{ t:'dodge',x:0,z:1 }];
        default: return [];
      }
    }
    // Restore on both sides of a window boundary, with each type of
    // movement in progress. Never replay the previous half-window.
    while (host.steps <= next) {
      const frame = host.steps;
      if ([3,6,11,18,next-1].includes(frame)) guest = restore(host,1 + frame % 3);
      const peers = guest ? [host,guest] : [host];
      if (frame % LOCKSTEP_WINDOW_TICKS === 0) {
        const commands = bundle(host,field,orders);
        for (const g of peers) for (const c of commands) g.exec(clone(c));
      }
      for (const g of peers) g.update(SIM_DT);
      if (guest) assert.equal(stateHash(guest),stateHash(host),'after frame ' + frame);
      for (const h of host.heroes) {
        if (frame < next) {
          assert.equal(h.dodgeIT > 0,host.steps < Math.ceil(DODGE_IFRAMES/SIM_DT),h.key);
          assert.equal(h.dodgeT > 0,host.steps < Math.ceil(DODGE_TIME/SIM_DT),h.key);
        }
        if (frame === 6) {
          assert.equal(h.orderKind,'attack');
          assert.equal(h.sprint,false);
        }
        if (frame === next-2) assert.ok(h.dodgeCd > 0,h.key);
        if (frame === next-1) assert.equal(h.dodgeCd,0,h.key);
        if (frame === next) assert.equal(h.dodgeZ,1,h.key);
      }
    }
    assert.deepEqual(guest.inputLog,host.inputLog);
    assert.equal(host.events.filter(e=>e.type==='dodge').length,8);
    assert.equal(replayShare(clone(buildShareReplay(host))).status,'verified');
  }
});

test('guest repair preserves rejected and successful strides, including the first order after the roll', () => {
  for (const keys of [['torren','corvin'],['corvin','torren']]) {
    const field = fieldTeam(keys,'normal',true);
    const host = start(field);
    const goal = { t:'cast',slot:0,x:40,z:40.5 };
    function orders(p) {
      const keep = host.hqFor(p);
      switch (host.steps) {
        case 0: return [{ t:'dodge',x:p ? 1 : -1,z:0 }];
        case 10: return [goal]; // still rolling
        case 12: return [{ ...goal,x:keep.cx,z:keep.cz }]; // solid footprint
        case 14: return [goal];
        case 16: return [{ t:'horder',k:'attack',x:goal.x,z:goal.z }];
        case 18: return [{ t:'hdir',x:0,z:0,s:false }];
        default: return [];
      }
    }
    let guest = restore(host,2);
    for (let frame = 0; frame < 40; frame++) {
      if (frame === 14) {
        const pending = { actor:guest.heroes[2], at:guest.time, until:350, cmd:goal };
        assert.equal(recheckCast(guest,guest.heroes[2],pending,0),true);
        guest = restore(host,2);
        assert.equal(recheckCast(guest,guest.heroes[2],pending,0),false);
      }
      if (frame === 9 || frame === 15 || frame === 17) guest = restore(host,2);
      if (frame % LOCKSTEP_WINDOW_TICKS === 0) {
        const commands = bundle(host,field,orders);
        for (const g of [host,guest]) for (const c of commands) g.exec(clone(c));
      }
      for (const g of [host,guest]) {
        g.update(SIM_DT);
        for (const p of [0,2]) {
          const h = g.heroes[p];
          assert.equal(abilityCooldown(h,0)>0,frame>=14,h.key + ' frame ' + frame);
          if (frame === 12) assert.equal(h.spells.mana,h.def.mana);
          if (frame === 18) assert.equal(h.orderKind,'attack');
        }
      }
      assert.equal(stateHash(guest),stateHash(host),'after frame ' + frame);
    }
    assert.equal(host.events.filter(e=>e.type==='stride').length,2);
    const replay = buildShareReplay(guest);
    assert.deepEqual(replay,buildShareReplay(host));
    assert.equal(replayShare(clone(replay)).status,'verified');
  }
});
