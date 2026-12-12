// node scripts/compare-siege-replay.mjs recording.json [chromium firefox]
// Feed the same local command log to each engine. No account or backend.
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { readFile } from 'node:fs/promises';
import { chromium, firefox, webkit } from 'playwright';

const [, , file, ...engines] = process.argv;
if (!file) throw Error('Provide a shared replay JSON file.');
const replay = JSON.parse(await readFile(file, 'utf8'));
const root = new URL('../', import.meta.url);

// This function also runs in the browser. Keep imports relative to the
// supplied root and sample the simulation, independent of rendering speed.
async function simulate({ replay, base }) {
  const { openReplay, playReplayTo } = await import(base + 'src/share-replay.js');
  const { stateHash } = await import(base + 'src/lockstep-hash.js');
  const session = openReplay(replay);
  if (session.status !== 'ready') throw Error(session.error || session.status);
  const samples = [];
  while (session.step < replay.frames && !session.game.over) {
    playReplayTo(session, Math.min(session.step + 30, replay.frames), { snapEvery: Infinity });
    session.game.events.length = 0;
    samples.push({ tick: session.step, hash: stateHash(session.game) });
  }
  return { frames: session.step, hash: stateHash(session.game), samples };
}

const expected = await simulate({ replay, base: root.href });
assert.equal(expected.frames, replay.frames);
assert.equal(expected.hash, replay.hash);
for (const name of engines.length ? engines : ['chromium', 'firefox']) {
  const engine = new Map(Object.entries({ chromium, firefox, webkit })).get(name);
  if (!engine) throw Error('Unknown browser ' + name);
  const browser = await engine.launch(name === 'chromium' ? { executablePath: process.env.CHROME_PATH } : {});
  try {
    const page = await browser.newPage();
    await page.route('**/*', route => {
      const { pathname } = new URL(route.request().url());
      if (pathname === '/') return route.fulfill({ contentType: 'text/html', body: '<!doctype html>' });
      if (!/^\/src\/[a-z0-9_/-]+\.js$/i.test(pathname)) return route.abort();
      return route.fulfill({ path: fileURLToPath(new URL(pathname.slice(1), root)), contentType: 'text/javascript' });
    });
    await page.goto('http://replay.test/');
    const result = await page.evaluate(simulate, { replay, base: '/' });
    for (const [i, sample] of expected.samples.entries()) {
      assert.deepEqual(result.samples[i], sample, name + ' differs at tick ' + sample.tick);
    }
    assert.equal(result.frames, expected.frames);
    assert.equal(result.hash, expected.hash);
    console.log(name, browser.version(), result.frames, 'ticks,', result.samples.length, 'hashes matched');
  } finally {
    await browser.close();
  }
}
