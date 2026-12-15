import { DIFFICULTY, HEROES } from './config.js';
import { hasSalute } from './hero-preview.js';
import { formatTime } from './utils.js';
import { bannerName, battleRole, SIDE_NAMES } from './briarford.js';
import { nextRivals } from './conquest-rivals.js';
import { POSTS } from './lane-conquest.js';
import { fieldReport } from './field-report.js';
import { castleSideResult } from './castle-relations.js';

// The game-level win flag belongs to seat zero. A guest may be defending
// the other Keep. Compute both the result and the row order from their seat.
export function conquestReport(game, seat) {
  const { sides } = game.castleRelations;
  const result = castleSideResult(game.castleRelations);
  // Watch uses seat zero's camera but has no seat in the battle.
  const watching = seat === -1;
  const side = watching ? 0 : sides[seat];
  const winner = sides[result?.winners[0]];
  const won = !!result?.winners.includes(seat);
  const teams = [side, 1 - side].map(team => ({
    name: SIDE_NAMES[team],
    captures: game.conquest.captures[team],
    reinforcements: game.conquest.reinforcements[team],
    scouts: game.conquest.scouts?.[team] || 0,
    restored: Math.round((game.conquest.springHealing?.[team] || 0) / 100),
    standards: game.conquest.orders?.standards[team] || 0,
    damage: Math.round(game.conquest.orders?.damage[team] || 0),
    reserves: game.conquest.orders?.reserves[team] || 0,
    bestWave: game.conquest.orders?.bestWave?.[team],
    members: game.heroes.flatMap((hero, index) => {
      if (sides[index] !== team) return [];
      const difficulty = DIFFICULTY[game.computerSeats[index]];
      return [{
        name: hero.def.name, key: hero.key,
        ...(game.over && game.conquest.contributions?.[index] ? {totals:game.conquest.contributions[index]} : {}),
        label: index === seat ? 'You' : difficulty ? difficulty.label + ' bot'
          : watching ? `Player ${index + 1}` : team === side ? 'Ally' : 'Rival',
        kills: hero.heroKills || 0, deaths: hero.heroDeaths || 0, assists: hero.heroAssists || 0,
      }];
    }),
  }));
  return {
    teams, watching, won, draw: !!result?.draw,
    headline: result?.draw ? 'Draw' : watching ? SIDE_NAMES[winner] + ' wins' : won ? 'Victory' : 'Defeat',
    outcome: result?.draw ? 'Both Keeps fell.' : won ? `Your team destroyed the ${teams[1].name} Keep.` : `The ${SIDE_NAMES[1 - winner]} Keep fell.`,
  };
}

function orderReport(team) {
  const lines = [];
  if (team.scouts) lines.push(team.scouts + (team.scouts === 1 ? ' extra scout' : ' extra scouts'));
  if (team.restored) lines.push('Springs restored ' + team.restored + ' HP');
  if (team.standards) lines.push(team.standards + (team.standards === 1 ? ' banner wave' : ' banner waves')
    + ' dealt ' + team.damage + ' Keep damage');
  if (team.reserves) lines.push(team.reserves + (team.reserves === 1 ? ' reserve call' : ' reserve calls'));
  const wave = team.bestWave, post = POSTS[wave?.site];
  if (post && wave.damage > 0 && team.standards > 1)
    lines.push('Biggest push · ' + post.name + ' at ' + formatTime(wave.sent) + ' dealt ' + Math.round(wave.damage));
  return lines.length ? '<small class="war-record">' + lines.join(' · ') + '</small>' : '';
}

// Position, health, cooldowns and non-public purchases stay off the live board.
export function scoreTable(teams, watching, escape, live = false) {
  return `<table class="conquest-score" aria-label="Battle report">
      <thead><tr><th scope="col">Hero</th><th scope="col">Kills</th><th scope="col">Deaths</th><th scope="col">Assists</th></tr></thead>
      ${teams.map((team, i) => `<tbody>
        <tr class="conquest-side"><th colspan="4" scope="rowgroup">
          <span>${team.name}${watching ? '' : i ? ' · Rivals' : ' · Your team'}</span>
          <span>${team.captures} ${team.captures === 1 ? 'capture' : 'captures'} · ${team.reinforcements} troops from posts</span>
          ${live ? '' : orderReport(team)}
        </th></tr>
        ${team.members.map(member => `<tr class="conquest-player">
          <th scope="row"><span class="hero-medallion" data-atlas="${battleRole(member.key).atlas}" aria-hidden="true" style="background-position:${battleRole(member.key).position}"></span>
            <b>${escape(member.name)}</b> <small>${escape(member.label)}</small></th>
          <td>${member.kills}</td><td>${member.deaths}</td><td>${member.assists}</td>
        </tr>`).join('')}
      </tbody>`).join('')}
    </table>`;
}

export function conquestResultsHtml(game, seat, options, escape) {
  const { teams, watching, won, draw, headline, outcome } = conquestReport(game, seat);
  const { invite, rematch, career, seedRun, guided } = watching ? {} : options;
  const rivals = rematch && nextRivals(game);
  const report = fieldReport(teams, escape, career?.history);
  const pair = rivals && rivals.slice(2).map(entry=>escape(bannerName(HEROES[entry.k]).split(' ')[0])).join(' &amp; ');
  return `<div class="panel endpanel conquest-results ${draw ? 'draw' : watching ? 'watching' : won ? 'win' : 'lose'}">
    ${won && !draw && hasSalute(game.heroes[seat]?.key) ? '<div class="victor" aria-hidden="true"></div>' : ''}
    <p class="result-map">Briarford · 2 vs 2 · ${formatTime(game.time)}
      ${report ? '<button type="button" id="b-field-report" aria-haspopup="dialog">Team stats</button>' : ''}</p>
    <h1>${headline}</h1>
    <p class="conquest-outcome">${outcome}${highlightLine(career?.highlight,escape)}</p>
    ${scoreTable(teams, watching, escape)}
    ${invite ? '<p class="conquest-again">' + (invite === 'host' ? 'Reopen this room and wait for your friends to ready up.' : 'Play again to rejoin when the host reopens this room.') + '</p>' : ''}
    ${seedRun ? '<p class="conquest-again">Practice only. This seed run does not change your record.</p>' : ''}
    <div class="endactions">
      ${invite ? '<button class="startbtn primary" id="b-invite-rematch" type="button">Play again</button>' : ''}
      ${rematch ? `<button class="startbtn primary" id="b-siege-rematch" type="button">${guided ? 'Play guided again' : 'Play again'}</button>
        ${pair ? `<button class="startbtn" type="button" id="b-new-rivals" title="Play with the same ally and difficulty against new rivals">${guided ? 'Play without guide' : `Face ${pair}`}</button>` : ''}
        <button class="startbtn" type="button" id="b-conquest-invite">Invite friends</button>` : ''}
      ${!watching && Array.isArray(game.inputLog) ? '<button class="startbtn" id="b-share-replay" type="button">Share replay</button>' : ''}
      <button class="startbtn" id="b-restart" type="button">Back to title</button>
    </div>
    <p id="replay-share-note" class="tagline hidden"></p>
    ${career ? careerHtml(career, escape) : ''}
    ${report}
  </div>`;
}

function highlightLine(run,escape) {
  if (!run) return '';
  return ' ' + SIDE_NAMES[run.side] + ' took ' + escape(run.name) + ' at ' + formatTime(run.time)
    + ' and raised ' + run.troops + ' troops there in one hold.';
}

function careerHtml(career, escape) {
  if (career.unavailable) return '<p class="conquest-again">Your browser could not save this result.</p>';
  const { heroes, total, recent, earned, badges, moments } = career;
  const times = [['First order', moments.order], ['First hit', moments.hit], ['First takedown', moments.takedown], ['First team capture', moments.post]]
    .filter(([,seconds]) => Number.isFinite(seconds)).sort((a,b) => a[1] - b[1]);
  times.push(['Finish', recent[0].seconds]);
  return `<details class="conquest-career">
    <summary>Local record · ${total.wins} of ${total.games} won${earned.length ? ' · ★ ' + earned[0] : ''}</summary>
    <div class="career-moments">${times.map(([name, seconds]) =>
      `<span>${name} <b>${formatTime(seconds)}</b></span>`).join('')}</div>
    <p>Team totals · ${total.captures} ${total.captures === 1 ? 'capture' : 'captures'} · ${total.troops} troops from posts</p>
    ${badges.length ? `<ul class="career-badges">${badges.map(b =>
      `<li>${earned.includes(b) ? 'New · ' : ''}★ ${b}</li>`).join('')}</ul>` : ''}
    <table class="career-heroes" aria-label="Hero records on this device">
      <thead><tr><th>Hero</th><th>Games</th><th>Wins</th><th>Kills / Deaths / Assists</th></tr></thead>
      <tbody>${Object.entries(heroes).map(([key, h]) => `<tr><th scope="row">${escape(bannerName(HEROES[key]))}</th>
        <td>${h.games}</td><td>${h.wins}</td><td>${h.kills} / ${h.deaths} / ${h.assists}</td></tr>`).join('')}</tbody>
    </table>
    <h2>Recent matches</h2>
    <ol class="career-games">${recent.map(r =>
      `<li><b>${r.draw ? 'Draw' : r.won ? 'Victory' : 'Defeat'}</b>
        <span>${escape(bannerName(HEROES[r.hero]))} · ${r.network ? 'Online' : 'Bots'} · ${DIFFICULTY[r.diff].label}</span>
        <time>${formatTime(r.seconds)}</time>
        <small>${r.kills} / ${r.deaths} / ${r.assists} · Team captures ${r.captures} · Troops ${r.troops}</small></li>`).join('')}
    </ol>
    <p>Saved on this device only. Badges give no battle bonuses.</p>
    <button type="button" id="b-clear-career">Clear local record</button>
  </details>`;
}
