import { bindSoloTeams } from './solo-teams.js';
import { bindHeroHall } from './hero-hall.js';
import { CONQUEST_ID } from './config.js';
import { conquestCareer } from './conquest-career.js';
import { bannerName, linkedCaptain, paintCaptain, battleRole, fieldTeam } from './briarford.js';
import { parseShareLocation, shareUrl } from './share-link.js';

// Only carry an issued room code into this build. Never navigate to an
// arbitrary pasted URL or copy unrelated query parameters into the game.
export function customInviteTarget(input, origin) {
  const value = input.trim();
  let query = new URLSearchParams({ coop: value });
  if (value.includes('/')) {
    let url;
    try { url = new URL(value); } catch { return null; }
    if (!['https:', 'http:'].includes(url.protocol) || url.searchParams.get('custom') !== '1') return null;
    query = url.searchParams;
  }
  const parsed = parseShareLocation(query);
  return parsed?.ok ? shareUrl(origin, parsed.code, true) : null;
}

export function bindSiegeTitle(ui, roster, portraits) {
  const q = selector => ui.root.querySelector(selector);
  const hero = q('#a-hero'), difficulty = q('#a-difficulty');
  const face = q('#a-siege-face');
  let classic = false;
  let suggested = linkedCaptain(location.search, roster);
  for (const [key, h] of roster) hero.add(new Option(bannerName(h), key));
  const teams = bindSoloTeams(ui, roster, hero);
  const hall = bindHeroHall(ui, roster, key => {
    hero.value = key;
    hero.dispatchEvent(new Event('change', { bubbles:true }));
  }, key => {
    if (!open()) return;
    ui.preselectHero(key);
    ui.cb.onCustomPlay?.({ level:CONQUEST_ID, mode:'campaign', practice:true,
      localLineup:teams.lineup(key, 'casual', true) });
  });
  const showHero = () => {
    if (hero.selectedIndex < 0) hero.selectedIndex = 0;
    hall.sync(hero.value, classic);
    teams.sync(hero.value, classic);
    const [key, h] = roster.find(([key]) => key === hero.value);
    const style = battleRole(key);
    face.hidden = !classic;
    if (classic) face.src = portraits[key];
    q('.hero-medallion').hidden = classic;
    paintCaptain(q('.hero-medallion'), key);
    const role = q('#a-role');
    role.textContent = classic ? h.tagline : style.role + ' · ' + style.advice;
    const record = !classic && conquestCareer().heroes[key];
    if (record) {
      const line = document.createElement('span');
      line.id = 'a-career';
      line.textContent = `${bannerName(h)} on this device · ${record.wins} of ${record.games} won`;
      role.append(line);
    }
  };
  function choose(isSiege) {
    classic = isSiege;
    if (suggested) hero.value = classic ? ui.cb.titleHero?.() || 'sniper' : suggested;
    for (const [i, [, h]] of roster.entries()) hero.options[i].text = classic ? h.name : bannerName(h);
    q('#a-front').setAttribute('aria-pressed', String(!classic));
    q('#a-classic').setAttribute('aria-pressed', String(classic));
    q('#a-siege-actions').hidden = q('#a-host').hidden = !classic;
    q('#a-conquest').hidden = q('#a-guided').hidden = q('#a-friends').hidden = classic;
    q('#a-format').textContent = classic ? 'THE LONG SIEGE  /  1–4 PLAYERS' : '2 VS 2  /  ~5 MIN  /  BOT FILL';
    q('#a-siege-title').textContent = classic ? 'Iron Rain' : 'Briarford';
    q('#a-objective').textContent = classic
      ? 'Break twelve fronts to face the Regent, or choose Team battle to fight rival Keeps.'
      : 'Capture outposts to raise more troops. Lead them to destroy the enemy Keep.';
    for (const btn of ui.root.querySelectorAll('#screen-account .is-focus')) btn.classList.remove('is-focus');
    q(classic ? '#a-solo' : '#a-conquest').classList.add('is-focus');
    showHero();
  }
  q('#a-front').onclick = () => choose(false);
  q('#a-classic').onclick = () => choose(true);
  q('#a-conquest').classList.add('is-focus');
  face.onerror = () => { face.hidden = true; };
  hero.onchange = () => {
    suggested = null;
    ui.cb.onTitleHero(hero.value);
    showHero();
  };
  const sync = () => {
    hero.value = (!classic && suggested) || ui.cb.titleHero?.() || 'sniper';
    difficulty.value = ui.selectedDiff || 'normal';
    showHero();
  };
  let difficultyPicked = false;
  difficulty.onchange = () => {
    difficultyPicked = true;
    ui.selectedDiff = difficulty.value;
    teams.sync(hero.value, classic);
  };
  function open(scenarios = false) {
    const diff = difficulty.value;
    const restore = scenarios && !difficultyPicked && !ui._customInitialized;
    ui._playFromTitle();
    if (ui._lastScreen !== 'custom') return false;
    ui._chooseDifficulty((restore && ui.lastScenarioDifficulty()) || diff);
    return true;
  }
  function conquest(action, fromRooms = false) {
    if (!fromRooms && !open()) return;
    ui._localHostSetup = false;
    ui._customBattle = true;
    ui.selectedMode = 'campaign';
    ui.selectedLevel = CONQUEST_ID;
    if (!fromRooms) ui.preselectHero(hero.value);
    if (action === 'link') return ui.cb.onShareInvite?.();
    if (action === 'public') return ui.cb.onCustomCreate?.({
      name: 'Briarford · Conquest', mapId: CONQUEST_ID, mode: 'campaign', mapName: 'Conquest — Briarford',
      visibility: 'public', difficulty: ui.selectedDiff, maxPlayers: 4,
    });
    return ui.cb.onCustomPlay?.({level: CONQUEST_ID, mode:'campaign',
      localLineup:fromRooms ? fieldTeam([{k:ui.selectedHero}], ui.selectedDiff) : teams.lineup(hero.value, ui.selectedDiff)});
  }
  q('#a-conquest').onclick = () => conquest('local');
  q('#a-guided').onclick = () => {
    if (!open()) return;
    ui.preselectHero(hero.value);
    ui.cb.onCustomPlay?.({ level:CONQUEST_ID, mode:'campaign', guided:true,
      localLineup:teams.lineup(hero.value,'casual') });
  };
  q('#a-friends').onclick = () => conquest('link');
  q('#a-daily').onclick = () => ui.cb.onDailyOpen?.();
  q('#a-play').onclick = () => {
    if (open(true) && ui._customView === 'rooms') q('#cu-maps-view').click();
  };
  q('#a-solo').onclick = () => {
    if (!open()) return;
    const map = ui.selectLongSiege();
    if (map?.supportsSolo) ui.cb.onCustomPlay?.(map);
  };
  q('#a-bots').onclick = () => {
    if (!open() || !ui.selectLongSiege()) return;
    ui.openCastleBots();
  };
  q('#a-host').onclick = () => {
    if (open() && ui.selectLongSiege()?.supportsHosting) q('#cu-invite').click();
  };

  const dialog = q('#a-join-dialog'), link = q('#a-link');
  q('#a-join').onclick = () => {
    link.value = '';
    q('#a-link-error').textContent = '';
    dialog.showModal();
  };
  q('#a-join-close').onclick = () => dialog.close();
  q('#a-open-conquest').onclick = () => {
    const needsName = ui._signedIn && !q('#a-username-form').classList.contains('hidden');
    if (!ui._signedIn || needsName) {
      if (classic) choose(false);
      const login = !q('#a-google').classList.contains('hidden');
      const error = q('#a-link-error');
      error.textContent = needsName ? 'Choose a username before hosting a public match.'
        : login ? 'Sign in to host a public match. You can send a private invite as a guest.'
        : 'Public matches need an account. Sign-in is unavailable here, but private invites still work.';
      const next = document.createElement('button');
      next.type = 'button';
      next.textContent = login || needsName ? 'Open Account' : 'Invite friends';
      next.onclick = () => {
        dialog.close();
        if (!login && !needsName) return conquest('link');
        q('#account-card').classList.remove('hidden');
        q(needsName ? '#a-username' : '#a-google').focus();
      };
      error.append(next);
      next.focus();
      return;
    }
    dialog.close();
    conquest('public');
  };
  q('#a-public').onclick = () => {
    dialog.close();
    if (open()) {
      ui.preselectHero(hero.value);
      if (!classic) ui._playBriarfordFromRooms = () => conquest('local',true);
      q('#cu-rooms-view').click();
    }
  };
  q('#a-join-form').onsubmit = event => {
    event.preventDefault();
    const target = customInviteTarget(link.value, location.origin);
    if (target) location.assign(target);
    else if (/^[A-Za-z0-9]{6}$/.test(link.value.trim())) {
      if (!ui._signedIn) {
        q('#a-link-error').textContent = 'This is an account room. Sign in first, or ask your friend for an invite link.';
        return;
      }
      dialog.close();
      if (open()) ui.cb.onJoinCode?.(link.value.trim().toUpperCase());
    } else {
      q('#a-link-error').textContent = 'Paste an invite link, a 10-character invite or a 6-character room code.';
      link.focus();
    }
  };
  return sync;
}
