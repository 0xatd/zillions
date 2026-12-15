// A guided game has normal Casual rules, a result and a replay. Only
// the local clock waits. Starting together uses exactly the two commands
// available through the post and Call ally buttons.
import { bannerName, paintCaptain } from './briarford.js';
import { atHomeKeep, CAPTURE_SECONDS, WAVE_SECONDS } from './conquest.js';
import { postAt } from './conquest-calls.js';
import { securePost } from './outposts.js';

const step = (target, title, detail) => ({ target, title, detail });
const distance = (hero, site) => Math.hypot(hero.x - site.x, hero.z - site.z);
const route = [2, 0, 1]; // The lightest guard, then the direct crossing.

// Local guidance reads only our captain, our calls and public flags. The
// short celebration belongs to an ownership change, never a periodic wave.
export function firstMarch(game, moveHint = () => 'Right-click to steer.') {
  const { sites } = game.conquest;
  const held = sites.map(post => post.owner === 0);
  let reward = null;
  let recovering = false;
  return (plan, danger) => {
    const hero = game.heroes[0];
    for (const post of sites) {
      const ours = post.owner === 0;
      if (ours && !held[post.id]) reward = { post, until:game.time + 4 };
      held[post.id] = ours;
    }
    const secured = sites.filter(s => held[s.id] && securePost(s)).length;
    const losing = sites.find(s => held[s.id] && !securePost(s));
    const next = losing || sites[route.find(id => !held[id])];
    const goal = !losing && secured >= 2 ? -2 : next.id;
    if (hero.dead) {
      const target = plan?.id ?? goal;
      const name = sites[target]?.name || 'Siege';
      return step(target, 'You return in ' + Math.ceil(hero.reviveT) + 's',
        danger || (plan ? name + ' queued. Select it again to cancel.'
          : 'Select ' + name + ' to march there when you return.'));
    }
    const home = game.map.sites[0];
    const returning = hero.orderKind === 'move' && hero.orderX === home.x + 4 && hero.orderZ === home.z;
    const homeNow = atHomeKeep(game, hero, 0);
    if (danger) return step(-1, danger, homeNow || returning
      ? 'Fight off the attackers near your Keep.' : 'Select Defend to protect your Keep.');
    // Stay on recovery until the hero is fit to leave, unless they choose to move out.
    recovering = homeNow && hero.hp < hero.maxHp * .75 && (returning || recovering && !hero.orderKind);
    if (returning || recovering || hero.hp <= hero.maxHp * .25) {
      if (homeNow && hero.hp < hero.maxHp) return step(-1, 'Recover at your Keep', 'Stay here and avoid damage to heal.');
      return step(-1, returning ? 'Returning to your Keep' : 'Low health',
        returning ? 'Stay near your Keep to heal.' : 'Select Defend to heal at your Keep.');
    }
    if (hero.raidSeat != null) return step(-2, 'Destroy the enemy Keep',
      'Stay behind your troops so they take the tower hits.');

    const ordered = hero.orderX != null && postAt(game, { x:hero.orderX, z:hero.orderZ });
    const near = sites.find(s => distance(hero, s) <= s.radius);
    const post = ordered || near;
    if (post && (post.owner !== 0 || !securePost(post))) {
      const { id, name } = post;
      if (post.contested || post.owner === 0) return step(id, 'Fight for ' + name,
        post === near ? 'Drive rival heroes out of the ring.' : 'Rival heroes in the ring block capture.');
      if (post.guards) {
        if (distance(hero, post) > 12) {
          const ping = game.conquest.pings[0];
          const called = ping?.player === 0 && ping.site === id && ping.until - game.time > 8;
          const prefix = called ? ping.ack ? 'Ally on the way. ' : 'Ally called. ' : '';
          return step(id, 'Marching to ' + name, prefix + moveHint());
        }
        return step(id, 'Defeat the guards at ' + name,
          'Your hero attacks automatically. Clear the ring.');
      }
      if (post !== near) return step(id, 'Approaching ' + name,
        'Capture starts when you reach the ring.');
      if (hero.weaveT > 0) return step(id, 'Reveal yourself at ' + name, 'Cast Nightthorn to start capturing.');
      return step(id, 'Hold ' + name + ' · ' + Math.ceil(CAPTURE_SECONDS - post.progress) + 's',
        'Stay in the ring until your troops arrive.');
    }
    if (ordered && post !== near) return step(post.id, 'Marching to ' + post.name,
      'Guard the ring to keep your troops coming.');
    if (reward && reward.until > game.time && held[reward.post.id] && securePost(reward.post)) {
      return step(reward.post.id, reward.post.name + ' won · +3 troops',
        'More troops march every ' + WAVE_SECONDS + 's while you hold it.');
    }
    if (goal === -2) return step(-2, 'Destroy the enemy Keep', 'Select Siege to attack with your troops.');
    if (losing) return step(goal, 'Protect ' + next.name, 'Select ' + next.name + ' to stop the enemy capture.');
    const action = next.owner == null ? 'Take ' : 'Retake ';
    return step(goal, action + next.name, 'Select ' + next.name
      + (secured ? ' to send troops from two posts.' : ' above to move and attack.'));
  };
}

export function guidedStart(app, opening = true) {
  const { ui, game } = app;
  const touch = window.matchMedia('(pointer: coarse)');
  const next = firstMarch(game, () => ui.cb.usingHeroPad?.() ? 'Steer with the left stick.'
    : touch.matches ? 'Tap ground to steer.' : 'Right-click to steer.');
  // Joining mid-match keeps the current orders, difficulty and game clock.
  if (!opening) return { game, opening, next, target:null, waiting:false, dismiss() {} };
  const card = document.createElement('section');
  card.id = 'guided-start';
  card.setAttribute('aria-labelledby', 'guided-title');
  card.innerHTML = `<header><span class="hero-medallion" aria-hidden="true"></span>
      <span class="guided-status"></span><strong>Waiting</strong></header>
    <h2 id="guided-title">Take South Ford</h2>
    <p>Defeat the guards. Hold the ring for <b>5 seconds</b> to capture the post.</p>
    <p>Each post sends troops to help you destroy the <b>enemy Keep</b> and win.</p>
    <div><button type="button" class="march"></button><button type="button" class="skip">Start at Keep</button></div>`;
  const [hero, ally] = game.heroes;
  paintCaptain(card.querySelector('.hero-medallion'), hero.key);
  card.querySelector('.guided-status').textContent = 'You control ' + bannerName(hero.def);
  const partner = bannerName(ally.def).split(' ')[0];
  const march = card.querySelector('.march');
  const skip = card.querySelector('.skip');
  march.textContent = 'March with ' + partner;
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
  return { game, opening, dismiss, accept, target:2, next, get waiting(){ return waiting; } };
}
