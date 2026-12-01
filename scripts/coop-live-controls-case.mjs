// Local browser regression for the live match menu. Uses the same invite
// lobby and peer setup as the other co-op cases.
import assert from 'node:assert/strict';

export async function verifyLiveCoopControls({ host, guest, probe, guestLeaves = false }) {
  const roles = [{ page: host.page, role: 'host' }, { page: guest.page, role: 'guest' }];
  const actions = [];
  for (const { page, role } of roles) {
    assert.equal(await page.locator('#b-pause').isVisible(), false, role + ' has no live Pause button');
    assert.equal(await page.locator('#topbar .speed[data-s="2"]').isVisible(), false, role + ' has no 2× button');
    await page.keyboard.press('p');
    await page.locator('#screen-pause').waitFor();
    assert.match(await page.locator('#p-note').textContent(), /battle keeps running/);
    assert.equal(await page.locator('#p-restart').isVisible(), false, role + ' has no Restart level action');
    const before = await Promise.all(roles.map(({ page: peerPage }) => probe(peerPage)));
    await Promise.all(roles.map(({ page: peerPage }, index) => peerPage.waitForFunction(frame => {
      const app = window.__app;
      return app?.netMode && !app.paused && app.simFrame > frame + 20;
    }, before[index].frame)));

    // A stale click handler also must not replace or end a live session.
    await page.evaluate(() => window.__app.ui.cb.onRestart());
    const after = await Promise.all(roles.map(({ page: peerPage }) => probe(peerPage)));
    assert.equal(after[0]?.role, 'host');
    assert.equal(after[1]?.role, 'guest');
    assert.ok(after.every((state, index) => state.frame > before[index].frame + 20));

    await page.locator('#p-quit').click();
    const confirmation = page.locator('#room-confirm-title');
    await confirmation.waitFor();
    assert.equal(await confirmation.textContent(), role === 'host' ? 'End match for everyone?' : 'Leave this match?');
    await page.locator('#room-confirm-cancel').click();
    await page.keyboard.press('p');
    await page.locator('#screen-pause').waitFor({ state: 'hidden' });
    actions.push({ role, hostFrame: after[0].frame, guestFrame: after[1].frame });
  }
  const leaving = guestLeaves ? guest : host;
  await leaving.page.locator('#b-menu').click();
  await leaving.page.locator('#p-quit').click();
  const confirmation = leaving.page.locator('#room-confirm-title');
  await confirmation.waitFor();
  assert.equal(await confirmation.textContent(), guestLeaves ? 'Leave this match?' : 'End match for everyone?');
  const lastHostFrame = (await probe(host.page)).frame;
  await leaving.page.locator('#room-confirm-leave').click();
  const returning = guestLeaves ? [guest] : [host, guest];
  await Promise.all(returning.map(({ page }) => page.waitForFunction(() => {
    const app = window.__app;
    return app && !app.netMode && !app.game && app.ui._lastScreen === 'custom';
  }, null, { timeout: 60000 })));
  if (guestLeaves) {
    await host.page.waitForFunction(frame => {
      const app = window.__app;
      return app?.mpRole === 'host' && app.netMode && app.game && app.simFrame > frame + 30;
    }, lastHostFrame, { timeout: 30000 });
    return { actions, guestReturned: true, hostContinuedAt: (await probe(host.page)).frame };
  }
  return { actions, confirmedEndReturnedBoth: true };
}
