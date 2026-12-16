// Real local launches, claims, Keep destruction and rematches. Stage the
// finishing blows rather than running an entire siege on software WebGL.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { startReviewServer } from './playability-static-server.mjs';

const server = await startReviewServer();
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
try {
  const out = process.env.QA_OUTPUT;
  if (out) await mkdir(out, { recursive: true });
  for (const coop of [false, true]) {
    const page = await browser.newPage({
      viewport: coop ? { width: 390, height: 844 } : { width: 1280, height: 720 },
      isMobile: coop, hasTouch: coop, reducedMotion: 'reduce',
    });
    const errors = [];
    page.on('pageerror', err => { errors.push(err.message); console.error(err); });
    page.setDefaultTimeout(120000);
    const press = selector => coop ? page.locator(selector).tap() : page.locator(selector).click();
    const shot = async label => {
      if (out) await page.screenshot({ path: out + '/' + (coop ? 'phone-' : 'desktop-') + label + '.jpg' });
    };
    await page.goto(server.url + '/?play=battles&quality=low&assetBase=', { waitUntil: 'domcontentloaded' });
    await press('#a-classic');
    await press('#a-bots');
    await page.selectOption('[data-computer-hero="3"]', 'sniper');
    await page.selectOption('[data-computer-diff="3"]', 'brutal');
    await page.selectOption('[data-computer-diff="4"]', 'casual');
    if (coop) {
      await page.selectOption('#castle-mode', 'campaign');
    } else {
      await page.selectOption('[data-host-team="1"]', '2');
      await page.selectOption('[data-host-team="2"]', '2');
      await page.selectOption('[data-host-team="4"]', '3');
      await press('#match-options summary');
      await shot('options');
      await press('#herorow [data-key="scott"]');
      await press('#diffseg [data-diff="casual"]');
      await press('#match-options summary');
    }
    const launch = async selector => {
      await press(selector);
      await page.waitForFunction(() => __app.game?.castleBotsV2 && !__app.game.over
        && !__app._startLock && !__app._loadingZoom && !__app.missionIntro);
      const state = await page.evaluate(() => {
        const { game: g, _match: m } = __app;
        return {
          level: g.levelId, mode: g.mode, diff: g.diffKey, culture: g.culture, roster: g.heroSetups,
          teams: g.castleRelations?.sides ?? null, bots: g.computerSeats, seed: m.seed,
          fresh: !g.hq && !g.inputLog.length && g.rngSeed === m.seed,
          local: __app._customBattle && !m.ticket && !m.roomId && !__app.netMode && !__app._shareLobby,
        };
      });
      console.log(selector, state.mode, state.diff, state.teams, state.seed);
      assert.ok(state.local && state.fresh && Number.isInteger(state.seed));
      assert.deepEqual(state.bots, { 1: 'normal', 2: 'brutal', 3: 'casual' });
      assert.deepEqual(state.teams, coop ? null : [2, 2, 1, 3]);
      assert.equal(state.mode, coop ? 'campaign' : 'battle-or-ally');
      if (!coop) {
        assert.equal(state.roster[0].k, 'scott');
        assert.equal(state.diff, 'casual');
      }
      return state;
    };
    const initial = await launch('#s-start');
    let seed = initial.seed;
    for (const won of [false, true]) {
      await press('#site-capture button');
      await page.waitForFunction(() => __app.game.heroes[0].orderKind === 'move' || __app.game.captureStatus(0));
      const founded = await page.evaluate(() => {
        const g = __app.game;
        for (let i = 0; i < 1200 && g.commanderBases.some((_, p) => !g.hqFor(p)); i++) g.update(1 / 30);
        __app._consumeEvents();
        return g.commanderBases.every((_, p) => g.hqFor(p));
      });
      assert.ok(founded);
      await page.evaluate(() => {
        const g = __app.game;
        g._destroyBuilding(g.hqFor(3), true);
        g.update(1 / 30);
        // Batches larger than 90 events trim older visual effects.
        g.events.push(...Array(100).fill({ type: 'gateState', player: 1, blocked: true }));
        __app._consumeEvents();
      });
      await page.locator('#toasts').getByText(/Keep fell/).waitFor();
      await shot(won ? 'mid-win' : 'mid-loss');
      const cleared = await page.evaluate(win => {
        const g = __app.game;
        const ui = __app.ui;
        const field = ui.showFieldBanner('Retreat', 'bad', 10000);
        const account = ui.showBanner('Account notice', 'good', 10000);
        if (win && !g.castleRelations) {
          for (const front of g.nests) if (!front.offMap) front.alive = false;
          g._gameOver(true);
        } else {
          for (const p of win ? [2] : g.castleRelations ? [0, 1] : [0, 1, 2]) {
            g._destroyBuilding(g.hqFor(p), true);
          }
          g.update(1 / 30);
        }
        g.events.push(...Array(100).fill({ type: 'gateState', player: 1, blocked: true }));
        g.events.push({ type: 'gateState', player: 0, blocked: true });
        __app._consumeEvents();
        const has = id => ui.nav.toasts.some(item => item.id === id);
        const ok = !has(field) && has(account) && !ui.nav.toasts.some(item => item.text.startsWith('Gate still open'));
        ui.nav.dismissToast(account);
        ui._paintToasts();
        return ok;
      }, won);
      assert.ok(cleared, 'only field notices clear at match end');
      await page.locator('#b-siege-rematch').waitFor();
      const results = page.locator('#screen-results');
      await shot(won ? 'win' : 'loss');
      assert.equal(await results.locator('h1').innerText(), won ? 'VICTORY' : 'DEFEAT');
      assert.match(await results.innerText(), /No campaign progress or rewards/);
      assert.equal(await results.locator('#b-invite-rematch, #b-siege-harder').count(), 0);
      assert.deepEqual(await page.evaluate(() => {
        const check = __app._canRematchSiege;
        return [{ netMode: true }, { replay: {} }, { _shareLobby: {} }, { mpRole: 'host' },
          { mpRole: 'guest' }, { mpRole: 'spectator' }, { lobby: { game: {} } }, { _seedRun: true },
          { _match: { roomId: 'room' } }, { _match: { world: {} } }, { _customBattle: false },
        ].filter(overrides => check.call(Object.assign(Object.create(__app), overrides), __app.game));
      }), []);
      assert.match(await results.locator('.result-summary').innerText(), coop ? /Fronts broken/i : /Rivals out/i);
      const totals = await results.locator('.result-summary strong').allTextContents();
      if (coop) assert.equal(totals[1], won ? '12/12' : '0/12');
      else assert.deepEqual(totals.slice(1), won ? ['2/2', '2/2'] : ['0/2', '1/2']);
      if (coop && !won) {
        await page.setViewportSize({ width: 568, height: 320 });
        await shot('landscape');
      }
      for (const selector of ['#b-siege-rematch', '#b-share-replay', '#b-restart']) {
        assert.ok(await results.locator(selector).evaluate(button => {
          const r = button.getBoundingClientRect();
          return r.height >= 44 && r.top >= 0 && r.bottom <= innerHeight
            && button.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
        }), selector + ' unreachable');
      }
      if (coop && !won) await page.setViewportSize({ width: 390, height: 844 });
      await press('.battle-report summary');
      await shot(won ? 'win-report' : 'loss-report');
      assert.equal(await results.locator('.bot-results li').count(), 4);
      assert.match(await results.locator('.bot-results').innerText(), /Brutal bot/);
      assert.doesNotMatch(await results.locator('.bot-results').innerText(), /NaN|undefined/);
      await press('.battle-report summary');
      const next = await launch('#b-siege-rematch');
      assert.notEqual(next.seed, seed);
      assert.deepEqual(next, { ...initial, seed: next.seed });
      seed = next.seed;
    }
    await shot('rematch');
    if (!coop) {
      await press('#b-menu');
      await press('#p-restart');
      const restarted = await launch('#room-confirm-leave');
      assert.notEqual(restarted.seed, seed);
      assert.deepEqual(restarted, { ...initial, seed: restarted.seed });
    } else {
      await page.evaluate(() => {
        __app.game._gameOver(false);
        __app._consumeEvents();
      });
      await press('#b-restart');
      await page.locator('#cu-join').waitFor();
      assert.equal(await page.evaluate(() => __app.game), null);
    }
    assert.deepEqual(errors, []);
    await page.close();
  }
} finally {
  await browser.close();
  await server.close();
}
