// Product-shell regressions found during the PR #75-#82 integration audit.
// These checks pin the entry and control contracts that players actually see.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8');
const main = read('src/main.js');
const uiCode = read('src/ui.js');
const ui = uiCode + '\n' + read('src/shell-markup.js');
const game = read('src/game.js');
const keybinds = read('src/keybinds.js');
const online = read('src/online.js');
const auth = read('src/auth.js');
const css = read('style.css');

// The signed-out front door uses standard provider labels. Enter World belongs
// to Character Select after authentication.
assert.match(ui, /id="a-google"[\s\S]*Continue with Google/, 'the signed-out front door must name the Google provider');
assert.match(ui, /id="a-email-form"[\s\S]*Continue with email/, 'the signed-out front door must support passwordless email sign-in');
assert.match(main, /showLoginBackdrop\(\)/, 'the login screen must start the animated orbital backdrop');
assert.match(main, /!this\.game && this\.titleSpace[\s\S]*_updateTitleSpace\(t\)/,
  'the orbital title backdrop must animate while no battle is active');
assert.match(auth, /signInWithEmail\(email\)[\s\S]*signInWithOtp\([\s\S]*emailRedirectTo: `\$\{location\.origin\}\/`/,
  'email sign-in must use a same-origin passwordless magic link');
assert.doesNotMatch(ui, /id="a-enter"/, 'the signed-out login screen must never become signed-in account home');
assert.match(ui, /id="m-enter-world"/, 'Campaign enters the overworld');
assert.match(ui, /id="m-custom"/, 'Custom stays on the play hub');
assert.doesNotMatch(ui, /id="ow-|id="screen-world-menu"|id="living-world-map"/, 'the removed living-world HUD must not return');
assert.match(ui, /id="screen-overworld"/, 'the campaign star system is a menu, not the removed living world');
assert.match(main, /_openCampaignSelect\([^)]*\)[\s\S]*showSetup\(\{ mode: 'campaign', level \}\)/,
  'assaulting a site opens the campaign mission select');
assert.match(main, /status\.signedIn && !status\.needsUsername && !this\._authenticatedEntryHandled[\s\S]*_showScreen\('main'\)[\s\S]*showCharacterCreator\(\)/,
  'authenticated entry must open Character Select or character creation');
assert.match(main, /_createMmoCharacter[\s\S]*this\.ui\._showScreen\('main'\)/,
  'character creation must return to Character Select');
assert.match(ui, /id="m-logout">LOG OUT</, 'the signed-in roster must expose an explicit logout action');
assert.match(ui, /#m-logout'\)\.onclick = \(\) => this\.cb\.onSignOut/, 'logout must call auth instead of repainting the title');
assert.match(main, /async _signOut\(\)[\s\S]*this\.auth\.signOut\(\)/, 'the shell must sign out of the account backend');
assert.match(ui, /id="fight-kit"/, 'Fight mode must have a kit host');
assert.match(uiCode, /d\.aura[\s\S]*d\.passives[\s\S]*heroAbilities\(d\)/, 'Fight mode must render the hero aura, passives, and active ability');
assert.match(uiCode, /kit\.classList\.toggle\('hidden', entries\.length === 0\)/, 'the passive strip stays visible when the hero has passive effects');

// One battlefield mode. Dodge always dodges. Build opens a card and sends a
// lockstep order. Q, W, E, and R are never gated on a mode flag.
const inputUpdate = main.slice(main.indexOf('_updateHeroInput()'), main.indexOf('\n  myHero()', main.indexOf('_updateHeroInput()')));
assert.doesNotMatch(inputUpdate, /controlMode|t: 'pay'/, 'movement input must not fund construction');
assert.match(main, /case 'dodge':[\s\S]*issue\(\{ t: 'dodge'/, 'V must dispatch a dodge');
assert.doesNotMatch(main.slice(main.indexOf("case 'dodge'"), main.indexOf("case 'ability1'")), /controlMode/, 'dodge must not consult a build mode');
assert.match(main, /case 'ability1':[\s\S]*tryCast\(/, 'Q must cast');
assert.doesNotMatch(main.slice(main.indexOf("case 'ability1'"), main.indexOf("case 'attack_move'")), /controlMode === 'fight'/, 'Q must cast without a mode gate');
assert.doesNotMatch(main, /!buildMode && !built/, 'unbuilt plots must stay visible');
assert.match(main, /case 'build':[\s\S]*_tryFound\(\)/, 'Build must found the city');
assert.match(main, /case 'build':[\s\S]*_onBuildKey\(false\)/, 'Build must open the construction card');
assert.match(main, /case 'cancel_build':/, 'Cancel must be a battle action');
assert.match(main, /t: 'raise'/, 'construction must be a lockstep command');
assert.doesNotMatch(keybinds, /Toggle Build \/ Fight mode/, 'the Build/Fight toggle binding must be gone');

for (const stale of ['SPACE/Q', 'Hold SPACE/B', 'Space fires the hero special', 'Space/B builds', 'ALT fight', 'Press <kbd>3</kbd>']) {
  assert.ok(!uiCode.includes(stale) && !read('src/shell-markup.js').includes(stale), `UI still advertises the removed control contract: ${stale}`);
}
assert.ok(!game.includes('press SPACE to found'), 'simulation messages still advertise Space as Build');
for (const id of ['dodge', 'ability1', 'build', 'cancel_build', 'stance_push', 'tower_priority']) {
  assert.ok(ui.includes(`data-bind-label="${id}"`) || ui.includes(`_keyLabel('${id}')`),
    `${id} is not rendered from the live binding table`);
}

// Pending QA fixes audited alongside the shell stabilization.
assert.match(main, /const target = g\.buildTargetFor\(mh\);[\s\S]*pipPlotId = target\.plot\.id/,
  'the visible construction target must be the target Build will fund');
assert.match(main, /u === g\.heroes\[this\.myPlayer\] && this\.mpRole === 'guest'/,
  'local movement lead must apply only to this guest player');
assert.doesNotMatch(main, /if \(u\.hero && this\.mpRole === 'guest'/,
  'local movement lead must not shift every hero on a guest client');
assert.match(online, /this\._presenceBeat = setInterval[\s\S]*}, 15 \* 1000\);/, 'presence writes must stay on the slower heartbeat');
assert.match(online, /this\._gamesPoll = setInterval[\s\S]*refreshGames\(\)[\s\S]*}, 5 \* 1000\);/, 'the read-only lobby fallback must self-heal within five seconds');
assert.match(uiCode, /creator-cancel[\s\S]*_backOverlay/, 'founder creation must return to the chapter without trapping navigation');
assert.match(css, /\.endpanel \.startbtn \{[\s\S]*position: sticky; bottom: 0/,
  'retry/continue must remain reachable on short screens');

console.log('stabilization check passed: one front door; combat and construction are available together');
