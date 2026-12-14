import { POSTS } from './lane-conquest.js';
import { SIDE_NAMES } from './briarford.js';
import { formatTime } from './utils.js';

// Presentation only. The end screen gets a timeline when the full record
// of public waves is available. A rejoin with only the end of a battle
// must not imply neutral posts or zero reinforcements during the opening.
export function completeHistory(game, events, side) {
  if (!game.over || !events?.length || !(game.time>0)) return;
  const counts = [0,0], totals = [0,0];
  for (const event of events) {
    totals[event.side] += event.count;
    if (event.capture) counts[event.side]++;
  }
  const { captures,reinforcements } = game.conquest;
  if (counts.some((value,i) => value !== captures[i] || totals[i] !== reinforcements[i])) return;
  return { side, seconds:Math.ceil(game.time), events };
}

export function controlAt(events, time) {
  const posts = POSTS.map(() => ({ owner:null, troops:[0,0] }));
  for (const event of events) {
    if (event.time > time) break;
    const post = posts[event.site];
    if (event.capture) post.owner = event.side;
    post.troops[event.side] += event.count;
  }
  return posts;
}

function siteRow(history, site) {
  const { events, side, seconds } = history;
  const captures = events.filter(event => event.site===site && event.capture);
  const intervals = captures.map((event,index) => {
    const end = captures[index+1]?.time ?? seconds;
    const team = event.side === side ? 'ours' : 'theirs';
    return `<i class="${team}" style="left:${event.time/seconds*100}%;width:${(end-event.time)/seconds*100}%"></i>`;
  });
  return `<div class="control-site" data-post-index="${site}">
    <b>${POSTS[site].name}</b><span class="owner"></span>
    <span class="sent ours"></span><span class="sent theirs"></span>
    <div class="territory" aria-hidden="true">${intervals.join('')}</div>
  </div>`;
}

export function historyPanel(history) {
  const { side, seconds } = history;
  return `<section id="compare-map" aria-label="Control of the posts" hidden>
    <p>Slide through the battle to see who held each post and how many troops it sent for each team.</p>
    <div class="control-key"><b>Post</b><b>Held by</b><span class="ours">${SIDE_NAMES[side]} · You</span>
      <span class="theirs">${SIDE_NAMES[1-side]}</span></div>
    ${[1,0,2].map(site => siteRow(history,site)).join('')}
    <input type="range" min="0" max="${seconds}" value="${seconds}" aria-label="Time in battle">
    <div class="control-clock"><span>0:00</span><output></output><span>${formatTime(seconds)}</span></div>
  </section>`;
}

export function bindHistory(panel, history) {
  if (!panel || !history) return;
  const slider = panel.querySelector('input'), clock = panel.querySelector('output');
  const sites = [...panel.querySelectorAll('[data-post-index]')];
  const { events, side, seconds } = history;
  slider.oninput = () => {
    const time = slider.valueAsNumber;
    const posts = controlAt(events,time);
    const stamp = formatTime(time);
    panel.style.setProperty('--position', (time/seconds)*100 + '%');
    for (const el of sites) {
      const { owner, troops } = posts[el.dataset.postIndex];
      el.querySelector('.owner').textContent = SIDE_NAMES[owner] || 'Neutral';
      el.querySelector('.ours').textContent = troops[side];
      el.querySelector('.theirs').textContent = troops[1-side];
    }
    const held = posts.filter(post => post.owner === side).length;
    clock.textContent = stamp + ' · You hold ' + held + ' of 3';
    slider.setAttribute('aria-valuetext',clock.textContent);
  };
  slider.oninput();
}
