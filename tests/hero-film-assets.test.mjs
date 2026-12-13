import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { stories } from '../src/hero-stories.js';
import { films } from '../src/hero-films.js';

test('every Hall clip ships with a playable MP4 header and an index before the picture data', async () => {
  assert.deepEqual(Object.keys(films).sort(),Object.keys(stories).sort());
  for (const key of Object.keys(films)) {
    const file = new URL('../assets/heroes/field/' + key + '.mp4',import.meta.url);
    const bytes = await readFile(file);
    assert.equal(bytes.toString('ascii',4,8),'ftyp',key + ' must ship as video on a plain Git checkout');
    const media = bytes.indexOf('mdat'), index = bytes.indexOf('moov');
    assert.ok(index > 0 && index < media && media + 8 < bytes.length,key);
    const tracks = bytes.subarray(index,media);
    assert.ok(tracks.includes('avc1') && tracks.includes('mp4a'),key + ' needs both video and audio');
  }
});
