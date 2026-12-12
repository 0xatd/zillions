import test from 'node:test';
import assert from 'node:assert/strict';
import { customInviteTarget } from '../src/title-siege.js';

test('join uses only a valid room code and keeps the current origin', () => {
  const origin = 'https://play.example';
  const code = 'abcde23456';
  const room = origin + '/?coop=' + code + '&custom=1';
  for (const input of [room, '  ABCDE23456 ', 'https://elsewhere.example/?coop=' + code + '&custom=1&another=1']) {
    assert.equal(customInviteTarget(input, origin), room);
  }
  for (const input of ['', 'a bcd23456', '?coop=' + code, 'javascript:alert(1)', 'https://example.org/?coop=' + code, room + '0']) {
    assert.equal(customInviteTarget(input, origin), null);
  }
});
