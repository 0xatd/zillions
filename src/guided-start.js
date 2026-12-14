// A guided game has normal Casual rules, a result and a replay. Only
// the local clock waits. Starting together uses exactly the two commands
// available through the post and Call ally buttons.
import { bannerName } from './briarford.js';
import { ownOutpost, securePost } from './outposts.js';

export function openingTip(game) {
  const hero = game.heroes[0], { sites } = game.conquest;
  if (game.time >= 120 || hero.dead || hero.hp <= hero.maxHp * .25 || hero.raidSeat != null) return '';
  const held = sites.filter(post => post.owner === 0);
  const base = held.find(post => securePost(post) && !post.outpost);
  const ordered = sites.find(post => hero.orderX === post.x && hero.orderZ === post.z);
  if (ordered && ordered.owner !== 0) return '';
  if (base && !ownOutpost(game,0)) return 'Open Outposts and choose Rangers at ' + base.name + ' for an extra scout each wave.';
  if (held.length >= 2) return 'Choose Siege to attack the Keep. Use Call ally, then Siege to bring help.';
  if (held.length === 1 && securePost(held[0])) {
    const next = held[0].id === 0 ? 'South Ford' : 'Crossroads';
    return 'Take a second post. Choose ' + next + ', then Call ally and the same post.';
  }
  return '';
}

export function guidedStart(app) {
  const { ui, game } = app;
  const card = document.createElement('section');
  card.id = 'guided-start';
  card.setAttribute('aria-labelledby', 'guided-title');
  card.innerHTML = `<div class="guided-status">Casual · Waiting for your first order</div>
    <h2 id="guided-title">Take South Ford</h2>
    <p>Defeat the guards together. Hold the ring for five seconds to raise your first wave.</p>
    <div><button type="button" class="march"></button><button type="button" class="skip">Start now</button></div>`;
  const partner = bannerName(game.heroes[1].def).split(' ')[0];
  const march = card.querySelector('.march');
  const skip = card.querySelector('.skip');
  march.textContent = 'Go with ' + partner;
  let waiting = true;
  function dismiss() {
    waiting = false;
    card.remove();
  }
  const active = () => waiting && app.game === game && !game.over && !app.paused &&
    !app._preparingBattlefield && !app.missionIntro && ui.overlayHidden();
  march.onclick = () => {
    if (!active()) return;
    ui.banners?.cancel();
    ui.cb.onStartCall();
    ui.cb.onPost(2, false);
    ui.cb.onPost(2, true);
  };
  skip.onclick = () => {
    if (active()) dismiss();
  };
  const accept = () => (document.activeElement === skip ? skip : march).click();
  ui.root.append(card);
  return { game, dismiss, accept, get waiting(){ return waiting; } };
}
