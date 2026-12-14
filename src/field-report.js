import { bindHistory, historyPanel } from './post-history.js';
import { battleRole } from './briarford.js';

const measures = {
  captures: ['Captures','Posts taken while the hero helped claim the ring. Both allies can earn credit for one capture.'],
  damage: ['Damage','HP taken from rival heroes, including hits by summoned spirits and scouts.'],
  healing: ['Healing','HP restored to other heroes and troops on the same team, including aura healing.'],
  shields: ['Shields','New shield points given to allies. Refreshing an existing shield counts only the increase.'],
};

const value = (hero, key) => Math.max(0, Math.round(hero.totals?.[key]) || 0);
const numbers = new Intl.NumberFormat('en-US');

// Compare like with like. Each chart starts at zero and the longest
// bar on either team defines the scale, even when it belongs to a rival.
export function fieldReport(teams, escape, history) {
  const heroes = teams.flatMap(team => team.members);
  if (!heroes.some(hero => hero.totals)) return '';
  const self = heroes.find(hero => hero.label === 'You');
  const keys = Object.keys(measures);
  const first = (self && ['healing','shields','captures','damage'].find(key=>value(self,key)))
    || keys.find(key => heroes.some(hero => value(hero,key))) || 'captures';
  const button = key => `<button type="button" data-measure="${key}" aria-pressed="${key===first}" aria-controls="compare-${key}">${measures[key][0]}</button>`;
  function chart(key) {
    const max = Math.max(1,...heroes.map(hero => value(hero,key)));
    return `<section id="compare-${key}" ${key===first?'':'hidden'} aria-label="${measures[key][0]}">
      <p>${measures[key][1]}</p>
      ${teams.map(team=>`<div class="compare-side">
        <h3>${escape(team.name)}</h3>
        ${team.members.map(hero=>{
          const total = value(hero,key);
          const portrait = battleRole(hero.key);
          return `<div class="compare-hero">
            <span class="hero-medallion" aria-hidden="true" data-atlas="${portrait.atlas}" style="background-position:${portrait.position}"></span>
            <div><b>${escape(hero.name)}</b> <small>${escape(hero.label)}</small>
              <div class="compare-track" aria-hidden="true"><i style="width:${total/max*100}%"></i></div>
            </div>
            <strong>${numbers.format(total)}</strong>
          </div>`;
        }).join('')}
      </div>`).join('')}
    </section>`;
  }
  return `<dialog id="field-report" aria-labelledby="report-heading">
    <header><h2 id="report-heading">Team stats</h2><button type="button" aria-label="Close team stats" id="report-close">×</button></header>
    <div role="group" aria-label="Team stats">${keys.map(button).join('')}
      ${history ? '<button type="button" data-measure="map" aria-pressed="false" aria-controls="compare-map">Map</button>' : ''}</div>
    <div aria-live="polite">${keys.map(chart).join('')}</div>
    ${history ? historyPanel(history) : ''}
  </dialog>`;
}

export function bindFieldReport(root, history) {
  const report = root.querySelector('#field-report');
  if (!report) return;
  bindHistory(report.querySelector('#compare-map'), history);
  const choices = [...report.querySelectorAll('[data-measure]')];
  root.querySelector('#b-field-report').onclick = () => {
    report.showModal();
    choices.find(b=>b.getAttribute('aria-pressed')==='true').focus();
  };
  report.querySelector('#report-close').onclick = () => report.close();
  for (const choice of choices) choice.onclick = () => {
    for (const button of choices) {
      button.setAttribute('aria-pressed',String(choice===button));
      report.querySelector('#compare-'+button.dataset.measure).hidden = button!==choice;
    }
  };
}
