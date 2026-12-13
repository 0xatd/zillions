import { DIFFICULTY } from './config.js';

function shortName(map) {
  return map.name.replace(/^(Trial of the |Iron Rain — |Lane Test — )/, '');
}

export function soloRoutePanel(progress, escape, results = false) {
  if (!progress) return results ? '<p class="tagline">Solo progress could not be saved on this device.</p>' : '';
  const { route, label, steps, difficulty, suggested } = progress;
  const link = !results && suggested && (suggested.route.key === route.key
    ? 'Next · ' + shortName(suggested) : 'Explore ' + suggested.route.title);
  const marks = steps.map(step => `<i class="${step.done ? 'done' : ''}"></i>`).join('');
  return `<section class="solo-route" aria-label="Solo progress on this device">
    <div><strong>${escape(route.title)} · ${label}</strong>
      <span class="route-marks" aria-hidden="true">${marks}</span>
      <span>${DIFFICULTY[difficulty].label}</span></div>
    <p><b>Briarford practice</b> · ${escape(route.practice)}</p>
    ${link ? `<button type="button" id="cu-suggested">${escape(link)} <span aria-hidden="true">→</span></button>` : ''}
  </section>`;
}

// Keep DOM order in lockstep with the first action offered to controllers.
// The Long Siege already owns a dedicated Rematch and harder option.
export function soloRouteActions(solo, won, rematch, escape) {
  if (!solo) return '';
  const { map, next, nextSaved, progress } = solo;
  const browse = !next && progress?.suggested;
  const button = (id, label, primary) =>
    `<button class="startbtn${primary ? ' primary' : ''}" id="${id}" type="button">${escape(label)}</button>`;
  const play = rematch ? '' : button('b-solo-retry', won ? 'Play again' : 'Retry · ' + shortName(map), !won || (!next && !browse));
  let onward = '';
  if (next) {
    const prefix = nextSaved ? 'View saved · ' : won || map.mode === 'survival' ? 'Next · ' : 'Skip to ';
    onward = button('b-next-scenario', prefix + shortName(next), won);
  } else if (browse) {
    const name = browse.route.key === map.route.key ? shortName(browse) : browse.route.title;
    onward = button('b-browse-route', 'Explore ' + name, won && !rematch);
  }
  return won ? onward + play : play + onward;
}
