import { fieldRecap } from './conquest-recap.js';

const hints = {
  Heroes: 'Call your ally before the next fight.',
  Troops: 'Clear their wave before chasing a rival.',
  Defenses: 'Let your troops draw tower fire before you go in.',
  Guards: 'Bring your ally to clear the guards.',
};

export function createRecap(root) {
  const box = document.createElement('aside');
  box.className = 'last-fight';
  box.setAttribute('aria-label','Last fight');
  box.hidden = true;
  root.append(box);
  let last;
  return function update(hero, visible) {
    const report = visible && hero.dead && fieldRecap(hero);
    if (box.hidden !== !report) box.hidden = !report;
    if (!report || report === last) return;
    last = report;
    const { rows } = report;
    const strip = document.createElement('div');
    strip.className = 'hit-share';
    const label = document.createElement('strong');
    const row = document.createElement('div');
    row.className = 'hit-totals';
    row.append(label);
    for (const { kind, amount } of rows) {
      const item = document.createElement('span');
      item.dataset.kind = kind;
      item.textContent = kind + ' ' + (amount < .5 ? '<1' : Math.round(amount));
      row.append(item);
      const part = document.createElement('i');
      part.dataset.kind = kind;
      part.style.flexGrow = amount;
      strip.append(part);
    }
    label.textContent = 'Damage · last 8s';
    const advice = document.createElement('p');
    advice.textContent = hints[rows[0].kind] || 'Group up for your next push.';
    box.replaceChildren(row,strip,advice);
  };
}
