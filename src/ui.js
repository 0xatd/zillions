import { guideUpgrade, updateConquestDeck } from './conquest-deck.js';
import { chatSender, hiddenPlayer, protectChatLine, restorePlayers } from './player-comfort.js';
import { springReady } from './outposts.js';
import { atHomeKeep, keepHealRate } from './conquest.js';
import { drawBanners, updateBanners } from './conquest-hud.js';
import { paintCaptain, battleRole, bannerHero, bannerName, fieldTeam } from './briarford.js';
import { bindFieldReport } from './field-report.js';
import { replayCaptain } from './replay-captain.js';
import { conquestResultsHtml } from './conquest-results.js';
import { clearConquestCareer } from './conquest-career.js';
import { bindSiegeTitle } from './title-siege.js';
import { siegeBriefing } from './siege-doctrines.js';
import { botSiegeResult } from './bot-siege-results.js';
import { longSiegeObjective } from './long-siege-objective.js';
import { updateBriefing } from './siege-briefing.js';
import { regentExposed } from './castle-long-siege.js';
import { ownedGate } from './castle-gates.js';
import { gameKit } from './wall-kit.js';
import { fortificationFamily, wardLabel } from './fortification-group.js';
import { LANE_DUEL_ID, LANE_TEST_ID } from './lane-test.js';
import { addComputerCommanders, hasRivalTeams, isCastleBotMatch, lobbySeatLimit, normalizeHostSlots, siegeLobbySides } from './lobby-computers.js';
import { customMapCatalog, roomMapName, scenarioBrief, scriptedOpponent } from './custom-map-catalog.js';
import { canShootEnemy, combinedArmsFor } from './combined-arms.js';
import { lastSoloDifficulty, soloProgress, soloRecord, soloSummaries } from './local-scenarios.js';
import { collectionName, soloRoutePanel, soloRouteActions, soloTrialLoss, trialPractice } from './solo-route.js';
import { trialProgress } from './scenario-journey.js';
import { updateScenarioOrders } from './scenario-orders.js';
import { customCategory, CUSTOM_CATEGORY_LABEL } from './custom-categories.js';
import { expansionRadius } from './castle-expansions.js';
import { claimState, nearbyTownClaim } from './claim.js';
import {claimSiteIndex,castleClaimNotes} from './castle-claim.js';
import {assembleBattleHUD, abilityGlyph, itemGlyph, hudGlyph} from './battle-hud-art.js';
import { castleQuestObjectives } from './castle-quests.js';
import { battlefieldAwareness } from './battlefield-awareness.js';
import { raidTarget } from './castle-rival-combat.js';
import { scoutRide } from './castle-scout-orders.js';
import { castleBattleAlerts, concealedCastleWarning, nearestBattleMarker } from './castle-battle-alerts.js';
import { LEADER_ARCHETYPES } from './leader-archetypes.js';
import { heroCopy, bearing } from './campaign-presentation.js';
import { tilesLabel } from './hero-indicator.js';
import { buildCardHtml, BUILD_VERBS } from './build-panel.js';
import { commandButtonsHtml, normalizeCommandActions, unitGridHtml } from './hud-commands.js';
import { constructionPercent, constructionTimeLeft } from './plot-presentation.js';
import { publicRoomAction, publicRoomSetup } from './lobby-reliability.js';
import { bindQuickCast } from './field-casting.js';
import { createSpellBar } from './spell-bar.js';
import { growthChoices } from './spell-growth.js';
import { spellEmblem } from './spell-emblems.js';
import { combatTarget, spellManaCost } from './hero-spells.js';
import { heroAbilities, heroAbilityEntries, heroAbilityUnlocked, abilityRequiredLevel, abilityCooldown } from './hero-abilities.js';
import { CHAPTER_CULTURES, recruitmentAllowed, CHAPTER_ROSTER_LIMIT, CHAPTER_LEADERS, CHAPTER_COLORS, CHAPTER_EMBLEMS, chapterIdentity, chapterFounder, chapterCities, conquestCount, leaderAvailable, leaderRecord } from './chapter.js';
// The story has its own save slots and battle UI. Battles and Custom
// Games use the shared team, room and scenario controls below.
import {
  PLOT_KINDS, DIFFICULTY, LEVELS, CUSTOM_LEVELS, levelById, isGalaxyLevel, ITEMS, itemInfo, itemMods, PACK_SLOTS,
  HEROES, HERO_MAX_LEVEL, xpForLevel, abilityRank, LABYRINTH_LEVELS, CULTURE_ARMIES, cultureKey, CAULDRON_ID, SPILLWAY_ID, CASTLE_FLAGSHIP_ID,
} from './config.js';
// These compact stills are generated from the same model used for each playable hero.
const PORTRAITS = Object.fromEntries(Object.keys(HEROES).map(k => [k, 'assets/heroes/portraits/live_'+k+'.webp']));
import { builderStatus, builderGrowth } from './builders.js';
import { BUILDER_FOCUS, BUILDER_ORDERS } from './builder-orders.js';
import { formatTime } from './utils.js';
import { dailyScore, formatDailyStanding, modifierInfo } from './daily.js';
import { combatAlert, firstWaveApproach, pauseVeilHidden, runReview } from './combat-readability.js';
import { TERRAIN_SHAPES, TerrainField } from './terrain.js';
import { CITY_PLANS } from './plots.js';
import { FOG_BOUNDARY_FEATHER, fogVisionSources, rememberFog, visibleInFog, rivalInView, hiddenByWeave } from './fog-of-war.js';
import { nodeRoute, routeWaypoints } from './lanes.js';
import { drawCinderGate, drawControlledHero, MINIMAP_SHROUD, MINIMAP_MARKERS as MM } from './minimap.js';
import { cinderGateLandmarks } from './cinder-fortress-plan.js';
import {
  MMO_CLASSES, MMO_RACES, CLASS_ATTRS, CREATOR_PARTS, APPEARANCES, xpToMmoLevel, STASH_SLOTS,
  allocateLatticeNode, deallocateLatticeNode, rewireLattice, normalizeEquipment, characterAttributes,
  setLatticeNodeSet, canEquip, legalEquipment,
} from './mmo-characters.js';
import { loadMeta, charge, META_CURRENCY } from './meta.js';
import {
  ACTIONS, ACTIONS_BY_ID, BIND_CONTEXTS, keyLabel, abilityKeyLabel, bindKey, loadBinds, loadFeel,
  allConflicts, conflictsFor, setWasdCamera, screenShakeLevel,
} from './keybinds.js';
import { qualityStatusLabel } from './graphics-quality.js';
import {
  buildLattice, frontier, pathTo, canAllocate, canDeallocate, latticePoints,
  treeBonuses, originIdFor, SECTORS, DOCTRINES, rewireCost,
} from './skilltree.js';
import {
  EQUIP_SLOTS, slotPool, slotsForPool, itemLines, meetsRequirement, requirementText, ATTRIBUTES,
} from './items.js';
import { matchBlocksShell } from './shell-state.js';
import { NavRouter } from './nav/router.js';
import { shellMarkup } from './shell-markup.js';
import { icon, renderToasts, menuFocus } from './ui-kit.js';
import { menuPadEdge, navigateMenuPad } from './menu-pad.js';
import { playerPad } from './player-pad.js';
import { VENDORS, vendorEligibility, vendorRotation, vendorStock, vendorSellPrice, buyVendorItem, sellVendorItem } from './vendor.js';
import { runEconomyMutation } from './economy.js';
import { COMPONENTS, CRAFTING_MATERIALS, RECIPES, componentMods } from './crafting.js';
import { firstHourStep, equipmentPreview, compactDeltas, missionRewardSummary } from './first-hour.js';
import { QUICK_DEFAULTS, abilityBar, cultureExplain, leaderHeroKey, leaderRoster, survivalGoldHelp } from './first-run.js';
import { heroesByArtQuality } from './marine-hero-art.js';

const CRAFT_VENDOR_PRICES = { alloy_shard: 8, phase_flux: 18, prism_dust: 32, ascendant_core: 120 };
const modImpact = (mods = {}) => Object.entries(mods).filter(([, value]) => value).map(([key, value]) =>
  `+${value < 1 ? `${Math.round(value * 100)}%` : value} ${key}`).join(' · ') || 'No combat stat change';
const recipeCost = (recipe) => [
  `${recipe.cost.alloy} Alloy`,
  ...Object.entries(recipe.cost.materials || {}).map(([id, count]) => `${count} ${CRAFTING_MATERIALS[id]?.name || id}`),
].join(' · ');

// A player-authored name is the only free text in this UI. Names are written
// with textContent wherever possible; where markup has to be built, they go
// through here.
const escapeHtml = (value) => String(value == null ? '' : value)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

// String.repeat throws on a negative count. A saved rank one past the choice
// cap (or a negative rank) must not take the frame down with the pip row.
export function upgradePipMarkup(rank, max) {
  const cap = Math.max(0, max | 0);
  const filled = Math.max(0, Math.min(rank | 0, cap));
  return `${'●'.repeat(filled)}${'○'.repeat(cap - filled)}`;
}

// Orders reveal announced destinations, not a tracking feed for unseen enemies.
function knownSiegeOrders(game) {
  const objectives = castleQuestObjectives(game);
  if(!objectives.some(o => o.kind === 'miniboss')) return objectives;
  const vision = fogVisionSources(game);
  return objectives.map(o=>{
    if(o.kind!=='miniboss'||visibleInFog(vision,o.x,o.z))return o;
    return {...o,x:o.originX,z:o.originZ,progress:'Reported landing site'};
  });
}

// Keep the same text nodes between ticks. Overwriting an unchanged
// label still invalidates layout before the next battlefield pick.
function hudText(el, text) {
  if (el.textContent !== text) el.textContent = text;
}

function hudTitle(el, text) {
  if (el.title !== text) el.title = text;
}

export class UI {
  constructor(root, cb) {
    this.root = root;
    this.cb = cb;
    this.nav = new NavRouter();
    this.shell = this.nav;
    this._stance = null;
    this._nearestContact = null;
    this._upgradesOpen = false;
    this.pauseOpen = false;
    this._buildDOM();
  }

  _buildDOM() {
    this.root.innerHTML = shellMarkup();
    assembleBattleHUD(this.root);

    // ----- main menu -----
    const q = (s) => this.root.querySelector(s);
    q('#retry-guest-sync').onclick = () => this.cb.onRetryGuestSync?.();
    const minimap = q('#minimap-top');
    minimap.title = 'Click or drag to pan. Right-click to move. Arm attack-move, then click to confirm.';
    minimap.setAttribute('aria-label', `Battlefield minimap. ${minimap.title} The outlined arrow marks your hero.`);
    let minimapPointer = null;
    const minimapPoint = event => {
      const game = this._minimapGame;
      if (!game || game.over || !this.overlayHidden()) return null;
      const rect = minimap.getBoundingClientRect();
      if (!rect.width || !rect.height) return null;
      const fraction = (value, origin, size) => Math.max(0, Math.min(1, (value - origin) / size));
      return [fraction(event.clientX, rect.left, rect.width) * game.map.size,
        fraction(event.clientY, rect.top, rect.height) * game.map.size];
    };
    const lookOnMinimap = event => {
      const point = minimapPoint(event);
      if (point) this.cb.onLook?.(...point);
    };
    minimap.addEventListener('contextmenu', event => event.preventDefault());
    minimap.addEventListener('pointerdown', event => {
      if (event.button !== 0 && event.button !== 2) return;
      const point = minimapPoint(event);
      if (!point) return;
      event.preventDefault();
      if (this.cb.onMinimapOrder?.(...point, event.button, event.pointerType === 'touch')) return;
      if (event.button !== 0) return;
      minimapPointer = event.pointerId;
      // Synthetic pointers (tests, automation) have no active pointer to capture; a failed
      // capture must never abort the camera jump.
      if (event.isTrusted) {
        try { minimap.setPointerCapture(event.pointerId); } catch { /* capture is optional */ }
      }
      // Only snap the initial look. Dragging and tactical orders retain the
      // original coordinates even when they cross a marked Keep.
      const game = this._minimapGame;
      if (this._minimapAlerts?.length && this._awarenessGame === game) {
        const scale = game.map.size / minimap.getBoundingClientRect().width;
        const marker = nearestBattleMarker(this._minimapAlerts, point, 8 * scale);
        if (marker && castleBattleAlerts(game, this._awarenessSeat).some(a => a.owner === marker.owner && a.site === marker.site)) {
          this.cb.onLook?.(marker.x, marker.z);
          return;
        }
      }
      this.cb.onLook?.(...point);
    });
    minimap.addEventListener('pointermove', event => { if (event.pointerId === minimapPointer) lookOnMinimap(event); });
    const releaseMinimap = event => {
      if (event.pointerId !== minimapPointer) return;
      minimapPointer = null;
      if (minimap.hasPointerCapture(event.pointerId)) minimap.releasePointerCapture(event.pointerId);
    };
    minimap.addEventListener('pointerup', releaseMinimap);
    minimap.addEventListener('pointercancel', releaseMinimap);
    minimap.addEventListener('lostpointercapture', () => { minimapPointer = null; });
    const onInspectClick = event => {
      const drop = event.target.closest('[data-field-drop]');
      if (drop && !drop.disabled) this.cb.onDropFieldItem?.(Number(drop.dataset.fieldDrop), drop.dataset.itemKey);
      const moveToLoot = event.target.closest('[data-move-to-loot]');
      if (moveToLoot && !moveToLoot.disabled) this.cb.onMoveToLoot?.(Number(moveToLoot.dataset.moveToLoot));
      const group = event.target.closest('[data-build-group]');
      if (group && !group.disabled) this.cb.onBuildGroup?.({
        b: group.dataset.buildGroup, mode: group.dataset.mode, cost: Number(group.dataset.cost),
      });
      const gate = event.target.closest('[data-toggle-gate]');
      if (gate) this.cb.onToggleGate?.(Number(gate.dataset.toggleGate), gate.dataset.open === 'true');
      const door = event.target.closest('[data-reinforce-door]');
      if (door) this.cb.onReinforceDoor?.(Number(door.dataset.reinforceDoor));
      const building = event.target.closest('[data-inspect-building]');
      if (building) this.cb.onInspectBuilding?.(Number(building.dataset.inspectBuilding));
      const attack = event.target.closest('[data-attack-enemy]');
      if (attack && !attack.disabled) this.cb.onAttackEnemy?.(Number(attack.dataset.attackEnemy));
      const button=event.target.closest('[data-focus-enemy]');
      if(button && !button.disabled)this.cb.onFocusEnemy?.(button.dataset.focusEnemy==='clear'?null:Number(button.dataset.focusEnemy));
      const one = event.target.closest('[data-select-unit]');
      if (one) this.cb.onSelectUnit?.(Number(one.dataset.selectUnit));
      const command = event.target.closest('[data-command-id]');
      if (command && !command.disabled) this.cb.onCommandAction?.(command.dataset.commandId);
    };
    q('#battle-details-content').onclick = onInspectClick;
    q('#selection-card').onclick = onInspectClick;
    q('#build-commands').onclick = onInspectClick;
    const heroFace = q('#a-face');
    heroFace.onclick = () => this.cb.onSelectHero?.();
    heroFace.ondblclick = (event) => { event.preventDefault(); this.cb.onSelectHero?.({ center: true }); };
    this.roll = q('#hero-roll');
    this.roll.onclick = () => this.cb.onDodge?.();
    q('#camera-lock').onclick = () => this.cb.onCameraLock?.();
    q('#battle-details-close').onclick = () => { this._battlePanel = null; q('#battle-details').classList.add('hidden'); this.cb.onDetailsClose?.(); };
    const builderToggle = q('#builder-toggle'), builderOptions = q('#builder-options');
    const showBuilderMenu = (toggle, content, open) => {
      content.classList.toggle('hidden', !open);
      toggle.setAttribute('aria-expanded', String(open));
    };
    builderToggle.onclick = () => {
      showBuilderMenu(builderToggle, builderOptions, builderOptions.classList.contains('hidden'));
    };
    q('#builder-approve').onclick = () => {
      showBuilderMenu(builderToggle, builderOptions, false);
      this.cb.onApproveZone?.();
    };
    q('#builder-balanced').onclick = () => {
      showBuilderMenu(builderToggle, builderOptions, false);
      this.cb.onBuilder?.({ t: 'builderOrder', s: 'develop' });
    };
    q('#buildbar').onclick = event => {
      const approve = event.target.closest('[data-approve-zone]');
      if (approve && !approve.disabled) { this.cb.onApproveZone?.(); return; }
      const upgrade = event.target.closest('[data-upgrade-plot]');
      if (upgrade && !upgrade.disabled) { this.cb.onUpgradeSelection?.(); return; }
      const choice = event.target.closest('[data-builder-order]');
      if (!choice || choice.disabled) return;
      this.cb.onBuilder?.({ t: 'builderOrder', s: choice.dataset.builderOrder });
    };
    for (const kind of ['tower', 'wall']) {
      q('#builder-' + kind).onchange = event => this.cb.onBuilder?.({ t: 'builderDoctrine', kind, branch: event.target.value });
    }
    q('#builder-growth').onclick = event => {
      const id = Number(event.currentTarget.dataset.facility);
      if (!Number.isInteger(id)) return;
      showBuilderMenu(builderToggle, builderOptions, false);
      this.cb.onBuilderFacility?.(id);
    };
    q('#builder-pause').onclick = () => this.cb.onBuilder?.({t:'builderPause',on:!this._builderPaused});
    q('#builder-reserve').onchange = e => {const gold=Number(e.target.value);if(Number.isInteger(gold)&&gold>=0&&gold<=1000)this.cb.onBuilder?.({t:'builderReserve',gold});};
    const fieldPack = q('#a-pack');
    fieldPack.onclick = () => {
      this.showItemTooltip('field-pack');
      this._battlePanel = { mode: 'items' };
    };
    fieldPack.onpointermove = event => {
      if (event.pointerType === 'touch') return;
      const slot = event.target.closest('[data-pack-slot]');
      const key = slot && this._game?.heroes[this._p]?.pack?.[Number(slot.dataset.packSlot)];
      this.showItemTooltip('field-pack', key, event.clientX, event.clientY);
    };
    fieldPack.onpointerleave = () => this.showItemTooltip('field-pack');
    q('#a-items').onclick = () => { this._battlePanel = {mode:'items'}; };
    q('#account-close').onclick=()=>{
      q('#account-card').classList.add('hidden');
      this.focusTitleButton(this._accountButton || '#nav-account');
      this._accountButton = null;
    };
    const closeAffiliation = () => { q('#chapter-identity').classList.add('hidden'); q('#leader-faction').setAttribute('aria-expanded','false'); q('#leader-faction').focus(); };
    q('#leader-faction').onclick=()=>{ const open=q('#chapter-identity').classList.toggle('hidden')===false; q('#leader-faction').setAttribute('aria-expanded',String(open)); if(open) q('#chapter-identity-close').focus(); };
    q('#chapter-identity-close').onclick=closeAffiliation;
    q('#chapter-identity').addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();closeAffiliation();}});
    q('#world-back').onclick=()=>this._showScreen('main');
    this._syncSiegeTitle = bindSiegeTitle(this, heroesByArtQuality(), PORTRAITS);
    q('#m-daily').onclick = () => this.cb.onDailyOpen?.();
    q('#daily-play').onclick = () => { this._busy(q('#daily-play')); this.cb.onDailyPlay?.(); };
    q('#a-invite').onclick = () => { this._busy(q('#a-invite')); this.cb.onShareInvite?.(); };
    q('#a-google').onclick = () => { this._busy(q('#a-google')); this.cb.onSignIn && this.cb.onSignIn(); };
    q('#a-email-form').onsubmit = (event) => {
      event.preventDefault();
      this._busy(q('#a-email-submit'));
      if (this.cb.onEmailSignIn) this.cb.onEmailSignIn(q('#a-email').value);
    };
    q('#a-offline').onclick = () => { this._offlineAccepted = true; if (this.cb.onOfflineContinue) this.cb.onOfflineContinue(); };
    q('#a-credits').onclick = () => this._showScreen('credits');
    q('#a-settings').onclick = () => this._showScreen('settings');
    q('#cu-settings').onclick = () => this._showScreen('settings');
    const social = q('#social-panel');
    q('#social-content').append(q('#screen-squad'));
    q('#screen-squad').classList.remove('hidden', 'shell-screen');
    q('#social-toggle').onclick = () => this.openSocial();
    q('#social-close').onclick = () => social.close();
    q('#social-refresh').onclick = () => this.cb.onSocialOpen?.();
    social.addEventListener('close', () => { this.root.prepend(q('#toasts')); q('#social-toggle').setAttribute('aria-expanded','false'); this.cb.onSocialClose?.(); q('#social-toggle').focus(); });
    social.addEventListener('keydown', e => e.stopPropagation());
    q('#nav-armory').onclick = () => {
      if (this._sheetCharacter()) return this.showCharacterSheet('character');
      // Nothing to show yet: lead somewhere useful instead of a dead-end toast.
      if (this._signedIn) {
        this.showBanner('Create a character to open the Armory.', '', 2600);
        return this.showCharacterCreator();
      }
      this._accountButton = '#nav-armory';
      q('#account-card')?.classList.remove('hidden');
      this.showBanner('Sign in to create a character and open the Armory.', '', 3200);
    };
    q('#nav-account').onclick = () => {
      this._accountButton = '#nav-account';
      q('#account-card').classList.toggle('hidden');
    };
    q('#nav-home').onclick = () => this._playFromTitle();
    q('#leader-custom').onclick = () => this.cb.onCustomOpen?.();
    q('#leader-back').onclick = () => this._showScreen('account');
    q('#tab-campaign').onclick = () => this.cb.onCampaignMap && this.cb.onCampaignMap();
    q('#tab-coop').onclick = () => { this._playTab = 'coop'; this._showScreen('home'); };
    q('#tab-versus').onclick = () => { this._playTab = 'versus'; this._showScreen('home'); };
    q('#coop-arcade')?.addEventListener('click', () => { this.cb.onCustomOpen && this.cb.onCustomOpen(); });
    q('#system-labels').onclick = (event) => {
      const button = event.target.closest('[data-planet]');
      if (button) this.focusPlanet(button.dataset.planet);
    };
    q('#active-character').onclick = () => this._showScreen('main');
    this._wireMenuLists();
    q('#a-username-form').onsubmit = (e) => {
      e.preventDefault();
      this._busy(q('#a-username-form button'));
      const input = q('#a-username');
      if (this.cb.onUsername) this.cb.onUsername(input.value);
    };
    this._submitOnEnter('#a-username', () => q('#a-username-form').requestSubmit());
    this._submitOnEnter('#a-email', () => q('#a-email-form').requestSubmit());
    this._submitOnEnter('#chapter-name-input', () => q('#chapter-identity').requestSubmit());
    this._submitOnEnter('#creator-name', () => q('#character-create-form').requestSubmit());
    this._submitOnEnter('#q-chapter', () => q('#quick-form').requestSubmit());
    this._submitOnEnter('#q-founder', () => q('#quick-form').requestSubmit());
    q('#m-enter-world').onclick = () => this.cb.onCampaignMap && this.cb.onCampaignMap();
    q('#m-create-character').onclick = () => this.showCharacterCreator();
    q('#chapter-identity').onsubmit = e => { e.preventDefault(); this._busy(e.submitter); this.cb.onChapterSave?.({name:q('#chapter-name-input').value,color:q('#chapter-color').value,emblem:q('#chapter-emblem').value,culture:q('#chapter-culture').value}); };
    q('#chapter-culture').innerHTML=Object.entries(CHAPTER_CULTURES).map(([k,v])=>`<option value="${k}">${v.name} — ${v.desc}</option>`).join('');
    q('#chapter-color').innerHTML = Object.keys(CHAPTER_COLORS).map(k=>`<option value="${k}">${k}</option>`).join('');
    q('#chapter-emblem').innerHTML = Object.entries(CHAPTER_EMBLEMS).map(([k,v])=>`<option value="${k}">${v} ${k}</option>`).join('');
    q('#m-character-sheet').onclick = () => this.showCharacterSheet('character');
    q('#sheet-close').onclick = () => this._closeCharacterSheet();
    for (const tab of this.root.querySelectorAll('.sheet-tab')) {
      tab.onclick = () => { this._sheetTab = tab.dataset.tab; this._renderCharacterSheet(); };
    }
    q('#m-party').onclick = () => this.cb.onPartyOpen?.();
    q('#m-custom').onclick = () => { this._playTab = 'custom'; this.cb.onCustomOpen && this.cb.onCustomOpen(); };
    q('#m-delete-character').onclick = () => {
      const character = this._sheetCharacter();
      if (!character || character.chapterLeader) return;
      this._askConfirm({
        title: `Delete ${character.name}?`,
        copy: 'This cannot be undone.',
        confirm: 'DELETE CHARACTER',
        danger: true,
        run: () => this.cb.onCharacterDelete?.(character.id),
      });
    };
    q('#creator-cancel').onclick = () => {
      this._showScreen(this._profile?.mmoCharacters?.length ? 'main' : 'account');
    };
    q('#character-create-form').onsubmit = (event) => {
      event.preventDefault();
      if (this._creatorStep !== 5) { this._creatorStepTo(this._creatorStep + 1); return; }
      if (this.cb.onCharacterCreate) this.cb.onCharacterCreate({
        name: q('#creator-name').value,
        faction: { name:q('#creator-faction-name').value,culture:q('#creator-faction-culture').value,color:q('#creator-faction-color').value,emblem:q('#creator-faction-emblem').value },
        classKey: this._creatorClass || 'vanguard',
        appearance: this._creatorAppearance || 'iron',
        raceKey: this._creatorRace || 'human',
        customization: { ...(this._creatorParts || {}) },
      });
    };
    // Back out of the browser to where you walked in from.
    q('#cu-sign-in').onclick = () => {
      this._showScreen('account');
      q('#account-card').classList.remove('hidden');
      q('#a-google').focus();
    };
    q('#cu-back').onclick = () => this._backOverlay('title');
    for (const view of ['maps', 'rooms']) q('#cu-'+view+'-view').onclick = () => {
      const before = this._customView || 'maps';
      this._customQueries ||= {};
      this._customQueries[before] = q('#cu-search').value;
      this._customView = view;
      q('#cu-search').value = this._customQueries[view] || '';
      this._renderCustomRows();
      if (view === 'rooms') this.cb.onCustomRefresh?.();
    };
    q('#cu-browse').onclick = () => q('#cu-maps-view').click();
    q('#cu-bots').onclick = () => {
      if (this._playBriarfordFromRooms) return this._playBriarfordFromRooms();
      if (this.selectLongSiege()) this.openCastleBots({ screen:'custom', button:'#cu-bots' });
    };
    q('#cu-refresh').onclick = () => this.cb.onCustomRefresh && this.cb.onCustomRefresh();
    q('#cu-search').oninput = () => this._renderCustomRows();
    for (const filter of this.root.querySelectorAll('.custom-filter')) filter.onclick = () => {
      this._setCustomFilter(filter.dataset.filter);
      this._renderCustomRows(true);
    };
    q('#cu-rules').onchange = (event) => {
      if (!this._selectedArcadeMap) return;
      (this._pickedMapRules ||= {})[this._selectedArcadeMap.id] = event.target.value;
      this._renderCustomRows();
    };
    q('#cu-siege').onclick = () => {
      if (!q('#cu-feature').hidden && this.selectLongSiege()) q('#cu-join').click();
    };
    q('#cu-siege-host').onclick = () => {
      if (!q('#cu-feature').hidden && this.selectLongSiege()) q('#cu-invite').click();
    };
    q('#cu-join').onclick = () => {
      const map = this.selectedLobbyMap();
      if (!map?.supportsSolo) return;
      if (map.level === LANE_DUEL_ID || map.mode === 'battle-or-ally') this._stageLocalLobby(map, { screen:'custom', button:'#cu-join' });
      else this.cb.onCustomPlay?.(map);
    };
    q('#cu-stage').onclick = () => {
      const map = this.selectedLobbyMap();
      if (map) this._stageLocalLobby(map, { screen:'custom', button:'#cu-stage' });
    };
    q('#cu-join-live').onclick = () => {
      if (publicRoomAction(this._selectedCustomGame)) this.cb.onCustomJoin?.(this._selectedCustomGame);
    };
    q('#cu-invite').onclick = () => this.inviteCustomMap({ screen:'custom', button:'#cu-invite' });
    q('#cu-create').onclick = () => {
      const map = this.selectedLobbyMap();
      if (!map?.supportsHosting) return;
      this._customBattle = true;
      this.selectedMode = map.mode;
      this.selectedLevel = Number(map.level) || 1;
      this.cb.onCustomCreate?.({
        name: `${this._customHost || 'Host'}'s game`,
        mapId: map.level,
        mode: map.mode,
        mapName: map.name,
        visibility: q('#cu-visibility').value || 'public',
        difficulty: this.selectedDiff || 'normal',
        maxPlayers: 4,
      });
    };
    q('#m-logout').onclick = () => this.cb.onSignOut && this.cb.onSignOut();
    q('#solo-survival').onclick = () => this.showSetup({ mode: 'survival' });
    q('#solo-labyrinth').onclick = () => this.showSetup({ mode: 'labyrinth' });
    q('#s-back').onclick = () => {
      if (this._localHostSetup) { this._localHostSetup = false; this.cb.onCustomOpen?.(); return; }
      if (this._shareLive && this.cb.onShareLeave) { this.cb.onShareLeave(); return; }
      if (this._fromLobby) this._confirmRoomExit();
      else this._backOverlay('home');
    };
    q('#s-invite').onclick = () => this.inviteFromMenu(this._localHostSetup && this.nav.current().params.stagedFrom);
    q('#share-back').onclick = () => this.cb.onShareLeave?.();
    q('#room-confirm-cancel').onclick = () => { this._confirmRun=null; this._confirmContext=null; q('#room-confirm').classList.add('hidden'); };
    q('#room-confirm-leave').onclick = () => {
      q('#room-confirm').classList.add('hidden');
      const run = this._confirmContext === 'action' ? this._confirmRun : null;
      this._confirmRun = null;
      if (run) { run(); return; }
      if (this._confirmContext === 'match') {
        if (this.cb.onMatchLeave) this.cb.onMatchLeave();
      } else if (this.cb.onRoomLeave) this.cb.onRoomLeave();
    };
    for (const back of this.root.querySelectorAll('.info-back')) back.onclick = () => this._backOverlay();

    // ----- lobby -----
    for (const t of this.root.querySelectorAll('.ltab')) {
      t.onclick = () => {
        for (const o of this.root.querySelectorAll('.ltab')) o.classList.toggle('sel', o === t);
        for (const pane of ['games', 'lore', 'tips']) {
          this.root.querySelector('#l-tab-' + pane).classList.toggle('hidden', pane !== t.dataset.tab);
        }
      };
    }
    const chatSend = () => {
      const inp = q('#l-chatinput');
      if (inp.value.trim() && this.cb.onChatSend) this.cb.onChatSend(inp.value);
      inp.value = '';
    };
    q('#l-chatsend').onclick = chatSend;
    q('#l-chatinput').addEventListener('keydown', (e) => { if (e.key === 'Enter') chatSend(); });
    const addFriend = () => {
      const inp = q('#l-friendcode');
      if (inp.value.trim() && this.cb.onAddFriend) this.cb.onAddFriend(inp.value);
      inp.value = '';
    };
    q('#l-friendadd').onclick = addFriend;
    q('#l-friendcode').addEventListener('keydown', (e) => { if (e.key === 'Enter') addFriend(); });
    q('#l-create-pub').onclick = () => this.cb.onCreateGame && this.cb.onCreateGame('public');
    q('#l-create-priv').onclick = () => this.cb.onCreateGame && this.cb.onCreateGame('private');
    q('#l-create-join').onclick = () => this._showJoinCode();
    q('#l-manual').onclick = (e) => { e.preventDefault(); this.showSetup({ coop: true }); };
    q('#h-back').onclick = () => {
      if (this.pauseOpen) this._showScreen('pause');
      else this._backOverlay();
    };

    // ----- settings -----
    q('#p-settings').onclick = () => this._showScreen('settings');
    q('#set-back').onclick = () => this._backOverlay();
    for (const t of this.root.querySelectorAll('.stab')) {
      t.onclick = () => {
        for (const o of this.root.querySelectorAll('.stab')) o.classList.toggle('sel', o === t);
        this.root.querySelector('#set-pane-audio').classList.toggle('hidden', t.dataset.tab !== 'audio');
        this.root.querySelector('#set-pane-video').classList.toggle('hidden', t.dataset.tab !== 'video');
        this.root.querySelector('#set-pane-controls').classList.toggle('hidden', t.dataset.tab !== 'controls');
        if (t.dataset.tab === 'controls') this._renderKeybinds();
      };
    }
    for (const key of ['highContrast','largeText','reduceEffects']) {
      const box = q('#set-' + key);
      box.onchange = () => this.cb.onSettings?.({ [key]: box.checked });
    }
    q('#reset-chat').onclick = () => this._askConfirm({
      title:'Allow hidden senders?',
      copy:'Clear chat mutes in this tab and player blocks on this device.',
      confirm:'Allow', run: () => this.showBanner(restorePlayers() ? 'Messages restored.' : 'Could not clear stored blocks.'),
    });
    const vol = q('#set-vol'), mus = q('#set-music'), sfx = q('#set-sfx');
    // Show the current state before the first toggle; the saved settings may never arrive.
    q('#set-sfx-val').textContent = sfx.checked ? 'ON' : 'OFF';
    vol.oninput = () => {
      q('#set-vol-val').textContent = vol.value + '%';
      if (this.cb.onSettings) this.cb.onSettings({ volume: vol.value / 100 });
    };
    mus.oninput = () => {
      q('#set-music-val').textContent = mus.value + '%';
      if (this.cb.onSettings) this.cb.onSettings({ music: mus.value / 100 });
    };
    sfx.onchange = () => {
      q('#set-sfx-val').textContent = sfx.checked ? 'ON' : 'OFF';
      if (this.cb.onSettings) this.cb.onSettings({ sfx: sfx.checked });
    };
    for (const b of this.root.querySelectorAll('#set-quality .diffbtn')) {
      b.onclick = () => {
        if (this.cb.onSettings) this.cb.onSettings({ quality: b.dataset.q });
        else this._reflectQuality(b.dataset.q);
      };
    }

    // ----- pause menu -----
    q('#p-resume').onclick = () => this.cb.onResume();
    q('#p-guide').onclick = () => this.cb.onToggleGuide?.();
    q('#p-help').onclick = () => this._showScreen('help');
    q('#p-restart').onclick = () => {
      if (!this._soloCustomPause) { this.cb.onRestart(); return; }
      this._askConfirm({
        title: 'Restart this match?',
        copy: 'You’ll lose this match’s progress and start again with the same map, hero and difficulty.',
        confirm: 'Restart', danger: true, run: () => this.cb.onRestart(),
      });
      q('#room-confirm-cancel').focus();
    };
    q('#p-quit').onclick = () => this._confirmMatchExit();
    q('#p-invite').onclick = () => this.cb.onShareInvite?.();

    // ----- setup: hero cards -----
    // Best art first (sculpted GLB with LOD, kit GLB, no model); the roster
    // order is kept inside each tier so unlock order does not move.
    this.selectedHero = 'alexander';
    this.selectedLeader = 'alexander';
    const herorow = q('#herorow');
    for (const [key, h] of heroesByArtQuality()) {
      const card = document.createElement('button');
      card.className = 'herocard' + (key === this.selectedHero ? ' sel' : '');
      card.dataset.key = key;
      card.innerHTML = this._heroCardHtml(key, h);
      card.onclick = () => {
        if (card.disabled) return;
        if (this._customBattle) {
          this._hideTip();
          this.selectedLeader = null;
          this.selectedHero = key;
          this._markHero(key);
          this._renderAbilityPreview('#setup-abilities',key);
          this.cb.onHeroPick?.(key);
          return;
        }
        const choices = leaderRoster(this._profile).filter((entry) => entry.playable && leaderHeroKey(entry.key) === key);
        const leader = choices.find((entry) => entry.key === this.selectedLeader) || choices[0];
        if (leader) this._selectLeader(leader.key, { silent: true });
        else {
          this.selectedLeader = null;
          this.selectedHero = key;
          this._markHero(key);
          this._renderLeaderPick('#setup-leaders');
          this._renderAbilityPreview('#setup-abilities', key);
        }
        if (this.cb.onHeroPick) this.cb.onHeroPick(key);
      };
      card.onmouseenter = (e) => this._showTip(e, this._heroTip(h));
      card.onmousemove = (e) => this._moveTip(e);
      card.onmouseleave = () => this._hideTip();
      herorow.appendChild(card);
    }
    this._buildCharacterCreator();
    this._buildCharacterSelect();
    this._watchSetupFold();

    // ----- setup: levels & difficulty -----
    this.selectedLevel = 1;
    this._buildLevelRow(0);
    this.selectedDiff = 'normal';
    for (const seg of [q('#diffseg'), q('#play-diff')].filter(Boolean)) {
      for (const [key, d] of Object.entries(DIFFICULTY)) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'diffbtn' + (key === this.selectedDiff ? ' sel' : '');
        b.dataset.diff = key;
        b.innerHTML = `${d.label}<small>${key === 'casual' ? 'smaller hordes' : key === 'normal' ? 'the true experience' : 'good luck'}</small>`;
        b.onclick = () => this._chooseDifficulty(key);
        seg.appendChild(b);
      }
    }
    this._mirrorHeroRow('#play-heroes');
    // ----- setup: culture (base look + army) -----
    let savedCulture = null;
    try { savedCulture = localStorage.getItem('zillions.culture'); } catch (e) { /* private mode */ }
    this.selectedCulture = cultureKey(savedCulture);
    const cseg = q('#cultureseg');
    for (const [key, c] of Object.entries(CULTURE_ARMIES)) {
      const b = document.createElement('button');
      b.className = 'diffbtn' + (key === this.selectedCulture ? ' sel' : '');
      b.dataset.culture = key;
      b.innerHTML = `${c.name}<small>${c.banner}</small>`;
      const troops = ['soldier', 'ranger', 'sniper'].map((u) => c.units[u]?.name).filter(Boolean);
      b.title = `${c.blurb}${troops.length ? `\n${troops.join(' · ')}` : ''}`;
      b.onclick = () => {
        this.selectedCulture = key;
        this._refreshMatchOptions();
        try { localStorage.setItem('zillions.culture', key); } catch (e) { /* private mode */ }
        for (const el of cseg.children) el.classList.toggle('sel', el === b);
        this._showCultureDetail(key, '#culture-detail');
      };
      cseg.appendChild(b);
    }
    this._showCultureDetail(this.selectedCulture, '#culture-detail');
    this._renderLeaderPick('#setup-leaders');
    this._renderAbilityPreview('#setup-abilities', this.selectedHero);
    q('#s-start').onclick = () => { this._busy(q('#s-start')); this.cb.onStart(this.selectedDiff, this.selectedHero); };
    this._wireQuickSetup();
    this.root.addEventListener('pointerdown', (event) => {
      const button = event.target.closest('button');
      if (!button || button.disabled) return;
      button.classList.add('is-pressed');
      setTimeout(() => button.classList.remove('is-pressed'), 160);
    }, true);

    // ----- toolbar -----
    q('#b-pause').onclick = () => this.cb.onSpeed(0);
    for (const b of this.root.querySelectorAll('.speed')) b.onclick = () => this.cb.onSpeed(+b.dataset.s);
    q('#b-mute').onclick = () => this.cb.onMute();
    q('#b-quality').onclick = () => this.cb.onQuality && this.cb.onQuality();
    q('#b-menu').onclick = () => this.cb.onPause();
    q('#locate-keep').onclick = () => this.cb.onLocateKeep?.();
    q('#hero-indicator').onclick = () => this.cb.onCenterHero?.();
    this.pings = [];

    this.tooltip = q('#tooltip');
    this.banner = q('#banner');
    const gameChatSend = () => {
      const inp = q('#gamechat-input');
      if (inp.value.trim() && this.cb.onGameChatSend) this.cb.onGameChatSend(inp.value);
      inp.value = '';
      this.closeGameChat();
    };
    q('#gamechat-send').onclick = gameChatSend;
    q('#gamechat-input').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); gameChatSend(); }
      else if (e.key === 'Escape') { e.preventDefault(); this.closeGameChat(); }
    });
  }

  _lobbyWasOpen() {
    const l = this.root.querySelector('#screen-lobby');
    return l && !l.classList.contains('hidden');
  }

  _wireRoomChat() {
    const input = this.root.querySelector('#roomchat-input');
    const button = this.root.querySelector('#roomchat-send');
    if (!input || !button || input.dataset.wired) return;
    const send = () => {
      if (input.value.trim() && this.cb.onRoomChatSend) this.cb.onRoomChatSend(input.value);
      input.value = '';
    };
    button.onclick = send;
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        send();
      }
    });
    input.dataset.wired = '1';
  }

  _wireRoomReady() {
    const button = this.root.querySelector('#room-ready');
    if (!button || button.dataset.wired) return;
    button.onclick = () => this.cb.onRoomReady && this.cb.onRoomReady(button.dataset.ready !== '1');
    button.dataset.wired = '1';
  }

  setRoomReady({ visible = false, ready = false } = {}) {
    const button = this.root.querySelector('#room-ready');
    if (!button) return;
    button.classList.toggle('hidden', !visible);
    button.classList.toggle('sel', ready);
    button.dataset.ready = ready ? '1' : '0';
    button.setAttribute('aria-pressed', String(ready));
    button.textContent = ready ? 'Ready · Undo' : 'Ready';
    const setup = this.root.querySelector('#screen-setup.match-lobby');
    setup?.classList.toggle('match-guest-ready', visible);
  }

  setRoomReconnect({ visible = false, label = 'RECONNECT' } = {}) {
    const button = this.root.querySelector('#room-reconnect');
    if (!button) return;
    button.classList.toggle('hidden', !visible);
    button.textContent = label;
  }

  setRoomExit({ isHost = false } = {}) {
    this._roomExitHost = !!isHost;
    const button = this.root.querySelector('#s-back');
    if (!button || !this._fromLobby) return;
    button.textContent = 'Back';
    button.classList.toggle('danger', isHost);
  }

  _confirmRoomExit() {
    this._confirmRun = null;
    const host = !!this._roomExitHost;
    this._confirmContext = 'room';
    const dialog = this.root.querySelector('#room-confirm');
    dialog.querySelector('#room-confirm-title').textContent = host ? 'Close lobby for everyone?' : 'Leave this lobby?';
    dialog.querySelector('#room-confirm-copy').textContent = host
      ? 'This removes every player and permanently closes the room.'
      : 'Your seat will be released so another player can join.';
    dialog.querySelector('#room-confirm-leave').textContent = host ? 'CLOSE LOBBY' : 'LEAVE LOBBY';
    dialog.classList.remove('hidden');
  }

  setMatchExit(role = null) {
    this._matchExitRole = role;
    const button = this.root.querySelector('#p-quit');
    if (!button) return;
    button.textContent = role === 'host' ? '⛔  END MATCH FOR EVERYONE' : role === 'guest' ? '🚪  LEAVE MATCH' : '🚪  QUIT TO MENU';
  }

  _confirmMatchExit() {
    this._confirmRun = null;
    if (!this._matchExitRole) {
      if (this.cb.onQuit) this.cb.onQuit();
      return;
    }
    const host = this._matchExitRole === 'host';
    this._confirmContext = 'match';
    const dialog = this.root.querySelector('#room-confirm');
    dialog.querySelector('#room-confirm-title').textContent = host ? 'End match for everyone?' : 'Leave this match?';
    dialog.querySelector('#room-confirm-copy').textContent = host
      ? 'The shared battle ends immediately for every player.'
      : 'Your hero will remain under simulation control. You can rejoin while the room is active.';
    dialog.querySelector('#room-confirm-leave').textContent = host ? 'END MATCH' : 'LEAVE MATCH';
    dialog.classList.remove('hidden');
  }

  showRoomCountdown(value) {
    const button = this.root.querySelector('#s-start');
    if (!button) return;
    button.textContent = Number(value) > 0 ? `⚔️  BATTLE STARTS IN ${value}` : '⚔️  LAUNCHING…';
    button.disabled = true;
    button.classList.add('disabled');
  }

  activateStart() {
    // Countdown presentation deliberately disables the button. HTMLElement
    // click() is a no-op on a disabled button, so launch through the same
    // callback directly and guard duplicate countdown completions.
    if (this._startActivated) return;
    this._startActivated = true;
    this.cb.onStart(this.selectedDiff, this.selectedHero);
  }

  showLobby() {
    this._playTab = 'custom';
    this._showScreen('custom');
  }

  onlineStatus(text) {
    const el = this.root.querySelector('#online-status');
    if (el) el.innerHTML = text;
  }

  setStartButton({ text, disabled = false, title = '' } = {}) {
    const btn = this.root.querySelector('#s-start');
    if (!btn) return;
    if (text) btn.textContent = text;
    btn.disabled = !!disabled;
    btn.classList.toggle('disabled', !!disabled);
    btn.title = title || '';
  }

  // The mode chips shown in multiplayer setups. Solo entry cards already ARE
  // the mode choice, so the chips only appear for co-op and online rooms.
  _renderModeSeg(mode, show) {
    const seg = this.root.querySelector('#modeseg');
    seg.classList.toggle('hidden', !show);
    if (!show) return;
    if (!seg.dataset.init) {
      seg.dataset.init = '1';
      seg.innerHTML = [
        ['campaign', '⚔️ Iron Rain'], ['survival', '💀 Survival'], ['labyrinth', '🌀 Labyrinth'],
      ].map(([key, label]) => `<button class="tbtn modechip" data-mode="${key}">${label}</button>`).join('');
      for (const chip of seg.querySelectorAll('.modechip')) {
        chip.onclick = () => this.cb.onModePick && this.cb.onModePick(chip.dataset.mode);
      }
    }
    for (const chip of seg.querySelectorAll('.modechip')) {
      chip.classList.toggle('sel', chip.dataset.mode === mode);
    }
  }

  _startCopyFor(mode) {
    if (this.root.querySelector('#screen-setup.match-lobby')) return 'Start match';
    if (mode==='battle-or-ally')return 'START BATTLE OR ALLY';
    return mode === 'survival'
      ? '▶  START — SURVIVE AS LONG AS YOU CAN'
      : mode === 'labyrinth'
      ? '▶  DESCEND — CLEAR THE TRIAL'
      : '▶  START — TAKE THE PLANET';
  }

  // Switch the open setup screen to another war mode: reselect the chip,
  // rebuild the battlefield roster for that mode, refresh the start copy.
  // Called only by whoever owns the setup (the host, or a solo/manual player).
  applySetupMode(mode) {
    if ((this.selectedMode || 'campaign') === mode) return;
    this.selectedMode = mode;
    this._syncChapterHeroChoice(mode);
    this._renderModeSeg(mode, !this.root.querySelector('#modeseg').classList.contains('hidden'));
    this._buildLevelRow(this._campaignCleared || 0, this._customBattle || mode !== 'campaign', mode);
    this.setStartButton({ text: this._startCopyFor(mode), disabled: false, title: '' });
  }

  setRoomSettings({ level = 1, difficulty = 'normal', isHost = false, mode = null } = {}) {
    // The host may retarget the room to another mode; every peer's setup
    // screen follows, rebuilding the battlefield roster before reselecting.
    if (mode && (this.selectedMode || 'campaign') !== mode) this.applySetupMode(mode);
    this.selectedLevel = Number(level) || 1;
    this.selectedDiff = difficulty;
    this._refreshMatchOptions();
    const setup = this.root.querySelector('#screen-setup');
    setup?.classList.toggle('room-host', !!isHost);
    setup?.classList.toggle('room-guest', !isHost);
    for (const chip of this.root.querySelectorAll('#modeseg .modechip')) {
      chip.disabled = !isHost;
      if (!isHost) chip.title = 'The host controls the war mode.';
    }
    for (const card of this.root.querySelectorAll('#levelrow .levelcard')) {
      card.classList.toggle('sel', Number(card.dataset.level) === this.selectedLevel);
      card.disabled = isHost ? card.classList.contains('locked') : true;
      if (!isHost) card.title = 'The host controls the battlefield.';
    }
    for (const button of this.root.querySelectorAll('#diffseg .diffbtn')) {
      const key = [...this.root.querySelectorAll('#diffseg .diffbtn')].indexOf(button);
      const diffKey = Object.keys(DIFFICULTY)[key];
      button.classList.toggle('sel', diffKey === difficulty);
      button.disabled = !isHost;
      if (!isHost) button.title = 'The host controls difficulty.';
    }
  }

  openSocial() {
    const panel = this.root.querySelector('#social-panel');
    panel.append(this.root.querySelector('#toasts'));
    if (!panel.open) panel.showModal();
    this.root.querySelector('#social-toggle').setAttribute('aria-expanded','true');
    this.cb.onSocialOpen?.();
  }

  socialStatus(text) { this.root.querySelector('#social-status').textContent = text; }

  socialParty(party) {
    const box = this.root.querySelector('#social-party-roster');
    box.replaceChildren();
    if (!party) { box.textContent = 'No party yet. Create one or join with an invite.'; return; }
    for (const member of party.members || []) {
      const row = document.createElement('div'); row.className = 'social-member';
      row.textContent = `${member.id === party.leaderId ? '★ ' : '◈ '}@${member.name}`; box.append(row);
    }
  }

  _showScreen(name) {
    this.closeHeroHall?.();
    if (name === 'squad') { this.openSocial(); return; }
    if (this.cb.isMatchLive?.() && matchBlocksShell(name)) return;
    this.root.querySelector('#social-panel')?.close();
    this._battlePanel = null;
    this.root.querySelector('#builder-controls')?.classList.add('hidden');
    this.root.querySelector('#battle-details')?.classList.add('hidden');
    const ov = this.root.querySelector('#overlay');
    if (name !== 'results') this._clearVictory();
    try { this.nav.push(name); }
    catch (error) {
      if (!String(error?.message || '').includes('route_blocked_in_match')) throw error;
      return;
    }
    if (ov) ov.classList.remove('hidden');
    this._spellBar?.dismiss();
    this.conquestDeck?.score.dialog.close();
    this.conquestDeck?.field?.menu.close();
    const screen = this.nav.screen();
    this._lastScreen = screen || name;
    this._paintScreen(screen);
    this._syncChrome();
  }

  _paintScreen(name) {
    const previous = this.root.querySelector('.shell-screen:not(.hidden)')?.id;
    const opener = document.activeElement;
    if (previous === 'screen-account' && name !== 'account') {
      this._titleReturn = opener?.matches('#a-play,#a-settings,#a-daily,#a-credits,#a-join') ? opener : null;
    }
    if (name === 'account') {
      this._syncSiegeTitle?.();
      this.refreshSoloSaves();
    }
    // One Friends trigger, in the header while browsing, global elsewhere.
    const social=this.root.querySelector('#social-entry'), slot=this.root.querySelector('#cu-social-area');
    if (name==='custom' && social && slot && social.parentNode!==slot) slot.append(social);
    else if (name!=='custom' && social && slot && social.parentNode===slot) this.root.prepend(social);
    this.cb.onWorldVisibility?.(name === 'overworld');
    for (const id of ['account', 'main', 'home', 'overworld', 'character-create', 'character-sheet', 'custom', 'quick', 'setup', 'help', 'pause', 'settings', 'credits', 'daily', 'share', 'results']) {
      const el = this.root.querySelector('#screen-' + id);
      if (el) el.classList.toggle('hidden', id !== name);
    }
    if (name === 'account' && this._titleReturn) {
      if (this._titleReturn.getClientRects().length) this.focusTitleButton('#'+this._titleReturn.id);
      this._titleReturn = null;
    } else if (name === 'custom' && previous === 'screen-settings') {
      this.root.querySelector('#cu-settings')?.focus({preventScroll:true});
    }
    if (name === 'help') {
      // initHUD keeps the last game around after quitting. Menu help must
      // only use it when opened from a live battle.
      const game = this.pauseOpen && this._game;
      const guide = game?.conquest ? 'conquest' : game?.mode === 'labyrinth' ? 'labyrinth' : 'siege';
      const panel = this.root.querySelector('#screen-help');
      for (const block of panel.querySelectorAll('[data-guide]')) {
        const active = block.dataset.guide === guide;
        block.classList.toggle('hidden', !active);
        if (active) panel.querySelector('h2').textContent = block.dataset.title;
      }
      panel.querySelector('[data-solo-route]').hidden = !this.cb.canSaveSolo?.();
      panel.scrollTop = 0;
    }
  }

  _backOverlay(fallback = 'home') {
    if (this.nav.modal) this.nav.closeModal();
    else if (this.nav.stack.length > 1) this.nav.back();
    else this.nav.replace(fallback === 'main' ? 'characters' : fallback);
    this.root.querySelector('#overlay')?.classList.remove('hidden');
    this._lastScreen = this.nav.screen() || fallback;
    this._paintScreen(this.nav.screen());
    this._syncChrome();
  }

  _stageLocalLobby(map, stagedFrom, slots) {
    this.cb.onLocalLobby?.(map, slots);
    // A local setup can later become a shared room without changing screens.
    if (this._localHostSetup && this._lastScreen === 'setup') this.nav.push('setup', { stagedFrom });
  }

  inviteCustomMap(origin) {
    const map = this.selectedLobbyMap();
    if (!map?.supportsHosting) return;
    this._customBattle = true;
    this.selectedMode = map.mode;
    this.selectedLevel = Number(map.level) || 1;
    return this.inviteFromMenu(origin);
  }

  async inviteFromMenu(inviteFrom) {
    await this.cb.onShareInvite?.();
    // Only tag a successfully opened host setup. Reloads and guest links
    // have no menu origin and keep their normal leave behavior.
    if (inviteFrom && this._shareLive && this._lastScreen === 'setup') {
      this.nav.push('setup', { inviteFrom });
    }
  }

  focusTitleButton(selector) {
    for (const btn of this.root.querySelectorAll('#screen-account .is-focus')) btn.classList.remove('is-focus');
    const button = this.root.querySelector(selector);
    button.classList.add('is-focus');
    button.focus({ preventScroll:true });
  }

  back() {
    const account=this.root.querySelector('#account-card');
    if (this.nav.current().name==='title' && !account?.classList.contains('hidden')) return this.root.querySelector('#account-close').click();
    if (this.nav.modal) this.nav.closeModal();
    else if (['share','setup'].includes(this.nav.current().name) && this._shareLive && !this._localHostSetup && this.cb.onShareLeave) {
      if (this.root.querySelector('dialog[open]')) return;
      if (this.root.querySelector('#room-confirm:not(.hidden)')) return this.root.querySelector('#room-confirm-cancel').click();
      return this.cb.onShareLeave();
    } else if (this.nav.stack.length > 1) this.nav.back();
    else if (this.nav.current().name==='title') return this.backFromTitle?.();
    else return;
    this.root.querySelector('#overlay')?.classList.remove('hidden');
    this._lastScreen = this.nav.screen();
    this._paintScreen(this.nav.screen());
    this._syncChrome();
  }

  _syncChrome() {
    const name = this.nav.current().name;
    const pauseMenu = name === 'pause' || (this.nav.inMatch && (name === 'help' || name === 'settings'));
    this.root.querySelector('#shell-chrome')?.classList.toggle('hidden', !!this.nav.inMatch && !pauseMenu);
    this.root.querySelector('#party-strip')?.classList.toggle('hidden', !!this.nav.inMatch || !['title','overworld','home'].includes(name));
    const showTabs = name === 'home';
    this.root.querySelector('#shell-tabs')?.classList.toggle('hidden', !showTabs);
    const tab = name === 'overworld' ? 'campaign' : name === 'custom' ? 'custom' : (this._playTab || 'campaign');
    for (const button of this.root.querySelectorAll('#shell-tabs button')) {
      button.classList.toggle('is-on', button.dataset.tab === tab);
    }
    if (name === 'home') {
      const panel = this._playTab || 'campaign';
      for (const node of this.root.querySelectorAll('#screen-home [data-panel]')) {
        node.classList.toggle('hidden', node.dataset.panel !== panel);
      }
    }
    const alloy = this.root.querySelector('#sys-alloy');
    if (alloy) alloy.textContent = String(loadMeta().currency ?? 0);
    const party = this.root.querySelector('#sys-party');
    if (party) party.textContent = 'Party';
  }

  _askConfirm({ title, copy, confirm, danger = false, run }) {
    const dialog = this.root.querySelector('#room-confirm');
    dialog.querySelector('#room-confirm-title').textContent = title;
    dialog.querySelector('#room-confirm-copy').textContent = copy || '';
    const yes = dialog.querySelector('#room-confirm-leave');
    yes.textContent = confirm || 'Confirm';
    yes.classList.toggle('danger', !!danger);
    this._confirmContext = 'action';
    this._confirmRun = run;
    dialog.classList.remove('hidden');
  }

  _playFromTitle() {
    this.cb.onLeaderEntry?.();
    this.cb.onCustomOpen?.();
  }

  _chooseDifficulty(key) {
    this.selectedDiff = key;
    this._diffPicked = true;
    for (const button of this.root.querySelectorAll('#diffseg .diffbtn, #play-diff .diffbtn')) {
      button.classList.toggle('sel', button.dataset.diff === key);
    }
    this._syncCustomPicks();
    this._refreshMatchOptions();
    if (this._lastScreen === 'custom') this._renderCustomRows();
    this.cb.onDifficultyPick?.(key);
  }

  _refreshMatchOptions() {
    const summary = this.root.querySelector('#match-options-summary');
    if (!summary) return;
    const culture = this.selectedMode === 'labyrinth' || summary.closest('.briarford-room') ? '' : CULTURE_ARMIES[this.selectedCulture]?.name;
    const hero = HEROES[this.selectedHero];
    const name = hero && summary.closest('.briarford-room') ? bannerName(hero) : hero?.name;
    summary.textContent = [name, culture, DIFFICULTY[this.selectedDiff]?.label].filter(Boolean).join(' · ');
  }

  _markHero(key) {
    this._syncCustomPicks();
    // Continue uses the saved hero, even after changing the new-game pick.
    const tip = this.root.querySelector('#cu-detail .trial-practice');
    if (tip && this.root.querySelector('#cu-continue').hidden) tip.textContent = trialPractice(key);
    this._refreshMatchOptions();
    for (const card of this.root.querySelectorAll('.herocard')) card.classList.toggle('sel', card.dataset.key === key);
  }

  _mirrorHeroRow(selector) {
    const source = this.root.querySelector('#herorow');
    const target = this.root.querySelector(selector);
    if (!source || !target) return;
    target.replaceChildren(...[...source.children].map((card) => {
      const copy = card.cloneNode(true);
      copy.onclick = () => card.click();
      copy.onmouseenter = (event) => card.onmouseenter?.(event);
      copy.onmousemove = (event) => card.onmousemove?.(event);
      copy.onmouseleave = () => card.onmouseleave?.();
      return copy;
    }));
  }

  _menuActions() {
    if (this.root.querySelector('dialog[open], #account-card:not(.hidden)')) return null;
    const list = [...this.root.querySelectorAll('.menu-list')].find(node => node.offsetParent);
    return list?.closest('.title-screen') || list;
  }

  _wireMenuLists() {
    window.addEventListener('keydown', (event) => {
      if (event.defaultPrevented) return;
      if (event.target && /^(INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName)) return;
      if (!['ArrowDown', 'ArrowUp', 'Enter'].includes(event.key)) return;
      if (event.key === 'Enter' && event.target?.closest('button,a[href]')) return;
      const list = this._menuActions();
      if (!list) return;
      if (event.key === 'Enter') {
        const focused = list.querySelector('.is-focus');
        if (focused) { event.preventDefault(); focused.click(); }
        return;
      }
      event.preventDefault();
      menuFocus(list, event.key === 'ArrowDown' ? 1 : -1);
    });
  }

  pollMenuPad() {
    const pad = playerPad();
    if (!pad) return;
    const { state, action } = menuPadEdge(pad, this._pad);
    this._pad = state;
    if (!action || navigateMenuPad(this.root, action)) return;
    const list = this._menuActions();
    if (!list) return;
    if (action === 'back' && list.matches('.title-screen')) return this.back();
    if (action === 'up' || action === 'left') menuFocus(list, -1, true);
    if (action === 'down' || action === 'right') menuFocus(list, 1, true);
    if (action === 'accept') {
      const focused = list.querySelector('.is-focus');
      if (focused?.getClientRects().length) focused.click();
      else menuFocus(list, 1);
    }
  }

  showOverworld() {
    this._playTab = 'campaign';
    this._focusedPlanet = 'earth';
    this._showScreen('overworld');
    this._renderChapter();
    this.focusPlanet('earth');
  }

  focusPlanet(id) {
    this._focusedPlanet = id || 'earth';
    for (const button of this.root.querySelectorAll('#system-labels .system-label')) {
      button.classList.toggle('is-on', button.dataset.planet === this._focusedPlanet);
    }
    const earth = this._focusedPlanet === 'earth';
    const map = this.root.querySelector('#chapter-map');
    const objective = this.root.querySelector('#chapter-objective');
    const blurb = this.root.querySelector('#planet-blurb');
    map?.classList.toggle('hidden', !earth);
    objective?.classList.toggle('hidden', !earth);
    if (blurb) {
      const copy = {
        cinder: 'Cinder is a contested colony. Travel there is not built.',
        verge: 'Verge keeps its hives in the dark. The moon is not open.',
        reach: 'The Reach is the frontier past Earth. It is not open.',
      };
      blurb.textContent = earth ? '' : `${copy[this._focusedPlanet] || 'This world is not open.'} Coming soon.`;
      blurb.classList.toggle('hidden', earth);
    }
    if (earth) this._renderChapter();
  }

  showCustomBrowser({ games = [], offline = false, loading = false, signInRequired = false, hostName = '' } = {}) {
    // Custom Games hero picks must not create or rebind a saved world leader.
    this._customBattle = true;
    // Retiring a campaign lock here must update the source cards too: the
    // browser mirrors forward clicks to them.
    for(const card of this.root.querySelectorAll('#herorow .herocard, #play-heroes .herocard')) {
      card.disabled=false;card.classList.remove('hidden');
      const h=HEROES[card.dataset.key];
      card.querySelector('b').textContent=h.name;card.querySelector('small').textContent=h.tagline;
      card.onmouseenter=e=>{if(!window.matchMedia('(hover: none)').matches)this._showTip(e,this._heroTip(h));};
      card.querySelector('.hface')?.classList.remove('hidden');
    }
    this.refreshSoloSaves();
    this._customHost = hostName;
    this._loadHeroPortraits();
    this._customGames = offline ? [] : games;
    this._customOffline = offline;
    this._customLoading = loading;
    this._customSignInRequired = signInRequired;
    this._customFilter = this._customFilter || 'all';
    if (!this._customInitialized) {
      this._customInitialized = true;
      let last;
      try { last = localStorage.getItem('zillions:last-custom-map'); } catch {}
      const maps = this._arcadeMaps();
      if (last === 'campaign-' + LANE_DUEL_ID) {
        last = 'study-' + LANE_TEST_ID;
        (this._pickedMapRules ||= {})[last] = 'duel';
      } else if (last?.startsWith('battle-or-ally-')) {
        last = 'study-' + last.slice('battle-or-ally-'.length);
        (this._pickedMapRules ||= {})[last] = 'battle-or-ally';
      } else if (last?.startsWith('campaign-') && !maps.some(map => map.id === last)) {
        last = 'study-' + last.slice('campaign-'.length);
      }
      this._selectedArcadeMap = maps.find(m => m.id === last) || maps.find(m => m.id === 'campaign-1');
    }
    this._displayedMap = null;
    this._renderCustomRows();
    if (!this._mapListSize && typeof ResizeObserver === 'function') {
      this._mapListSize = new ResizeObserver(() => this._revealSelectedMap());
      this._mapListSize.observe(this.root.querySelector('#screen-custom .custom-list-panel'));
    }
  }

  // The list scrolls inside .play-scroll on desktop, inside the list panel
  // on a phone. Keep the map beside its details without scrolling the page.
  _revealSelectedMap() {
    const row = this.root.querySelector('#cu-list .selected');
    if (!row?.getClientRects().length) return;
    for (const scroller of [row.closest('.play-scroll'), row.closest('.custom-list-panel')]) {
      if (scroller.scrollHeight <= scroller.clientHeight) continue;
      const { top, height } = row.getBoundingClientRect();
      const offset = top - scroller.getBoundingClientRect().top;
      if (offset < 0 || offset + height > scroller.clientHeight) {
        scroller.scrollTop += offset - (scroller.clientHeight - height) / 2;
      }
    }
  }

  setPlayersOnline(count) {
    const badge = this.root.querySelector('#players-online');
    const known = Number.isInteger(count) && count >= 0;
    const total = count >= 100 ? '100+' : count;
    const label = known ? `${total} online` : 'Online —';
    if (badge.textContent === label) return;
    badge.textContent = label;
    badge.classList.toggle('available', known);
    badge.title = known ? 'Signed-in commanders active in the last two minutes' : 'Online player count unavailable';
    badge.setAttribute('aria-label', known ? `${total} players online` : badge.title);
  }

  _arcadeMaps() {
    const includeLocal = globalThis.__castleThreeSeatPreview === true
      && ['localhost', '127.0.0.1', '[::1]'].includes(globalThis.location?.hostname);
    return customMapCatalog({ includeLocal });
  }

  _modeLabel(mode,level) {
    return CUSTOM_CATEGORY_LABEL[customCategory(mode, level ? levelById(level) : null)];
  }

  selectedLobbyMap() {
    const map = this._selectedArcadeMap;
    const selected = map?.rulesets?.find(rule => rule.key === this._pickedMapRules?.[map.id]);
    if (!selected) return map;
    const { key, label, ...overrides } = selected;
    return { ...map, ...overrides };
  }

  _setCustomFilter(category) {
    this._customFilter = category;
    for (const filter of this.root.querySelectorAll('.custom-filter')) {
      const selected = filter.dataset.filter === category;
      filter.classList.toggle('sel', selected);
      filter.setAttribute('aria-pressed', String(selected));
    }
  }

  refreshSoloSaves() {
    this._soloSaves = soloSummaries();
    const save = this._soloSaves[0];
    const button = this.root.querySelector('#a-continue');
    if (!button) return;
    button.hidden = !save;
    if (!save) {
      button.onclick = null;
      if (button.classList.contains('is-focus')) {
        button.classList.remove('is-focus');
        this.root.querySelector('.story-home #a-story, #a-guided:not([hidden]), #a-solo:not([hidden] *)')?.classList.add('is-focus');
      }
    }
    if (save) {
      button.textContent = 'Resume scenario · ' + save.map.name.replace(/^(Iron Rain — |Lane Test — |Trial of the )/, '');
      button.title = `${HEROES[save.hero].name} · ${DIFFICULTY[save.diff].label} · ${formatTime(save.time)} on this device`;
      button.onclick = () => this.cb.onContinueSolo?.(save.map);
    }
  }

  lastScenarioDifficulty() {
    return lastSoloDifficulty(this.selectedLobbyMap());
  }

  _refreshMapRecords(save) {
    const map = this.selectedLobbyMap();
    const line = this.root.querySelector('#cu-record');
    if (!line || !map) return;
    const progress = soloProgress(map, this.selectedDiff);
    if (progress) {
      line.insertAdjacentHTML('afterend', soloRoutePanel(progress, escapeHtml, false, save?.hero || this.selectedHero));
      const suggestion = this.root.querySelector('#cu-suggested');
      if (suggestion) suggestion.onclick = () => this.browseScenario(progress.suggested);
    }
    const record = progress?.current.record;
    line.hidden = !record;
    if (!record) return;
    const label = map.mode === 'survival' ? 'Best threat ' + record.best : record.cleared ? 'Cleared' : 'Uncleared';
    line.textContent = `${label} · ${record.plays} solo ${record.plays === 1 ? 'run' : 'runs'} on ${DIFFICULTY[this.selectedDiff].label}`;
  }

  selectScenario(map) {
    this._customInitialized = true;
    this._customQueries ||= {};
    this._customQueries.maps = this.root.querySelector('#cu-search').value = '';
    this._customView = 'maps';
    this._setCustomFilter('all');
    this._selectedArcadeMap = map;
    if (map.rulesets) (this._pickedMapRules ||= {})[map.id] = map.rulesets[0].key;
  }

  browseScenario(map) {
    this.selectScenario(map);
    this._setCustomFilter(map.route.key);
    this._renderCustomRows();
    const selected = this.root.querySelector('#cu-list .selected');
    selected?.focus({ preventScroll: true });
    selected?.scrollIntoView({ block: 'nearest' });
    this.root.querySelector('#cu-detail').scrollTop = 0;
  }

  selectLongSiege() {
    const siege = this._arcadeMaps().find(map => map.level === CASTLE_FLAGSHIP_ID);
    if (!siege?.supportsSolo) return null;
    const search = this.root.querySelector('#cu-search');
    this._customQueries ||= {};
    if (this._customView === 'rooms') this._customQueries.rooms = search.value;
    this._customView = 'maps';
    this._customQueries.maps = search.value = '';
    this._setCustomFilter('all');
    // Battle or Ally shares this map. The shortcuts always use the siege rules.
    (this._pickedMapRules ||= {})[siege.id] = 'siege';
    this._selectedArcadeMap = siege;
    this._renderCustomRows();
    return this.selectedLobbyMap();
  }

  // The library groups existing scenarios without changing their IDs, rules
  // or the suggested order of maps inside a route.
  _customSections(catalog, filter, query) {
    const sections = [
      ['campaign', 'Sieges', 'Claim a gold flag. Build a Keep and destroy the hives.'],
      ['labyrinth', 'Dungeon trials', 'Choose a path, clear four chambers and slay the boss.'],
      ['outposts', 'Lane battles', 'Escort a wave or challenge a rival to a duel.'],
      ['survival', 'Survival', 'Hold your Keep against endless waves.'],
      ['iron-rain', 'Iron Rain', 'Fight the invasion or compete for control of the ruins.'],
      ['explore', 'Explorations', 'Explore local previews.'],
    ].map(([key, title, goal]) => ({ key, title, goal, maps: [], total: 0 }));
    const previews = sections.find(section => section.key === 'explore');
    for (const map of catalog) {
      const section = sections.find(group => group.key === map.route?.key) || previews;
      section.total++;
      if (filter !== 'all' && section.key !== filter) continue;
      const variants = map.rulesets?.map(rule => rule.label).join(' ');
      // Keep earlier map names and mode labels searchable, even when the
      // player sees a shorter name in the list.
      const terms = [map.name, this._customMapTitle(map), section.title, map.route?.title, map.route?.role, variants,
        this._modeLabel(map.mode, map.level), map.level === CASTLE_FLAGSHIP_ID ? 'Custom Castle Defense CCD' : ''];
      if (!query || terms.join(' ').toLowerCase().includes(query)) section.maps.push(map);
    }
    return sections;
  }

  _customMapTitle(map) {
    if (map.localOnly) return map.name.replace(/ — Terrain Study$/, '') + ' · Exploration';
    return (map.name || map.mapName).replace(/^Lane Test — /, '').replace(/^Trial of the /, 'The ');
  }

  _customRoomMode(setup) {
    if (setup.level === LANE_DUEL_ID) return 'Duel';
    if (setup.level === LANE_TEST_ID) return 'Lane practice';
    if (setup.mode === 'labyrinth') return 'Dungeon trials';
    const category = customCategory(setup.mode, levelById(setup.level));
    return category === 'campaign' ? 'Sieges' : CUSTOM_CATEGORY_LABEL[category];
  }

  _customStartGuide(map) {
    if (map.level === LANE_DUEL_ID) return ['Duel · 1v1', 'Set up a duel against a bot or invite a friend.'];
    if (map.mode === 'battle-or-ally') return ['Rival Keeps · 2–4 players', 'Set up opposing teams or invite friends by link.'];
    if (!map.supportsHosting) return ['Solo only', 'Pick a hero and difficulty to start.'];
    return ['Solo or co-op · ' + map.players + ' players', 'Set up a game with bots or invite friends by link.'];
  }

  _customMapRow(map, active) {
    const selected = active?.id === map.id;
    const displayed = selected ? active : map;
    const row = document.createElement('button');
    row.type = 'button';
    row.className = 'custom-map-row' + (selected ? ' selected' : '');
    const route = map.route;
    const prefix = route && this._customFilter !== 'all' ? collectionName(route) + ' ' : '';
    const step = route?.total > 1 ? `${prefix}${route.number}/${route.total} · ` : '';
    const saved = this._soloSaves?.some(save =>
      save.map.level === displayed.level && save.map.mode === displayed.mode);
    const record = soloRecord(displayed, this.selectedDiff);
    const status = saved ? 'Saved here' : record && map.mode === 'survival' ? 'Best threat ' + record.best
      : record?.cleared ? 'Cleared' : record ? 'Retry' : '';
    const otherRule = map.rulesets?.find(rule => (rule.mode || map.mode) !== displayed.mode);
    const hint = otherRule ? 'Switch rules for ' + otherRule.label
      : map.rulesets?.map(rule => rule.label).join(' · ') || route?.role || (map.localOnly ? 'Solo preview' : map.rules);
    row.classList.toggle('solo-played', !!status);
    row.innerHTML = `<span class="custom-map-icon" aria-hidden="true"><canvas width="48" height="48"></canvas></span>
      <span><b>${escapeHtml(this._customMapTitle(displayed))}</b><small>${escapeHtml(step + (status || hint || ''))}</small></span>
      <span class="custom-player-count" aria-label="Players ${displayed.players}">${displayed.players}</span>`;
    row.setAttribute('aria-pressed', String(selected));
    row.onclick = () => {
      this._selectedArcadeMap = map;
      this._renderCustomRows();
      this.root.querySelector('#cu-list .selected')?.focus({ preventScroll: true });
    };
    return row;
  }

  _customMapDetail(map, overline) {
    const route = map.route;
    const expedition = map.level === CASTLE_FLAGSHIP_ID;
    const collection = expedition ? 'Expedition' : route ? collectionName(route) : 'Explorations';
    const step = route?.total > 1 ? ` · ${route.number} of ${route.total}` : '';
    const title = expedition ? route.title : this._customMapTitle(map);
    const description = expedition ? scenarioBrief(levelById(map.level), map.mode).blurb : map.description;
    return `${overline(escapeHtml(collection + step))}
      <div class="custom-map-preview"></div><h2>${escapeHtml(title)}</h2>
      <p>${escapeHtml(description)}</p><p id="cu-record" hidden></p>
      ${map.rules && !map.localOnly ? `<p class="custom-map-rules">${escapeHtml(map.rules)}</p>` : ''}`;
  }

  _renderCustomRows(selectFirst = false) {
    const rooms = this._customView === 'rooms';
    this.root.querySelector('#screen-custom').classList.toggle('cu-rooms', rooms);
    for (const view of ['maps', 'rooms']) this.root.querySelector('#cu-'+view+'-view').setAttribute('aria-pressed', String(view === (rooms ? 'rooms' : 'maps')));
    this.root.querySelector('#cu-sign-in').hidden = !rooms || !this._customSignInRequired;
    this.root.querySelector('#cu-search').placeholder = rooms ? 'Lobby or host' : 'Map name';
    this._syncCustomPicks();
    const box = this.root.querySelector('#cu-list');
    const liveBox = this.root.querySelector('#cu-live');
    const note = this.root.querySelector('#cu-note');
    const detail = this.root.querySelector('#cu-detail-copy');
    const play = this.root.querySelector('#cu-join');
    const host = this.root.querySelector('#cu-create');
    const join = this.root.querySelector('#cu-join-live');
    const query = (this.root.querySelector('#cu-search')?.value || '').trim().toLowerCase();
    const roomQuery = rooms ? query : (this._customQueries?.rooms || '').trim().toLowerCase();
    const mapQuery = rooms ? (this._customQueries?.maps || '').trim().toLowerCase() : query;
    const catalog = this._arcadeMaps();
    const sections = this._customSections(catalog, this._customFilter, mapQuery);
    for (const section of sections) {
      const filter = this.root.querySelector(`#cu-mode-filters [data-filter="${section.key}"]`);
      filter.hidden = !section.total;
      filter.dataset.total = section.total;
    }
    this.root.querySelector('#cu-mode-filters [data-filter="all"]').dataset.total = catalog.length;
    const maps = sections.flatMap(section => section.maps);
    const featured = maps.find(map => map.level === CASTLE_FLAGSHIP_ID);
    this.root.querySelector('#cu-feature').hidden = rooms || !!mapQuery || !featured?.supportsSolo;
    this.root.querySelector('#cu-siege-host').hidden = !featured?.supportsHosting;
    // A filtered-out map must not stay playable.
    this._selectedArcadeMap = maps.find((map) => map.id === this._selectedArcadeMap?.id) || (selectFirst && maps[0]) || null;
    this._customThumbObserver?.disconnect();
    if (!this._customThumbObserver && typeof IntersectionObserver === 'function') {
      this._customThumbObserver = new IntersectionObserver((entries, observer) => {
        for (const { target, isIntersecting } of entries) {
          if (!isIntersecting) continue;
          observer.unobserve(target);
          this._queueLevelThumb(levelById(Number(target.dataset.level)), target, false);
        }
      });
    }
    box.replaceChildren();
    const map = this.selectedLobbyMap();
    for (const section of sections) {
      if (!section.maps.length) continue;
      const heading = document.createElement('h3');
      heading.className = 'custom-section';
      heading.innerHTML = `${escapeHtml(section.title)} <span>${escapeHtml(section.goal)}</span>`;
      box.append(heading);
      for (const scenario of section.maps) {
        const row = this._customMapRow(scenario, map);
        box.appendChild(row);
        if (!rooms) {
          const thumbnail = row.querySelector('canvas');
          thumbnail.dataset.level = scenario.level;
          if (this._customThumbObserver) this._customThumbObserver.observe(thumbnail);
          else this._queueLevelThumb(levelById(scenario.level), thumbnail, false);
        }
      }
    }
    const guide = this.root.querySelector('#cu-play-guide');
    guide.hidden = rooms || !map;
    if (!guide.hidden) {
      const [label, hint] = this._customStartGuide(map);
      guide.querySelector('strong').textContent = label;
      guide.querySelector('span').textContent = hint;
    }
    const games = (this._customGames || []).filter((game) => {
      const open = game.status === 'open';
      if (!open && !['starting', 'in_game'].includes(game.status)) return false;
      if (!roomQuery) return true;
      const setup = publicRoomSetup(game);
      return `${game.name} ${game.host_name} ${setup.mapName} ${this._customMapTitle(setup)} ${this._customRoomMode(setup)} ${setup.mode} ${setup.difficulty}`.toLowerCase().includes(roomQuery);
    });
    // Refresh and search must drop a room that is no longer listed.
    const fallback = !!this._playBriarfordFromRooms;
    this.root.querySelector('#cu-empty').hidden = !rooms || !!this._customLoading || games.some(publicRoomAction)
      || (!fallback && !catalog.some(map => map.level === CASTLE_FLAGSHIP_ID));
    this.root.querySelector('#cu-bots').textContent = fallback ? 'Play Briarford with bots' : 'Play with bots';
    this._selectedCustomGame = games.find((game) => game.id === this._selectedCustomGame?.id) || null;
    liveBox?.replaceChildren();
    for (const game of games) {
      const incompatible = game.protocol_compatible === false;
      const row = document.createElement('button');
      row.type = 'button';
      row.className = `custom-live-row${this._selectedCustomGame?.id === game.id ? ' selected' : ''}`;
      row.disabled = incompatible;
      const setup = publicRoomSetup(game);
      const open = game.status === 'open';
      const full = Number(game.players) >= Number(game.max_players || 4);
      row.innerHTML = `<span><b>${escapeHtml(game.name || `${game.host_name}'s game`)}</b><small>@${escapeHtml(game.host_name || 'unknown')}</small></span><span>${escapeHtml(this._customMapTitle(setup))}<small>${this._customRoomMode(setup)} · ${(DIFFICULTY[setup.difficulty] || DIFFICULTY.normal).label}</small></span><span class="custom-player-count" aria-label="${game.players || 1} of ${game.max_players || 4} players">${game.players || 1}/${game.max_players || 4}</span><span class="custom-status ${open ? 'open' : 'playing'}">${incompatible ? 'Update' : open ? (full ? 'Full' : 'Open') : game.status === 'starting' ? 'Starting' : 'In progress'}</span>`;
      row.setAttribute('aria-pressed', String(game.id === this._selectedCustomGame?.id));
      row.onclick = () => { this._selectedCustomGame = game; this._renderCustomRows(); liveBox?.querySelector('.selected')?.focus({preventScroll:true}); };
      liveBox?.appendChild(row);
    }
    const game = this._selectedCustomGame;
    this.root.querySelector('#cu-detail').classList.toggle('cu-no-room', rooms && !game);
    const resume = this.root.querySelector('#cu-continue');
    const save = !rooms && map && this._soloSaves?.find(item => item.map.level === map.level && item.map.mode === map.mode);
    resume.hidden = !save;
    resume.onclick = save ? () => this.cb.onContinueSolo?.(save.map) : null;
    if (save) resume.textContent = `Continue · ${HEROES[save.hero].name} · ${DIFFICULTY[save.diff].label} · ${formatTime(save.time)}`;
    if (detail) {
      const showGame = rooms && game;
      const roomSetup = showGame ? publicRoomSetup(game) : null;
      const scenario = roomSetup || (!rooms && map);
      const enemy = scenario ? scriptedOpponent(levelById(scenario.level), scenario.mode) : null;
      const opponent = enemy ? `<span class="scripted-opponent"><span>Computer opponent</span><strong>${escapeHtml(enemy)}</strong></span>` : '';
      const overline = label => `<div class="custom-detail-overline"><span class="modeeyebrow">${label}</span>${opponent}</div>`;
      detail.innerHTML = showGame
        ? `${overline('LOBBY')}<h2>${escapeHtml(game.name || 'Game')}</h2><p>${escapeHtml(this._customMapTitle(roomSetup))} · ${(DIFFICULTY[roomSetup.difficulty] || DIFFICULTY.normal).label}</p><dl><div><dt>HOST</dt><dd>@${escapeHtml(game.host_name || 'unknown')}</dd></div><div><dt>PLAYERS</dt><dd>${game.players || 1}/${game.max_players || 4}</dd></div></dl>`
        : rooms ? '<h2>Join a lobby</h2><p>Select a listed lobby, or use an invite code.</p>' : map
          ? this._customMapDetail(map, overline)
          : '<span class="modeeyebrow">MAP</span><h2>Choose a map</h2><p>Pick a map and a mode, then play alone or with a friend.</p>';
      if (save) {
        // Keep Continue beside the map name, before the longer description.
        detail.querySelector('h2').after(resume, detail.querySelector('.custom-map-preview'));
      } else detail.after(resume);
      if (map && !rooms && map.id !== this._displayedMap) detail.parentElement.scrollTop = 0;
    }
    if (map && !rooms) {
      this._customMapPreview(map.level);
      this._refreshMapRecords(save);
    }
    this._displayedMap = rooms ? null : map?.id;
    this.root.querySelector('#cu-invite').disabled = !map?.supportsHosting;
    const rules = this.root.querySelector('#cu-rules');
    const options = map?.rulesets;
    this.root.querySelector('#cu-opponent').hidden = rooms || !options?.length;
    if (options?.length) {
      if (rules.dataset.map !== map.id) {
        rules.dataset.map = map.id;
        rules.setAttribute('aria-label', map.laneRules ? 'Twin Outposts rules' : 'Iron Rain rules');
        rules.replaceChildren(...options.map(rule => new Option(rule.label, rule.key)));
      }
      rules.value = this._pickedMapRules?.[map.id] || options[0].key;
    }
    const stage = this.root.querySelector('#cu-stage');
    stage.hidden = rooms || !map || map.level === LANE_DUEL_ID || lobbySeatLimit(map.level, map.mode) < 2;
    if (play) {
      play.textContent = save ? 'Start over' : map?.level === LANE_DUEL_ID ? 'Set up duel' : 'Play solo';
      play.classList.toggle('primary', !save);
      resume.classList.toggle('primary', !!save);
      stage.classList.toggle('primary', !!map && !map.supportsSolo);
      play.hidden = map?.mode === 'battle-or-ally';
      play.disabled = !map?.supportsSolo;
    }
    if (host) { host.textContent = 'Host game'; host.disabled = !map?.supportsHosting; }
    this.root.querySelector('#l-create-join').disabled = !!this._customOffline || !!this._customSignInRequired;
    if (join) {
      const action = publicRoomAction(game);
      join.textContent = action || 'Join';
      join.disabled = !action;
      join.hidden = join.disabled;
    }
    if (note) {
      note.classList.toggle('offline', rooms && !this._customLoading && !!this._customOffline);
      const mapCopy = maps.length ? '' : 'No maps match.';
      const gameCopy = this._customLoading ? 'Looking for public lobbies…' : this._customSignInRequired ? 'Sign in to browse public lobbies.' : this._customOffline
        ? 'Public lobbies are unavailable. Try Refresh or play with bots.'
        : games.length ? '' : query ? 'No matching lobbies.' : 'No public lobbies yet.';
      note.textContent = rooms ? gameCopy : mapCopy;
    }
    if (this._displayedMap) this._revealSelectedMap();
  }

  _syncCustomPicks() {
    if (this._customBattle) {
      this.cb.onCharacterPreview?.({matchPick:true,proxyHero:this.selectedHero,canvasId:'cu-selected-preview'});
      if (this._lastScreen==='setup') this.cb.onCharacterPreview?.({matchPick:true,proxyHero:this.selectedHero,canvasId:'setup-preview-canvas'});
    }
    this.root.querySelector('#cu-hero-name').textContent = HEROES[this.selectedHero]?.name || '';
    this.root.querySelector('#cu-diff-name').textContent = DIFFICULTY[this.selectedDiff]?.label || this.selectedDiff || 'Normal';
  }

  _customMapPreview(level) {
    const host = this.root.querySelector('#cu-detail .custom-map-preview');
    if (!host) return;
    const canvas = document.createElement('canvas'); canvas.width = 160; canvas.height = 160;
    canvas.setAttribute('aria-label', 'Battlefield preview'); host.replaceChildren(canvas);
    this._queueLevelThumb(levelById(Number(level) || 1), canvas, false);
  }

  customCreatePanel(open, selectedMap = null) {
    const panel = this.root.querySelector('#cu-create-panel');
    if (!panel) return;
    panel.classList.toggle('hidden', !open);
    if (!open) return;
    this._customMaps = [...LABYRINTH_LEVELS.map((level) => ({ value: `lab-${level.id}`, level: level.id, mode: 'labyrinth', name: `🌀 ${level.name}` })), ...LEVELS.map((level) => ({ value: `lv-${level.id}`, level: level.id, mode: 'campaign', name: `⚔️ ${level.name}` }))];
    this._customMaps.push({ value: 'survival-1', level: 1, mode: 'survival', name: '💀 Endless Siege' });
    this._customMaps.push({ value: `survival-${CAULDRON_ID}`, level: CAULDRON_ID, mode: 'survival', name: '☠️ The Cauldron' });
    this._customMaps.push({ value: `survival-${SPILLWAY_ID}`, level: SPILLWAY_ID, mode: 'survival', name: '🌊 The Spillway' });
    this.root.querySelector('#cu-map').innerHTML = this._customMaps.map((map) => `<option value="${map.value}">${map.name}</option>`).join('');
    if (selectedMap) this.root.querySelector('#cu-map').value = `${selectedMap.mode === 'labyrinth' ? 'lab' : selectedMap.mode === 'campaign' ? 'lv' : 'survival'}-${selectedMap.level}`;
    const diff = this.root.querySelector('#cu-diff'); diff.innerHTML = '';
    for (const [key, value] of Object.entries(DIFFICULTY)) { const button = document.createElement('button'); button.className = `diffbtn${key === 'normal' ? ' sel' : ''}`; button.textContent = value.label; button.onclick = () => { this._cuDiff = key; for (const other of diff.children) other.classList.toggle('sel', other === button); }; diff.appendChild(button); }
    this._cuDiff = 'normal';
    const max = this.root.querySelector('#cu-max'); max.innerHTML = '';
    for (const count of [1, 2, 3, 4]) { const button = document.createElement('button'); button.className = `diffbtn${count === 4 ? ' sel' : ''}`; button.textContent = String(count); button.onclick = () => { this._cuMax = count; for (const other of max.children) other.classList.toggle('sel', other === button); }; max.appendChild(button); }
    this._cuMax = 4; this.root.querySelector('#cu-name').value = ''; this.root.querySelector('#cu-name').focus();
  }

  _buildCharacterCreator() {
    const classes = this.root.querySelector('#creator-classes');
    const appearances = this.root.querySelector('#creator-appearance');
    const races = this.root.querySelector('#creator-races');
    if (!classes || !appearances || !races) return;
    this._creatorClass = 'vanguard';
    this._creatorAppearance = 'iron';
    this._creatorRace = 'human';
    this._creatorParts = {};
    for (const [key, race] of Object.entries(MMO_RACES)) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = `creator-race${key === this._creatorRace ? ' sel' : ''}`;
      button.innerHTML = `<i>${race.icon}</i><span><b>${race.name}</b><small>${race.passive} · ${race.desc}</small></span>`;
      button.onclick = () => {
        this._creatorRace = key;
        this._creatorParts = {};
        for (const entry of races.children) entry.classList.toggle('sel', entry === button);
        this._buildCreatorParts();
        this._renderCreatorSummary();
      };
      races.appendChild(button);
    }
    for (const [key, klass] of Object.entries(MMO_CLASSES)) {
      if (!klass.ready) continue;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = `creator-class${key === this._creatorClass ? ' sel' : ''}`;
      button.dataset.key = key;
      button.innerHTML = `<i>${klass.icon}</i><span><b>${klass.name}</b><small>${klass.role}</small></span>`;
      button.onclick = () => {
        this._creatorClass = key;
        for (const entry of classes.children) entry.classList.toggle('sel', entry === button);
        this._renderCreatorSummary();
      };
      classes.appendChild(button);
    }
    for (const [key, appearance] of Object.entries(APPEARANCES)) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = `creator-swatch${key === this._creatorAppearance ? ' sel' : ''}`;
      button.dataset.key = key;
      button.style.setProperty('--swatch', appearance.color);
      button.innerHTML = `<i></i><span>${appearance.name}</span>`;
      button.onclick = () => {
        this._creatorAppearance = key;
        for (const entry of appearances.children) entry.classList.toggle('sel', entry === button);
        this._renderCreatorSummary();
      };
      appearances.appendChild(button);
    }
    const q = s => this.root.querySelector(s);
    q('#leader-archetypes').innerHTML = LEADER_ARCHETYPES.map(h => `<button type="button" disabled class="archetype-soon"><b>${h.name}</b><small>${h.role}</small><em>Coming soon</em></button>`).join('');
    const steps = ['Origin','Appearance','Archetype','Background','Affiliation','Review'];
    q('#creator-steps').innerHTML = steps.map((name,i)=>`<button type="button" data-step="${i}">${i+1}. ${name}</button>`).join('');
    for (const b of q('#creator-steps').children) b.onclick=()=>this._creatorStepTo(Number(b.dataset.step));
    q('#creator-back').onclick=()=>this._creatorStepTo(this._creatorStep-1);
    q('#creator-next').onclick=()=>this._creatorStepTo(this._creatorStep+1);
    for(const [id, entries] of [['culture',CHAPTER_CULTURES],['color',CHAPTER_COLORS],['emblem',CHAPTER_EMBLEMS]]) {
      q('#creator-faction-'+id).innerHTML=Object.entries(entries).map(([key,v])=>`<option value="${key}">${id==='culture'?v.name:id==='emblem'?v+' '+key:key}</option>`).join('');
      q('#creator-faction-'+id).onchange=()=>this._creatorStepTo(this._creatorStep);
    }
    this._buildCreatorParts();
    this._renderCreatorSummary();
  }

  _buildCreatorParts() {
    const root = this.root.querySelector('#creator-parts');
    if (!root) return;
    root.innerHTML = '';
    const defs = CREATOR_PARTS[this._creatorRace || 'human'];
    for (const [part, values] of Object.entries(defs)) {
      const field = document.createElement('fieldset');
      field.innerHTML = `<legend>${part.toUpperCase()}</legend><div class="creator-part-options"></div>`;
      const row = field.querySelector('div');
      this._creatorParts[part] = values.includes(this._creatorParts[part]) ? this._creatorParts[part] : values[0];
      for (const value of values) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = `creator-part${value === this._creatorParts[part] ? ' sel' : ''}`;
        button.textContent = value.replace(/-/g, ' ');
        button.onclick = () => {
          this._creatorParts[part] = value;
          for (const entry of row.children) entry.classList.toggle('sel', entry === button);
          this._renderCreatorSummary();
        };
        row.appendChild(button);
      }
      root.appendChild(field);
    }
  }

  _renderCreatorSummary() {
    const klass = MMO_CLASSES[this._creatorClass || 'vanguard'];
    const appearance = APPEARANCES[this._creatorAppearance || 'iron'];
    const race = MMO_RACES[this._creatorRace || 'human'];
    const summary = this.root.querySelector('#creator-summary');
    const raceMods = Object.entries(race.mods || {}).map(([key, value]) => `${value > 0 ? '+' : ''}${value} ${key}`).join(' · ');
    if (summary) summary.innerHTML = `<b>${race.icon} ${race.name} ${klass.name}</b><span>${klass.role}</span><small>${race.desc} ${race.passive}: ${raceMods}. ${klass.resource} is your combat resource. Appearance choices do not change power.</small>`;
    const preview = this.root.querySelector('#creator-preview');
    if (preview) {
      preview.dataset.race = this._creatorRace || 'human';
      preview.dataset.body = this._creatorParts?.body || '';
      preview.dataset.head = this._creatorParts?.head || '';
      preview.dataset.legs = this._creatorParts?.legs || '';
      preview.style.setProperty('--creator-color', appearance.color);
    }
    this.cb.onCharacterPreview?.({
      raceKey: this._creatorRace || 'human',
      appearance: this._creatorAppearance || 'iron',
      customization: { ...(this._creatorParts || {}) },
      equipment: {}, canvasId: 'creator-preview-canvas',
      proxyHero: klass.proxy, classKey: this._creatorClass || 'vanguard',
    });
    const raceLabel = this.root.querySelector('#creator-preview-race');
    if (raceLabel) raceLabel.textContent = race.name.toUpperCase();
  }

  _showCharacterCreator() {
    this._showScreen('main');
    this.root.querySelector('#chapter-identity').classList.remove('hidden');
    this.root.querySelector('#chapter-name-input').focus();
  }

  showCharacterCreator() {
    const q=s=>this.root.querySelector(s), identity=chapterIdentity(this._profile?.chapter);
    q('#creator-name').value='';
    this._creatorAppearance=identity.color;
    this._creatorRace='human'; this._creatorParts={}; this._buildCreatorParts();
    for(const b of q('#creator-races').children)b.classList.toggle('sel',b.textContent.includes('Human'));
    for(const swatch of this.root.querySelectorAll('.creator-swatch'))swatch.classList.toggle('sel',swatch.dataset.key===this._creatorAppearance);
    for(const key of ['name','culture','color','emblem']){const el=q('#creator-faction-'+key);el.value=identity[key]||'';el.disabled=!!identity.name;}
    q('#creator-faction-note').textContent=identity.name ? 'Your characters share this expedition banner.' : 'Choose a banner for your expedition. Your commander remains independent.';
    this._renderCreatorSummary();
    this._creatorStepTo(0);
    this._showScreen('character-create');
  }

  _creatorStepTo(index) {
    this._creatorStep=Math.max(0,Math.min(5,index||0));
    const q=s=>this.root.querySelector(s), names=['Origin','Appearance','Archetype','Background','Affiliation','Review'];
    for(const panel of this.root.querySelectorAll('[data-creator-step]'))panel.classList.toggle('hidden',Number(panel.dataset.creatorStep)!==this._creatorStep);
    for(const b of q('#creator-steps').children){b.classList.toggle('is-on',Number(b.dataset.step)===this._creatorStep);b.setAttribute('aria-current',Number(b.dataset.step)===this._creatorStep?'step':'false');}
    q('#creator-step-title').textContent=names[this._creatorStep];
    q('#creator-back').disabled=this._creatorStep===0;
    q('#creator-next').classList.toggle('hidden',this._creatorStep===5);
    q('#creator-submit').classList.toggle('hidden',this._creatorStep!==5);
    q('#creator-name').required=this._creatorStep===5;
    const banner=q('#creator-banner-preview'); banner.textContent=CHAPTER_EMBLEMS[q('#creator-faction-emblem').value]||'✦';banner.style.background=CHAPTER_COLORS[q('#creator-faction-color').value]||CHAPTER_COLORS.cobalt;
    q('#creator-review').textContent=`${MMO_RACES[this._creatorRace]?.name || 'Human'} Vanguard · ${q('#creator-faction-name').value || 'Independent expedition'}. Begin in the frontier. Your character and equipment persist between missions.`;
  }

  _renderChapter() {
    const q = s => this.root.querySelector(s), p = this._profile || {};
    const identity = chapterIdentity(p.chapter), count = conquestCount(p);
    q('#chapter-title').textContent = 'Your leaders';
    q('#screen-main').style.setProperty('--chapter-color', CHAPTER_COLORS[identity.color]);
    q('#chapter-territory').textContent = `${Math.min(count,5)}/5 Earth cities held${count>5 ? ` · ${count-5} frontier victories` : ''}`;
    q('#chapter-earth-status').textContent = count>=5 ? 'SECURED · FRONTIER OPEN' : 'LIBERATION CAMPAIGN';
    if (document.activeElement?.closest('#chapter-identity') == null) {
      q('#chapter-name-input').value = identity.name;
      q('#chapter-color').value = identity.color;
      q('#chapter-emblem').value = identity.emblem;
      q('#chapter-culture').value = identity.culture;
    }
    q('#chapter-identity').classList.add('hidden');
    q('#leader-faction').setAttribute('aria-expanded','false');
    const cities = chapterCities(p);
    q('#chapter-map').innerHTML = `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M15 68 L34 40 L53 66 L73 36 L87 62" /></svg>` + cities.map(c=>`<button class="chapter-city ${c.status}" data-city="${c.level}" style="--x:${c.x}%;--y:${c.y}%" ${c.status==='locked'?'disabled':''} aria-label="${c.name}: ${c.status}"><i>${c.status==='held'?'✓':c.status==='frontier'?'⚑':'○'}</i><b>${c.name}</b><small>${c.status==='held'?'Held':c.status==='frontier'?'Next conquest':'Locked'}</small></button>`).join('');
    for (const button of q('#chapter-map').querySelectorAll('[data-city]')) {
      button.onclick = () => {
        const city = cities.find((entry) => String(entry.level) === button.dataset.city);
        this._selectSite(city);
      };
    }
    const next=cities.find(c=>c.status==='frontier');
    const recruitment=next?.recruits.length ? `Unlock ${next.recruits.map(key=>HEROES[key].name).join(', ')}.` : '';
    const reward=next?.level===5 ? `${recruitment} Open frontier expeditions beyond Earth.`.trim() : recruitment || 'Secure the city and advance your chapter.';
    q('#chapter-objective').innerHTML=next ? `<b>${next.kind} · ${next.name}</b><p>${escapeHtml(reward)}</p><button class="menubtn primary" id="chapter-next">ASSAULT ${next.name.toUpperCase()}</button>` : `<b>Earth belongs to your chapter.</b><p>Your spaceport opens expeditions beyond Earth. Revisit a held city or push into the frontier.</p><button class="menubtn primary" id="chapter-next">FRONTIER EXPEDITION</button>`;
    q('#chapter-next').disabled=!(p.mmoCharacters||[]).length;
    q('#chapter-next').onclick=()=>this.cb.onChapterMission?.(next?.level || count+1);
    q('#chapter-services').innerHTML=`<button data-service="shop"><b>Quartermaster</b><span>Armory · shared Alloy</span></button><button data-service="crafting"><b>Forge</b><span>Equipment & sockets</span></button><button data-service="lattice"><b>War council</b><span>Leader skills</span></button>`;
    for(const b of q('#chapter-services').querySelectorAll('button')){b.disabled=!(p.mmoCharacters||[]).length;b.onclick=()=>this.showCharacterSheet(b.dataset.service);}
    const recruits=q('#chapter-recruits');
    recruits.innerHTML=CHAPTER_LEADERS.filter(l=>!leaderRecord(p,l.key)).map(l=>`<button type="button" data-recruit="${l.key}" ${recruitmentAllowed(p,l.key)?'':'disabled'}><b>${escapeHtml(HEROES[l.key].name)}</b><span>${recruitmentAllowed(p,l.key)?'Recruit':!leaderAvailable(p,l.key)?`Capture ${cities[l.capture-1]?.name}`:'Restricted by faction culture'}</span></button>`).join('');
    for(const b of recruits.querySelectorAll('button')) b.onclick=()=>this.cb.onChapterRecruit?.(b.dataset.recruit);
    this._selectSite(next || cities.find((entry) => entry.status !== 'locked') || null);
    const alloy = q('#sys-alloy');
    if (alloy) alloy.textContent = String(loadMeta().currency ?? 0);
  }

  _selectSite(city) {
    const assault = this.root.querySelector('#site-assault');
    if (!assault) return;
    if (!city) { assault.disabled = true; assault.textContent = 'Assault'; return; }
    assault.disabled = city.status === 'locked';
    assault.classList.toggle('hidden', city.status === 'frontier' || city.status === 'locked');
    assault.textContent = city.status === 'held' ? `Revisit ${city.name}` : `Assault ${city.name}`;
    assault.onclick = () => { if (!assault.disabled) this.cb.onChapterMission?.(city.level); };
  }

  _buildCharacterSelect() {
    const list = this.root.querySelector('#character-list');
    if (!list) return;
    this._renderChapter();
    list.innerHTML = '';
    const p=this._profile||{}, characters=p.mmoCharacters||[], founder=chapterFounder(p);
    for (const c of characters) {
      const b=document.createElement('button');b.className='character-row';b.dataset.id=c.id;
      b.innerHTML=`<span class="roster-sigil" aria-hidden="true">${c.raceKey === 'robot' ? '⬡' : '✦'}</span><span><b>${escapeHtml(c.name)}</b><small>Level ${c.level||1} · ${escapeHtml(MMO_CLASSES[c.classKey]?.name || 'Leader')}</small></span>`;
      b.onclick=()=>this.cb.onCharacterSelect?.(c.id);list.appendChild(b);
    }
    if (!characters.length) { const empty=document.createElement('p');empty.textContent='Your story starts with a leader.';list.appendChild(empty); }
    this.root.querySelector('#nav-home').disabled=false;
    list.classList.remove('empty');
    this.root.querySelector('#m-enter-world').disabled=true;
    const create=this.root.querySelector('#m-create-character');
    create.disabled=characters.length>=CHAPTER_ROSTER_LIMIT;
    create.textContent=create.disabled?'Roster full':'+ Create Character';
    this.root.querySelector('#m-delete-character').classList.toggle('hidden',!this._sheetCharacter()||!!this._sheetCharacter()?.chapterLeader||this._sheetCharacter()?.id===founder?.id);
    this._renderSelectedCharacter();
    this._renderFirstHourGuide();
  }

  _renderFirstHourGuide() {
    const root=this.root.querySelector('#first-hour-guide');
    if(root){root.classList.add('hidden');root.innerHTML='';}
  }

  _renderSelectedCharacter() {
    const characters = this._profile?.mmoCharacters || [];
    const character = characters.find((entry) => entry.id === this._profile?.mmoCharacterId) || characters[0];
    if (!character) {
      this.root.querySelector('#character-name').textContent = 'CREATE YOUR CHARACTER';
      this.root.querySelector('#character-tagline').textContent = 'Create a leader to begin the first-world campaign.';
      this.root.querySelector('#character-gear').innerHTML = '<span class="empty-gear">No persistent equipment yet</span>';
      this.root.querySelector('#roster-preview-canvas').classList.add('hidden');
      return;
    }
    const klass = MMO_CLASSES[character.classKey] || MMO_CLASSES.vanguard;
    const appearance = APPEARANCES[character.appearance] || APPEARANCES.iron;
    const equipped = legalEquipment(character);
    const gear = EQUIP_SLOTS.map((slot) => equipped[slot] ? itemInfo(equipped[slot]) : null).filter(Boolean);
    for (const row of this.root.querySelectorAll('.character-row')) {
      row.classList.toggle('sel', row.dataset.id === character.id);
      row.setAttribute('aria-pressed', String(row.dataset.id === character.id));
    }
    this.root.querySelector('#roster-preview-canvas').classList.remove('hidden');
    this.root.querySelector('#character-avatar').style.setProperty('--hero-color', appearance.color);
    this.cb.onCharacterPreview?.({ raceKey: character.raceKey, appearance: character.appearance,
      customization: character.customization, equipment: legalEquipment(character),
      chapterLeader: character.chapterLeader, proxyHero: character.proxyHero || klass.proxy, classKey: character.classKey, canvasId: 'roster-preview-canvas' });
    this.root.querySelector('#character-name').textContent = character.name;
    const corner = this.root.querySelector('#active-character');
    const cornerName = this.root.querySelector('#active-character-name');
    const you = this.root.querySelector('#party-you-name');
    if (corner) corner.classList.remove('hidden');
    if (cornerName) cornerName.textContent = character.name;
    if (you) you.textContent = character.name;
    this.root.querySelector('#character-tagline').textContent = `Level ${character.level || 1} · ${character.chapterLeader ? CHAPTER_LEADERS.find(l=>l.key===character.chapterLeader)?.role : klass.name} · ${character.xp || 0}/${xpToMmoLevel(character.level || 1)} XP`;
    this.root.querySelector('#character-gear').innerHTML = gear.length
      ? gear.map((item) => `<span>${item.icon} ${item.name}</span>`).join('')
      : '<span class="empty-gear">Frontier issue gear · no recovered sets</span>';
  }

  // ----- controls -----
  //
  // Reads the same table the input handler dispatches through, so what this
  // screen shows is what the game actually does. Nothing here knows a letter.

  setKeybinds(binds) {
    this._binds = binds;
    this._refreshBindLabels();
    if (!this.root.querySelector('#set-pane-controls').classList.contains('hidden')) this._renderKeybinds();
  }

  setFeel(feel) {
    this._feel = feel || loadFeel();
    if (!this.root.querySelector('#set-pane-controls').classList.contains('hidden')) this._renderKeybinds();
  }

  _keyLabel(id) {
    const binds = this._binds || loadBinds();
    return keyLabel(binds[id]);
  }

  // Any HUD element carrying data-bind shows the key currently bound to it, so
  // a rebind is visible on the stance bar without a reload.
  _refreshBindLabels() {
    const binds = this._binds || loadBinds();
    for (const el of this.root.querySelectorAll('[data-bind]')) {
      const slot = el.querySelector('b');
      if (slot) {
        const key = binds[el.dataset.bind];
        const compact = el.id === 'a-face' && key === '`';
        slot.textContent = compact ? key : keyLabel(key);
        if (el.id === 'a-face') {
          slot.classList.toggle('short-key', compact);
          el.title = key ? 'Select hero (' + keyLabel(key) + ') · Double-click to center' : 'Double-click to center';
        }
      }
    }
    for (const el of this.root.querySelectorAll('[data-bind-label]')) {
      const key = binds[el.dataset.bindLabel];
      el.textContent = keyLabel(key);
      if (el.closest('#buildbar')) el.hidden = !key;
    }
  }

  _renderKeybinds() {
    const box = this.root.querySelector('#set-binds');
    if (!box) return;
    const binds = this._binds || loadBinds();
    this._binds = binds;
    const clashes = new Map();
    for (const clash of allConflicts(binds)) clashes.set(clash.id, clash.with);

    const groups = Object.values(BIND_CONTEXTS).map((context) => {
      const rows = ACTIONS.filter((a) => a.context === context.key).map((action) => {
        const key = binds[action.id];
        const clash = clashes.get(action.id);
        const listening = this._bindingId === action.id;
        return `<div class="bindrow${clash ? ' clash' : ''}${action.reserved ? ' reserved' : ''}${key ? '' : ' unbound'}">
          <span class="bindname">${escapeHtml(action.name)}
            ${action.desc ? `<small>${escapeHtml(action.desc)}</small>` : ''}</span>
          <button class="bindkey${listening ? ' listening' : ''}" data-action="${action.id}"
            ${action.fixed ? 'disabled title="This key is fixed."' : ''}>
            ${listening ? 'press a key…' : (key ? escapeHtml(keyLabel(key)) : 'unbound')}</button>
          ${action.alt ? `<span class="bindalt">or ${escapeHtml(keyLabel(action.alt))}</span>` : '<span class="bindalt"></span>'}
        </div>`;
      }).join('');
      return `<section class="bindgroup"><h3>${context.name}</h3>
        <p class="bindgroupdesc">${escapeHtml(context.desc)}</p>${rows}</section>`;
    }).join('');

    const unbound = ACTIONS.filter((a) => !binds[a.id]);
    const conflictNote = clashes.size
      ? '<p class="bindconflict">Two actions that are live at the same time share a key. Rebind one — the second will never fire.</p>'
      : unbound.length
        ? `<p class="bindconflict">${unbound.length} action${unbound.length === 1 ? ' has' : 's have'} no key. Click to bind.</p>`
        : '';
    const feel = this._feel || loadFeel();
    this._feel = feel;
    const shakeLevel = screenShakeLevel(feel);
    const shakeButton = (level, label) =>
      `<button type="button" role="radio" class="diffbtn${shakeLevel === level ? ' sel' : ''}" data-shake="${level}" aria-checked="${shakeLevel === level ? 'true' : 'false'}">${label}</button>`;
    const options = `<div class="bindgroup">
      <h3>Camera and comfort</h3>
      <p class="bindgroupdesc">Click a unit or building to inspect it. On maps with a Motor Pool, right-click orders your hero and your army follows its stance. On other maps, drag to select troops and right-click to order them. Esc clears the selection, then opens the menu.</p>
      <label class="setrow"><span>Edge pan</span><input type="checkbox" id="set-edge-pan" ${feel.edgePan !== false ? 'checked' : ''}></label>
      <label class="setrow"><span>Lock mouse to game during matches (off: free cursor)</span><input type="checkbox" id="set-lock-mouse" ${feel.lockMouse === true ? 'checked' : ''}></label>
      <label class="setrow"><span>WASD camera</span><input type="checkbox" id="set-wasd-camera" ${feel.wasdCamera ? 'checked' : ''}></label>
      <div class="setrow"><span>Screen shake</span><div class="modeseg" id="set-screen-shake" role="radiogroup" aria-label="Screen shake">${shakeButton('off', 'Off')}${shakeButton('low', 'Low')}${shakeButton('full', 'Full')}</div></div>
      <p class="bindgroupdesc">Low is the default: a short, light jolt. Full is stronger. Off removes camera shake. This choice stays on this computer and does not change the battle. Reduced motion in the operating system also removes shake.</p>
      <p class="bindgroupdesc">WASD pans the camera and moves Ability II, attack-move, Stop and the second build option to free keys. Arrow keys always pan. Space centers on your hero.</p>
      <h3>Conquest controller</h3>
      <p class="bindgroupdesc">Move with the left stick. Push fully to sprint at full health. Click it to dodge. Aim with the right stick and click it to chase a visible enemy or hold if none is in reach. View centers the camera.</p>
      <p class="bindgroupdesc">LB, RB, LT and RT follow the ability bar from left to right. Hold to aim, release to cast, or press B to cancel. Self casts fire on press. X opens upgrades and Y opens calls. Use the D-pad and A to choose.</p>
    </div>`;
    box.innerHTML = options + conflictNote + groups;

    for (const button of box.querySelectorAll('.bindkey')) {
      button.onclick = () => this._listenForBind(button.dataset.action);
    }
    const edge = box.querySelector('#set-edge-pan');
    const lockMouse = box.querySelector('#set-lock-mouse');
    const wasd = box.querySelector('#set-wasd-camera');
    if (edge) edge.onchange = () => this.cb.onFeelChange?.({ ...feel, edgePan: edge.checked });
    if (lockMouse) lockMouse.onchange = () => this.cb.onFeelChange?.({ ...feel, lockMouse: lockMouse.checked });
    for (const button of box.querySelectorAll('#set-screen-shake .diffbtn')) {
      button.onclick = () => this.cb.onFeelChange?.({ ...feel, screenShake: button.dataset.shake });
    }
    if (wasd) wasd.onchange = () => {
      const next = setWasdCamera(this._binds || loadBinds(), feel, wasd.checked);
      this.cb.onKeybindChange?.(next.binds);
      this.cb.onFeelChange?.(next.feel);
    };
    const reset = this.root.querySelector('#set-binds-reset');
    if (reset) reset.onclick = () => { this.cb.onKeybindReset && this.cb.onKeybindReset(); };
  }

  // Capture the next key press for one action. Escape cancels rather than
  // binding, or a player could strand themselves out of the menu.
  _listenForBind(actionId) {
    const action = ACTIONS_BY_ID.get(actionId);
    if (!action || action.fixed) return;
    if (this._bindListener) window.removeEventListener('keydown', this._bindListener, true);
    this._bindingId = actionId;
    this._renderKeybinds();

    this._bindListener = (event) => {
      event.preventDefault();
      event.stopPropagation();
      window.removeEventListener('keydown', this._bindListener, true);
      this._bindListener = null;
      const key = bindKey(event);
      this._bindingId = null;
      if (key === 'escape') { this._renderKeybinds(); return; }
      const next = { ...(this._binds || loadBinds()), [actionId]: key };
      // Taking a key from another action in the same group would leave that one
      // dead, so the one that lost it is handed the key being replaced.
      const displaced = conflictsFor(next, actionId, key);
      const freed = (this._binds || loadBinds())[actionId];
      for (const other of displaced) next[other.id] = freed;
      this.cb.onKeybindChange && this.cb.onKeybindChange(next);
      if (displaced.length) {
        this.showBanner(`⌨️ ${displaced[0].name} took ${keyLabel(freed)}.`, '', 2600);
      }
    };
    window.addEventListener('keydown', this._bindListener, true);
  }

  // ----- the character sheet: equipment and the Lattice -----
  //
  // Both halves read and write the SAME character object the profile owns, and
  // every mutation goes through the model's own legality rules in
  // `mmo-characters.js` — the screen never decides what a legal build is.

  _sheetCharacter() {
    const characters = this._profile?.mmoCharacters || [];
    return characters.find((entry) => entry.id === this._profile?.mmoCharacterId) || characters[0] || null;
  }

  _sheetChanged() {
    this.cb.onProfileDirty && this.cb.onProfileDirty();
    this._renderCharacterSheet();
    this._renderSelectedCharacter();
  }

  showCharacterSheet(tab = null) {
    if (!this._sheetCharacter()) {
      this.showBanner('Create a character first.', '', 2200);
      return;
    }
    if (tab) this._sheetTab = tab;
    this._sheetTab = this._sheetTab || 'character';
    this._sheetSelection = null;
    this._showScreen('character-sheet');
    this._renderCharacterSheet();
  }

  _closeCharacterSheet() {
    this._backOverlay('home');
  }

  _renderCharacterSheet() {
    const character = this._sheetCharacter();
    if (!character) return;
    const klass = MMO_CLASSES[character.classKey] || MMO_CLASSES.vanguard;
    const budget = latticePoints(character.level, character.questPoints);
    const spent = (character.lattice || []).length;

    this.root.querySelector('#sheet-sigil').textContent = klass.icon;
    this.root.querySelector('#sheet-name').textContent = `${character.name} · LEVEL ${character.level || 1}`;
    this.root.querySelector('#sheet-sub').textContent =
      `${character.chapterLeader ? CHAPTER_LEADERS.find(l=>l.key===character.chapterLeader)?.role : klass.name} · ${budget - spent} of ${budget} skill points unspent`;

    for (const button of this.root.querySelectorAll('.sheet-tab')) {
      button.classList.toggle('sel', button.dataset.tab === this._sheetTab);
    }
    for (const tab of ['character', 'gear', 'shop', 'crafting', 'abilities', 'lattice']) {
      const open = this._sheetTab === tab;
      this.root.querySelector(`#sheet-panel-${tab}`).classList.toggle('hidden', !open);
    }

    if (this._sheetTab === 'character') this._renderCharacterOverview(character);
    else if (this._sheetTab === 'gear') this._renderGearPanel(character);
    else if (this._sheetTab === 'shop') this._renderMarketPanel(character);
    else if (this._sheetTab === 'crafting') this._renderCraftingPanel(character);
    else if (this._sheetTab === 'abilities') this._renderAbilitiesOverview(character);
    else this._renderLatticePanel(character);
  }

  _renderCharacterOverview(character) {
    const klass = MMO_CLASSES[character.classKey] || MMO_CLASSES.vanguard;
    const appearance = APPEARANCES[character.appearance] || APPEARANCES.iron;
    const attrs = characterAttributes(character);
    const stats = character.stats || {};
    this.root.querySelector('#sheet-panel-character').innerHTML = `
      <section class="character-paperdoll" style="--character-color:${appearance.color}"><canvas id="paperdoll-preview-canvas"></canvas><div class="paperdoll-aura"></div><b>${escapeHtml(character.name)}</b><span>${character.chapterLeader ? 'Chapter companion' : character.id === chapterFounder(this._profile)?.id ? 'Chapter founder' : 'Commander'} · Level ${character.level || 1}</span></section>
      <section class="character-summary"><span class="modeeyebrow">CLASS ROLE</span><h2>${character.chapterLeader ? HEROES[character.proxyHero].tagline : klass.role}</h2><p>Equipment and skills stay with this leader between expeditions. Captured territory and Alloy belong to the chapter.</p><div class="character-attributes">${Object.values(ATTRIBUTES).map((attr) => `<div><span>${attr.icon} ${attr.name}</span><b>${Math.round(attrs[attr.key] || 0)}</b></div>`).join('')}</div></section>
      <section class="character-career"><span class="modeeyebrow">CAREER</span><div><span>Victories</span><b>${stats.victories || 0}</b></div><div><span>Sieges</span><b>${stats.instances || 0}</b></div><div><span>Kills</span><b>${stats.kills || 0}</b></div></section>`;
    this.cb.onCharacterPreview?.({ raceKey: character.raceKey, appearance: character.appearance,
      customization: character.customization, equipment: legalEquipment(character),
      chapterLeader: character.chapterLeader, proxyHero: character.proxyHero, classKey: character.classKey, canvasId: 'paperdoll-preview-canvas' });
  }

  _renderAbilitiesOverview(character) {
    const klass = MMO_CLASSES[character.classKey] || MMO_CLASSES.vanguard;
    const hero = heroCopy(HEROES[character.proxyHero || klass.proxy] || HEROES.scott, character);
    const cards = hero.abilities ? hero.abilities.map(a=>[a.passive?'PASSIVE':'ACTIVE ABILITY',a]) : [
      ['AURA', hero.aura], ['PASSIVE I', hero.passives?.[0]], ['PASSIVE II', hero.passives?.[1]], ['ACTIVE ABILITY', hero.ability],
    ];
    this.root.querySelector('#sheet-panel-abilities').innerHTML = cards.map(([kind, ability]) => `<article><span>${kind}</span><i>${ability?.icon || '✦'}</i><h3>${ability?.name || 'Unassigned'}</h3><p>${ability?.desc || 'This class kit is still being authored.'}</p></article>`).join('');
  }

  _renderMarketPanel(character) {
    const balance = this.root.querySelector('#market-balance');
    const marketGuide = this.root.querySelector('#sheet-guide-market');
    if (marketGuide) {
      const step = firstHourStep(character);
      marketGuide.innerHTML = step === 'market'
        ? 'Next: choose one affordable upgrade. Stat impact below is calculated from the loadout the mission will use.'
        : `${step === 'equip' ? 'Purchase complete. Your item is safe in the stash.' : 'Compare before buying. Purchases move to your stash; nothing equips automatically.'}${step === 'equip' ? ' <button data-next-gear>OPEN EQUIPMENT →</button>' : ''}`;
      marketGuide.querySelector('[data-next-gear]')?.addEventListener('click', () => { this._sheetTab = 'gear'; this._renderCharacterSheet(); });
    }
    const authoritative = !!this.cb.useAuthoritativeEconomy?.();
    if (authoritative && !Number.isFinite(character.authoritativeBalance)) {
      if (balance) balance.textContent = `${META_CURRENCY.icon} Syncing online ledger…`;
      this.root.querySelector('#market-stock').innerHTML = '<span class="empty-gear">Online inventory is loading.</span>';
      this.root.querySelector('#market-sell').innerHTML = '';
      if (!this._marketSyncing) {
        this._marketSyncing = true;
        Promise.resolve(this.cb.onAuthoritySync?.(character))
          .then((result) => {
            if (!result) throw new Error('authority_unavailable');
            this._marketSyncing = false;
            this._renderCharacterSheet();
          })
          .catch(() => {
            this._marketSyncing = false;
            if (balance) balance.textContent = `${META_CURRENCY.icon} Online ledger unavailable`;
            this.showBanner('Online inventory is unavailable. No changes were made.', 'bad', 2800);
          });
      }
      return;
    }
    const meta = loadMeta();
    const marketCurrency = Number.isFinite(character.authoritativeBalance) ? character.authoritativeBalance : meta.currency;
    if (balance) balance.textContent = `${META_CURRENCY.icon} ${marketCurrency.toLocaleString()} ${META_CURRENCY.name}`;
    this._marketVendor = VENDORS[this._marketVendor] ? this._marketVendor : 'quartermaster';
    const vendorNav = this.root.querySelector('#market-vendors');
    vendorNav.innerHTML = Object.values(VENDORS).map((vendor) => {
      const eligibility = vendorEligibility(vendor.id, character);
      return `<button data-vendor="${vendor.id}" class="${vendor.id === this._marketVendor ? 'sel' : ''}" ${eligibility.ok ? '' : 'disabled'}>${icon('trade')} ${vendor.name}${eligibility.ok ? '' : ` · LV ${eligibility.requiredLevel}`}</button>`;
    }).join('');
    for (const button of vendorNav.querySelectorAll('[data-vendor]')) button.onclick = () => {
      this._marketVendor = button.dataset.vendor;
      this._renderMarketPanel(character);
    };
    const vendor = VENDORS[this._marketVendor];
    this.root.querySelector('#market-vendor-name').textContent = vendor.name.toUpperCase();
    this.root.querySelector('#market-vendor-description').textContent = vendor.description;
    const rotation = vendorRotation(vendor.id);
    const stock = vendorStock(vendor.id, rotation, character.level || 1);
    const stockRoot = this.root.querySelector('#market-stock');
    stockRoot.innerHTML = stock.map((offer, index) => {
      const preview = equipmentPreview(character, offer.key);
      const roleMatch = preview.deltas.some((entry) => entry.key === CLASS_ATTRS[character.classKey] && entry.value > 0);
      return `<article class="market-item" style="--rarity:${offer.item.rarityColor}"><span>${icon(offer.item.slot === 'weapon' ? 'assault' : 'armory')}</span><div><b>${offer.item.name}${roleMatch ? ' · ROLE MATCH' : ''}</b><small>${offer.item.rarityName} · Item ${offer.item.ilvl} · ${compactDeltas(preview.deltas)}${preview.target ? ` · ${preview.target}` : ''}</small></div><button data-buy="${index}" ${offer.price > marketCurrency ? 'disabled' : ''}>${META_CURRENCY.icon} ${offer.price}</button></article>`;
    }).join('');
    for (const button of stockRoot.querySelectorAll('[data-buy]')) {
      button.onclick = async () => {
        button.disabled = true;
        let result;
        try {
          result = await runEconomyMutation({
            authoritative: !!this.cb.useAuthoritativeEconomy?.(),
            remote: () => this.cb.onMarketBuy?.(character, vendor.id, Number(button.dataset.buy)),
            offline: () => buyVendorItem(character, stock[Number(button.dataset.buy)]),
          });
        }
        catch (error) { result = { ok: false, reason: error?.result?.error || error?.message || 'failed' }; }
        button.disabled = false;
        if (!result.ok) {
          const message = result.reason === 'authority_unavailable' ? 'Online inventory is unavailable. No changes were made.'
            : ['full', 'inventory_full'].includes(result.reason) ? 'Your stash is full.'
              : result.reason === 'insufficient_funds' ? `You do not have enough ${META_CURRENCY.name}.`
                : 'The purchase could not be completed.';
          this.showBanner(message, 'bad', 2400);
          return;
        }
        this._sheetChanged();
        this.showBanner('Item purchased and moved to your stash.', '', 1800);
      };
    }
    const sellRoot = this.root.querySelector('#market-sell');
    sellRoot.innerHTML = (character.items || []).map((key, index) => {
      const item = itemInfo(key);
      return item ? `<article class="market-item compact" style="--rarity:${item.rarityColor}"><span>${icon(item.slot === 'weapon' ? 'assault' : 'armory')}</span><div><b>${item.name}</b><small>${item.rarityName}</small></div><button data-sell="${index}">SELL · ${META_CURRENCY.icon} ${vendorSellPrice(key)}</button></article>` : '';
    }).join('') || '<span class="empty-gear">Your stash has nothing the quartermaster can buy.</span>';
    for (const button of sellRoot.querySelectorAll('[data-sell]')) {
      button.onclick = async () => {
        button.disabled = true;
        const expectedValue = vendorSellPrice((character.items || [])[Number(button.dataset.sell)]);
        let result;
        try {
          result = await runEconomyMutation({
            authoritative: !!this.cb.useAuthoritativeEconomy?.(),
            remote: () => this.cb.onMarketSell?.(character, Number(button.dataset.sell)),
            offline: () => sellVendorItem(character, Number(button.dataset.sell)),
          });
        }
        catch (error) { result = { ok: false, reason: error?.result?.error || error?.message || 'failed' }; }
        button.disabled = false;
        if (!result.ok) {
          this.showBanner(result.reason === 'authority_unavailable'
            ? 'Online inventory is unavailable. No changes were made.' : 'The sale could not be completed.', 'bad', 2400);
          return;
        }
        this._sheetChanged();
        this.showBanner(`Sold for ${result.mutation?.value || result.value || expectedValue} ${META_CURRENCY.name}.`, '', 1800);
      };
    }
  }

  _renderCraftingPanel(character) {
    const resources = this.root.querySelector('#craft-resources');
    const vendor = this.root.querySelector('#craft-vendor');
    const itemRoot = this.root.querySelector('#craft-items');
    const bench = this.root.querySelector('#craft-workbench');
    const status = this.root.querySelector('#craft-status');
    const materials = character.craftingMaterials || {};
    const forgeGuide = this.root.querySelector('#sheet-guide-forge');
    if (forgeGuide) {
      const step = firstHourStep(character);
      forgeGuide.innerHTML = step === 'forge'
        ? 'Next: select an owned item, then add a socket or install a matching component. Costs are shown before confirmation.'
        : `Forge changes persist. A stale or failed request consumes nothing.${step === 'mission' ? ' <button data-next-mission>DEPLOY →</button>' : ''}`;
      forgeGuide.querySelector('[data-next-mission]')?.addEventListener('click', () => { this._closeCharacterSheet(); this.cb.onCampaignMap?.(); });
    }
    resources.innerHTML = `<b>${META_CURRENCY.icon} ${character.authoritativeBalance ?? '—'} ${META_CURRENCY.name}</b>${Object.values(CRAFTING_MATERIALS).map((m) => `<span>${m.icon} ${m.name}: <b>${materials[m.id] || 0}</b></span>`).join('')}`;
    vendor.innerHTML = `<h3>FORGE SUPPLIES</h3>${Object.values(CRAFTING_MATERIALS).map((m) => `<button data-material="${m.id}">${m.icon} BUY ${m.name} · ${CRAFT_VENDOR_PRICES[m.id]}</button>`).join('')}<h3>RANK I COMPONENTS</h3>${Object.values(COMPONENTS).map((c) => `<button data-component="${c.id}">◇ ${c.name} · 45<small>${modImpact(componentMods(c.id, 1))}</small></button>`).join('')}`;
    const transact = async (button, task) => {
      button.disabled = true; status.textContent = 'Processing securely…'; status.className = 'loading';
      try {
        const result = await task();
        if (!result?.ok) throw Object.assign(new Error(result?.error?.message || result?.error || 'Crafting failed.'), { result });
        status.textContent = result.mutation?.action ? 'Crafting complete.' : 'Supply purchased.'; status.className = 'ok';
        this._renderCraftingPanel(character);
      } catch (error) {
        const detail = error?.result?.error; status.textContent = detail?.message || (typeof detail === 'string' ? detail.replaceAll('_', ' ') : error.message); status.className = 'bad';
      } finally { button.disabled = false; }
    };
    for (const button of vendor.querySelectorAll('[data-material]')) button.onclick = () => transact(button, () => this.cb.onCraftBuyMaterial?.(character, button.dataset.material));
    for (const button of vendor.querySelectorAll('[data-component]')) button.onclick = () => transact(button, () => this.cb.onCraftBuyComponent?.(character, button.dataset.component));
    const instances = [
      ...(character.itemInstances || []).map((item) => ({ ...item, location: 'stash' })),
      ...Object.entries(character.equipmentItemInstances || {}).map(([slot, item]) => ({ ...item, id: item.id, key: item.legacyKey, location: slot })),
    ];
    if (!instances.some((item) => item.id === this._craftItemId)) this._craftItemId = instances[0]?.id || null;
    itemRoot.innerHTML = instances.map((instance) => {
      const item = itemInfo(instance.key || instance.legacyKey); const sockets = instance.sockets || [];
      return `<button data-craft-item="${instance.id}" class="market-item ${instance.id === this._craftItemId ? 'sel' : ''}"><span>${item?.icon || '◈'}</span><div><b>${item?.name || 'Unknown item'}</b><small>${instance.location} · revision ${instance.revision} · ${sockets.length} socket${sockets.length === 1 ? '' : 's'}</small></div></button>`;
    }).join('') || '<span class="empty-gear">Buy an item before using the forge.</span>';
    for (const button of itemRoot.querySelectorAll('[data-craft-item]')) button.onclick = () => { this._craftItemId = button.dataset.craftItem; this._craftSocket = 0; this._renderCraftingPanel(character); };
    const selected = instances.find((item) => item.id === this._craftItemId);
    if (!selected) { bench.innerHTML = '<p>Select an item. Buy one in the Market if your stash is empty.</p>'; return; }
    const sockets = selected.sockets || []; const components = (character.craftingComponents || []).filter((c) => c.location === 'inventory');
    bench.innerHTML = `<div class="craft-sockets">${sockets.map((socket, index) => `<button data-socket="${index}" class="${index === (this._craftSocket || 0) ? 'sel' : ''}">${socket.color} ${socket.type}<small>${socket.component ? `${COMPONENTS[socket.component.id]?.name || socket.component.id} · rank ${socket.component.rank} · ${modImpact(componentMods(socket.component, socket.component.rank))}` : 'empty · install a matching component for power'}</small></button>`).join('') || '<p>No sockets. Add one below.</p>'}</div>
      <div class="craft-recipes">${Object.values(RECIPES).map((recipe) => `<button data-recipe="${recipe.id}">${recipe.name}<small>${recipeCost(recipe)}${recipe.id === 'upgrade_component' && sockets[this._craftSocket || 0]?.component ? ` · next rank adds ${modImpact(componentMods(sockets[this._craftSocket || 0].component, 1))}` : ''}</small></button>`).join('')}</div>
      <div class="craft-components">${components.map((component) => `<button data-insert="${component.id}">INSTALL ${COMPONENTS[component.componentId]?.name || component.componentId}<small>${modImpact(componentMods(component.componentId, 1))}</small></button>`).join('') || '<p>No loose components. Buy one from Forge Supplies.</p>'}${sockets[this._craftSocket || 0]?.component ? '<button data-remove>REMOVE COMPONENT<small>Removes the listed effect and returns the component.</small></button>' : ''}</div>`;
    for (const button of bench.querySelectorAll('[data-socket]')) button.onclick = () => { this._craftSocket = Number(button.dataset.socket); this._renderCraftingPanel(character); };
    const run = (button, action, details) => transact(button, () => this.cb.onCraftAction?.(character, action, selected.id, selected.revision, { socketIndex: this._craftSocket || 0, ...details }));
    for (const button of bench.querySelectorAll('[data-recipe]')) button.onclick = () => run(button, 'craft_recipe', { recipeId: button.dataset.recipe });
    for (const button of bench.querySelectorAll('[data-insert]')) button.onclick = () => run(button, 'socket_insert', { componentId: button.dataset.insert });
    bench.querySelector('[data-remove]')?.addEventListener('click', (event) => run(event.currentTarget, 'socket_remove', {}));
  }

  // What a character is wearing, what is in the stash, and what the two add up
  // to. The totals are the same call the simulation makes, so the screen can
  // never disagree with the battlefield.
  _renderGearPanel(character) {
    const slots = this.root.querySelector('#gear-slots');
    const attrs = this._sheetAttributes(character);
    const gearGuide = this.root.querySelector('#sheet-guide-gear');
    if (gearGuide) {
      const step = firstHourStep(character);
      gearGuide.innerHTML = step === 'equip'
        ? 'Next: select a stash item to preview its exact attribute changes, then equip it. Equipment must be equipped; signature bonuses are always active.'
        : `Equipped gear and owned signature bonuses are active in battle.${step === 'forge' ? ' <button data-next-forge>OPEN FORGE →</button>' : ''}`;
      gearGuide.querySelector('[data-next-forge]')?.addEventListener('click', () => { this._sheetTab = 'crafting'; this._renderCharacterSheet(); });
    }
    // What the run will actually use. A slot holding something the character
    // cannot legally wield is shown as illegal rather than quietly counted.
    const worn = legalEquipment(character);
    if (gearGuide) {
      const signatures = (character.items || []).filter(key => { const item=itemInfo(key); return item && !item.slot; });
      if (signatures.length) gearGuide.innerHTML += `<details><summary>${signatures.length} automatic signature bonuses</summary>${signatures.map(key=>{const it=itemInfo(key);return `<p><b>${escapeHtml(it.name)}</b> · ${escapeHtml(it.desc || itemLines(it).join(' · '))}</p>`;}).join('')}</details>`;
    }
    const label = {
      weapon: 'SET I · WEAPON', offhand: 'SET I · OFF-HAND',
      weapon2: 'SET II · WEAPON', offhand2: 'SET II · OFF-HAND',
      head: 'HEAD', armor: 'CHEST', hands: 'HANDS', legs: 'LEGS', boots: 'BOOTS',
      implant1: 'IMPLANT I', implant2: 'IMPLANT II',
    };
    slots.innerHTML = EQUIP_SLOTS.map((slot) => {
      const key = (character.equipment || {})[slot];
      const item = key ? itemInfo(key) : null;
      if (!item) {
        return `<button class="gear-slot empty" data-slot="${slot}"><span class="gear-slot-label">${label[slot]}</span>
          <span class="gear-slot-name">— empty —</span></button>`;
      }
      const legal = worn[slot] === key;
      return `<button class="gear-slot${legal ? '' : ' illegal'}" data-slot="${slot}" style="--rarity:${item.rarityColor}">
        <span class="gear-slot-label">${label[slot]}</span>
        <span class="gear-slot-name">${item.icon} ${item.name}</span>
        <span class="gear-slot-lines">${itemLines(item).slice(0, 4).map((l) => `<i>${l}</i>`).join('')}</span>
        ${legal ? '' : `<span class="gear-slot-req">REQUIRES ${requirementText(item)}</span>`}
      </button>`;
    }).join('');
    for (const button of slots.querySelectorAll('.gear-slot')) {
      const slot = button.dataset.slot;
      const key = (character.equipment || {})[slot] || null;
      button.draggable = !!key;
      button.classList.toggle('selected', this._sheetSelection?.kind === 'slot' && this._sheetSelection.slot === button.dataset.slot);
      button.onclick = () => {
        this._sheetSelection = { kind: 'slot', slot: button.dataset.slot, key: (character.equipment || {})[button.dataset.slot] || null };
        this._renderGearPanel(character);
      };
      button.ondblclick = () => this._unequip(character, button.dataset.slot);
      button.ondragstart = (event) => this._beginItemDrag(event, { kind: 'slot', slot, key });
      button.ondragover = (event) => {
        if (this._draggedItem?.kind !== 'stash') return;
        event.preventDefault();
        button.classList.toggle('drop-target', canEquip(character, this._draggedItem.key, slot));
      };
      button.ondragleave = () => button.classList.remove('drop-target');
      button.ondrop = (event) => {
        event.preventDefault(); button.classList.remove('drop-target');
        if (this._draggedItem?.kind === 'stash') this._equipFromStash(character, this._draggedItem.index, slot);
        this._endItemDrag();
      };
    }

    const stash = (character.items || []);
    this.root.querySelector('#gear-stash-count').textContent = `${stash.length}/${STASH_SLOTS}`;
    const list = this.root.querySelector('#gear-stash-list');
    list.innerHTML = stash.length
      ? stash.map((key, index) => {
        const item = itemInfo(key);
        if (!item) return '';
        const legal = meetsRequirement(item, attrs);
        const wearable = !!item.slot;
        return `<button class="stash-item${legal ? '' : ' illegal'}${wearable ? '' : ' fixed'}" data-index="${index}"
          style="--rarity:${item.rarityColor}" title="${itemLines(item).join(' · ') || item.desc || ''}">
          <span>${item.icon} ${item.name}</span>
          <small>${item.ilvl ? `i${item.ilvl} ` : ''}${item.rarityName}${legal || !item.req ? '' : ` · needs ${requirementText(item)}`}</small>
        </button>`;
      }).join('')
      : '<span class="empty-gear">Nothing recovered yet. The frontier is hiding it.</span>';
    for (const button of list.querySelectorAll('.stash-item')) {
      const index = Number(button.dataset.index);
      const key = (character.items || [])[index] || null;
      button.draggable = true;
      button.classList.toggle('selected', this._sheetSelection?.kind === 'stash' && this._sheetSelection.index === Number(button.dataset.index));
      button.onclick = () => {
        this._sheetSelection = { kind: 'stash', index: Number(button.dataset.index), key: (character.items || [])[Number(button.dataset.index)] || null };
        this._renderGearPanel(character);
      };
      button.ondblclick = () => this._equipFromStash(character, Number(button.dataset.index));
      button.ondragstart = (event) => this._beginItemDrag(event, { kind: 'stash', index, key });
      button.ondragover = (event) => { event.preventDefault(); button.classList.add('drop-target'); };
      button.ondragleave = () => button.classList.remove('drop-target');
      button.ondrop = (event) => {
        event.preventDefault(); button.classList.remove('drop-target');
        if (this._draggedItem?.kind === 'slot') this._unequip(character, this._draggedItem.slot);
        else if (this._draggedItem?.kind === 'stash') this._moveStashItem(character, this._draggedItem.index, index);
        this._endItemDrag();
      };
    }

    list.ondragover = (event) => { if (this._draggedItem?.kind === 'slot') event.preventDefault(); };
    list.ondrop = (event) => {
      if (event.target.closest('.stash-item')) return;
      event.preventDefault();
      if (this._draggedItem?.kind === 'slot') this._unequip(character, this._draggedItem.slot);
      this._endItemDrag();
    };

    this._renderItemDetail(character);
    this._renderGearStats(character, attrs);
  }

  _renderItemDetail(character) {
    const detail = this.root.querySelector('#gear-item-detail');
    const selection = this._sheetSelection;
    const key = selection?.key;
    const item = key ? itemInfo(key) : null;
    if (!item) {
      detail.innerHTML = '<p>Select an item to inspect it. Double-click a stash item to equip it; double-click equipped gear to unequip it.</p>';
      return;
    }
    const targetSlots = item.slot ? slotsForPool(item.slot) : [];
    const target = selection.kind === 'slot' ? selection.slot : (targetSlots.find((slot) => !(character.equipment || {})[slot]) || targetSlots[0]);
    const equippedKey = target ? (character.equipment || {})[target] : null;
    const equipped = equippedKey && equippedKey !== key ? itemInfo(equippedKey) : null;
    let comparison = '';
    let legal = true;
    if (selection.kind === 'stash' && target) {
      legal = canEquip(character, key, target);
      const preview = { ...character, equipment: { ...(character.equipment || {}), [target]: key } };
      const before = characterAttributes(character);
      const after = characterAttributes(preview);
      comparison = Object.values(ATTRIBUTES).map((attr) => {
        const delta = Math.round((after[attr.key] || 0) - (before[attr.key] || 0));
        return `<span>${attr.icon} ${attr.name} <b class="${delta > 0 ? 'positive' : delta < 0 ? 'negative' : ''}">${delta > 0 ? '+' : ''}${delta}</b></span>`;
      }).join('');
    }
    detail.innerHTML = `<div class="item-card" style="--rarity:${item.rarityColor}"><span class="item-rarity">${item.rarityName || 'ITEM'} ${item.ilvl ? `· ITEM LEVEL ${item.ilvl}` : ''}</span><h2>${item.icon} ${item.name}</h2>${item.desc ? `<p>${item.desc}</p>` : ''}<ul>${itemLines(item).map((line) => `<li>${line}</li>`).join('') || '<li>No modifiers</li>'}</ul>${item.req ? `<small class="${legal ? '' : 'invalid'}">Requires ${requirementText(item)}</small>` : ''}</div>${equipped ? `<div class="compare-card"><span>CURRENTLY EQUIPPED</span><b>${equipped.icon} ${equipped.name}</b>${itemLines(equipped).map((line) => `<small>${line}</small>`).join('')}</div>` : ''}${comparison ? `<div class="item-deltas">${comparison}</div>` : ''}<div class="item-actions">${selection.kind === 'stash' && item.slot ? `<button class="menubtn primary" id="gear-action-equip" ${legal ? '' : 'disabled'}>EQUIP${target ? ` TO ${target.toUpperCase()}` : ''}</button>` : selection.kind === 'slot' ? '<button class="menubtn" id="gear-action-unequip">UNEQUIP</button>' : ''}</div>`;
    detail.querySelector('#gear-action-equip')?.addEventListener('click', () => this._equipFromStash(character, selection.index, target));
    detail.querySelector('#gear-action-unequip')?.addEventListener('click', () => this._unequip(character, selection.slot));
  }

  _beginItemDrag(event, item) {
    if (!item?.key) { event.preventDefault(); return; }
    this._draggedItem = item;
    event.currentTarget.classList.add('dragging');
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', item.key);
    event.currentTarget.addEventListener('dragend', () => this._endItemDrag(), { once: true });
  }

  _endItemDrag() {
    this._draggedItem = null;
    for (const element of this.root.querySelectorAll('.dragging, .drop-target')) {
      element.classList.remove('dragging', 'drop-target');
    }
  }

  _moveStashItem(character, from, to) {
    if (from === to || from < 0 || to < 0) return;
    const items = [...(character.items || [])];
    if (from >= items.length || to >= items.length) return;
    const [item] = items.splice(from, 1);
    items.splice(to, 0, item);
    character.items = items;
    this._sheetSelection = { kind: 'stash', index: to, key: item };
    this._sheetChanged();
  }

  // Attributes come from gear and the Lattice together, and they are what gate
  // a weapon base — so the panel has to sum both before it can say "illegal".
  _sheetAttributes(character) {
    return characterAttributes(character);
  }

  _renderGearStats(character, attrs) {
    const equipped = EQUIP_SLOTS.map((slot) => (character.equipment || {})[slot]).filter(Boolean);
    const gear = itemMods(equipped);
    const tree = treeBonuses(character.lattice, character.classKey);
    const total = {};
    for (const [key, value] of Object.entries(gear)) total[key] = (total[key] || 0) + value;
    for (const [key, value] of Object.entries(tree.mods)) total[key] = (total[key] || 0) + value;

    const weaponKey = (character.equipment || {})[character.activeSet === 1 ? 'weapon2' : 'weapon'];
    const weapon = weaponKey ? itemInfo(weaponKey)?.weapon : null;
    const rows = [];
    rows.push(`<div class="gear-attr">${Object.values(ATTRIBUTES).map((a) =>
      `<span>${a.icon} ${a.name} <b>${Math.round(attrs[a.key] || 0)}</b></span>`).join('')}</div>`);
    if (weapon) {
      const split = Object.entries(weapon.types || {}).filter(([, v]) => v > 0)
        .map(([t, v]) => `${Math.round(v * 100)}% ${t}`).join(', ');
      rows.push(`<div class="gear-weapon"><b>${Math.round(weapon.dmg)}</b> damage · <b>${weapon.rof.toFixed(2)}</b>/s · <b>${weapon.range.toFixed(1)}</b> range<small>${split}</small></div>`);
    } else {
      rows.push('<div class="gear-weapon"><b>Signature weapon</b><small>Your class fights with what it was written with.</small></div>');
    }
    const shown = itemLines({ mods: total, affixes: [] });
    rows.push(shown.length ? `<ul>${shown.map((l) => `<li>${l}</li>`).join('')}</ul>`
      : '<p class="empty-gear">No bonuses yet.</p>');
    if (tree.doctrines.length) {
      rows.push(`<div class="gear-doctrines"><h4>DOCTRINES</h4>${tree.doctrines.map((id) => {
        const d = DOCTRINES[id];
        return `<p><b>${d.icon} ${d.name}</b> — ${d.desc} <i>${d.cost}</i></p>`;
      }).join('')}</div>`);
    }
    this.root.querySelector('#gear-stat-list').innerHTML = rows.join('');
  }

  async _equipFromStash(character, index, preferredSlot = null) {
    const key = (character.items || [])[index];
    const item = key ? itemInfo(key) : null;
    if (!item || !item.slot) return;
    // Implants have two sockets. Fill the empty one first, then replace the
    // first — never silently drop the one already in.
    // Every slot the item could go in, nearest-empty-first. Without this the
    // second weapon set was unreachable: a weapon always landed in slot one,
    // so hasSecondSet() was never true and X always denied.
    const candidates = slotsForPool(item.slot);
    const equipment = character.equipment || {};
    const slot = preferredSlot && candidates.includes(preferredSlot)
      ? preferredSlot
      : candidates.find((s) => !equipment[s]) || candidates[0];
    // Ask the model. It refuses an item that could only meet its requirement by
    // counting itself, or by borrowing from the sheathed weapon set.
    if (!canEquip(character, key, slot)) {
      this.showBanner(`✋ ${item.name} needs ${requirementText(item)}.`, '', 2600);
      return;
    }
    try {
      const result = await runEconomyMutation({
        authoritative: !!this.cb.useAuthoritativeEconomy?.(),
        remote: () => this.cb.onAuthorityEquip?.(character, index, slot),
        offline: () => null,
      });
      if (result) {
        this._sheetSelection = { kind: 'slot', slot, key };
        this._sheetChanged();
        return;
      }
    } catch (error) {
      this.showBanner(`✋ ${error?.result?.error || error?.message || 'Equipment update failed.'}`, 'bad', 2600);
      return;
    }
    const previous = (character.equipment || {})[slot];
    character.equipment = { ...(character.equipment || {}), [slot]: key };
    character.items = (character.items || []).filter((_, i) => i !== index);
    if (previous) character.items.push(previous);
    character.equipment = normalizeEquipment(character.equipment);
    this._sheetSelection = { kind: 'slot', slot, key };
    this._sheetChanged();
  }

  async _unequip(character, slot) {
    const key = (character.equipment || {})[slot];
    if (!key) return;
    if ((character.items || []).length >= STASH_SLOTS) {
      this.showBanner('✋ The stash is full.', '', 2400);
      return;
    }
    try {
      const result = await runEconomyMutation({
        authoritative: !!this.cb.useAuthoritativeEconomy?.(),
        remote: () => this.cb.onAuthorityUnequip?.(character, slot),
        offline: () => null,
      });
      if (result) {
        this._sheetSelection = { kind: 'stash', index: character.items.length - 1, key };
        this._sheetChanged();
        return;
      }
    } catch (error) {
      this.showBanner(`✋ ${error?.result?.error || error?.message || 'Equipment update failed.'}`, 'bad', 2600);
      return;
    }
    const next = { ...(character.equipment || {}) };
    delete next[slot];
    character.equipment = next;
    character.items = [...(character.items || []), key];
    this._sheetSelection = { kind: 'stash', index: character.items.length - 1, key };
    this._sheetChanged();
  }

  // The Lattice screen. A pan-and-zoom canvas over the generated graph — 646
  // nodes is far past what DOM elements would carry, and the tree is pure
  // geometry, so a canvas is the honest tool.
  _renderLatticePanel(character) {
    const canvas = this.root.querySelector('#lattice-canvas');
    const tree = buildLattice();
    if (!this._latticeView) {
      this._latticeView = { x: 0, y: 0, scale: 0.42, hover: null, selected: null, query: '' };
      this._bindLatticeInput(canvas);
    }
    // Centre on the character's origin the first time they open it.
    if (this._latticeOrigin !== character.id) {
      this._latticeOrigin = character.id;
      const origin = tree.byId.get(originIdFor(character.classKey));
      if (origin) {
        this._latticeView.x = -origin.x;
        this._latticeView.y = -origin.y;
      }
      this._latticeView.selected = null;
    }
    const budget = latticePoints(character.level, character.questPoints);
    const spent = (character.lattice || []).length;
    this.root.querySelector('#lattice-points').innerHTML =
      `<b>${budget - spent}</b> unspent · ${spent}/${budget} allocated`;
    const rewire = this.root.querySelector('#lattice-rewire');
    rewire.disabled = !spent;
    rewire.textContent = spent ? `REWIRE · ${rewireCost(spent)} ${META_CURRENCY.short}` : 'REWIRE';
    this._drawLattice(character);
    this._renderLatticeDetail(character);
  }

  _bindLatticeInput(canvas) {
    const view = this._latticeView;
    const toWorld = (event) => {
      const rect = canvas.getBoundingClientRect();
      return {
        x: (event.clientX - rect.left - rect.width / 2) / view.scale - view.x,
        y: (event.clientY - rect.top - rect.height / 2) / view.scale - view.y,
      };
    };
    // Nearest node within a generous radius — the nodes are small on screen
    // and a build should never be lost to a two-pixel miss.
    const pick = (event) => {
      const world = toWorld(event);
      const tree = buildLattice();
      let best = null, bd = (34 / view.scale) ** 2;
      for (const node of tree.nodes) {
        const d = (node.x - world.x) ** 2 + (node.y - world.y) ** 2;
        if (d < bd) { bd = d; best = node; }
      }
      return best;
    };

    let dragging = false, moved = false, lastX = 0, lastY = 0;
    canvas.onpointerdown = (event) => {
      dragging = true; moved = false;
      lastX = event.clientX; lastY = event.clientY;
      try { canvas.setPointerCapture(event.pointerId); } catch { /* capture is optional */ }
    };
    canvas.onpointermove = (event) => {
      if (dragging) {
        const dx = event.clientX - lastX, dy = event.clientY - lastY;
        if (Math.abs(dx) + Math.abs(dy) > 3) moved = true;
        view.x += dx / view.scale;
        view.y += dy / view.scale;
        lastX = event.clientX; lastY = event.clientY;
        this._drawLattice(this._sheetCharacter());
        return;
      }
      const node = pick(event);
      if (node?.id !== view.hover?.id) {
        view.hover = node;
        this._drawLattice(this._sheetCharacter());
      }
    };
    canvas.onpointerup = (event) => {
      dragging = false;
      canvas.releasePointerCapture(event.pointerId);
      if (moved) return;
      const node = pick(event);
      if (!node) return;
      view.selected = node;
      this._latticeClick(this._sheetCharacter(), node, event.shiftKey);
    };
    canvas.onwheel = (event) => {
      event.preventDefault();
      const factor = event.deltaY < 0 ? 1.14 : 1 / 1.14;
      view.scale = Math.max(0.16, Math.min(2.4, view.scale * factor));
      this._drawLattice(this._sheetCharacter());
    };

    const search = this.root.querySelector('#lattice-search');
    search.oninput = () => {
      view.query = search.value.trim().toLowerCase();
      this._drawLattice(this._sheetCharacter());
    };
    this.root.querySelector('#lattice-rewire').onclick = () => {
      const character = this._sheetCharacter();
      if (!character || !(character.lattice || []).length) return;
      if (this.cb.useAuthoritativeEconomy?.()) {
        // Signed in: the server prices it from the Lattice it holds and
        // charges the account wallet; nothing changes locally until it has.
        const cost = rewireCost((character.lattice || []).length);
        this._askConfirm({
          title: 'Rewire the Lattice?',
          copy: `Rewire the whole Lattice for about ${cost} ${META_CURRENCY.name}? Every point comes back.`,
          confirm: 'REWIRE',
          danger: true,
          run: () => Promise.resolve(this.cb.onLatticeRewire?.(character)).then((result) => {
          if (!result?.ok) throw new Error(result?.error || 'rewire_failed');
          this.showBanner(`⚡ Rewired — ${result.returned} points returned for ${result.cost} ${META_CURRENCY.short}.`, '', 2800);
          this._renderCharacterSheet();
        }).catch((error) => {
          const reason = error?.message === 'insufficient_funds' ? `Rewiring costs ${cost} ${META_CURRENCY.name}.`
            : 'The rewire could not be confirmed. Your Lattice is unchanged.';
          this.showBanner(`✋ ${reason}`, 'bad', 3200);
        }),
        });
        return;
      }
      const cost = rewireCost((character.lattice || []).length);
      const held = loadMeta().currency;
      if (held < cost) {
        this.showBanner(`✋ Rewiring costs ${cost} ${META_CURRENCY.name}. You hold ${held}.`, '', 3200);
        return;
      }
      this._askConfirm({
        title: 'Rewire the Lattice?',
        copy: `Rewire the whole Lattice for ${cost} ${META_CURRENCY.name}? Every point comes back.`,
        confirm: 'REWIRE',
        danger: true,
        run: () => this._rewireLocal(character, cost),
      });
    };
  }

  _rewireLocal(character, cost) {
      const paid = charge(cost);
      if (!paid.ok) {
        this.showBanner(`✋ Rewiring costs ${cost} ${META_CURRENCY.name}. You hold ${paid.meta.currency}.`, '', 3200);
        return;
      }
      const returned = rewireLattice(character);
      this.showBanner(`⚡ Rewired — ${returned} points returned for ${cost} ${META_CURRENCY.short}.`, '', 2800);
      this._sheetChanged();
  }

  // A click buys the node, or the whole path to it. Shift removes. Both go
  // through the model, so an illegal move is refused there, not here.
  _latticeClick(character, node, remove) {
    if (!character || node.kind === 'origin') return;
    const owned = character.lattice || [];
    if (remove || owned.includes(node.id)) {
      if (!owned.includes(node.id)) return;
      if (!deallocateLatticeNode(character, node.id)) {
        this.showBanner('✋ Removing that would strand the rest of the build.', '', 2600);
        return;
      }
      this._sheetChanged();
      return;
    }
    const budget = latticePoints(character.level, character.questPoints);
    const path = pathTo(owned, node.id, character.classKey) || [];
    if (!path.length) return;
    if (owned.length + path.length > budget) {
      this.showBanner(`✋ That route costs ${path.length} points and you have ${budget - owned.length}.`, '', 2800);
      return;
    }
    for (const id of path) allocateLatticeNode(character, id);
    this._sheetChanged();
  }

  _drawLattice(character) {
    const canvas = this.root.querySelector('#lattice-canvas');
    if (!canvas || !character) return;
    const view = this._latticeView;
    const tree = buildLattice();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const width = canvas.clientWidth || 900, height = canvas.clientHeight || 620;
    if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
      canvas.width = width * dpr;
      canvas.height = height * dpr;
    }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.save();
    ctx.translate(width / 2, height / 2);
    ctx.scale(view.scale, view.scale);
    ctx.translate(view.x, view.y);

    const owned = new Set(character.lattice || []);
    const originId = originIdFor(character.classKey);
    const reachable = frontier(character.lattice, character.classKey);
    const preview = view.hover && !owned.has(view.hover.id) && view.hover.kind !== 'origin'
      ? new Set(pathTo(character.lattice, view.hover.id, character.classKey) || [])
      : new Set();
    const query = view.query;

    // Edges first, so nodes sit on top of them.
    ctx.lineWidth = 2 / view.scale;
    for (const node of tree.nodes) {
      for (const id of node.edges) {
        if (id < node.id) continue;             // draw each edge once
        const other = tree.byId.get(id);
        if (!other) continue;
        const bothOwned = (owned.has(node.id) || node.id === originId)
          && (owned.has(id) || id === originId);
        const onPath = preview.has(node.id) || preview.has(id);
        ctx.strokeStyle = bothOwned ? 'rgba(240, 214, 140, 0.85)'
          : onPath ? 'rgba(120, 200, 255, 0.7)'
          : 'rgba(150, 160, 180, 0.16)';
        ctx.beginPath();
        ctx.moveTo(node.x, node.y);
        ctx.lineTo(other.x, other.y);
        ctx.stroke();
      }
    }

    const RADIUS = { trace: 7, attribute: 9, relay: 14, doctrine: 20, origin: 22 };
    for (const node of tree.nodes) {
      const isOwned = owned.has(node.id) || node.id === originId;
      const isOrigin = node.kind === 'origin';
      const mine = isOrigin && node.id === originId;
      if (isOrigin && !mine) continue;          // other classes' doors are not yours
      const hit = query && node.name.toLowerCase().includes(query);
      const r = RADIUS[node.kind] || 7;
      const sector = SECTORS[node.sector];

      ctx.beginPath();
      ctx.arc(node.x, node.y, r, 0, Math.PI * 2);
      // Owned nodes are gold, the buyable frontier is bright, and everything
      // else is tinted by its sector so the nine territories read at a glance.
      ctx.fillStyle = isOwned ? '#f0d68c'
        : preview.has(node.id) ? '#79c8ff'
        : reachable.has(node.id) ? 'rgba(220, 230, 246, 0.7)'
        : sector ? this._sectorTint(sector.color, node.kind)
        : 'rgba(120, 130, 150, 0.28)';
      ctx.fill();
      if (hit) {
        ctx.strokeStyle = '#8ef0a0';
        ctx.lineWidth = 4 / view.scale;
        ctx.stroke();
      } else if (node.kind === 'doctrine' || node.kind === 'relay') {
        ctx.strokeStyle = isOwned ? 'rgba(255,255,255,0.75)' : 'rgba(200,210,230,0.35)';
        ctx.lineWidth = 2 / view.scale;
        ctx.stroke();
      }
      if (mine || reachable.has(node.id) || view.hover?.id === node.id || view.selected?.id === node.id) {
        ctx.fillStyle = '#f4ecd3'; ctx.font = `${11 / view.scale}px system-ui`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'top';
        ctx.strokeStyle = '#101922'; ctx.lineWidth = 3 / view.scale;
        const labelY = mine ? node.y - r - 16 / view.scale : node.y + r + 3 / view.scale;
        ctx.strokeText(node.name, node.x, labelY);
        ctx.fillText(node.name, node.x, labelY);
      }
      // Only the big nodes carry a glyph — traces would be unreadable soup.
      if (node.kind === 'doctrine' || node.kind === 'origin' || node.kind === 'relay') {
        ctx.fillStyle = isOwned ? '#1a1712' : 'rgba(230, 236, 246, 0.8)';
        ctx.font = `${Math.round(r * 1.1)}px system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(node.icon || '·', node.x, node.y);
      }
    }
    ctx.restore();
  }

  // A sector's colour, dimmed by how minor the node is. Traces are almost
  // background; relays and doctrines carry the sector's actual hue.
  _sectorTint(hex, kind) {
    const alpha = kind === 'doctrine' ? 0.95 : kind === 'relay' ? 0.75 : kind === 'attribute' ? 0.45 : 0.3;
    const r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  _renderLatticeDetail(character) {
    const box = this.root.querySelector('#lattice-detail');
    const node = this._latticeView?.selected || this._latticeView?.hover;
    if (!node) {
      const tree = treeBonuses(character.lattice, character.classKey);
      const lines = itemLines({ mods: tree.mods, affixes: [] });
      box.innerHTML = `<h3>THE LATTICE</h3>
        <p class="lattice-blurb">One tree, thirteen doors into it. Your class decides where you start, not what you can become.</p>
        <p class="lattice-blurb"><b>Click</b> a node to buy the whole route to it. <b>Shift-click</b> to sell one back. Drag to pan, scroll to zoom.</p>
        <p class="lattice-blurb">Start at your class emblem. Bright neighboring nodes are available; their labels describe the upgrade. Each node costs one point. Distant nodes buy the whole route.</p><h4>THIS BUILD</h4>
        ${lines.length ? `<ul>${lines.map((l) => `<li>${l}</li>`).join('')}</ul>` : '<p class="empty-gear">Nothing allocated yet.</p>'}`;
      return;
    }
    const owned = (character.lattice || []).includes(node.id);
    const sector = SECTORS[node.sector];
    const path = owned ? [] : (pathTo(character.lattice, node.id, character.classKey) || []);
    const doctrine = node.doctrine ? DOCTRINES[node.doctrine] : null;
    const pinned = (character.latticeSets || {})[node.id];
    const lines = itemLines({ mods: node.mods || {}, affixes: [] });
    box.innerHTML = `
      <h3>${node.icon && node.icon !== '·' ? `${node.icon} ` : ''}${node.name}</h3>
      <p class="lattice-kind">${node.kind.toUpperCase()}${sector ? ` · ${sector.name}` : ''}</p>
      ${lines.length ? `<ul>${lines.map((l) => `<li>${l}</li>`).join('')}</ul>` : ''}
      ${doctrine ? `<p class="lattice-doctrine">${doctrine.desc}</p><p class="lattice-cost">${doctrine.cost}</p>` : ''}
      ${sector ? `<p class="lattice-blurb">${sector.desc}</p>` : ''}
      <p class="lattice-route">${owned ? 'ALLOCATED — shift-click to sell back'
        : path.length ? `${path.length} point${path.length === 1 ? '' : 's'} to reach`
        : 'No route from your build'}</p>
      ${owned ? `<div class="lattice-pin"><h4>ACTIVE WITH</h4>
        <button data-set="both" class="${pinned === undefined ? 'sel' : ''}">BOTH SETS</button>
        <button data-set="0" class="${pinned === 0 ? 'sel' : ''}">SET I</button>
        <button data-set="1" class="${pinned === 1 ? 'sel' : ''}">SET II</button></div>` : ''}`;
    for (const button of box.querySelectorAll('.lattice-pin button')) {
      button.onclick = () => {
        const value = button.dataset.set === 'both' ? null : Number(button.dataset.set);
        setLatticeNodeSet(character, node.id, value);
        this._sheetChanged();
      };
    }
  }

  overlayHidden() {
    return this.root.querySelector('#overlay').classList.contains('hidden');
  }

  _clearVictory() {
    this._victor?.dispose();
    this._victor = null;
  }

  hideOverlay() {
    this._clearVictory();
    this.closeHeroHall?.();
    this.root.querySelector('#overlay').classList.add('hidden');
    this.nav.enterMatch();
  }

  hideMatchChrome() {
    this._clearVictory();
    this.combatNote = null;
    this.root.querySelector('#scenario-orders')?.remove();
    this._spellBar?.dispose();
    this._spellBar = null;
    this.root.classList.remove('conquest-match', 'solo-scenario');
    this.conquestDeck?.score.dialog.remove();
    this.conquestDeck?.field?.menu.remove();
    this.conquestDeck?.orders.remove();
    this.conquestDeck?.stats.remove();
    this.conquestDeck = null;
    this.banners?.outposts?.menu.remove();
    this.banners?.root.remove();
    this.banners = null;
    this.conquestNews = this.conquestAlarm = null;
    this._fieldOrders?.root.remove();
    this._fieldOrders = null;
    this.setWaiting(false);
    this.hideCoach();
    this.hideMissionIntro();
    this.setDeploymentLoading(false);
    this._hideTip();
    for (const id of ['topbar', 'actionbar', 'minimap-wrap', 'bossbar', 'combat-alert', 'wave-approach', 'hero-indicator', 'hero-locator', 'builder-controls', 'battle-details', 'gamechat', 'combat-locations']) {
      this.root.querySelector('#' + id)?.classList.add('hidden');
    }
    this.pauseOpen = false;
    this.root.querySelector('#pause-veil')?.classList.add('hidden');
    this.root.querySelector('#messages')?.replaceChildren();
    // Field notices can overlap the results or survive a quick rematch.
    // Leave invitations and account notices alone.
    const field = this._fieldToasts || new Set();
    if (this._feedBanner != null) field.add(this._feedBanner);
    if (field.size) {
      for (const id of field) {
        clearTimeout(this._toastTimers?.get(id));
        this._toastTimers?.delete(id);
        this.nav.dismissToast(id);
      }
      field.clear();
      this._feedBanner = null;
      this._paintToasts();
    }
  }

  toggleCharacterScreen() {
    const screen = this.root.querySelector('#screen-main');
    const characterOpen = !this.overlayHidden() && screen && !screen.classList.contains('hidden');
    if (characterOpen) this._showScreen('main');
    else this._showScreen('main');
  }

  // ----- hero library (Dota Tab-screen grammar) -----
  fillHeroGrid(heroes) {
    const grid = this.root.querySelector('#herogrid');
    if (!grid) return;
    grid.innerHTML = '';
    for (const h of Object.values(heroes)) {
      const card = document.createElement('div');
      card.className = 'herolib-card';
      const rgb = (c) => `#${(c || 0x888888).toString(16).padStart(6, '0')}`;
      card.innerHTML = `
        <div class="hc-head" style="border-color:${rgb(h.color)}">
          <span class="hc-icon">${h.icon}</span>
          <div><b>${h.name}</b><small>${h.tagline}</small></div>
        </div>
        <div class="hc-stats">HP ${h.hp} · DMG ${h.dmg} · RANGE ${h.range} · SPEED ${h.speed}</div>
        ${h.aura ? `<div class="hc-row"><span class="hc-k">Aura</span><b>${h.aura.icon} ${h.aura.name}</b><p>${h.aura.desc}</p></div>` : ''}
        ${heroAbilities(h).filter(Boolean).map(ab=>`<div class="hc-row"><span class="hc-k">${ab.passive ? 'Passive' : 'Ability'}</span><b>${ab.icon} ${ab.name}</b><p>${ab.desc}</p></div>`).join('')}
        ${h.passives.map((p) => `<div class="hc-row"><span class="hc-k">Passive</span><b>${p.icon} ${p.name}</b><p>${p.desc}</p></div>`).join('')}
    `;
      grid.appendChild(card);
    }
  }

  // ----- living hub strip on the main menu -----
  hubOnline(n) {
    const el = this.root.querySelector('#hub-online');
    if (el) el.textContent = n==null ? '' : `${n>=100?'100+':n} online now`;
  }
  hubGames(rows) {
    const el = this.root.querySelector('#hub-games');
    if (!el) return;
    const open = (rows || []).filter((g) => g.status === 'open').length;
    const live = (rows || []).filter((g) => g.status === 'in_game' || g.status === 'starting').length;
    el.textContent = `${open} open rooms · ${live} live to watch`;
  }
  hubChat(msgs) {
    const el = this.root.querySelector('#hub-chat');
    if (!el) return;
    const recent = (msgs || []).slice(-3);
    if (!recent.length) return;
    el.innerHTML = '';
    for (const m of recent) {
      const line = document.createElement('div');
      line.className = 'hubchatline';
      const who = document.createElement('b'); who.textContent = m.name || 'Commander';
      const txt = document.createElement('span'); txt.textContent = m.text || '';
      line.append(who, txt);
      el.appendChild(line);
    }
  }

  // Join-by-code flow: a small modal asking for the 6-letter invite code.
  _showJoinCode() {
    let modal = this.root.querySelector('#joincode-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'joincode-modal';
      modal.className = 'roomconfirm';
      modal.innerHTML = `
        <div class="roomconfirmcard">
          <span class="roomeyebrow">Join a war</span>
          <h2>Enter invite code</h2>
          <div class="joincode big">
            <input id="jc-input" maxlength="6" placeholder="ABC123" autocomplete="off" spellcheck="false">
            <button class="tbtn" id="jc-go">JOIN</button>
          </div>
          <div class="mphint" id="jc-hint"></div>
          <div class="roomconfirmactions">
            <button class="tbtn" id="jc-cancel">CANCEL</button>
          </div>
        </div>`;
      this.root.appendChild(modal);
      const close = () => modal.classList.add('hidden');
      modal.querySelector('#jc-cancel').onclick = close;
      const go = () => {
        const code = modal.querySelector('#jc-input').value.trim().toUpperCase();
        if (!code) { modal.querySelector('#jc-hint').textContent = 'Enter the 6-letter code your friend sent.'; return; }
        if (this.cb.onJoinCode) this.cb.onJoinCode(code);
        close();
      };
      modal.querySelector('#jc-go').onclick = go;
      modal.querySelector('#jc-input').addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
    }
    modal.classList.remove('hidden');
    const inp = modal.querySelector('#jc-input');
    inp.value = '';
    setTimeout(() => inp.focus(), 50);
  }

  _reflectQuality(q) {
    this.setQualityUI(q);
  }

  // One face box per hero card: the painted portrait when one ships, otherwise the
  // kit emoji as a large emblem on a dark gradient. The box is the same size either
  // way, so a row of portrait cards and a row of emblem cards come out identical.
  // The emblem sits inside the box after the img so the onerror fallback (which
  // removes the img) fills the same box instead of leaving a bare 26px glyph.
  _heroCardHtml(key, h = HEROES[key]) {
    const portrait = PORTRAITS[key];
    return `
      <span class="hface-box">${portrait ? `<img class="hface" data-src="${portrait}" decoding="async" onerror="this.remove()" alt="">` : ''}<span class="hicon" aria-hidden="true">${h.icon}</span></span>
      <b>${h.name}</b>
      <small>${h.tagline}</small>
      <span class="habils">${h.aura ? `${h.aura.icon} ${h.aura.name} · ` : ''}${(h.passives || []).map((p) => `${p.icon} ${p.name}`).join(' · ')} · ${h.ability.icon} ${h.ability.name}</span>`;
  }

  // Leader chips show the same face as the hero cards (portrait, else emblem) so the
  // chapter roster and the kit roster read as one cast. Locked chips keep their copy
  // legible; the lock is a badge on the face, not a dim over the whole chip.
  _leaderChipHtml(leader, on) {
    const heroKey = leaderHeroKey(leader.key);
    const portrait = PORTRAITS[heroKey];
    const icon = HEROES[heroKey]?.icon || '✦';
    const why = leader.playable ? leader.role : leader.status;
    return `<button type="button" class="leaderchip${leader.playable ? ' playable' : ' locked'}${on ? ' sel' : ''}" data-leader="${escapeHtml(leader.key)}" ${leader.playable ? '' : 'disabled'} title="${escapeHtml([leader.role, why].filter(Boolean).join(' — '))}"><span class="lface">${portrait ? `<img src="${portrait}" decoding="async" onerror="this.remove()" alt="">` : ''}<span class="licon" aria-hidden="true">${icon}</span></span><b>${escapeHtml(leader.name)}</b><small>${escapeHtml(why)}</small></button>`;
  }

  // The setup steps scroll inside .setup-scroll. Flag "more below" so CSS can fade the
  // fold and keep the scrollbar obvious instead of hiding LEADERS/DIFFICULTY behind a
  // thin track. Pure class toggling: no layout reads beyond the three scroll metrics.
  _watchSetupFold() {
    const scroller = this.root.querySelector('#screen-setup .setup-scroll');
    if (!scroller || this._setupFold) return;
    const update = () => {
      const more = scroller.scrollHeight - scroller.clientHeight - scroller.scrollTop > 8;
      scroller.classList.toggle('more-below', more);
    };
    scroller.addEventListener('scroll', update, { passive: true });
    if (typeof ResizeObserver === 'function') new ResizeObserver(update).observe(scroller);
    this._setupFold = update;
    update();
  }

  _loadHeroPortraits() {
    for (const img of this.root.querySelectorAll('#herorow img[data-src], #play-heroes img[data-src]')) {
      img.src = img.dataset.src;
      img.removeAttribute('data-src');
    }
  }

  _syncChapterHeroChoice(mode) {
    const character = mode === 'campaign' && !this._customBattle ? this._sheetCharacter() : null;
    const previous = this.selectedHero;
    if (character) {
      this.selectedHero = character.proxyHero;
      const leader = leaderRoster(this._profile).find((entry) => entry.key === (character.chapterLeader || 'vanguard'));
      this.selectedLeader = leader ? leader.key : null;
    }
    for (const card of this.root.querySelectorAll('#herorow .herocard')) {
      const selected = !character || card.dataset.key === character.proxyHero;
      card.classList.toggle('hidden', !selected);
      card.disabled = !selected;
      card.classList.toggle('sel', card.dataset.key === this.selectedHero);
      const key = card.dataset.key;
      const isField = !!card.closest('.briarford-room');
      const displayHero = isField ? { ...bannerHero(HEROES[key]), tagline: battleRole(key).role } :
        heroCopy(HEROES[key], selected ? character : null);
      paintCaptain(card.querySelector('.hface-box'), isField && key);
      card.querySelector('b').textContent = displayHero.name;
      card.querySelector('small').textContent = displayHero.tagline;
      card.onmouseenter = e => this._showTip(e, this._heroTip(displayHero));
      card.querySelector('.hface')?.classList.toggle('hidden', !!character && !character.chapterLeader);
    }
    if (character && previous !== this.selectedHero) this.cb.onHeroPick?.(this.selectedHero);
    if (typeof this.root?.querySelector === 'function') {
      this._renderAbilityPreview('#setup-abilities', this.selectedHero);
      this._renderLeaderPick('#setup-leaders');
    }
  }

  showSetup({ coop = false, mode = 'campaign', online = null, level = null, share = false, custom = false, localHost = false } = {}) {
    this._localHostSetup = localHost;
    this._customBattle = custom || !!(online && online.custom);
    this._allowLocalStudy = custom && !online && !coop && !share;
    this._campaignEncounter = !online && !custom && !coop && !share && mode === 'campaign' && level != null;
    this._encounterLevel = this._campaignEncounter ? Number(level) : null;
    this._fromLobby = !!online || this._lobbyWasOpen();
    this.selectedMode = mode;
    // Sync the hero labels and cards against this room, even on the first
    // visit or when the previous room had a different map.
    const setupScreen = this.root.querySelector('#screen-setup');
    const mapLevel = level != null ? Number(level) : this.selectedLevel;
    const mapInfo = levelById(mapLevel);
    setupScreen.classList.toggle('briarford-room', !!mapInfo.conquest);
    this._syncChapterHeroChoice(mode);
    this._showScreen('setup');
    const matchLobby = this._customBattle && !!(online || share || localHost);
    setupScreen.classList.toggle('match-lobby', matchLobby);
    setupScreen.classList.toggle('local-host-setup', localHost);
    setupScreen.classList.remove('match-guest-ready');
    setupScreen.querySelector('#match-ready-actions').replaceChildren();
    const controls = setupScreen.querySelector('#setup-controls');
    const matchOptions = setupScreen.querySelector('#match-options');
    matchOptions.open = false;
    matchOptions.hidden = !matchLobby || online?.status === 'in_game';
    if (matchLobby) matchOptions.append(controls);
    else setupScreen.querySelector('.setup-scroll').prepend(controls);
    this._refreshMatchOptions();
    setupScreen.classList.toggle('roommode', !!online);
    setupScreen.classList.toggle('campaign-encounter', this._campaignEncounter);
    setupScreen.classList.toggle('custom-room', !!online && this._customBattle);
    setupScreen.classList.toggle('custom-map-setup', custom && !online && !coop && !share);
    setupScreen.classList.toggle('sharemode', !!share);
    // A fixed Conquest arena and a hero-only trial have no colony to select.
    setupScreen.classList.toggle('no-colony', mode === 'labyrinth' || !!mapInfo.conquest);
    setupScreen.classList.remove('room-host', 'room-guest');
    this._loadHeroPortraits();
    const category = this._modeLabel(mode, mapLevel);
    const named = mapInfo?.name || 'Battle';
    const customTitle = named.startsWith(`${category} —`) ? named : `${named} — ${category}`;
    const title = matchLobby
      ? roomMapName(mapLevel, mode)
      : online
      ? `${online.visibility === 'private' ? 'Private' : 'Public'} lobby · code ${online.join_code}`
      : mode === 'battle-or-ally' ? 'Battle or Ally — invite 2–4 commanders'
      : coop ? 'Party battle — one hero each'
      : mode === 'survival' ? '💀 Survival — how high can you drive the Threat?'
      : mode === 'labyrinth' ? '🌀 The Labyrinth — no colony, no army, no way but through'
      : this._campaignEncounter || custom ? customTitle : 'Custom battle setup';
    this.root.querySelector('#s-title').textContent = title;
    this.root.querySelector('#s-invite').disabled = !!mapInfo?.localOnly && !mapInfo.laneTest;
    const fieldLabel = setupScreen.querySelector('.field-label');
    const heroLabel = setupScreen.querySelector('.hero-label');
    const diffLabel = setupScreen.querySelector('.diff-label');
    if (fieldLabel) fieldLabel.innerHTML = online ? 'MAP &amp; MISSION <span id="warstatus" class="warstatus"></span>' : 'Battlefield <span id="warstatus" class="warstatus"></span>';
    if (heroLabel) heroLabel.innerHTML = online ? 'YOUR HERO <small>Choose the character kit you bring into this room.</small>' : 'Your hero <small>— right-click to move or attack-move. Active abilities display their hotkeys.</small>';
    if (heroLabel && mapInfo.conquest) {
      const inspect = document.createElement('button');
      inspect.type = 'button';
      inspect.id = 'room-explore';
      inspect.textContent = 'Hall of Heroes';
      inspect.onclick = () => this.openRoomHall?.();
      heroLabel.replaceChildren(inspect);
    }
    if (heroLabel && mode === 'campaign' && !this._customBattle && this._sheetCharacter()) heroLabel.innerHTML = 'EXPEDITION LEADER <small>Selected in your chapter. Go back to change leader or equipment.</small>';
    this._refreshBindLabels();
    if (diffLabel) diffLabel.textContent = online ? 'ROOM DIFFICULTY' : 'Difficulty';
    // Multiplayer setups choose the war mode here; solo modes chose it on the
    // Play Solo card, so the chips would be a second, contradictory entrance.
    this._renderModeSeg(mode, coop || !!online);
    this._buildLevelRow(this._campaignCleared || 0, this._customBattle || mode !== 'campaign', mode);
    if (!online && level != null) {
      const card = this.root.querySelector(`#levelrow [data-level="${Number(level)}"]`);
      if (card && !card.disabled) card.click();
    }
    this.setStartButton({ text: mapInfo?.terrainStudy ? '▶ EXPLORE TERRAIN' : this._startCopyFor(mode), disabled: false, title: '' });
    const previewCharacter = this._customBattle ? null : this._sheetCharacter();
    const canvas = setupScreen.querySelector('#setup-preview-canvas');
    if (this._customBattle && !mapInfo.conquest) {
      setupScreen.querySelector('#herorow').before(canvas);
      this.cb.onCharacterPreview?.({matchPick:true,proxyHero:this.selectedHero,canvasId:'setup-preview-canvas'});
    } else setupScreen.querySelector('.setup-stage').prepend(canvas);
    setupScreen.classList.toggle('custom-heroes',this._customBattle);
    if (previewCharacter) {
      this.cb.onCharacterPreview?.({
        raceKey: previewCharacter.raceKey, appearance: previewCharacter.appearance,
        customization: previewCharacter.customization, equipment: legalEquipment(previewCharacter),
        chapterLeader: previewCharacter.chapterLeader, proxyHero: previewCharacter.proxyHero,
        classKey: previewCharacter.classKey, canvasId: 'setup-preview-canvas',
      });
    }
    const mp = this.root.querySelector('#mp-panel');
    if (matchLobby) matchOptions.before(mp);
    else setupScreen.querySelector('.setup-scroll').append(mp);
    mp.classList.toggle('hidden', !coop && !online);
    if (online) {
      mp.dataset.init = '1';
      mp.innerHTML = `
        <div class="room-commandbar"><strong>${online.visibility === 'private' ? 'Private room' : 'Public room · Your name is visible'}</strong><span>Join code <code translate="no">${escapeHtml(online.join_code || '')}</code></span></div>
        <div class="mprow"><span class="mpstatus" id="online-status" role="status">Waiting for players</span></div>
        <div id="room-roster" class="roomroster"></div>
        <button class="diffbtn roomready hidden" id="room-ready" type="button">Ready</button>
        <button class="diffbtn hidden" id="room-reconnect" type="button">Reconnect to host</button>
        <div id="mp-sub"></div>
        <details class="room-chat-panel" ${matchLobby ? '' : 'open'}>
          <summary>Room chat</summary>
          <div class="roomchat">
            <div class="roomchatlog" id="roomchat-log" role="log"></div>
            <div class="roomchatrow">
              <input id="roomchat-input" name="message" maxlength="500" placeholder="Room chat…" aria-label="Room chat message" autocomplete="off">
              <button class="tbtn" id="roomchat-send" type="button">Send</button>
            </div>
          </div>
        </details>`;
      if (matchLobby) setupScreen.querySelector('#match-ready-actions').append(mp.querySelector('#room-ready'));
      this.roomRoster(this._playersFromOnlineGame(online), {
        maxPlayers: online.max_players || 4,
        isHost: false,
        code: online.join_code,
        mode: online.mode || mode,
        level: online.level || mapLevel || 1,
        difficulty: online.difficulty || this.selectedDiff,
      });
      this._wireRoomChat();
      this._wireRoomReady();
      const reconnect = this.root.querySelector('#room-reconnect');
      if (reconnect) reconnect.onclick = () => this.cb.onRoomReconnect && this.cb.onRoomReconnect();
      return;
    }
    if (coop && !mp.dataset.init) {
      mp.dataset.init = '1';
      mp.innerHTML = `
        <div id="room-roster" class="roomroster hidden"></div>
        <div class="mprow">
          <button class="diffbtn" id="mp-host">🌐 Host — create invite</button>
          <button class="diffbtn" id="mp-join">🔗 Join — paste invite</button>
          <span class="mphint">No servers: trade invite codes over any chat. The host picks the level and presses START.</span>
        </div>
        <div id="mp-sub"></div>`;
      mp.querySelector('#mp-host').onclick = () => { this.mpStatus('Creating invite code…'); this.cb.onHost(); };
      mp.querySelector('#mp-join').onclick = () => this.mpShowJoinInput();
    }
    // The steps are all in the DOM now: refresh the fold flag synchronously (a hidden
    // tab runs neither rAF nor scroll events) and once more when late layout settles.
    this._setupFold?.();
    requestAnimationFrame(() => this._setupFold?.());
  }

  _buildLevelRow(cleared, allUnlocked = false, mode = 'campaign') {
    this._campaignCleared = cleared;
    const row = this.root.querySelector('#levelrow');
    // showEnd replaces the setup overlay before the server receipt arrives.
    // Keep campaign state, but render the roster only when setup exists again.
    if (!row) return;
    row.innerHTML = '';
    const labyrinth = mode === 'labyrinth';
    // The war, in one line: Earth first, then the stars — and every world you
    // have taken back stays taken. The labyrinth is its own descent.
    const status = this.root.querySelector('#warstatus');
    if (status) {
      const worlds = Math.max(0, cleared - LEVELS.length);
      status.textContent = labyrinth
        ? `🌀 ${LABYRINTH_LEVELS.length} trials, each deeper than the last`
        : this._customBattle ? ''
        : cleared >= LEVELS.length
        ? `🌍 Earth retaken · ${worlds ? `${worlds} frontier world${worlds === 1 ? '' : 's'} liberated` : 'the galaxy awaits'}`
        : `🌍 The war for Earth: ${cleared}/${LEVELS.length} fronts won`;
    }
    // The authored war first; once it is won, the galaxy opens — every planet
    // you have cleared plus the next frontier world, without end. Labyrinth
    // trials are their own roster, all open from the start.
    let ids;
    if (labyrinth) {
      ids = LABYRINTH_LEVELS.map((l) => l.id);
      this.selectedLevel = ids[0];
    } else {
      this.selectedLevel = allUnlocked ? 1 : cleared + 1;
      ids = LEVELS.map((l) => l.id);
      if (this._customBattle) ids.push(...CUSTOM_LEVELS.filter(l => l.castleFlagship || (l.laneTest && !l.laneDuel) || (this._allowLocalStudy && globalThis.__castleThreeSeatPreview === true && ['localhost','127.0.0.1','[::1]'].includes(globalThis.location?.hostname))).map(l => l.id));
      // Survival rosters end with the kit holds: the maps built for the mode.
      if (mode === 'survival') ids.push(CAULDRON_ID, SPILLWAY_ID);
      if (allUnlocked || cleared >= LEVELS.length) {
        for (let id = LEVELS.length + 1; id <= Math.max(cleared + 1, LEVELS.length + 1); id++) ids.push(id);
      }
    }
    if (mode==='battle-or-ally') { ids = CUSTOM_LEVELS.filter(l=>l.castleFlagship).map(l=>l.id); this.selectedLevel=ids[0]; }
    if (this._campaignEncounter && this._encounterLevel) ids = ids.filter(id => id === this._encounterLevel);
    for (const id of ids) {
      const lv = levelById(id);
      const locked = allUnlocked ? false : lv.id > cleared + 1;
      const done = labyrinth ? !!(this._labyrinthClears || {})[lv.id] : lv.id <= cleared;
      // Landform and city plan are part of what a level IS — say so before
      // the player commits twenty minutes to it.
      const land = (TERRAIN_SHAPES[lv.theme.terrain] || {}).label || 'frontier';
      const plan = CITY_PLANS[lv.theme.city];
      const city = lv.labyrinth ? 'hero gauntlet — no colony' : plan ? plan.label : 'frontier city';
      const card = document.createElement('button');
      card.className = 'levelcard' + (lv.id === this.selectedLevel ? ' sel' : '')
        + (locked ? ' locked' : '') + (lv.galaxy ? ' galaxy' : '');
      card.dataset.level = lv.id;
      card.disabled = locked;
      card.innerHTML = `
        <canvas class="lvmap" width="80" height="80"></canvas>
        ${lv.castleTrial || lv.laneTest || lv.terrainStudy || lv.kitHold ? '' : `<span class="lvnum">${done ? '✅' : locked ? '🔒' : lv.galaxy ? '🌌' : lv.id}</span>`}
        <b>${lv.name}</b>
        <small>${lv.blurb}</small>
        <span class="lvland">🗺️ ${land} · 🏰 ${city}</span>
        <span class="lvboss">${lv.boss.icon} ${lv.boss.name}</span>`;
      if (!locked) {
        card.onclick = () => {
          this.selectedLevel = lv.id;
          for (const c of row.children) c.classList.toggle('sel', c === card);
          if (this.cb.onLevelPick) this.cb.onLevelPick(lv.id);
        };
        card.onmouseenter = (e) => this._showTip(e, `<b>${lv.boss.icon} ${lv.boss.name}</b><br><span class="tdesc">${lv.boss.desc}</span>`
          + (plan ? `<br><br><b>🏰 ${plan.label}</b><br><span class="tdesc">${plan.blurb}</span>` : ''));
        card.onmousemove = (e) => this._moveTip(e);
        card.onmouseleave = () => this._hideTip();
      }
      row.appendChild(card);
      this._queueLevelThumb(lv, card.querySelector('.lvmap'), locked);
    }
  }

  // The planet, drawn from its real terrain — the level select is a map of the
  // war, not a row of coloured buttons. Generation costs ~50ms per planet, so
  // thumbs render one per idle tick and cache by level id.
  _queueLevelThumb(lv, canvas, locked) {
    this._thumbCache = this._thumbCache || new Map();
    const cached = this._thumbCache.get(lv.id);
    if (cached) { canvas.getContext('2d').drawImage(cached, 0, 0, canvas.width, canvas.height); if (locked) this._dimThumb(canvas); return; }
    this._thumbQueue = this._thumbQueue || [];
    this._thumbQueue.push({ lv, canvas, locked });
    if (this._thumbTimer) return;
    const step = () => {
      const job = (this._thumbQueue || []).shift();
      if (!job) { this._thumbTimer = null; return; }
      if (job.canvas.isConnected) {
        try {
          const ready = this._thumbCache.get(job.lv.id);
          if (ready) {
            job.canvas.getContext('2d').drawImage(ready, 0, 0, job.canvas.width, job.canvas.height);
            if (job.locked) this._dimThumb(job.canvas);
          } else this._drawLevelThumb(job.lv, job.canvas, job.locked);
        } catch { /* a thumb is decoration */ }
      }
      this._thumbTimer = setTimeout(step, 30);
    };
    this._thumbTimer = setTimeout(step, 10);
  }

  _drawLevelThumb(lv, canvas, locked) {
    const map = new TerrainField(lv.seed, lv.theme, { size: lv.size, nests: lv.nests });
    const N = map.size;
    const off = document.createElement('canvas');
    off.width = 160; off.height = 160;
    const ctx = off.getContext('2d');
    const img = ctx.createImageData(off.width, off.height);
    const pal = lv.theme.palette;
    const colors = {
      0: pal.grass, 1: pal.forest, 2: pal.water, 3: pal.mountain,
      4: pal.sand, 5: pal.path, 6: 0xf3c53d, 7: 0xb8ccd8,
    };
    const sx = N / off.width, sz = N / off.height;
    for (let y = 0; y < off.height; y++) {
      for (let x = 0; x < off.width; x++) {
        const t = map.tiles[((y * sz) | 0) * N + ((x * sx) | 0)];
        const c = colors[t] ?? pal.grass;
        const o = (y * off.width + x) * 4;
        img.data[o] = (c >> 16) & 255; img.data[o + 1] = (c >> 8) & 255;
        img.data[o + 2] = c & 255; img.data[o + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    // The stakes, marked: gold flags for city sites, red for hives.
    for (const s of map.sites) {
      ctx.fillStyle = '#ffd75e';
      ctx.fillRect(s.x / sx - 1.5, s.z / sz - 1.5, 3, 3);
    }
    ctx.fillStyle = '#ff4a3c';
    for (const [x, z] of map.nestSpots) ctx.fillRect(x / sx - 1.5, z / sz - 1.5, 3, 3);
    this._thumbCache.set(lv.id, off);
    canvas.getContext('2d').drawImage(off, 0, 0, canvas.width, canvas.height);
    if (locked) this._dimThumb(canvas);
  }

  _dimThumb(canvas) {
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = 'rgba(8,10,14,0.62)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  setCampaign(cleared) {
    // Boot and later profile sync can run after an invite restores its map.
    // Keep progress for the next setup without replacing the live room's picks.
    this._campaignCleared = cleared || 0;
    if (this._shareLive && this._customBattle) return;
    this._buildLevelRow(this._campaignCleared);
  }

  _heroTip(h) {
    const a = h.ability;
    if (h.abilities) return `<b>${escapeHtml(h.name)}</b><br>` + h.abilities.map(ab=>`<b>${escapeHtml(ab.name)}</b><br>${escapeHtml(ab.desc)}<br>`).join('');
    const au = h.aura;
    const passives = (h.passives || [])
      .map((p) => `<span class="tfx">${p.icon} <b>${p.name}</b> — passive upgrade</span><br><span class="tdesc">${p.desc}</span>`)
      .join('<br>');
    return `<b>${h.icon} ${escapeHtml(h.name)}</b><br><span class="tdesc">${h.tagline}</span><br>` +
      (au ? `<span class="tfx">${au.icon} <b>${au.name}</b> — passive aura</span><br><span class="tdesc">${au.desc}</span><br>` : '') +
      (passives ? `${passives}<br>` : '') +
      `<span class="tfx">${a.icon} <b>${a.name}</b> — ${this._keyLabel('ability1')}, ${a.cd}s cooldown</span><br><span class="tdesc">${a.desc}</span>` +
      `<br><span class="tdesc">Level-ups grant upgrade points for Aura, Passive I, Passive II, or Ult Damage.</span>`;
  }

  // ---------- in-game HUD ----------

  initHUD(game, p, character = null) {
    this._contactTime = -1;
    this._stance = null;
    this._nearestContact = null;
    this._upgradesOpen = false;
    this._itemsKey = null; this._packKey = null;
    this._upgradePanelKey = null;
    this._combatAlertKey = null;
    this.root.querySelector('#topbar').classList.toggle('bot-match', isCastleBotMatch(game));
    this.root.querySelector('#topbar').classList.remove('hidden');
    this.root.querySelector('#actionbar').classList.remove('hidden');
    this.root.querySelector('#minimap-wrap').classList.remove('hidden');
    for (const chip of this.root.querySelectorAll('#stancebar .stance')) {
      chip.onclick = () => this.cb.onStance && this.cb.onStance(chip.dataset.st);
    }
    const card = this.root.querySelector('#build-card');
    if (card) card.onclick = (event) => {
      const found = event.target.closest('[data-build-found]');
      if (found) { this.cb.onBuildFound?.(Number(found.dataset.site)); return; }
      const choice = event.target.closest('[data-build-choice]');
      if (choice && !choice.disabled) this.cb.onBuildOrder?.(Number(choice.dataset.plot), choice.dataset.buildChoice || null);
      const gate = event.target.closest('[data-toggle-gate]');
      if (gate) this.cb.onToggleGate?.(Number(gate.dataset.toggleGate), gate.dataset.open === 'true');
      const door = event.target.closest('[data-reinforce-door]');
      if (door) this.cb.onReinforceDoor?.(Number(door.dataset.reinforceDoor));
      const cancel = event.target.closest('[data-build-cancel]');
      if (cancel) this.cb.onBuildCancel?.(Number(cancel.dataset.plot));
      if (event.target.closest('[data-build-close]')) this.cb.onBuildClose?.();
    };
    const h = game.heroes[p];
    if (character && character.proxyHero !== h.key) character = null;
    this._hudCharacter = character;
    const d = heroCopy(h.def, character);
    const kit = this.root.querySelector('#fight-kit');
    if (kit) {
      const entries = [
        d.aura ? { kind: 'AURA', icon: d.aura.icon, name: d.aura.name, desc: d.aura.desc } : null,
        ...(d.passives || []).map((passive, index) => ({
          kind: `PASSIVE ${index + 1}`, icon: passive.icon, name: passive.name, desc: passive.desc,
        })),
        ...heroAbilities(d).filter(ability => ability?.passive).map(ability => ({
          kind: 'PASSIVE', name: ability.name, desc: ability.desc, ability,
        })),
      ].filter(Boolean);
      kit.innerHTML = entries.map((entry) => `<div class="fight-ability" title="${escapeHtml(entry.name + ' · ' + (entry.desc || ''))}">
        <span>${entry.ability ? abilityGlyph(entry.ability) : hudGlyph(entry.kind === 'AURA' ? 'wave' : 'armor')}</span><b>${escapeHtml(entry.name)}</b><small>${entry.kind}</small>
      </div>`).join('');
      kit.classList.toggle('hidden', entries.length === 0);
    }
    const face = this.root.querySelector('#a-face .hud-portrait-static');
    const klass = character ? MMO_CLASSES[character.classKey] : null;
    this.root.classList.toggle('conquest-match', !!game.conquest);
    this.root.classList.toggle('solo-scenario', !!this._customBattle && !game.conquest && game.heroes.length === 1);
    const push = this.root.querySelector('#stancebar [data-st=attack]');
    push.title = game.conquest ? 'Send home troops to attack enemy towers and the Keep.' : 'All squads push the lanes to take nodes and siege hives.';
    paintCaptain(face, game.conquest && h.key);
    face.innerHTML = game.conquest ? '' : character && !character.chapterLeader ? klass.icon : PORTRAITS[d.key] ? `<img src="${PORTRAITS[d.key]}" loading="lazy" decoding="async" onerror="this.parentElement.textContent='${d.icon}'" alt="">` : d.icon;
    this.root.querySelector('#a-name').textContent = character ? (character.chapterLeader ? character.name : `${character.name} · ${klass.name}`) : d.name;
    const big = this.root.querySelector('#bigaction');
    this._spellBar?.dispose();
    this._abilitySlotMarkup = null;
    this._spellBar = game.conquest ? createSpellBar(this, h) : null;
    if (game.conquest) this._bigMode = 'cast';
    bindQuickCast(this, h, !!game.conquest);
    this.root.querySelector('#ability-slots').onclick = e => {
      const button = e.target.closest('[data-ability-slot]');
      if (button && !button.disabled) this.cb.onCast(Number(button.dataset.abilitySlot));
    };
    big.onclick = () => {
      if (this._bigMode === 'found') this.cb.onFound && this.cb.onFound(this._claimIndex);
      else if (this._bigMode === 'cast') this.cb.onCast();
    };
    // Play Solo can leave the cursor where this ability appears. Only
    // deliberate pointer movement should reveal the full hero description.
    big.onpointermove = game.conquest ? null : (e) => {
      if (this._bigMode === 'found' || e.pointerType === 'touch' || (!e.movementX && !e.movementY)) return;
      if (!this.tooltip.classList.contains('hidden')) { this._moveTip(e); return; }
      const hh = this._game ? this._game.heroes[this._p] : null;
      if (hh) this._showTip(e, this._heroTip(heroCopy(hh.def, this._hudCharacter)));
    };
    big.onpointerleave = () => this._hideTip();
    this._game = game;
    this._p = p;
  }

  setControlMode() {
    const multi = !!this._game?.heroes[this._p]?.def.abilities;
    this.root.querySelector('#actionbar')?.classList.toggle('multi-kit', multi);
    this.root.querySelector('#herostats')?.classList.remove('hidden');
  }

  // The building panel. Content comes from build-panel.js; this only diffs
  // the paint key so a steady panel is not rebuilt every frame.
  showBuildCard(card) {
    const el = this.root.querySelector('#build-card');
    if (!el) return;
    // A selected foundation starts construction. Only a standing building can
    // offer an upgrade. Group orders retain the shared Upgrade command.
    this._selectedPlot = card?.kind === 'plot' ? card : null;
    const kicker = this.root.querySelector('.commandtop .hud-console-title');
    if (kicker) hudText(kicker, card ? (card.kind === 'site' ? 'Founding site' : 'Building') : 'Commander');
    if (!card) {
      if (!el.classList.contains('hidden')) el.classList.add('hidden');
      this._buildCardKey = null;
      return;
    }
    const work = card.work;
    const key = JSON.stringify({
      id: card.plotId, site: card.siteIndex, kind: card.kind, canCancel: card.canCancel,
      gold: Math.floor(card.gold), tier: card.tier, hp: card.hp && Math.ceil(card.hp), maxHp: card.maxHp,
      blurb: card.blurb, muster: card.muster, gateOpen: card.gateOpen, breach: card.breach,
      work: work ? `${work.mode}:${work.cost}:${card.workStatus || ''}` : '',
      offers: (card.offers || []).map((offer) => offer.key + offer.cost).join(','),
      claim: card.claim ? `${card.claim.near}:${card.claim.afford}:${card.claim.rival}:${Math.ceil(card.claim.progress * 20)}` : '',
    });
    if (this._buildCardKey === key && !el.classList.contains('hidden')) {
      if (work) {
        const time = el.querySelector('[data-build-time]');
        const remaining = constructionTimeLeft(work, card.workRate);
        if (time.textContent !== remaining) time.textContent = remaining;
        const progress = el.querySelector('.build-progress');
        const percent = String(constructionPercent(work));
        if (progress.getAttribute('aria-valuenow') !== percent) {
          progress.setAttribute('aria-valuenow', percent);
          progress.firstElementChild.style.width = percent + '%';
        }
      }
      return;
    }
    this._buildCardKey = key;
    el.innerHTML = buildCardHtml(card);
    el.classList.remove('hidden');
  }

  focusBuildCard() {
    this.root.querySelector('#build-card')?.focus({ preventScroll: true });
  }

  // External build actions for the command row. Pass null to release the slot
  // back to the plot card or the stance buttons. `onCommandAction` receives the
  // action id. Plot orders keep their own buttons inside `#build-card`.
  setBuildCommands(actions) {
    const list = actions == null ? [] : normalizeCommandActions(actions);
    this._externalBuildCommands = list.length ? list : null;
    const row = this.root.querySelector('#build-commands');
    if (!row) return;
    if (!this._externalBuildCommands) {
      if (row.dataset.source === 'api') {
        row.classList.add('hidden');
        row.innerHTML = '';
        delete row.dataset.source;
      }
      return;
    }
    row.dataset.source = 'api';
    row.innerHTML = commandButtonsHtml(this._externalBuildCommands);
    row.classList.remove('hidden');
  }

  setHeroSelected(on) {
    const face = this.root.querySelector('#a-face');
    if (!face) return;
    const pressed = on ? 'true' : 'false';
    if (face.getAttribute('aria-pressed') !== pressed) face.setAttribute('aria-pressed', pressed);
    face.classList.toggle('is-selected', !!on);
  }

  setCameraLock(on) {
    const button = this.root.querySelector('#camera-lock');
    if (!button) return;
    const pressed = on ? 'true' : 'false';
    if (button.getAttribute('aria-pressed') !== pressed) button.setAttribute('aria-pressed', pressed);
    button.classList.toggle('is-on', !!on);
  }

  inspectUnit(game, unit, enemy = false, { touch = false } = {}) {
    this._battlePanel = { mode: 'unit', game, id: unit.id, enemy, touch };
  }

  // Several own units selected: a summary card, not one unit's sheet.
  inspectSelection(game, ids) {
    const list = [...ids];
    // One selected unit gets its full sheet (name, health, damage, range,
    // speed), not a "1 selected" summary — the sheet is what tells the player
    // what they picked.
    if (list.length === 1) { this._battlePanel = { mode: 'unit', game, id: list[0], enemy: false }; return; }
    this._battlePanel = { mode: 'units', game, ids: list };
  }

  inspectLoot(game, loot, touch) {
    this._battlePanel = { mode: 'loot', game, id: loot.id, touch };
  }

  inspectBuildings(game, ids) {
    this._battlePanel = { mode: 'buildings', game, ids: [...ids] };
  }

  showBattleSelection(label, detail = '') {
    const summary = this.root.querySelector('#battle-selection-summary');
    if (!summary) return;
    const copy = [label, detail].filter(Boolean).join(' · ');
    if (summary.textContent !== copy) summary.textContent = copy;
    summary.title = copy;
    summary.classList.toggle('hidden', !label);
  }

  _updateBattleDetails(game, player, { canOrder = true } = {}) {
    const panel=this.root.querySelector('#battle-details'),body=this.root.querySelector('#battle-details-content');
    const card=this.root.querySelector('#selection-card');
    const row=this.root.querySelector('#build-commands');
    const separate=node=>node&&node!==panel;
    const clearDock=()=>{
      if(separate(card)&&!card.classList.contains('hidden')){card.classList.add('hidden');card.innerHTML='';delete card.dataset.markup;}
      if(separate(row)&&row.dataset?.source==='group'&&!this._externalBuildCommands){row.classList.add('hidden');row.innerHTML='';delete row.dataset.source;}
    };
    const showDock=(html)=>{
      // A headless check uses one stand-in node for every query. Write the
      // same markup there. The live HUD uses the selection card instead.
      if(!separate(card)){panel.classList.remove('hidden');if(body)body.innerHTML=html;return;}
      panel.classList.add('hidden');
      if(!html){clearDock();return;}
      if(card.dataset.markup!==html){
        card.dataset.markup=html;card.innerHTML=html;
        const orders=card.querySelector('.inspect-building-orders');
        if(separate(row)&&!this._externalBuildCommands){
          if(orders){row.dataset.source='group';row.replaceChildren(orders);row.classList.remove('hidden');}
          else if(row.dataset.source==='group'){row.classList.add('hidden');row.innerHTML='';delete row.dataset.source;}
        }
      }
      card.classList.remove('hidden');
    };
    const selection=this._battlePanel;
    if(!selection){panel.classList.add('hidden');clearDock();return;}
    let html='';
    if(selection.mode==='units') {
      const units=selection.ids.map(id=>game.units.find(u=>u.id===id)).filter(u=>u&&!u.dead&&u.hp>0);
      if(selection.game!==game||!units.length){this._battlePanel=null;panel.classList.add('hidden');clearDock();return;}
      const counts={};
      for(const u of units){const name=u.def?.name||(u.hero?'Hero':'Troop');counts[name]=(counts[name]||0)+1;}
      const heroIn=units.some(u=>u.hero);
      const order = combinedArmsFor(game.levelId, game.mode)
        ? 'Squads follow their stance. Right-click commands your hero.'
        : heroIn ? 'Right-click orders these troops and your hero.'
        : 'Right-click orders them.';
      const hp=units.reduce((s,u)=>s+Math.max(0,u.hp),0),maxHp=units.reduce((s,u)=>s+u.maxHp,0);
      const grid = unitGridHtml(units.map((unit) => ({
        id: unit.id,
        name: unit.def?.name || (unit.hero ? 'Hero' : 'Troop'),
        icon: unit.hero ? '★' : unit.def?.icon || '',
        hp: Math.max(0, unit.hp),
        maxHp: unit.maxHp,
      })));
      html=`<h3>${units.length} selected</h3><div class="unit-grid">${grid}</div><p>${Object.entries(counts).map(([n,c])=>`${c}× ${escapeHtml(n)}`).join(' · ')} · ${Math.ceil(hp)} / ${Math.ceil(maxHp)} HP</p><div class="inspect-health"><span style="width:${maxHp?Math.max(0,Math.min(100,hp/maxHp*100)):0}%"></span></div><p>${order}</p>`;
    } else if (selection.mode === 'buildings') {
      const built = new Set(game.buildings.filter(building => building.alive).map(building => building.plotId));
      const plots = game.plots.filter(plot => selection.ids.includes(plot.id) && (fortificationFamily(plot) || built.has(plot.id))
        && game._ownsPlot(player, plot) && !game.plotLocked(plot) && game.firstSiegePlotVisible(plot));
      if (selection.game !== game || !plots.length) { this._battlePanel = null; panel.classList.add('hidden'); clearDock(); return; }
      const family = fortificationFamily(plots[0]);
      const ward = game.isWholeFortificationWard(plots, player);
      const groupName = family && plots.every(plot => fortificationFamily(plot) === family)
        ? family === 'gate' ? 'gates' : 'wall sections' : 'buildings';
      const title = ward ? wardLabel(plots) : `${plots.length} ${groupName} selected`;
      const offers = game.fortificationGroupOffers(plots.map(plot => plot.id), player);
      const purchasable = offers.map(offer => {
        const verb = { build: 'Build', upgrade: 'Upgrade', repair: 'Repair', rebuild: 'Rebuild' }[offer.mode];
        const target = ward ? (offer.orders.length === plots.length ? 'whole section' : `${offer.orders.length} of ${plots.length} parts`)
          : `${plots.length} ${groupName}`;
        const action = `${verb} ${target}${offer.branch ? ' · ' + offer.branch : ''}`;
        const time = Math.max(...offer.orders.map(({ offer }) => offer.time));
        return `<button type="button" class="tbtn" data-build-group="${escapeHtml(offer.key)}" data-mode="${offer.mode}" data-cost="${offer.cost}" ${game.goldFor(player) >= offer.cost - 1e-6 ? '' : 'disabled'}><span>${escapeHtml(action)}</span><small>${offer.cost} gold · ${game.builderOpening && offer.mode === 'upgrade' ? 'Crew queue' : `${time.toFixed(1)}s`}</small></button>`;
      });
      const gates = canOrder ? plots.filter(plot => ownedGate(game, plot)
        && game.buildings.some(building => building.alive && building.plotId === plot.id && building.gate)) : [];
      for (const gate of gates) {
        const action = gate.gateOpen ? 'Close gate' : 'Open gate';
        purchasable.push(`<button type="button" class="tbtn" data-toggle-gate="${gate.id}" data-open="${!gate.gateOpen}"><span>${action}</span></button>`);
        const nextDoor = gameKit(game)?.doors?.tiers[(gate.doorTier | 0) + 1];
        if (nextDoor) purchasable.push(`<button type="button" class="tbtn" data-reinforce-door="${gate.id}" ${game.goldFor(player) >= nextDoor.cost ? '' : 'disabled'}><span>Reinforce: ${escapeHtml(nextDoor.name)}</span><small>${nextDoor.cost} gold</small></button>`);
      }
      const rows = plots.map(plot => {
        const name = plot.name || (fortificationFamily(plot) === 'gate' ? 'Gate' : PLOT_KINDS[plot.kind].name);
        const hp = game.plotHpState(plot);
        const status = plot.work ? 'In progress' : plot.ruined ? 'Ruined' : hp.maxHp ? `${Math.ceil(hp.hp)} / ${Math.ceil(hp.maxHp)} HP` : 'Unbuilt';
        return `<li><button type="button" class="tbtn" data-inspect-building="${plot.id}"><span>${escapeHtml(name)}</span><small>${status}</small></button></li>`;
      });
      const scope = ward ? `<p>${plots.reduce((sum, plot) => sum + plot.tiles.length, 0)} tiles across ${plots.length} parts</p>` : '';
      html = `<h3>${escapeHtml(title)}</h3>${scope}${purchasable.length ? `<div class="inspect-building-orders">${purchasable.join('')}</div>` : ''}<ul class="inspect-building-list">${rows.join('')}</ul>`;
    } else if(selection.mode==='items') {
      const hero=game.heroes[player];
      const rows = (keys, fieldPack = false) => keys.map((key, index) => {
        const item = itemInfo(key);
        if (!item) return '';
        const drop = fieldPack && canOrder
          ? `<button type="button" class="field-item-action" data-field-drop="${index}" data-item-key="${escapeHtml(key)}" aria-label="Drop ${escapeHtml(item.name)}"${hero.dead ? ' disabled' : ''}>Drop</button>` : '';
        return `<article class="battle-item">${this._itemSummary(item)}${drop}</article>`;
      }).join('');
      const dropKey = this._keyLabel('drop_item');
      const tip = canOrder && hero?.pack?.length && dropKey !== '—' ? `<p><kbd>${escapeHtml(dropKey)}</kbd> drops the newest find.</p>` : '';
      html = `<h3>Carried items</h3><h4>Field pack · ${(hero?.pack || []).length}/${PACK_SLOTS}</h4>${tip}${rows(hero?.pack || [], true) || '<p>No field finds yet. Walk over loot to collect it.</p>'}<h4>Automatic signature bonuses</h4>${rows(hero?.items || []) || '<p>No signature bonuses yet.</p>'}<h4>Equipped gear</h4>${rows(Object.values(hero?.equipment || {}).filter(Boolean)) || '<p>No additional gear equipped.</p>'}`;
    } else if (selection.mode === 'loot') {
      const loot = selection.game === game && game.loot.find(item => item.id === selection.id && !item.hidden);
      const item = loot && itemInfo(loot.key);
      const visible = item && fogVisionSources(game).some(s => Math.hypot(s.x - loot.x, s.z - loot.z) < s.radius);
      if (!visible) { this._battlePanel = null; panel.classList.add('hidden'); clearDock(); return; }
      html = `<h3>Field loot</h3>${this._itemSummary(item)}<p>Walk over this item to collect it.</p>
        ${selection.touch && canOrder ? `<button class="field-item-action" type="button" data-move-to-loot="${loot.id}">Move to item</button>` : ''}`;
    } else {
      const rival = selection.enemy && game.castleRelations
        && game.units.find(u => u.id === selection.id && rivalInView(game, u) && !hiddenByWeave(game,u));
      const unit = rival || (selection.enemy ? game.zombies : game.units).find(u => u.id === selection.id);
      const visible=!selection.enemy||fogVisionSources(game).some(s=>Math.hypot(s.x-unit?.x,s.z-unit?.z)<s.radius);
      if(selection.game!==game||!unit||unit.dead||unit.hp<=0||!visible){this._battlePanel=null;panel.classList.add('hidden');clearDock();return;}
      if (!selection.enemy && unit.hero) { showDock(''); return; }
      const def=heroCopy(unit.def||{},unit===game.heroes[player]?this._hudCharacter:null),stats=unit.hero?game.heroStats(unit):null;
      const windup = {
        acid: 'Aiming acid. Move out of the ring.',
        slam: 'Winding up a smash. Move or interrupt.',
        ambush: 'About to erupt. Move away or interrupt.',
        breach: 'Bracing to break the wall. Interrupt before impact.',
        dive: 'Lining up a dive. Break range or interrupt.',
        spore: 'Tracking aircraft. Break range or interrupt.',
      }[unit.windup?.kind];
      const activity=windup?windup:unit.target?'Engaging a target':unit.moving?'Moving':selection.enemy?'Holding position':({defend:'Defending the city',guard:'Following the hero',attack:'Pushing the lanes'}[game.stanceFor?.(unit.ownerSeat ?? player) ?? game.stance]||'Holding position');
      const hp=Math.max(0,Math.ceil(unit.hp)),max=Math.ceil(unit.maxHp);
      if (rival) {
        const hero = game.heroes[player];
        const attackable = combatTarget(game, hero, rival.id);
        const focused = hero?.focusId === rival.id;
        const limited = hero && !canShootEnemy(hero, rival);
        const focus = game.canFocusEnemy(hero, rival);
        const order = !attackable ? 'Scouts can duel only in the same empty ruin.'
          : limited ? 'Use a ranged weapon against flyers.'
          : hero?.orderId === rival.id ? 'Pursuing. Clear to hold position.'
          : focused ? 'Focusing in range. Clear for automatic attacks.'
          : focus ? 'Attack pursues. Focus holds position.'
          : 'Attack to approach. Focus when in range.';
        // Keep the buttons in place while health ticks. Replacing a button
        // between pointerdown and pointerup swallows taps during a fight.
        const actions = canOrder && hero && !hero.dead ? `
          <div class="rival-orders">
            <button class="focus-enemy" type="button" data-attack-enemy="${rival.id}" ${!attackable || limited ? 'disabled' : ''}>Attack</button>
            <button class="focus-enemy" type="button" data-focus-enemy="${focused ? 'clear' : rival.id}" ${!focused && !focus ? 'disabled' : ''}>${focused ? 'Clear' : 'Focus'}</button>
          </div>
          <p>${order}</p>` : '';
        showDock(`<div class="rival-inspect">
          <h3>${escapeHtml(def.name || 'Rival')}${unit.hero ? ' · L' + unit.level : ''} <small data-rival-health></small></h3>
          ${actions}
          <p>${unit.hero ? 'Enemy hero' : 'Enemy troop'} · ${Math.round(stats?.damage ?? def.dmg ?? 0)} damage · ${(stats?.range ?? def.range ?? 0).toFixed(1)} range</p>
        </div>`);
        const health = card.querySelector('[data-rival-health]');
        if (health) health.textContent = `${hp} / ${max} HP`;
        return;
      }
      html=`<h3>${escapeHtml(def.name||(unit.type?unit.type[0].toUpperCase()+unit.type.slice(1):'Unit'))}</h3><p>${selection.enemy?'Enemy':unit.hero?'Allied hero':'Allied troop'} · ${escapeHtml(activity)}</p><div class="inspect-health"><span style="width:${Math.max(0,Math.min(100,unit.hp/unit.maxHp*100))}%"></span></div><b>${hp} / ${max} HP</b><dl><dt>Damage</dt><dd>${Math.round(stats?.damage??def.dmg??0)}</dd><dt>Range</dt><dd>${(stats?.range??def.ranged??def.range??.75).toFixed(1)}</dd><dt>Speed</dt><dd>${(stats?.speed??(selection.enemy?def.chase:def.speed)??0).toFixed(1)}</dd></dl>${def.desc?`<p>${escapeHtml(def.desc)}</p>`:''}`;
    }
    if(selection.mode==='unit' && selection.enemy) {
      const hero=game.heroes[player],enemy=game.zombies.find(z=>z.id===selection.id);
      const focused=hero?.focusId===enemy?.id,canFocus=game.canFocusEnemy(hero,enemy);
      const airLimited = !!hero && !canShootEnemy(hero, enemy);
      const airNote = 'Equip a ranged weapon or muster anti-air troops to engage flyers.';
      const focusAction=`<button class="focus-enemy" data-focus-enemy="${focused?'clear':enemy?.id}" ${!focused&&!canFocus?'disabled':''}>${focused?'Clear attack focus':'Focus attacks'}</button><p>${airLimited?airNote:focused?'Your hero prioritizes this enemy.':canFocus?'Prioritize this enemy; movement stays manual.':'Move your hero into weapon range to focus.'}</p>`;
      const action = selection.touch
        ? `<button type="button" class="focus-enemy" data-attack-enemy="${enemy.id}"${airLimited ? ' disabled' : ''}>Attack</button>${airLimited ? `<p>${airNote}</p>` : ''}`
        : focusAction;
      html = html.replace('<dl>', action + '<dl>');
    }
    const inHud = selection.mode === 'units' || selection.mode === 'buildings' || selection.mode === 'unit';
    if (inHud) { showDock(html); return; }
    clearDock();
    panel.classList.remove('hidden');
    if (body.battleDetailsMarkup !== html) {
      body.battleDetailsMarkup = html;
      body.innerHTML = html;
    }
  }

  showHeroLevelUp(level, earned, available) {
    const notice = this.root.querySelector('#hero-level-up');
    if (!notice) return;
    window.clearTimeout(this._heroLevelTimer);
    notice.querySelector('.hero-level-up-number').textContent = `Level ${level}`;
    this._levelUpPoints = available;
    const pointLabel = earned === 1 ? 'skill point' : 'skill points';
    notice.querySelector('.hero-level-up-points').textContent = earned
      ? `+${earned} ${pointLabel} · ${available} unspent` : 'Health restored';
    notice.classList.remove('hidden');
    this._heroLevelTimer = window.setTimeout(() => this.clearHeroLevelUp(), 4600);
  }

  clearHeroLevelUp() {
    this._levelUpPoints = null;
    window.clearTimeout(this._heroLevelTimer);
    this.root.querySelector('#hero-level-up')?.classList.add('hidden');
  }

  update(game, p = 0, controls = {}) {
    if (game.level?.castleFlagship || this._fieldOrders) updateBriefing(this, game, p, controls.canOrder);
    const goldHelp = survivalGoldHelp(game);
    if(this._battleGame!==game){
      this._battleGame=game;this._battlePanel=null;this.clearHeroLevelUp();
      const economy = this.root.querySelector('[data-builder-order="economy"]');
      this._economyTitle ??= economy.title;
      economy.title = goldHelp || this._economyTitle;
      this.root.querySelector('#builder-options')?.classList.add('hidden');
      this.root.querySelector('#builder-toggle')?.setAttribute('aria-expanded', 'false');
    }
    this._updateBattleDetails(game, p, controls);
    if (game.conquest && !game.over) {
      const active = controls.canClaim ?? this.overlayHidden();
      updateBanners(this, game, p, controls.canOrder !== false, active, controls);
      this.banners.pollPad(active);
    }
    const builder=this.root.querySelector('#builder-controls'),b=game.commanderBases?game.commanderBases[p]?.crew:game.builders,sharedGuest=!game.commanderBases&&p!==0;
    builder.classList.toggle('hidden',!b||game.mode==='labyrinth'||game.over||!!this._battlePanel);
    if(b){
      this._builderPaused=b.paused;
      this.root.querySelector('#builder-toggle').textContent = game.builderOpening ? `Builders · ${b.workers ?? 1}` : 'Builders';
      const builderState = b.paused && !b.manualQueue?.length ? 'Automatic work paused' : builderStatus(game, b);
      const workforce = b.workers > 1 ? ` · +${Math.round((b.rate - 1) * 100)}% work rate` : '';
      const growth = builderGrowth(game, p, b), growthButton = this.root.querySelector('#builder-growth');
      growthButton.classList.toggle('hidden', !growth);
      if (growth) {
        growthButton.dataset.facility = growth.id;
        if (growthButton.textContent !== growth.label) growthButton.textContent = growth.label;
      }
      const focusTitle = BUILDER_ORDERS[b.order] || BUILDER_ORDERS.develop;
      const count = b.approved?.length ?? 0;
      const status = controls.crewSelected
        ? `${focusTitle} · ${count} plot${count === 1 ? '' : 's'} approved`
        : builderState + workforce;
      this.root.querySelector('#builder-status').textContent = status;
      this.root.querySelector('#builder-toggle').title = builderState + workforce + (growth ? ` · ${growth.label}` : '');
      const reserve=this.root.querySelector('#builder-reserve'),pause=this.root.querySelector('#builder-pause');
      const buildFocus = !!(controls.crewSelected || controls.plotSelected);
      this._buildCommands = buildFocus;
      const buildbar = this.root.querySelector('#buildbar');
      buildbar.classList.toggle('hidden', !buildFocus);
      for (const option of buildbar.querySelectorAll('[data-builder-order]')) {
        option.disabled = sharedGuest;
        const pressed = String(option.dataset.builderOrder === b.order);
        if (option.getAttribute('aria-pressed') !== pressed) option.setAttribute('aria-pressed', pressed);
      }
      const startApproval = builder.querySelector('#builder-approve');
      startApproval.disabled = sharedGuest;
      const approvalLabel = controls.zoneArmed ? 'Cancel approval' : 'Approve ground';
      if (startApproval.textContent !== approvalLabel) startApproval.textContent = approvalLabel;
      const balanced = builder.querySelector('#builder-balanced');
      // Reissuing the current order cancels and replans any automatic job.
      balanced.disabled = sharedGuest || (b.order === 'develop' && !b.paused);
      balanced.setAttribute('aria-pressed', String(b.order === 'develop'));
      const approve = buildbar.querySelector('[data-approve-zone]');
      approve.disabled = sharedGuest;
      approve.setAttribute('aria-pressed', String(!!controls.zoneArmed));
      const upgrade = buildbar.querySelector('[data-upgrade-plot]');
      const plot = this._selectedPlot;
      const action = BUILD_VERBS[plot?.work?.mode || plot?.offers?.[0]?.mode] || 'Upgrade';
      if (upgrade.getAttribute('aria-label') !== action) {
        upgrade.querySelector('.hud-command-name').textContent = action;
        upgrade.setAttribute('aria-label', action);
      }
      upgrade.disabled = sharedGuest || !controls.plotSelected || !!(plot && !plot.offers.some(o => o.cost <= plot.gold + 1e-6));
      if(document.activeElement!==reserve)reserve.value=b.reserve;
      for(const control of [reserve,pause])control.disabled=sharedGuest;
      pause.textContent = b.paused ? 'Resume automatic work' : 'Pause automatic work';
      for(const kind of ['tower','wall']){const field=this.root.querySelector('#builder-'+kind);if(document.activeElement!==field)field.value=b.branches?.[kind]||'ask';field.disabled=sharedGuest;}
      const description = goldHelp && ['economy', 'prosper', 'develop'].includes(b.order)
        ? goldHelp
        : Object.hasOwn(BUILDER_FOCUS, b.order)
          ? 'Builders choose the best ' + focusTitle.toLowerCase() + ' inside approved ground'
            + (goldHelp ? '.' : ', including an upgrade when it pays back sooner.')
          : { maintain: 'Repair and rebuild approved structures only.', develop: 'Compare economy, defense, troops, and the workshop inside approved ground.',
            expand: 'Work approved frontier holdings.', fortify: 'Build walls and towers inside approved ground.',
            prosper: 'Grow income inside approved ground.', mobilize: 'Build troop camps inside approved ground.' }[b.order] || '';
      const prefix = b.paused ? (game.builderOpening
        ? 'Paid orders still run while automatic work is paused. ' : 'Automatic work is paused. ')
        : (builderState ? builderState + '. ' : '');
      this.root.querySelector('#builder-help').textContent = sharedGuest ? 'The host directs the shared colony crew.' : prefix + description;
    } else {
      this._buildCommands = false;
      this.root.querySelector('#buildbar')?.classList.add('hidden');
    }
    const q = (id) => this.root.querySelector(id);
    const founding=game.commanderBases ? game.canFound(p) : game.phase==='found';
    this._paintCapture(game, p, founding && controls.canClaim, controls.opening);
    const instantTownClaim = game.instantTownClaim && !game.commanderBases;
    const choosingTown = !!(instantTownClaim && founding && controls.canClaim);
    q('#topbar').classList.toggle('town-founding', choosingTown);
    this._paintTownClaim(game, p, (instantTownClaim || game.soloCastleExpansion) && controls.canClaim);
    // On phones the Claim card replaces the transient survey. Dismiss the
    // duplicate now so it cannot reappear after paying for the Keep.
    if (choosingTown && !q('#site-claim').hidden && this.banner.classList.contains('location') && window.innerWidth <= 900) {
      clearTimeout(this._bt);
      this.banner.className = '';
    }
    const controlMode = controls.controlMode || 'build';
    this.setControlMode(controlMode);
    const gold = q('#r-gold');
    const balance = Math.floor(game.commanderBases ? game.goldFor(p) : game.gold);
    const income = ((game.commanderBases?.[p]?.incomeRate ?? game.incomeRate ?? 0) * 60).toFixed(1);
    const amount = `Gold <b>${balance}</b><small class="income-rate">+${income}/min</small>`;
    if (gold.lastAmount !== amount) gold.innerHTML = gold.lastAmount = amount;
    hudTitle(gold, game.conquest ? 'Earn gold to train your home camp or order reinforcements.'
      : goldHelp || 'Gold · income from surviving buildings. Captured ground needs a Forward Camp in Iron Rain. Building and repair spending reduces the balance.');

    // Threat: the clock that replaced nightfall. The bar inside the chip fills
    // toward the next surge, so "something is coming" is always legible.
    const labyrinth = game.mode === 'labyrinth';
    q('#r-gold').classList.toggle('hidden', labyrinth);
    q('#r-army').classList.toggle('hidden', labyrinth);
    const held = game.heldNodes ? game.heldNodes() : 0;
    const nests = game.liveNests ? game.liveNests() : 0;
    const frac = Math.max(0, Math.min(1, (game.threat || 0) % 1));
    const siege = game.upcomingSiege();
    const launch = siege.length ? Math.min(...siege.map(({ seconds }) => seconds)) : null;
    const longSiege = game.level.castleFlagship && game.ironRain && !game.castleRelations;
    const baseCount = !longSiege && siege.length > 1 ? ` · ${siege.length} fronts` : '';
    const soloLongSiege = game.level.castleFlagship && game.ironRain && !game.commanderBases;
    const raiders = soloLongSiege && game.zombies.some(zombie => zombie.wave && !zombie.dead);
    const specialist = siege.filter(front => front.roster && front.seconds <= 7).sort((a, b) => a.seconds - b.seconds)[0];
    const clock = game.waveClock?.();
    const outposts = game.level.laneTest && !game.level.conquest;
    // Conquest uses public post timers in place of these two hidden counters.
    if (!game.conquest) q('#r-day').innerHTML = outposts ? (game.level.laneDuel ? '<b>Duel</b>' : '<b>Lane practice</b>') : game.level.terrainStudy ? '<b>Terrain exploration</b>' : founding
      ? game.castleCapture ? '<b>Scout a ruin</b>' : longSiege ? (choosingTown && !q('#site-claim').hidden ? '<b>At a gold flag</b>' : '<b>Find a gold flag</b>') : '🏳️ <b>Claim your ground</b>'
      : game.ironRain?.prep > 0
        ? `<b>Prepare ${Math.ceil(game.ironRain.prep)}s${baseCount}</b>`
      : game.finalStand
        ? labyrinth ? '👑 <b>The champion walks</b>' : longSiege ? '<b>Final battle</b>' : game.ironRain ? '<b>Defeat the commander</b>' : '☠️ <b>Final counterattack</b>'
        : labyrinth
          ? `${['🕯️ <b>Quiet</b>', '👣 <b>Something follows</b>', '☠️ <b>The pursuit</b>', '🚨 <b>The flood</b>'][game.pursuitStage || 0]}<i class="threatbar" style="--f:${Math.min(100, ((game.pursuitTime || 0) / 360) * 100).toFixed(0)}%"></i>`
          : game.mode === 'daily'
            ? `⚔️ <b>Wave ${game.dailyCleared || 0}/${game.daily?.waves?.length || 0}</b>`
            : clock?.typed
              ? `<b class="wave-clock">${waveClockText(clock)}${gateStateText(game)}</b><i class="threatbar" style="--f:${(frac * 100).toFixed(0)}%"></i>`
            : specialist
              ? `<b>${specialist.roster.warning} ${specialist.seconds}s</b>`
              : launch !== null && (launch <= 15 || (soloLongSiege && !raiders))
                ? `<b>Muster ${launch}s${baseCount}</b>`
              : raiders ? '<b>Raiders on the field</b>'
              : `<b>Threat ${game.threatLevel}</b><i class="threatbar" style="--f:${(frac * 100).toFixed(0)}%"></i>`;
    if (!game.conquest) q('#r-day').title = labyrinth
      ? game.finalStand ? 'Defeat the champion.' : 'Pursuit from behind pauses during chamber fights and blessing choices.'
      : outposts ? 'Escort your troops across the lane.' : specialist
      ? specialist.roster.response
      : soloLongSiege && launch !== null
        ? `Next launch in ${launch}s from ${siege.length} marked ${siege.length === 1 ? 'front' : 'fronts'}. Raiders march from the marked strongholds after launching.`
        : siege.length ? 'Marked hives are next to muster. Dashed lines show likely approaches.' : '';
    q('#r-day').classList.toggle('danger', !!game.finalStand || (game.soloTrial
      ? game.pursuitStage >= 2 : frac > 0.85 || (launch !== null && launch <= 10)));
    if (labyrinth || outposts) updateScenarioOrders(this, game);
    // In the labyrinth the front is chambers and lives, not nodes and camps.
    if (labyrinth) {
      const { cleared, total } = trialProgress(game);
      q('#r-front').innerHTML = `Chambers <b>${cleared}/${total}</b> · ❤️ <b>${game.lives}</b>`;
      q('#r-front').title = 'Brood chambers razed · shared lives left';
      q('#r-front').classList.toggle('danger', game.lives === 0);
    } else if (outposts) {
      const objective = game.level.laneDuel ? (p === 0 ? 'East Keep' : 'West Keep') : 'East Outpost';
      q('#r-front').textContent = 'Destroy ' + objective;
      q('#r-front').title = 'Defend your Keep and destroy the ' + objective + '.';
      q('#r-front').classList.remove('danger');
    } else if (game.soloCastleExpansion) {
      const count = game.castleExpansions.filter(post => post.state === 'held').length;
      q('#r-front').innerHTML = `Outposts <b>${count}</b> · Hives <b>${nests}</b>`;
      q('#r-front').title = 'Ride to a gold outpost marker to expand';
      q('#r-front').classList.remove('danger');
    } else if (!game.conquest) {
      const total = game.activeNodes ? game.activeNodes().length : game.nodes.length;
      q('#r-front').title = 'Lane nodes held and active hives';
      q('#r-front').innerHTML = `Nodes <b>${held}</b>/${total} · Hives <b>${nests}</b>`;
      q('#r-front').classList.toggle('danger', held === 0 && game.phase !== 'found');
    }

    const orders = q('#siege-orders');
    const flagship = !!game.level.castleFlagship;
    orders.classList.toggle('hidden', !flagship);
    q('#r-front').classList.toggle('hidden', flagship);
    if (flagship) {
      const sites = game.nests.filter(n => !n.offMap);
      const remaining = sites.filter(n => n.alive);
      const ops = knownSiegeOrders(game), quest = ops[0];
      const relations=game.castleRelations, dip=q('#siege-diplomacy');
      const bots = relations && game.castleBotsV2 ? Object.keys(game.computerSeats).map(Number) : [];
      const fixed = side => bots.some(i => relations.sides[i] === side && (relations.alive & (1 << i)));
      dip.hidden=!relations;
      if(relations && orders.open){
        const vision = fogVisionSources(game);
        const targets = game.buildings.filter(b => b.alive && (b.kind === 'hq' || b.expansionHall)
          && visibleInFog(vision, b.cx, b.cz));
        const key=JSON.stringify([p,relations,bots,targets.map(b => b.id),game.commanderBases.map(b=>b.site),!!game.over]);
        if(dip.dataset.key!==key){dip.dataset.key=key; dip.replaceChildren();
          relations.sides.forEach((side,to)=>{
            if(to===p)return;
            const btn=document.createElement('button'), alive=Boolean(relations.alive & (1<<to)), allied=side===relations.sides[p];
            const sent=Boolean(relations.offers[p] & (1<<to)), received=Boolean(relations.offers[to] & (1<<p));
            const ready=Boolean(game.hqFor(p)&&game.hqFor(to));
            btn.type='button';btn.textContent='Seat '+(to+1)+' · '+(!alive?'Defeated':allied?'Ally':!ready?'Awaiting Keeps':sent?'Offer sent':received?'Accept alliance':'Offer alliance');
            btn.disabled=game.over||!ready||!alive||allied||sent||!(relations.alive & (1<<p));
            if (fixed(side) || fixed(relations.sides[p]) || bots.includes(to)) {
              btn.textContent = (bots.includes(to) ? 'Bot ' : 'Seat ') + (to+1) + ' · ' + game.heroes[to].def.name + ' · ' + (!alive ? 'Defeated' : allied ? 'Ally' : 'Enemy');
              btn.disabled = true;
            }
            btn.onclick=()=>this.cb.onAlliance?.(to);dip.appendChild(btn);
            if (!game.over && ready && alive && !allied && (relations.alive & (1 << p))) {
              for (const target of targets) {
                if (target.ownerSeat !== to) continue;
                const raid = document.createElement('button');
                raid.type = 'button';
                const site = target.expansionSite;
                const name = site == null ? 'Keep' : 'outpost · ' + (game.map.sites[site]?.name || (site + 1));
                raid.textContent = 'Attack Seat ' + (to + 1) + ' ' + name;
                raid.onclick = () => { orders.open = false; this.cb.onRaidKeep?.(to, site ?? null); };
                dip.appendChild(raid);
              }
            }
          });
        }
      }
      const mission = longSiegeObjective(game, p, founding, sites, remaining);
      orders.classList.toggle('long-siege', !!mission);
      const objective = mission ? mission.detail : bots.length ? 'Destroy rival Keeps. Use Follow and attack a visible Keep to send your troops in. Bots stay on their starting teams.' : relations ? 'Defeat rival Keeps or ally. Every member must agree; alliances last the match.' : remaining.length ? 'Destroy all enemy spawns to draw out the commander.' : 'All spawns destroyed. Defeat the commander to win.';
      q('#siege-count').textContent = mission ? mission.count : relations ? 'Battle or Ally' : 'Spawns ' + (sites.length - remaining.length) + '/' + sites.length;
      q('#siege-side').textContent = mission ? mission.action : bots.length ? 'Teams' : relations ? 'Diplomacy' : quest ? (quest.kind === 'miniboss' ? 'Miniboss' : 'Side quest') : 'Orders';
      if (orders.open) {
        q('#siege-instruction').textContent = objective;
        const targets = q('#siege-targets');
        if (mission?.nearest) {
          let focus = targets.querySelector('button');
          if (!focus) {
            focus = document.createElement('button');
            focus.type = 'button';
            targets.replaceChildren(focus);
          }
          const front = mission.nearest;
          focus.textContent = `Locate ${front.name} · ${mission.direction}`;
          focus.onclick = () => { orders.open = false; this.cb.onLook?.(front.x, front.z); };
        } else targets.textContent = relations || mission ? '' : remaining.map(n => n.name).filter(Boolean).join(' · ');
        const entries = relations ? [] : ops.map(o => ({...o, direction:bearing(game.heroes[p],o)}));
        const list=q('#siege-quests');
        const key=JSON.stringify([!!mission, entries.map(o=>[o.title,o.text,o.direction,o.progress])]);
        // Retain focused buttons as time or health changes.
        entries.forEach((o,i)=>{
          let button=list.children[i];
          if(!button){button=document.createElement('button');button.type='button';list.append(button);}
          if (key!==this._siegeJournalKey) button.textContent=[mission && 'Optional',o.title,o.direction,o.text,o.progress].filter(Boolean).join(' · ');
          button.onclick=()=>{orders.open=false;this.cb.onLook?.(o.x,o.z);};
        });
        while(list.children.length>entries.length)list.lastElementChild.remove();
        this._siegeJournalKey=key;
      }
    } else orders.open = false;
    if (game.level.terrainStudy) { q('#r-front').textContent = 'No enemy waves'; q('#r-front').classList.remove('danger'); }

    // Active army stance chip — hidden in the labyrinth: there is no army,
    // and nothing to build means the ALT mode toggle is noise too.
    q('#stancebar').classList.toggle('hidden', labyrinth || !!this._buildCommands);
    this.showBlessings(game, p);
    const localStance=game.stanceFor?.(p)??game.stance;
    const watchOnly = !!game.conquest && controls.canOrder === false;
    if (this._stance !== localStance || this._watchOnly !== watchOnly) {
      this._stance = localStance;
      this._watchOnly = watchOnly;
      for (const chip of this.root.querySelectorAll('#stancebar .stance')) {
        chip.disabled = watchOnly;
        chip.classList.toggle('sel', chip.dataset.st === localStance);
        chip.setAttribute('aria-pressed', String(chip.dataset.st === localStance));
      }
    }
    if (labyrinth) {
      q('#army-status').title = '';
      const active = game.labyrinthEncounters?.find((e) => e.status === 'active');
      const def = active && game.map.labyrinthLayout?.encounters?.find((e) => e.key === active.key);
      const room = def && game.map.labyrinthLayout?.rooms?.[def.room];
      q('#army-status').innerHTML = active && room
        ? `⚔️ <b>${room.label}</b> · wave ${Math.max(1, active.wave)}/${def.waves} · doors sealed during combat`
        : game.lives > 0
          ? `❤️ <b>${game.lives}</b> ${game.lives === 1 ? 'life' : 'lives'} · choose a marked route and reach the Sunless Throne`
          : '❤️ <b>No lives left</b> — the next fall is final.';
    } else {
      if (game.conquest) updateConquestDeck(this,game,p,controls.canOrder,escapeHtml,controls.canClaim);
      const firstSiege = game.firstSiegeStatus?.();
      const localArmy=game.units.filter(u=>!u.hero&&!u.dead&&(!game.commanderBases||u.ownerSeat===p));
      const army=localArmy.length;
      const squads = new Set(localArmy.filter((u) => u.squadId).map((u) => u.squadId)).size;
      const stanceText = {
        defend: 'holding the city line',
        guard: 'escorting heroes · Keep not garrisoned',
        attack: 'pushing the lanes',
        rally: 'holding rally point',
      }[localStance] || 'awaiting orders';
      const armyStatus = q('#army-status');
      const formationDetail = army
        ? `${army} troops in ${squads || army} formations · ${stanceText} · camps keep mustering`
        : 'Build militia, ranger, or sniper camps — they muster squads forever.';
      const waveStatus = firstSiege?.title.replace('CHOOSE YOUR OPENING','Choose opening').replace('FIRST SIEGE','Wave').replace('FIRST ATTACK','First wave').replace('REINFORCEMENTS ACTIVE','Reinforcements active').replace(' remain',' left');
      const commandable = localArmy.filter(u => u.conquestPost == null).length;
      hudText(armyStatus, game.conquest ? 'Home troops · ' + commandable : waveStatus ? `${army} troops · ${waveStatus}`
        : army ? `${army} troops · ${squads || army} formations`
        : controls.opening?.progress != null ? controls.opening.detail : 'No troops · Build a camp');
      hudTitle(armyStatus, game.conquest ? 'Orders apply to your camp troops. Post troops march automatically.' : [firstSiege?.title, firstSiege?.detail, formationDetail].filter(Boolean).join(' '));
    }
    if (this._awarenessGame !== game || this._awarenessSeat !== p || this._awarenessActive !== controls.canOrder
      || !this._awareness || game.time < this._awarenessTime || game.time - this._awarenessTime >= .25) {
      this._awarenessGame = game;
      this._awarenessSeat = p;
      this._awarenessActive = controls.canOrder;
      this._awarenessTime = game.time;
      this._awareness = battlefieldAwareness(game, p, controls.canOrder);
      const { nearest } = this._awareness;
      const hero = game.heroes[p];
      q('#r-z').title = nearest ? `Nearest visible enemy: ${bearing(hero, nearest)} · ${Math.round(nearest.distance)} tiles` : 'No enemies currently in allied sight. Scout the marked lanes.';
      q('#r-z').setAttribute('aria-label', q('#r-z').title);
      this._nearestContact = nearest ? `nearest ${bearing(hero, nearest)} ${Math.round(nearest.distance)}` : '';
    }
    const awareness = this._awareness;
    if (!game.conquest) hudText(q('#r-z'), `Visible ${awareness.enemies}` + (this._nearestContact ? ` · ${this._nearestContact}` : ''));
    hudText(q('#r-army'), `Troops ${awareness.troops}`);
    hudTitle(q('#r-army'), Object.entries(awareness.composition).map(([name,count])=>`${name}: ${count}`).join(' · ') || (game.conquest ? 'Hold posts to send more troops' : 'Build camps to recruit troops'));
    const currentAlert = combatAlert(game, p);
    const battles = q('#combat-locations');
    const front = awareness.alerts[0];
    const coversKeep = front?.owner === p && currentAlert?.key.startsWith('keep');
    battles.classList.toggle('hidden', game.over || !this.overlayHidden() || (!front && !awareness.fights.length));
    if (front) {
      // Reuse the focused button as strength, bearing and urgency change.
      if (this._front !== front) {
        this._front = front;
        this._fightKey = null;
        let button = battles.querySelector('.castle-alert');
        if (!button) {
          button = document.createElement('button');
          button.type = 'button';
          button.className = 'castle-alert';
          button.innerHTML = '<b aria-live="polite"></b><small></small><span>View ›</span>';
          battles.replaceChildren(button);
        }
        button.dataset.kind = front.kind;
        if (button.firstChild.textContent !== front.title) button.firstChild.textContent = front.title;
        button.querySelector('small').textContent = front.detail;
        button.onclick = () => {
          const current = castleBattleAlerts(game, p).find(a => a.owner === front.owner && a.site === front.site);
          if (current) this.cb.onLook?.(current.x, current.z);
        };
      }
      // Fold the existing Keep advisory into this row without losing Recall.
      let recall = battles.querySelector('#recall-army');
      if (coversKeep && localStance !== 'defend') {
        if (!recall) {
          recall = document.createElement('button');
          recall.id = 'recall-army';
          recall.type = 'button';
          recall.textContent = 'Recall army';
          recall.onclick = () => this.cb.onStance?.('defend');
          battles.append(recall);
        }
      } else recall?.remove();
      // Looking at a battle is camera-only. Joining it is a separate,
      // deliberate order and must still have a visible target on click.
      const hero = game.heroes[p];
      const canJoin = front.kind === 'raid' && !hero.dead
        && (hero.raidSeat !== front.owner || (hero.raidSite ?? null) !== front.site)
        && raidTarget(game, p, front.owner, true, front.site);
      const join = battles.querySelector('#join-raid');
      if (!canJoin || join?.dataset.owner !== String(front.owner) || join?.dataset.site !== String(front.site)) {
        join?.remove();
        if (canJoin) {
          const button = document.createElement('button');
          button.type = 'button';
          button.id = 'join-raid';
          button.dataset.owner = front.owner;
          button.dataset.site = front.site;
          button.textContent = 'Join raid';
          button.title = 'Send your hero to attack this ' + (front.site == null ? 'Keep' : 'outpost') + '. Troops in Follow will join.';
          button.onclick = () => {
            if (hero.dead || !game.hqFor(p)) return;
            const raid = castleBattleAlerts(game, p).some(a => a.kind === 'raid' && a.owner === front.owner && a.site === front.site);
            if (raid) this.cb.onRaidKeep?.(front.owner, front.site);
          };
          battles.append(button);
        }
      }
    } else {
      this._front = null;
      const fightKey=awareness.fights.map(f=>`${f.x},${f.z}`).join(';');
      if(this._fightKey!==fightKey){
        this._fightKey=fightKey;battles.replaceChildren();
        awareness.fights.forEach((f,i)=>{const button=document.createElement('button');button.type='button';button.textContent=`⚔ Battle ${i+1}`;button.title='Look at this fight';button.onclick=()=>this.cb.onLook?.(f.x,f.z);battles.append(button);});
      }
    }
    if (longSiege && currentAlert?.tone === 'boss') {
      currentAlert.title = game.boss.enraged ? 'REGENT ENRAGED' : 'THE LAST REGENT';
      currentAlert.detail = game.ironRain.longSiege
        ? 'Dodge the strike or stun the Regent. Attack while exposed.'
        : 'Defeat the Regent before your Keep falls.';
    }
    const coachCoversKeep = this._coachKeepRecovery && !this._battlePanel && !this._buildCardKey;
    const alert = (coachCoversKeep || coversKeep) && currentAlert?.key.startsWith('keep') ? null : currentAlert;
    const alertBox = q('#combat-alert');
    const keep = game.commanderBases ? game.hqFor(p) : game.buildings?.find(b => b.kind === 'hq' && b.alive);
    const keepStatus = keep ? `${Math.ceil(keep.hp)} / ${keep.maxHp} HP · ${bearing(game.heroes[p], {x:keep.cx, z:keep.cz})}` : '';
    const alertKey = (alert?.key || '') + (alert?.key.startsWith('keep') ? localStance : '');
    if (alertKey !== this._combatAlertKey) {
      this._combatAlertKey = alertKey;
      if (alert) {
        alertBox.className = `combat-alert ${alert.tone}`;
        alertBox.innerHTML = `<span aria-hidden="true">${alert.icon}</span><div><b>${alert.title}</b><small>${alert.detail}${alert.key.startsWith('keep') ? ' · <span data-keep-status></span>' : ''}</small>${keep && alert.key.startsWith('keep') && localStance !== 'defend' ? '<button type="button" id="recall-army" class="tbtn">Recall army</button>' : ''}</div>`;
        alertBox.querySelector('#recall-army')?.addEventListener('click', () => this.cb.onStance?.('defend'));
      } else {
        alertBox.className = 'combat-alert hidden';
        alertBox.textContent = '';
      }
    }

    const keepLabel = alertBox.querySelector('[data-keep-status]');
    if (keepLabel) hudText(keepLabel, keepStatus);
    const locate = q('#locate-keep');
    if (locate) {
      // With a Keep the button peeks at it; without one (before founding, or in
      // the no-colony labyrinth trials) it is the "back to my hero" button.
      const showKeep = !!(keep && game.phase !== 'found');
      const showHero = !keep && !game.over;
      locate.classList.toggle('hidden', !(showKeep || showHero));
      if (showKeep) { hudText(locate,'Keep'); hudTitle(locate,`Jump to the Keep (${this._keyLabel('camera_keep')}) · ${keepStatus}`); }
      else if (showHero) { hudText(locate,'Hero'); hudTitle(locate,`Center the camera on your hero (${this._keyLabel('camera_center')})`); }
    }

    // Hero plate.
    const h = game.heroes[p];
    if (h) {
      const need = xpForLevel(h.level);
      const level = q('#a-lvl');
      const xp = game.conquest && !h.dead ? (h.level >= HERO_MAX_LEVEL
        ? 'Max' : Math.floor(h.xp) + '/' + need + ' XP') : '';
      if (xp && level.dataset.xp !== xp) level.dataset.xp = xp;
      else if (!xp && level.dataset.xp) delete level.dataset.xp;
      hudTitle(level, xp ? 'Match level ' + h.level + ' · ' + xp
        : this._hudCharacter ? `Leader level ${this._hudCharacter.level} is permanent. Match upgrades apply during this siege.` : 'Level during this siege');
      hudText(level, h.dead ? `☠️ ${Math.ceil(h.reviveT)}s` : (game.conquest ? 'Lv ' : 'Match Lv ') + h.level);
      q('#a-hp').style.width = `${Math.max(0, (h.hp / h.maxHp) * 100)}%`;
      const spring = !!game.conquest && game.conquest.sites.some(site => springReady(game, h, p, site));
      const healing = !!keepHealRate(game, h, p) || (spring && h.hp < h.maxHp);
      q('#a-hp').classList.toggle('recovering', healing);
      hudText(q('#hud-hp-text'), `${Math.max(0,Math.ceil(h.hp))} / ${Math.ceil(h.maxHp)} HP` + (healing ? ' ↑' : ''));
      const bar = q('#hud-resource-fill'), value = q('#hud-resource-text');
      const capacity = h.def.mana || 0, mana = h.spells?.mana ?? capacity;
      const charging = mana < capacity && (spring || atHomeKeep(game, h, p));
      const explanation = !game.conquest || !capacity ? ''
        : spring ? 'At a Spring · Recovering health and mana'
        : charging ? 'At the Keep · Restoring 4% extra mana each second'
        : 'Recover mana faster at your Keep or at an allied Spring';
      bar.parentElement.hidden = !capacity;
      bar.parentElement.classList.toggle('recovering', charging);
      value.classList.toggle('recovering', charging);
      if (value.title !== explanation) bar.parentElement.title = value.title = explanation;
      hudText(value, capacity ? Math.floor(mana) + ' ' + (h.def.resource || 'MP') + (charging ? ' ↑' : '') : '');
      bar.style.width = capacity ? Math.max(0, Math.min(100, mana / capacity * 100)) + '%' : '0%';
      q('#a-hp').parentElement.classList.toggle('critical', !h.dead && h.hp / h.maxHp <= 0.25);
      q('#a-xp').style.width = h.level >= HERO_MAX_LEVEL ? '100%' : `${(h.xp / need) * 100}%`;

      // Item row: the gear this hero carries through the campaign.
      const itemsKey = (h.items || []).join(',');
      if (this._itemsKey !== itemsKey) {
        this._itemsKey = itemsKey;
        q('#a-items').innerHTML = Array.from({length:4},(_,i)=>{const k=(h.items||[])[i],it=k&&itemInfo(k);return `<button type="button" class="hitem hud-item${it?'':' empty'}" aria-label="${escapeHtml(it?it.name:'Empty equipment slot')}" title="${escapeHtml(it?`${it.name} — ${it.desc||itemLines(it).join(', ')}`:'Empty equipment slot')}">${it?itemGlyph(it):hudGlyph('empty')}</button>`;}).join('');
        if((h.items||[]).length>4)q('#a-items').lastElementChild.insertAdjacentHTML('beforeend',`<small>+${h.items.length-4}</small>`);
        q('#a-items').onclick=()=>{this._battlePanel={mode:'items'};};
      }

      // The field pack contains only finds from this battle.
      const packKey = (h.pack || []).join(',');
      if (this._packKey !== packKey) {
        this._packKey = packKey;
        this.showItemTooltip('field-pack');
        q('#a-pack').innerHTML = Array.from({ length: PACK_SLOTS }, (_, index) => {
          const item = itemInfo(h.pack?.[index]);
          return `<button type="button" class="pack-open hud-item${item ? '' : ' empty'}" data-pack-slot="${index}" aria-label="${escapeHtml(item ? `View ${item.name}` : `Empty field pack slot ${index + 1}`)}">${item ? itemGlyph(item) : hudGlyph('empty')}</button>`;
        }).join('');
      }

      const stats = game.heroStats ? game.heroStats(h) : null;
      if (stats) {
        const box = q('#herostats');
        const output = game.conquest && !stats.auraRadius;
        const html = `
          <span><b>${Math.round(stats.damage)}</b><small>DMG</small></span>
          <span><b>${stats.rate.toFixed(1)}</b><small>APS</small></span>
          <span><b>${stats.range.toFixed(1)}</b><small>RNG</small></span>
          <span><b>${stats.speed.toFixed(1)}</b><small>SPD</small></span>
          <span><b>${stats.regen.toFixed(1)}</b><small>REG</small></span>
          ${output ? `<span title="Basic damage per second before armor, critical hits and special effects"><b>${Math.round(stats.damage * stats.rate)}</b><small>DPS</small></span>`
            : `<span class="aurastat" title="Aura radius · ${stats.auraAllies} allies and ${stats.auraEnemies} enemies affected"><b>${stats.auraRadius.toFixed(1)}</b><small>AURA</small></span>`}
          <em>${h.def.aura ? `${h.def.aura.icon} ${stats.auraAllies} ally · ${stats.auraEnemies} enemy affected` : 'Abilities · select a target to cast'}</em>`;
        if (this._lastStats?.box !== box || this._lastStats.html !== html) {
          box.innerHTML = html;
          this._lastStats = { box, html };
        }
      }

      this._updateUpgradePanel(game, h, controls.canOrder !== false);

      if (game.conquest) this._spellBar?.update(h, !watchOnly);
      else this._paintScenarioAbilities(game, h, founding, instantTownClaim);
    }

    // The last simulation step can emit a revival and defeat together.
    // The result screen has already cleared the battlefield at this point.
    if (!game.over) this._paintMessages(game, instantTownClaim && founding, p);
  }

  _paintScenarioAbilities(game, h, founding, instantTownClaim) {
    const q = selector => this.root.querySelector(selector);
    const slots = q('#ability-slots');
    const foundingWithKit = founding && !game.castleCapture && !instantTownClaim && !!h.def.abilities;
    slots.closest('.hud-actions')?.classList.toggle('founding-with-kit', foundingWithKit);
    slots.hidden = false;
    const slotMarkup = heroAbilityEntries(h.def).map(({ ability, slot, position }) => {
      if (!ability || (slot === 0 && !foundingWithKit)) return '';
      const locked = !heroAbilityUnlocked(h, slot);
      const requirement = locked ? `Level ${abilityRequiredLevel(ability)}` : '';
      if (ability.passive) {
        if (!h.def.abilitySlots || position >= 4) return '';
        return `<button type="button" disabled class="hud-ability hud-passive" aria-label="${escapeHtml(ability.name + ', passive')}" title="${escapeHtml(ability.desc || '')}">${abilityGlyph(ability)}<span class="hud-ability-name">${escapeHtml(ability.name)}</span><span class="hud-ability-meta">${requirement || 'Passive'}</span></button>`;
      }
      const label = abilityKeyLabel(this._binds || loadBinds(), position);
      const cd = abilityCooldown(h, slot);
      const aiming = ability.key === 'assassinate' && h.spells?.effects?.some(effect => effect.key === ability.key && effect.delay > 0);
      const charge=h.spells?.charges?.[slot];
      const empty=charge?.count===0;
      const noMana=(h.spells?.mana ?? h.def.mana ?? 0)<spellManaCost(h,slot);
      return `<button class="hud-ability${position >= 4 ? ' hud-secondary-ability' : ''}" data-ability-slot="${slot}" ${h.dead || locked || cd > 0 || empty || noMana ? 'disabled' : ''} aria-label="${escapeHtml(ability.name)}" title="${escapeHtml(`${ability.name} — ${ability.desc || ''}`)}"><kbd>${label}</kbd>${abilityGlyph(ability)}<span class="hud-ability-name">${escapeHtml(ability.name)}</span><small>${requirement || (aiming ? 'Aiming' : noMana ? 'Low mana' : empty ? Math.ceil(charge.t)+'s' : cd > 0 ? Math.ceil(cd) + 's' : '')}</small></button>`;
    }).join('');
    if (this._abilitySlotMarkup !== slotMarkup) {
      this._abilitySlotMarkup = slotMarkup;
      slots.innerHTML = slotMarkup;
    }

    // The one big contextual button: found the city, or cast the signature ability.
    const big = q('#bigaction');
    const ab = h.def.ability;
    if (founding && !game.castleCapture && !instantTownClaim) {
      this._bigMode = 'found';
      const index = claimSiteIndex(game.map.sites, h);
      this._claimIndex = index;
      const site = game.map.sites[index];
      const note = game.map.referenceStudy && game.castlePlanVersion >= 1 && castleClaimNotes[site?.referenceId];
      const occupied=index>=0 && game.commanderBases?.some(b=>b.site===index);
      const title = occupied ? 'Already claimed' : note ? 'Claim ' + note[0] : site ? 'Found the city HERE' : 'Found the city — return to the flag';
      big.removeAttribute('aria-label');
      this._paintBig(big, 'bigaction bell' + (note ? ' fortress-claim' : ''), `<span class="btext">${escapeHtml(title)}<small>${escapeHtml(note ? note[1] : this._keyLabel('build'))}</small></span>`, h.dead || occupied || (!site && game.map.referenceStudy && game.castlePlanVersion >= 1));
    } else {
      this._bigMode = 'cast';
      const cd = Math.max(0, h.abilCd);
      const rank = abilityRank(h.level, h.upgrades);
      const ultRank = (h.upgrades?.ult || 0);
      big.setAttribute('aria-label', ab.name);
      this._paintBig(big, 'bigaction cast' + (cd > 0 || h.dead ? ' cooling' : ' ready'), `<kbd>${this._keyLabel('ability1')}</kbd>${abilityGlyph(ab)}<span class="hud-ability-name">${escapeHtml(ab.name)}</span><span class="hud-ability-meta">${h.def.essenceCapacity ? `${h.spells?.essence || 0}/${h.def.essenceCapacity} essence` : ab.charges ? `${h.spells?.charges?.[0]?.count ?? ab.charges}/${ab.charges} charges` : !h.def.mana ? `Rank ${rank} · Ult ${ultRank}` : ''}</span>` +
        (cd > 0 ? `<span class="bcd">${Math.ceil(cd)}</span>` : ''), h.dead || cd > 0 || h.spells?.charges?.[0]?.count===0 || (h.spells?.mana ?? h.def.mana ?? 0)<spellManaCost(h,0));
    }
  }

  _paintMessages(game, choosingTown, player = 0) {
    const feed = this.root.querySelector('#messages');
    if (game !== this._feedGame) {
      this._feedGame = game;
      this._feedTail = null;
      this._seenMessages = new WeakSet();
      this.msgSeen = 0;
      feed.replaceChildren();
      if (this._feedBanner != null) {
        this.nav.dismissToast(this._feedBanner);
        this._feedBanner = null;
        this._paintToasts();
      }
    }
    // Game.msg appends objects without sequence numbers. Follow the last
    // object across front trims, falling back to identity if it disappeared.
    const list = game.messages;
    for (let i = list.lastIndexOf(this._feedTail) + 1; i < list.length; i++) {
      const m = list[i];
      if (concealedCastleWarning(game, m, player)) continue;
      if (m.seq != null) {
        if (m.seq < this.msgSeen) continue;
        this.msgSeen = m.seq + 1;
      } else {
        if (this._seenMessages.has(m)) continue;
        this._seenMessages.add(m);
      }
      if (m.player != null && m.player !== player) continue;
      // The Claim card and objective replace the generic Build hint in this opening.
      if (choosingTown && game.ironRain?.longSiege && m.t === 0 && m.kind === 'info'
        && m.text.includes('use Build to found your city')) continue;
      if (game.conquest) {
        // A level-up or capture may arrive in the very same update. Keep the
        // team's warning visible independently of the latest routine notice.
        if (m.attack) this.conquestAlarm = { game, until: game.time + 4, text: m.text };
        else this.conquestNews = { game, until: game.time + 2.8, text: m.text };
        continue;
      }
      if (m.kind === 'bad') {
        if (this._feedBanner != null) this.nav.dismissToast(this._feedBanner);
        this._feedBanner = this.showBanner(m.text, 'bad');
      }
      const div = document.createElement('div');
      div.className = 'msg ' + m.kind;
      const townHint = choosingTown && m.kind === 'info' && m.t === 0 && window.innerWidth <= 900;
      if (townHint) div.classList.add('town-hint');
      div.textContent = townHint ? 'Ride to a gold flag, then choose Claim to build your Keep.' : m.text;
      feed.appendChild(div);
      while (feed.children.length > 5) feed.removeChild(feed.firstChild);
      setTimeout(() => { div.classList.add('fade'); }, 6000);
      setTimeout(() => { div.remove(); }, 7000);
    }
    this._feedTail = list.at(-1);
  }

  // Rewriting the button every frame destroyed the element under the cursor
  // and cancelled a click before it could pay.
  _paintTownClaim(game, p, enabled) {
    const box = this.root.querySelector('#site-claim');
    const expanding = game.soloCastleExpansion && game.phase === 'live';
    let index = -1, quote = null;
    if (enabled && expanding) {
      const hero = game.heroes[p];
      let nearest = expansionRadius(game);
      for (const [candidate, site] of game.map.sites.entries()) {
        if (!hero || candidate === game.site || game.expansionAt(candidate)?.state === 'held') continue;
        const distance = Math.hypot(hero.x - site.x, hero.z - site.z);
        if (distance >= nearest) continue;
        const offer = game.expansionQuote(p, candidate);
        if (!offer) continue;
        index = candidate;
        nearest = distance;
        quote = offer;
      }
    } else if (enabled) index = nearbyTownClaim(game, p);
    if (box.hidden !== (index < 0)) box.hidden = index < 0;
    if (box.hidden) return;
    const site = game.map.sites[index];
    box.querySelector('b').textContent = castleClaimNotes[site.referenceId]?.[0] || site.name || `Site ${index + 1}`;
    const button = box.querySelector('button');
    button.textContent = expanding ? 'Establish outpost' : 'Claim';
    if (expanding) {
      box.querySelector('span').textContent = quote.blockedReason || `${quote.goldCost} gold · unlocks local buildings after ${quote.activationSeconds}s`;
      button.disabled = !quote.affordable || !!quote.blockedReason;
      button.onclick = () => this.cb.onExpandBase?.(index);
    } else {
      const claim = claimState(game, index, p);
      box.querySelector('span').textContent = claim.afford
        ? `Build your Keep now · ${claim.price} gold`
        : `You need ${claim.price} gold to claim this site`;
      button.disabled = !claim.can;
      button.onclick = () => this.cb.onFound?.(index, false);
    }
  }

  _paintCapture(game, p, canRide, opening) {
    const box = this.root.querySelector('#site-capture');
    const state = opening ? null : game.captureStatus?.(p);
    box.classList.toggle('held-site', state?.state === 'held');
    if (opening) {
      box.hidden = false;
      box.querySelector('b').textContent = opening.title;
      box.querySelector('span').textContent = opening.detail;
      const progress = box.querySelector('progress');
      progress.hidden = opening.progress == null;
      if (!progress.hidden) {
        progress.setAttribute('aria-label', 'Construction progress');
        progress.max = 100;
        progress.value = opening.progress;
      }
      const button = box.querySelector('button');
      button.hidden = !opening.action;
      button.textContent = opening.label || '';
      button.onclick = opening.action ? () => this.cb.onBotOpening(opening) : null;
      return;
    }
    const route = canRide && scoutRide(game, p, state);
    if (route) {
      box.hidden = false;
      const site = game.map.sites[route.index], ride = box.querySelector('button');
      const destination = castleClaimNotes[site.referenceId]?.[0] || site.name || 'Nearest ruin';
      box.querySelector('b').textContent = state ? 'Next · ' + destination : destination;
      box.querySelector('span').textContent = !state ? 'Hold for 15s to found your Keep'
        : state.contested ? 'Contested · clear or leave' : 'Occupied · choose another ruin';
      box.querySelector('progress').hidden = true;
      ride.hidden = false;
      ride.textContent = state ? 'Ride to next ruin' : 'Ride to ruin';
      ride.onclick = () => this.cb.onRideRuin(route.index);
      return;
    }
    if (!state || game.over) { if (!box.hidden) box.hidden = true; return; }
    if (box.hidden) box.hidden = false;
    const site=game.map.sites[state.site],name=castleClaimNotes[site?.referenceId]?.[0]||site?.name||'Ruin';
    const mine=state.claimant===p,total=state.seconds||15,elapsed=Math.max(0,Math.min(total,state.progress||0));
    const enemy=state.state==='enemy', capturing=state.state==='capturing',contested=state.state==='contested'||state.contested;
    const annex=game.expansionAt?.(state.site)?.state === 'held';
    const ownership=state.ownerSeat===p?'Your':(game.castleRelations&&game.castleRelations.sides[state.ownerSeat]!==game.castleRelations.sides[p])?'Enemy':'Allied';
    const stateText=enemy?'Enemy command center — destroy it to capture this site.':contested?'Contested · timer paused until enemies leave.':capturing?(mine||state.claimant==null?'Hold the site':'Another commander is capturing')+' · '+Math.ceil(total-elapsed)+'s':state.state==='held'?ownership+(annex?' outpost':' Keep'):(state.reason||'Capture unavailable');
    box.querySelector('b').textContent=name;
    box.querySelector('span').textContent=stateText;
    const progress = box.querySelector('progress');
    progress.setAttribute('aria-label', 'Time held');
    progress.hidden = !capturing && !contested;
    progress.max = total;
    progress.value = elapsed;
    const raid=box.querySelector('button');raid.textContent='Attack defenses';raid.hidden=!enemy||!game.hqFor(p);raid.onclick=raid.hidden?null:()=>this.cb.onRaidKeep?.(state.ownerSeat,annex?state.site:null);
  }
  _paintBig(big, className, html, disabled) {
    if (!big) return;
    if (big.className !== className) big.className = className;
    if (big.dataset.markup !== html) {
      big.dataset.markup = html;
      big.innerHTML = html;
    }
    big.disabled = !!disabled;
    big.setAttribute('aria-pressed', String(className.includes('holding')));
  }

  _updateUpgradePanel(game, h, controlling = true, focus = false) {
    const panel = this.root.querySelector('#upgradepanel');
    if (!panel || !game.heroUpgradeChoices) return;
    const choices = game.heroUpgradeChoices(h);
    const points = game.conquest && (h.dead || !controlling) ? 0 : h.skillPoints || 0;
    if (this._levelUpPoints != null && points < this._levelUpPoints) this.clearHeroLevelUp();
    const shortcut = game.conquest ? this._keyLabel('hero_upgrade') : '';
    const key = `${h.id}:${h.level}:${points}:${shortcut}:${choices.map((c) => `${c.key}${c.rank}`).join('|')}`;
    panel.classList.toggle('hidden', points <= 0);
    if (points <= 0) {
      if (this._upgradesOpen) panel.innerHTML = '';
      this._upgradesOpen = false;
      this._upgradePanelKey = key;
      return;
    }
    if (this._upgradePanelKey === key) return;
    // A point can arrive before any of the next ranks unlock. Collapse the
    // spent choice, but allow the player to reopen the panel to inspect ranks.
    const remaining = choices.filter(choice => choice.rank < choice.max);
    const nextLevel = Math.min(...remaining.map(choice => choice.requiredLevel || 1));
    const waiting = nextLevel > h.level;
    if (waiting && this._upgradePanelKey) this._upgradesOpen = false;
    this._upgradePanelKey = key;
    const restoreFocus = game.conquest && (focus || panel.querySelector('.upbtn:focus'));
    const prompt = !remaining.length ? 'Max rank' : waiting ? `Next rank at level ${nextLevel}` : 'Choose';
    const keys = game.conquest ? `<span class="upkeys"> · ${escapeHtml(shortcut)} · Pad X</span>` : '';
    panel.innerHTML = `<button class="uphead" aria-expanded="${!!this._upgradesOpen}"><b>${points}</b> upgrade point${points === 1 ? '' : 's'} · ${this._upgradesOpen ? 'Close' : prompt}${keys}</button><div class="uprow${this._upgradesOpen ? '' : ' hidden'}"></div>`;
    const head = panel.querySelector('.uphead');
    if (game.conquest) head.title = 'Choose with camera keys or D-pad. Confirm with Enter or A. Close with Escape or B.';
    head.onclick = event => {
      this._upgradesOpen = !this._upgradesOpen;
      this._upgradePanelKey = null;
      if (game.conquest && this._upgradesOpen) this.banners?.cancel();
      this._updateUpgradePanel(game, h, controlling, !event?.detail);
    };
    const row = panel.querySelector('.uprow');
    const binds = game.conquest && (this._binds || loadBinds());
    const guidedChoices = game.conquest && this.guide?.game === game && !this._upgradesOpen ? [] : null;
    for (const choice of (game.conquest ? growthChoices(game,h,choices) : choices)) {
      const button = document.createElement('button');
      const capped = choice.rank >= choice.max;
      button.className = 'upbtn' + (capped ? ' capped' : '');
      const locked = h.level < (choice.requiredLevel || 1);
      button.disabled = capped || locked;
      if (game.conquest) {
        const icon = choice.spell && spellEmblem(h.key, choice.spell);
        const binding = icon && abilityKeyLabel(binds, choice.position);
        const lines = capped ? ['Max rank'] : locked ? ['Level ' + choice.requiredLevel] : choice.gains;
        const notes = [choice.desc, ...(!capped ? choice.gains : [])].join(' · ');
        if (icon) {
          button.dataset.tone = icon.tone;
          button.dataset.position = choice.position;
        }
        button.title = notes;
        button.setAttribute('aria-description', notes);
        button.innerHTML = `
          ${icon ? '<span class="spell-picture">' + icon.svg + '</span>' : ''}
          <b>${escapeHtml(choice.name)}</b>
          ${binding ? '<kbd>' + escapeHtml(binding) + '</kbd>' : ''}
          <small>${lines.slice(0,2).map(escapeHtml).join('<br>')}</small>
          <span class="uppips">${upgradePipMarkup(choice.rank, choice.max)}</span>`;
      } else button.innerHTML = `
        <span class="upicon">${choice.icon}</span>
        <b>${choice.name}</b>
        <small>${capped ? 'Max rank' : locked ? `Rank requires level ${choice.requiredLevel}` : escapeHtml(heroCopy({ name: h.def.name, desc: choice.desc }, this._hudCharacter).desc)}</small>
        <span class="uppips">${upgradePipMarkup(choice.rank, choice.max)}</span>`;
      button.onclick = () => this.cb.onHeroUpgrade && this.cb.onHeroUpgrade(choice.key);
      row.appendChild(button);
      if (guidedChoices && !button.disabled) guidedChoices.push({ choice, button });
    }
    if (guidedChoices?.length) guideUpgrade(head, guidedChoices, h.def.legacyUpgrades, points);
    // Opening the panel and spending one of several points both replace
    // the focused control. Stay in the choices until the last point is used.
    if (restoreFocus) {
      const first = this._upgradesOpen && panel.querySelector('.upbtn:enabled');
      (first || head).focus();
    }
  }

  // Replace the button when its target changes. A press begun on one
  // foundation must never open the next one under the moving hero.
  showBuildHint(plot, label, key, detail = '') {
    const el = this.root.querySelector('#buildhint');
    if (!plot) {
      if (this._buildHint) {
        el.classList.add('hidden');
        el.replaceChildren();
        this._buildHint = null;
      }
      return;
    }
    const previous = this._buildHint;
    if (previous?.plot === plot && previous.label === label && previous.key === key && previous.detail === detail) return;
    this._buildHint = { plot, label, key, detail };
    const button = document.createElement('button');
    button.type = 'button';
    const action = document.createElement('span');
    action.textContent = label;
    const shortcut = document.createElement('kbd');
    shortcut.textContent = key;
    action.append(shortcut);
    button.append(action, detail);
    button.onclick = () => this.cb.onBuildHint?.(plot);
    el.replaceChildren(button);
    el.classList.remove('hidden');
  }

  // Branch doctrine picker, shown while standing at a branch-ready plot.
  showBranch(info) {
    const panel = this.root.querySelector('#branchpanel');
    if (!info) {
      if (!panel.classList.contains('hidden')) panel.classList.add('hidden');
      this._branchId = null;
      return;
    }
    if (this._branchId === info.plot.id) return;
    this._branchId = info.plot.id;
    panel.classList.remove('hidden');
    panel.innerHTML = `<div class="branchtitle">${info.plot.kind === 'wall' ? "Choose this barrier's final form:" : 'Choose a doctrine for this tower:'}</div>`;
    const row = document.createElement('div');
    row.className = 'branchrow';
    for (const [key, opt] of Object.entries(info.options)) {
      const b = document.createElement('button');
      b.className = 'branchbtn';
      b.innerHTML = `<span class="bicon">${opt.icon}</span><b>${opt.name}</b><small>${opt.blurb}</small><span class="tcost">🪙${opt.cost}</span>`;
      b.onclick = () => this.cb.onBranch(info.plot.id, key);
      row.appendChild(b);
    }
    panel.appendChild(row);
  }

  // Labyrinth blessing picker: pick 1 of 3 while the run keeps moving — the
  // labyrinth does not pause for you. Rebuilt only when the offer changes.
  showBlessings(game, p = 0) {
    const panel = this.root.querySelector('#blessingpanel');
    const offer = game.mode === 'labyrinth' ? game.blessingOffers?.[p] : null;
    if (!offer) {
      if (!panel.classList.contains('hidden')) panel.classList.add('hidden');
      this._blessKey = null;
      return;
    }
    const key = offer.join(',');
    if (this._blessKey === key) return;
    this._blessKey = key;
    panel.classList.remove('hidden');
    panel.innerHTML = '<div class="blesstitle">✨ The chamber offers a blessing — choose one:</div>';
    const row = document.createElement('div');
    row.className = 'branchrow';
    offer.forEach((k, i) => {
      const it = itemInfo(k);
      if (!it) return;
      const b = document.createElement('button');
      b.className = 'branchbtn blessbtn';
      b.innerHTML = `<span class="bicon">${it.icon}</span><b>${it.name}</b><small>${it.desc}</small>`;
      b.onclick = () => this.cb.onBlessing && this.cb.onBlessing(i);
      row.appendChild(b);
    });
    panel.appendChild(row);
  }

  updateBoss(game) {
    const bar = this.root.querySelector('#bossbar');
    const zb = game.boss;
    if (!zb || zb.dead) { bar.classList.add('hidden'); return; }
    bar.classList.remove('hidden');
    const B = zb.cfg || game.level.boss;
    const regent = game.ironRain?.longSiege;
    const strike = regent && zb.windup?.kind === 'regent';
    const exposed = regent && regentExposed(zb);
    bar.classList.toggle('regent-strike', !!strike);
    bar.classList.toggle('regent-open', !!exposed);
    this.root.querySelector('#boss-name').textContent = strike
      ? `Dodge the strike · ${Math.max(0, zb.windup.t).toFixed(1)}s`
      : exposed ? `Regent exposed · +50% damage · ${Math.max(0, zb.stunT).toFixed(1)}s`
      : `${B.icon} ${B.name}${zb.enraged ? ' — ENRAGED' : ''}`;
    this.root.querySelector('#boss-fill').style.width = `${Math.max(0, (zb.hp / zb.maxHp) * 100)}%`;
  }

  // ---------- tooltips / banners / small UI ----------

  _itemSummary(item) {
    const modifiers = itemLines(item);
    const rarity = escapeHtml(item.rarityName || 'Item');
    return `<b>${escapeHtml(item.icon || '')} ${escapeHtml(item.name)}</b>
      <small class="field-item-rarity">${rarity}${item.ilvl ? ` · Item level ${escapeHtml(item.ilvl)}` : ''}</small>
      ${modifiers.length ? `<span class="field-item-modifiers">${modifiers.map(escapeHtml).join('<br>')}</span>` : ''}
      ${item.desc ? `<span class="tdesc field-item-description">${escapeHtml(item.desc)}</span>` : ''}`;
  }

  showItemTooltip(source, key, clientX, clientY) {
    const item = key && itemInfo(key);
    if (!item) {
      if (this._tipItemSource === source) this._hideTip();
      return;
    }
    const pointer = { clientX, clientY };
    if (this._tipItemSource === source && this._tipItemKey === key) {
      this._moveTip(pointer);
      return;
    }
    this._showTip(pointer, this._itemSummary(item));
    this._tipItemSource = source;
    this._tipItemKey = key;
  }

  _showTip(e, html) {
    this._tipItemSource = null;
    this.tooltip.innerHTML = html;
    this.tooltip.classList.remove('hidden');
    this._moveTip(e);
  }
  _moveTip(e) {
    const t = this.tooltip;
    const w = t.offsetWidth, winW = window.innerWidth;
    let x = e.clientX - w / 2;
    x = Math.max(8, Math.min(winW - w - 8, x));
    t.style.left = x + 'px';
    const height = t.offsetHeight;
    const y = e.clientY - height - 18;
    t.style.top = (y >= 8 ? y : Math.max(8, Math.min(window.innerHeight - height - 8, e.clientY + 18))) + 'px';
    t.style.bottom = 'auto';
  }
  _hideTip() {
    this._tipItemSource = null;
    this.tooltip?.classList.add('hidden');
  }

  showMissionIntro(level, onSkip) {
    this.root.querySelector('#mission-intro-title').textContent = level.name;
    this.root.querySelector('.mission-intro-copy p').textContent = level.terrainStudy
      ? 'Explore the recorded landscape. Test a base pocket. No enemy waves in this first terrain pass.'
      : scenarioBrief(level, 'campaign')?.blurb || 'Establish your colony. Secure the lanes. Destroy the hives.';
    this.root.querySelector('#mission-intro-skip').onclick = onSkip;
    this.root.querySelector('#mission-intro').classList.remove('hidden');
    this.root.classList.add('mission-arrival');
    this.banner.classList.remove('show');
    this.root.querySelector('#mission-intro-skip').focus({ preventScroll: true });
  }

  hideMissionIntro() {
    this.root.querySelector('#mission-intro')?.classList.add('hidden');
    this.root.classList.remove('mission-arrival');
    const skip = this.root.querySelector('#mission-intro-skip');
    if (skip) { skip.onclick = null; skip.blur(); }
  }

  setDeploymentLoading(on, level = null, phase = 'Preparing the battlefield…', mode = this.selectedMode) {
    const el = this.root.querySelector('#deployment-screen');
    if (!el) return;
    if (level) {
      const brief = scenarioBrief(level, mode) || level;
      this.root.querySelector('#deployment-title').textContent = brief.name;
      this.root.querySelector('#deployment-detail').textContent = brief.blurb || 'Establish a colony. Hold the approaches. Push the siege outward.';
    }
    this.root.querySelector('#deployment-phase').textContent = phase;
    const bar = this.root.querySelector('#deployment-bar');
    if (bar) {bar.style.width = on ? '35%' : '0%';bar.classList.toggle('loading-indeterminate',on);}
    el.classList.toggle('hidden', !on);
  }

  showFieldBanner(text, cls, dur) {
    if (this._matchOver) return null;
    const id = this.showBanner(text, cls, dur);
    (this._fieldToasts ??= new Set()).add(id);
    return id;
  }

  showBanner(text, cls = '', dur = 3500) {
    const severity = cls === 'bad' ? 'bad' : cls === 'good' ? 'good' : 'info';
    if (severity === 'info' && this._game && !this._game.over && this.overlayHidden()) {
      this.nav.toasts = this.nav.toasts.filter(item => item.severity !== 'info');
    }
    const item = this.nav.toast(String(text ?? ''), { severity, ttl: dur });
    this._paintToasts();
    this._toastTimers = this._toastTimers || new Map();
    const previous = this._toastTimers.get(item.id);
    if (previous) clearTimeout(previous);
    this._toastTimers.set(item.id, setTimeout(() => {
      this.nav.dismissToast(item.id);
      this._fieldToasts?.delete(item.id);
      this._toastTimers.delete(item.id);
      this._paintToasts();
    }, dur));
    return item.id;
  }

  _paintToasts() {
    renderToasts(this.root.querySelector('#toasts'), this.nav.toasts, (id) => {
      this.nav.dismissToast(id);
      this._paintToasts();
    });
  }

  showLocationBanner(title, detail, dur = 5600) {
    this.banner.textContent = '';
    const eyebrow = document.createElement('span');
    eyebrow.className = 'banner-eyebrow';
    eyebrow.textContent = 'FRONTIER SITE';
    const heading = document.createElement('strong');
    heading.className = 'banner-title';
    heading.textContent = title;
    const description = document.createElement('span');
    description.className = 'banner-detail';
    description.textContent = detail;
    this.banner.append(eyebrow, heading, description);
    this.banner.className = 'show location';
    clearTimeout(this._bt);
    this._bt = setTimeout(() => { this.banner.className = ''; }, dur);
  }

  setWaveApproach(marker) {
    const el = this.root.querySelector('#wave-approach');
    if (!el) return;
    if (!marker) {
      el.classList.add('hidden');
      el.setAttribute('aria-hidden', 'true');
      return;
    }
    el.classList.remove('hidden');
    el.setAttribute('aria-hidden', 'false');
    el.style.left = `${marker.x}px`;
    el.style.top = `${marker.y}px`;
    const arrow = el.querySelector('b');
    const label = el.querySelector('small');
    if (arrow) arrow.style.transform = `rotate(${marker.angle}rad)`;
    if (label && label.textContent !== marker.label) label.textContent = marker.label || '';
  }

  // The off-screen hero chip: one fixed element moved with transform only.
  // Text, title, and arrow turn change only when the rounded distance does, so
  // a frame where the camera merely pans writes one transform and nothing that
  // could lay out the page.
  setHeroIndicator(marker) {
    // The chip and its two children are looked up once per connected element.
    let el = this._heroIndicatorEl;
    if (!el?.isConnected) {
      el = this._heroIndicatorEl = this.root.querySelector('#hero-indicator');
      this._heroIndicatorParts = el ? { arrow: el.querySelector('b'), label: el.querySelector('small') } : null;
    }
    if (!el) return;
    const { arrow, label } = this._heroIndicatorParts;
    // Visibility follows the DOM rather than a flag: hideMatchChrome() hides
    // the chip behind this method's back, and the next marker must bring it
    // straight back instead of waiting for a hide/show cycle.
    const hidden = !marker;
    if (el.classList.contains('hidden') !== hidden) {
      el.classList.toggle('hidden', hidden);
      el.setAttribute('aria-hidden', String(hidden));
    }
    if (!marker) return;
    el.style.transform = `translate(${marker.x}px, ${marker.y}px) translate(-50%, -50%)`;
    if (this._heroIndicatorAngle !== marker.angle) {
      this._heroIndicatorAngle = marker.angle;
      arrow.style.transform = `rotate(${marker.angle}rad)`;
    }
    if (this._heroIndicatorTiles !== marker.tiles) {
      this._heroIndicatorTiles = marker.tiles;
      const distance = tilesLabel(marker.tiles);
      label.textContent = `Hero · ${distance}`;
      el.title = `Your hero is ${distance} away. Center the camera (${this._keyLabel('camera_center')})`;
      el.setAttribute('aria-label', el.title);
    }
  }

  setHeroLocator(point) {
    const el = this._heroLocatorEl ??= this.root.querySelector('#hero-locator');
    el.classList.toggle('hidden', !point);
    if (point) el.style.transform = `translate(${point.x}px, ${point.y}px) translate(-50%, -100%)`;
  }

  suppressPauseVeil() {
    this._matchOver = true;
    this.root.querySelector('#pause-veil')?.classList.add('hidden');
  }

  setSpeedUI(speed, paused, liveMatch = false) {
    this.root.querySelector('#topbar').classList.toggle('live-match-clock', liveMatch);
    this.root.querySelector('#b-pause').textContent = paused ? 'Play' : 'Pause';
    this.root.querySelector('#b-pause').setAttribute('aria-label', paused ? 'Resume battle' : 'Pause battle');
    this.root.querySelector('#b-pause').classList.toggle('active', paused);
    const readout = this.root.querySelector('#speed-readout');
    // The 1× / 2× buttons already show which of them is active; the readout
    // only needs to speak for states they cannot (paused, replay speeds, and
    // narrow screens where the buttons are hidden).
    if (readout) readout.textContent = paused ? 'PAUSED' : this.root.querySelector(`.speed[data-s="${speed}"]`) ? '' : `Speed ${speed}×`;
    const veil = this.root.querySelector('#pause-veil');
    const menusOpen = !this.root.querySelector('#overlay').classList.contains('hidden');
    if (veil) {
      veil.classList.toggle('hidden', this.root.classList.contains('replay-view') || pauseVeilHidden({
        paused, menusOpen, pauseOpen: this.pauseOpen, matchOver: !!this._matchOver,
      }));
      const speedLine = veil.querySelector('#pause-veil-speed');
      if (speedLine) speedLine.textContent = `Speed ${speed}×`;
      const hint = veil.querySelector('#pause-veil-hint');
      if (hint) hint.textContent = `${this._keyLabel('pause')} pauses and resumes · ${this._keyLabel('dodge')} also resumes · ${this._keyLabel('menu')} opens the menu`;
    }
    for (const b of this.root.querySelectorAll('.speed')) {
      b.classList.toggle('active', !paused && +b.dataset.s === speed);
    }
  }

  // Plain words on the button; the state lives in aria-pressed, the title, and
  // a dimmed look. Icons alone (🔊 / ✨) read as decoration, not as controls.
  setMuteUI(m) {
    const button = this.root.querySelector('#b-mute');
    if (!button) return;
    button.textContent = 'Sound';
    button.setAttribute('aria-pressed', m ? 'false' : 'true');
    button.title = m ? 'Sound is off. Click to unmute (M)' : 'Sound is on. Click to mute (M)';
  }

  // Sync the settings controls to persisted values (startup restore).
  setSettingsUI(s = {}) {
    for (const key of ['highContrast','largeText','reduceEffects']) {
      this.root.querySelector('#set-' + key).checked = s[key] === true;
    }
    if (s.volume !== undefined) {
      const v = Math.round(s.volume * 100);
      this.root.querySelector('#set-vol').value = v;
      this.root.querySelector('#set-vol-val').textContent = v + '%';
    }
    if (s.music !== undefined) {
      const v = Math.round(s.music * 100);
      this.root.querySelector('#set-music').value = v;
      this.root.querySelector('#set-music-val').textContent = v + '%';
    }
    if (s.sfx !== undefined) {
      this.root.querySelector('#set-sfx').checked = !!s.sfx;
      this.root.querySelector('#set-sfx-val').textContent = s.sfx ? 'ON' : 'OFF';
    }
    if (s.quality !== undefined) this._reflectQuality(s.quality);
  }

  setQualityUI(quality, tier = quality) {
    const names = { low: 'Low', medium: 'Medium', high: 'High', auto: 'Auto' };
    const choice = names[quality] ? quality : 'auto';
    const active = qualityStatusLabel(choice, tier);
    const status = this.root.querySelector('#set-quality-active');
    if (status) status.textContent = active;
    const button = this.root.querySelector('#b-quality');
    if (button) {
      button.textContent = 'Graphics';
      button.title = `Graphics: ${active}. Click to cycle Low, Medium, High, and Auto.`;
      button.setAttribute('aria-label', button.title);
      button.classList.toggle('active', choice === 'high' || (choice === 'auto' && tier === 'high'));
    }
    for (const b of this.root.querySelectorAll('#set-quality .diffbtn')) {
      b.classList.toggle('sel', b.dataset.q === choice);
    }
  }

  noteGuestSession() { this._guestSession = true; }

  _setAuthWait(waiting) {
    const bar = this.root.querySelector('#auth-progress');
    if (bar) bar.classList.toggle('hidden', !waiting);
    if (!waiting) {
      if (this._authPulse) { clearInterval(this._authPulse); this._authPulse = 0; }
      return;
    }
    if (this._authPulse) return;
    const lines = ['Checking account…', 'Contacting sign-in…', 'Loading your commander…', 'Preparing the frontier…'];
    let step = 0;
    const status = this.root.querySelector('#account-status');
    if (status) status.textContent = lines[0];
    this._authPulse = setInterval(() => {
      step = (step + 1) % lines.length;
      const live = this.root.querySelector('#account-status');
      if (live && !this.root.querySelector('#auth-progress')?.classList.contains('hidden')) live.textContent = lines[step];
    }, 1400);
  }

  setCoach(step, index, total, extra = '', kicker = 'FIRST SIEGE') {
    const card = this.root.querySelector('#coach');
    if (!card || !step) { this.hideCoach(); return; }
    card.classList.remove('hidden');
    card.classList.toggle('siege-lesson', kicker === 'IRON RAIN');
    this._coachKeepRecovery = !!step.keepRecovery;
    this.root.querySelector('#coach-kicker').textContent = `${kicker} · ${index + 1}/${total}`;
    this.root.querySelector('#coach-title').textContent = step.title;
    this.root.querySelector('#coach-body').textContent = extra ? `${step.body} ${extra}` : step.body;
    const button = this.root.querySelector('#coach-action');
    button.classList.toggle('hidden', !step.action);
    button.textContent = step.action?.label || '';
    button.onclick = step.action ? () => this.cb.onCoachAction?.(step.action) : null;
  }

  hideCoach() {
    this._coachKeepRecovery = false;
    this.root.querySelector('#coach')?.classList.add('hidden');
  }

  _busy(button) { button?.classList?.add('is-busy'); }

  _clearBusy() {
    for (const button of this.root.querySelectorAll('.is-busy')) button.classList.remove('is-busy');
  }

  _submitOnEnter(selector, submit) {
    const input = this.root.querySelector(selector);
    input?.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' || event.repeat) return;
      event.preventDefault();
      submit();
    });
  }

  _showCultureDetail(key, selector) {
    const host = this.root.querySelector(selector);
    if (!host) return;
    const info = cultureExplain(key);
    host.innerHTML = `<b>${escapeHtml(info.name)} · ${escapeHtml(info.banner)}</b><p>${escapeHtml(info.summary)}</p><p>${escapeHtml(info.changes)}</p>`;
  }

  _renderLeaderPick(selector) {
    const host = this.root.querySelector(selector);
    if (!host) return;
    this._hideTip();
    const selected = this.selectedLeader;
    // Same art-first order as the hero cards. Only the order changes: the
    // playable/locked state and the sel mark are computed per chip as before.
    const leaders = heroesByArtQuality(leaderRoster(this._profile), (leader) => leaderHeroKey(leader.key));
    host.innerHTML = leaders.map((leader) => this._leaderChipHtml(leader, leader.playable && leader.key === selected)).join('');
    host.onmouseleave = () => this._hideTip();
    for (const button of host.querySelectorAll('.leaderchip')) {
      const leader = leaders.find((entry) => entry.key === button.dataset.leader);
      const tip = [leader?.role, leader?.kit, leader?.status].filter(Boolean).join(' — ');
      button.onmouseenter = (event) => { if (tip) this._showTip(event, escapeHtml(tip)); };
      button.onmousemove = (event) => this._moveTip(event);
      button.onmouseleave = () => this._hideTip();
      if (button.classList.contains('playable')) button.onclick = () => this._selectLeader(button.dataset.leader);
    }
  }

  _selectLeader(key, { silent = false } = {}) {
    const leader = leaderRoster(this._profile).find((entry) => entry.key === key && entry.playable);
    if (!leader) return;
    this.selectedLeader = leader.key;
    const heroKey = leaderHeroKey(leader.key);
    this.selectedHero = heroKey;
    if (typeof this.root?.querySelector === 'function') {
      this._renderLeaderPick('#q-leaders');
      this._renderLeaderPick('#setup-leaders');
      this._renderAbilityPreview('#q-abilities', heroKey);
      this._renderAbilityPreview('#setup-abilities', heroKey);
      this._markHero(heroKey);
    }
    if (!silent) this.cb.onHeroPick?.(heroKey);
  }

  _renderAbilityPreview(selector, heroKey) {
    const host = this.root.querySelector(selector);
    if (!host) return;
    const selected = HEROES[heroKey] || HEROES.scott;
    const hero = selector === '#setup-abilities' && levelById(this.selectedLevel).conquest ? bannerHero(selected) : selected;
    const binds = this._binds || loadBinds();
    host.innerHTML = abilityBar(hero, [0, 1, 2, 3, 4, 5].map(position => abilityKeyLabel(binds, position)))
      .map(slot => `<div class="qslot ${slot.state}" title="${escapeHtml(slot.detail)}">${slot.state === 'passive'
        ? '<small>Passive</small>' : `<kbd>${escapeHtml(slot.key)}</kbd>`}<span>${slot.icon}</span><b>${escapeHtml(slot.name)}</b></div>`).join('');
  }

  _wireQuickSetup() {
    const q = (s) => this.root.querySelector(s);
    q('#q-color').innerHTML = Object.keys(CHAPTER_COLORS).map((key) => `<option value="${key}">${key}</option>`).join('');
    q('#q-emblem').innerHTML = Object.entries(CHAPTER_EMBLEMS).map(([key, mark]) => `<option value="${key}">${mark} ${key}</option>`).join('');
    q('#q-diff').innerHTML = Object.entries(DIFFICULTY).map(([key, diff]) => `<option value="${key}">${diff.label}</option>`).join('');
    q('#q-culture').innerHTML = Object.entries(CULTURE_ARMIES).map(([key, culture]) => `<button type="button" class="diffbtn" data-culture="${key}">${culture.name}<small>${culture.banner}</small></button>`).join('');
    q('#q-back').onclick = () => this._showScreen('account');
    q('#q-save').onclick = () => { this._showScreen('account'); q('#a-google')?.focus(); };
    q('#q-random').onclick = () => this.cb.onQuickRandom?.();
    q('#q-invite').onclick = () => { this._busy(q('#q-invite')); this.cb.onQuickInvite?.(this._quickDraft()); };
    q('#quick-form').onsubmit = (event) => {
      event.preventDefault();
      this._busy(q('#q-start'));
      this.cb.onQuickStart?.(this._quickDraft());
    };
    q('#coach-skip').onclick = () => this.cb.onCoachSkip?.();
    this._selectQuickCulture(QUICK_DEFAULTS.army);
    this._renderLeaderPick('#q-leaders');
    this._renderAbilityPreview('#q-abilities', leaderHeroKey(this.selectedLeader || QUICK_DEFAULTS.leader));
  }

  _selectQuickCulture(key) {
    const culture = cultureKey(key);
    this._quickArmy = culture;
    for (const button of this.root.querySelectorAll('#q-culture .diffbtn')) {
      button.classList.toggle('sel', button.dataset.culture === culture);
      button.onclick = () => this._selectQuickCulture(button.dataset.culture);
    }
    this._showCultureDetail(culture, '#q-culture-detail');
  }

  _quickDraft() {
    const q = (s) => this.root.querySelector(s);
    return {
      chapterName: q('#q-chapter').value,
      founderName: q('#q-founder').value,
      army: this._quickArmy || QUICK_DEFAULTS.army,
      color: q('#q-color').value,
      emblem: q('#q-emblem').value,
      difficulty: q('#q-diff').value,
      leader: this.selectedLeader || QUICK_DEFAULTS.leader,
    };
  }

  fillQuickSetup(draft = QUICK_DEFAULTS) {
    const q = (s) => this.root.querySelector(s);
    q('#q-chapter').value = draft.chapterName;
    q('#q-founder').value = draft.founderName;
    q('#q-color').value = draft.color;
    q('#q-emblem').value = draft.emblem;
    q('#q-diff').value = draft.difficulty;
    this._selectQuickCulture(draft.army);
    this._selectLeader(draft.leader || QUICK_DEFAULTS.leader, { silent: true });
  }

  showQuickSetup(draft = QUICK_DEFAULTS) {
    this.fillQuickSetup(draft);
    this._clearBusy();
    this._showScreen('quick');
    this.root.querySelector('#q-chapter')?.focus();
  }

  setAccount(state = {}) {
    if (!state.signedIn) { this.lobbyFriends([]); this.socialParty(null); this.socialStatus('Sign in through Account to add friends and join parties.'); }
    this._clearBusy();
    const status = this.root.querySelector('#account-status');
    const google = this.root.querySelector('#a-google');
    const emailForm = this.root.querySelector('#a-email-form');
    const loginDivider = this.root.querySelector('#a-login-divider');
    const offline = this.root.querySelector('#a-offline');
    const usernameForm = this.root.querySelector('#a-username-form');
    const usernameInput = this.root.querySelector('#a-username');
    const needsUsername = !!state.signedIn && !!state.needsUsername;
    const offlineAllowed = !state.enabled && state.reason === 'static';
    const play = this.root.querySelector('#a-play');
    const titleInvite = this.root.querySelector('#a-invite');
    this._setAuthWait(!state.ready);
    const signedInNow = state.ready && state.signedIn && !needsUsername && !this._accountReady;
    this._accountReady = !!(state.ready && state.signedIn && !needsUsername);
    this._signedIn = !!state.signedIn;
    if (state.signedIn) this._guestSession = false;
    if (status && state.ready) {
      if (needsUsername) status.textContent = state.error || 'Choose a username for this Zillions account.';
      else if (state.signedIn) status.textContent = `Signed in as @${state.username || state.name || 'Commander'}.`;
      else if (offlineAllowed) status.textContent = 'Offline · Solo play available.';
      else if (!state.enabled) status.textContent = state.error || 'Cloud sign-in is unavailable. You can still play as a guest.';
      else status.textContent = state.error || 'Play as a guest or sign in to add friends.';
    }
    if (play) play.classList.remove('hidden');
    this.root.querySelector('#m-logout')?.classList.toggle('hidden', !state.signedIn);
    if (titleInvite) titleInvite.classList.remove('hidden');
    this.root.querySelector('.save-progress-label')?.classList.toggle('hidden', !!state.signedIn);
    this.root.querySelector('.guest-note')?.classList.toggle('hidden', !!state.signedIn);
    if (google) google.classList.toggle('hidden', !state.enabled || !!state.signedIn);
    if (emailForm) emailForm.classList.toggle('hidden', !state.enabled || !!state.signedIn || needsUsername);
    if (loginDivider) loginDivider.classList.toggle('hidden', !state.enabled || !!state.signedIn || needsUsername);
    if (offline) offline.classList.toggle('hidden', !offlineAllowed || !!state.signedIn);
    if (usernameForm) usernameForm.classList.toggle('hidden', !needsUsername);
    const note = this.root.querySelector('#account-note');
    if (note) note.textContent = needsUsername ? state.error || 'Choose the name your friends will see in a match.'
      : state.signedIn ? 'Open Friends to add players, or Invite friends to start a private match.'
      : 'Sign in to add friends and host public matches. You can play solo or invite friends by link as a guest.';
    const heading = this.root.querySelector('#account-card h2');
    if (heading) heading.textContent = state.signedIn ? (needsUsername ? 'Choose a username' : state.username ? '@' + state.username : 'Account') : 'Sign in';
    // A successful sign-in or name claim finishes the form. Leave a
    // manually reopened Account panel alone on subsequent profile updates.
    if (signedInNow) this.root.querySelector('#account-card')?.classList.add('hidden');
    // A private invite accepts guests. Let the current room own input even
    // if an optional account finishes loading without a public username.
    if (this.cb.isMatchLive?.() || this._shareLive) return;
    if (needsUsername) {
      this._accountAccepted = false;
      this.root.querySelector('#account-card')?.classList.remove('hidden');
      this._showScreen('account');
      setTimeout(() => { if (!usernameForm?.classList.contains('hidden')) usernameInput?.focus(); }, 0);
      return;
    }
    if (this._guestSession && !state.signedIn && !needsUsername) return;
    if (this._lastScreen === 'quick' || this._lastScreen === 'daily') return;
    if (state.ready && (state.signedIn || (offlineAllowed && this._offlineAccepted))) {
      if (this._offlineAccepted && !this._accountAccepted) {
        this._accountAccepted = true;
        this._showScreen('main');
      } else if (!this._accountAccepted) this._showScreen('account');
      return;
    }
    this._accountAccepted = false;
    this._showScreen('account');
  }

  setProfile(p) {
    this._profile = p;
    if (this._lastScreen === 'account') this._syncSiegeTitle?.();
    this._labyrinthClears = p.labyrinthClears || {};
    const st = this.root.querySelector('#prof-stats');
    if (st) {
      st.hidden = !p.games;
      st.textContent = p.games
        ? `Campaign · ${p.wins}W / ${p.games - p.wins}L · ${p.kills.toLocaleString()} kills · ⬡ ${(p.metaCurrency || 0).toLocaleString()} Alloy · best: Threat ${p.bestDay}`
        : '';
    }
    this.refreshHeroBadges(p);
    this._buildCharacterSelect();
  }

  // WC3-style campaign persistence, shown right on the hero cards.
  refreshHeroBadges(p) {
    for (const card of this.root.querySelectorAll('.herocard')) {
      const ch = (p.campaignHeroes || {})[card.dataset.key];
      let badge = card.querySelector('.hpersist');
      if (!ch || (ch.level <= 1 && !(ch.items || []).length)) { if (badge) badge.remove(); continue; }
      if (!badge) {
        badge = document.createElement('span');
        badge.className = 'hpersist';
        card.appendChild(badge);
      }
      const items = ch.items || [];
      badge.textContent = `⭐ Lv ${ch.level}${items.length ? ` · ${items.length} item${items.length > 1 ? 's' : ''}` : ''}`;
      badge.title = items.map((k) => { const it = itemInfo(k); return it ? `${it.icon} ${it.name}` : k; }).join('\n');
    }
  }

  preselectHero(key) {
    if (!this.root.querySelector(`.herocard[data-key="${key}"]`)) return;
    this.selectedHero = key;
    this._markHero(key);
    this._renderAbilityPreview('#setup-abilities', key);
    this._renderSelectedCharacter();
  }

  setContinue(snap) {
    this._continueSnap = snap || null;
    for (const row of this.root.querySelectorAll('.moderesume')) row.innerHTML = '';
    if (!snap) return;
    const mode = snap.mode === 'survival' ? 'survival' : snap.mode === 'labyrinth' ? 'labyrinth' : 'campaign';
    const row = this.root.querySelector(`#solo-${mode}-resume`);
    if (!row) return;
    const players = Array.isArray(snap.heroKeys) ? snap.heroKeys.length : 1;
    // Snapshots store the level id under `level`.
    const levelId = snap.level ?? snap.levelId ?? 1;
    const label = mode === 'survival' ? 'Resume survival run'
      : mode === 'labyrinth' ? `Resume ${levelById(levelId).name}`
      : `Resume Level ${levelId}`;
    const detail = `Threat ${snap.threatLevel || 1} · ${snap.diff || 'normal'}${players > 1 ? ` · ${players} players` : ''}`;
    row.innerHTML = `<button class="resumebtn" id="b-continue"><span>▶</span><span><b>${label}</b><small>${detail}</small></span></button>`;
    row.querySelector('#b-continue').onclick = () => this.cb.onContinue();
  }

  setWaiting(on, text = '⏳ Syncing battle…', { retry = false, retryPending = false } = {}) {
    const el = this.root.querySelector('#waitind');
    if (!el) return;
    const status = el.querySelector('#waitind-status');
    if (text && status.textContent !== text) status.textContent = text;
    const button = el.querySelector('#retry-guest-sync');
    button.classList.toggle('hidden', !on || !retry);
    button.disabled = retryPending;
    const label = retryPending ? 'Request sent' : 'Retry sync';
    if (button.textContent !== label) button.textContent = label;
    el.classList.toggle('has-retry', on && retry);
    el.classList.toggle('hidden', !on);
  }

  setNetworkDiagnostics(diag = null) {
    const el = this.root.querySelector('#netdiag');
    if (!el) return;
    if (!diag) { el.classList.add('hidden'); return; }
    const fps = diag.frameMs > 0 ? Math.round(1000 / diag.frameMs) : 0;
    const networkBad = diag.stalled || diag.jitterMs > 80 || diag.rttMs > 350;
    const deviceBad = diag.frameMs > 55;
    el.className = `netdiag ${networkBad || deviceBad ? 'bad' : diag.jitterMs > 35 || diag.rttMs > 180 ? 'warn' : 'good'}`;
    el.textContent = deviceBad
      ? `⚠ Device ${fps} FPS`
      : `${networkBad ? '⚠' : '●'} ${diag.route || 'peer'} ${diag.rttMs || 0}ms · J${diag.jitterMs || 0} · B${diag.buffered || 0}/${diag.target || 0}`;
  }

  // ---------- share-link co-op ----------

  copyShareUrl(url) {
    const text = String(url || '');
    const field = this.root.querySelector('#share-url');
    if (field) field.value = text;
    const button = this.root.querySelector('#share-copy');
    const done = () => { if (button) button.textContent = 'Copied'; };
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(done).catch(() => { if (button) button.textContent = 'Select the link'; });
    else if (button) button.textContent = 'Select the link';
  }

  showShareDraft() {
    this._shareLive = true;
    this._clearBusy();
    this.root.querySelector('#screen-setup')?.classList.add('sharemode');
    const mp = this.root.querySelector('#mp-panel');
    if (!mp) return;
    mp.classList.remove('hidden');
    mp.dataset.share = 'draft';
    mp.innerHTML = `
      <div class="share-card">
        <span class="modeeyebrow">BATTLE INVITE</span>
        <h3>Set the siege, then invite</h3>
        <p class="mphint" id="share-status">Pick the battlefield and difficulty above. The invite link is created from those choices.</p>
        <div class="share-actions"><button class="diffbtn sel" id="share-create" type="button">Create invite link</button></div>
      </div>`;
    mp.querySelector('#share-create').onclick = () => this.cb.onShareCreate?.();
    this.setStartButton({
      text: 'SET THE BATTLE, THEN CREATE THE LINK',
      disabled: true,
      title: 'Choose the map and difficulty, then create the invite link.',
    });
  }

  showShareNotice({ title = 'Join a siege', copy = '', tone = '' } = {}) {
    this._shareLive = true;
    this._clearBusy();
    this._showScreen('share');
    const heading = this.root.querySelector('#share-title');
    const cardTitle = this.root.querySelector('#share-card-title');
    const body = this.root.querySelector('#share-card-copy');
    const card = this.root.querySelector('#share-card');
    if (heading) heading.textContent = title;
    if (cardTitle) cardTitle.textContent = title;
    if (body) body.textContent = copy;
    if (card) card.classList.toggle('bad', tone === 'bad');
  }

  showShareHost({ url, status, players, relay, level = 1, mode = 'campaign', difficulty = 'normal', maxPlayers = 4, launchReady = true, canCancelStart = false, startLabel = '', hostSlots = null, opponents = null } = {}) {
    this._shareLive = true;
    this._clearBusy();
    this.root.querySelector('#screen-setup')?.classList.add('sharemode');
    const mp = this.root.querySelector('#mp-panel');
    if (!mp) return;
    mp.classList.remove('hidden');
    mp.dataset.share = '1';
    const relayCopy = relay === true ? 'Works across devices without an account.'
      : relay === false ? 'The relay is offline. Guests can join from another tab in this browser.'
        : 'Checking relay availability…';
    const sideFocus = document.activeElement?.dataset.inviteSide;
    mp.innerHTML = `
      <div id="room-roster" class="roomroster"></div>
      <section class="share-card match-invite" aria-label="Invite friends">
        <div class="match-invite-controls">
          <input class="share-link" id="share-url" name="invite" type="url" readonly aria-label="Invite link" spellcheck="false" autocomplete="off">
          <button class="tbtn" id="share-copy" type="button">Copy invite link</button>
        </div>
        <p class="mphint" id="share-status" role="status"></p>
        <p class="mphint" id="share-relay"></p>
        ${canCancelStart ? '<button class="tbtn" id="share-cancel-start" type="button">Cancel start</button>' : ''}
      </section>
      <div id="mp-sub"></div>`;
    mp.querySelector('#share-status').textContent = status || 'Link ready.';
    const cancelStart=mp.querySelector('#share-cancel-start');
    if(cancelStart)cancelStart.onclick=()=>this.cb.onShareCancelStart?.();
    mp.querySelector('#share-relay').textContent = relayCopy;
    const field = mp.querySelector('#share-url');
    field.value = url || '';
    mp.querySelector('#share-copy').onclick = () => this.copyShareUrl(field.value);
    this.roomRoster(players || [], { isHost: true, maxPlayers, level, mode, difficulty, hostSlots, opponents });
    if (sideFocus) mp.querySelector('[data-invite-side][aria-pressed="true"]')?.focus({ preventScroll: true });
    const waiting = !launchReady;
    this.setStartButton({
      text: startLabel || (waiting ? 'WAITING FOR A FRIEND' : (players || []).length > 1 ? `▶  START — ${(players || []).length} HEROES` : this._startCopyFor(mode)),
      disabled: waiting,
      title: status || 'Friends must join before you start. The link closes when the siege begins.',
    });
  }

  showShareGuest({ hostSlots = null, status, players, canReady = false, level = 1, mode = 'campaign', difficulty = 'normal', maxPlayers = 4, ready = false, rejoining = false, opponents = null } = {}) {
    this._shareLive = true;
    this._clearBusy();
    this.root.querySelector('#screen-setup')?.classList.add('sharemode');
    const mp = this.root.querySelector('#mp-panel');
    if (!mp) return;
    mp.classList.remove('hidden');
    mp.dataset.share = '1';
    const setup = this.root.querySelector('#screen-setup.match-lobby');
    const readyFocused = document.activeElement?.id === 'share-ready';
    setup?.classList.toggle('match-guest-ready', !rejoining);
    setup?.querySelector('#match-ready-actions').replaceChildren();
    mp.innerHTML = `
      <div id="room-roster" class="roomroster"></div>
      <p class="mphint match-guest-status" id="share-status" role="status"></p>
      ${rejoining ? '' : `<button class="diffbtn roomready ${ready ? 'sel' : ''}" id="share-ready" type="button" aria-pressed="${ready}">${ready ? 'Ready · Undo' : 'Ready'}</button>`}
      <div id="mp-sub"></div>`;
    mp.querySelector('#share-status').textContent = status || 'Connected to the host.';
    const readyButton = mp.querySelector('#share-ready');
    if (readyButton) {
      setup?.querySelector('#match-ready-actions').append(readyButton);
      readyButton.disabled = !canReady;
      readyButton.onclick = () => this.cb.onShareReady?.(!ready);
      if (readyFocused) readyButton.focus({ preventScroll: true });
    }
    this.roomRoster(players || [], { isHost: false, maxPlayers, level, mode, difficulty, hostSlots, opponents });
    this.setStartButton({
      text: rejoining ? '⏳  REJOINING…' : '⏳  WAITING FOR HOST TO START',
      disabled: true,
      title: rejoining ? 'Catching up to the host snapshot.' : 'Only the host can launch this siege.',
    });
  }

  // ---------- co-op lobby ----------

  _mpPanel() {
    const p = this.root.querySelector('#mp-sub');
    return p;
  }

  mpStatus(text) {
    const p = this._mpPanel();
    let st = p.querySelector('.mpstatus');
    if (!st) { st = document.createElement('div'); st.className = 'mpstatus'; p.prepend(st); }
    st.textContent = text;
  }

  mpShowHost(code, existingPeers = 0) {
    const p = this._mpPanel();
    p.innerHTML = `
      <div class="mpstatus">${existingPeers ? `🟢 ${existingPeers + 1} players in the lobby. ` : ''}Send this invite code to player ${existingPeers + 2}, then paste their reply below.</div>
      <textarea class="mpcode" readonly id="mp-offer">${code}</textarea>
      <button class="tbtn" id="mp-copy">📋 Copy invite</button>
      <textarea class="mpcode" id="mp-reply" placeholder="Paste their reply code here…"></textarea>
      <button class="diffbtn sel" id="mp-accept">Connect player ${existingPeers + 2}</button>`;
    p.querySelector('#mp-copy').onclick = () => {
      p.querySelector('#mp-offer').select();
      document.execCommand('copy');
      navigator.clipboard && navigator.clipboard.writeText(code).catch(() => {});
    };
    p.querySelector('#mp-accept').onclick = () => this.cb.onHostAccept(p.querySelector('#mp-reply').value);
  }

  mpLobby(peerCount, canAddMore, players = null, options = {}) {
    const p = this._mpPanel();
    p.innerHTML = `
      <div class="mpstatus ok">🟢 ${peerCount + 1} players connected. Pick hero & level, then press START to launch for everyone.</div>
      ${canAddMore ? '<button class="diffbtn" id="mp-add">➕ Invite a third player</button>' : ''}`;
    this.roomRoster(players || [
      { seat: 1, name: 'Host', host: true, hero: this.selectedHero, state: 'connected' },
      ...Array.from({ length: peerCount }, (_, i) => ({ seat: i + 2, name: `Player ${i + 2}`, hero: null, state: 'connected' })),
    ], { isHost: true, ...options });
    this.setStartButton({
      text: `▶  START ROOM — LAUNCH ${peerCount + 1} PLAYER${peerCount ? 'S' : ''}`,
      disabled: false,
      title: 'The host launches the match for everyone in the room.',
    });
    const add = p.querySelector('#mp-add');
    if (add) add.onclick = () => this.cb.onAddPeer();
  }

  mpShowJoinInput() {
    const p = this._mpPanel();
    p.innerHTML = `
      <div class="mpstatus">Paste the invite code from the host.</div>
      <textarea class="mpcode" id="mp-invite" placeholder="Paste invite code here…"></textarea>
      <button class="diffbtn sel" id="mp-go">Join</button>`;
    p.querySelector('#mp-go').onclick = () => this.cb.onJoin(p.querySelector('#mp-invite').value);
  }

  mpShowReply(code) {
    const p = this._mpPanel();
    p.innerHTML = `
      <div class="mpstatus">Send this reply code back to the host. The game starts when the host launches — pick your hero while you wait!</div>
      <textarea class="mpcode" readonly id="mp-reply-out">${code}</textarea>
      <button class="tbtn" id="mp-copy2">📋 Copy reply</button>`;
    p.querySelector('#mp-copy2').onclick = () => {
      p.querySelector('#mp-reply-out').select();
      document.execCommand('copy');
      navigator.clipboard && navigator.clipboard.writeText(code).catch(() => {});
    };
  }

  mpConnected(isHost, playerNum = 2, players = null) {
    const p = this._mpPanel();
    p.innerHTML = `<div class="mpstatus ok">🟢 Connected — you are player ${playerNum}. Pick your hero; the host starts the game.</div>`;
    this.roomRoster(players || [
      { seat: 1, name: 'Host', host: true, state: 'connected' },
      { seat: playerNum, name: 'You', you: true, hero: this.selectedHero, state: 'connected' },
    ], { isHost });
    if (!isHost) {
      this.setStartButton({
        text: '⏳  WAITING FOR HOST TO START',
        disabled: true,
        title: 'Only the host can launch this room.',
      });
    }
  }

  _heroName(hero) {
    const key = typeof hero === 'string' ? hero : hero?.k;
    return HEROES[key]?.name || 'Choosing hero';
  }

  _playersFromOnlineGame(game) {
    const rows = [...(game?._players || [])].sort((a, b) => Number(a.seat || 99) - Number(b.seat || 99));
    return rows.map((p, i) => ({
      seat: Number(p.seat || i + 1),
      name: p.display_name || 'Commander',
      hero: p.hero,
      host: p.user_id === game.host_id,
      state: p.connection_state || 'online',
      ready: !!p.ready,
    }));
  }

  openCastleBots(origin) {
    const map = this._selectedArcadeMap;
    if (map?.level !== CASTLE_FLAGSHIP_ID) return;
    this._pickedMapRules[map.id] = 'battle-or-ally';
    const difficulty = this.selectedDiff;
    const roster = ['draco', 'scott', 'sniper', 'tynor'].filter(key => key !== this.selectedHero);
    this._stageLocalLobby(this.selectedLobbyMap(), origin, {
      1: { team: 0 },
      2: { type: 'computer', team: 0, hero: roster[0], difficulty },
      3: { type: 'computer', team: 1, hero: roster[1], difficulty },
      4: { type: 'computer', team: 1, hero: roster[2], difficulty },
    });
  }

  showLocalHostSetup(map, hostSlots = {}) {
    this.showSetup({ custom: true, mode: map.mode, level: map.level, localHost: true });
    this.selectedLevel = map.level;
    const mp = this.root.querySelector('#mp-panel');
    mp.classList.remove('hidden');
    mp.innerHTML = '<div id="room-roster" class="roomroster"></div>';
    if (map.level === CASTLE_FLAGSHIP_ID) {
      // Change the rules without recreating the seats, difficulty or hero.
      const row = document.createElement('div');
      row.className = 'castle-rules';
      row.innerHTML = `<select aria-label="Castle game type" id="castle-mode">
        <option value="battle-or-ally">Team battle</option>
        <option value="campaign">Defend together</option>
      </select><span></span>`;
      mp.prepend(row);
      const mode = row.querySelector('select');
      mode.value = map.mode;
      mode.onchange = () => {
        if (!this._localHostSetup) return;
        this.selectedMode = mode.value;
        (this._pickedMapRules ||= {})[map.id] = mode.value === 'campaign' ? 'siege' : 'battle-or-ally';
        this.root.querySelector('#s-title').textContent = roomMapName(map.level, mode.value);
        this.renderLocalHostRoster(this._castleSetupSlots);
      };
    }
    this.renderLocalHostRoster(hostSlots);
  }

  renderLocalHostRoster(hostSlots) {
    this._castleSetupSlots = hostSlots;
    const objective = this.root.querySelector('#mp-panel .castle-rules span');
    if (objective) objective.textContent = this.selectedMode === 'campaign'
      ? 'All commanders fight the invasion. Destroy 12 strongholds and defeat the Regent.'
      : 'Survive the invasion and destroy rival Keeps. The last team standing wins.';
    const level = this.selectedLevel, mode = this.selectedMode;
    const maxPlayers = lobbySeatLimit(level, mode);
    const slots = normalizeHostSlots(hostSlots, maxPlayers);
    this.roomRoster([{ host: true, you: true, seat: 1, name: 'You', hero: this.selectedHero, state: 'connected', ready: true }],
      { isHost: true, maxPlayers, mode, level, difficulty: this.selectedDiff, hostSlots: slots });
    const needsRival = levelById(level).laneDuel || mode === 'battle-or-ally';
    const disabled = needsRival && !hasRivalTeams(addComputerCommanders([{ k: this.selectedHero }], slots, maxPlayers, [1], mode === 'battle-or-ally'));
    this.setStartButton({ text: this._startCopyFor(mode), disabled,
      title: disabled ? 'Set up at least two opposing teams before starting.' : '' });
  }

  roomRoster(players = [], {
    maxPlayers = 4,
    isHost = false,
    code = '',
    mode = 'campaign',
    level = 1,
    difficulty = 'normal',
    launchText = '',
    hostSlots = null,
    savingSlots = false,
    opponents = null,
  } = {}) {
    const box = this.root.querySelector('#room-roster');
    if (!box) return;
    const matchLobby = this.root.querySelector('#screen-setup.match-lobby');
    box.classList.remove('hidden');
    // Display the field lineup. A private opposing pair has a computer
    // partner between the humans even though they are transport peers 0/1.
    const conquest = levelById(level || 1).conquest;
    const paired = conquest && opponents === true;
    if (conquest) players = [...players].sort((a,b) => a.seat - b.seat)
      .map((p,i) => ({...p,seat:paired && i === 1 ? 3 : i+1}));
    const bySeat = new Map();
    for (const p of players) {
      const seat = Math.max(1, Math.min(maxPlayers, Number(p.seat || bySeat.size + 1)));
      if (!bySeat.has(seat)) bySeat.set(seat, p);
    }
    const filled = [...bySeat.values()].filter((p) => p && !p.open).length;
    if (hostSlots != null) hostSlots = normalizeHostSlots(hostSlots, maxPlayers, [...bySeat.keys()]);
    const commanders = filled + Object.values(hostSlots || {}).filter(slot => slot.type === 'computer').length;
    const launchCopy = launchText || (isHost
      ? 'Use the gold START button below to launch this room for everyone.'
      : 'Pick your hero here. The host starts the match when the room is ready.');
    const modeCopy = this._modeLabel(mode, level || 1);
    const levelDef = levelById(level || 1);
    const enemy = scriptedOpponent(levelDef, mode);
    const difficultyDef = DIFFICULTY[difficulty] || DIFFICULTY.normal;
    const roomHeading = matchLobby?.querySelector('#s-title');
    if (roomHeading) roomHeading.textContent = roomMapName(level || 1, mode);
    const host = players.find((p) => p.host);
    const self = players.find((p) => p.you);
    const hostHero = HEROES[typeof host?.hero === 'object' ? host.hero?.k : host?.hero];
    const hostFallback = conquest && hostHero ? bannerName(hostHero) : hostHero?.name;
    const safeCode = String(code || '').replace(/[^A-Za-z0-9]/g, '').slice(0, 12);
    const option = (value, label, selection) => `<option value="${value}" ${selection === value ? 'selected' : ''}>${label}</option>`;
    const lineup = conquest ? fieldTeam(players.map(p => ({ k: typeof p.hero === 'object' ? p.hero?.k : p.hero })), difficulty, paired) : null;
    const siege = matchLobby && levelDef.castleFlagship;
    const sides = siege && hostSlots != null
      ? siegeLobbySides(mode, hostSlots, [...bySeat.keys()]) : null;
    const teamLabel = (seat) => {
      if (conquest) return '<span class="room-team">' + (seat <= 2 ? 'West' : 'East') + '</span>';
      if (!sides?.battle) return '';
      const team = sides.team(seat);
      if (!isHost) return `<span class="room-team">Team ${team + 1}</span>`;
      const choices = Array.from({ length: maxPlayers }, (_, i) => {
        const side = i === sides.hostTeam ? 'Ally' : 'Enemy';
        return option(i, seat === 1 ? 'Team ' + (i + 1) : `${i + 1} · ${side}`, team);
      });
      return `<label>Team <select ${savingSlots ? 'disabled' : ''} data-host-team="${seat}" aria-label="Player ${seat} team">${choices.join('')}</select></label>`;
    };
    let heading = 'Commanders', guide = '', sideChoice = '';
    if (conquest) {
      heading = 'Briarford · 2 vs 2';
      if (isHost && opponents != null) {
        const locked = filled > 2 || hostSlots == null;
        const choice = (value, label, active) => `<button type="button" data-invite-side="${value}" aria-pressed="${active}"${locked ? ' disabled' : ''}>${label}</button>`;
        sideChoice = `<div class="invite-sides" role="group" aria-label="Play with a friend">
          ${choice('together', 'Together', !paired)}
          ${choice('opponents', 'Opponents', paired)}
        </div>`;
      }
      guide = opponents == null ? 'Your first guest fights beside you. Bots fill open seats at launch. All heroes start at level 1 with no gear.'
        : paired ? (isHost ? 'You lead West. Your friend leads East.' : 'You lead East against the host on West.') + ' Each side gets one bot partner.'
        : isHost && filled > 2 ? 'Opponents is for two players. Bots fill open seats at launch.'
        : !isHost && self ? 'You fight for ' + (self.seat <= 2 ? 'West' : 'East') + '. Bots fill open seats at launch.'
        : 'Your first guest joins you on West. Bots fill open seats at launch.';
    }
    if (sides) {
      const { allies, enemies, battle, needsEnemy } = sides;
      const counts = [
        allies && `${allies} ally bot${allies === 1 ? '' : 's'}`,
        enemies && `${enemies} enemy bot${enemies === 1 ? '' : 's'}`,
      ];
      heading = counts.filter(Boolean).join(' · ') || heading;
      if (battle) {
        guide = !isHost ? 'Ally and enemy labels refer to the host’s team.'
          : needsEnemy && commanders === 1 ? 'Set a slot to Computer and pick a different team to start.'
          : needsEnemy ? 'Move a commander to another team to start.'
          : 'Give allies your team number. Pick another for enemies.';
      } else {
        guide = this._localHostSetup ? 'All bots are allies. Choose Team battle to add enemies.'
          : 'All bots are allies. For enemy bots, host a Battle or Ally match.';
      }
      const closed = Object.values(hostSlots).filter(slot => slot.type === 'closed').length;
      if (isHost && !this._localHostSetup && filled < maxPlayers && commanders + closed === maxPlayers) {
        guide += ' Set a slot to Open to invite a friend.';
      }
    }
    const slots = [];
    for (let seat = 1; seat <= maxPlayers; seat++) {
      const p = bySeat.get(seat);
      if (p) {
        const label = p.host ? 'HOST' : `P${seat}`;
        const hero = HEROES[typeof p.hero === 'object' ? p.hero?.k : p.hero];
        const heroLabel = hero ? escapeHtml((conquest ? bannerHero(hero).name : hero.name) + (conquest ? ' · ' + battleRole(hero.key).role : '')) + ' · ' : '';
        const name = p.you ? (!p.name || p.name === 'You' ? 'You' : `${p.name} (you)`) : p.name || `Player ${seat}`;
        const state = p.state === 'connected' ? (p.ready ? 'ready · connected' : 'connected')
          : p.state === 'reconnecting' ? 'reconnecting'
          : p.state === 'offline' ? 'offline'
          : p.state === 'disconnected' ? 'disconnected'
          : 'connecting';
        const unlock = !this._customBattle && mode === 'campaign' && Number(p.unlockedLevel || 1) < Number(level || 1)
          ? ` · 🔒 unlocked through Level ${Math.max(1, Number(p.unlockedLevel) || 1)}`
          : '';
        slots.push(`
          <div class="roomslot ${p.host ? 'host' : ''} ${p.you ? 'you' : ''} state-${p.state || 'connecting'}">
            <span class="roomseat">${label}</span>
            <div class="roomslot-identity">
              <b>${escapeHtml(name)}</b>
              <small>${heroLabel}${state}${unlock}</small>
            </div>
            ${teamLabel(seat)}
            ${isHost && !p.host && p.userId && (hostSlots != null || p.state !== 'connected') ? `<span class="roomslotactions">
              ${code && p.state !== 'connected' ? `<button class="tbtn room-retry" data-user="${escapeHtml(p.userId)}">Reconnect</button>` : ''}
              <button class="tbtn room-remove" data-user="${escapeHtml(p.userId)}">Remove</button></span>` : ''}
          </div>`);
      } else {
        const configured = hostSlots?.[seat];
        const type = configured?.type || 'open';
        const editable = !conquest && isHost && hostSlots != null;
        const bot = type === 'computer';
        const side = sides?.enemy(seat) ? 'Enemy' : 'Ally';
        const siegeBot = sides && bot;
        const compact = siegeBot && editable;
        const name = paired ? (seat === 3 ? 'Waiting for opponent' : escapeHtml(bannerHero(HEROES[lineup[seat - 1].k]).name) + ' · ' + escapeHtml(difficultyDef.label) + ' bot')
          : bot ? `${siegeBot ? side + ' bot' : 'Computer'} · ${escapeHtml(conquest ? bannerName(HEROES[configured.hero]) : HEROES[configured.hero].name)}`
          : type === 'closed' ? 'Closed' : conquest ? 'Open · ' + escapeHtml(bannerHero(HEROES[lineup[seat - 1].k]).name) + ' bot' : 'Open seat';
        const role = siegeBot ? '' : levelDef.laneDuel ? 'Rival · ' : 'Ally · ';
        slots.push(`
          <div class="roomslot open slot-${type}${compact ? ' bot-editor' : ''}"${siegeBot ? ` data-side="${side}"` : ''}>
            ${compact ? `<div class="bot-side"><span>P${seat}</span><strong>${side} bot</strong></div>` : `
            <span class="roomseat">P${seat}</span>
            <div class="roomslot-identity">
              <b>${name}</b>
              ${bot ? `<small>${role}${DIFFICULTY[configured.difficulty].label}</small>` : ''}
            </div>`}
            ${editable ? `<label>Slot <select ${savingSlots ? 'disabled' : ''} data-host-slot="${seat}" aria-label="Player ${seat} slot">${option('open', 'Open', type)}${option('computer', 'Computer', type)}${option('closed', 'Closed', type)}</select></label>` : ''}
            ${bot || conquest ? teamLabel(seat) : ''}
            ${bot && editable ? `<label>Hero <select ${savingSlots ? 'disabled' : ''} data-computer-hero="${seat}" aria-label="Player ${seat} computer hero">${Object.entries(HEROES).map(([key, hero]) => option(key, escapeHtml(hero.name), configured.hero)).join('')}</select></label>
              <label>Difficulty <select ${savingSlots ? 'disabled' : ''} data-computer-diff="${seat}" aria-label="Player ${seat} computer difficulty">${Object.entries(DIFFICULTY).map(([key, value]) => option(key, value.label, configured.difficulty)).join('')}</select></label>` : ''}
          </div>`);
      }
    }
    const markup = `
      ${siege ? `<div class="scripted-opponent invasion-force"><strong>${escapeHtml(enemy)}</strong><span>Always hostile to every team</span></div>` : ''}
      ${matchLobby ? `<div class="room-roster-heading"><h3>${heading}</h3><span class="roomsettings">${paired ? filled + '/2 players' : commanders + '/' + maxPlayers + ' commanders'}</span></div>` : `
      ${self ? '<div class="roomself"><span>✓ YOU ARE IN THIS ROOM</span><b></b><small>Your seat is locked in. The host starts the game.</small></div>' : ''}
      <div class="roomlaunch ${isHost ? 'host' : 'guest'}">
        <div>
          <span class="roomeyebrow">Host's game setup${safeCode ? ` · ${safeCode}` : ''}</span>
          <b>${escapeHtml(levelDef.name.startsWith(modeCopy + ' —') ? levelDef.name : `${levelDef.name} · ${modeCopy}`)}</b>
          <span class="roomsettings">${difficultyDef.label} · ${escapeHtml(host?.name || hostFallback || 'Host')} · ${commanders}/${maxPlayers} commanders</span>
          <small>${launchCopy}</small>
        </div>
      </div>`}
      ${sideChoice}
      ${guide ? `<p class="room-side-guide" role="status">${guide}</p>` : ''}
      ${!siege && enemy ? `<div class="scripted-opponent"><span>Computer opponent</span><strong>${escapeHtml(enemy)}</strong></div>` : ''}
      <div class="roomslots">${slots.join('')}</div>`
      + (matchLobby && launchText ? `<p class="match-lobby-status" role="status">${escapeHtml(launchText)}</p>` : '');
    if (box.roomMarkup === markup) return;
    const seatControls = ['data-host-slot', 'data-computer-hero', 'data-computer-diff', 'data-host-team'];
    const focused = box.ownerDocument?.activeElement;
    const focusAttribute = box.contains?.(focused) && seatControls.find(attribute => focused.hasAttribute(attribute));
    const focusSeat = focusAttribute && Number(focused.getAttribute(focusAttribute));
    box.roomMarkup = markup;
    box.innerHTML = markup;
    for (const button of box.querySelectorAll('[data-invite-side]')) {
      button.onclick = () => this.cb.onShareOpponents?.(button.dataset.inviteSide === 'opponents');
    }
    if (focusSeat) box.querySelector(`[${focusAttribute}="${focusSeat}"]`)?.focus({ preventScroll: true });
    const selfName = box.querySelector('.roomself b');
    if (selfName) selfName.textContent = `PLAYER ${Math.max(1, Number(self.seat || 1))} · @${self.name || 'you'}`;
    for (const select of box.querySelectorAll('[data-host-slot], [data-computer-hero], [data-computer-diff], [data-host-team]')) {
      select.onchange = () => {
        const seat = Number(select.dataset.hostSlot || select.dataset.computerHero || select.dataset.computerDiff || select.dataset.hostTeam);
        const current = hostSlots[seat] || { hero: 'sniper', difficulty: 'normal' };
        const next = select.dataset.hostTeam ? { ...current, team: Number(select.value) } : select.dataset.hostSlot ? { ...current, type: select.value }
          : { ...current, [select.dataset.computerHero ? 'hero' : 'difficulty']: select.value };
        this.cb.onHostSlot?.(seat, next);
      };
    }
    for (const button of box.querySelectorAll('.room-retry')) button.onclick = () => this.cb.onRoomReconnect && this.cb.onRoomReconnect(button.dataset.user);
    for (const button of box.querySelectorAll('.room-remove')) button.onclick = () => this.cb.onRoomRemovePlayer && this.cb.onRoomRemovePlayer(button.dataset.user);
  }

  addPing(x, z) { this.pings.push({ x, z, t: 4 }); }

  hideStart() {
    this._clearBusy();
    this._matchOver = false;
    this.root.querySelector('#replay-gate')?.classList.add('hidden');
    this.root.querySelector('#overlay').classList.add('hidden');
    this.pauseOpen = false;
    if (!this.nav.inMatch) this.nav.enterMatch();
    this.root.querySelector('#shell-chrome')?.classList.add('hidden');
  }

  showPause(netMode, help = false, quests = null, customBattle = false) {
    this._soloCustomPause = !!customBattle && !netMode;
    this.root.querySelector('#screen-pause').classList.toggle('custom-solo', this._soloCustomPause);
    this.root.querySelector('#p-restart')?.classList.toggle('hidden', netMode || !!this.cb.isWorldBattle?.());
    const guide = this.root.querySelector('#p-guide');
    guide.disabled = guide.hidden = !this.cb.canToggleGuide?.();
    guide.textContent = this.guide ? 'Resume without guide' : 'Resume with guide';
    this.pauseOpen = true;
    this._showScreen(help ? 'help' : 'pause');
    const note = this.root.querySelector('#p-note');
    if (this._soloCustomPause) {
      note.textContent = this.cb.canSaveSolo?.()
        ? 'Quit to save this run on this device. Restart replaces it. Campaign rewards aren’t saved.'
        : 'This match won’t be saved when you quit.';
      return;
    }
    const questHtml = (quests || []).map((q) => {
      const it = itemInfo(q.reward);
      return `<div class="questrow ${q.claimed ? 'done' : q.done ? 'done' : ''}">${q.claimed ? '🏅' : q.done ? '✅' : '⬜'} <b>${q.name}</b> — ${q.desc}${it ? ` <span class="qreward">${it.icon} ${it.name}</span>` : ''}</div>`;
    }).join('');
    note.innerHTML = (questHtml ? `<div class="questbox"><div class="steplabel">SIDE QUESTS</div>${questHtml}</div>` : '')
      + (netMode ? '⚠️ The battle keeps running while this menu is open.' : '');
  }

  cancelPauseConfirmation() {
    if (!this._soloCustomPause || !this._confirmRun || this._confirmContext !== 'action') return false;
    this.root.querySelector('#room-confirm-cancel').click();
    this.root.querySelector('#p-restart').focus();
    return true;
  }

  hidePause() {
    this.pauseOpen = false;
    while (this.nav.inMatch && this.nav.current().name !== 'match') this.nav.back();
    this._paintScreen(this.nav.screen());
    this._syncChrome();
    this.root.querySelector('#overlay').classList.add('hidden');
  }

  // Rewards block of the end screen. Signed-in rewards arrive from the server
  // after the screen opens, so this re-renders in place via setEndRewards().
  _endRewardsHtml(extra) {
    if (!extra) return '';
    const questRows = (extra.quests || []).map((q) => {
      const it = itemInfo(q.reward);
      return `<div class="questrow ${q.done ? 'done' : ''}">${q.done ? '✅' : '⬜'} <b>${q.name}</b> — ${q.desc || ''}
        <span class="qreward">${it ? `${it.icon} ${it.name}` : ''}</span></div>`;
    }).join('');
    const quests = questRows ? `<div class="questbox"><div class="steplabel">SIDE QUESTS</div>${questRows}</div>` : '';
    if (extra.pending) return `${quests}<p class="tagline">Saving battle rewards…</p>`;
    if (extra.error) return `${quests}<p class="tagline">⚠️ ${escapeHtml(extra.error)}</p>`;
    const grants = (extra.grants || []).map((k) => itemInfo(k)).filter(Boolean);
    const full = (extra.skipped || []).filter((entry) => entry.reason === 'stash_full').length;
    return `${quests}${extra.heroName ? `<p class="tagline">⭐ <b>${escapeHtml(extra.heroName)}</b> marches on at level ${extra.level}${extra.xp ? ` · +${extra.xp} XP` : ''}${(extra.levels || []).length ? ` · LEVEL UP ${extra.levels.join(', ')}` : ''}${extra.alloy ? ` · +${extra.alloy} ${META_CURRENCY.short}` : ''}${grants.length
      ? ` — gained ${grants.map((it) => `${it.icon} <b>${it.name}</b>`).join(', ')}` : ''}.</p>` : ''}${full ? `<p class="tagline">📦 Stash full — ${full} item${full === 1 ? '' : 's'} could not be stored.</p>` : ''}`;
  }

  setEndRewards(extra) {
    const host = this.root.querySelector('#end-rewards');
    if (host) {
      host.innerHTML = this._endRewardsHtml(extra);
      if (extra?.retry && extra.error) {
        const retry = document.createElement('button'); retry.className = 'tbtn'; retry.textContent = 'Retry saving rewards';
        retry.onclick = () => { retry.disabled = true; extra.retry(); }; host.appendChild(retry);
      }
    }
    const unlock = this.root.querySelector('#end-unlock');
    const mission = this._endMission;
    if (unlock) {
      const confirmed = extra?.saved && !extra.pending && !extra.error && mission?.won && mission.mode === 'campaign'
        && Number(extra.campaignCleared) >= mission.levelId;
      unlock.classList.toggle('hidden', !confirmed);
      unlock.textContent = confirmed ? `${extra.local ? 'Saved in this browser' : 'Progress saved'} · Next front: ${levelById(mission.levelId + 1).name}` : '';
    }
  }

  _esc(value) {
    return String(value ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  }

  dailyBriefOpen() {
    const screen = this.root.querySelector('#screen-daily');
    const overlay = this.root.querySelector('#overlay');
    return this._lastScreen === 'daily'
      && !!screen && !screen.classList.contains('hidden')
      && !!overlay && !overlay.classList.contains('hidden');
  }

  showDaily(challenge, board = {}, { navigate = true } = {}) {
    if (!navigate && !this.dailyBriefOpen()) return;
    if (navigate) this._showScreen('daily');
    const hero = HEROES[challenge.hero];
    const culture = CULTURE_ARMIES[challenge.culture];
    const mods = (challenge.modifiers || []).map((id) => modifierInfo(id)).filter(Boolean);
    const brief = this.root.querySelector('#daily-brief');
    if (brief) {
      brief.innerHTML = `
        <p class="tagline">${this._esc(challenge.day)} UTC · ${this._esc(challenge.levelName || '')}</p>
        <p>${hero ? `${hero.icon} ${this._esc(hero.name)}` : ''} · ${culture ? this._esc(culture.name) : ''} · ${challenge.waves?.length || challenge.waves || 0} waves</p>
        <ul class="daily-mods">${mods.map((mod) => `<li><b>${this._esc(mod.name)}</b> — ${this._esc(mod.detail)}</li>`).join('')}</ul>
        <p class="daily-goal">Found your Keep, then hold through the final wave.</p>
        ${challenge.canSubmit && !board.staleClient && Number.isSafeInteger(challenge.guestScore)
          ? `<p class="daily-guest">Guest score ${challenge.guestScore} · ${this._esc(challenge.guestDay)} UTC</p>
             <button class="tbtn" type="button" id="daily-submit-guest">${this._signedIn ? 'Submit guest score' : 'Sign in to submit'}</button>`
          : challenge.canSubmit && !board.staleClient && !this._signedIn ? '<p class="daily-guest">Guests can play. Sign in to submit a score for verification.</p>' : ''}`;
      const submit = brief.querySelector('#daily-submit-guest');
      if (submit) submit.onclick = () => this.cb.onDailySignIn?.();
    }
    const host = this.root.querySelector('#daily-board');
    if (!host) return;
    if (board.loading) {
      host.innerHTML = '<p>Loading the board…</p>';
      return;
    }
    if (board.staleClient) {
      host.innerHTML = '<p>This client is out of date, so a score from it would not match today\'s seed.</p>';
    } else if (board.unavailable) {
      host.innerHTML = '<p>The leaderboard needs the game server. You can still play today\'s siege on this browser.</p>';
    } else if (board.error) {
      host.innerHTML = `<p>The leaderboard is not available yet (${this._esc(board.error)}). You can still play.</p>`;
    } else {
      const rows = Array.isArray(board.board) ? board.board : [];
      const mine = board.me;
      host.innerHTML = `
        <h3>Today's board</h3>
        ${rows.length ? `<table class="daily-board"><thead><tr><th>#</th><th>Commander</th><th>Score</th><th>Run</th><th>Replay</th></tr></thead><tbody>
          ${rows.map((row) => {
            const watch = /^[23456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz]{8}$/.test(row.replayId || '') ? row.replayId : '';
            return `<tr class="${row.mine ? 'mine' : ''}"><td>${row.rank}</td><td>@${this._esc(row.name)}</td><td>${row.score}</td><td>${row.waves} waves</td><td>${watch ? `<a href="/r/${watch}">Watch</a>` : ''}</td></tr>`;
          }).join('')}
        </tbody></table>` : '<p>No scores yet today. Be the first.</p>'}
        ${mine ? `<p class="${mine.rank <= 50 ? 'daily-mine-note' : 'daily-mine-note outside'}">Your rank: <b>${mine.rank}</b> · ${mine.score}${/^[23456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz]{8}$/.test(mine.replayId || '') ? ` · <a href="/r/${mine.replayId}">Watch</a>` : ''}</p>` : ''}`;
    }
  }

  setDailyStatus(text) {
    const el = this.root.querySelector('#daily-status');
    if (el) el.textContent = text;
  }

  setReplayShareNote(text) {
    const note = this.root.querySelector('#replay-share-note');
    if (!note) return;
    note.textContent = text || '';
    note.classList.toggle('hidden', !text);
  }

  showReplayGate(message) {
    this.root.querySelector('#overlay').classList.add('hidden');
    let ov = this.root.querySelector('#replay-gate');
    if (!ov) {
      ov = document.createElement('div');
      ov.id = 'replay-gate';
      ov.className = 'replay-gate';
      this.root.appendChild(ov);
    }
    ov.classList.remove('hidden');
    ov.innerHTML = `
      <div class="panel endpanel">
        <h1>REPLAY</h1>
        <p class="tagline">${this._esc(message || 'This replay could not be played.')}</p>
        <div class="endactions"><button class="startbtn" id="b-replay-home" type="button">Back to title</button></div>
      </div>`;
    ov.querySelector('#b-replay-home').onclick = () => { location.href = '/'; };
  }

  showReplayBar(state) {
    this.root.classList.add('replay-view');
    let bar = this.root.querySelector('#replaybar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'replaybar';
      bar.innerHTML = `
        <button type="button" id="replay-play">Pause</button>
        <button type="button" data-speed="0.5">½×</button>
        <button type="button" data-speed="1">1×</button>
        <button type="button" data-speed="2">2×</button>
        <button type="button" data-speed="4">4×</button>
        <button type="button" data-speed="8">8×</button>
        <input id="replay-scrub" type="range" min="0" value="0" step="1" aria-label="Replay position">
        <span id="replay-time"></span>
        <button type="button" id="replay-follow" aria-pressed="true">Follow leader</button>
        <button type="button" id="replay-seed">Play this seed</button>
        <button type="button" id="replay-exit">Exit</button>
        <p id="replay-note"></p>`;
      this.root.appendChild(bar);
      bar.querySelector('#replay-play').onclick = () => this.cb.onReplayToggle?.();
      for (const button of bar.querySelectorAll('[data-speed]')) {
        button.onclick = () => this.cb.onReplaySpeed?.(+button.dataset.speed);
      }
      const scrub = bar.querySelector('#replay-scrub');
      scrub.oninput = () => this.cb.onReplaySeek?.(Number(scrub.value));
      bar.querySelector('#replay-follow').onclick = () => this.cb.onReplayFollow?.();
      bar.querySelector('#replay-seed').onclick = () => this.cb.onReplaySeed?.();
      bar.querySelector('#replay-exit').onclick = () => this.cb.onReplayExit?.();
    }
    bar.querySelector('#watch-captain')?.remove();
    this._replayCaptain = replayCaptain(bar, state, step=>this.cb.onReplayCast?.(step));
    bar.classList.remove('hidden');
    this.setReplayBar(state);
  }

  setReplayBar(state) {
    const bar = this.root.querySelector('#replaybar');
    if (!bar || !state) return;
    this._replayCaptain?.(state);
    const play = bar.querySelector('#replay-play');
    const label = state.seeking ? '…' : state.finished ? 'Replay' : state.paused ? 'Play' : 'Pause';
    if (play.textContent !== label) play.textContent = label;
    for (const button of bar.querySelectorAll('[data-speed]')) {
      button.classList.toggle('sel', Number(button.dataset.speed) === state.speed);
    }
    const scrub = bar.querySelector('#replay-scrub');
    scrub.max = String(Math.max(1, state.frames | 0));
    if (!scrub.matches(':active')) scrub.value = String(state.step | 0);
    bar.querySelector('#replay-time').textContent = state.label || '';
    const follow = bar.querySelector('#replay-follow');
    follow.textContent = state.follow ? 'Follow leader' : 'Free camera';
    follow.setAttribute('aria-pressed', state.follow ? 'true' : 'false');
    bar.querySelector('#replay-note').textContent = state.note || '';
  }

  hideReplayBar() {
    this._replayCaptain = null;
    this.root.querySelector('#watch-captain')?.remove();
    this.root.classList.remove('replay-view');
    this.root.querySelector('#replaybar')?.classList.add('hidden');
  }

  showEnd(won, stats, threat, levelId, mode = 'campaign', best = 0, extra = null, game = null) {
    this.clearHeroLevelUp();
    this._matchOver = true;
    this._pad = null;
    this.hideMatchChrome();
    this.pauseOpen = false;
    this.root.querySelector('#pause-veil')?.classList.add('hidden');
    this.hideCoach();
    const ov = this.root.querySelector('#screen-results');
    const lv = levelById(levelId || 1);
    const survival = mode === 'survival';
    const labyrinth = mode === 'labyrinth';
    const daily = mode === 'daily';
    const standing = daily && game?.dailyResult ? game.dailyResult : null;
    const points = standing ? (extra?.dailyScore ?? dailyScore(standing)) : 0;
    const dailyLine = extra?.dailyLine || (standing ? formatDailyStanding(standing) : '');
    const rivals=mode==='battle-or-ally' && game?.castleRelations;
    const draw=rivals && !game.castleRelations.alive;
    const solo = extra?.solo;
    const next = solo?.next;
    const outposts = lv.laneTest && !lv.conquest;
    const chambers = labyrinth && game && trialProgress(game);
    const defense = lv.laneDuel ? 'rival Keep' : 'East Outpost';
    const trialLoss = solo && chambers && !won ? soloTrialLoss(game, chambers) : null;
    const review = trialLoss || (outposts ? {
      cause: { icon: '⚔️', title: won ? 'The lane is yours' : 'Your Keep fell',
        detail: won ? `Your forces destroyed the ${defense}.` : 'The enemy broke through your defenses.' },
      action: 'Escort a fresh wave of troops and upgrade your camp between attacks.',
    } : labyrinth && won ? {
      cause: { icon: '⚔️', title: 'The champion fell', detail: `You defeated ${escapeHtml(lv.boss.name)}.` },
      action: 'Take the other path at a fork to fight a different encounter.',
    } : rivals ? {cause:{title:draw?'No Keep survived':won?'Your side held the field':'Your side was defeated',detail:'This was a Battle or Ally match.',icon:'⚔️'},action:'Return to Custom Games for a rematch.'} : runReview({ won, stats, threat, mode, game }));
    const siege = game?.siegeDoctrine && siegeBriefing(game);
    const invite = extra?.customBattle && this.cb.inviteRematchRole?.(game);
    const rematch = extra?.customBattle && this.cb.canRematchSiege?.(game);
    const seat = this.cb.resultSeat?.() ?? 0;
    const bots = rematch && !game.conquest && !game.soloCastleExpansion ? botSiegeResult(game, won) : null;
    const personalBest = extra?.solo?.best;
    const survivalRecord = Number.isFinite(personalBest)
      ? ` ${extra.solo.improved ? 'New solo best' : 'Solo best'} on ${DIFFICULTY[game.diffKey].label} · Threat ${personalBest}.`
      : extra?.customBattle || extra?.seedRun ? '' : ` Best: ${best}.`;
    const harder = rematch && !game.conquest && !bots && won && ({ casual: 'normal', normal: 'brutal' })[game.diffKey];
    this._endMission = { won, mode, levelId: lv.id };
    ov.innerHTML = game?.conquest ? conquestResultsHtml(game, seat, { invite, rematch, guided: this.guide?.game === game && this.guide.opening, career: extra?.career, seedRun: extra?.seedRun }, escapeHtml) : `
      <div class="panel endpanel ${won ? 'win' : 'lose'}">
        <p class="result-map">${escapeHtml(survival ? roomMapName(lv.id, mode) : lv.name)}${bots ? ` · ${bots.mode} · ${DIFFICULTY[game.diffKey].label}` : ''}</p>
        <h1>${draw ? 'DRAW' : daily ? (won ? 'THE DAY IS HELD' : 'THE DAY IS LOST')
          : labyrinth ? (won ? 'TRIAL CLEARED' : 'TRIAL LOST')
          : survival ? `THREAT ${threat}` : won ? 'VICTORY' : 'DEFEAT'}</h1>
        <p class="tagline">${bots ? bots.outcome : outposts
          ? won ? `You destroyed the ${defense}.` : 'Your Keep fell.'
          : rivals ? review.cause.title : daily
          ? `${dailyLine}. Score <b>${points}</b>.`
          : trialLoss ? escapeHtml(trialLoss.summary)
          : labyrinth
          ? (won
            ? `You cleared the route and defeated ${escapeHtml(lv.boss.name)}.`
            : `${lv.name} claimed the whole company. The chambers keep what falls in them.`)
          : survival
          ? `Your defenses held for ${formatTime(game.time)}.${survivalRecord}`
          : lv.castleFlagship && won
          ? 'You destroyed every invasion front and defeated the Regent.'
          : won
          ? `${lv.name} is yours. Every hive is ash and their commander is defeated.`
          : `The dead took the Keep at Threat ${threat}.`}</p>
        <div id="end-rewards">${this._endRewardsHtml(extra)}</div>
        <p id="end-unlock" class="tagline hidden"></p>
        <div class="result-summary" aria-label="Battle outcome">
          ${chambers ? `
          <div><strong>${formatTime(game.time)}</strong><span>Time fought</span></div>
          <div><strong>${chambers.cleared}/${chambers.total}</strong><span>Chambers cleared</span></div>
          <div><strong>${stats.heroDeaths || 0}</strong><span>${solo ? 'Deaths' : 'Heroes fallen'}</span></div>` : bots ? `
          <div><strong>${formatTime(game.time)}</strong><span>Time fought</span></div>
          ${bots.stats.map(([label, value]) => `<div><strong>${value}</strong><span>${label}</span></div>`).join('')}` : siege ? `
          <div><strong>${formatTime(game.time)}</strong><span>Time fought</span></div>
          <div><strong>${stats.nests || 0}/${game.nests.filter(n => !n.offMap).length}</strong><span>Fronts broken</span></div>
          <div><strong>${stats.kills}</strong><span>Enemies slain</span></div>` : `
          <div><strong>${game ? game.units.filter(u => !u.hero && !u.dead && u.hp > 0).length : '—'}</strong><span>Troops standing</span></div>
          <div><strong>${stats.troopsLost ?? '—'}</strong><span>Troops lost</span></div>
          <div><strong>${stats.lost || 0}</strong><span>Structures lost</span></div>`}
        </div>
        ${solo ? soloRoutePanel(solo.progress, escapeHtml, true, game.heroKeys[0]) : ''}
        <details class="battle-report"><summary>Battle report</summary>
        ${bots ? `
          <ul class="bot-results">
            ${bots.roster.map(row => `<li>
              <span><b>${escapeHtml(row.name)}</b> · ${row.difficulty ? DIFFICULTY[row.difficulty].label + ' bot' : row.label || 'You'}
                ${row.team ? ` · Team ${row.team}` : ''}</span>
              <span>${row.status}</span>
            </li>`).join('')}
          </ul>
          <p class="tagline">Rematch keeps this lineup and randomizes starting positions.</p>` : `
        ${siege?.chosen.length ? `<p class="tagline">${siege.chosen.map(o => escapeHtml(o.name)).join(' · ')}</p>` : ''}
        <div class="howto stats">
          <div>🧟 Slain: <b>${stats.kills}</b></div>
          <div>🪙 Coins collected: <b>${stats.coins}</b></div>
          <div>${outposts ? `Target · <b>${defense}</b>` : labyrinth ? `🌀 Chambers razed: <b>${stats.nests || 0}</b>` : `🔥 Hive nests razed: <b>${stats.nests || 0}</b>`}</div>
          ${labyrinth ? `<div>☠️ ${solo ? 'Deaths ·' : 'Heroes fallen:'} <b>${stats.heroDeaths || 0}</b></div>` : `<div>🏗️ Structures raised: <b>${stats.built}</b> (includes upgrades)</div>`}
          ${labyrinth || outposts ? '' : `<div>🚩 Lane nodes taken: <b>${stats.nodes || 0}</b> (held at once: ${stats.bestHeld || 0})</div>`}
          <div>${labyrinth || outposts ? `Time · <b>${formatTime(game.time)}</b>` : daily ? `⚔️ Waves survived: <b>${standing?.waves || 0}</b>` : `☠️ Threat reached: <b>${threat}</b>`}</div>
        </div>
        <div class="runreview ${won ? 'success' : 'failure'}">
          <div class="steplabel">${won ? 'WHAT WORKED' : 'WHY THE RUN ENDED'}</div>
          <div class="reviewcause"><span>${review.cause.icon}</span><div><b>${review.cause.title}</b><small>${review.cause.detail}</small></div></div>
          <div class="reviewaction"><b>NEXT MOVE</b><span>${review.action}</span></div>
        </div>`}
        </details>
        ${extra?.customBattle && !extra.seedRun ? '<p class="tagline">Custom battle · No campaign progress or rewards.</p>' : ''}
        ${extra?.seedRun ? `<p class="tagline">${daily ? 'Practice score only. This seed run does not enter the leaderboard.' : 'Seed run. Rewards are not recorded.'}</p>` : ''}
        ${daily && !extra?.seedRun ? `<p class="tagline" id="daily-status">${extra?.dailyStatus || (extra?.dailyGuest ? 'Sign in to submit this score for verification.' : 'Checking the run…')}</p>` : ''}
        ${daily && extra?.dailyGuest && !extra?.seedRun ? `<div class="endactions"><button class="startbtn primary" id="b-daily-save" type="button">Sign in with Google</button></div>
          <form id="b-daily-email" class="email-login"><label for="daily-email">Or sign in with email</label><input id="daily-email" type="email" placeholder="you@example.com" required><button class="menubtn" type="submit">Email me a sign-in link</button></form>` : ''}
        ${invite ? '<p class="tagline">' + (invite === 'host' ? 'Reopen this invite and wait for your friends to ready up.' : 'Play again to join the host when they reopen this invite.') + '</p>' : ''}
        <div class="endactions${rematch ? ' siege-rematch' : ''}${solo ? ' solo-actions' : ''}">
          ${invite ? '<button class="startbtn primary" id="b-invite-rematch" type="button">Play again</button>' : ''}
          ${rematch ? '<button class="startbtn primary" id="b-siege-rematch" type="button">Rematch</button>' : ''}
          ${harder ? `<button class="startbtn" id="b-siege-harder" type="button">Try ${DIFFICULTY[harder].label}</button>` : ''}
          ${soloRouteActions(solo, won, rematch, escapeHtml)}
          ${!extra?.customBattle && !won && mode === 'campaign' && this.cb.canRetry?.(game) ? '<button class="startbtn" id="b-retry">Retry mission</button>' : ''}
          ${Array.isArray(game?.inputLog) ? '<button class="startbtn" id="b-share-replay" type="button">Share replay</button>' : ''}
          <button class="startbtn${solo ? '' : ' primary'}" id="b-restart">${extra?.customBattle ? 'Back' : daily ? 'Back to title' : mode === 'campaign' ? 'Back' : won ? 'Continue' : 'Try again'}</button>
        </div>
        <p id="replay-share-note" class="tagline hidden"></p>
      </div>`;
    this._showScreen('results');
    this.setEndRewards(extra);
    if (game?.conquest) {
      bindFieldReport(ov, extra?.career?.history);
      const victor = ov.querySelector('.victor');
      if (victor) {
        this._victor = this.cb.onHeroStage?.(victor, game.heroes[seat].def);
        this._victor?.play('triumph');
      }
    }
    ov.querySelector('#b-restart').onclick = () => this.cb.onRestart();
    const clear = ov.querySelector('#b-clear-career');
    if (clear) clear.onclick = () => {
      if (!window.confirm('Clear all Conquest records and badges on this device? Your solo saves will stay.')) return;
      if (clearConquestCareer()) {
        const panel = clear.closest('details');
        const message = document.createElement('p');
        message.className = 'conquest-career';
        message.setAttribute('role', 'status');
        message.textContent = 'Conquest record cleared on this device.';
        panel.replaceWith(message);
      } else this.showBanner('This browser could not clear the record.', 'bad', 4000);
    };
    const inviteFriends = ov.querySelector('#b-conquest-invite');
    if (inviteFriends) inviteFriends.onclick = () => this.cb.onConquestInvite();
    const newRivals = ov.querySelector('#b-new-rivals');
    if (newRivals) newRivals.onclick = () => this.cb.onNewRivals();
    if (next) ov.querySelector('#b-next-scenario').onclick = () => this.cb.onNextScenario?.();
    if (invite) {
      const again = ov.querySelector('#b-invite-rematch');
      again.onclick = () => {
        if (!this.cb.onInviteRematch()) return;
        again.disabled = true;
        again.textContent = invite === 'host' ? 'Opening room…' : 'Waiting for host…';
      };
    }
    if (rematch) {
      ov.querySelector('#b-siege-rematch').onclick = solo
        ? () => this.cb.onNextScenario?.('retry') : () => this.cb.onRematchSiege();
      if (harder) ov.querySelector('#b-siege-harder').onclick = () => this.cb.onRematchSiege(harder);
    }
    const retrySolo = ov.querySelector('#b-solo-retry');
    if (retrySolo) retrySolo.onclick = () => this.cb.onNextScenario?.('retry');
    const browse = ov.querySelector('#b-browse-route');
    if (browse) browse.onclick = () => this.cb.onNextScenario?.('browse');
    const save = ov.querySelector('#b-daily-save');
    if (save) save.onclick = async () => {
      save.disabled = true;
      try { await this.cb.onDailySignIn?.(); }
      finally { save.disabled = false; }
    };
    const email = ov.querySelector('#b-daily-email');
    if (email) email.onsubmit = (event) => {
      event.preventDefault();
      this.cb.onDailyEmail?.(ov.querySelector('#daily-email').value);
    };
    const share = ov.querySelector('#b-share-replay');
    if (share) share.onclick = () => this.cb.onShareReplay?.();
    const retry = ov.querySelector('#b-retry');
    if (retry) retry.onclick = () => {
      if (retry.disabled) return;
      retry.disabled = true;
      retry.textContent = 'Restarting…';
      this.cb.onRetry && this.cb.onRetry();
    };
  }

  // ---------- online lobby rendering ----------

  lobbySetMe(me) {
    this.root.querySelector('#l-me').textContent = `🪖 @${me.name}`;
    const code = this.root.querySelector('#l-mycode');
    if (code) code.textContent = me.code ? `@${me.code.toLowerCase()}` : '';
  }

  lobbyStatus(text) {
    this.root.querySelector('#l-online').textContent = text;
  }

  lobbyOnline(players) {
    const entries = players instanceof Map ? [...players.entries()] : [];
    const n = players instanceof Map ? entries.length : null;
    this.root.querySelector('#l-online').textContent = n==null ? 'Presence unavailable.' : `🟢 ${n>=100?'100+':n} online`;
    const box = this.root.querySelector('#l-players');
    const count = this.root.querySelector('#l-player-count');
    if (!box) return;
    if (count) count.textContent = n==null ? '—' : String(n);
    box.innerHTML = '';
    if (!entries.length) {
      box.textContent = n==null ? '' : 'No other commanders are visible.';
      return;
    }
    for (const [, name] of entries.sort((a, b) => a[1].localeCompare(b[1]))) {
      const row = document.createElement('div');
      row.className = 'onlineplayer';
      row.innerHTML = '<span class="onlinedot"></span><b></b>';
      row.querySelector('b').textContent = `@${name}`;
      box.appendChild(row);
    }
  }

  lobbyChatFill(msgs) {
    const log = this.root.querySelector('#l-chatlog');
    log.innerHTML = '';
    for (const m of msgs) this.lobbyChatAdd(m);
  }

  lobbyChatAdd(m) {
    const log = this.root.querySelector('#l-chatlog');
    if (!log) return;
    this._appendChatLine(log, m);
  }

  lobbyFriends(friends = []) {
    const box = this.root.querySelector('#l-friends');
    const count = this.root.querySelector('#l-friend-count');
    if (!box) return;
    this._friends = friends;
    this.root.querySelector('#social-count').textContent = String(friends.filter(f => f.status === 'accepted' && f.online).length);
    if (count) count.textContent = friends.length ? `${friends.length}` : '';
    if (!friends.length) {
      box.innerHTML = '<div class="mphint">Add players by username, then invite them to your room.</div>';
      return;
    }
    box.innerHTML = '';
    for (const f of [...friends].sort((a,b) => Number(b.online)-Number(a.online) || a.name.localeCompare(b.name))) {
      const row = document.createElement('div');
      row.className = `friendrow ${f.status}`;
      const status = f.status === 'accepted'
        ? (f.online ? 'online' : 'offline')
        : f.direction === 'incoming' ? 'request' : 'pending';
      row.innerHTML = `
        <div class="friendmeta"><b></b><small>${status}</small></div>
        <div class="friendactions"></div>`;
      row.querySelector('b').textContent = `@${f.name}`;
      const actions = row.querySelector('.friendactions');
      const makeButton = (label, title, handler) => {
        const b = document.createElement('button');
        b.className = 'tbtn';
        b.textContent = label;
        b.title = title;
        b.onclick = handler;
        actions.appendChild(b);
        return b;
      };
      if (f.status === 'pending' && f.direction === 'incoming') {
        makeButton('✓', 'Accept friend request', () => this.cb.onAcceptFriend && this.cb.onAcceptFriend(f.id));
        makeButton('✕', 'Ignore friend request', () => this.cb.onRemoveFriend && this.cb.onRemoveFriend(f.id));
      } else if (f.status === 'accepted') {
        makeButton('Party invite', 'Invite to your persistent party', () => this.cb.onInviteParty?.(f.userId)).disabled = !f.online;
        makeButton('Lobby invite', 'Invite to current battle lobby', () => this.cb.onInviteFriend?.(f.userId)).disabled = !f.online;
        makeButton('✕', 'Remove friend', () => this.cb.onRemoveFriend && this.cb.onRemoveFriend(f.id));
      } else {
        makeButton('✕', 'Cancel friend request', () => this.cb.onRemoveFriend && this.cb.onRemoveFriend(f.id));
      }
      box.appendChild(row);
    }
  }

  roomChatFill(msgs) {
    const log = this.root.querySelector('#roomchat-log');
    if (!log) return;
    log.innerHTML = '';
    for (const m of msgs || []) this.roomChatAdd(m);
  }

  roomChatAdd(m) {
    const log = this.root.querySelector('#roomchat-log');
    if (!log) return;
    this._appendChatLine(log, m, 60);
  }

  setGameChatEnabled(on) {
    this._gameChatEnabled = !!on;
    const box = this.root.querySelector('#gamechat');
    if (box) box.classList.toggle('hidden', !on);
    if (!on) this.closeGameChat();
  }

  openGameChat() {
    if (!this._gameChatEnabled) return;
    const row = this.root.querySelector('#gamechat-row');
    const input = this.root.querySelector('#gamechat-input');
    row && row.classList.remove('hidden');
    setTimeout(() => input && input.focus(), 0);
  }

  closeGameChat() {
    const row = this.root.querySelector('#gamechat-row');
    if (row) row.classList.add('hidden');
  }

  gameChatFill(msgs) {
    const log = this.root.querySelector('#gamechat-log');
    if (!log) return;
    log.innerHTML = '';
    this._seenGameChat = new Set();
    for (const m of msgs || []) this.gameChatAdd(m);
  }

  gameChatAdd(m) {
    const log = this.root.querySelector('#gamechat-log');
    if (!log) return;
    const seen = this._seenGameChat || new Set();
    const id = m.id || `${m.name}-${m.created_at}-${m.text}`;
    if (seen.has(id)) return;
    seen.add(id);
    this._seenGameChat = seen;
    this._appendChatLine(log, m, 40);
  }

  _appendChatLine(log, m, max = 60) {
    if (hiddenPlayer(chatSender(m))) return;
    const div = document.createElement('div');
    div.className = 'chatmsg';
    const when = new Date(m.created_at || Date.now());
    div.innerHTML = `<span class="chatwho"></span> <span class="chattext"></span><span class="chatwhen">${when.getHours()}:${String(when.getMinutes()).padStart(2, '0')}</span>`;
    div.querySelector('.chatwho').textContent = m.name || 'Commander';
    div.querySelector('.chattext').textContent = m.text || '';
    protectChatLine(this, div, m);
    log.appendChild(div);
    while (log.children.length > max) log.removeChild(log.firstChild);
    log.scrollTop = log.scrollHeight;
  }

  lobbyGames(games, onJoin, onWatch, myId = null) {
    const box = this.root.querySelector('#l-games');
    if (!box) return;
    if (!games.length) {
      box.innerHTML = '<div class="mphint">No public wars right now — start one and the world will see it here.</div>';
      return;
    }
    box.innerHTML = '';
    const open = games.filter((g) => g.status === 'open');
    const active = games.filter((g) => g.status === 'in_game' || g.status === 'starting');
    const renderGroup = (title, rows, activeGame = false) => {
      const heading = document.createElement('div');
      heading.className = 'gamegrouphead';
      heading.textContent = `${title} · ${rows.length}`;
      box.appendChild(heading);
      if (!rows.length) {
        const empty = document.createElement('div');
        empty.className = 'mphint gameempty';
        empty.textContent = activeGame ? 'No wars are in progress.' : 'No rooms are waiting for players.';
        box.appendChild(empty);
      }
      for (const g of rows) {
      const row = document.createElement('div');
      row.className = `gamerow ${activeGame ? 'active' : 'open'}`;
      const setup = publicRoomSetup(g);
      const diffLabel = (DIFFICULTY[setup.difficulty] || DIFFICULTY.normal).label;
      const names = (g._players || []).map((p) => `@${p.display_name || 'Commander'}`).join(', ');
      const canRejoin = activeGame && myId && g.host_id !== myId
        && (g._players || []).some((p) => p.user_id === myId);
      const incompatible = g.protocol_compatible === false;
      row.innerHTML = `
        <span class="gamestate">${incompatible ? 'UPDATE' : activeGame ? 'LIVE' : 'OPEN'}</span>
        <span class="gmain"><b class="gname"></b><small class="gplayers"></small></span>
        <span class="ginfo">${this._modeLabel(setup.mode,setup.level)} · ${escapeHtml(setup.mapName)} · ${diffLabel} · ${g.players}/${g.max_players || 4}</span>
        <button class="tbtn gjoin" ${incompatible ? 'disabled' : ''}>${incompatible ? 'Refresh required' : canRejoin ? 'Rejoin' : activeGame ? 'Watch' : 'Join'}</button>`;
      row.querySelector('.gname').textContent = `${g.host_name}'s war`;
      row.querySelector('.gplayers').textContent = incompatible
        ? 'Created by an incompatible game build'
        : (names || `@${g.host_name}`);
      if (!incompatible) row.querySelector('.gjoin').onclick = () => canRejoin || !activeGame ? onJoin(g) : onWatch(g);
      box.appendChild(row);
      }
    };
    renderGroup('Open games', open, false);
    renderGroup('In progress', active, true);
  }

  fillLore(lore, tips) {
    const lorePane = this.root.querySelector('#l-tab-lore');
    lorePane.innerHTML = lore.map(([t, body]) => `<div class="loreentry"><b>${t}</b><p>${body}</p></div>`).join('');
    const tipsPane = this.root.querySelector('#l-tab-tips');
    tipsPane.innerHTML = '<div class="howto">' + tips.map((t) => `<div>${t}</div>`).join('') + '</div>';
  }

  showInviteToast(inv, onAccept) {
    if (hiddenPlayer(inv.fromId)) return;
    if (inv.partyCode) {
      const item = this.nav.toast(`${inv.fromName} invites you to their party`, { severity:'info', ttl:30000, actions:[{label:'Join party',run:()=>onAccept?.()}] }); this._paintToasts();
      setTimeout(() => { this.nav.dismissToast(item.id); this._paintToasts(); }, 30000); return;
    }
    const mode = inv.mode === 'survival' ? 'Survival' : inv.mode === 'labyrinth' ? 'Labyrinth' : 'Campaign';
    const item = this.nav.toast(`${inv.fromName} invites you to their ${mode} war`, {
      severity: 'info',
      ttl: 30000,
      actions: [{ label: 'Join', run: () => onAccept?.() }],
    });
    this._paintToasts();
    clearTimeout(this._invT);
    this._invT = setTimeout(() => { this.nav.dismissToast(item.id); this._paintToasts(); }, 30000);
  }

  drawMinimap(game, camFocus, viewSize, p = this._p ?? 0, controlling = true) {
    this._minimapGame = game;
    const top = this.root.querySelector('#minimap-top');
    const N = game.map.size;
    if (top.width !== N) { top.width = N; top.height = N; }
    const contactsCtx = top.getContext('2d');
    let ctx = contactsCtx;
    ctx.clearRect(0, 0, N, N);

    const contactVision=fogVisionSources(game);
    const botMatch = isCastleBotMatch(game);
    // Plots: ghost outlines; built plots solid.
    for (const p of game.plots) {
      if (p.kind === 'wall' || rivalInView(game,p)) continue;
      if (!game.firstSiegePlotVisible(p)) continue;
      ctx.fillStyle = p.tier > 0 ? '#efeadb' : 'rgba(255,235,170,0.35)';
      ctx.fillRect(p.x, p.z, p.size, p.size);
    }
    for (const b of game.buildings) {
      const rival = rivalInView(game, b);
      if (rival && !visibleInFog(contactVision, b.cx, b.cz)) continue;
      ctx.fillStyle = botMatch && rival ? '#ff6256' : b.kind === 'hq' ? '#ffd75e' : b.kind === 'wall' ? '#c9b48a' : '#efeadb';
      ctx.fillRect(b.x, b.z, b.size, b.size);
    }
    ctx.fillStyle = '#ffd75e';
    for (const cn of game.coins) ctx.fillRect(cn.x - 0.6, cn.z - 0.6, 1.2, 1.2);
    // Loot you have already spotted stays on the minimap — finding a cache and
    // then losing it because a wave arrived is not interesting.
    for (const l of game.loot || []) {
      if (l.hidden) continue;
      ctx.fillStyle = '#a8e6ff';
      ctx.fillRect(l.x - 1.2, l.z - 1.2, 2.4, 2.4);
      ctx.fillStyle = '#0b0e13';
      ctx.fillRect(l.x - 0.4, l.z - 0.4, 0.8, 0.8);
    }
    for (const u of game.units) {
      if (u.hero || u.dead || u.hp <= 0) continue;
      const rival = rivalInView(game, u);
      if (rival && (hiddenByWeave(game,u) || !visibleInFog(contactVision, u.x, u.z))) continue;
      ctx.fillStyle = botMatch && rival ? '#ff6256' : '#43d17c';
      ctx.fillRect(u.x - 1, u.z - 1, 2, 2);
    }
    ctx.fillStyle = '#e6493a';
    const openingWave = new Set(game.firstSiege?.stage === 'defend' ? game.firstSiege.waveIds : []);
    for (const zb of game.zombies) if (!zb.dead && visibleInFog(contactVision, zb.x, zb.z)) {
      const marked = openingWave.has(zb.id);
      ctx.fillStyle = marked ? '#ffd75e' : '#e6493a';
      ctx.fillRect(zb.x - (marked ? 1 : 0.5), zb.z - (marked ? 1 : 0.5), marked ? 2 : 1.2, marked ? 2 : 1.2);
    }
    if (game.boss && !game.boss.dead && visibleInFog(contactVision,game.boss.x,game.boss.z)) {
      ctx.fillStyle = '#ff2d1f';
      ctx.fillRect(game.boss.x - 2.5, game.boss.z - 2.5, 5, 5);
      ctx.strokeStyle = '#ffd75e';
      ctx.strokeRect(game.boss.x - 3, game.boss.z - 3, 6, 6);
    }

    const crew=game.commanderBases ? game.commanderBases[p]?.crew : game.builders;
    if (crew && crew.hp > 0 && !crew.recover) {
      ctx.fillStyle='#ffcb70';ctx.fillRect(crew.x-1.2,crew.z-1.2,2.4,2.4);
    }
    for(const f of this._awareness?.fights || []) {
      ctx.strokeStyle='#ffb56b';ctx.lineWidth=1.3;ctx.beginPath();ctx.arc(f.x,f.z,3+(performance.now()%900)/300,0,Math.PI*2);ctx.stroke();
    }
    const seatRally=game.commanderBases ? game.commanderBases[p]?.rally : game.armyRally;
    if((game.stanceFor?.(p)??game.stance)==='rally' && seatRally){ctx.strokeStyle='#7fd4ff';ctx.lineWidth=1.3;ctx.strokeRect(seatRally.x-2,seatRally.z-2,4,4);}

    const approach = firstWaveApproach(game);
    if (approach && !game.ironRain) {
      ctx.strokeStyle = '#ffd75e';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(approach.fromX, approach.fromZ);
      ctx.lineTo(approach.x, approach.z);
      ctx.stroke();
      ctx.fillStyle = '#ffd75e';
      ctx.beginPath();
      ctx.arc(approach.x, approach.z, 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
    // Hive nests are drawn above the shroud (below) as diamonds: the hive's
    // lairs are the objective, and a commander reads them off the chart even
    // over ground the hero has not walked yet.
    const siege = game.upcomingSiege();
    const warnedHives = new Set(siege.map(({ nest }) => nest.id));
    const firstSiegeNest = game.firstSiegeStatus?.()?.nest;
    if (firstSiegeNest?.alive) warnedHives.add(firstSiegeNest.id);
    // Lane nodes: yours green, the hive's red, unclaimed amber. Contested
    // nodes pulse — this is the front line, read at a glance.
    const nodePulse = (performance.now() / 500) % 1;
    const cinderResources = game.levelId === 3 && game.mode === 'campaign';
    for (const n of game.nodes || []) {
      if (n.offMap) continue;
      // Unsurveyed ground shows that it EXISTS but not who holds it — you can
      // read a map, you cannot read it from across the planet.
      const col = !n.seen ? '#6f7b86'
        : n.owner === 'player' ? '#59ff9c' : n.owner === 'hive' ? '#ff5a4a' : '#d8c07a';
      ctx.fillStyle = col;
      if (cinderResources && n.seen && n.kind === 'ore') {
        ctx.beginPath();
        ctx.moveTo(n.x, n.z - 3);
        ctx.lineTo(n.x + 3, n.z + 2);
        ctx.lineTo(n.x - 3, n.z + 2);
        ctx.closePath();
        ctx.fill();
      } else if (cinderResources && n.seen && n.kind === 'quarry') {
        ctx.fillRect(n.x - 3, n.z, 6, 2);
        ctx.fillRect(n.x - 1.6, n.z - 2, 3.2, 2);
      } else {
        ctx.fillRect(n.x - 1.6, n.z - 1.6, 3.2, 3.2);
      }
      if (n.cap > 0.05) {
        ctx.strokeStyle = `rgba(255,255,255,${0.9 - nodePulse * 0.7})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(n.x, n.z, 2.5 + nodePulse * 6, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    // Un-founded: candidate sites blink gold. They are drawn again above the
    // shroud below, so the rings show through unexplored ground too.

    // Both views remember the same scout coverage. Rebuild the minimap mask
    // only when the shared exploration texture changes.
    const visionSources = contactVision;
    const memory = rememberFog(game, visionSources, N);
    if (!this._mmExploredCanvas || this._mmExploredCanvas.width !== N) {
      this._mmExploredCanvas = document.createElement('canvas');
      this._mmExploredCanvas.width = this._mmExploredCanvas.height = N;
      this._mmExploredCtx = this._mmExploredCanvas.getContext('2d');
      this._mmExploredPixels = this._mmExploredCtx.createImageData(N, N);
    }
    if (this._mmExploredMemory !== memory || this._mmExploredRevision !== memory.revision) {
      const pixels = this._mmExploredPixels.data;
      for (let i = 0; i < memory.tiles.length; i++) pixels[i * 4 + 3] = memory.tiles[i];
      this._mmExploredCtx.putImageData(this._mmExploredPixels, 0, 0);
      this._mmExploredMemory = memory;
      this._mmExploredRevision = memory.revision;
    }
    // Cut holes in a separate shroud, not the contacts canvas. Otherwise
    // destination-out erases the very buildings and contacts in clear sight.
    if (!this._mmShroud || this._mmShroud.width!==N) {
      this._mmShroud=document.createElement('canvas');
      this._mmShroud.width=this._mmShroud.height=N;
    }
    ctx=this._mmShroud.getContext('2d');ctx.clearRect(0,0,N,N);
    // Pre-render the explored veil once per redraw: dim the base canvas's
    // colors onto the overlay where explored, so memory reads as terrain.
    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    // Unexplored: the shroud. Lighter than the 3D fog so the lifted terrain
    // still reads as a map under it (the Black Vale and the Howling Depth
    // opened on a near-black square); explored ground steps up, vision is clear.
    ctx.fillStyle = `rgba(1, 2, 5, ${MINIMAP_SHROUD})`;
    ctx.fillRect(0, 0, N, N);
    // Explored: lift the shroud to a veil — half light, so remembered ground
    // is legible but obviously not live.
    ctx.globalCompositeOperation = 'destination-out';
    ctx.globalAlpha = 0.5;
    ctx.drawImage(this._mmExploredCanvas, 0, 0);
    ctx.globalAlpha = 1;
    // Current vision: fully clear.
    for (const source of visionSources) {
      const edge = source.radius;
      const gradient = ctx.createRadialGradient(
        source.x,
        source.z,
        Math.max(0, source.radius - FOG_BOUNDARY_FEATHER),
        source.x,
        source.z,
        edge,
      );
      gradient.addColorStop(0, 'rgba(0,0,0,0.97)');
      gradient.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(source.x, source.z, edge, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    contactsCtx.drawImage(this._mmShroud,0,0);
    ctx=contactsCtx;
    // Markers above the shroud. Each has its own SHAPE and colour family so
    // "which dot is me" is never a guess: sites are gold rings, hives are
    // violet diamonds, your hero is an outlined arrow, the camera is a white frame.
    const outline = `#${MM.outline.toString(16).padStart(6, '0')}`;
    const diamond = (x, z, r) => { ctx.beginPath(); ctx.moveTo(x, z - r); ctx.lineTo(x + r, z); ctx.lineTo(x, z + r); ctx.lineTo(x - r, z); ctx.closePath(); };
    const circle = (x, z, r) => { ctx.beginPath(); ctx.arc(x, z, r, 0, Math.PI * 2); };

    // Un-founded candidate sites blink gold above the shroud: the expedition
    // scouted the landing ground before it landed, so a founder can always see
    // which way to ride even before the hero has explored there.
    if (game.commanderBases ? game.canFound(p) : game.phase === 'found' || game.soloCastleExpansion) {
      const ph = (performance.now() / 600) % 1;
      (game.map.sites || []).forEach((s,i) => {
        if (game.commanderBases?.some(b => b.site === i) || (game.soloCastleExpansion && (i === game.site || game.expansionAt(i)?.state === 'held'))) return;
        if (game.soloCastleExpansion && game.phase === 'live') {
          ctx.fillStyle = '#ffd75e';
          circle(s.x, s.z, 1.9);
          ctx.fill();
          return;
        }
        ctx.strokeStyle = `rgba(255,215,94,${0.95 - ph * 0.55})`;
        ctx.lineWidth = 2;
        circle(s.x, s.z, 4 + ph * 6);
        ctx.stroke();
        ctx.fillStyle = `#${MM.site.toString(16).padStart(6, '0')}`;
        circle(s.x, s.z, 2.2);
        ctx.fill();
      });
    }

    // Show a walkable approach as a guide. Enemies can peel off to raid
    // captured ground, and the live path can change as defenses go up.
    let cache = this._siegeGuideCache;
    if (!cache || cache.game !== game || cache.graph !== game.laneGraph || cache.city !== game.cityGi) {
      cache = this._siegeGuideCache = { game, graph: game.laneGraph, city: game.cityGi, routes: new Map() };
    }
    for (const { nest } of siege) {
      if (!cache.routes.has(nest.gi)) {
        cache.routes.set(nest.gi, routeWaypoints(cache.graph, nodeRoute(cache.graph, nest.gi, cache.city)));
      }
      const points = cache.routes.get(nest.gi);
      if (!points.length) continue;
      ctx.strokeStyle = '#ffd75e';
      ctx.lineWidth = 1.2;
      ctx.setLineDash([2.5, 2]);
      ctx.beginPath();
      ctx.moveTo(...points[0]);
      for (const [x, z] of points.slice(1)) ctx.lineTo(x, z);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    if (game.levelId === 3 && game.phase === 'live') {
      for (const gate of (cache.gates ??= cinderGateLandmarks(game.plots))) drawCinderGate(ctx, gate, outline);
    }

    // Hive nests: living hives are violet diamonds; tonight's spawners turn
    // red inside a gold ring.
    for (const n of game.nests || []) {
      if (!n.alive) continue;
      const warned = warnedHives.has(n.id);
      const r = warned ? 3.6 : 2.8;
      diamond(n.x, n.z, r + 1.2);
      ctx.fillStyle = outline;
      ctx.fill();
      diamond(n.x, n.z, r);
      ctx.fillStyle = warned ? '#ff3c2e' : `#${MM.hive.toString(16).padStart(6, '0')}`;
      ctx.fill();
      if (warned) {
        ctx.strokeStyle = `#${MM.site.toString(16).padStart(6, '0')}`;
        ctx.lineWidth = 1.5;
        diamond(n.x, n.z, r + 3.2);
        ctx.stroke();
      }
    }

    if (game.ironRain?.prep > 0) {
      for (const { node } of (cache.openings ??= game.rotmireOpenings())) {
        ctx.fillStyle = '#ffd75e';
        ctx.strokeStyle = outline;
        ctx.lineWidth = 2.5;
        ctx.font = 'bold 5px sans-serif';
        const label = node.kind === 'quarry' ? 'Quarry' : 'Rich ore';
        ctx.strokeText(label, node.x + 4, node.z - 3);
        ctx.fillText(label, node.x + 4, node.z - 3);
      }
    }

    // Above the shroud — the things a commander can never lose track of.
    // Co-op allies share vision, so their heroes are always on the map, each
    // in their own strong colour so "where is my partner" is one glance.
    if (game.level.castleFlagship) {
      for (const o of knownSiegeOrders(game)) {
        const {x,z}=o;
        ctx.beginPath();ctx.moveTo(x,z-4.8);ctx.lineTo(x+4.8,z);ctx.lineTo(x,z+4.8);ctx.lineTo(x-4.8,z);ctx.closePath();
        ctx.fillStyle=o.kind==='miniboss'?'#f09984':'#ffdc74';ctx.fill();ctx.strokeStyle='#282317';ctx.lineWidth=1.2;ctx.stroke();
      }
    }
    const controlledHero = controlling ? game.heroes[p] : null;
    for (const u of game.units) {
      if (!u.hero || u === controlledHero || u.dead || u.hp <= 0
        || (rivalInView(game,u) && (hiddenByWeave(game,u) || !visibleInFog(contactVision,u.x,u.z)))) continue;
      circle(u.x, u.z, 3.2);
      ctx.fillStyle = outline;
      ctx.fill();
      circle(u.x, u.z, 2.2);
      ctx.fillStyle = `#${(rivalInView(game,u) ? 0xff6256 : MM.ally).toString(16).padStart(6, '0')}`;
      ctx.fill();
    }
    if (game.boss && !game.boss.dead && visibleInFog(contactVision,game.boss.x,game.boss.z)) {
      const bossPulse = (performance.now() / 700) % 1;
      ctx.fillStyle = '#ff2d1f';
      ctx.fillRect(game.boss.x - 3, game.boss.z - 3, 6, 6);
      ctx.strokeStyle = `rgba(255,215,94,${0.95 - bossPulse * 0.6})`;
      ctx.lineWidth = 2;
      circle(game.boss.x, game.boss.z, 4 + bossPulse * 10);
      ctx.stroke();
      ctx.strokeStyle = '#ffd75e';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(game.boss.x - 3.6, game.boss.z - 3.6, 7.2, 7.2);
    }

    // Pings: expanding red circles.
    for (const p of this.pings) {
      p.t -= 0.15;
      const phase = 1 - ((p.t * 2) % 1);
      ctx.strokeStyle = `rgba(255,60,50,${Math.max(0, 1 - phase)})`;
      ctx.lineWidth = 2;
      circle(p.x, p.z, 3 + phase * 9);
      ctx.stroke();
    }
    this.pings = this.pings.filter((p) => p.t > 0);

    this._minimapAlerts = [];
    if (controlling && !game.over && this._awarenessGame === game && this._awarenessSeat === p) {
      const scale = N / (top.clientWidth || N);
      for (const alert of this._awareness.alerts) {
        const { x, z, kind } = alert;
        if (!visibleInFog(contactVision, x, z)) continue;
        this._minimapAlerts.push(alert);
        if (kind === 'raid') diamond(x, z, 7 * scale);
        else circle(x, z, 5.5 * scale);
        ctx.strokeStyle = outline;
        ctx.lineWidth = 3.5 * scale;
        ctx.stroke();
        ctx.strokeStyle = kind === 'raid' ? '#86ecd9' : kind === 'hit' ? '#ff887e' : '#ffda8b';
        ctx.lineWidth = 1.75 * scale;
        ctx.stroke();
      }
    }

    if (game.conquest && !game.over) {
      drawBanners(ctx, game, p);
    }

    // The camera frame: a white outline over a dark one, so it reads as a
    // frame on light and dark charts alike — and never as another marker.
    const cx = camFocus.x - viewSize / 2, cz = camFocus.z - viewSize / 2;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 3.5;
    ctx.strokeRect(cx, cz, viewSize, viewSize);
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(cx, cz, viewSize, viewSize);
    if (controlledHero && !controlledHero.dead && controlledHero.hp > 0) {
      drawControlledHero(ctx, controlledHero, N / (top.clientWidth || N));
    }
  }
}

// "Wave 2 · Spitters · next 0:15": the wave on the field and the countdown to
// the next one (named before the first wave lands).
function waveClockText(clock) {
  const left = Math.max(0, Math.ceil(clock.seconds));
  const t = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
  const boss = clock.boss ? ' · boss' : '';
  if (clock.current > 0 && clock.currentType) return `Wave ${clock.current} · ${escapeHtml(clock.currentType.label)} · next ${t}${boss}`;
  return `Wave ${clock.number} · ${escapeHtml(clock.type.label)} · ${t}${boss}`;
}

// Gate state at a glance: how many outer kit doors stand open (green) or shut (red).
function gateStateText(game) {
  let gates = (game.plots || []).filter((p) => p.kind === 'wall' && p.gate && typeof p.gateOpen === 'boolean'
    && (game.buildings || []).some((b) => b.alive && b.plotId === p.id && b.gate));
  // Only the outer doors decide where the horde gets in.
  if (gates.some((p) => p.role === 'rampart')) gates = gates.filter((p) => p.role === 'rampart');
  if (!gates.length) return '';
  const open = gates.filter((p) => p.gateOpen).length;
  return ` · <span style="color:#3ee6d2">▲ ${open} open</span> <span style="color:#ff9a62">■ ${gates.length - open} shut</span>`;
}
