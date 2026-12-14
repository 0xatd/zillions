import { outpostBlock, outpostName, ownOutpost, refitWait, securePost, SPRING_RATE, REFIT_SECONDS } from './outposts.js';
import { CAPTURE_SECONDS } from './conquest.js';
import { SIDE_NAMES } from './briarford.js';
import { actionFor, bindKey, loadBinds } from './keybinds.js';

const set = (node, text) => { if (node.textContent !== text) node.textContent = text; };
const symbols = {
  camp: '<path fill="#d69247" d="M3 32 17 9l3 23zm34 0L23 9l-3 23z"/><path fill="#ffdf91" d="M5 32 20 10l15 22-14-15-1 15-2-15-7 15Z"/><path d="M20 12V2l12 3-12 4M2 33h36M12 8l17 24M28 8 10 32" fill="none" stroke="#ffe4aa" stroke-width="1.5"/>',
  spring: '<path fill="#237e94" stroke="#77eed7" d="M20 3Q4 23 20 22 35 22 20 3Z"/><path stroke="#d4fff4" stroke-width="2" fill="none" d="M17 17q-1-2 2-6M4 23q16 6 32 0-5 12-32 0zm16 6v5m-9 1h18M7 19Q5 9 13 16m20 3q2-10-6-3"/>',
};
const glyph = kind => '<svg aria-hidden="true" viewBox="0 0 40 40">' + symbols[kind] + '</svg>';

export function outpostMenu(ui, trigger, closeOrders) {
  const menu = document.createElement('dialog');
  menu.id = 'outpost-menu';
  menu.setAttribute('aria-labelledby','outpost-heading');
  menu.innerHTML = `<header><h2 id="outpost-heading">Outposts</h2><button type="button" class="close" aria-label="Close outposts">×</button></header>
    <p>Each captain can build at one post for free. Lose the post and the building falls.</p>
    <div class="plans">
      <div>${glyph('camp')}<b>Ranger camp</b><span>One extra scout joins each new wave.</span></div>
      <div>${glyph('spring')}<b>Spring</b><span>Recover ${SPRING_RATE * 100}% health and mana each second inside the ring after 3s without damage.</span></div>
    </div>
    <section></section>
    <p class="outpost-note" role="status"></p>`;
  const close = menu.querySelector('.close');
  const note = menu.querySelector('.outpost-note');
  const slot = trigger.querySelector('span');
  let game, seat;
  const dismiss = () => { if (menu.open) menu.close(); };
  close.onclick = dismiss;
  menu.onclick = e => {
    if (e.target !== menu) return;
    const box = menu.getBoundingClientRect();
    if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom) dismiss();
  };
  const rows = [1,0,2].map(site => {
    const row = document.createElement('div');
    row.innerHTML = '<div><b></b><span></span></div>';
    const choices = ['camp','spring'].map(kind => {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.site = String(site);
      button.dataset.kind = kind;
      button.innerHTML = '<b>' + (kind === 'camp' ? 'Rangers' : 'Spring') + '</b><span></span>';
      button.onclick = () => {
        if (!menu.open || button.disabled || outpostBlock(game, seat, site, kind)) return;
        dismiss();
        ui.cb.onOutpost(site,kind);
      };
      row.append(button);
      return { button, kind, hint: button.querySelector('span') };
    });
    menu.querySelector('section').append(row);
    return { site, row, label:row.querySelector('b'), detail:row.querySelector('span'), choices };
  });
  ui.root.append(menu);

  function refresh() {
    const current = ownOutpost(game,seat), wait = refitWait(game,current);
    const side = game.castleRelations.sides[seat];
    let free = 0;
    for (const { site, row, label, detail, choices } of rows) {
      const post = game.conquest.sites[site];
      const ours = post.owner === side;
      const building = post.outpost;
      const name = outpostName(building?.kind);
      row.dataset.state = ours ? 'ours' : post.owner == null ? 'neutral' : 'enemy';
      const owner = !ours ? (post.owner == null ? 'Neutral' : SIDE_NAMES[post.owner])
        : building ? (current === post ? 'Yours' : 'Ally') : 'Held';
      const status = post.contested ? 'Contested' : post.claimant != null
        ? SIDE_NAMES[post.claimant] + ' in ' + Math.ceil(CAPTURE_SECONDS - post.progress) + 's'
        : name || (ours ? 'Wave in ' + Math.ceil(post.waveT) + 's' : '');
      set(label,post.name);
      set(detail, owner + (status ? ' · ' + status : ''));
      if (ours && !building && securePost(post)) free++;
      for (const { button, kind, hint } of choices) {
        const block = outpostBlock(game,seat,site,kind);
        // A rival entering the ring can disable a focused purchase. Keep
        // focus in the dialog without arming a different building instead.
        if (block && document.activeElement === button) close.focus({ preventScroll:true });
        button.disabled = !!block;
        const action = block || (!current ? 'Build' : current === post ? 'Replace' : 'Move here');
        set(hint, action);
        button.classList.toggle('chosen', building?.kind === kind);
        const caption = post.name + ' · ' + outpostName(kind) + ' · ' + action;
        if (button.getAttribute('aria-label') !== caption) button.setAttribute('aria-label',caption);
      }
    }
    set(note, current ? (wait ? 'Move or replace your ' + outpostName(current.outpost.kind) + ' in ' + wait + 's.'
      : 'Moving your building removes it from ' + current.name + '.')
      : free ? 'Choose a building. You can move or replace it after ' + REFIT_SECONDS + 's.'
      : 'Capture a post and clear the ring to build.');
  }

  function navigate(direction) {
    const buttons = [...menu.querySelectorAll('button:enabled')];
    const at = buttons.indexOf(document.activeElement);
    buttons[(at + direction + buttons.length) % buttons.length]?.focus();
  }
  menu.onkeydown = event => {
    const action = actionFor(ui._binds || loadBinds(), bindKey(event), 'battle');
    if (action === 'outposts') {
      event.preventDefault();
      event.stopPropagation();
      if (!event.repeat) dismiss();
    }
    if (['camera_up','camera_down','camera_left','camera_right'].includes(action)) {
      event.preventDefault();
      navigate(['camera_up','camera_left'].includes(action) ? -1 : 1);
    }
  };
  function show() {
    if (!game || trigger.disabled || trigger.hidden || menu.open || document.querySelector('dialog[open]')) return;
    closeOrders();
    refresh();
    menu.showModal();
    (menu.querySelector('section button:enabled') || close).focus({ preventScroll:true });
  }
  trigger.onclick = event => {
    // showModal remembers the active element. Restore keyboard focus only
    // for keyboard activation so Space after a click follows the hero.
    if (event.detail) trigger.blur();
    show();
  };
  function update(g, player, controlling, active) {
    if (game !== g || seat !== player || !active || !controlling) dismiss();
    game = g;
    seat = player;
    trigger.hidden = !controlling;
    trigger.disabled = !active || !controlling;
    if (!controlling) return;
    const current = ownOutpost(game,seat);
    const ready = !current && game.conquest.sites.some(post => !post.outpost && post.owner === (seat >> 1) && securePost(post));
    trigger.classList.toggle('available',ready);
    const label = ui._keyLabel('outposts');
    set(slot, ready ? 'Build' : current ? current.outpost.kind === 'camp' ? 'Rangers' : 'Spring' : label);
    const title = 'Outposts · ' + label + ' · ' + (current ? current.name + ' · ' + outpostName(current.outpost.kind)
      : ready ? 'Build at a held post' : 'Capture a post to build');
    if (trigger.title !== title) trigger.title = title;
    if (menu.open) refresh();
  }
  return { menu, show, update, navigate, dismiss };
}
