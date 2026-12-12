// Finish two real invite sessions without waiting for the enemies to reach
// the Keep. Both clients consume the ordinary victory / defeat events.
export async function verifyInviteRematch({ host, guest, code, configureRender, probe }) {
  const pages = [host.page, guest.page];
  const read = () => Promise.all(pages.map(page => page.evaluate(() => {
    const a = window.__app;
    return { role: a.mpRole, level: a.game.levelId, difficulty: a.game.diffKey, mode: a.game.mode,
      heroes: a.game.heroes.map(h => h.key), self: a._shareSelf, code: a._shareCode };
  })));
  const first = await read();
  const session = await guest.page.evaluate(() => window.__app._shareSession);
  const finish = async won => {
    for (const page of [guest.page, host.page]) {
      await page.evaluate(win => window.__app.game._gameOver(win), won);
      await page.locator('#b-invite-rematch').waitFor({ state: 'visible' });
    }
  };
  await finish(true);
  const again = guest.page.locator('#b-invite-rematch');
  if (process.argv.includes('--host-rematch-first')) {
    await host.page.locator('#b-invite-rematch').click();
    await guest.page.waitForFunction(() => window.__app?._nextInvite, null, { timeout: 45000 });
    if (!await again.isVisible()) throw Error('Host forced guest away from results');
    await again.click();
  } else {
    await again.click();
    if (await again.isEnabled()) throw Error('Guest did not wait for host');
    await host.page.locator('#b-invite-rematch').click();
  }
  await Promise.all(pages.map(async page => {
    await page.waitForFunction(() => window.__app?._shareLobby && !window.__app.game
      && !window.__app._shareLobby.started, null, { timeout: 60000 });
    await configureRender(page);
  }));
  await guest.page.getByText(/You're in as /).waitFor({ timeout: 30000 });
  const recovered = await host.page.evaluate(() => window.__app._shareLobby);
  if (recovered.code !== code || recovered.seats.length !== 2 || recovered.seats.some(s => !s.host && s.ready)
    || await host.page.locator('#s-start').isEnabled()) throw Error('Room failed to reset seats and Ready');
  if (await guest.page.evaluate(() => window.__app._shareSession) === session) throw Error('Reused old guest session');
  await guest.page.locator('#share-ready').click();
  await host.page.waitForFunction(() => !document.querySelector('#s-start')?.disabled, null, { timeout: 45000 });
  await host.page.locator('#s-start').click();
  for (const page of pages) await page.waitForFunction(() => window.__app?.netMode && !window.__app.startBarrier
    && window.__app.simFrame >= 200 && !window.__app.game?.over, null, { timeout: 120000 });
  const second = await read();
  if (JSON.stringify(first) !== JSON.stringify(second)) throw Error('Rematch changed roster or settings ' + JSON.stringify({ first, second }));
  const logs = await Promise.all(pages.map(async page => new Map((await probe(page)).hashLog)));
  const frames = [...logs[0].keys()].filter(frame => logs[1].has(frame));
  if (frames.length < 3 || frames.some(frame => logs[0].get(frame) !== logs[1].get(frame))) throw Error('Rematch state mismatch');
  console.log('Same invite, heroes and settings, fresh Ready, matching frames', frames);
  await finish(false);
  // The relay handles control messages on the same lossy path as windows.
  // Lose exactly the first close notice and require normal guest recovery.
  await host.page.evaluate(() => {
    const peer = window.__app.peers[0];
    if (!peer.relay) return;
    const send = peer.send.bind(peer);
    peer.send = message => {
      if (message.t !== 'customHostEnded') return send(message);
      peer.send = send;
    };
  });
  await host.page.locator('#b-restart').click();
  for (const page of pages) await page.waitForFunction(() => window.__app?.ui._lastScreen === 'custom'
    && !window.__app.game && !new URL(location.href).searchParams.has('coop'), null, { timeout: 60000 });
  console.log('Both clients left the second game cleanly');
}
