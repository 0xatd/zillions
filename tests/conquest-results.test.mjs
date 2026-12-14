import assert from 'node:assert/strict';
import test from 'node:test';
import { conquestReport, conquestResultsHtml, scoreTable } from '../src/conquest-results.js';

function battle(alive) {
  return {
    castleRelations: { sides: [0,0,1,1], alive },
    conquest: { captures: [1,3], reinforcements: [2,12] },
    computerSeats: { 3: 'normal' }, inputLog: [], time: 123,
    heroes: [
      { key: 'draco', def: { name: 'Draco' }, heroKills: 2, heroAssists: 1 },
      { key: 'sniper', def: { name: 'Sniper' }, heroDeaths: 1 },
      { key: 'sniper', def: { name: 'Sniper' }, heroKills: 1, heroDeaths: 2 },
      { key: 'aaron', def: { name: 'Aaron' }, heroAssists: 1 },
    ],
  };
}
test('Each seat sees their team first and their own outcome, even with duplicate heroes', () => {
  for (const mask of [0,3,12]) for (const seat of [0,1,2,3]) {
    const result = conquestReport(battle(mask), seat);
    assert.equal(result.won, !!(mask & (1 << seat)));
    assert.equal(result.draw, mask === 0);
    assert.equal(result.teams[0].name, seat < 2 ? 'West' : 'East');
    assert.equal(result.teams[0].members[seat%2].label, 'You');
    assert.equal(result.teams.flatMap(team => team.members).filter(row => row.label === 'You').length, 1);
  }
});
test('Each side has its own outpost totals and individual hero K/D/A', () => {
  const { teams: [east,west], outcome } = conquestReport(battle(12), 2);
  assert.equal(outcome, 'Your team destroyed the West Keep.');
  assert.deepEqual([east.captures, east.reinforcements, west.captures, west.reinforcements], [3,12,1,2]);
  assert.deepEqual(east.members[0], { key: 'sniper', name: 'Sniper', label: 'You', kills: 1, deaths: 2, assists: 0 });
  assert.match(east.members[1].label, /bot/);
  assert.equal(west.members[0].label, 'Rival');
  assert.equal(west.members[0].assists, 1);
});
test('Only eligible local matches offer bot rematches and switching to friends', () => {
  const render = options => conquestResultsHtml(battle(0), 1, options, String);
  const local = render({ rematch: true });
  assert.match(local, /Both Keeps fell/);
  assert.match(local, /b-siege-rematch/);
  assert.match(local, /b-conquest-invite/);
  assert.doesNotMatch(local, /b-invite-rematch/);
  for (const invite of ['host','guest']) {
    const room = render({ invite });
    assert.match(room, /b-invite-rematch/);
    assert.doesNotMatch(room, /b-conquest-invite|b-siege-rematch/);
  }
  const seed = render({ seedRun:true });
  assert.match(seed, /Practice only/);
  assert.doesNotMatch(seed, /b-conquest-invite|rematch|Campaign|rewards/);
  assert.match(seed, /Back to title/);
});

test('Watching a Conquest match reports the actual winner without adopting a player or their actions', () => {
  const stale = { invite: 'guest', rematch: true, career: { unavailable: true }, seedRun: true };
  for (const [alive, headline, summary] of [
    [0, 'Draw', 'Both Keeps fell.'],
    [3, 'West wins', 'The East Keep fell.'],
    [12, 'East wins', 'The West Keep fell.'],
  ]) {
    const html = conquestResultsHtml(battle(alive), -1, stale, String);
    assert.ok(html.includes('<h1>' + headline + '</h1>'));
    assert.ok(html.includes(summary));
    assert.match(html, /Player 1[\s\S]+Player 2[\s\S]+Player 3[\s\S]+bot/);
    assert.match(html, /Back to title/);
    assert.doesNotMatch(html, /Your|You|Rival|Ally|Victory|Defeat|Practice|record|Play again|Share replay|Invite friends/i);
  }
});

test('Battle report identifies the most damaging banner by post and departure time', () => {
  const game = battle(12);
  game.conquest.orders = { standards:[2,1], damage:[540,150], reserves:[1,0],
    bestWave:[{site:2,damage:400,sent:89},{site:0,damage:150,sent:40}] };
  const html = conquestResultsHtml(game,0,{},String);
  assert.match(html,/2 banner waves dealt 540 Keep damage/);
  assert.match(html,/South Ford at 1:29 dealt 400/);
  assert.equal(html.match(/Biggest push/g).length,1);
});

test('effective comparison totals belong only to a completed game and keep duplicate heroes separate',()=>{
  const game = battle(12);
  game.conquest.contributions = [
    {healing:22.3}, {damage:519.4}, {damage:2012.2,captures:2}, {healing:32.8},
  ];
  const render = seat => conquestResultsHtml(game,seat,{},String);
  assert.doesNotMatch(render(2),/field-report|2,012|compare-hero/);
  game.over = true;
  const {teams} = conquestReport(game,2);
  assert.equal(teams[0].members[0].totals.damage,2012.2);
  assert.equal(teams[1].members[1].totals.damage,519.4);
  assert.match(render(2),/data-measure="captures" aria-pressed="true"/);
  assert.match(render(2),/2,012[\s\S]*519/);
  assert.match(render(3),/data-measure="healing" aria-pressed="true"/);
  assert.match(render(-1),/Player 1[\s\S]*Hero|Player 1[\s\S]*Team stats/);
  assert.doesNotMatch(render(-1),/>You</);
  delete game.conquest.contributions;
  assert.doesNotMatch(render(0),/field-report/);
});

test('Only the final report includes camp scouts and actual Spring healing by side', () => {
  const game = battle(12);
  game.conquest.scouts = [1,6];
  game.conquest.springHealing = [12855,0];
  const {teams} = conquestReport(game,2);
  assert.deepEqual(teams.map(t => [t.scouts,t.restored]),[[6,0],[1,129]]);
  const final = scoreTable(teams,false,String);
  assert.match(final,/6 extra scouts[\s\S]*1 extra scout · Springs restored 129 HP/);
  assert.doesNotMatch(scoreTable(teams,false,String,true),/scout|restored/);
});

test('only the winning captain sees their own victory salute', () => {
  for (const key of ['sniper','turtle','vesper','draco']) {
    for (const mask of [0,3,12]) {
      const g = battle(mask);
      g.heroes[2].key = key;
      for (const seat of [-1,0,2]) {
        const result = conquestResultsHtml(g,seat,{},String);
        assert.equal(result.includes('class="victor"'),mask===12 && key!=='draco' && seat===2);
      }
    }
  }
});
