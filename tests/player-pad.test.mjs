import test from 'node:test';
import assert from 'node:assert/strict';
import { PlayerPad } from '../src/player-pad.js';
import { HeroPad } from '../src/hero-pad.js';

function device(index) {
  return { index, id:'Controller', mapping:'standard', axes:[0,0,0,0],
    buttons:Array.from({length:17},()=>({pressed:false,value:0})) };
}

test('a quiet first controller yields to a press on a second, even across UI and game polls', () => {
  const seat = new PlayerPad(), hero = {}, input = new HeroPad();
  const a = device(0), b = device(2), pads = [a,null,b];
  const sample = () => input.sample(seat.read(pads),hero,true,true);
  assert.equal(sample(), null);
  a.axes[0] = .07;
  b.buttons[4].pressed = true;
  assert.equal(seat.read(pads), b);
  assert.equal(sample().position, 0);
  assert.equal(sample().position, null);
  b.buttons[4].pressed = false;
  assert.equal(seat.read(pads), b);
  assert.equal(sample().released, 1<<4);
  a.axes[0] = -.8;
  assert.equal(sample().move.x, -1);
  a.axes[0] = 0;
  assert.equal(sample().move.amount, 0);
  b.buttons[14].pressed = true;
  assert.equal(seat.read(pads), b, 'the HUD and hero share the active pad');
  assert.equal(sample().cancel, true);
});

test('pressing both controllers cannot steal a held aim or transfer a cast on disconnect', () => {
  const seat = new PlayerPad();
  const a = device(0), b = device(1);
  const poll = () => seat.read([a,b]);
  assert.equal(poll(), a);
  a.buttons[7].value = .8;
  b.buttons[4].pressed = true;
  assert.equal(poll(), a);
  a.buttons[7].value = .33;
  assert.equal(poll(), a);
  a.buttons[7].value = .2;
  assert.equal(poll(), a);
  assert.equal(poll(), a);
  a.connected = false;
  assert.equal(poll(), null, 'the held spare must return to neutral');
  b.buttons[4].pressed = false;
  assert.equal(poll(), b);
  b.buttons[4].pressed = true;
  assert.equal(poll(), b);
});

test('a fresh device on the same port must rest before it can act', () => {
  const seat = new PlayerPad(), a = device(1), b = device(1);
  b.id = 'Replacement';
  assert.equal(seat.read([null,a]), a);
  b.axes[0] = 1;
  assert.equal(seat.read([null,b]), null);
  b.axes[0] = .12;
  assert.equal(seat.read([null,b]), b);
  assert.equal(seat.read([]), null);
  b.buttons[4].pressed = true;
  assert.equal(seat.read([null,b]), null);
});

test('an unlabelled menu device never hides a standard controller', () => {
  const seat = new PlayerPad(), a = device(1), wheel = { buttons:[{pressed:true}] };
  assert.equal(seat.read([wheel]), wheel);
  assert.equal(seat.read([wheel,a]), a);
  assert.equal(seat.read([wheel,a]), a);
  assert.equal(seat.read([wheel]), wheel);
});
