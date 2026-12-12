// Exercise real occupation, host-only field orders and guest restoration. Only
// movement is injected through the same command interface as a map click.
export async function verifySiegeOrders({ host, guest, participants, probe, collectLiveHashes, configureRender }) {
  const waitTeam = (fn, timeout = 90000) => Promise.all(participants.map(({ page }) =>
    page.waitForFunction(fn, null, { timeout })));
  const compare = async label => {
    const frame = (await probe(host.page)).frame;
    const { agreed } = await collectLiveHashes(participants, probe, frame, label);
    console.log(label, agreed.slice(-3));
  };
  const open = async page => {
    if (await page.locator('#field-panel').isHidden()) await page.locator('#field-orders .field-toggle').click();
  };
  const verifyCards = async count => {
    await open(host.page);
    await open(guest.page);
    const labels = await Promise.all(participants.map(({ page }) => page.locator('.field-card strong').allTextContents()));
    if (labels[0].length !== count || JSON.stringify(labels[0]) !== JSON.stringify(labels[1])
      || await host.page.locator('button.field-card').count() !== count || await guest.page.locator('button.field-card').count()) {
      throw Error('Host and guest field orders disagree or guest controls enabled: ' + JSON.stringify(labels));
    }
  };

  const seeds = await Promise.all(participants.map(({ page }) => page.evaluate(() => {
    const g = window.__app.game;
    if (g.levelId !== 1000003 || !g.siegeDoctrine) throw Error('Custom invite lost The Long Siege');
    return g.rngSeed;
  })));
  if (seeds[0] !== seeds[1]) throw Error('Long Siege seed mismatch');
  await host.page.evaluate(() => {
    const app = window.__app;
    const { heroes: [hero], map } = app.game;
    const distance = site => Math.hypot(hero.x - site.x, hero.z - site.z);
    const site = map.sites.reduce((a, b) => distance(a) < distance(b) ? a : b);
    app.issue({ t: 'horder', k: 'move', p: 0, x: site.x, z: site.z + 3 });
  });
  await waitTeam(() => document.querySelector('#field-orders.available'));
  await verifyCards(3);
  await compare('First orders');
  await host.page.locator('button.field-card[data-doctrine="bulwark"]').click();
  const chosen = () => window.__app?.game?.siegeDoctrine?.choices[0] === 'bulwark';
  await waitTeam(chosen);
  await compare('Bulwark');

  await guest.page.reload({ waitUntil: 'domcontentloaded' });
  await configureRender(guest.page);
  await waitTeam(chosen, 120000);
  await compare('Guest restored Bulwark');
  await waitTeam(() => document.querySelector('#field-orders.urgent'), 120000);
  await verifyCards(2);
  const response = host.page.locator('button.field-card').first();
  const key = await response.getAttribute('data-doctrine');
  await response.click();
  await Promise.all(participants.map(({ page }) => page.waitForFunction(choice =>
    window.__app?.game?.siegeDoctrine?.events[0].choice === choice, key, { timeout: 20000 })));
  await compare('Relief choice ' + key);
}
