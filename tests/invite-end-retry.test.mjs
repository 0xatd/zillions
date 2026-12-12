import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { closeLobby } from '../src/share-link.js';

const source = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
const exit = source.slice(source.indexOf('  async _leaveOnlineMatch('), source.indexOf('  async _sendLobbyChat('));
const leave = new Function('closeLobby', 'return ({' + exit + '})._leaveOnlineMatch')(closeLobby);

test('when the relay drops the first end notice, retry only the still waiting guest', async () => {
  const sends = [0, 0];
  let reloaded = 0;
  const host = {
    _customBattle: true, _shareCode: 'abc2345678', mpRole: 'host', _shareLobby: { started: true },
    _sharePublishLobby() {}, _reloadAfterMatch() { reloaded++; },
    _broadcast(message) { for (const peer of this.peers) peer.send(message); },
    peers: sends.map((_, i) => ({ open: true, relay: true, send(message) {
      assert.deepEqual(message, { t: 'customHostEnded', code: host._shareCode });
      sends[i]++;
      if (i === 0 || sends[i] > 1) host._shareEnding.ack(i);
    } })),
  };
  await leave.call(host);
  assert.deepEqual(sends, [1, 2]);
  assert.equal(reloaded, 1);
  assert.equal(host._shareEnding, null);
});

test('silent peers cannot block Back or trigger repeated direct sends', async () => {
  let reloaded = 0;
  const sends = [0, 0, 0];
  const host = {
    _customBattle: true, _shareCode: 'abc2345678', mpRole: 'host', _shareLobby: { started: true },
    _sharePublishLobby() {}, _reloadAfterMatch() { reloaded++; },
    _broadcast(message) { for (const peer of this.peers) peer.send(message); },
    peers: sends.map((_, i) => ({ open: true, relay: i > 0, send() { sends[i]++; } })),
  };
  const exiting = leave.call(host);
  host.peers[2] = { open: true, relay: true, send() { assert.fail('replacement received an old end notice'); } };
  await exiting;
  assert.equal(sends[0], 1);
  assert.ok(sends[1] > 1 && sends[1] <= 4);
  assert.equal(sends[2], 1);
  assert.equal(reloaded, 1);
  assert.equal(host._shareEnding, null);
});
