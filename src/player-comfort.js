// Mute lasts for this tab. Block also hides invitations and future lobby
// messages on this device. Guest seats have no persistent identity.
const storageKey = 'zillions:chat-blocks';
const muted = new Set();
const authors = new WeakMap();
let blocks;
function blocked() {
  if (blocks) return blocks;
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || '[]');
    blocks = new Set(saved.filter(id => typeof id === 'string'));
  } catch { blocks = new Set(); }
  return blocks;
}
export const hiddenPlayer = id => !!id && (muted.has(id) || blocked().has(id));
export const hiddenCount = () => new Set([...muted, ...blocked()]).size;

export function hidePlayer(id, remember) {
  if (!id) return false;
  muted.add(id);
  if (!remember) return true;
  blocked().add(id);
  try { localStorage.setItem(storageKey, JSON.stringify([...blocks])); return true; }
  catch { return false; }
}

export function restorePlayers() {
  try { localStorage.removeItem(storageKey); }
  catch { if (blocked().size) return false; }
  muted.clear();
  blocked().clear();
  return true;
}

export function chatSender(m) {
  if (typeof m.user_id === 'string') return m.user_id;
  if (Number.isInteger(m.sender) && m.sender >= 0 && m.sender < 4) return 'seat-' + m.sender;
  return '';
}

export function chatName(name, seat) {
  const label = typeof name === 'string' ? name.trim().slice(0,24) : '';
  return label && !label.includes('@') ? label : 'Player ' + (seat+1);
}

// The guest only supplies text. Never forward guest-provided account fields,
// invite links as identity, or an unbounded payload on the host's channel.
export function relayChat(text, name, sender) {
  if (typeof text !== 'string' || !Number.isInteger(sender) || sender < 0 || sender > 3) return null;
  const line = text.replace(/\s+/g,' ').trim().slice(0,500);
  if (!line) return null;
  return { t:'chat', id:crypto.randomUUID(), text:line, name:chatName(name, sender), sender, created_at:new Date().toISOString() };
}

export function protectChatLine(ui, div, message) {
  const sender = chatSender(message);
  if (!sender || ui.cb.isLocalMessage?.(message)) return;
  authors.set(div,sender);
  const who = div.querySelector('.chatwho');
  const button = document.createElement('button');
  button.className = 'chatwho';
  button.type = 'button';
  button.textContent = who.textContent;
  button.title = 'Chat controls for ' + button.textContent;
  button.setAttribute('aria-label',button.title);
  who.replaceWith(button);
  button.onclick = () => {
    const old = div.querySelector('.chat-actions');
    if (old) { old.remove(); return; }
    const actions = document.createElement('div');
    actions.className = 'chat-actions';
    const add = (label, handler) => {
      const action = document.createElement('button');
      action.type = 'button';
      action.textContent = label;
      action.onclick = handler;
      actions.append(action);
    };
    const hide = persist => {
      const ok = hidePlayer(sender,persist);
      for (const row of ui.root.querySelectorAll('.chatmsg')) if (authors.get(row) === sender) row.remove();
      ui.showBanner(persist && ok ? 'Blocked chat and invites on this device.' : 'Muted for this tab. Reset in Settings.');
    };
    add('Mute',() => hide(false));
    if (message.user_id) add('Block here',() => hide(true));
    add('Copy report',async () => {
      // Copy a reference for the player to review. No personal identifiers,
      // room codes, tokens or automatic submission to an external service.
      const ref = message.user_id ? String(message.id || '').slice(0,64) : 'guest ' + (message.sender+1);
      const report = ['Zillions chat', String(message.created_at || '').slice(0,32), ref, message.text].join('\n');
      try {
        await navigator.clipboard.writeText(report);
        ui.showBanner('Report copied for your review. Nothing was sent.');
      } catch { ui.showBanner('Clipboard unavailable. Select the message to copy it.'); }
    });
    add('Close',() => { actions.remove(); button.focus(); });
    div.append(actions);
    actions.scrollIntoView({block:'nearest'});
  };
}
