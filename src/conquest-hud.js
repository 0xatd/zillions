import { CAPTURE_SECONDS, WAVE_SECONDS } from './conquest.js';

// Ownership, flag timers and the two fixed Keeps are public objectives.
// Unit positions, damage, enemy casts and orders remain subject to fog.
export function bannerInk(owner, team) {
  return owner == null ? 0xffd680 : owner === team ? 0x50ebcc : 0xff687d;
}
const pct = keep => keep ? Math.ceil(100 * keep.hp / keep.maxHp) : 0;
const ink = (owner, team) => '#' + bannerInk(owner, team).toString(16);

export function drawBanners(ctx, game, seat) {
  const team = seat >> 1;
  ctx.save();
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = '#07121f';
  for (const [side, site] of game.map.sites.entries()) {
    ctx.fillStyle = ink(side, team);
    ctx.fillRect(site.x - 2, site.z - 2, 4, 4);
    ctx.strokeRect(site.x - 2, site.z - 2, 4, 4);
  }
  for (const post of game.conquest.sites) {
    ctx.beginPath();
    ctx.moveTo(post.x, post.z - 3);
    ctx.lineTo(post.x + 2.7, post.z);
    ctx.lineTo(post.x, post.z + 3);
    ctx.lineTo(post.x - 2.7, post.z);
    ctx.closePath();
    ctx.fillStyle = ink(post.owner, team);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function mount(ui, posts) {
  const root = document.createElement('section');
  root.id = 'banners';
  root.setAttribute('aria-label', 'Conquest orders');
  const button = (name, id) => '<button type="button" data-post="' + id + '"><b>' + name + '</b><span></span></button>';
  root.innerHTML = '<div>' + button('Defend', -1) + [1, 0, 2].map(i => button(posts[i].name, i)).join('')
    + button('Siege', -2) + '<button type="button" id="ask-ally" aria-pressed="false" title="Ask your ally for help at a post">Call ally</button></div>'
    + '<small role="status"></small>';
  let calling = false;
  const call = root.querySelector('#ask-ally');
  const advise = root.querySelector('small');
  const buttons = [...root.querySelectorAll('[data-post]')];
  const toggle = value => {
    calling = value;
    call.setAttribute('aria-pressed', String(value));
    call.textContent = value ? 'Cancel' : 'Call ally';
    root.classList.toggle('requesting', calling);
    if (calling) advise.textContent = 'Pick a post to call your ally there.';
  };
  call.onclick = () => toggle(!calling);
  for (const b of buttons) b.onclick = () => {
    const id = Number(b.dataset.post);
    if (!calling || id >= 0) ui.cb.onPost(id, calling);
    toggle(false);
  };
  ui.root.append(root);
  return { root, buttons, call, advise, calling: () => calling };
}

export function updateBanners(ui, game, seat, controlling) {
  const { sites, pings } = game.conquest;
  const { root, buttons, advise, calling, call } = ui.banners ||= mount(ui, sites);
  const team = seat >> 1, hero = game.heroes[seat], ping = pings?.[team];
  const partner = ping && ping.until > game.time && ping.player !== seat ? sites[ping.site] : null;
  const canOrder = controlling && !game.over;
  call.hidden = !canOrder;
  root.classList.toggle('watching', !canOrder);
  let nearest = null, near = Infinity;
  for (const b of buttons) {
    const id = Number(b.dataset.post);
    const site = sites[id];
    const side = site ? site.owner : id === -1 ? team : 1 - team;
    const ours = side === team;
    let status, frac, action;
    if (site) {
      const d = Math.hypot(site.x - hero.x, site.z - hero.z);
      if (d < near) { nearest = site; near = d; }
      status = site.contested ? 'Contested'
        : site.guards ? site.guards + (site.guards === 1 ? ' guard' : ' guards')
        : site.claimant != null ? (site.claimant === team ? 'Taking ' : 'Losing ') + Math.ceil(CAPTURE_SECONDS - site.progress) + 's'
        : side == null ? 'Hold 5s' : (ours ? 'Ours ' : 'Foe ') + Math.ceil(site.waveT) + 's';
      frac = site.claimant != null ? site.progress / CAPTURE_SECONDS : side == null ? 0 : 1 - site.waveT / WAVE_SECONDS;
      action = (calling() ? 'Call ally to ' : 'Attack-move to ') + site.name;
      b.classList.toggle('help', site === partner);
      b.classList.toggle('ordered', hero.orderX === site.x && hero.orderZ === site.z);
    } else {
      const hp = pct(game.hqFor(2 * side));
      status = hp + '%';
      frac = hp / 100;
      action = ours ? 'Return to your Keep' : 'Attack the enemy Keep';
    }
    b.disabled = !canOrder || (calling() ? !site : hero.dead);
    const caption = action + ' · ' + status;
    if (b.title !== caption) {
      b.title = caption;
      b.setAttribute('aria-label', caption);
      b.querySelector('span').textContent = status;
    }
    b.style.setProperty('--ink', ink(side, team));
    b.style.setProperty('--pct', Math.min(100, Math.ceil(frac * 100)) + '%');
  }
  const note = calling() ? 'Pick a post to call your ally there.'
    : !canOrder ? 'Destroy the enemy Keep to win.'
    : hero.dead ? 'Return in ' + Math.ceil(hero.reviveT) + 's · You can still call your ally.'
    : partner ? 'Ally needs help at ' + partner.name + '.'
    : ui.conquestNews?.game === game && ui.conquestNews.until > game.time ? ui.conquestNews.text
    : near < 6 && nearest.contested ? 'Clear rival heroes from the circle to capture.'
    : near < 6 && nearest.guards ? 'Defeat the guards to unlock the banner.'
    : near < 6 && nearest.owner !== team ? 'Stay inside the ring for five seconds.'
    : sites.filter(s => s.owner === team).length >= 2 ? 'Siege their Keep with your waves, or protect your banners.'
    : hero.orderKind && game.time < 24 ? 'Clear the guards. Hold the circle for five seconds.'
    : game.time < 24 ? 'Select Crossroads to send your hero into battle.'
    : 'Each banner sends troops every ' + WAVE_SECONDS + 's. Break the enemy Keep.';
  if (advise.textContent !== note) advise.textContent = note;
}
