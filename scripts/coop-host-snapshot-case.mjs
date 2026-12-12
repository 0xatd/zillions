import assert from 'node:assert/strict';

// Exercise the same invite, Ready, start and reload paths as ordinary play.
// Hold back guest inputs and world frames to separate prediction from echo.
export async function verifyHostSnapshots(host, guest, configureRender) {
  assert.equal(await host.evaluate(() => !!__app._snapshotHost), true, 'host did not negotiate snapshots');
  await guest.waitForFunction(() => __app._snapshotGuest?.applied >= 2);
  const before = await guest.evaluate(() => {
    const a = __app, snapshot = a._snapshotGuest;
    const send = a.net.send.bind(a.net), receive = a._onGuestMsg.bind(a);
    window.hold = true;
    a.net.send = packet => { if (!window.hold || packet.t !== 'input') send(packet); };
    a._onGuestMsg = packet => { if (!window.hold || packet.t !== 'world') return receive(packet); };
    const dir = a.game._moveActor({ ...a.myHero() }, 1, 0, 3, .05) ? 1 : -1;
    return { dir, x: a.myHero().x, seat: a.myPlayer, hero: a.myHero().key, epoch: snapshot.epoch };
  });
  const key = before.dir > 0 ? 'Numpad6' : 'Numpad4';
  await guest.keyboard.down(key);
  await guest.waitForFunction(() => __app._snapshotGuest.pending.some(({c}) => c.t === 'hdir' && c.x !== 0));
  const held = await guest.evaluate(() => __app.simFrame);
  await guest.waitForFunction(x => __app.myHero().x !== x, before.x);
  await host.waitForFunction(frame => __app.simFrame > frame + 18, held);
  assert.equal(await host.evaluate(i => __app.game.heroes[i].mx, before.seat), 0);
  await guest.evaluate(() => { window.hold = false; });
  await host.waitForFunction(i => __app.game.heroes[i].mx !== 0, before.seat);
  await guest.keyboard.up(key);
  await host.waitForFunction(i => __app.game.heroes[i].mx === 0, before.seat);
  await guest.waitForFunction(() => !__app._snapshotGuest.pending.length && __app.myHero().mx === 0);
  const position = await host.evaluate(i => __app.game.heroes[i].x, before.seat);
  await guest.waitForFunction(x => Math.abs(__app.myHero().x - x) < .01, position);
  const at = await host.evaluate(() => __app.simFrame);
  await guest.evaluate(() => { __app.game.gold = -999; __app.myHero().x += 40; });
  await guest.waitForFunction(x => __app.game.gold >= 0 && Math.abs(__app.myHero().x - x) < .01, position);
  assert.equal(await guest.evaluate(() => __app.ui._game === __app.game), true, 'HUD lost its battlefield');
  const metrics = await host.evaluate(() => ({ ...__app._snapshotHost.metrics, seconds: __app.simFrame / 30 }));
  const cost = await guest.evaluate(() => ({ ...__app._snapshotGuest.metrics, applied: __app._snapshotGuest.applied }));
  console.log('Snapshots', { ...metrics, bytesPerSecond: Math.round(metrics.bytes / metrics.seconds), ...cost });
  console.log('Predicted local movement before delivery. Host advanced while isolated. Release and forced drift reconciled.', at);
  await guest.reload({ waitUntil: 'domcontentloaded' });
  await configureRender(guest);
  await guest.waitForFunction(frame => __app._snapshotGuest?.applied >= 2 && __app.simFrame > frame, at, { timeout: 120000 });
  const after = await guest.evaluate(() => ({
    seat: __app.myPlayer, hero: __app.myHero().key, epoch: __app._snapshotGuest.epoch,
    frame: __app.simFrame, actors: __app.game.heroes.length, error: __app._frameError?.message,
  }));
  assert.equal(after.seat, before.seat);
  assert.equal(after.hero, before.hero);
  assert.notEqual(after.epoch, before.epoch);
  assert.equal(after.error, undefined);
  assert.equal(after.actors, await host.evaluate(() => __app.game.heroes.length));
  console.log('Reload resumed the same hero in a fresh input session at frame', after.frame);

  // Complete the next actual simulation step with a controlled defeat.
  // Drop every scheduled transfer. The guest must request the result after the outage.
  await guest.evaluate(() => {
    const a = __app, record = a._recordGameEnd.bind(a);
    window.results = [];
    a._recordGameEnd = won => { window.results.push(won); record(won); };
  });
  await host.evaluate(() => {
    const a = __app, game = a.game, step = game.update.bind(game);
    const peer = a.peers[0], send = peer.send.bind(peer);
    let firstResultAt;
    peer.send = packet => {
      if (game.over && packet.t === 'world' && packet.frame === a.simFrame) {
        firstResultAt ??= performance.now();
        if (performance.now() - firstResultAt < 4000) return;
      }
      send(packet);
    };
    game.update = dt => { step(dt); game._gameOver(false); };
  });
  await guest.waitForFunction(() => window.results.length > 0);
  const result = await guest.evaluate(() => ({
    frame: __app.simFrame, results: window.results, won: __app.game.won, over: __app.game.over,
  }));
  assert.deepEqual(result, {
    frame: await host.evaluate(() => __app.simFrame), results: [false], won: false, over: true,
  });
  console.log('Recovered dropped terminal data at the host frame', result.frame);
}
