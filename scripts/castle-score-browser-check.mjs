// Run with Playwright Chromium or CHROME_PATH=/your/chromium.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { startReviewServer } from './playability-static-server.mjs';

const server = await startReviewServer();
let browser;
try {
  browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || undefined,
    headless: true,
    args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  const pageErrors = [];
  const audioResponses = new Set();
  page.on('pageerror', e => pageErrors.push(e.message));
  page.on('response', response => {
    if (response.url().includes('/assets/audio/castle-score/') && response.ok()) {
      audioResponses.add(new URL(response.url()).pathname.split('/').at(-1));
    }
  });
  await page.addInitScript(() => { window.ZILLIONS_ASSET_BASE = location.origin; });
  await page.goto(server.url);
  await page.locator('#a-play').click();
  async function waitForCue(cue) {
    await page.waitForFunction(cue => {
      const active = window.__app.audio.beds?.castleScore.active;
      return active?.id === cue && !active.media.paused && active.media.currentTime > 0.05;
    }, cue, { timeout: 30000 });
  }

  await waitForCue('preparation');
  assert.equal(await page.evaluate(() => {
    const { audio, game } = window.__app;
    return !game && !audio.beds.slots.music && audio.musicGain.gain.value === 0;
  }), true, 'Custom Games plays the new theme without the legacy menu tracks');
  await page.locator('.custom-map-row').filter({ hasText: 'Cinder Wastes' }).click();
  await page.locator('#cu-join').click();
  await page.waitForFunction(() => window.__app.game?.levelId === 3 && !window.__app._preparingBattlefield);
  await waitForCue('preparation');
  const first = await page.evaluate(() => {
    const app = window.__app;
    const stream = app.audio.beds.castleScore;
    app.audio.setMusicVolume(0.4);
    const media = stream.active.media;
    // Verify the actual audio graph produces sound from the streamed file.
    const analyser = stream.ctx.createAnalyser();
    analyser.fftSize = 2048;
    stream.output.connect(analyser);
    window.castleAnalyser = analyser;
    media.currentTime = 18;
    return { duration: media.duration, loop: media.loop, musicVolume: app.audio.beds.output.gain.value };
  });
  assert.ok(Math.abs(first.duration - 240) < 0.01);
  assert.equal(first.loop, true);
  assert.ok(Math.abs(first.musicVolume - 0.4) < 0.0001);
  await page.waitForFunction(() => {
    const samples = new Float32Array(window.castleAnalyser.fftSize);
    window.castleAnalyser.getFloatTimeDomainData(samples);
    return samples.some(value => Math.abs(value) > 0.0005);
  }, null, { timeout: 15000 });

  // Founding and subsequent tactical state are controlled fixtures. The
  // normal frame loop still selects cues and the normal audio path plays them.
  await page.evaluate(() => {
    const app = window.__app, game = app.game;
    app.paused = true;
    app.missionIntro = null;
    app.ui.hideMissionIntro();
    game.foundCity(0, 0);
    game.zombies = [];
    game.upcomingSiege = () => [];
  });
  async function fixture(cue, time) {
    await page.evaluate(({ cue, time }) => {
      const g = window.__app.game;
      g.time = time;
      g.ironRain.prep = cue === 'preparation' ? 20 : 0;
      g.firstSiege = cue === 'assault' ? { stage: 'defend', waveIds: [], startedAt: time } : null;
      g.upcomingSiege = () => cue === 'warning' ? [{ nest: g.nests[0], seconds: 10 }] : [];
      g.stance = cue === 'rally' ? 'rally' : 'guard';
      const plot = g.plots.find(p => p.kind !== 'keep');
      plot.work = cue === 'repair' ? { mode: 'repair', left: 20, total: 20, cost: 10 } : null;
    }, { cue, time });
    await page.waitForFunction(({ cue, time }) => {
      const d = window.__app.castleScore;
      return d.candidate === cue && d.time >= time;
    }, { cue, time });
    await page.evaluate(time => { window.__app.game.time = time + 12; }, time);
    await waitForCue(cue);
  }

  await fixture('scouting', 20);
  await fixture('warning', 40);
  await fixture('assault', 60);
  await fixture('repair', 80);
  await fixture('rally', 100);
  const savedOffset = await page.evaluate(() => {
    const stream = window.__app.audio.beds.castleScore;
    return stream.decks.has('preparation') ? null : stream.positions.get('preparation');
  });
  assert.ok(savedOffset >= 17 && savedOffset < 40);
  await fixture('preparation', 120);
  await page.waitForFunction(() => window.__app.audio.beds.castleScore.active.media.currentTime >= 17);
  const resumed = await page.evaluate(() => {
    const stream = window.__app.audio.beds.castleScore;
    return { time: stream.active.media.currentTime, decks: stream.decks.size, active: stream.active.id };
  });
  assert.ok(resumed.time >= savedOffset - 0.1 && resumed.time < savedOffset + 4, JSON.stringify(resumed));
  assert.ok(resumed.decks <= 3);
  assert.equal(resumed.active, 'preparation');

  await page.evaluate(() => {
    window.__app.game.over = true;
    window.__app.game.won = true;
  });
  await page.waitForFunction(() => {
    const beds = window.__app.audio.beds;
    return !beds.castleScore.active && beds.slots.music?.id === 'victory';
  });
  assert.deepEqual([...audioResponses].sort(), ['assault.ogg', 'preparation.ogg', 'rally.ogg', 'repair.ogg', 'scouting.ogg', 'warning.ogg']);
  assert.deepEqual(pageErrors, []);
  console.log(JSON.stringify({ audioResponses: [...audioResponses].sort(), first, resumed, outcome: 'victory', pageErrors }));
} finally {
  await browser?.close();
  await server.close();
}
