// The building panel's content, pure so a test can read what a player sees.
//
// Clicking a plot, a building or a founding flag opens this panel: its name,
// level and health, and the orders it accepts. Orders work from anywhere on
// the map — the panel is the verb, not the walk — so the only gate is the
// purse (and the plot's own state, which the caller has already resolved into
// `offers`). Nothing here touches the simulation; the panel describes it.
import { hudGlyph } from './battle-hud-art.js';
import { constructionPercent, constructionTimeLeft, plotGlyph } from './plot-presentation.js';
import { CLAIM_SECONDS, KEEP_PRICE } from './claim.js';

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
  const time = `${(offer.time || 0).toFixed(1)}s`;
  return { disabled: false, note: offer.crewUpgrade ? `Crew · ${time} on site` : time, title: '' };
}

export const BUILD_VERBS = Object.freeze({ build: 'Build', upgrade: 'Upgrade', repair: 'Repair', rebuild: 'Rebuild' });

function offerHtml(card, offer, index, keys) {
  const verb = BUILD_VERBS[offer.mode];
  const label = card.tileCount > 1 ? `${verb} whole section`
    : offer.mode === 'build' ? `Build <span>${esc(offer.label)}</span>`
      : offer.mode === 'upgrade' ? `Upgrade to <span>${esc(offer.label)}</span>` : esc(offer.label);
  const state = offerState(card, offer);
  const hotkey = index === 0 ? keys.confirm : index === 1 ? keys.alt : '';
  const attrs = [state.disabled ? 'disabled' : '', state.title ? `title="${esc(state.title)}"` : ''].filter(Boolean).join(' ');
  return `<button type="button" data-build-choice="${esc(offer.branch || offer.key)}" data-plot="${card.plotId}"${attrs ? ` ${attrs}` : ''}>
          ${hudGlyph(offer.mode === 'repair' ? 'maintain' : plotGlyph(card.plotKind))}
          <b>${label}</b>
          <small>${state.disabled ? '' : `${Math.ceil(offer.cost)} gold · `}${esc(state.note)}${hotkey ? `<span class="bc-key"> · ${esc(hotkey)}</span>` : ''}</small>
          ${offer.workforce ? `<small data-builder-capacity>${offer.workforce.workers} builders · +${Math.round((offer.workforce.rate - 1) * 100)}% work rate</small>` : ''}
          <em>${esc(offer.blurb || '')}</em>
        </button>`;
}

function workHtml(card, keys) {
  const work = card.work;
  const progress = constructionPercent(work);
  const verb = work.mode === 'repair' ? 'Repairing' : work.mode === 'rebuild' ? 'Rebuilding' : work.mode === 'upgrade' ? 'Upgrading' : 'Building';
  const title = card.workStatus || verb;
  const timing = card.workStatus ? ' hidden' : '';
  return `<div class="bc-work">
          <p>${esc(title)}<span${timing}> · <span data-build-time>${esc(constructionTimeLeft(work, card.workRate))}</span> left</span></p>
          <div class="build-progress" role="progressbar" aria-label="${esc(title)}" aria-valuenow="${progress}"><span style="width:${progress}%"></span></div>
          <small>${Math.ceil(work.cost)} gold paid</small>
        </div>
        ${card.canCancel ? `<button type="button" data-build-cancel data-plot="${card.plotId}"><b>Cancel<span class="bc-key"> · ${esc(keys.cancel || 'N')}</span></b><small>Full refund</small></button>` : ''}`;
}

// The claim button. Founding is the one order that needs the hero on the
// ground, so `card.claim` (claimState) says whether this hero is near the flag
// and can pay. Far away, the button sends the hero riding and presses the
// claim on arrival; on the ground without the gold, it is disabled and says so.
function siteHtml(card) {
  const c = card.claim || { near: true, afford: true, price: KEEP_PRICE, seconds: CLAIM_SECONDS, progress: 0, rival: false };
  const price = Math.ceil(c.price);
  const disabled = c.near && !c.afford ? ' disabled' : '';
  const title = c.near && !c.afford ? `Need ${price} gold` : '';
  if (c.seconds === 0) {
    return `<p>${esc(card.blurb || '')}</p>
        <button type="button" data-build-found data-site="${card.siteIndex}"${disabled}${title ? ` title="${esc(title)}"` : ''}>
          ${hudGlyph('rally')}
          <b>${c.near ? 'Claim' : 'Ride to the flag'}</b>
          <small>${c.near && !c.afford ? `Need ${price} gold` : `Claim to build your Keep · ${price} gold`}</small>
        </button>`;
  }
  const claiming = c.progress > 0;
  const note = claiming
    ? `Claiming · ${Math.max(0, c.seconds * (1 - c.progress)).toFixed(1)}s · hold your ground`
    : !c.near ? `Ride to the flag and claim it · ${price} gold`
      : !c.afford ? `Need ${price} gold`
        : `Stand here ${c.seconds}s · ${price} gold${c.rival ? ' · a rival is claiming too!' : ''}`;
  return `<p>${esc(card.blurb || '')}</p>
        <button type="button" data-build-found data-site="${card.siteIndex}"${disabled}${title ? ` title="${esc(title)}"` : ''}>
          ${hudGlyph('rally')}
          <b>${claiming ? 'Claiming…' : c.near ? 'Claim the town' : 'Ride there and claim'}</b>
          <small>${note} · ${esc(card.keys?.found || 'B')}</small>
          <em>${c.near ? 'First hero on the ground owns it' : 'The claim starts when your hero arrives'} — the Keep rises when the claim settles.</em>
        </button>`;
}

// The whole panel. `card.keys` carries the live key labels; `card.gold` is
// the purse; `card.hp/maxHp` the health of what stands on the plot.
export function buildCardHtml(card) {
  if (!card) return '';
  const keys = card.keys || {};
  const hp = card.maxHp > 0
    ? ` · ${Math.max(0, Math.ceil(card.hp))} / ${Math.ceil(card.maxHp)} HP`
    : '';
  let body;
  if (card.kind === 'site') body = siteHtml(card);
  else if (card.work) body = workHtml(card, keys);
  else if (!card.offers?.length) body = '<p>Nothing further to build here.</p>';
  else body = card.offers.map((offer, index) => offerHtml(card, offer, index, keys)).join('');
  if (card.breach > 0) {
    body = `<p>Breached · ${card.breach} missing ${card.breach === 1 ? 'tile' : 'tiles'}</p>${body}`;
  }
  if (typeof card.gateOpen === 'boolean') {
    const gateState = card.gateOpen ? 'Gate open' : card.gateAdmitsAllies ? 'Gate defended · allies can pass' : 'Gate closed';
    body += `<button type="button" data-toggle-gate="${card.plotId}" data-open="${!card.gateOpen}"><b>${card.gateOpen ? 'Close gate' : 'Open gate'}</b><small>${gateState}</small></button>`;
  }
  if (card.muster) {
    const { names, every, sortie } = card.muster;
    body = `<p>Musters ${esc(names.join(' + '))} every ${Math.round(every)}s.${sortie ? ' Strike sorties launch under Push Lanes.' : ''}</p>${body}`;
  }
  const icon = hudGlyph(card.kind === 'site' ? 'rally' : plotGlyph(card.plotKind));
  // Keep the close action next to the title and use the full row for orders.
  return `<div class="bc-head"><header><b class="build-title">${icon}<span>${esc(card.title)}</span></b><small>${esc(levelLabel(card))}${card.tileCount > 1 ? ` · ${card.tileCount} tiles` : ''}${hp}</small></header>
      ${hp ? `<div class="inspect-health"><span style="width:${Math.max(0, Math.min(100, (card.hp / card.maxHp) * 100))}%"></span></div>` : ''}</div>
    <div class="bc-body">${body}</div>
    <button type="button" class="build-close bc-close" data-build-close title="Close · Esc" aria-label="Close building orders">×</button>`;
}
