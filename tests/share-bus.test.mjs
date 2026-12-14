import test from 'node:test';
import assert from 'node:assert/strict';
import { canSocketSend, createShareRelayPeer, createSupabaseHub } from '../src/share-bus.js';

test('a socket send waits until the channel is joined', () => {
  assert.equal(canSocketSend('joined', true), true);
  assert.equal(canSocketSend('joining', true), false);
  assert.equal(canSocketSend('joined', false), false);
  assert.equal(canSocketSend(undefined, true), true);
});

test('seat traffic is queued until SUBSCRIBED and is never sent on a closed socket', async () => {
  const sent = [];
  function channel() {
    const listeners = [];
    const channel = {
      state: 'joining',
      on() { return channel; },
      subscribe(callback) {
        queueMicrotask(() => {
          channel.state = 'joined';
          callback('SUBSCRIBED');
        });
        return channel;
      },
      send(message) {
        sent.push(message);
        return Promise.resolve('ok');
      },
      track() { return Promise.resolve('ok'); },
    };
    channel._listeners = listeners;
    return channel;
  }
  const client = {
    realtime: {
      connected: false,
      connect() { this.connected = true; },
      isConnected() { return this.connected; },
    },
    channel() { return channel(); },
    removeChannel() { return Promise.resolve(); },
  };
  const hub = createSupabaseHub(client);
  hub.subscribe('abc2345678', () => {});
  hub.publish('abc2345678', { t: 'lobby', from: 'host' });
  assert.equal(sent.length, 0);
  await new Promise((resolve) => setTimeout(resolve, 20));
  assert.equal(sent.length, 1);
  assert.equal(sent[0].payload.t, 'lobby');
  assert.equal(sent[0].type, 'broadcast');
});

for (const failure of ['offline', 'rejected send']) {
  test(`Supabase reconnect after ${failure} retires a stale click but preserves direction release`, async (t) => {
    let time = 0, status;
    const guest = createShareRelayPeer('guest', () => time);
    const host = createShareRelayPeer('host', () => time);
    const received = [], packets = [];
    const channel = {
      on() {},
      subscribe(callback) { status = callback; },
      send({ payload }) {
        if (!time) {
          if (failure === 'rejected send') return Promise.reject(new Error('offline'));
          return 'ok'; // Lose the first broadcast before the socket goes down.
        }
        packets.push(payload);
        if (payload.t === 'link') host.deliver(payload.body);
        return 'ok';
      },
    };
    const hub = createSupabaseHub({ channel: () => channel });
    t.after(hub.subscribe('room', () => {}));
    guest._emit = body => hub.publish('room', { t: 'link', body });
    host._emit = body => guest.deliver(body);
    host.onMessage = message => received.push(message.c);
    guest.markOpen();
    host.markOpen();
    status('SUBSCRIBED');
    guest.send({ t: 'cmd', c: { t: 'horder', p: 1, k: 'attack', x: 40, z: 23.5 } });
    if (failure === 'offline') status('CHANNEL_ERROR');
    else await new Promise(resolve => setImmediate(resolve));

    const release = { t: 'hdir', x: 0, z: 0, s: false };
    guest.send({ t: 'cmd', c: release });
    for (time = 150; time <= 2000; time += 150) guest.retryOrders();
    hub.publish('room', { t: 'lobby' });
    time = 2600;
    status('SUBSCRIBED');
    host.sendFast({ t: 'w' });
    assert.deepEqual(received, [release]);
    assert.deepEqual(packets, [
      { t: 'lobby' },
      { t: 'link', body: { t: 'cmd', seq: 2, prior: [null], c: release } },
    ]);
    host.sendFast({ t: 'w' });
    assert.equal(guest.pendingDirection, null);
  });
}
