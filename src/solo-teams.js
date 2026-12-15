import { bannerName, battleRole, fieldTeam, paintCaptain } from './briarford.js';
import { stories } from './hero-stories.js';

// These are starting lineups on the same battlefield. No preset can add
// account power, extra seats or human players to a solo game.
export const clashes = [
  ['The broken bridge', ['sniper','turtle','sven','danny'],
    'Hold the crossing behind Pell. Save Windstep for the instant Nix reappears.'],
  ['The last orchard', ['rowan','corvin','kesh','vesper'],
    'Grow thorns inside the circle. Burst the patch under Kesh when Corvin dives in.'],
  ['Ice on the ford', ['iska','torren','alexander','john'],
    'Chill Osric before Torren charges. Freeze him again before he can Vault away.'],
  ['Oath of the ridge', ['axe','aaron','tynor','lina'],
    'Pull both enemies close to trigger Reversal. Turn toward Mira before she can cast again.'],
  ['The missing banner', ['nightshed','draco','tiger','scott'],
    'Split up when Zarek gathers a crowd. Heal Halvar’s scouts with Soulbloom to hold the post.'],
];

export function swapSeat(keys, position, pick) {
  const next = keys.slice();
  const other = next.indexOf(pick);
  if (other !== -1) next[other] = next[position];
  next[position] = pick;
  return next;
}

// The crossing is easier to learn with a front-line partner. On Normal
// the player can learn to answer Corvin's early dive. If you play him,
// Pell guards the opposing front while you learn to escape by feather.
const openings = {
  casual:[['turtle','draco'], ['sven','axe'], ['danny','corvin']],
  normal:[['draco','turtle'], ['sven','axe'], ['corvin','turtle']],
};

export function soloLineup(hero, difficulty, custom, practice = false) {
  const lineup = fieldTeam([{ k:hero }],difficulty);
  let picks;
  if (custom) picks = swapSeat(custom,0,hero);
  else if (!practice && Object.hasOwn(openings,difficulty)) {
    picks = [hero,...openings[difficulty].map(([lead,alt]) => hero === lead ? alt : lead)];
    // Torren can follow Corvin's dive or charge beside Aldren so they
    // both benefit from Stand Fast. Keep other modes and saved drafts.
    if (difficulty === 'normal' && (hero === 'corvin' || hero === 'sven')) picks[1] = 'torren';
  }
  return picks ? lineup.map((seat,i) => ({ ...seat, k:picks[i] })) : lineup;
}

// A first match teaches visible attacks and post control before asking
// the player to follow a stealth hero. Explicit team picks always win.
export function guidedLineup(hero, custom) {
  return soloLineup(hero, 'casual', custom || [
    hero, hero === 'turtle' ? 'scott' : 'turtle',
    hero === 'sven' ? 'axe' : 'sven', hero === 'draco' ? 'axe' : 'draco',
  ]);
}

const labels = ['You','Ally','Rival 1','Rival 2'];
const titleKey = 'briarford.solo-teams.v1';
function markup() {
  return `<header><div><small>BRIARFORD &nbsp; / &nbsp; SOLO CONQUEST</small>
    <h2 id="teams-title">Choose your teams</h2></div>
    <button type="button" id="teams-close">Cancel</button></header>
    <div class="teams-content">
      <div class="teams-config">
        <label for="teams-clash">Matchup</label>
        <select id="teams-clash">
          <option value="custom">Custom teams</option>
          <option value="default">Default teams</option>
        </select>
        <button type="button" id="teams-shuffle" title="Keep your hero and shuffle the other three">Shuffle bots</button>
      </div>
      <div id="teams-seats" role="group" aria-label="Choose a seat to change"></div>
      <p id="teams-plan" aria-live="polite"></p>
      <div id="teams-pool" role="group" aria-label="Select a hero"></div>
    </div>
    <footer><div id="teams-info" aria-live="polite"></div>
    <button type="button" id="teams-save">Use teams</button></footer>`;
}

export function bindSoloTeams(ui, roster, select) {
  const opener = ui.root.querySelector('#a-teams');
  const row = ui.root.querySelector('#a-solo-row');
  const names = Object.fromEntries(roster.map(([k,h]) => [k,bannerName(h)]));
  const keys = Object.keys(stories).filter(k => names[k]);
  const dialog = document.createElement('dialog');
  dialog.id = 'hero-teams';
  dialog.setAttribute('aria-labelledby','teams-title');
  dialog.innerHTML = markup();
  ui.root.append(dialog);
  const q = s => dialog.querySelector(s);
  const clash = q('#teams-clash');
  clashes.forEach(([title],i) => clash.add(new Option(title, String(i))));
  const thumb = (parent,k) => {
    const face = document.createElement('span');
    face.className = 'hero-medallion';
    face.setAttribute('aria-hidden','true');
    paintCaptain(face,k);
    parent.append(face);
  };
  let saved = null, draft, focus, automatic;
  try {
    const value = JSON.parse(localStorage.getItem(titleKey));
    if (Array.isArray(value) && value.length === 4 && new Set(value).size === 4 &&
      value.every(k => keys.includes(k))) saved = value;
  } catch { /* Local preferences can be blocked. */ }

  const difficulty = ui.root.querySelector('#a-difficulty');
  const lineup = (hero,level,practice) => soloLineup(hero,level,saved,practice);
  const current = () => lineup(select.value,difficulty.value).map(seat => seat.k);
  function sync(k,classic) {
    row.hidden = !!classic;
    if (classic || !k) return;
    const [,ally,a,b] = current();
    opener.setAttribute('aria-label','Solo teams. Ally ' + names[ally] + '. Rivals ' + names[a] + ' and ' + names[b]);
    opener.title = names[ally] + ' against ' + names[a] + ' and ' + names[b] + ' · Change teams';
  }

  const seats = labels.map((label,i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.seat = i;
    b.innerHTML = '<span class="hero-medallion"></span><small>' + label + '</small><b></b><span class="role"></span>';
    b.onclick = () => { focus = i; paint(); };
    q('#teams-seats').append(b);
    return b;
  });

  const pool = keys.map(k => {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.hero = k;
    b.title = names[k] + ' · ' + battleRole(k).role;
    thumb(b,k);
    const who = document.createElement('span');
    who.textContent = names[k].split(' ')[0];
    b.append(who);
    b.onclick = () => {
      if (draft[focus] === k) return;
      draft = swapSeat(draft,focus,k);
      automatic = false;
      paint();
    };
    q('#teams-pool').append(b);
    return b;
  });

  function paint() {
    const preset = clashes.findIndex(([,picks]) => picks.every((k,i)=>draft[i]===k));
    clash.value = automatic ? 'default' : preset < 0 ? 'custom' : String(preset);
    const plan = automatic && difficulty.value === 'normal' && draft[3] === 'corvin'
      ? 'Call ' + names[draft[1]].split(' ')[0] + ' to the crossing. Watch for Corvin’s dive and guard his return feather.'
      : automatic && difficulty.value === 'normal' && draft[0] === 'corvin'
        ? 'Follow Torren’s charge. Dive past Pell when he uses Last Stand and return to your feather.'
        : clashes[preset]?.[2];
    q('#teams-plan').textContent = plan ||
      'Select a seat, then pick a hero below. Choosing a hero already in play swaps the two seats.';
    for (const [i,b] of seats.entries()) {
      const k = draft[i];
      b.dataset.hero = k;
      b.setAttribute('aria-pressed',String(i===focus));
      b.querySelector('b').textContent = names[k].split(' ')[0];
      b.querySelector('.role').textContent = battleRole(k).role;
      paintCaptain(b.querySelector('.hero-medallion'), k);
    }
    for (const b of pool) {
      const i = draft.indexOf(b.dataset.hero);
      if (i >= 0) b.dataset.taken = labels[i];
      else delete b.dataset.taken;
      b.setAttribute('aria-pressed',String(i===focus));
      const action = i < 0 ? 'Pick' : i === focus ? 'Selected' : 'Swap with ' + labels[i];
      b.setAttribute('aria-label',b.title + '. ' + action);
    }
    const k = draft[focus];
    q('#teams-info').textContent = labels[focus] + ' · ' + names[k] + ' · ' + battleRole(k).role +
      ' — ' + battleRole(k).advice;
  }

  clash.onchange = () => {
    automatic = clash.value === 'default';
    if (automatic) draft = soloLineup(draft[0],difficulty.value).map(seat => seat.k);
    else if (clash.value !== 'custom') draft = clashes[Number(clash.value)][1].slice();
    focus = 0;
    paint();
  };
  q('#teams-shuffle').onclick = () => {
    const choices = keys.filter(k=>k!==draft[0] && !draft.includes(k));
    for (let i=1; i<4; i++) draft[i] = choices.splice(Math.floor(Math.random()*choices.length),1)[0];
    automatic = false;
    focus = 1;
    paint();
  };
  opener.onclick = () => {
    draft = current();
    focus = 1;
    automatic = !saved;
    paint();
    dialog.showModal();
    q('.teams-content').scrollTop = 0;
    seats[focus].focus({preventScroll:true});
  };
  q('#teams-close').onclick = () => dialog.close();
  q('#teams-save').onclick = () => {
    saved = automatic ? null : draft.slice();
    try {
      if (saved) localStorage.setItem(titleKey,JSON.stringify(saved));
      else localStorage.removeItem(titleKey);
    } catch { /* The current tab can still use its picks. */ }
    dialog.close();
    select.value = draft[0];
    select.dispatchEvent(new Event('change', { bubbles:true }));
  };
  return { sync, lineup, guided: hero => guidedLineup(hero, saved) };
}
