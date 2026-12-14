import test from 'node:test';
import assert from 'node:assert/strict';
import { createShareRelayPeer } from '../src/share-bus.js';
import { guestCommand } from '../src/multiplayer-command.js';

const north = { t:'horder', p:1, k:'attack', x:40, z:23.5 };
const hold = { t:'hhalt', p:1, k:'hold' };
const press = { t:'hdir', p:1, x:-1, z:0, s:true };
const release = { t:'hdir', p:1, x:0, z:0, s:false };

function pair() {
  let time = 0;
  const host = createShareRelayPeer('guest', () => time);
  const guest = createShareRelayPeer('host', () => time);
  const commands = [], packets = [], windows = [];
  guest._emit = m => packets.push(structuredClone(m));
  host._emit = m => windows.push(structuredClone(m));
  host.onMessage = msg => {
    const c = guestCommand(msg.c, 1, 2);
    if (c) commands.push(c);
  };
  guest.markOpen();
  host.markOpen();
  return { host, guest, commands, packets, windows, send: c => guest.send({ t:'cmd', c }),
    beat(ms) {
      time += ms;
      guest.retryOrders();
    },
    tick(ms) {
      time += ms;
      host.sendFast({ t:'w', w:windows.length, c:[], p:[] });
      guest.deliver(windows.at(-1));
    } };
}

test('a lost guest click and a lost receipt still commit exactly one validated order', () => {
  const { send, tick, packets, host, guest, commands, windows } = pair();
  send(north);
  tick(100);
  assert.equal(packets.length, 1);
  tick(60);
  host.deliver(packets[1]);
  host.sendFast({ t:'w', w:2, c:[north], p:[] });
  assert.equal(windows.at(-1).cmdAck, 1);
  // More stale receipts can cause a resend before that acknowledgment arrives.
  guest.deliver(windows[0]);
  host.deliver(packets[0]);
  host.deliver(packets[1]);
  tick(500);
  guest.deliver(windows[0]);
  assert.equal(packets.length, 2);
  assert.deepEqual(commands, [north]);
});

test('heartbeat retries stop on receipt, expiry or disconnect', () => {
  const { send, beat, tick, packets, host, guest, commands } = pair();
  send(north);
  beat(150);
  host.deliver(packets.at(-1));
  tick(1);
  beat(300);
  assert.equal(packets.length,2);
  send(hold);
  beat(2000);
  assert.deepEqual(packets.at(-1).c,hold);
  beat(151);
  assert.equal(packets.length,4,'the old order is no longer being retried');
  tick(0);
  assert.equal(packets.at(-1).c,null,'a restored link retires the expired order');
  host.deliver(packets.at(-1));
  host.deliver(packets[3]);
  assert.deepEqual(commands,[north]);
  send(north);
  const count = packets.length;
  guest.destroy();
  beat(200);
  assert.equal(packets.length,count);
});

test('newer packets carry missing commands in order and never choose the seat', () => {
  const { send, tick, packets, host, commands, windows } = pair();
  send(north);
  send({ ...north, p:0 });
  send(hold);
  host.deliver(packets[2]);
  host.deliver(packets[1]);
  host.deliver(packets[0]);
  tick(200);
  assert.deepEqual(commands, [north, hold]);
  assert.equal(windows[0].cmdAck, 3);
  send(release);
  assert.deepEqual(packets.at(-1).prior, []);
  host.deliver(packets.at(-1));
  assert.deepEqual(commands, [north, hold, release]);
});

test('a prolonged outage retires stale orders but a key release always follows its press', () => {
  const { send, tick, packets, host, guest, commands } = pair();
  send(press);
  host.deliver(packets[0]);
  send(north);
  send(release);
  assert.deepEqual(guest.pendingDirection, { x:0, z:0, s:false });
  tick(2400);
  host.deliver(packets.at(-1));
  host.deliver(packets[1]);
  tick(200);
  assert.equal(guest.pendingDirection, null);
  assert.deepEqual(commands, [press, release]);
});

test('bounded relay backlog preserves the last key state and retires with the peer', () => {
  const { send, tick, packets, host, guest, commands } = pair();
  for (let i = 0; i < 70; i++) send(hold);
  send(press);
  send(release);
  assert.equal(packets.length, 32);
  host.deliver(packets.at(-1));
  tick(100);
  host.deliver(packets.at(-1));
  assert.equal(commands.length, 33);
  assert.deepEqual(commands.at(-1), release);
  guest.destroy();
  assert.equal(guest.pendingDirection, null);
  tick(200);
  assert.equal(packets.length, 33);
});

test('reject missing numbers, oversized batches and invalid receipts without stalling the next click', () => {
  const { send, tick, packets, host, guest, commands } = pair();
  send(north);
  for (const seq of [0, 2, 0.5, NaN, Infinity, '1']) host.deliver({ ...packets[0], seq });
  host.deliver({ ...packets[0], prior:Array(32).fill(hold), seq:33 });
  for (const cmdAck of [-1, 2, 0.5, Infinity, '1']) guest.deliver({ t:'w', cmdAck });
  assert.equal(commands.length, 0);
  tick(200);
  host.deliver(packets[1]);
  assert.deepEqual(commands, [north]);
});

test('a broadcast window never shares one guest’s receipt with another', () => {
  const a = pair(), b = pair();
  const bundle = { t:'w', w:3, p:[], c:[hold] };
  a.send(hold);
  a.host.deliver(a.packets[0]);
  a.host.sendFast(bundle);
  b.host.sendFast(bundle);
  assert.equal(a.windows[0].cmdAck, 1);
  assert.equal(b.windows[0].cmdAck, 0);
  assert.equal(bundle.cmdAck, undefined);
  assert.deepEqual(a.windows[0].c, b.windows[0].c);
});

test('the warning clock samples the newest fresh receipt, ignoring duplicates, outages and invalid receipts', () => {
  const { send, guest, host, packets, tick, windows } = pair();
  assert.equal(guest.commandRoundTripMs,0);
  send(north);
  tick(90);
  send(hold);
  host.deliver(packets.at(-1));
  guest.deliver({ t:'w', cmdAck:20 });
  assert.equal(guest.commandRoundTripMs,0);
  tick(200);
  assert.equal(guest.commandRoundTripMs,200);
  tick(65);
  guest.deliver(windows[0]);
  assert.equal(guest.commandRoundTripMs,200);
  send(press);
  host.deliver(packets.at(-1));
  tick(120);
  assert.equal(guest.commandRoundTripMs,180);
  send(release);
  host.deliver(packets.at(-1));
  tick(2000);
  assert.equal(guest.commandRoundTripMs,180);
  assert.equal(guest.pendingDirection,null);
  assert.equal(packets.length,4);
});
