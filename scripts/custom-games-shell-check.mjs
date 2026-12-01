import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const ui = readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8');
const shell = readFileSync(new URL('../src/shell-markup.js', import.meta.url), 'utf8');
const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
const css = readFileSync(new URL('../style.css', import.meta.url), 'utf8');
const screen = `${ui}\n${shell}`;

assert.match(shell, /id="a-play"[^>]*>Custom Games</, 'the title primary action is Play');
assert.match(shell, /id="a-world"[^>]*disabled[\s\S]*Coming soon[\s\S]*id="a-play"/, 'Overworld is separate, disabled, and above Custom Games');
assert.match(shell, /cu-maps-view[\s\S]*cu-rooms-view/, 'maps and public lobbies are peers');
assert.match(shell, /Public lobbies/, 'joining a friend stays on the play screen');
assert.match(shell, /class="menubtn primary" id="cu-join"[^>]*>Play solo</, 'solo play is the primary action on the play screen');
assert.match(shell, /class="menubtn" id="cu-create"[^>]*>Host game</, 'hosting stays a secondary action beside Play solo');
assert.match(shell, /id="cu-join-live"[^>]*>Join</, 'joining a listed game is on the play screen');
assert.match(shell, /id="cu-settings"/, 'settings opens from the play screen');
assert.match(ui, /_arcadeMaps\(\)/, 'Play needs a real map catalog');
assert.match(ui, /this\._customGames = offline \? \[\] : games/, 'open games render the current backend room list');
assert.match(ui, /game\.status === 'open'/, 'open games must be joinable');
assert.match(ui, /this\.cb\.onCustomPlay\?\./, 'Play must start the selected map');
assert.match(main, /onCustomPlay: \(map\) => this\.playArcadeMap\(map\)/, 'the app must wire Play');
assert.match(main, /playArcadeMap\(map\)[\s\S]*this\.startGame\(/, 'Play starts the match from the one screen');
assert.match(css, /grid-template-areas: "head head head" "nav list detail" "nav actions actions"/,
  'Play keeps one screen layout');
assert.match(screen, /id="cu-back"[^>]*>Back</, 'Play has a Back control');

console.log('custom games shell check passed');
