import { castleSideResult } from '../src/castle-relations.js';
import { replayShare } from '../src/share-replay.js';

// Exercise both players through the same post buttons used during a match.
// Do not move heroes, clear guards or transplant a simulation between tabs.
const north = '#banners [data-post="1"]';

// Each player can march as soon as their own screen is ready. Waiting for
// the slower tab and two more pointer round trips can cost the entire first
// wave on a software renderer. Only activate a visible, unobscured button.
export async function marchNorth(page) {
  await page.waitForFunction(selector => {
    const a = window.__app;
    if (!a?.game?.conquest || !a.netMode || a.startBarrier || a._preparingBattlefield ||
        a.missionIntro || a.paused || !a.simFrame || !a.ui.overlayHidden()) return false;
    const post = document.querySelector(selector);
    if (!post || post.disabled) return false;
    const r = post.getBoundingClientRect();
    if (!r.width || !r.height || !post.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))) return false;
    post.click();
    return true;
  }, north, { timeout: 90000 });
}

export async function callNorth(host, guest) {
  const peers = [host.page, guest.page];
  await host.page.locator('#ask-ally').click();
  await host.page.locator(north).click();
  await guest.page.waitForFunction(() => {
    const call = window.__app?.game?.conquest?.pings[0];
    return call?.site === 1 && call.player === 0 && document.querySelector('#banners [data-post="1"].help');
  });
  await Promise.all(peers.map(page => page.waitForFunction(() => {
    const log = window.__app.game.inputLog;
    return [0,1].every(seat => log.some(([,c]) => c.t === 'horder' && c.p === seat));
  }, null, { timeout: 15000 })));
  console.log('Conquest opening orders recorded at', await host.page.evaluate(() =>
    window.__app.game.inputLog.filter(([,c]) => c.t === 'horder').map(([frame,c]) => [frame,c.p])));
}

// A slow browser can be fighting the first wave before it finishes its
// opening clicks. A death clears the order. Send one new order for that
// life, independently for each player, through the same visible button.
async function captureNorth(page, seat) {
  let deaths = 0, clicks = 1, arrived = false;
  for (;;) {
    const next = await page.waitForFunction(({seat, deaths, arrived}) => {
      const g = window.__app.game, post = g.conquest.sites[1], hero = g.heroes[seat];
      const near = h => Math.hypot(h.x - post.x, h.z - post.z) < 13;
      // A hero can die between reaching the fight and taking the flag.
      if (!arrived && g.heroes.slice(0, 2).every(near)) return 'arrived';
      if (arrived && post.owner === 0 && g.conquest.reinforcements[0] >= 3) return 'captured';
      if (hero.heroDeaths > deaths && !hero.dead && !near(hero) && hero.orderX == null) return hero.heroDeaths;
      return false;
    }, { seat, deaths, arrived }, { timeout: 90000 });
    const result = await next.jsonValue();
    if (result === 'arrived') { arrived = true; continue; }
    if (result === 'captured') return clicks;
    if (clicks >= 3) throw Error('Could not take North Ridge after two respawns');
    deaths = result;
    await page.locator('#banners [data-post="1"]').click();
    clicks++;
    console.log('Conquest: ordered North after respawn', { seat, deaths });
  }
}

export async function verifyConquest({ host, guest, participants, probe, collectLiveHashes }) {
  const peers = participants.map(({ page }) => page);
  const initial = await Promise.all(peers.map(page => page.evaluate(() => {
    const app = window.__app, g = app.game;
    if (!app._customBattle || app._match?.ticket || app._match?.world || app._soloSession) {
      throw Error('An invited commander entered a progression match');
    }
    return { seat: app.myPlayer, conquest: !!g.conquest, heroes: g.heroKeys,
      sides: g.castleRelations?.sides, bots: Object.keys(g.computerSeats),
      shared: g.hqFor(0) === g.hqFor(1) && g.hqFor(2) === g.hqFor(3) && g.hqFor(0) !== g.hqFor(2) };
  })));
  if (!initial.every((p, index) => p.seat === index && p.conquest && p.shared
    && p.heroes.join(',') === 'tynor,scott,tiger,turtle'
    && p.sides.join(',') === '0,0,1,1' && p.bots.join(',') === '2,3')) {
    throw Error('Unexpected Conquest seats ' + JSON.stringify(initial));
  }

  // Inspect plans during the march, then return to the field. An open
  // modal would intercept the guest's North Ridge order after a respawn.
  const plans = guest.page.locator('#outposts');
  await plans.click();
  await guest.page.locator('#outpost-menu[open] .close').click();
  const clicks = await Promise.all(peers.map(captureNorth));
  const firstFrame = (await probe(host.page)).frame;
  // The guest owns the new building. Both browsers must see the same
  // public site and order before checking the first siege and reconnect.
  await plans.click();
  const build = guest.page.locator('#outpost-menu [data-site="1"][data-kind="camp"]');
  await build.click();
  await guest.page.waitForFunction(() => window.__app.game.inputLog.some(([,c]) => c.t === 'outpost' && c.p === 1));
  const accepted = await guest.page.evaluate(() => window.__app.game.conquest.sites[1].outpost?.seat === 1);
  if (!accepted) {
    // The ring can come under attack between the click and the command
    // window. A rejected order must not consume our slot or start refit.
    const denied = await guest.page.evaluate(() => window.__app.game.messages.some(m =>
      m.player === 1 && m.text.includes('Secure first')));
    if (!denied) throw Error('Guest camp order was not acknowledged');
    await plans.click();
    await build.click({timeout:45000});
  }
  await Promise.all(peers.map(page => page.waitForFunction(() => {
    const post = window.__app.game.conquest.sites[1];
    return post.outpost?.seat === 1 && post.outpost.kind === 'camp'
      && document.querySelector('#banners [data-post="1"][data-outpost="camp"]');
  },null,{timeout:15000})));
  await guest.page.locator('#banners [data-post="-2"]').click();
  await host.page.waitForFunction(() => window.__app.game.heroes[1].raidSeat === 2);
  const result = await collectLiveHashes(participants, probe, firstFrame, 'Conquest');
  // Only serialize inside the host. A separate headless Game plays the
  // recording, leaving the browser's lockstep state and profile untouched.
  const replay = await host.page.evaluate(async () => {
    const { buildShareReplay } = await import('/src/share-replay.js');
    const app = window.__app;
    return buildShareReplay(app.game, { leaders: app.game.heroSetups });
  });
  if (!replay || replay.worldArmy?.length) throw Error('Missing or misclassified custom replay');
  const builds = replay.log.filter(([,c]) => c.t === 'outpost' && c.p === 1 && c.site === 1 && c.kind === 'camp');
  if (builds.length !== (accepted ? 1 : 2)) throw Error('Missing or repeated guest camp order');
  const orders = replay.log.filter(([,c]) => c.t === 'horder');
  clicks[1]++; // the guest's siege order
  if (clicks.some((count, seat) => orders.filter(([,c]) => c.p === seat).length !== count)) {
    throw Error('Missing or repeated player orders ' + JSON.stringify(orders));
  }
  const check = replayShare(replay);
  if (check.status !== 'verified') throw Error('Conquest replay failed: ' + check.status);
  console.log('Conquest replay verified', check.steps, check.hash);
  console.log('Conquest: both commanders took North Ridge, guest built a Ranger camp and ordered a siege, matching hashes', JSON.stringify(result.agreed));
}

// A slow reload can span the fall of a Keep. Require stronger proof if
// that happens, in addition to the three post-reload hash comparisons.
export async function verifyConquestFinish(participants) {
  const rows = await Promise.all(participants.map(async ({page}) => {
    await page.waitForSelector('.conquest-results h1', {timeout:30000});
    return page.evaluate(async () => {
      const a = window.__app;
      const { buildShareReplay } = await import('/src/share-replay.js');
      const title = document.querySelector('.conquest-results h1').textContent;
      if (!a.game?.conquest || !a.game.over || a.desynced) throw Error('Missing Conquest result');
      return { seat:a.myPlayer, frame:a.simFrame, title, replay:buildShareReplay(a.game) };
    });
  }));
  const [host, guest] = rows;
  if (host.seat !== 0 || guest.seat !== 1 || !host.replay || host.frame !== guest.frame
    || host.frame !== host.replay.frames || host.title !== guest.title
    || JSON.stringify(host.replay) !== JSON.stringify(guest.replay)) {
    throw Error('Recovered Conquest result or inputs differ');
  }
  const result = replayShare(host.replay);
  if (result.status !== 'verified' || !result.session.game.over
    || host.title !== (castleSideResult(result.session.game.castleRelations)?.draw ? 'Draw' : result.won ? 'Victory' : 'Defeat')) {
    throw Error('Recovered Conquest ending did not replay');
  }
  console.log('Conquest: confirmed shared result after rejoin',host.title,result.steps,result.hash);
}
