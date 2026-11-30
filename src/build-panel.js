// The building panel's content, pure so a test can read what a player sees.
//
// Clicking a plot, a building or a founding flag opens this panel: its name,
// level and health, and the orders it accepts. Orders work from anywhere on
// the map — the panel is the verb, not the walk — so the only gate is the
// purse (and the plot's own state, which the caller has already resolved into
// `offers`). Nothing here touches the simulation; the panel describes it.
import { PLOT_KINDS } from './config.js';

const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
));

// "Foundation" for an empty plot, "Level N" once something stands on it.
export function levelLabel(card) {
  if (card.kind === 'site') return 'Founding site';
  return card.tier > 0 ? `Level ${card.tier}` : 'Foundation';
}

// One order button, gated by gold alone.
export function offerState(card, offer) {
  const cost = Math.ceil(offer.cost);
  if (card.gold + 1e-6 < offer.cost) return { disabled: true, note: `Need ${cost} gold`, title: `Need ${cost} gold` };
  return { disabled: false, note: `${(offer.time || 0).toFixed(1)}s`, title: '' };
}

function offerHtml(card, offer, index, keys) {
  const state = offerState(card, offer);
  const hotkey = index === 0 ? keys.confirm : index === 1 ? keys.alt : '';
  const attrs = [state.disabled ? 'disabled' : '', state.title ? `title="${esc(state.title)}"` : ''].filter(Boolean).join(' ');
  return `<button type="button" data-build-choice="${esc(offer.branch || offer.key)}" data-plot="${card.plotId}"${attrs ? ` ${attrs}` : ''}>
          <span>${offer.icon || '🏗️'}</span>
          <b>${esc(offer.label)}</b>
          <small>${Math.ceil(offer.cost)} gold · ${esc(state.note)}${hotkey ? ` · ${esc(hotkey)}` : ''}</small>
          <em>${esc(offer.blurb || '')}</em>
        </button>`;
}

function workHtml(card, keys) {
  const work = card.work;
  const progress = Math.max(0, Math.min(1, 1 - work.left / Math.max(0.001, work.time)));
  const verb = work.mode === 'repair' ? 'Repairing' : work.mode === 'rebuild' ? 'Rebuilding' : work.mode === 'upgrade' ? 'Upgrading' : 'Building';
  const note = work.mode === 'upgrade' || work.mode === 'repair'
    ? 'It keeps working until the timer ends.'
    : 'It becomes active when the timer ends.';
  return `<div class="build-progress"><span style="width:${Math.round(progress * 100)}%"></span></div>
        <p>${verb} · ${Math.max(0, Math.ceil(work.left))}s left · ${Math.ceil(work.cost)} gold paid. ${note}</p>
        ${card.canCancel ? `<button type="button" data-build-cancel data-plot="${card.plotId}">Cancel · ${esc(keys.cancel || 'N')} · refund</button>` : ''}`;
}

function siteHtml(card) {
  return `<p>${esc(card.blurb || '')}</p>
        <button type="button" data-build-found data-site="${card.siteIndex}">
          <span>🏳️</span>
          <b>Found the city here</b>
          <small>The Keep rises at once · ${esc(card.keys?.found || 'B')}</small>
          <em>Works from anywhere — no need to ride there first.</em>
        </button>`;
}

// The whole panel. `card.keys` carries the live key labels; `card.gold` is
// the purse; `card.hp/maxHp` the health of what stands on the plot.
export function buildCardHtml(card) {
  if (!card) return '';
  const keys = card.keys || {};
  const hp = card.maxHp > 0
    ? `<div class="inspect-health"><span style="width:${Math.max(0, Math.min(100, (card.hp / card.maxHp) * 100))}%"></span></div><b>${Math.max(0, Math.ceil(card.hp))} / ${Math.ceil(card.maxHp)} HP</b>`
    : '';
  let body;
  if (card.kind === 'site') body = siteHtml(card);
  else if (card.work) body = workHtml(card, keys);
  else if (!card.offers?.length) body = '<p>Nothing further to build here.</p>';
  else body = card.offers.map((offer, index) => offerHtml(card, offer, index, keys)).join('');
  const icon = card.icon || PLOT_KINDS[card.plotKind]?.icon || '';
  // Three parts so the command bar can lay them out sideways: what it is,
  // what it accepts, and the way out (Escape does the same).
  return `<div class="bc-head"><header><b>${icon} ${esc(card.title)}</b><small>${esc(levelLabel(card))}</small></header>${hp}</div>
    <div class="bc-body">${body}</div>
    <button type="button" class="build-close bc-close" data-build-close>Close · Esc</button>`;
}
