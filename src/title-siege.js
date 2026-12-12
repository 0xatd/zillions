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
  q('#a-solo').classList.add('is-focus');
  for (const [key, h] of roster) hero.add(new Option(h.name, key));
  const showHero = () => {
    const [key, h] = roster.find(([key]) => key === hero.value);
    face.hidden = false;
    face.src = portraits[key];
    q('#a-role').textContent = h.tagline;
  };
  face.onerror = () => { face.hidden = true; };
  hero.onchange = () => {
    ui.cb.onTitleHero(hero.value);
    showHero();
  };
  const sync = () => {
    hero.value = ui.cb.titleHero?.() || 'sniper';
    difficulty.value = ui.selectedDiff || 'normal';
    showHero();
  };
  difficulty.onchange = () => { ui.selectedDiff = difficulty.value; };
  function open() {
    const diff = difficulty.value;
    ui._playFromTitle();
    if (ui._lastScreen !== 'custom') return false;
    ui._chooseDifficulty(diff);
    return true;
  }
  q('#a-play').onclick = () => {
    if (open() && ui._customView === 'rooms') q('#cu-maps-view').click();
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
  q('#a-public').onclick = () => {
    dialog.close();
    if (open()) q('#cu-rooms-view').click();
  };
  q('#a-join-form').onsubmit = event => {
    event.preventDefault();
    const target = customInviteTarget(link.value, location.origin);
    if (target) location.assign(target);
    else {
      q('#a-link-error').textContent = 'Paste a Custom Games invite link or its 10-character code.';
      link.focus();
    }
  };
  return sync;
}
