// Run via "node scripts/conquest-opponents-browser.mjs --endurance".
// Default: Opponents with a guest reload, then Together in the same room.
// --rounds=N alternates for longer runs. --trace logs observations.
// Set ENDURANCE_OUTPUT to preserve each verified replay as JSON.
// Two browser contexts and a local relay. Never advance the simulation, inject
// commands into the queue, change actors, or manufacture an outcome here.
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';
import { replayShare } from '../src/share-replay.js';

async function turn(memory) {
  const { rivalInView, fogVisionSources, visibleInFog, hiddenByWeave } = await import('/src/fog-of-war.js');
  const { heroAbility } = await import('/src/hero-abilities.js');
  const a=window.__app, g=a.game, player=a.myPlayer, h=a.myHero(), side=player>>1, c=g.conquest;
  const sites=c.sites, now=g.time, us=sites.filter(s=>s.owner===side);
  const step={ memory, frame:a.simFrame, time:Math.round(now), over:g.over, hashes:__zillionsProbe().hashLog,
    keeps:[0,2].map(p=>Math.ceil(g.hqFor(p)?.hp || 0)), posts:sites.map(s=>s.owner),
    alarm:a.ui.conquestAlarm?.until>now, level:h.level, hp:Math.ceil(h.hp), gold:Math.floor(g.goldFor(player)),
    log:g.inputLog?.length, order:h.orderKind, status:document.querySelector('#banners small')?.textContent,
    recent:g.inputLog?.slice(-3).map(([s,u])=>[s,u.t,u.p]),
    primed:a.netPrimed, waiting:[...a.inbox.keys()].slice(0,10),target:a.netBufferTarget,
    busy:[!!h.dead,!!a._resyncing,!!a._preparingBattlefield], pos:[Math.round(h.x),Math.round(h.z)], actions:[] };
  if (g.over) return step;
  if (document.pointerLockElement) throw Error('Absolute browser cursor expected');
  if (!a.netMode || a.desynced || a.paused) throw Error('Network match stopped at '+now);
  if (h.dead || a._resyncing || a._preparingBattlefield) {
    delete memory.blockedSince;
    return step;
  }
  const q = selector=>document.querySelector(selector);
  const tap = button=>{
    if (!button || button.disabled) return false;
    const r=button.getBoundingClientRect();
    const hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
    if (!r.width || !r.height || !button.contains(hit)) {
      step.actions.push(['blocked',button.id || button.className,hit?.id || hit?.className]);
      return false;
    }
    step.actions.push(button.id || button.dataset?.post || button.className);
    button.click();
    return true;
  };
  const post=id=>q('[data-post="'+id+'"]');
  if (!a.ui.overlayHidden()) throw Error('Unexpected overlay '+q('#overlay')?.innerText?.slice(0,90));
  if (q('dialog[open]')) throw Error('Unclosed dialog '+q('dialog[open]').id);
  if (h.skillPoints && now-memory.upgrade>=3 && q('.upbtn:enabled')) {
    memory.upgrade=now;
    if (q('.uphead[aria-expanded=false]')) tap(q('.uphead'));
    if (!tap(q('.upbtn:enabled'))) tap(q('.uphead[aria-expanded=true]'));
  }
  const train=q('.camp-order button:enabled');
  if (train && now-memory.buy>=2 && train.dataset.action!=='orders') {
    if (tap(train)) memory.buy=now;
  } else if (train && train.dataset.action==='orders' && g.goldFor(player)>=30 && now>=c.orders.ready[player] && now-memory.buy>=2) {
    if (tap(train)) {
      const reserve=q('#war-orders .defend');
      const banner=q('#war-orders .posts button:enabled');
      const selection=player && !c.orders.reserves[side] ? reserve : banner || reserve;
      if (!tap(selection)) tap(q('#war-orders header button'));
      memory.buy=now;
    }
  }
  const dist=u=>Math.hypot(u.x-h.x,u.z-h.z);
  const candidates=sites.filter(s=>s.owner!==side).sort((l,r)=>dist(l)-dist(r));
  const goal=now<22 ? (player ? 2 : 1) : us.length>=2 || (us.length && now>270) ? -2 : candidates[0]?.id;
  step.goal=goal;
  if (goal!=null && now-memory.ping>42 && tap(q('#ask-ally'))) {
    if (tap(post(goal))) memory.ping=now;
    else tap(q('#ask-ally'));
  }
  if (goal!=null && (goal!==memory.goal || !h.orderKind || now-memory.travel>15) && now-memory.travel>4) {
    if (tap(post(goal))) {
      memory.goal=goal;
      memory.travel=now;
      delete memory.blockedSince;
    } else {
      // Simulation can revive a hero just before the next HUD update
      // enables movement. Count only consecutive failed, living attempts.
      memory.blockedSince??=now;
      if (now-memory.blockedSince>4) throw Error('Unavailable post '+goal+' at '+now+' '+JSON.stringify(step.actions));
    }
  }
  if (a.pendingAbility!=null || h.stunT>0 || now-memory.spell<1.7) return step;
  const sight=fogVisionSources(g);
  const enemies=[...g.units.filter(u=>rivalInView(g,u)),...g.zombies]
    .filter(u=>u.hp>0 && !u.dead && !hiddenByWeave(g,u) && visibleInFog(sight,u.x,u.z))
    .sort((l,r)=>Number(!!r.hero)-Number(!!l.hero) || dist(l)-dist(r));
  const rect=a.canvas.getBoundingClientRect();
  const project=(u,height)=>{
    const pos=a._projectSelectionPoint(u.x,u.z,height,rect);
    if (pos.behind || document.elementFromPoint(pos.x,pos.y)!==a.canvas) return null;
    return {x:pos.x,y:pos.y};
  };
  for (const button of document.querySelectorAll('.spell-tile[data-state=ready]:enabled')) {
    const slot=Number(button.dataset.abilitySlot || 0), ab=heroAbility(h.def,slot);
    const target=enemies.find(u=>dist(u)<(ab.range || ab.radius || 8));
    if (!target || ab.passive || ab.spell==='stride') continue;
    const aimed=ab.target==='point' || ab.target==='enemy';
    const point=aimed && project(target,ab.target==='enemy'?1:0);
    if ((aimed && !point) || !tap(button)) continue;
    memory.spell=now;
    if (a.pendingAbility===slot) step.point=point;
    return step;
  }
  if (now-memory.focus>12) {
    const rival=enemies.find(u=>u.hero && dist(u)<7);
    if (rival && (step.point=project(rival,1))) memory.focus=now;
  }
  return step;
}

async function act(page,memory) {
  const step=await page.evaluate(turn,memory);
  if (step.point) {
    await page.mouse.click(step.point.x,step.point.y);
    if (await page.evaluate(()=>__app.pendingAbility!=null)) await page.keyboard.press('Escape');
  }
  return step;
}

async function outcome(page) {
  await page.waitForSelector('#b-invite-rematch:enabled');
  return page.evaluate(async()=>{
    const { buildShareReplay }=await import('/src/share-replay.js');
    const { conquestCareer }=await import('/src/conquest-career.js');
    const { castleSideResult }=await import('/src/castle-relations.js');
    const a=__app, g=a.game, result=castleSideResult(g.castleRelations);
    const row=conquestCareer().recent[0];
    const title=document.querySelector('.conquest-results h1').textContent;
    const won=result.winners.includes(a.myPlayer);
    if (title!==(result.draw?'Draw':won?'Victory':'Defeat') || !row?.network || row.won!==won ||
        row.hero!==a.myHero().key || row.seconds!==Math.ceil(g.time)) throw Error('Outcome or local history mismatch '+title);
    return { title, row, replay:buildShareReplay(g), orders:g.conquest.orders };
  });
}

async function battle(session,round) {
  const {pages,configure,running}=session;
  const [host,guest]=pages;
  const pair=await Promise.all(pages.map(session.roster));
  assert.deepEqual(pair.map(p=>p.me),[0,round%2 ? 1 : 2]);
  const label=(round%2?'Together':'Opponents')+' '+(round+1);
  console.log('Starting',label, pair[0].heroes, pair[0].bots);
  let memory=pages.map(()=>({travel:-10,buy:-2,ping:-44,spell:-4,focus:-12,upgrade:-4}));
  const hashes=pages.map(()=>new Map());
  const started=Date.now();
  let last=-20,restarted=false,previous=0,advanced=started;
  for (;;) {
    const steps=await Promise.all(pages.map((p,i)=>act(p,memory[i])));
    if (process.argv.includes('--trace')) console.log('TURN',JSON.stringify(steps.map(s=>({...s,hashes:undefined}))));
    memory=steps.map(s=>s.memory);
    for (const [index,step] of steps.entries()) for (const [frame,hash] of step.hashes) {
      const other=hashes[1-index];
      if (other.has(frame)) assert.equal(hash,other.get(frame),'lockstep @ '+frame);
      hashes[index].set(frame,hash);
    }
    if (steps.every(s=>s.over)) break;
    const time=Math.min(...steps.map(s=>s.time));
    if (time>previous) {previous=time;advanced=Date.now();}
    if (Date.now()-advanced>90000 || Date.now()-started>40*60*1000) throw Error('Match stalled '+JSON.stringify(steps.map(s=>({...s,hashes:undefined}))));
    if (time-last>=20) {
      last=time;
      console.log(label,JSON.stringify({ time,frames:steps.map(s=>s.frame),posts:steps[0].posts,keeps:steps[0].keeps,
        hp:steps.map(s=>s.hp),levels:steps.map(s=>s.level),gold:steps.map(s=>s.gold),inputs:steps.map(s=>s.log) }));
    }
    if (!restarted && round%2===0 && time>=45 && !steps.some(s=>s.over)) {
      restarted=true;
      const old=await guest.evaluate(()=>__app._shareSession);
      const stamp=Date.now();
      await guest.reload({waitUntil:'domcontentloaded'});
      await configure(guest);
      await running(guest);
      assert.notEqual(await guest.evaluate(()=>__app._shareSession),old);
      assert.deepEqual(await session.roster(guest),pair[1]);
      console.log('Guest restored',Date.now()-stamp,'ms');
    }
    await wait(1300);
  }
  const [west,other]=await Promise.all([outcome(host),outcome(guest)]);
  const common=[...hashes[0].keys()].filter(f=>hashes[1].has(f));
  assert.ok(common.length>=5);
  assert.ok(west.replay && other.replay,'missing a complete input recording');
  assert.deepEqual(west.replay,other.replay);
  const replay=replayShare(west.replay);
  assert.equal(replay.status,'verified');
  const actions=pair.map(({me})=>{
    const counts={};
    for (const [,cmd] of west.replay.log) if ((cmd.p??0)===me) {
      const type=cmd.t==='horder'?'order-'+cmd.k:cmd.t;
      counts[type]=(counts[type]||0)+1;
    }
    return counts;
  });
  console.log(label,JSON.stringify({results:[west.title,other.title],rows:[west.row,other.row],
    hash:replay.hash,matched:common.length,frames:west.replay.frames,seed:west.replay.seed,actions,
    banners:west.orders.standards,reserves:west.orders.reserves,wall:Math.round((Date.now()-started)/1000)}));
  for (const side of actions) assert.ok(side['order-attack'] && side.cast,'Missing combat inputs '+JSON.stringify(side));
  return {actions,west,other};
}

async function rematch(session,round) {
  const {pages,ready,startEnabled,running,configure}=session;
  const [host,guest]=pages;
  await guest.click('#b-invite-rematch');
  await host.click('#b-invite-rematch');
  await Promise.all(pages.map(async page=>{
    await page.waitForFunction(()=>window.__app?._shareLobby && !__app._shareLobby.started && !__app.game);
    await configure(page);
  }));
  await ready(guest);
  const next=round%2 ? 'together' : 'opponents';
  await host.click('[data-invite-side="'+next+'"]');
  const team=round%2 ? 'West' : 'East';
  await guest.locator('.roomslot').filter({hasText:/\(you\)/i}).locator('.room-team').filter({hasText:team}).waitFor();
  await startEnabled(host,false);
  await guest.click('#share-ready');
  await startEnabled(host);
  await host.click('#s-start');
  await Promise.all(pages.map(running));
}

export async function endurance(session) {
  // Absolute Playwright clicks need the in-game free cursor setting.
  // Pointer-lock movement uses relative deltas and a virtual cursor.
  await Promise.all(session.pages.map(page=>page.evaluate(()=>
    __app.setFeel({...__app.feel(),lockMouse:false}))));
  const count=Number(process.argv.find(a=>a.startsWith('--rounds='))?.split('=')[1] || 2);
  assert.ok(Number.isSafeInteger(count) && count>=2);
  const games=[], links=[];
  for (let round=0;round<count;round++) {
    if (round) await rematch(session,round);
    const {actions,west}=await battle(session,round);
    games.push(actions);
    if (process.env.ENDURANCE_OUTPUT) {
      await mkdir(process.env.ENDURANCE_OUTPUT,{recursive:true});
      await writeFile(join(process.env.ENDURANCE_OUTPUT,'replay-'+(round+1)+'.json'),JSON.stringify(west.replay));
    }
    if (!round) {
      links.push(await session.share(session.pages[0],0,west.replay));
      links.push(await session.share(session.pages[1],2,west.replay));
    }
  }
  await Promise.all(session.pages.map(page=>page.close()));
  for (const link of links) await session.watch(link,true);
  for (const i of [0,1]) for (const type of ['raise','fieldOrder','heroUpgrade']) {
    assert.ok(games.some(game=>game[i][type]),'Missing '+type+' from player '+(i+1));
  }
}
