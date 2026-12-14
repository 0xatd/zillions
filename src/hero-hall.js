import { bannerHero, battleRole, captainUrl, paintCaptain } from './briarford.js';
import { hasSalute } from './hero-preview.js';
import { bindBattleFilm } from './hero-film.js';
import { drillSteps } from './hero-combos.js';
import { stories, roles } from './hero-stories.js';
import { SPELL_UPGRADE_KEYS } from './hero-spells.js';
import { currentStrength } from './spell-growth.js';
import { abilityRequiredLevel, heroAbilityEntries } from './hero-abilities.js';
import { spellHelp, spellStateForBar } from './spell-bar.js';
import { spellEmblem } from './spell-emblems.js';
import { abilityKeyLabel, loadBinds } from './keybinds.js';

// Read each attainable rank using the battle HUD's real upgrade keys.
function rankPreview(def, entry, rank) {
  const { ability:a, slot } = entry;
  // Passive perks without an explicit gate still cost one point per
  // upgrade. The first point arrives at level two.
  const level = Math.max(rank+1, abilityRequiredLevel(a,rank));
  const key = def.legacyUpgrades && slot === 0 ? 'ult' : SPELL_UPGRADE_KEYS[slot];
  const hero = { def, key:def.key, level, upgrades:{ [key]:rank } };
  const state = spellStateForBar(hero,entry);
  const help = spellHelp(hero,entry,{ ...state, counter:null });
  const extra = currentStrength(hero,entry,Infinity).slice(2);
  if (a.radius && a.spell !== 'fan') extra.push((a.spell === 'wave' ? 'Width ' : 'Radius ') +
    +(a.radius * (a.spell === 'wave' ? 2 : 1)).toFixed(2));
  if (a.spell === 'pulse') extra.push(a.duration / a.interval + ' pulses');
  if (typeof a.duration === 'number' && ['ward','zone','curse','reinforce'].includes(a.spell)) {
    extra.push('Duration ' + a.duration + 's');
  }
  if (typeof a.slow === 'number') extra.push('Slow ' + Math.round(100 * (1-a.slow)) + '%');
  const facts = [help.type, 'Level ' + level, help.facts, ...extra].filter(Boolean).join(' · ');
  return { level, facts };
}

export function hallSpells(def) {
  return heroAbilityEntries(def).map(entry => {
    const count = entry.ability.rankLevels?.length || (def.legacyUpgrades && entry.ability.passive ? 4 : 1);
    const ranks = Array.from({length:count}, (_,i) => rankPreview(def, entry, i));
    return { ...entry, facts:ranks[0].facts, ranks };
  });
}

export function auraGuide(def) {
  const aura = def.aura;
  if (!aura) return '';
  const percent = n => Math.round(n*100) + '%';
  let effect = aura.desc;
  if (aura.slow) effect = 'Slows guards and rival soldiers by ' + percent(1-aura.slow) + '.';
  if (aura.armor) effect = 'Grants nearby allies ' + percent(aura.armor) + ' armor.';
  if (aura.crit) effect = 'Grants nearby allies ' + percent(aura.crit) + ' extra critical chance.';
  if (aura.drain) effect = 'Drains ' + aura.drain + ' HP per second from guards and rival soldiers. Heals for '
    + percent(aura.leech) + ' of the damage from up to three enemies. Pauses during The Weave.';
  return aura.name + ' · Radius ' + aura.radius + ' · ' + effect;
}

function rankNotes(def, entry) {
  if (!def.legacyUpgrades) return '';
  if (entry.ability.passive) return 'Improves with ' + def.passives[1].name + '.';
  if (entry.slot === 2) return 'Improves with ' + def.ability.name + ' as you level up.';
  if (entry.slot === 0) return 'Also improves ' + def.abilities[2].name + ' at levels 6, 8 and 10.';
  return '';
}

function hallMarkup() {
  return `<div class="hall-header">
    <h2 id="hall-heading">Hall of Heroes</h2>
    <button type="button" id="hall-copy" aria-live="polite">Copy link</button>
    <input id="hall-link" hidden readonly aria-label="Hero link for sharing">
    <button type="button" id="hall-close" aria-label="Close hero hall" autofocus>×</button>
  </div>
  <div class="hall-body">
    <section class="hall-company" aria-label="Roster">
      <select id="hall-filter" aria-label="Filter by role"></select>
      <div id="hall-roster"></div>
    </section>
    <section class="hall-preview" aria-label="Hero model">
      <div id="hall-stage" tabindex="0" aria-label="Drag or press left or right to turn"></div>
      <button type="button" id="hall-audio" aria-pressed="false" aria-label="Preview sound">Sound off</button>
      <button type="button" id="hall-watch" hidden aria-haspopup="dialog"><span aria-hidden="true">▶</span> In battle</button>
      <div id="hall-poses" role="group" aria-label="Animation">
        <button type="button" data-pose="idle" aria-pressed="true">Idle</button>
        <button type="button" data-pose="run">Run</button>
        <button type="button" data-pose="attack">Attack</button>
        <button type="button" data-pose="triumph" hidden>Victory</button>
      </div>
    </section>
    <section id="hall-entry" aria-label="Hero details">
      <div class="hall-intro">
        <span id="hall-role"></span>
        <h3 id="hall-name" aria-live="polite"></h3>
        <div id="hall-stats"></div>
      </div>
      <div id="hall-spells" role="group" aria-label="Preview an ability"></div>
      <div id="hall-ability" aria-live="polite">
        <div class="hall-title"><h4></h4><div id="hall-ranks" role="group" aria-label="Preview rank"></div></div>
        <p></p><small></small>
      </div>
      <div class="hall-guide">
        <div id="hall-tabs" role="group" aria-label="Read about this hero">
          <button type="button" data-tab="story" aria-pressed="true">Story</button>
          <button type="button" data-tab="play">How to play</button>
          <button type="button" data-tab="counter">Counterplay</button>
        </div>
        <p id="hall-text"></p>
      </div>
    </section>
  </div>
  <footer class="hall-footer">
    <small id="hall-practice-note">Level 4 vs Casual bots. Move or cast to begin. No results recorded.</small>
    <button type="button" id="hall-practice" aria-describedby="hall-practice-note">Practice</button>
    <button type="button" id="hall-pick"></button>
  </footer>`;
}

function portrait(hero, choose, labeled) {
  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.hero = hero.key;
  button.title = hero.name + ' · ' + battleRole(hero.key).role;
  button.setAttribute('aria-label', button.title);
  const image = document.createElement('span');
  image.className = 'hero-medallion';
  paintCaptain(image, hero.key);
  button.append(image);
  if (labeled) button.append(hero.name.split(' ')[0]);
  button.onclick = () => choose(hero.key);
  return button;
}

function mark(parent, key, value) {
  for (const el of parent.querySelectorAll('button')) {
    el.setAttribute('aria-pressed', String(el.dataset[key] === value));
  }
}

export function bindHeroHall(ui, roster, choose, practice) {
  const q = selector => ui.root.querySelector(selector);
  const heroes = new Map(roster.map(([key, hero]) => [key, bannerHero(hero)]));
  const order = Object.keys(stories).filter(key => heroes.has(key));
  const portraits = q('#a-portraits');
  const dialog = document.createElement('dialog');
  dialog.id = 'hero-hall';
  dialog.setAttribute('aria-labelledby', 'hall-heading');
  dialog.innerHTML = hallMarkup();
  ui.root.append(dialog);
  const list = q('#hall-roster'), filter = q('#hall-filter'), poses = q('#hall-poses');
  const spells = q('#hall-spells'), stage = q('#hall-stage');
  let current, tab = 'story', room = false, viewer, audible = false;
  const film = bindBattleFilm(dialog, hidden => viewer?.suspend(hidden));
  const listen = q('#hall-audio');
  function sound(on) {
    audible = !!viewer?.sound(on);
    listen.textContent = audible ? 'Sound on' : 'Sound off';
    listen.setAttribute('aria-pressed', String(audible));
  }
  listen.onclick = () => {
    sound(!audible);
    if (audible) spells.querySelector('[aria-pressed=true]')?.click();
  };
  filter.add(new Option('All heroes (' + order.length + ')', ''));
  for (const role of roles) filter.add(new Option(role, role));
  for (const key of order) {
    portraits.append(portrait(heroes.get(key), choose, false));
    list.append(portrait(heroes.get(key), inspect, true));
  }
  function updateFilter() {
    for (const b of list.children) {
      b.hidden = !!filter.value && stories[b.dataset.hero].group !== filter.value;
    }
    if (filter.value && stories[current].group !== filter.value) {
      inspect(list.querySelector('button:not([hidden])').dataset.hero);
    }
  }
  filter.onchange = updateFilter;

  function read(which) {
    tab = which;
    mark(q('#hall-tabs'), 'tab', tab);
    const text = q('#hall-text');
    text.textContent = stories[current][tab];
    if (tab === 'play') {
      const drill = document.createElement('strong');
      drill.textContent = 'Practice combo · ' + drillSteps(heroes.get(current), loadBinds())
        .map(step => step.label).join(' → ');
      text.prepend(drill);
      const aura = auraGuide(heroes.get(current));
      if (aura) {
        const bonus = document.createElement('span');
        bonus.textContent = aura;
        text.append(bonus);
      }
    }
  }
  for (const button of q('#hall-tabs').children) button.onclick = () => {
    read(button.dataset.tab);
    const entry = q('#hall-entry');
    if (entry.scrollHeight > entry.clientHeight) entry.scrollTop = entry.scrollHeight;
  };
  function pose(name, spell) {
    mark(poses, 'pose', name);
    viewer?.play(name, spell);
  }
  for (const button of poses.children) button.onclick = () => pose(button.dataset.pose);

  const copy = q('#hall-copy'), link = q('#hall-link');
  copy.onclick = async () => {
    const url = link.value;
    try {
      await navigator.clipboard.writeText(url);
      if (link.value === url) copy.textContent = 'Copied';
    } catch {
      if (!dialog.open || link.value !== url) return;
      copy.hidden = true;
      link.hidden = false;
      link.select();
    }
  };
  link.onfocus = () => link.select();
  function inspect(key) {
    const hero = heroes.get(key), info = stories[key], binds = loadBinds();
    current = key;
    copy.hidden = false;
    copy.textContent = 'Copy link';
    copy.title = 'Copy a link to ' + hero.name + ' on the Conquest menu. Use Invite friends to share a match.';
    link.hidden = true;
    link.value = captainUrl(location.origin,hero);
    q('#hall-entry').scrollTop = 0;
    film.select(hero, () => audible, () => viewer?.volume ?? 1);
    mark(list, 'hero', key);
    q('#hall-role').textContent = info.group + '  /  ' + battleRole(key).role;
    q('#hall-name').textContent = hero.name;
    q('#hall-pick').textContent = 'Choose ' + hero.name.split(' ')[0];
    q('#hall-stats').textContent = [hero.hp + ' HP', hero.range + ' range',
      ['Easy', 'Intermediate', 'Advanced'][info.difficulty - 1]].join(' · ');
    read(tab);
    viewer?.dispose();
    viewer = ui.cb.onHeroStage?.(stage, hero);
    poses.hidden = !viewer;
    poses.querySelector('[data-pose="triumph"]').hidden = !hasSalute(key);
    listen.hidden = !viewer || viewer.muted;
    sound(audible);
    if (!viewer) {
      const face = document.createElement('div');
      face.className = 'hero-medallion';
      paintCaptain(face, key);
      stage.replaceChildren(face);
    }
    pose('idle');
    spells.replaceChildren();
    function show(entry, animate) {
      const a = entry.ability;
      mark(spells, 'spell', a.key);
      q('#hall-ability h4').textContent = a.name;
      q('#hall-ability p').textContent = a.desc;
      const controls = q('#hall-ranks');
      const note = rankNotes(hero, entry);
      function readRank(i) {
        mark(controls, 'rank', String(i));
        q('#hall-ability small').textContent = [entry.ranks[i].facts,note].filter(Boolean).join(' · ');
      }
      controls.hidden = entry.ranks.length < 2;
      controls.replaceChildren(...entry.ranks.map((rank,i) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.dataset.rank = String(i);
        btn.title = 'Preview rank ' + (i+1);
        btn.setAttribute('aria-label', btn.title);
        btn.textContent = ['I','II','III','IV'][i];
        btn.onclick = () => readRank(i);
        return btn;
      }));
      readRank(0);
      if (animate) pose(a.passive ? 'attack' : 'cast', a.key);
    }
    const entries = hallSpells(hero);
    for (const entry of entries) {
      const a = entry.ability;
      const btn = document.createElement('button');
      const art = spellEmblem(key, a.key);
      btn.className = 'hall-spell';
      btn.dataset.tone = art.tone;
      btn.dataset.spell = a.key;
      btn.type = 'button';
      btn.setAttribute('aria-label', a.name);
      btn.title = a.name;
      btn.innerHTML = '<span class="spell-picture">' + art.svg + '</span><kbd></kbd>';
      btn.lastChild.textContent = a.passive ? 'Auto' : abilityKeyLabel(binds, entry.position);
      btn.onclick = () => show(entry, true);
      spells.append(btn);
    }
    show(entries[0], false);
  }
  function open(key, inRoom) {
    room = inRoom;
    q('#hall-practice').hidden = q('#hall-practice-note').hidden = !!inRoom;
    tab = 'story';
    filter.value = '';
    dialog.showModal();
    inspect(heroes.has(key) ? key : order[0]);
    updateFilter();
    list.querySelector('[aria-pressed=true]')?.scrollIntoView({ block:'nearest', inline:'nearest' });
    q('.hall-body').scrollTop = 0;
  }
  ui.openPracticeHall = key => open(key, false);
  ui.openRoomHall = () => open(ui.selectedHero, true);
  const release = () => {
    film.close();
    viewer?.dispose();
    viewer = null;
    audible = false;
  };
  ui.closeHeroHall = () => {
    if (!dialog.open) return;
    release();
    dialog.close();
  };
  dialog.onclose = () => { if (!dialog.open) release(); };
  q('#hall-close').onclick = ui.closeHeroHall;
  q('#a-roster').onclick = q('#a-explore').onclick = () => open(q('#a-hero').value, false);
  q('#hall-practice').onclick = () => {
    if (room) return;
    ui.closeHeroHall();
    practice(current);
  };
  q('#hall-pick').onclick = () => {
    ui.closeHeroHall();
    if (room) q('#herorow .herocard[data-key="' + current + '"]')?.click();
    else choose(current);
  };
  return {
    sync(key, classic) {
      q('#a-company').hidden = classic;
      mark(portraits, 'hero', key);
    },
  };
}
