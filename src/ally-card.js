import { bannerName, paintCaptain } from './briarford.js';
import { atHomeKeep } from './conquest.js';
import { postAt } from './conquest-calls.js';

// Name the landmark our teammate is at or moving to. Only use the
// friendly hero and public destinations. Never mark a hidden target.
export function allyStatus(game, seat) {
  const hero = game.heroes[seat];
  if (hero.dead) return 'Returns in ' + Math.ceil(hero.reviveT) + 's';
  if (hero.raidSeat != null) return 'Siege';
  const here = postAt(game, hero);
  if (hero.orderX != null && hero.orderZ != null) {
    const goal = postAt(game, {x:hero.orderX,z:hero.orderZ});
    if (goal && here !== goal) return '→ ' + goal.name;
  }
  if (here) return here.name;
  if (atHomeKeep(game,hero,seat)) return 'At home';
  return 'In the field';
}

const set = (node,text) => {
  if (node.textContent !== text) node.textContent = text;
};

export function allyCard(ui,root) {
  const card = document.createElement('button');
  card.type = 'button';
  card.id = 'ally-card';
  card.hidden = true;
  card.innerHTML = '<span class="hero-medallion" aria-hidden="true"></span><b></b><kbd></kbd>'
    + '<span class="where"></span><span class="health"><i></i></span>';
  const portrait = card.firstElementChild, name = card.querySelector('b');
  const key = card.querySelector('kbd'), position = card.querySelector('.where');
  const hp = card.querySelector('i');
  card.onclick = event => {
    if (event.detail) card.blur();
    ui.cb.onLookAtAlly();
  };
  root.append(card);
  let lastHero;
  return function update(game, seat, controlling, active) {
    const other = seat ^ 1, ally = game.heroes[other];
    card.hidden = !controlling || !ally;
    if (card.hidden) return;
    if (lastHero !== ally) {
      paintCaptain(portrait,ally.key);
      lastHero = ally;
    }
    const hotkey = ui._keyLabel('camera_ally');
    const title = bannerName(ally.def).split(' ')[0] + ' · ' + ally.level;
    const status = allyStatus(game,other);
    const fraction = Math.max(0,Math.min(1,ally.hp/ally.maxHp));
    const hint = 'Ally · ' + title + ' · ' + status + (ally.dead ? '' :
      ' · ' + Math.ceil(fraction*100) + '% HP · Look at ally (' + hotkey + ')');
    card.disabled = !active || !!ally.dead;
    card.classList.toggle('wounded',fraction<.3);
    if (card.title !== hint) {
      card.title = hint;
      card.setAttribute('aria-label',hint);
    }
    set(name,title);
    set(position,status);
    set(key,hotkey);
    const width = Math.ceil(fraction*100) + '%';
    if (hp.style.width !== width) hp.style.width = width;
  };
}
