// Two-browser invite flow.
//
// Default (CI and local): an in-process HTTP relay stands in for Supabase
// Realtime. Playwright opens two isolated browser contexts, which do not share
// storage, and both talk to that relay. This machine's CI job has no Supabase
// key, so it cannot open the production websocket.
//
// --webrtc-start requires bidirectional WebRTC at startup. A guest reload
// may negotiate a different route. Check both ends again and print the route.
// By default we force relay fallback, including in CI.
// Local results and rematch: --invite-rematch --custom-roster --startup-only --transport-only.
// Local Conquest host, ally call, guest siege and reload: --conquest.
// Local Long Siege invite: --long-siege-invite --custom-roster --startup-only --transport-only.
// Live match controls: pass --live-coop-controls with --custom-roster --startup-only.
// Combine Cinder stress with --combined-arms to verify co-op mustering.
// Cinder stress: `node scripts/coop-e2e.mjs --siege-stress=2` or `--siege-stress=3`.
// Uses isolated profiles with Cinder unlocked and a seeded, lossy local relay.
// Directed local outage: `node scripts/coop-e2e.mjs --guest-sync-recovery`.
// Live signaling: `node scripts/coop-e2e.mjs --live-realtime` serves this
// branch locally and points it at production Supabase Realtime. The anon key
// comes from the public auth-config response. It is not printed.
//
// Live site: `node scripts/coop-e2e.mjs --url https://zillions.taborlin.co`
// uses that site's real Supabase Realtime and does not install the relay.
// A Vercel preview will stop the guest on Deployment Protection unless that
// browser is already signed into the Vercel team. Production does not.
import { createServer } from 'node:http';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { chromium } from 'playwright';

const liveUrl = process.argv.find((arg, index) => process.argv[index - 1] === '--url') || '';
const webRTCStart = process.argv.includes('--webrtc-start');
if (webRTCStart && process.argv.some(arg => arg === '--guest-sync-recovery' || arg.startsWith('--siege-stress='))) {
  throw Error('--webrtc-start cannot exercise relay outage or loss fixtures');
}
const liveRealtime = process.argv.includes('--live-realtime');
// Local fixture supplies only match metadata. It does not fake an API,
// authenticate users, or establish signed-in shared-world integration.
const constructionProbe = process.argv.includes('--construction');
if (constructionProbe && (liveUrl || liveRealtime)) throw Error('Construction QA is local-only');
const worldArmyFixture = process.argv.includes('--world-army-fixture');
if(worldArmyFixture && (liveUrl || liveRealtime))throw new Error('World army fixture is local-only');
const profileRender = process.argv.includes('--profile-render');
const liveControls = process.argv.includes('--live-coop-controls');
const profiledPages = [];
const observedPages = [];
const transportOnly = process.argv.includes('--transport-only');
const customRoster = process.argv.includes('--custom-roster');
const hostSnapshots = process.argv.includes('--host-snapshots');
if (hostSnapshots && (!customRoster || liveUrl || liveRealtime || !process.argv.includes('--startup-only'))) {
  throw Error('Snapshot QA requires a local --custom-roster --startup-only match.');
}
const conquest = process.argv.includes('--conquest');
if (conquest && (liveUrl || liveRealtime || customRoster || process.argv.includes('--title-siege'))) {
  throw Error('Conquest runs as a local invite from the title screen.');
}
// Add --title-siege to the Long Siege case to use both title shortcuts.
const titleSiege = process.argv.includes('--title-siege');
const longSiegeInvite = titleSiege || process.argv.includes('--long-siege-invite');
if (longSiegeInvite && (!customRoster || !process.argv.includes('--startup-only') || liveUrl || liveRealtime)) {
  throw Error('Long Siege invite QA requires local --custom-roster --startup-only.');
}
const computerSeat = process.argv.includes('--computer-seat');
const heroCombat = process.argv.includes('--hero-combat');
const customHostKey = heroCombat ? 'sniper' : 'tynor';
if (heroCombat && (!customRoster || liveUrl || liveRealtime)) throw Error('Hero combat QA needs a local --custom-roster match.');
const guestSyncRecovery = process.argv.includes('--guest-sync-recovery');
const combinedArms = process.argv.includes('--combined-arms');
const stressArg = process.argv.find(arg => arg.startsWith('--siege-stress='));
const siegePlayers = stressArg ? Number(stressArg.split('=')[1]) : 0;
if (combinedArms && !stressArg) throw Error('Run --combined-arms with --siege-stress=2 or --siege-stress=3.');
if (guestSyncRecovery && (liveUrl || liveRealtime || stressArg)) {
  throw Error('Guest sync recovery QA uses its own local relay outage.');
}
const lossSeed = Number(process.env.ZILLIONS_COOP_LOSS_SEED ?? 193);
const lossRate = Number(process.env.ZILLIONS_COOP_LOSS_RATE ?? 0.18);
if (stressArg && (![2, 3].includes(siegePlayers) || liveUrl || liveRealtime || customRoster
  || process.argv.includes('--startup-only') || !Number.isInteger(lossSeed)
  || !Number.isFinite(lossRate) || lossRate < 0 || lossRate >= 1)) {
  throw Error('Cinder stress requires a local 2- or 3-player match, an integer loss seed, and a loss rate in [0,1).');
}

function makeLossRng(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
async function configureRender(page) {
  if (!transportOnly && !profileRender) return;
  await page.waitForFunction(() => !!window.__app?.renderer);
  if (profileRender) {
    profiledPages.push(page);
    await page.evaluate(() => {
      const a=window.__app;
      window.__renderProfile={frame:[],render:[],drawCalls:[],triangles:[],gaps:[],quality:a.tacticalVisuals.quality};
      const wrap=(obj,key,label)=>{const f=obj[key].bind(obj);obj[key]=(...args)=>{const start=performance.now();try{return f(...args);}finally{const list=__renderProfile[label];list.push(performance.now()-start);if(list.length>5000)list.shift();}};};
      wrap(a,'frame','frame');wrap(a.tacticalVisuals,'render','render');
      const gl=a.renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');
      __renderProfile.gpu=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unknown';
      __renderProfile.gl={};
      for(const key of [...new Set([...Object.getOwnPropertyNames(WebGLRenderingContext.prototype),...Object.getOwnPropertyNames(WebGL2RenderingContext.prototype)])].filter(k=>k!=='constructor'&&typeof gl[k]==='function')){
        const fn=gl[key]?.bind(gl);if(!fn)continue;
        gl[key]=(...args)=>{const t=performance.now();try{return fn(...args);}finally{const ms=performance.now()-t;const rec=__renderProfile.gl[key]||{n:0,total:0,max:0};rec.n++;rec.total+=ms;rec.max=Math.max(rec.max,ms);__renderProfile.gl[key]=rec;}};
      }

      let last=performance.now();setInterval(()=>{const now=performance.now();__renderProfile.gaps.push(now-last);last=now;__renderProfile.drawCalls.push(a.renderer.info.render.calls);__renderProfile.triangles.push(a.renderer.info.render.triangles);},1000);
    });
  }
  if (!transportOnly) return;
  const configured = await readPage(page, () => {
    window.__app.renderer.render = () => {};
    return true;
  });
  if (!configured) throw Error('Browser stopped responding while configuring transport-only rendering');
}
const root = new URL('..', import.meta.url).pathname;

async function productionAuthConfig() {
  const response = await fetch('https://zillions.taborlin.co/api/auth-config', {
    headers: { accept: 'application/json' },
  });
  if (!response.ok) throw new Error(`auth-config HTTP ${response.status}`);
  const config = await response.json();
  if (!config?.enabled || !config.supabaseUrl || !config.supabaseAnonKey) throw new Error('auth-config incomplete');
  return config;
}

function relay({ drop = 0, random = Math.random } = {}) {
  const linkTraffic = { eligible: 0, dropped: 0 };
  const orderTrace = [];
  const startTime = performance.now();
  const boxes = new Map();
  const presence = new Map();
  let seq = 0;
  const recovery = guestSyncRecovery
    ? { guestId: '', allowRestore: false, blocked: 0, snapshotRequests: 0 } : null;
  const readBody = async (req) => {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    return JSON.parse(Buffer.concat(chunks).toString() || '{}');
  };
  const present = (code) => {
    const now = Date.now();
    const box = presence.get(code) || new Map();
    for (const [id, entry] of box) if (now - entry.at > 8000) box.delete(id);
    presence.set(code, box);
    return [...box.values()].map((entry) => ({ ...entry.payload, id: entry.payload?.id || entry.id }));
  };
  const server = createServer(async (req, res) => {
    res.setHeader('access-control-allow-origin', '*');
    res.setHeader('access-control-allow-headers', 'content-type');
    if (req.method === 'OPTIONS') { res.writeHead(204); res.end(); return; }
    const url = new URL(req.url, 'http://relay.local');
    if (req.method === 'POST' && url.pathname === '/pub') {
      const body = await readBody(req);
      const message = body.message;
      if (recovery?.guestId && message?.from === recovery.guestId
        && message.t === 'link' && message.body?.t === 'snap') recovery.snapshotRequests++;
      if (recovery?.guestId && message?.to === recovery?.guestId && message.t === 'link'
        && (!recovery.allowRestore || message.body?.t === 'w')) {
        recovery.blocked++;
        res.writeHead(204); res.end(); return;
      }
      // Drop a real guest order every Conquest run, in addition to random
      // loss in both directions. Snapshot chunks stay available for repair.
      if (body.message?.t === 'link' && !body.message.chunk) {
        linkTraffic.eligible++;
        const loseOrder = conquest && !linkTraffic.lostOrder && message.body?.t === 'cmd'
          && message.body.c?.t === 'horder';
        if (loseOrder) linkTraffic.lostOrder = true;
        const lost = loseOrder || (drop && !liveControls && random() < drop);
        if (conquest && message.body?.t === 'cmd' && orderTrace.length < 24) {
          const { seq, c, prior = [] } = message.body;
          orderTrace.push({ ms:Math.round(performance.now() - startTime), seq, lost:!!lost,
            commands:[...prior, c].map(order => order?.t ?? null) });
        }
        if (lost) {
          linkTraffic.dropped++;
          res.writeHead(204); res.end(); return;
        }
      }
      const list = boxes.get(body.code) || [];
      list.push({ id: ++seq, message: body.message });
      boxes.set(body.code, list.slice(-4000));
      res.writeHead(204); res.end(); return;
    }
    if (req.method === 'POST' && url.pathname === '/presence') {
      const body = await readBody(req);
      const box = presence.get(body.code) || new Map();
      box.set(body.id, { id: body.id, payload: body.payload || { id: body.id }, at: Date.now() });
      presence.set(body.code, box);
      res.writeHead(204); res.end(); return;
    }
    if (url.pathname === '/poll') {
      const code = url.searchParams.get('code');
      const after = Number(url.searchParams.get('after') || 0);
      const all = (boxes.get(code) || []).filter((entry) => entry.id > after);
      // A fresh page polls from zero. Hand it the live tail, not the match
      // backlog, or it replays the original begin and starts at frame 0.
      const list = after === 0 && all.length > 40 ? all.slice(-40) : all;
      const cursor = list.length ? list.at(-1).id : after;
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify({
        cursor,
        messages: list.map((entry) => entry.message),
        presence: present(code),
      }));
      return;
    }
    res.writeHead(404); res.end();
  });
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve({
      server,
      url: `http://127.0.0.1:${server.address().port}`,
      linkTraffic, recovery, orderTrace,
    }));
  });
}

function staticServer(authConfig = null) {
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.json': 'application/json', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm' };
  const server = createServer(async (req, res) => {
    try {
      const pathname = decodeURIComponent(new URL(req.url, 'http://local').pathname);
      if (pathname === '/api/auth-config' && authConfig) {
        res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' });
        res.end(JSON.stringify(authConfig));
        return;
      }
      const relative = pathname === '/' ? 'index.html' : pathname.replace(/^\//, '');
      const file = normalize(join(root, relative));
      if (!file.startsWith(root)) throw new Error('bad path');
      const body = await readFile(file);
      res.writeHead(200, { 'content-type': types[extname(file)] || 'application/octet-stream' });
      res.end(body);
    } catch {
      res.writeHead(404); res.end('not found');
    }
  });
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve({
      server,
      origin: `http://127.0.0.1:${server.address().port}`,
    }));
  });
}

const authConfig = liveRealtime ? await productionAuthConfig() : null;
// This probe measures ordered construction, not input packet loss. Other
// co-op suites continue to exercise the lossy mailbox and its recovery.
const mailbox = liveUrl || liveRealtime ? null : await relay(siegePlayers
  ? { drop: lossRate, random: makeLossRng(lossSeed) }
  : { drop: constructionProbe || guestSyncRecovery ? 0 : 0.08 });
const site = liveUrl ? null : await staticServer(authConfig);
const origin = liveUrl || site.origin;
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined,
  headless: true,
  args: [
    '--no-sandbox',
    '--disable-dev-shm-usage',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--disable-background-timer-throttling',
    '--disable-renderer-backgrounding',
    '--disable-backgrounding-occluded-windows',
  ],
});

function watch(page, label) {
  const lines = [];
  page.on('crash', () => lines.push(`${label} browser page crashed`));
  page.on('pageerror', (error) => lines.push(`${label} error: ${error.message}`));
  page.on('console', (msg) => {
    if (msg.type() === 'error' || msg.type() === 'warning') lines.push(`${label} console: ${msg.text()}`);
  });
  return lines;
}

async function verifyInviteRoute(host, guest, stage) {
  if (!webRTCStart) return;
  const peers = await Promise.all([host, guest].map(({ page }) => page.evaluate(async () => {
    const app = window.__app;
    const peer = app.mpRole === 'host' ? app.peers[0] : app.net;
    if (!peer?.open) return { route: 'closed' };
    if (peer.relay) return { route: 'relay' };
    if (!peer.pc || peer.ch?.readyState !== 'open') return { route: 'unavailable' };
    const report = await peer.pc.getStats();
    const channel = [...report.values()].find(entry =>
      entry.type === 'data-channel' && entry.dataChannelIdentifier === peer.ch.id);
    return { route: 'WebRTC', sent: channel?.messagesSent, received: channel?.messagesReceived };
  })));
  console.log('co-op:', stage, 'host and guest routes', JSON.stringify(peers));
  if (stage === 'reload' && peers.every(peer => peer.route === 'relay')) return;
  if (!peers.every(peer => peer.route === 'WebRTC' && peer.sent > 0 && peer.received > 0)) {
    throw Error(`No bidirectional WebRTC traffic at ${stage}: ${JSON.stringify(peers)}`);
  }
}

async function context(label) {
  const ctx = await browser.newContext({ viewport: constructionProbe ? { width: 840, height: 620 } : { width: 1280, height: 900 } });
  if(constructionProbe)await ctx.addInitScript(()=>{localStorage.setItem('zillions_graphics_quality','low');window.ZILLIONS_ASSET_BASE='';});
  await ctx.addInitScript(({ relayUrl, allowWebRTC }) => {
    window.__zillionsProbeEnabled = true;
    if (relayUrl) window.__zillionsShareRelay = relayUrl;
    if (allowWebRTC) return;
    // Same-NAT peers often never open a data channel. The match has to start
    // on the realtime relay anyway.
    window.RTCPeerConnection = function RTCPeerConnection() {
      throw new Error('webrtc blocked');
    };
  }, { relayUrl: mailbox?.url || '', allowWebRTC: webRTCStart });
  if (siegePlayers || guestSyncRecovery || conquest) await ctx.addInitScript(({ base, unlockCinder }) => {
    if (location.origin !== base) return;
    window.ZILLIONS_ASSET_BASE = base;
    localStorage.setItem('zillions_graphics_quality', 'low');
    if (!unlockCinder) return;
    const profile = JSON.parse(localStorage.getItem('zillions_profile') || '{}');
    localStorage.setItem('zillions_profile', JSON.stringify({ ...profile, campaign: Math.max(profile.campaign || 0, 2) }));
  }, { base: origin, unlockCinder: !!siegePlayers });
  if(customRoster && mailbox)await ctx.addInitScript(base=>{window.ZILLIONS_ASSET_BASE=base;},origin);
  if (hostSnapshots) await ctx.addInitScript(() => sessionStorage.setItem('zillions.hostSnapshots', '1'));
  const page = await ctx.newPage();
  page.setDefaultTimeout(worldArmyFixture || constructionProbe ? 80000 : 30000);
  const notes = watch(page, label);
  observedPages.push({page,label,notes});
  return { ctx, page, notes };
}

// A crashed or wedged renderer can leave page.evaluate pending past the
// enclosing polling deadline. Bound each observation so the runner can
// still report the failing peer and the last stage it completed.
async function readPage(page, read) {
  let timer;
  try {
    return await Promise.race([
      page.evaluate(read).catch(() => null),
      new Promise(resolve => { timer = setTimeout(() => resolve(null), 5000); }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

async function dump(page, notes) {
  const fields = await readPage(page, () => {
    const textOf = selector => document.querySelector(selector)?.textContent || '';
    const app = window.__app;
    return {
      status: textOf('#share-status'),
      start: textOf('#s-start'),
      seat: textOf('.roomslot.host small'),
      waiting: textOf('#waitind'),
      phase: textOf('#deployment-phase'),
      probe: {
        runtime: window.__zillionsProbe?.(),
        preparing: app?._preparingBattlefield,
        world: app?._match?.world,
        army: app?.game?.worldArmy,
      },
    };
  });
  return { url: page.url(), ...fields, notes };
}

async function collectLiveHashes(participants, probe, firstFrame, label = 'Cinder', verifyFinish = null) {
  const deadline = Date.now() + 90000;
  let agreed = [];
  let worstStallMs = 0;
  let worstResyncMs = 0;
  while (Date.now() < deadline) {
    const samples = await Promise.all(participants.map(({ page }) => probe(page)));
    worstStallMs = Math.max(worstStallMs, ...samples.map(state => state?.stallMs || 0));
    worstResyncMs = Math.max(worstResyncMs, ...samples.map(state => state?.resyncMs || 0));
    const logs = samples.map(state => new Map(state?.hashLog || []));
    agreed = [];
    for (const [frame, hash] of logs[0]) {
      if (frame < firstFrame || logs.slice(1).some(log => !log.has(frame))) continue;
      const hashes = logs.map(log => log.get(frame));
      if (hashes.some(value => value !== hash)) throw Error(`${label} diverged at frame ${frame}: ${hashes.join(', ')}`);
      agreed.push({ frame, hash });
    }
    // A guest restored on the last tick has no more live windows to sample.
    // Require the complete matching reports and a verified replay instead.
    if (agreed.length >= 3 || (verifyFinish && samples.every(state => state?.over))) {
      const states = await Promise.all(participants.map(({ page }) => page.evaluate(() => {
        const game = window.__app.game;
        return { phase: game.phase, hives: game.nests.map(nest => nest.alive), over: game.over };
      })));
      if (verifyFinish && states.some(state => state.over)) {
        await verifyFinish(participants);
      } else if (states.some(state => state.phase !== 'live' || state.over || JSON.stringify(state) !== JSON.stringify(states[0]))) {
        throw Error(`Unexpected ${label} match state: ${JSON.stringify(states)}`);
      }
      return { agreed, objectives: states[0], worstStallMs, worstResyncMs };
    }
    await new Promise(resolve => setTimeout(resolve, 500));
  }
  throw Error(`${label} did not agree on three hashes since frame ${firstFrame}: ${JSON.stringify(agreed)}`);
}

async function claimKeep(host) {
  await host.page.evaluate(() => {
    const app = window.__app;
    const site = app.game.map.sites[0];
    app.issue({ t: 'horder', k: 'move', p: 0, x: site.x, z: site.z });
  });
  await host.page.waitForFunction(() => {
    const game = window.__app.game;
    const site = game.map.sites[0];
    const hero = game.heroes[0];
    return Math.hypot(hero.x - site.x, hero.z - site.z) < 2;
  }, null, { timeout: 60000 });
  await host.page.evaluate(() => window.__app.issue({ t: 'found', s: 0, p: 0 }));
}

async function exerciseCinder(participants, probe) {
  const [host, guest] = participants;
  await host.page.waitForFunction(players => {
    const game = window.__app?.game;
    return game?.levelId === 3 && game.ironRain && game.heroes.length === players;
  }, participants.length);
  await claimKeep(host);
  await Promise.all(participants.map(({ page }) => page.waitForFunction(() => {
    const game = window.__app?.game;
    return game?.phase === 'live' && game.upcomingSiege().map(({ nest }) => nest.id).join(',') === '0,1'
      && document.querySelector('#r-day').textContent.includes('2 fronts');
  }, null, { timeout: 60000 })));
  console.log('Cinder: both fronts marked after the Keep claim');
  if (combinedArms) {
    await host.page.evaluate(() => {
      const app = window.__app;
      const pool = app.game.plots.find(plot => plot.kind === 'motor_pool');
      const pad = app.game.plots.find(plot => plot.kind === 'airfield');
      if (!pool || !pad) throw Error('Cinder is missing an arsenal foundation.');
      app.issue({ t: 'raise', id: pool.id, b: 'recon', p: 0 });
      app.issue({ t: 'raise', id: pad.id, p: 0 });
    });
    await Promise.all(participants.map(({ page }) => page.waitForFunction(() => {
      const game = window.__app?.game;
      const roster = new Set(game?.units.filter(unit => !unit.dead).map(unit => unit.key));
      return roster.has('scout_jeep') && roster.has('anti_air');
    }, null, { timeout: 45000 })));
    await host.page.evaluate(() => window.__app.issue({ t: 'stance', s: 'attack', p: 0 }));
    await Promise.all(participants.map(({ page }) => page.waitForFunction(() => {
      const game = window.__app?.game;
      return game?.stance === 'attack' && game.units.some(unit => unit.def.key === 'scout_jeep' && unit.moving);
    }, null, { timeout: 45000 })));
    console.log('Cinder: each peer mustered anti-air and saw a scout jeep advance under Push Lanes');
  }
  const cdp = await guest.ctx.newCDPSession(guest.page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  try {
    await host.page.waitForFunction(() => window.__app?.game?.zombies.some(zombie => zombie.wave && !zombie.dead),
      null, { timeout: 120000 });
    const battleFrame = (await probe(host.page)).frame;
    const simSeed = await host.page.evaluate(() => window.__app.game.rngSeed);
    console.log(`Cinder: wave active at frame ${battleFrame}`);
    const activeSiege = await collectLiveHashes(participants, probe, battleFrame);
    console.log(`Cinder: ${activeSiege.agreed.length} live-siege hashes agree across ${participants.length} browsers`);
    return { players: participants.length, simSeed, battleFrame, activeSiege };
  } finally {
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    await cdp.detach();
  }
}

async function exerciseGuestSync(host, guest, probe) {
  await claimKeep(host);
  await guest.page.waitForFunction(() => window.__app?.game?.phase === 'live', null, { timeout: 60000 });
  const claimFrame = (await probe(guest.page)).frame;
  await guest.page.waitForFunction(frame => {
    const state = window.__zillionsProbe?.();
    return state?.frame >= frame + 120 && !state.resyncMs && !state.stallMs;
  }, claimFrame, { timeout: 45000 });

  // The peer-only route uses the same established connection API as room
  // co-op. Exercise its request without detaching the actual relay match.
  const peerRoute = await guest.page.evaluate(() => {
    const app = window.__app;
    const { net, _shareCode, _snapAskAt, _guestSyncRequested } = app;
    const requests = [];
    try {
      app._shareCode = null;
      app.net = { open: true, send: message => requests.push(message) };
      app._snapAskAt = 0;
      return app._askForSnapshot(true) && requests.length === 1 && requests[0].t === 'snap';
    } finally {
      Object.assign(app, { net, _shareCode, _snapAskAt, _guestSyncRequested });
    }
  });
  if (!peerRoute) throw Error('Established guest peers cannot request a snapshot without a share code');

  await guest.page.evaluate(() => {
    const label = document.querySelector('#waitind-status');
    window.guestSyncMessages = [];
    const observer = new MutationObserver(() => window.guestSyncMessages.push(label.textContent));
    observer.observe(label, { childList: true, characterData: true, subtree: true });
  });
  const before = await probe(guest.page);
  mailbox.recovery.guestId = before.self;
  const retry = guest.page.getByRole('button', { name: 'Retry sync' });
  const waiting = 'Waiting for a battlefield update from the host…';
  await guest.page.waitForFunction(text => {
    const status = document.querySelector('#waitind-status');
    const action = document.querySelector('#retry-guest-sync');
    return status?.textContent === text && !!action?.getClientRects().length
      && !action.disabled && !window.__zillionsProbe?.()?.resyncMs;
  }, waiting, { timeout: 30000 });
  if (process.env.ZILLIONS_COOP_QA_DIR) {
    await mkdir(process.env.ZILLIONS_COOP_QA_DIR, { recursive: true });
    await guest.page.screenshot({ path: join(process.env.ZILLIONS_COOP_QA_DIR, 'guest-waiting.png') });
    await guest.page.setViewportSize({ width: 390, height: 844 });
    const box = await guest.page.locator('#waitind').boundingBox();
    const minimap = await guest.page.locator('#minimap-wrap').boundingBox();
    if (!box || box.x < 0 || box.x + box.width > 390) throw Error('Guest recovery panel is clipped on phone');
    if (minimap && box.x < minimap.x + minimap.width && box.x + box.width > minimap.x
      && box.y < minimap.y + minimap.height && box.y + box.height > minimap.y) {
      throw Error('Guest recovery panel overlaps the phone minimap');
    }
    await guest.page.screenshot({ path: join(process.env.ZILLIONS_COOP_QA_DIR, 'guest-waiting-phone.png') });
    await guest.page.setViewportSize({ width: 1280, height: 900 });
  }
  const requestsBeforeRetry = mailbox.recovery.snapshotRequests;
  await retry.click();
  const pending = guest.page.getByRole('button', { name: 'Request sent' });
  if (!await pending.isDisabled()) throw Error('Snapshot retry did not apply its debounce');
  const dispatchDeadline = Date.now() + 3000;
  while (mailbox.recovery.snapshotRequests <= requestsBeforeRetry && Date.now() < dispatchDeadline) {
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  if (mailbox.recovery.snapshotRequests <= requestsBeforeRetry) throw Error('Retry produced no snapshot request at the relay');
  const stageStart = await guest.page.evaluate(() => window.guestSyncMessages.length);
  mailbox.recovery.allowRestore = true;
  await guest.page.waitForFunction(start => window.guestSyncMessages.slice(start)
    .includes('Restoring the battlefield from the host…'), stageStart, { timeout: 30000 });
  mailbox.recovery.guestId = '';

  await guest.page.waitForFunction(() => {
    const app = window.__app;
    return app?.game && !app._resyncing && !app._preparingBattlefield;
  }, null, { timeout: 30000 });
  const restoredFrame = (await probe(guest.page)).frame;
  const { agreed: matching } = await collectLiveHashes([host, guest], probe, restoredFrame + 1, 'Guest recovery');
  await guest.page.locator('#waitind').waitFor({ state: 'hidden', timeout: 30000 });
  const restoreStages = await guest.page.evaluate(start => [...new Set(window.guestSyncMessages.slice(start))], stageStart);
  const evidence = { restoredFrame, matching, waiting, restoreStages, blocked: mailbox.recovery.blocked,
    snapshotRequests: mailbox.recovery.snapshotRequests, peerRoute };
  console.log(JSON.stringify(evidence));
  if (process.env.ZILLIONS_COOP_QA_DIR) {
    await writeFile(join(process.env.ZILLIONS_COOP_QA_DIR, 'guest-sync-recovery.json'), JSON.stringify(evidence, null, 2));
  }
}

try {
  console.log('co-op: opening host');
  const host = await context('host');
  await host.page.goto(origin + '/', { waitUntil: 'domcontentloaded' });
  await configureRender(host.page);
  if (conquest || titleSiege) await host.page.locator('#a-battles').click();
  if (conquest) {
    await host.page.locator('#a-hero').selectOption(customHostKey);
    await host.page.locator('#a-friends').click();
  } else if (titleSiege) {
    await host.page.locator('#a-hero').selectOption(customHostKey);
    await host.page.locator('#a-classic').click();
    await host.page.locator('#a-host').click();
  } else if(siegePlayers || customRoster || !await host.page.locator('#a-invite').isVisible()){
    await host.page.locator('#a-play').click();
    await host.page.locator('.custom-map-row').first().waitFor();
    const maps = host.page.locator('.custom-map-row');
    if (longSiegeInvite) await maps.filter({ hasText: 'The Long Siege' }).first().click();
    else await (siegePlayers ? maps.filter({ hasText: 'Cinder Wastes' }) : maps.first()).click();
    if (customRoster) {
      await host.page.locator('#cu-pick-hero summary').click();
      await host.page.locator('#play-heroes [data-key='+customHostKey+']').click();
    }
    await host.page.locator('#cu-invite').click();
  } else {
    await host.page.locator('#a-invite').click();
  }
  await host.page.locator('#share-url').waitFor({ state: 'visible' });
  const invite = await host.page.locator('#share-url').inputValue();
  if (!invite.includes('coop=')) throw new Error(`invite was not created: ${invite} ${JSON.stringify(await dump(host.page, host.notes))}`);
  const address = host.page.url();
  if (!address.includes('coop=')) throw new Error(`address bar lost the room: ${address}`);
  const code = new URL(invite).searchParams.get('coop');
  if (longSiegeInvite) {
    // A saved world hero must not overwrite the room's chosen hero on reload.
    await host.page.evaluate(() => localStorage.setItem('zillions_profile', JSON.stringify({ ...window.__app.profile, lastHero: 'scott' })));
  }
  await host.page.reload({ waitUntil: 'domcontentloaded' });
  await host.page.locator('#share-url').waitFor({ state: 'visible', timeout: worldArmyFixture ? 80000 : 20000 });
  await configureRender(host.page);
  const afterRefresh = host.page.url();
  const refreshedInvite = await host.page.locator('#share-url').inputValue();
  if (!afterRefresh.includes(`coop=${code}`) || !refreshedInvite.includes(`coop=${code}`)) {
    throw new Error(`refresh dropped the room: ${afterRefresh} field=${refreshedInvite}`);
  }
  const guestUrl = new URL(refreshedInvite);
  const guestTarget = liveUrl ? refreshedInvite : `${origin}${guestUrl.pathname}${guestUrl.search}`;

  if (computerSeat) {
    await host.page.getByRole('combobox', { name: 'Player 2 slot' }).selectOption('computer');
    await host.page.getByRole('combobox', { name: 'Player 2 computer difficulty' }).selectOption('brutal');
    await host.page.getByRole('combobox', { name: 'Player 3 slot' }).selectOption('closed');
  }
  console.log('co-op: host invite survived refresh; opening guest');
  const guest = await context('guest');
  if (titleSiege || conquest) {
    await guest.page.goto(origin + '/', { waitUntil: 'domcontentloaded' });
    await guest.page.locator('#a-battles').click();
    await guest.page.locator('#a-hero').selectOption('scott');
    await guest.page.locator('#a-join').click();
    await guest.page.locator('#a-link').fill(guestTarget);
    await Promise.all([
      guest.page.waitForURL(url => url.searchParams.get('coop') === code, { waitUntil: 'domcontentloaded' }),
      guest.page.locator('#a-join-form button').click(),
    ]);
  } else await guest.page.goto(guestTarget, { waitUntil: 'domcontentloaded' });
  await configureRender(guest.page).catch(error=>{throw Error(error.message+' '+JSON.stringify(guest.notes.slice(-12)));});
  await guest.page.getByText(/You're in as /).waitFor({ timeout: worldArmyFixture ? 80000 : 20000 }).catch(async (error) => {
    const body = await guest.page.locator('body').innerText().catch(() => '');
    throw new Error(`${error.message}\nGUEST BODY:\n${body.slice(0, 1500)}\n${JSON.stringify({ host: await dump(host.page, host.notes), guest: await dump(guest.page, guest.notes) }, null, 2)}`);
  });
  const readProbe = () => globalThis.__zillionsProbe?.() || null;
  const probe = page => siegePlayers || guestSyncRecovery ? readPage(page, readProbe) : page.evaluate(readProbe);
  const guestSeat = async () => {
    const snap = await probe(host.page);
    return (snap?.roster || []).find((seat) => !seat.host) || null;
  };
  await host.page.waitForFunction(() => {
    const roster = globalThis.__zillionsProbe?.()?.roster || [];
    return roster.filter((seat) => !seat.host).length === 1;
  }, null, { timeout: worldArmyFixture ? 80000 : 20000 }).catch(async (error) => {
    throw new Error(`${error.message} host=${JSON.stringify(await dump(host.page, host.notes))} guest=${JSON.stringify(await dump(guest.page, guest.notes))}`);
  });
  if(customRoster){
    if(await host.page.evaluate(()=>__app.ui.selectedHero)!==customHostKey)throw Error('Host hero lost on invite refresh');
    if (titleSiege && await guest.page.evaluate(() => __app.ui.selectedHero) !== 'scott') throw Error('Guest title hero lost');
    const matchOptions=guest.page.locator('#match-options');
    if(await matchOptions.isVisible()&&!await matchOptions.evaluate(options=>options.open)) await matchOptions.locator('summary').click();
    const heroes=guest.page.locator('#herorow .herocard:enabled:visible');
    const roster = await guest.page.evaluate(async () => Object.keys((await import('/src/config.js')).HEROES));
    const enabledHeroes = await heroes.evaluateAll(cards => cards.map(card => card.dataset.key));
    if (enabledHeroes.length !== roster.length || !roster.every(key => enabledHeroes.includes(key))) {
      throw Error('Custom guest cannot choose every implemented hero');
    }
    await guest.page.locator('#herorow [data-key=draco]').click();
  }
  if (computerSeat) {
    const bot = guest.page.locator('#room-roster .slot-computer');
    await bot.waitFor();
    const siege = await bot.getAttribute('data-side') === 'Ally';
    if (longSiegeInvite && !siege) throw Error('Guest should see an allied commander');
    await bot.getByText(siege ? 'Ally bot · Rykus' : 'Computer · Rykus', { exact: true }).waitFor();
    await bot.getByText(siege ? 'Brutal' : 'Ally · Brutal', { exact: true }).waitFor();
    const position = await guest.page.locator('.roomslot.you .roomseat').textContent();
    if (position !== 'P4') throw Error('Guest did not join the open fourth slot: ' + position);
  }
  await guest.page.locator('#share-ready').click();
  console.log('co-op: guest explicitly ready');
  const hostSnap = await probe(host.page);
  const guestSnap = await probe(guest.page);
  if (!hostSnap?.self || !guestSnap?.self || hostSnap.self === guestSnap.self) {
    throw new Error(`host and guest share a commander id ${JSON.stringify({ host: hostSnap?.self, guest: guestSnap?.self })}`);
  }
  await host.page.waitForFunction(() => {
    const roster = globalThis.__zillionsProbe?.()?.roster || [];
    const hostSeat = roster.find((seat) => seat.host);
    const guestSeat = roster.find((seat) => !seat.host);
    const line = document.querySelector('.roomslot:not(.host):not(.open)')?.innerText || '';
    const button = document.querySelector('#s-start');
    return !!(guestSeat && hostSeat && /^Guest [0-9A-F]{4}$/.test(guestSeat.name)
      && guestSeat.name !== hostSeat.name
      && guestSeat.state === 'connected'
      && line.includes(guestSeat.name)
      && /\bconnected\b/.test(line)
      && !line.includes('· connecting')
      && button && !button.disabled
      && /START/i.test(button.textContent || '')
      && !/WAITING/i.test(button.textContent || ''));
  }, null, { timeout: worldArmyFixture ? 80000 : 20000 }).catch(async (error) => {
    const line = await host.page.locator('.roomslot:not(.host):not(.open)').innerText().catch(() => '');
    throw new Error(`${error.message}\n${line}\n${JSON.stringify((await probe(host.page))?.roster)}`);
  });
  const hostSeat = await host.page.locator('.roomslot.host small').innerText();
  if (/Scott English/i.test(hostSeat)) throw new Error(`seat subtitle used the hero kit: ${hostSeat}`);
  const seated = (await probe(host.page)).roster.find((seat) => !seat.host);
  const stableName = seated.name;
  const stableId = seated.id;
  const holdUntil = Date.now() + 10000;
  while (Date.now() < holdUntil) {
    const snap = await probe(host.page);
    const guests = (snap?.roster || []).filter((seat) => !seat.host);
    const live = guests[0];
    if (guests.length !== 1 || live?.id !== stableId || live?.name !== stableName || live?.state !== 'connected') {
      throw new Error(`seat flapped during the hold ${JSON.stringify(snap?.roster)}`);
    }
    const line = await host.page.locator('.roomslot:not(.host):not(.open)').innerText();
    if (!line.includes(stableName) || !/\bconnected\b/.test(line) || /· connecting/.test(line)) {
      throw new Error(`visible seat changed during the hold: ${JSON.stringify({ line, stableName, roster: snap?.roster })}`);
    }
    await new Promise((resolve) => setTimeout(resolve, 2000));
  }
  if ((await guestSeat())?.name !== stableName) throw new Error('guest seat name changed at the end of the hold');

  if (process.argv.includes('--lobby-close-only')) {
    await host.page.close();
    await guest.page.waitForFunction(() => window.__app?._shareFailed && window.__app.mpRole === null, null, { timeout: 45000 });
    const notice = await guest.page.locator('body').innerText();
    if (!notice.includes('The host left this siege.')) throw new Error('missing host-left notice');
    console.log('relay lobby host-close recovery passed');
  } else if (process.argv.includes('--cancel-loading-only')) {
    const remaining = await context('remaining');
    await remaining.page.goto(guestTarget, { waitUntil: 'domcontentloaded' });
    await configureRender(remaining.page);
    await remaining.page.locator('#share-ready').click();
    const oldSession = await remaining.page.evaluate(() => {
      const app = window.__app;
      app.startGame = () => new Promise(() => {}); // Hold the asset-loading boundary.
      return app._shareSession;
    });
    await host.page.waitForFunction(() => window.__app?._shareCanLaunch() && window.__app.peers.length === 2);
    await host.page.locator('#s-start').click();
    await remaining.page.waitForFunction(() => window.__app?._shareBeginLoading);
    await guest.page.close();
    await remaining.page.waitForFunction(old => window.__app?._shareSession && window.__app._shareSession !== old && window.__app._shareGuestShown, oldSession, { timeout: 60000 });
    await configureRender(remaining.page);
    await remaining.page.locator('#share-ready').click();
    await host.page.waitForFunction(() => window.__app?._shareCanLaunch() && window.__app.peers.length === 1);
    await host.page.locator('#s-start').click();
    await remaining.page.waitForFunction(() => window.__app?.netMode && window.__app.simFrame > 30 && window.__app.myPlayer === 1, null, { timeout: 90000 });
    await host.page.waitForFunction(() => window.__app?.simFrame > 30 && window.__app.game.heroes.length === 2, null, { timeout: 90000 });
    console.log('three-browser loading cancellation rebuilt Ready and correct player assignments');
  } else {
  const participants = [host, guest];
  if (siegePlayers === 3) {
    const extra = await context('guest-2');
    await extra.page.goto(guestTarget, { waitUntil: 'domcontentloaded' });
    await configureRender(extra.page);
    await extra.page.getByText(/You're in as /).waitFor();
    await extra.page.locator('#share-ready').click();
    await host.page.waitForFunction(() => {
      const roster = window.__zillionsProbe?.()?.roster || [];
      return roster.length === 3 && roster.every(seat => seat.state === 'connected');
    });
    participants.push(extra);
    console.log('co-op: both guests explicitly ready');
  }
  await guest.page.evaluate(() => {
    const app = window.__app, publish = app._sharePublish.bind(app);
    window.__earlyBeginAck = false;
    app._sharePublish = (message) => {
      if (message.t === 'began' && app._preparingBattlefield) window.__earlyBeginAck = true;
      return publish(message);
    };
  });
  await host.page.waitForFunction(() => {
    const button = document.querySelector('#s-start');
    return button && !button.disabled && /START/i.test(button.textContent || '');
  }, null, { timeout: 45000 }).catch(async (error) => {
    throw new Error(`${error.message} host=${JSON.stringify(await dump(host.page, host.notes))} guest=${JSON.stringify(await dump(guest.page, guest.notes))}`);
  });
  if(worldArmyFixture){
    await host.page.evaluate(()=>{window.__app._requestMatchTicket=async()=>({ok:true,ticket:null,seed:774488,roomId:null,world:{encounter:'qa-metadata-only',troops:5,army:[5,7]}});});
    console.log('co-op: LOCAL METADATA FIXTURE [5,7]; not a signed-in world/API end-to-end test');
  }
  if (conquest) {
    const { marchNorth } = await import('./coop-conquest-case.mjs');
    await Promise.all([marchNorth(host.page), marchNorth(guest.page), host.page.locator('#s-start').click()]);
  } else {
    await host.page.locator('#s-start').click();
  }
  await host.page.locator('#screen-setup').waitFor({ state: 'hidden', timeout: 90000 }).catch(async(error)=>{ throw new Error(`${error.message} host=${JSON.stringify(await dump(host.page,host.notes))} guest=${JSON.stringify(await dump(guest.page,guest.notes))}`); });
  await guest.page.locator('#screen-setup').waitFor({ state: 'hidden', timeout: 90000 });
  if(customRoster){
    for(const participant of [host,guest]){
      await participant.page.waitForFunction(count=>__app.game?.heroes?.length===count,computerSeat?3:2,{timeout:90000});
      const actual=await participant.page.evaluate(()=>({heroes:__app.game.heroes.map(h=>h.key),computers:__app.game.computerSeats,persistent:__app.profile.mmoCharacters.length}));
      if(actual.heroes.join(',')!==[customHostKey, 'draco', ...(computerSeat ? ['sniper'] : [])].join(',')||actual.persistent!==0
        || (computerSeat && actual.computers[2] !== 'brutal'))throw Error('Custom hero mismatch or unwanted founder: '+JSON.stringify(actual));
    }
    console.log('Custom heroes confirmed on both peers without creating persistent characters:', customHostKey, 'draco');
  }
  // An idle hero can die to the first wave while slower machines sample
  // gold and clock skew. Play the opening as soon as the start gate clears.
  if (conquest) {
    const { callNorth } = await import('./coop-conquest-case.mjs');
    await callNorth(host, guest);
    if (!webRTCStart && !mailbox.linkTraffic.lostOrder) throw Error('Guest order loss fixture missed');
    if (!webRTCStart) console.log('Opening relay packets', JSON.stringify(mailbox.orderTrace));
  }
  let synced = null;
  const deadline = Date.now() + 90000;
  let last = null;
  while (Date.now() < deadline) {
    const hostProbe = await probe(host.page);
    const guestProbe = await probe(guest.page);
    last = { hostProbe, guestProbe };
    if (hostProbe?.net && guestProbe?.net && !hostProbe.barrier && !guestProbe.barrier
      && hostProbe.frame > 20 && Math.abs(hostProbe.frame - guestProbe.frame) <= 30
      && hostProbe.gold != null && hostProbe.gold === guestProbe.gold) {
      synced = last;
      break;
    }
    await new Promise((resolve) => setTimeout(resolve, 400));
  }
  if (!synced) {
    throw new Error(`sims did not tick together ${JSON.stringify(last)} host=${JSON.stringify(await dump(host.page, host.notes))} guest=${JSON.stringify(await dump(guest.page, guest.notes))}`);
  }
  await verifyInviteRoute(host, guest, 'startup');
  console.log('co-op: both simulations running');
  if (hostSnapshots) {
    const { verifyHostSnapshots } = await import('./coop-host-snapshot-case.mjs');
    await verifyHostSnapshots(host.page, guest.page, configureRender);
  }
  if (heroCombat) {
    const { verifyCoopHeroCombat } = await import('./coop-hero-combat-case.mjs');
    console.log('Co-op hero shot and cancelled channel:', await verifyCoopHeroCombat(host, guest));
  }
  if (conquest) {
    const { verifyConquest } = await import('./coop-conquest-case.mjs');
    await verifyConquest({ host, guest, participants, probe, collectLiveHashes });
  }
  if (longSiegeInvite && !hostSnapshots) {
    const { verifySiegeOrders } = await import('./coop-siege-orders-case.mjs');
    await verifySiegeOrders({ host, guest, participants, probe, collectLiveHashes, configureRender });
  }
  if (process.argv.includes('--invite-rematch')) {
    if (!customRoster || !mailbox || !process.argv.includes('--startup-only')) throw Error('Use local --custom-roster --startup-only for rematch QA');
    const { verifyInviteRematch } = await import('./coop-rematch-case.mjs');
    await verifyInviteRematch({ host, guest, code, configureRender, probe });
  }
  let siegeEvidence;
  if (siegePlayers) siegeEvidence = await exerciseCinder(participants, probe);
  if (guestSyncRecovery) await exerciseGuestSync(host, guest, probe);
  if(process.argv.includes('--fog-probe')){
    await host.page.evaluate(()=>{if(__app.game.phase==='found'){const s=__app.game.map.sites[0],hero=__app.game.heroes[0];hero.x=s.x;hero.z=s.z;hero.route=null;__app.issue({t:'found',s:0,p:0});}});
    const results=await Promise.all([host.page,guest.page].map(async page=>{
      await page.waitForFunction(()=>__app.game?.buildings.some(b=>b.kind==='hq') && __app.game.heroes.length===2,null,{timeout:60000});
      return page.evaluate(async()=>{
        const {fogBuildingSources,visibleInFog}=await import('/src/fog-of-war.js'),g=__app.game;
        const keep=g.buildings.find(b=>b.kind==='hq'),s=fogBuildingSources(g);
        return {s,keep:visibleInFog(s,keep.cx,keep.cz),corner:visibleInFog(s,0,0)};
      });
    }));
    if(!results[0].keep||results[0].corner||JSON.stringify(results[0])!==JSON.stringify(results[1]))throw Error('Co-op local structure sight mismatch '+JSON.stringify(results));
    console.log('co-op fog: host and guest independently see the same owned keep, not the distant corner.');
  }
  if(constructionProbe){
    // Production controls, real host and guest peers, local relay.
    await host.page.evaluate(()=>{if(__app.game.phase==='found'){const s=__app.game.map.sites[0],hero=__app.game.heroes[0];hero.x=s.x;hero.z=s.z;hero.route=null;__app.issue({t:'found',s:0,p:0});}});
    await guest.page.waitForFunction(()=>__app.game?.phase==='live');
    const goal=await guest.page.evaluate(()=>{
      const a=__app,g=a.game,h=a.myHero();
      const choices=g.plots.flatMap(p=>{
        const offer=g.plotOffers(p)[0];
        return p.tier===0 && offer && offer.cost<=g.gold ? [{p,offer}] : [];
      }).sort((a,b)=>Math.hypot(h.x-a.p.cx,h.z-a.p.cz)-Math.hypot(h.x-b.p.cx,h.z-b.p.cz));
      const {p,offer}=choices[0]; a.issue({t:'horder',p:a.myPlayer,k:'move',x:p.cx,z:p.cz});
      return {id:p.id,cost:offer.cost,kind:p.kind};
    });
    const pages=[host.page,guest.page];
    await guest.page.waitForFunction(id=>__app.game.heroInRange(__app.myHero(),__app.game.plots.find(p=>p.id===id)),goal.id,{timeout:60000});
    await Promise.all(pages.map(page=>page.evaluate(()=>{
      const g=__app.game,exec=g.exec.bind(g);
      window.__buildCommands=[];
      g.exec=c=>{if(c.t==='raise'||c.t==='unraise')window.__buildCommands.push({step:g.steps,t:c.t,p:c.p,id:c.id,range:g.heroInRange(g.heroes[c.p],g.plots.find(p=>p.id===c.id)),gold:g.gold});exec(c);};
    })));
    console.log('co-op construction: guest beside',goal);
    const waitJob=(active)=>Promise.all(pages.map(page=>page.waitForFunction(({id,active})=>{
      const p=__app.game.plots.find(v=>v.id===id);
      return active?p?.work?.player===1:!p.work&&p.tier===0;
    },{id:goal.id,active},{timeout:30000}))).catch(async err=>{
      const state=await Promise.all(pages.map(page=>page.evaluate(id=>{
        const a=__app,g=a.game,p=g?.plots.find(p=>p.id===id);
        return {role:a.mpRole,player:a.myPlayer,frame:g?.steps,error:a._frameError?.message,commands:window.__buildCommands,phase:g?.phase,plot:[p?.id,p?.tier,p?.work?.player],intro:!!a.missionIntro,paused:a.paused,net:a.netMode};
      },goal.id)));
      throw Error('Construction state '+JSON.stringify(state)+': '+err.message);
    });
    const order=t=>guest.page.evaluate(({id,t})=>__app.issue({t,p:__app.myPlayer,id}),{id:goal.id,t});
    const startGold=await guest.page.evaluate(()=>__app.game.gold);
    await order('raise'); await waitJob(true);
    await order('unraise'); await waitJob(false);
    const refund=await Promise.all(pages.map(page=>page.evaluate(()=>__app.game.gold)));
    if(refund.some(gold=>gold!==startGold))throw Error('Guest-cancel refund mismatch: '+JSON.stringify({refund,startGold,goal}));
    await order('raise');
    await Promise.all(pages.map(page=>page.waitForFunction(id=>__app.game.plots.find(p=>p.id===id)?.tier===1,goal.id,{timeout:45000})));
    console.log('co-op construction: guest ordered '+goal.kind+', both peers saw escrow, canceled for '+goal.cost+' gold, then both raised tier 1');
  }

  const verifyWorldArmy=async(stage)=>{
    if(!worldArmyFixture)return;
    const end=Date.now()+90000;let evidence=null;
    while(Date.now()<end){
      const read=page=>page.evaluate(()=>({army:__app.game?.worldArmy,deployed:__app.game?.worldArmyDeployed,world:__app._match?.world,hashes:__app._hashLog||[],frame:__app.simFrame,frameError:__app._frameError?.message||null}));
      const h=await read(host.page),g=await read(guest.page);
      if(h.frameError||g.frameError)throw new Error(`world army frame error ${JSON.stringify({h,g})}`);
      const common=h.hashes.filter(([frame])=>g.hashes.some(([other])=>frame===other));
      const mismatches=common.filter(([frame,hash])=>g.hashes.find(([other])=>frame===other)[1]!==hash);
      if(mismatches.length)throw new Error(`world army hashes diverged ${JSON.stringify(mismatches)}`);
      evidence={stage,fixture:'local match metadata only; no signed-in API',host:h,guest:g,agreedFrames:common.map(([frame])=>frame)};
      if(h.deployed && g.deployed && common.length>=3)break;
      await new Promise(resolve=>setTimeout(resolve,500));
    }
    if(JSON.stringify(evidence?.host.army)!=='[5,7]'||JSON.stringify(evidence?.guest.army)!=='[5,7]'||evidence?.host.world?.encounter!=='qa-metadata-only'||evidence?.guest.world?.encounter!=='qa-metadata-only'||evidence.agreedFrames.length<3)throw new Error(`world army handoff failed ${JSON.stringify(evidence)}`);
    console.log(`co-op world fixture ${stage}: army [5,7] and encounter metadata preserved; ${evidence.agreedFrames.length} identical sampled hashes`);
    if(process.env.ZILLIONS_COOP_QA_DIR){await mkdir(process.env.ZILLIONS_COOP_QA_DIR,{recursive:true});await writeFile(join(process.env.ZILLIONS_COOP_QA_DIR,`world-${stage}.json`),JSON.stringify(evidence,null,2));}
  };
  if(worldArmyFixture){await host.page.evaluate(()=>{if(__app.game.phase==='found'){const s=__app.game.map.sites[0],hero=__app.game.heroes[0];hero.x=s.x;hero.z=s.z;hero.route=null;__app.issue({t:'found',s:0,p:0});}});await verifyWorldArmy('startup');}

  if (process.env.ZILLIONS_COOP_QA_DIR) {
    await mkdir(process.env.ZILLIONS_COOP_QA_DIR, {recursive:true});
    await host.page.screenshot({path:join(process.env.ZILLIONS_COOP_QA_DIR,'host-battlefield.png')});
    await guest.page.screenshot({path:join(process.env.ZILLIONS_COOP_QA_DIR,'guest-battlefield.png')});
  }
  if (liveControls) {
    if (!customRoster || !mailbox || !process.argv.includes('--startup-only')) {
      throw Error('Use a local --custom-roster --startup-only match for the live controls case.');
    }
    const { verifyLiveCoopControls } = await import('./coop-live-controls-case.mjs');
    const evidence = await verifyLiveCoopControls({ host, guest, probe,
      guestLeaves: process.argv.includes('--guest-leaves') });
    console.log(JSON.stringify(evidence));
    if (process.env.ZILLIONS_COOP_QA_DIR) {
      await writeFile(join(process.env.ZILLIONS_COOP_QA_DIR, 'live-controls.json'), JSON.stringify(evidence, null, 2));
    }
  }
  if(process.argv.includes('--custom-exit')) {
    if(!customRoster || !mailbox || !process.argv.includes('--startup-only'))throw Error('Use local --custom-roster --startup-only for exit QA');
    // Leave through actual guest and host controls. Either page deliberately
    // quitting must not boot its own stale invite URL or reopen Your Leaders.
    const hostEnds=process.argv.includes('--host-ends');
    for(const who of hostEnds?[host,guest]:[guest,host]) {
      const p=who.page;
      if(who===host || !hostEnds){
        await p.waitForFunction(()=>window.__app?.game&&!__app._preparingBattlefield&&!__app.startBarrier&&__app.ui.nav.inMatch,null,{timeout:90000});
        await p.locator('#b-menu').click();
        console.log('Exit opened',who===host?'host':'guest',await p.evaluate(()=>({screen:__app.ui._lastScreen,paused:__app.ui.pauseOpen,over:__app.game?.over,overlay:__app.ui.overlayHidden()})));
        await p.locator('#p-quit').click();
        await p.locator('#room-confirm-leave').click();
      }
      await p.waitForFunction(()=>window.__app && !__app.game && !__app.netMode && __app.ui._lastScreen==='custom' && !new URLSearchParams(location.search).has('coop'),null,{timeout:100000});
      const state=await p.evaluate(()=>({role:__app.mpRole,selected:__app.ui._selectedArcadeMap?.id,hostKey:sessionStorage.getItem('zillions.share.host')}));
      if(state.role || state.hostKey || !state.selected)throw Error('Stale multiplayer return: '+JSON.stringify(state));
    }
    const closed=await host.page.evaluate(code=>JSON.parse(localStorage.getItem('zillions.share.'+code))?.lobby?.closed,code);
    if(!closed)throw Error('Host left a stale started invite in share discovery');
    console.log('Both participants returned to the map browser, no stale peer/host key or invite URL; invite closed; host ended first: '+hostEnds);
  }
  if (!process.argv.includes('--startup-only') && !guestSyncRecovery) {
  if (!liveRealtime && !siegePlayers && !conquest) {
    // CPU throttle slows the guest toward the 10 FPS the live retest saw.
    // One long frame can make a single sample look older than 5s; a guest
    // that is still waiting a second later has actually stuck.
    const cdp = await guest.page.context().newCDPSession(guest.page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    const paceStart = await probe(guest.page);
    const untilPace = Date.now() + 120000;
    let worstStall = 0;
    let worstResync = 0;
    let stuckSince = 0;
    while (Date.now() < untilPace) {
      const guestProbe = await probe(guest.page);
      const stall = guestProbe?.stallMs || 0;
      worstStall = Math.max(worstStall, stall);
      worstResync = Math.max(worstResync, guestProbe?.resyncMs || 0);
      if (stall > 5000) {
        if (!stuckSince) stuckSince = Date.now();
        else if (Date.now() - stuckSince > 1000) {
          throw new Error(`guest stalled ${stall}ms ${JSON.stringify({guestProbe, hostProbe: await probe(host.page), notes: guest.notes})}`);
        }
      } else stuckSince = 0;
      if ((guestProbe?.resyncMs || 0) > 20000) {
        throw new Error(`guest resync hung ${guestProbe.resyncMs}ms ${JSON.stringify(guestProbe)}`);
      }
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
    const paceEnd = await probe(guest.page);
    if ((paceEnd?.frame || 0) < (paceStart?.frame || 0) + 200) {
      throw new Error(`throttled guest did not keep simulating ${JSON.stringify({ paceStart, paceEnd, worstStall, worstResync })}`);
    }
    console.log(`throttled guest recovered (maximum sampled stall ${worstStall}ms, resync ${worstResync}ms)`);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  }
  if (liveRealtime) {
    const until = Date.now() + 60000;
    const hostLog = new Map();
    const guestLog = new Map();
    let hostMax = 0;
    let guestMax = 0;
    while (Date.now() < until) {
      const hostProbe = await probe(host.page);
      const guestProbe = await probe(guest.page);
      hostMax = Math.max(hostMax, hostProbe?.frame || 0);
      guestMax = Math.max(guestMax, guestProbe?.frame || 0);
      for (const row of hostProbe?.hashLog || []) hostLog.set(row[0], row[1]);
      for (const row of guestProbe?.hashLog || []) guestLog.set(row[0], row[1]);
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
    let agreed = 0;
    let mismatched = 0;
    for (const [frame, hash] of hostLog) {
      const other = guestLog.get(frame);
      if (!other) continue;
      if (other === hash) agreed += 1;
      else mismatched += 1;
    }
    if (hostMax < 200 || guestMax < 200) throw new Error(`ticks did not advance host=${hostMax} guest=${guestMax}`);
    if (agreed < 3 || mismatched) throw new Error(`state hashes diverged agreed=${agreed} mismatched=${mismatched} hostFrames=${hostLog.size} guestFrames=${guestLog.size}`);
  }

  console.log('co-op: reloading guest');
  if (await guest.page.evaluate(() => window.__earlyBeginAck)) throw new Error('guest acknowledged begin during battlefield loading');
  const beforeDrop = await probe(host.page);
  await guest.page.reload({ waitUntil: 'domcontentloaded' });
  if (siegePlayers) console.log('co-op: guest document reloaded');
  await configureRender(guest.page);
  let rejoined = null;
  let lastRejoin = null;
  const rejoinDeadline = Date.now() + 120000;
  while (Date.now() < rejoinDeadline) {
    const hostProbe = await probe(host.page);
    const guestProbe = await probe(guest.page);
    lastRejoin = { beforeDrop, hostProbe, guestProbe };
    if (guestProbe?.role === 'guest' && guestProbe.net && hostProbe?.role === 'host'
      && guestProbe.frame + 15 >= beforeDrop.frame
      && Math.abs(hostProbe.frame - guestProbe.frame) <= 45
      && hostProbe.gold != null && hostProbe.gold === guestProbe.gold) {
      rejoined = lastRejoin;
      break;
    }
    await new Promise((resolve) => setTimeout(resolve, 400));
  }
  if (!rejoined) {
    const body = await guest.page.locator('body').innerText({ timeout: 5000 }).catch(() => '');
    throw new Error(`guest did not rejoin the running sim ${JSON.stringify(lastRejoin)}\nGUEST:\n${body.slice(0, 800)}`);
  }
  console.log(`co-op: reload recovered in ${120000 - (rejoinDeadline - Date.now())}ms after page load; frame gap ${Math.abs(rejoined.hostProbe.frame - rejoined.guestProbe.frame)}`);
  await verifyInviteRoute(host, guest, 'reload');
  await verifyWorldArmy('reload');
  if (conquest) {
    const { verifyConquestFinish } = await import('./coop-conquest-case.mjs');
    const { agreed } = await collectLiveHashes(participants, probe, beforeDrop.frame + 1, 'Conquest rejoin', verifyConquestFinish);
    console.log('Conquest: guest returned to the same match, matching hashes', JSON.stringify(agreed));
  }
  if (siegeEvidence) {
    const restored = await collectLiveHashes(participants, probe, beforeDrop.frame);
    siegeEvidence.reconnect = { frameGap: Math.abs(rejoined.hostProbe.frame - rejoined.guestProbe.frame), ...restored };
  }
  await host.page.reload({ waitUntil: 'domcontentloaded' });
  await host.page.waitForFunction(() => window.__app && window.__app.mpRole === null && !window.__app._shareCode, null, { timeout: 30000 });
  const closed = await host.page.evaluate((code) => JSON.parse(localStorage.getItem(`zillions.share.${code}`))?.lobby?.closed, code);
  if (!closed) throw new Error('refreshed host revived a stale started lobby');
  await host.page.waitForSelector('#screen-account:not(.hidden)');
  console.log('co-op: host refresh closed stale invite');
  if (siegeEvidence) {
    const closeNotice = 'This invite has closed. Use Menu to leave the siege.';
    await Promise.all(participants.slice(1).map(({ page }) =>
      page.getByText(closeNotice, { exact: true }).waitFor({ timeout: 60000 })));
    const evidence = { ...siegeEvidence, lossSeed, lossRate, ...mailbox.linkTraffic, hostClosed: true, closeNotice };
    if (lossRate && !evidence.dropped) throw Error('No relay messages dropped');
    console.log(JSON.stringify(evidence));
    if (process.env.ZILLIONS_COOP_QA_DIR) {
      await writeFile(join(process.env.ZILLIONS_COOP_QA_DIR, 'siege-stress.json'), JSON.stringify(evidence, null, 2));
    }
  }
  }
  const via = liveUrl ? 'the live URL' : liveRealtime ? 'production Supabase Realtime' : 'the in-process relay';
  console.log(`${process.argv.includes('--startup-only') ? 'coop startup diagnostic' : 'coop e2e'} passed against ${via} with WebRTC ${webRTCStart ? 'verified at startup' : 'blocked'}${transportOnly ? ' (transport isolation: GPU draws disabled)' : ''}`);
  }
} catch(error) {
  console.error(error.message);
  if(process.env.ZILLIONS_COOP_QA_DIR){
    await mkdir(process.env.ZILLIONS_COOP_QA_DIR,{recursive:true});
    if (conquest && mailbox) {
      const trace = { traffic:mailbox.linkTraffic, packets:mailbox.orderTrace };
      console.error('Conquest guest transmissions',JSON.stringify(trace));
      await writeFile(join(process.env.ZILLIONS_COOP_QA_DIR,'orders.json'),JSON.stringify(trace)).catch(()=>{});
    }
    for(const {page,label,notes} of observedPages){
      if(page.isClosed())continue;
      if (conquest && !liveUrl && !liveRealtime) {
        const replay = await page.evaluate(async()=> (await import('/src/share-replay.js')).buildShareReplay(window.__app?.game)).catch(()=>null);
        if (replay) await writeFile(join(process.env.ZILLIONS_COOP_QA_DIR, label+'-replay.json'), JSON.stringify(replay)).catch(()=>{});
      }
      await writeFile(join(process.env.ZILLIONS_COOP_QA_DIR,`${label}-failure.json`),JSON.stringify(await dump(page,notes),null,2)).catch(()=>{});
      await page.screenshot({path:join(process.env.ZILLIONS_COOP_QA_DIR,`${label}-failure.png`), timeout:5000}).catch(()=>{});
    }
  }
  throw error;
} finally {
  for (const page of profiledPages) {
    const report=await page.evaluate(()=>{
      const p=window.__renderProfile;if(!p)return null;
      const stats=a=>{a=[...a].sort((a,b)=>a-b);return {n:a.length,mean:a.reduce((a,b)=>a+b,0)/Math.max(1,a.length),p95:a[Math.floor(a.length*.95)],max:a.at(-1)};};
      return {gpu:p.gpu,quality:p.quality,gl:Object.fromEntries(Object.entries(p.gl).filter(([,r])=>r.total>100||r.max>50)),...Object.fromEntries(['frame','render','drawCalls','triangles','gaps'].map(k=>[k,stats(p[k])]))};
    }).catch(()=>null);
    console.log('render profile',JSON.stringify(report));
  }
  await browser.close();
  mailbox?.server.close();
  site?.server.close();
}
