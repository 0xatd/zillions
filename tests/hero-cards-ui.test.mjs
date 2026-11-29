import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {UI} from '../src/ui.js';
import {HEROES} from '../src/config.js';
import {leaderRoster} from '../src/first-run.js';

// Hero cards and leader chips share one face box so a row of painted portraits and a
// row of emblem fallbacks come out the same size (QA: setup rows were 6 x 116x252 then
// 5 x 141x206, with LEADERS/DIFFICULTY hidden behind a thin scrollbar).
const ui = Object.create(UI.prototype);
const style = readFileSync(new URL('../style.css', import.meta.url), 'utf8');
const shell = readFileSync(new URL('../shell.css', import.meta.url), 'utf8');

test('every hero card wraps its portrait and its emblem in one face box', () => {
  for (const [key, h] of Object.entries(HEROES)) {
    const html = ui._heroCardHtml(key, h);
    const open = html.indexOf('<span class="hface-box">');
    const close = html.indexOf('</span>', open);
    const box = html.slice(open, close);
    assert.ok(open >= 0, `${key}: face box present`);
    assert.match(box, new RegExp(`<img class="hface" data-src="assets/heroes/portraits/live_${key}\\.webp"[^>]*onerror="this\\.remove\\(\\)"`), `${key}: portrait inside the box with the remove-on-error fallback`);
    assert.match(box, /<span class="hicon" aria-hidden="true">/, `${key}: emblem inside the box, after the img, so it fills the same box once the img is gone`);
    assert.ok(!/loading="lazy"/.test(box), `${key}: portraits are tiny; lazy loading only caused the box to paint empty before popping in`);
    assert.match(html.slice(close), /<b>[\s\S]*<\/b>\s*<small>[\s\S]*<\/small>\s*<span class="habils">/, `${key}: name, tagline and kit list follow the face`);
  }
});

test('a hero without a portrait ships only the emblem tile, never a broken image', () => {
  const html = ui._heroCardHtml('ghost', { icon: '👻', name: 'Ghost', tagline: 'Boo.', aura: null, passives: [], ability: { icon: '✦', name: 'Wail' } });
  assert.doesNotMatch(html, /<img/);
  assert.match(html, /<span class="hface-box"><span class="hicon" aria-hidden="true">👻<\/span><\/span>/);
});

test('leader chips carry the same face as the hero cards and a locked chip says why', () => {
  const roster = leaderRoster({});
  const founder = ui._leaderChipHtml(roster.find((l) => l.key === 'vanguard'), true);
  assert.match(founder, /class="leaderchip playable sel" data-leader="vanguard"/);
  assert.match(founder, /<span class="lface"><img src="assets\/heroes\/portraits\/live_scott\.webp"[^>]*onerror="this\.remove\(\)"/, 'vanguard plays through scott, so it shows his portrait');
  assert.match(founder, /<span class="licon" aria-hidden="true">💥<\/span>/, 'emblem fallback sits behind the img');
  assert.match(founder, /<small>Your founder\. Frontline command\.<\/small>/);

  const locked = ui._leaderChipHtml(roster.find((l) => l.key === 'sven'), false);
  assert.match(locked, /class="leaderchip locked" data-leader="sven" disabled/, 'locked chips stay disabled');
  assert.match(locked, /<small>Unlock through exploration or conquest<\/small>/, 'the unlock copy is the chip text, not hidden in a tooltip');
  assert.match(locked, /title="Half-Meranth knight — Unlock through exploration or conquest"/, 'disabled buttons swallow hover events, so the reason also travels as a title');
  assert.doesNotMatch(locked, /style="opacity/, 'locked copy must not be dimmed');
});

test('the setup fold is flagged only while steps remain below the scrollport', () => {
  const classes = new Set();
  const listeners = [];
  const scroller = {
    scrollHeight: 1300, clientHeight: 700, scrollTop: 0,
    addEventListener(type) { listeners.push(type); },
    classList: { toggle: (name, on) => { if (on) classes.add(name); else classes.delete(name); } },
  };
  ui.root = { querySelector: (s) => (s === '#screen-setup .setup-scroll' ? scroller : null) };
  ui._setupFold = null;
  ui._watchSetupFold();
  assert.deepEqual(listeners, ['scroll'], 'the flag follows real scrolling in a visible tab');
  assert.ok(classes.has('more-below'), '600px of steps below the fold: flagged');
  scroller.scrollTop = 600; ui._setupFold();
  assert.ok(!classes.has('more-below'), 'at the end of the scroll: unflagged so the fade clears');
  scroller.scrollTop = 100; ui._setupFold();
  assert.ok(classes.has('more-below'), 'scrolled back up: flagged again');
  const attached = ui._setupFold;
  ui._watchSetupFold();
  assert.equal(listeners.length, 1, 'a second visit does not stack another scroll listener');
  assert.equal(ui._setupFold, attached, 'the watcher is attached once, not per screen visit');
  ui._setupFold = null;
});

test('stylesheet contracts: visible setup scrollbar, fold fade, uniform roster grid, legible locked copy, centred quick setup', () => {
  const scrollRule = shell.match(/\.setup-scroll\s*\{[^}]*\}/)[0];
  assert.doesNotMatch(scrollRule, /scrollbar-width:\s*thin/, 'a thin track is what hid LEADERS/DIFFICULTY');
  assert.match(shell, /\.setup-scroll\.more-below::after\s*\{[^}]*position: sticky/, 'the fold fades while more-below is set');
  const rosterRule = shell.match(/#screen-setup:not\(\.roommode\):not\(\.custom-map-setup\) \.herorow\s*\{[^}]*\}/)[0];
  assert.match(rosterRule, /display:grid/);
  assert.match(rosterRule, /grid-auto-rows:\s*1fr/, 'equal rows: a short last row never comes out a different height');
  assert.match(rosterRule, /auto-fill/, 'equal cells: the five-card last row never stretches wider than the six-card first row');
  assert.match(shell, /#screen-setup:not\(\.roommode\):not\(\.custom-map-setup\) \.herocard \.hface-box\s*\{[^}]*width:100%/, 'the face band spans the card, so portrait and emblem cards share one box');

  const lockedRule = style.match(/\.leaderchip\.locked\s*\{[^}]*\}/)[0];
  assert.doesNotMatch(lockedRule, /opacity/, 'locked copy is muted by colour, not dimmed into illegibility');
  assert.match(style, /\.leaderchip small\s*\{[^}]*font-size:11px/, 'status copy is 11px, not 10px');
  const gridRule = style.match(/\.leader-grid\s*\{[^}]*\}/)[0];
  assert.doesNotMatch(gridRule, /overflow:\s*auto/, 'no nested scroll region inside the scrolling setup panel');

  const quickRule = style.match(/\.quick-form\s*\{[^}]*\}/)[0];
  assert.match(quickRule, /margin:\s*0 auto/, 'quick setup is centred, not parked on the left 64%');
  assert.match(style, /#screen-quick \.setuphead\s*\{[^}]*margin:\s*0 auto/, 'its heading is centred to the same column');
});
