// Isolate the real command deck from WebGL so each spell kit can be checked
// at phone and desktop widths without launching fourteen full battlefields.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { startReviewServer } from './playability-static-server.mjs';

const server = await startReviewServer();
const browser = await chromium.launch({ executablePath:process.env.CHROME_PATH, args:['--no-sandbox'] });
try {
  const page = await browser.newPage({ hasTouch:true, reducedMotion:'reduce' });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin !== server.url) return route.abort();
    if (url.pathname === '/src/main.js') return route.fulfill({contentType:'text/javascript', body:''});
    return route.continue();
  });
  await page.goto(server.url + '/?assetBase=', { waitUntil:'domcontentloaded' });
  const cases = await page.evaluate(async () => {
    const [{ UI }, { Game }, { TerrainField }, { levelById, HEROES, CAULDRON_ID }, { customMapCatalog }] =
      await Promise.all(['ui','game','terrain','config','custom-map-catalog'].map(name => import('/src/' + name + '.js')));
    const ui = new UI(document.querySelector('#ui'), {canSaveSolo:() => true});
    ui.showCustomBrowser();
    ui.hideOverlay();
    window.showKit = (hero, level, mode) => {
      ui.hideMatchChrome();
      const info = levelById(level);
      const game = new Game(new TerrainField(info.seed, info.theme, info), 'normal', hero, null, level, mode,
        { builderOpening:true, instantTownClaim:true, soloTrial:true });
      if (game.phase === 'found') game.exec({ t:'found', p:0, s:0 });
      if (hero === 'john') game.exec({ t:'cast', p:0, slot:0 });
      ui.initHUD(game, 0);
      ui.update(game, 0, {canOrder:true, canClaim:true});
    };
    await document.fonts.ready;
    return customMapCatalog().filter(map => map.route && map.supportsSolo).flatMap(({level,mode}) => {
      const hero = mode === 'labyrinth' ? 'sniper' : mode === 'survival' ? 'john' : 'alexander';
      const roster = level === CAULDRON_ID ? Object.keys(HEROES) : [hero];
      return roster.map(key => [key, level, mode]);
    });
  });
  const sizes = [[320,568],[390,844],[568,320],[667,375],[761,390],[844,390],[761,600],[920,560],[1024,768],[1152,768],[1280,720],[1366,768]];
  for (const kit of cases) {
    await page.evaluate(args => showKit(...args), kit);
    for (const [width, height] of sizes) {
      await page.setViewportSize({width,height});
      const failures = await page.evaluate(() => {
        const errors = [];
        const reach = control => {
          const {x,y,width,height} = control.getBoundingClientRect();
          return control.contains(document.elementFromPoint(x + width / 2, y + height / 2));
        };
        const buttons = document.querySelectorAll('#bigaction.cast, #ability-slots button');
        if (!buttons.length) errors.push('spell bar is absent');
        for (const button of buttons) {
          const label = button.querySelector('.hud-ability-name');
          const b = button.getBoundingClientRect(), l = label.getBoundingClientRect();
          const timer = button.querySelector('.bcd,small:not(:empty)');
          if (!reach(button) || b.bottom > innerHeight || b.right > innerWidth || Math.min(b.width,b.height) < 44
              || l.bottom > b.bottom + 1 || label.scrollWidth > label.clientWidth + 1 || label.scrollHeight > label.clientHeight + 1
              || (timer && timer.getBoundingClientRect().bottom > l.top + 1)) errors.push(label.innerText);
        }
        for (const id of ['#b-menu','#camera-lock','#minimap-top','#a-face']) {
          const button = document.querySelector(id);
          if (!reach(button) || button.getBoundingClientRect().bottom > innerHeight) errors.push(id);
        }
        for (const button of document.querySelectorAll('#scenario-orders button')) {
          if (!reach(button)) errors.push(button.innerText);
        }
        if (document.querySelector('#fight-kit').getBoundingClientRect().bottom > innerHeight) errors.push('passives');
        return errors;
      });
      if (process.env.QA_OUTPUT && ['alexander','john','sniper'].includes(kit[0]) && [761,920,568,320,844].includes(width))
        await page.screenshot({path:process.env.QA_OUTPUT + '/' + kit.join('-') + '-' + width + 'x' + height + '.png'});
      if (failures.length) errors.push([kit, width, height, failures]);
    }
  }
  assert.deepEqual(errors, []);
  console.log(cases.length + ' hero and scenario combinations passed at ' + sizes.length + ' viewport sizes.');
} finally {
  await browser.close();
  await server.close();
}
