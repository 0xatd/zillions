import test from 'node:test';
import assert from 'node:assert/strict';
import { battleRole, bannerHero, captainUrl, linkedCaptain, conquestZoom, fieldTeam, seatConquestGuests } from '../src/briarford.js';
import { HEROES, CONQUEST_ID, levelById, SIM_DT } from '../src/config.js';
import { Game } from '../src/game.js';
import { updateBanners } from '../src/conquest-hud.js';
import { TerrainField } from '../src/terrain.js';
import { guestCommand } from '../src/multiplayer-command.js';
import { chatName, chatSender, hidePlayer, hiddenPlayer, relayChat, restorePlayers } from '../src/player-comfort.js';

test('Field kits preserve base heroes and all unchanged slot keys and ranks', () => {
  for (const hero of Object.values(HEROES)) {
    const original = structuredClone(hero);
    const art = bannerHero(hero);
    assert.deepEqual(hero, original);
    assert.equal(art.key,hero.key);
    if (hero.mana) assert.equal(art.resource,'MP');
    assert.equal(art.ability.key,hero.ability.key);
    const fieldOnly = { sniper: [1,'windstep'], nightshed: [2,'soulbloom'],
      scott: [1,'stonebound'], turtle: [1,'bastion'], john: [1,'hearthmist'], danny: [1,'nightthorn'] };
    const [slot, skill] = fieldOnly[hero.key] || [];
    if (skill) assert.equal(art.abilities[slot].key, skill);
    for (const [i, ab] of (hero.abilities || [hero.ability]).entries()) {
      if (i === slot) continue;
      assert.equal(art.abilities[i].key, ab.key);
      if (['scott','danny','john','turtle'].includes(hero.key) && i === 0) {
        assert.deepEqual(art.abilities[i].rankLevels,[1,2,4,6]);
        assert.deepEqual(art.abilities[2].rankLevels,[4,6,8,10]);
        assert.equal(ab.rankLevels,undefined);
      } else if (hero.key === 'sniper' && i === 2) {
        assert.deepEqual(art.abilities[i].rankLevels, [4, 6, 8]);
        assert.deepEqual(ab.rankLevels, [6, 9, 12]);
      } else if (['lina','axe','sven','tynor','nightshed','draco'].includes(hero.key)) {
        assert.deepEqual(art.abilities[i].rankLevels, [[1,2,4],[2,3,5],[4,6,8],[1,3,5]][i]);
      } else if (['alexander','tiger','aaron'].includes(hero.key)) {
        assert.deepEqual(art.abilities[i].rankLevels, [[1,2,4],[1,3,5],[2,4,6],[4,6,8]][i]);
      } else assert.deepEqual(art.abilities[i].rankLevels, ab.rankLevels);
    }
    assert.ok(art.abilities.filter(a => !a.passive).length >= 2);
    assert.ok(battleRole(hero.key).tile >= 0);
  }
  const portraits = new Set(Object.keys(HEROES).map(key => {
    const { atlas, position } = battleRole(key);
    return atlas + ' ' + position;
  }));
  assert.equal(portraits.size, Object.keys(HEROES).length);
  assert.equal(battleRole('sniper').position, '0% 0%');
  assert.equal(battleRole('draco').position, '100% 33.333333333333336%');
  assert.equal(bannerHero(HEROES.sniper).ability.name,'Thorn Rain');
  assert.equal(HEROES.sniper.ability.name,'Microdrone Field');
  assert.equal(conquestZoom(1280,720),37);
  assert.ok(conquestZoom(390,844)>62);
});

test('Vacant seats honor the advertised challenge. Each hero can play with distinct bots, no inherited power', () => {
  for (const k of Object.keys(HEROES)) {
    const party = fieldTeam([{k, camp:{level:50}}],'brutal');
    assert.equal(new Set(party.map(p=>p.k)).size,4);
    assert.deepEqual(party.map(p=>p.computer),[undefined,'normal','brutal','brutal']);
    assert.ok(party.every(p=>!p.camp));
  }
});

test('A solo Rift mage faces a Hunter at Crossroads and explicit rosters stay intact', () => {
  for (const level of ['casual','normal','brutal']) {
    const party = fieldTeam([{ k:'tiger' }], level);
    assert.deepEqual(party.map(p=>p.k), ['tiger','draco','tynor','turtle']);
    assert.equal(party[2].computer, level);
    const guests = ['tiger','tynor','sniper','turtle'];
    assert.deepEqual(fieldTeam(guests, level).map(p=>p.k), guests);
  }
});

test('Lobby seat order survives out-of-order handshakes for both invitations and public rooms', () => {
  for (const invite of [true,false]) {
    const guestIds = ['c','a','b'];
    const host = {
      _shareLobby:invite ? {seats:['a','b','c'].map((id,i)=>({id,position:i+2}))} : null,
      lobby:invite ? null : {game:{_players:['a','b','c'].map((user_id,i)=>({user_id,seat:i+2}))}},
      peers:guestIds.map(shareId=>({shareId})),peerUserIds:guestIds.slice(),guestCmdQueues:guestIds.map(k=>[k]),
      guestHeroes:guestIds.map(k=>({k})),guestNames:guestIds.slice(),
    };
    seatConquestGuests(host);
    seatConquestGuests(host);
    for (const [i, id] of ['a','b','c'].entries()) {
      assert.equal(host.peers[i].shareId,id);
      assert.equal(host.peerUserIds[i],id);
      assert.equal(host.guestHeroes[i].k,id);
      assert.equal(host.guestNames[i],id);
      assert.equal(host.guestCmdQueues[i][0],id);
    }
  }
});

test('A guest can order their own 42-gold camp upgrade while fighting away from base', () => {
  const level = levelById(CONQUEST_ID);
  const game = new Game(new TerrainField(level.seed,level.theme,level),'normal',['sniper','draco'],
    null, level.id, 'campaign', {rngSeed:637});
  const plot = game.plots.find(p=>p.ownerSeat===1 && p.kind==='camp_militia');
  const offer = game.plotOffers(plot)[0];
  assert.equal(offer.cost,42);
  game._creditSeat(1,42);
  game.exec(guestCommand({t:'raise', id:plot.id, b:offer.key},1,2,game));
  assert.ok(plot.work);
  assert.equal(game.goldFor(1),0);
  for(let i=0; i<450 && plot.work; i++) game.update(SIM_DT);
  assert.equal(plot.tier,2);
  assert.equal(game.plotOffers(plot).length,0);
});

test('Match chat assigns identity on the host, drops email-shaped labels and supports local blocking', () => {
  const msg = relayChat(' Hello  world ','unlisted@example.invalid',2);
  assert.equal(msg.name,'Player 3');
  assert.equal(msg.text,'Hello world');
  assert.equal(chatSender(msg),'seat-2');
  assert.equal(relayChat(' ', 'Empty',1), null);
  assert.equal(chatName('Gray',1),'Gray');
  assert.equal(relayChat({},'Test',2),null);
  assert.equal(relayChat('repeat'.repeat(200),'Test',3).text.length,500);
  const values = new Map();
  globalThis.localStorage = { getItem:k=>values.get(k), setItem:(k,v)=>values.set(k,v), removeItem:k=>values.delete(k) };
  try {
    assert.ok(hidePlayer('seat-2',false));
    assert.equal(values.size,0);
    assert.ok(hidePlayer('local-account',true));
    assert.ok(hiddenPlayer('local-account'));
    assert.ok(hiddenPlayer('seat-2'));
    assert.ok(!hiddenPlayer('seat-3'));
    assert.ok(restorePlayers());
    assert.ok(!hiddenPlayer('local-account'));
    assert.equal(values.size,0);
  } finally { delete globalThis.localStorage; }
});

function bannerFixture() {
  const node = () => ({
    classList: { toggle() {} }, style: { setProperty() {} },
    getAttribute(k) { return this[k]; }, setAttribute(k,v) { this[k] = v; },
    querySelector(k) { return this[k] ||= {}; },
  });
  const buttons = [-1, 0, 1, 2, -2].map(post => ({ ...node(), dataset: {post} }));
  const ui = { banners: { buttons, root: node(), advise: {}, call: {}, cancel() {}, calling: () => false, available() {} } };
  const game = {
    hqFor: seat => ({hp: seat ? 70 : 30, maxHp: 100}), heroes: [{x:0,z:0}], time: 35,
    conquest: { sites: [
      {name:'Center',owner:0,waveT:9}, {name:'North',owner:1,waveT:4}, {name:'South',claimant:1,progress:2},
    ] },
  };
  return { ui, game, buttons };
}

test('only the capturing team sees its own hold countdown in the hint', () => {
  const { ui, game, buttons } = bannerFixture();
  const south = game.conquest.sites[2];
  Object.assign(south, { x:4.75, z:0, radius:4.5 });
  game.heroes[2] = { x:4.25, z:0 };
  for (const seat of [0,2]) {
    Object.assign(south,{claimant:1 - seat/2,progress:4.13});
    updateBanners(ui,game,seat,true);
    assert.match(buttons[3]['aria-label'], /Rival 1s/);
    assert.match(ui.banners.advise.textContent,/stop the enemy capture/);
    Object.assign(south,{claimant:null,progress:0});
    updateBanners(ui,game,seat,true);
    assert.match(ui.banners.advise.textContent,/hold it for 5s/);
    Object.assign(south,{claimant:seat/2,progress:1.1});
    updateBanners(ui,game,seat,true);
    assert.match(ui.banners.advise.textContent,/Hold South for 4s/);
  }
});

test('Watch labels describe the two sides. Player orders return when a new match begins', () => {
  const { ui, game, buttons } = bannerFixture();
  updateBanners(ui, game, 0, false);
  assert.ok(ui.banners.call.hidden);
  assert.deepEqual(buttons.map(b => b['aria-label']), [
    'West Keep · 30%', 'Center · Next wave · West 9s', 'North · Next wave · East 4s',
    'South · Capturing · East 3s', 'East Keep · 70%',
  ]);
  updateBanners(ui, game, 0, true);
  assert.ok(!ui.banners.call.hidden);
  assert.equal(buttons[0].b.textContent, 'Defend');
  assert.equal(buttons[4].b.textContent, 'Siege');
  assert.match(buttons[1]['aria-label'], /Attack-move.*Ours/);
  assert.match(buttons[2]['aria-label'], /Attack-move.*Foe/);
});

test('a public recommendation names one fantasy captain and never carries room details',()=>{
  const roster = Object.entries(HEROES);
  for (const [key,hero] of roster) {
    const link = new URL(captainUrl('https://example.test/private?coop=room&custom=1#foo',hero));
    const field = bannerHero(hero);
    assert.equal(link.href,'https://example.test/?hero='+field.name.toLowerCase());
    assert.equal(link.href,captainUrl(link.origin,field));
    assert.equal(linkedCaptain(link.search,roster),key);
  }
  for (const query of ['?hero=rykus','?hero=toString','?hero=fen&coop=room','?hero=fen&custom=1','?replay=2&hero=lorn'])
    assert.equal(linkedCaptain(query,roster),null);
});
