import { builderJobReason, builderStatus } from './builders.js';
import { buildCrewYard, crewYardTiles } from './crew-yard-art.js';
import { buildPlotOutline, hudRevealDistance, plotOutlineEdges } from './plot-footprints.js';
import { LiveHeroPortrait } from './live-hero-portrait.js';
import { CASTLE_OCCUPATION_RADIUS } from './castle-occupation.js';
import { scoutRide } from './castle-scout-orders.js';
import { castleBattleEvents } from './castle-battle-alerts.js';
import { raidTarget } from './castle-rival-combat.js';
import { fortificationFamily, wardLabel } from './fortification-group.js';
import { addComputerCommanders, hasRivalTeams, isCastleBotMatch, lobbySeatLimit, normalizeHostSlots } from './lobby-computers.js';
import { buildTynorSerpent, poseTynorSerpent } from './tynor-serpent-art.js';
import { relayChat } from './player-comfort.js';
import { fieldSwing, showStride } from './field-combat-art.js';
import { masteryAim } from './mastery-aim.js';
import { noteCombat } from './mastery-hud.js';
import { clearFieldMagic, seekFieldMagic, consumeFieldEvent, syncFieldMagic } from './field-magic.js';
import { syncFieldZones, clearFieldZones } from './field-zones.js';
import { guidedStart } from './guided-start.js';
import { updateFieldWaypoint } from './field-waypoint.js';
import { preparePractice, mountPractice, startsPractice } from './hero-practice.js';
import { HeroRoute } from './hero-route.js';
import { markRoute } from './route-markers.js';
import { orderPulse, orderSigil, silhouetteDistance } from './order-feedback.js';
import { createAimRibbon } from './aim-ribbon.js';
import { heroStage } from './hero-stage.js';
import { watchmen } from './briarford-watch.js';
import { compileBattlefield } from './field-warmup.js';
import { briarfordBuilding, briarfordUnit, heroTags, markRivalTag, rivalTagAt, syncBriarford } from './briarford-art.js';
import { acceptsUnitOrder, rallyAllowed } from './army-orders.js';
import { nextRivals } from './conquest-rivals.js';
import { stories as heroStories } from './hero-stories.js';
import { battleRole, conquestZoom, fieldTeam, guestPlayer, seatConquestGuests } from './briarford.js';
import { outpostName } from './outposts.js';
import { setBannerAim } from './conquest-hud.js';
import { calledPost, callGesture, HOLD_TO_CALL_MS, postAt } from './conquest-calls.js';
import { expansionRadius } from './castle-expansions.js';
import { clearTynorCues, syncTynorCues } from './tynor-visuals.js';
import { clearNightshedEffects, queueNightshedEssence, queueNightshedImpact, syncNightshedEffects } from './nightshed-visuals.js';
import { constructionTimeLeft, plotPresentationRole } from './plot-presentation.js';
import { plotUnderPointer, siteUnderPointer } from './battlefield-picking.js';
import { canShootEnemy, combinedArmsFor } from './combined-arms.js';
import { clampViewAxis } from './camera-footprint.js';
import { heroChipAllowed, heroIndicator } from './hero-indicator.js';
import {occupationHint} from './castle-capture-tutorial.js';
import {ownedGate} from './castle-gates.js';
import { bulkheadContext, buildBulkheadTile, buildBulkheadTower, buildRampartDress, buildRubble, rampWedgeGeometry } from './rampart-art.js';
import { rampartY, standingRampKey } from './rampart.js';
import { gameKit } from './wall-kit.js';
import {pondSurveyOwner} from './castle-pond-survey.js';
import {syncCaisson} from './castle-pearl-bell.js';
import {syncSaddle} from './castle-empty-saddle.js';
import {syncDescent} from './castle-ninth-descent.js';
import {syncGiant} from './castle-painted-giant.js';
import {syncViolet} from './castle-violet-stair.js';
import {syncBell} from './castle-bellwether.js';
import {syncRotary} from './castle-rotary-yard.js';
import {syncFace} from './castle-unfinished-face.js';
import {syncWing} from './castle-letterwing.js';
import {syncHearth} from './castle-harts-table.js';
import {syncJar} from './castle-rain-jar.js';
import {syncKilns} from './castle-red-kilns.js';
import {syncDial} from './castle-night-dial.js';
import {syncGrip} from './castle-last-grip.js';
import {syncAssembly} from './castle-last-assembly.js';
import {syncWick} from './castle-wick-oak.js';
import {syncPrism} from './castle-prism-shelf.js';
import {syncHeron} from './castle-heron-ferry.js';
import {syncLung} from './castle-blue-lung.js';
import {syncWhale} from './castle-lantern-whale.js';
import {syncLoom} from './castle-mourning-loom.js';
import {syncSiphon} from './castle-siphon-crown.js';
import {syncStarling} from './castle-starling-fold.js';
import {syncEmberVault} from './castle-ember-vault.js';
import {syncKeel} from './castle-hollow-keel.js';
import {syncStormglass} from './castle-stormglass.js';
import {syncLedger} from './castle-white-ledger.js';
import {syncOrchard} from './castle-amber-orchard.js';
import {syncHarp} from './castle-stormharp.js';
import {syncCut} from './castle-counterweight-cut.js';
import { updateCoastalRuins } from './castle-coastal-ruin-art.js';
import {syncMillPerimeter} from './castle-mill-perimeter.js';
import {wallHeight,deckHeight,deckPlot,wallRamp,RAMP_WIDTH} from './castle-wall-walk.js';
import {castleSideResult,castleCanAttackSeat} from './castle-relations.js';
import { botBaseLoss, isBotSiege } from './bot-siege-results.js';
import {castleClaimNotes} from './castle-claim.js';
import { WORLD_PLAY_ENABLED } from './modes.js';
import {StrategicMap,settleLocalEncounter,reserveLocalEncounter} from './strategic-map.js';
import { RoomRelay } from './room-relay.js';
import { HitFeedback, heroContactPoint } from './hit-feedback.js';
import {FriendParty,partyCode} from './friend-party.js';
import {showFriendParty} from './friend-party-ui.js';
import {visibleInFog} from './fog-of-war.js';
import {eventHearingGain, hearingGain} from './audio-distance.js';
import { CAST_AHEAD, castBarrier, castWait, isQuickCast, recheckCast } from './field-casting.js';
import { aimHint, resolveSpellAim } from './field-aim.js';
import { faultlineMarks } from './faultline-marks.js';
import { combatTarget, spellOpponents, spellManaCost } from './hero-spells.js';
import { heroAbility, heroAbilityUnlocked, abilityRequiredLevel, abilityCooldown } from './hero-abilities.js';
import { chapterLeaderStyle, chapterIdentity, chapterFounder, CHAPTER_LEADERS, leaderAvailable, leaderRecord, recruitmentAllowed } from './chapter.js';
import { QUICK_DEFAULTS, botOpening, customGameHero, coachAdvance, coachApply, coachComplete, coachPlan, coachStep, firstSiegeRecovery, freshCoach, leaderHeroKey, localRetryHeroes, normalizeQuickSetup, pauseIntent, randomizeQuickSetup, ridePointer, fittedLabel } from './first-run.js';
import { SnapshotHost, SnapshotGuest, SNAPSHOT_TICKS, snapshotsEnabled, selectSnapshotMode } from './host-snapshots.js';
import { guestCommand } from './multiplayer-command.js';
import { gateSupports } from './rampart-art-plan.js';
import { terrainOccludesHero, structuresOccludeHero, installHeroOcclusionShell } from './hero-visibility.js';
import { syncStructureSight } from './briarford-clearance.js';
// Rendering, input and orchestration — Thronefall-style direct hero control.
import * as THREE from 'three';
import { toyMat, SkyGradient, paletteShadow, paletteSkyTop } from './toy-style.js';
import { buildSiteBeacon } from './site-beacon.js';
import { environmentMaterial } from './environment-art.js';
import { buildCinderCampBeacon, buildCinderDeposit, buildCinderHive, cinderLandmarkPosition, usesCinderSiegeArt } from './cinder-siege-art.js';
import { hasAuthoredApproachArt } from './castle-approach-art.js';
import { buildColonyStreets, buildFortressBoundary } from './colony-art.js';
import { buildCinderCourtyard } from './cinder-fortress-art.js';
import { cinderGateLandmarks } from './cinder-fortress-plan.js';
import {
  PLOT_KINDS, SIM_DT, MAP_SIZE, LEVELS, levelById, isLocalCastleTrial, PAY_RADIUS, PLOT_PICK_RADIUS, THREAT, SIEGE, TOWER_PRIORITY,
  ITEMS, itemInfo, BOSS_DROPS, UNITS, TILE, TILE_INFO, LABYRINTH_LEVELS, HEROES, cultureKey,
} from './config.js';
import { setActiveCulture, activeCulture } from './cultures.js';
import { GameMap, setMapKit } from './map.js';
import { surveySite } from './plots.js';
import { Game, runScore, isCompatibleSnapshot, clearingYardsForSave } from './game.js';
import { UI } from './ui.js';
import { CastleScoreDirector, localScoreWin } from './castle-score.js';
import { AudioSys } from './audio.js';
import { loadAssets, loadMarineHero, marineHeroLoaded, reloadMarineHeroes, releaseRetiredHeroTextures, loadKitCulture, assetClone, assetPart, hasKit, kitClone, kitMaterials, kitGeometry } from './assets.js';
import { allowsSeparateWeaponRecoil, applyTwoHandArms, fieldedHeroNames, marineHeroForwardZ, marineHeroHasLod, marineHeroUsesLod, materialTextures, twoHandArmCues } from './marine-hero-art.js';
import { loadMarineKit, marineKitReady, marineForUnit, setMarineLod, MARINE_FLAGS } from './marine-assembler.js';
import { NetSession } from './net.js';
import { getSupabaseClient } from './supabase.js';
import {
  admitGuest, clearGuestReady, clearShareLocation, closeLobby, createLobby, hostStillHere, markStarted, parseShareLocation, publicShareLobby,
  randomShareCode, reapStaleSeats, releaseGuest, seatDisplayName, seatGuest, applyShareReady, shareReadySetup, shareBlockers, shareFailureCopy, shareGuestName, shareHero, shareId, shareLaunchReady, shareMessageId, shareSeatState, shareLobbyPositions,
  shareName, shareRoster, shareStartLabel, shareUrl, SHARE_DISCOVER_MS, SHARE_HEARTBEAT_MS, SHARE_LINK_FALLBACK_MS, touchLobby, touchSeatActivity, withSeatHero,
  setSeatReady, setShareOpponents, shareClientMatch, shareOpponents,
} from './share-link.js';
import { createTabSession } from './tab-session.js';
import { desyncRecovery, roomStartLabel, shareRejoinStep, withinRejoinGrace } from './lobby-reliability.js';
import { createBrowserHub, createRelayHub, createShareRelayPeer, createSupabaseHub, loadShareIceServers, packShareLink, unpackShareLink } from './share-bus.js';
import { OnlineLobby, LORE, TIPS, canRejoinRoom, roomCompatibility, isCustomGame, CLIENT_VERSION, LOBBY_PROTOCOL_VERSION } from './online.js';
import { AuthClient } from './auth.js';
import {
  applyEconomySnapshotToProfile, archiveLegacyOfflineEconomy, buyAuthoritativeItem, equipAuthoritativeItem,
  loadAuthoritativeEconomy, quarantineForAuthoritativeLoad, registerAuthoritativeCharacter,
  sellAuthoritativeItem, unequipAuthoritativeItem, buyCraftMaterial, buyCraftComponent, craftAuthoritative,
} from './economy.js';
import { clamp, lerp } from './utils.js';
import { clearRetry, consumeRetry, edgeMarker, firstWaveApproach, retryAllowed, storeRetry } from './combat-readability.js';
import { TacticalVisuals } from './tactical-visuals.js';
import { normalizeQualityChoice, probeGpuSignals, resolveGraphics, stepDownTier } from './graphics-quality.js';
import { mergeStaticMeshes } from './static-batch.js';
import { UnitImpostors, cameraFrustum, sphereVisible, combatSilhouette } from './unit-impostors.js';
import { cullInstances, rememberInstances } from './instance-cull.js';
import { mountPerfHud, perfHudWanted } from './perf-hud.js';
import { roomConnectionReadiness, roomLaunchReadiness } from './multiplayer-readiness.js';
import { hostWindowCommands, inboxForMatchStart, matchStartReady } from './multiplayer-windows.js';
import { highestUnlockedLevel, roomLevelEligibility } from './multiplayer-eligibility.js';
import { adaptiveWindowTarget, consecutiveWindowCount, hasConsecutiveWindowBuffer, rememberWindow, stallRecovery } from './multiplayer-pacing.js';
import { FrameGuard, recoverableRestore } from './runtime-guard.js';
import { buildingArtState, unitArtState, unitPose } from './art-state.js';
import { advanceAttackPose, advanceHeroLocomotion, applyHeroLegPose } from './hero-locomotion.js';
import { applyColorPipeline, createRoomEnvironment, disposePresentationMaterial, dressObject, mirrorPresentationTwin, shadowSpanFor } from './presentation.js';
import { HordeArt, buildShardGeometry, buildSkitterCorpseGeometry, buildMoundGeometry } from './horde-art.js';
import { swarmY, ladderPose } from './swarm.js';
import { NightArt } from './night-art.js';
import { buildUnitModel } from './unit-art.js';
import { animateArsenal, arsenalHeight, buildArsenalModel, hasArsenalModel } from './arsenal-art.js';
import { buildRykusTellRig, clearRykusFields, rykusChannel, rykusChannelPose, syncRykusFields, syncRykusTells } from './rykus-presentation.js';
import { rykusCarryPose, rykusRiflePose, rykusWalkPose } from './rykus-animation.js';
import { applyRykusWalk, bindRykusRig } from './rykus-rig.js';
import { buildBuildingMesh, buildCastleShutter, setGateFrameSignal } from './building-art.js';
import { MenuVignette } from './menu-vignette.js';
import { loadMeta, awardRun } from './meta.js';
import { buildMatchReport } from './match-report.js';
import { matchReplayPayload, parseSharedMatch, sharedMatchFields } from './match-session.js';
import { worldRequest, accountUpgradeRequest, dailyBoardRequest, dailyScoreRequest, matchResultRequest, matchStartRequest, replayPublishRequest, replayReadRequest } from './backend.js';
import { dropPendingMatch, queuePendingMatch, readPendingMatches, retryableMatchError } from './match-outbox.js';
import { stateHash } from './lockstep-hash.js';
import {
  PENDING_DAILY_KEY, acceptDailyBoardPaint, acceptableDay, buildDailyReplay, dailyChallenge, dailyKey, dailyScore,
  formatDailyStanding,
} from './daily.js';
import {
  buildShareReplay, leaderKey, openReplay, playReplayTo, replayIdFromLocation,
  replayProblem, replayViewer, shareReplayPath, withGuestRecording,
} from './share-replay.js';
import { discardSolo, finishSolo, localScenario, saveSolo, soloSave } from './local-scenarios.js';
import { finishConquest, noteConquestMoments } from './conquest-career.js';
import { seedLineup } from './scenario-journey.js';
import { scenarioBrief } from './custom-map-catalog.js';
import { scenarioTargets } from './scenario-orders.js';
import { persistRunTelemetry } from './run-telemetry.js';
import { loadBinds, loadFeel, saveBinds, saveFeel, resetBinds, actionFor, isHeld, keyLabel, bindKey, screenShakeLevel } from './keybinds.js';
import { applyHeroPad, padAim, readHeroPad } from './hero-pad.js';
import { rainFraming, stepAimPan, frameConquest, HeroCameraEdge } from './hero-camera.js';
import { battlefieldAllowsLock, createMatchPointerLock, edgePanDelta, trackWindowPointer } from './pointer-lock.js';
import { pointerOrder, selectionOrders, unitsInBox, plotsInBox, applySelection, quantizeOrder, castSlot, cameraAxisHeld, impactCue, SHAKE, bumpShake, stepCameraShake, armHitStop, tickHitStop, unitKind, isDoubleClick, sameKindNearby } from './combat-input.js';
import { heroKeyIntent } from './hud-commands.js';
import { CLAIM_SECONDS, KEEP_PRICE, townClaimRadius, claimState, heroOnSite, nearbyTownClaim } from './claim.js';
import {
  MMO_CLASSES, makeMmoCharacter, normalizeMmoCharacters, selectedMmoCharacter,
  addMmoCharacter, characterCamp, ensureDeployedLeader, recordMmoInstance, rewireLattice,
} from './mmo-characters.js';
import {
  FOG_DARKNESS,
  FOG_BOUNDARY_FEATHER,
  FOG_EXPLORED_VEIL,
  FOG_INNER_VEIL,
  fogVisionSources, fogBuildingSources, fogMobileSources, paintBuildingSight, rememberFog, carryFogExploration, setFogViewer,rivalInView,hiddenByWeave,
  MAX_VISION_SOURCES,
} from './fog-of-war.js';

const ZMAX = 1700;
const NET_STEP = 2;          // one lockstep command window every 2 sim ticks (~66ms)
const NET_GUEST_BUFFER_MIN = 3; // adaptive floor; ~200ms at the 15Hz window rate
const NET_REDUNDANCY = 16;      // ~1s of windows on every packet. Four was shorter than one slow frame.
const NET_SPECTATOR_BUFFER = 1024; // bounded loading backlog (~68 seconds)
const NET_HISTORY = 180;        // ~12s. A 10 FPS guest can still ask for the window it missed.
const NET_PACE_SLOW = 0.94;  // guest sim rate when the bank is running dry
const NET_PACE_FAST = 1.06;  // guest sim rate when the bank is overfull
// Scratch colours for the per-frame sky/light update (no per-frame allocs).
const _tmpColA = new THREE.Color();
// Scratch for the camera's ground-footprint measurement (see _viewGroundExtent).
const _ndc = new THREE.Vector2();
const _barViewport = new THREE.Vector2();
const _cornerRay = new THREE.Raycaster();
const _groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const _groundHit = new THREE.Vector3();
// Scratch for the off-screen hero chip's projection (see _updateHeroIndicator).
const _heroNdc = new THREE.Vector3();
const _tmpColB = new THREE.Color();
const _tmpColC = new THREE.Color();
const _tmpColD = new THREE.Color();
const _tmpColE = new THREE.Color();


// Inverted-hull ink outline for a toy-kit figure: each mesh gets a back-face
// twin pushed out along smoothed normals (so flat-shaded facets don't split).
// Returns the outline meshes so callers can hide them (stealth).
const OUTLINE_GEO = new WeakMap();
const OUTLINE_MAT = new THREE.MeshBasicMaterial({ color: 0x0e0b10, side: THREE.BackSide });
OUTLINE_MAT.onBeforeCompile = (sh) => {
  sh.vertexShader = sh.vertexShader
    .replace('#include <common>', '#include <common>\nattribute vec3 inkNormal;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += normalize(inkNormal) * 0.045;');
};
function outlineGeometry(geo) {
  let out = OUTLINE_GEO.get(geo);
  if (out) return out;
  out = geo.clone();
  out.userData.kitShared = true;
  const pos = out.attributes.position, nor = out.attributes.normal;
  const acc = new Map();
  const key = (i) => `${pos.getX(i).toFixed(3)},${pos.getY(i).toFixed(3)},${pos.getZ(i).toFixed(3)}`;
  for (let i = 0; i < pos.count; i++) {
    const k = key(i);
    const a = acc.get(k) || [0, 0, 0];
    if (nor) { a[0] += nor.getX(i); a[1] += nor.getY(i); a[2] += nor.getZ(i); }
    acc.set(k, a);
  }
  const ink = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const a = acc.get(key(i));
    const l = Math.hypot(a[0], a[1], a[2]) || 1;
    ink[i * 3] = a[0] / l; ink[i * 3 + 1] = a[1] / l || 1; ink[i * 3 + 2] = a[2] / l;
  }
  out.setAttribute('inkNormal', new THREE.BufferAttribute(ink, 3));
  OUTLINE_GEO.set(geo, out);
  return out;
}
const OUTLINE_MATS = new Map();
function outlineMaterial(color) {
  const key = color >>> 0;
  let mat = OUTLINE_MATS.get(key);
  if (mat) return mat;
  mat = new THREE.MeshBasicMaterial({ color: key, side: THREE.BackSide });
  mat.onBeforeCompile = OUTLINE_MAT.onBeforeCompile;
  OUTLINE_MATS.set(key, mat);
  return mat;
}
function addInkOutline(root, color = 0x0e0b10) {
  const meshes = [];
  root.traverse((o) => { if (o.isMesh && !o.userData.ink) meshes.push(o); });
  const outs = [];
  const mat = outlineMaterial(color);
  for (const m of meshes) {
    const o = new THREE.Mesh(outlineGeometry(m.geometry), mat);
    o.userData.ink = true;
    o.userData.keepOpacity = true;
    m.add(o);
    outs.push(o);
  }
  return outs;
}

class App {
  constructor() {
    this._bootStart = performance.now();
    this.canvas = document.getElementById('game');
    let savedChoice = null;
    try { savedChoice = localStorage.getItem('zillions_graphics_quality'); } catch { /* storage can be blocked */ }
    const queryChoice = normalizeQualityChoice(new URLSearchParams(location.search).get('quality'));
    const bootChoice = queryChoice || normalizeQualityChoice(savedChoice) || 'auto';
    const bootProbe = bootChoice === 'auto' ? probeGpuSignals() : null;
    const boot = { ...resolveGraphics(bootChoice, bootProbe), probe: bootProbe };
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: boot.preset.antialias,
      powerPreference: boot.tier === 'high' ? 'high-performance' : 'default',
    });
    // Synchronous shader diagnostic queries can stall software GPUs for seconds.
    // Keep them opt-in for authoring; production still compiles before loading ends.
    this.renderer.debug.checkShaderErrors = new URLSearchParams(location.search).has('shaderDebug');
    this.renderer.info.autoReset = false;
    this.renderer.shadowMap.enabled = boot.preset.shadows;
    // Toy art pass: crisp-edged shadows and NO tone mapping, so a picked hex
    // colour lands on screen as that colour.
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.toneMapping = THREE.NoToneMapping;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(30, 1, 0.5, 600);
    this.tacticalVisuals = new TacticalVisuals(this.renderer, this.scene, this.camera, boot);
    this.tacticalVisuals.onChange = () => {
      this._applyShadowBudget();
      this._syncMarineHeroDetail();
      this._applyPresentation();
    };
    this.tacticalVisuals.onResize = () => this.resize();
    if (perfHudWanted()) this.perfHud = mountPerfHud();
    this._frustum = new THREE.Frustum();
    this._simTickMs = 0;
    this.focus = new THREE.Vector3(MAP_SIZE / 2, 0, MAP_SIZE / 2);
    this.camDist = 42;           // high, narrow diorama camera (FOV 30)
    this.sky = new SkyGradient();
    this.camYaw = 0;
    this.menuYaw = Math.PI * 0.25;
    this.shake = 0;
    this._hitStop = 0;
    this._hitFeel = { hold: 0, gap: 0 };
    this._presentHold = false;
    this._cameraPinned = true;
    this._attackMoveArmed = false;
    this._zoneArmed = false;
    this._crewSelected = false;
    const systemMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    this.motionPreference = { reduced: false, get matches() { return systemMotion.matches || this.reduced; } };

    this.speed = 1;
    this.paused = true;        // starts paused behind the menu
    this.acc = 0;
    this.keys = new Set();
    this.mouse = { x: 0, y: 0, gx: 0, gz: 0 };
    this.lastDir = { x: 0, z: 0, s: false };
    // One control mode: move, cast, and order construction without a toggle.
    // The building panel follows the selected plot or founding flag.
    this._buildPlotId = null;
    this._buildSiteIdx = null;
    this._buildCardOpen = false;
    // RTS selection: unit ids (the hero only when shift-clicked). Drives the
    // rings, the HUD card and what a right-click orders. Presentation state;
    // the orders themselves are lockstep commands.
    this._selection = new Set();
    this._buildingSelection = new Set();
    this._selectionRings = new Map();
    this._boxDrag = null;
    this.payCoins = [];         // arcing purse-coins in flight (Thronefall build FX)
    this.projectiles = [];      // visible bullets/bolts/globs, slower than damage
    this.abilityFx = [];        // presentation-only hero ability telegraphs/shockwaves
    this.zombieAttacks = new Map();
    this.payTickT = 0;

    this.audio = new AudioSys();
    this.castleScore = new CastleScoreDirector();
    const startMenuScore = (event) => {
      if (!event.isTrusted || this.game) return;
      window.removeEventListener('click', startMenuScore, true);
      this.audio.init();
      this.audio.updateScene({ castleCue: 'preparation' });
    };
    window.addEventListener('click', startMenuScore, { capture: true });
    this.ui = new UI(document.getElementById('ui'), {
      onDoctrine: (id, choice) => this.issue({ t: 'doctrine', p: 0, id, choice }),
      onStart: (d, hero) => {
        if (this.mpRole === 'guest') return; // host launches the match
        if (this.mpRole === 'host' && this.onlineMode && this.lobby?.game && !this._launchCountdownComplete) {
          this._beginLaunchCountdown();
          return;
        }
        this._launchCountdownComplete = false;
        const mode = this.ui.selectedMode || 'campaign';
        const lineup = this._gameLineup(hero);
        if ((mode === 'battle-or-ally' || levelById(this.ui.selectedLevel).laneDuel) && !hasRivalTeams(lineup)) {
          this.ui._clearBusy(); this.ui.showBanner('Set up at least two opposing teams before starting.', '', 3500); return;
        }
        if (this.mpRole === 'host' && this._shareLobby && !this._shareLobby.started && this._shareSoloBlocked()) {
          if (!this._shareSoloConfirm) {
            this._shareSoloConfirm = true;
            this.ui.showBanner('Your friend left this lobby. Press Start again to play alone.', '', 6000);
            this._shareSig = '';
            this._renderShareHost();
            return;
          }
        }
        if (this.mpRole === 'host' && (this.peers.length || this.onlineMode || (this._shareLobby && !this._shareLobby.started))) {
          if (this._shareLobby && !this._shareLobby.started && !this._shareCanLaunch()) return;
          if (this.onlineMode && this.lobby?.game) {
            const eligibility = roomLevelEligibility(this.lobby.game);
            if (!eligibility.eligible) {
              const names = eligibility.blockers.map((p) => `@${p.name}`).join(', ');
              this.ui.onlineStatus(`🔒 Level ${eligibility.level} cannot start. ${names} ${eligibility.blockers.length === 1 ? 'has' : 'have'} not unlocked it yet.`);
              this._onRoomUpdate(this.lobby.game);
              return;
            }
            const readiness = roomLaunchReadiness(this.lobby.game, this.peers.length + 1);
            if (!readiness.ready) {
              this.ui.onlineStatus(readiness.pending
                ? `⏳ ${readiness.pending} player${readiness.pending === 1 ? '' : 's'} still connecting. START unlocks when everyone is linked.`
                : `⏳ ${readiness.waiting.length} player${readiness.waiting.length === 1 ? ' has' : 's have'} not marked Ready.`);
              this._onRoomUpdate(this.lobby.game);
              return;
            }
          }
          this._launchPrepared(d, hero, mode, this.peers.length > 0 || !!this.onlineMode);
        } else {
          this._launchPrepared(d, hero, mode, false);
        }
      },
      onCast: (slot = 0) => this.tryCast(slot),
      usingHeroPad: () => this._padActive,
      pendingSpell: () => this.pendingAbility,
      queuedSpell: () => this._earlyCast?.cmd.slot,
      onBotOpening: expected => {
        const opening = this._botOpening();
        if (!opening?.action || opening.action !== expected.action || opening.plot !== expected.plot) return;
        if (opening.action === 'view') {
          this._openPlotOrders(opening.plot);
          this._lookAt(...this.game.plotCenter(opening.plot));
          this._paintBuildCard(this.myHero());
          this.ui.focusBuildCard();
        } else if (opening.action === 'follow' || opening.action === 'push') {
          this._onSelectHero({ center: true });
          this._orderStance(opening.action === 'push' ? 'attack' : 'guard');
        }
      },
      onBuildHint: plot => {
        // The hero or crew may have moved since this button was painted.
        if (this._nearbyBuildTarget(this.myHero())?.plot !== plot) return;
        this._openPlotOrders(plot);
        this._paintBuildCard(this.myHero());
        if (this._buildCardOpen) this.ui.focusBuildCard();
      },
      onBuildOrder: (id, choice) => this._orderPlot(id, choice),
      onBuildCancel: (id) => this.issue({ t: 'unraise', p: this.myPlayer, id }),
      onBuildClose: () => {
        if (this._crewSelected) { this._controlHero(); return; }
        this._closeBuildPanel();
        this._restoreHeroSelection();
      },
      onDetailsClose: () => this._restoreHeroSelection(),
      onSelectHero: (opts) => this._onSelectHero(opts),
      onSelectUnit: (id) => this._selectUnits([id]),
      onCommandAction: (id) => this._onCommandAction(id),
      onOutpost: (site, kind) => {
        if (!this.game?.conquest || this.game.over || this.replay || this.paused || this.missionIntro
          || this._preparingBattlefield || this.mpRole === 'spectator' || !this.ui.overlayHidden()) return;
        this.issue({ t:'outpost', p:this.myPlayer, site, kind });
      },
      onFieldOrder: site => {
        if (!this.game?.conquest || this.game.over || this.replay || this.paused || this.missionIntro
          || this._preparingBattlefield || this.mpRole === 'spectator' || !this.ui.overlayHidden()) return;
        this._cancelAim();
        this._attackMoveArmed = this._rallyArmed = false;
        this.issue({ t:'fieldOrder', p:this.myPlayer, site });
      },
      onCameraLock: () => this._toggleCameraLock(),
      onDodge: () => this._dodge(),
      orderLead: () => {
        if (!this.netMode || this._snapshotGuest) return 0;
        const boundary = (NET_STEP - this.simFrame % NET_STEP) % NET_STEP;
        if (this.mpRole !== 'guest') return boundary * SIM_DT;
        // We see the caster through the guest buffer. One round trip
        // covers the flight of the observed window and our reply.
        const bank = this._windowsBuffered(12);
        const rtt = this.net?.commandRoundTripMs ?? this.netDiagnostics?.rttMs ?? 0;
        return (boundary + bank * NET_STEP) * SIM_DT + rtt / 1000;
      },
      onInspectBuilding: (id) => this._selectBuildings([id]),
      onBuildGroup: (offer) => this._orderFortificationGroup(offer),
      onToggleGate: (id, open) => this.issue({ t: 'setGate', p: this.myPlayer, id, open }),
      onReinforceDoor: (id) => this.issue({ t: 'reinforceDoor', p: this.myPlayer, id }),
      onStartCall: () => {
        this._cancelAim();
        this._attackMoveArmed = this._rallyArmed = this._zoneArmed = false;
      },
      onPost: (id, signal) => {
        const g = this.game, p = this.myPlayer;
        if (!g?.conquest || g.over || this.replay || this.paused || this.missionIntro
          || this._preparingBattlefield || this.mpRole === 'spectator' || !this.ui.overlayHidden()) return;
        const side = p >> 1;
        const site = id < 0 ? g.map.sites[id === -1 ? side : 1 - side] : g.conquest.sites[id];
        if (!site) return;
        const q = quantizeOrder(site.x, site.z);
        if (signal) {
          this.issue(id < 0 ? { t:'callKeep', p, attack:id === -2 } : {t:'callPost', p, site:id});
          return;
        }
        if (this._rallyArmed) {
          // On both Keep buttons use the approach, never the blocked center.
          if (id < 0) q.x += site.x < g.map.size / 2 ? 4 : -4;
          return this._placeRally(q);
        }
        const hero = this.myHero();
        if (!hero) return;
        const k = id === -1 ? 'move' : 'attack';
        if (id === -1) q.x += side ? -4 : 4;
        const cmd = id === -2 ? {t:'horder', p, k, ...q, rival:(1-side)*2} : {t:'horder', p, k, ...q};
        if (hero.dead) {
          // Stay at home by default. Plan a march locally without submitting
          // a command for a dead hero or touching the other player's orders.
          const hud = this.ui.banners;
          if (hud) hud.returnPlan = id === -1 || hud.returnPlan?.id === id ? null : { id, hero, cmd };
          return;
        }
        this._rallyArmed = false;
        this._cancelAim();
        this._attackMoveArmed = false;
        this._restoreHeroSelection();
        this.issue(cmd);
        this._showOrderMarker(q.x, q.z, k);
      },
      onScenarioOrder: key => {
        const game = this.game;
        if (!this._soloSession || this.netMode || this.replay || this._seedRun || this.paused
            || this._startLock || this.missionIntro || !this.ui.overlayHidden()) return;
        const target = scenarioTargets(game).find(item => item.key === key);
        if (!target) return;
        this._cancelAim();
        this._attackMoveArmed = this._rallyArmed = this._zoneArmed = false;
        this._restoreHeroSelection();
        const point = quantizeOrder(target.x, target.z);
        this.issue({ t: 'horder', p: 0, k: 'attack', ...point });
        this._showOrderMarker(point.x, point.z, 'attack');
      },
      onRideRuin: index => {
        const g = this.game, p = this.myPlayer;
        if (!g || this.paused || !this.ui.overlayHidden()) return;
        const route = scoutRide(g, p);
        if (!route || route.index !== index) return;
        const q = quantizeOrder(route.x, route.z);
        this.issue({t:'horder',p,k:'move',...q});
        this._showOrderMarker(q.x,q.z,'move');
      },
      onBuildFound: (site) => this._tryFound(site),
      isMatchLive: () => !!(this.game && !this.game.over),
      onRally: (g) => { this.audio.init(); this.issue({ t: 'rally', g, p: this.myPlayer }); },
      onBranch: (id, b) => this.issue({ t: 'raise', id, b, p: this.myPlayer }),
      onSpeed: (s) => this.setSpeed(s),
      onMute: () => { this.audio.setMuted(!this.audio.muted); this.ui.setMuteUI(this.audio.muted); },
      onSettings: (s) => this.applySettings(s),
      onQuality: () => {
        const choice = this.tacticalVisuals.toggleQuality();
        try {
          const cur = JSON.parse(localStorage.getItem('zillions_settings') || '{}');
          localStorage.setItem('zillions_settings', JSON.stringify({ ...cur, quality: choice }));
        } catch { /* storage can be blocked */ }
        this.ui.setQualityUI(choice, this.tacticalVisuals.quality);
      },
      onHost: () => this.hostGame(),
      onJoin: (code) => this.joinGame(code),
      onRetryGuestSync: () => this._retryGuestSync(),
      onHostAccept: (code) => this.pendingPeer && this.pendingPeer.acceptReply(code).catch(() => this.ui.mpStatus('❌ Bad reply code.')),
      onAddPeer: () => this._newInvite(),
      onHeroPick: (k) => this._pickHero(k),
      onPartyOpen: () => this._openFriendParty(),
      onSocialOpen: () => this._openSocial(),
      onSocialClose: () => { clearInterval(this._socialTimer); this._socialGeneration = (this._socialGeneration || 0) + 1; },
      onInviteParty: (userId) => this._inviteToParty(userId),
      onChapterSave: (draft) => this._saveChapter(draft),
      onChapterRecruit: (key) => this._recruitChapterLeader(key).catch(() => {}),
      onChapterMission: (level) => this._openCampaignSelect(level),
      onCharacterSelect: (id) => this._selectMmoCharacter(id),
      onCharacterDelete: (id) => this._deleteMmoCharacter(id),
      // The sheet edits the character object the profile owns, so persisting is
      // all that is left to do once it has changed something.
      onProfileDirty: () => this._saveProfile(),
      onMarketBuy: (character, vendorId, offerIndex) => this._marketBuy(character, vendorId, offerIndex),
      onMarketSell: (character, itemIndex) => this._marketSell(character, itemIndex),
      onAuthorityEquip: (character, itemIndex, slot) => this._authorityEquip(character, itemIndex, slot),
      onAuthorityUnequip: (character, slot) => this._authorityUnequip(character, slot),
      onAuthoritySync: (character) => this._ensureAuthoritativeEconomy(character),
      onCraftBuyMaterial: (character, materialId) => this._craftMutation(character, (current) => buyCraftMaterial(current, materialId)),
      onCraftBuyComponent: (character, componentId) => this._craftMutation(character, (current) => buyCraftComponent(current, componentId)),
      onCraftAction: (character, action, itemId, revision, details) => this._craftMutation(character, (current) => craftAuthoritative(current, action, itemId, revision, details)),
      useAuthoritativeEconomy: () => !!this.auth?.isSignedIn(),
      onLatticeRewire: (character) => this._rewireLatticeOnServer(character),
      onKeybindChange: (binds) => this.setBinds(binds),
      onFeelChange: (feel) => this.setFeel(feel),
      onKeybindReset: () => this.resetKeybinds(),
      onCharacterCreate: (draft) => this._createMmoCharacter(draft),
      onCharacterPreview: (style) => this._setCharacterPreview(style),
      onFound: (index, rideToSite) => this._tryFound(index, rideToSite),
      onExpandBase: s => this.issue({ t: 'expandBase', p: this.myPlayer, s }),
      onLocateKeep: () => this._lookAtKeep(),
      onLookAtAlly: () => this._lookAtAlly(),
      onCenterHero: () => this._centerOnHero(),
      onHeroUpgrade: (key) => this.issue({ t: 'heroUpgrade', key, p: this.myPlayer }),
      onDropFieldItem: (i, key) => this.issue({ t: 'drop', p: this.myPlayer, i, key }),
      onMoveToLoot: (id) => {
        const loot = this.game?.loot.find(item => item.id === id && !item.hidden);
        if (loot && visibleInFog(fogVisionSources(this.game), loot.x, loot.z)) this._issueWorldOrder('move', loot);
      },
      onBlessing: (i) => this.issue({ t: 'blessing', i, p: this.myPlayer }),
      onLook: (x, z) => this._lookAt(x, z),
      onMinimapOrder: (x, z, button, touch) => (!touch || (this._rallyArmed && this.game?.conquest))
        && this._issueMinimapOrder(x, z, button),
      onBuilder: (c) => this.issue({...c,p:this.myPlayer}),
      onApproveZone: () => this._armZone(),
      onUpgradeSelection: () => this._upgradeSelection(),
      onBuilderFacility: id => {
        const plot = this.game?.plots.find(candidate => candidate.id === id);
        if (!plot || !['workshop', 'hq'].includes(plot.kind) || !this.game._ownsPlot(this.myPlayer, plot)) return;
        this._clearSelection();
        this._closeBuildPanel();
        this._buildPlotId = id;
        this._buildCardOpen = true;
        this._paintBuildCard(this.myHero());
        this.ui.focusBuildCard();
      },
      onFocusEnemy: id => {
        const g = this.game;
        if (g?.castleRelations && id != null) {
          const unit = combatTarget(g, this.myHero(), id);
          if (unit && rivalInView(g, unit) && g.canFocusEnemy(this.myHero(), unit)) {
            this._cancelAim();
            this._attackMoveArmed = false;
            this._clearOrderMarker();
          }
        }
        this.issue({ t: 'focus', p: this.myPlayer, id });
      },
      onAttackEnemy: id => this._attackInspectedEnemy(id),
      onRaidKeep: (to,site) => this._raidKeep(to,site),
      onAlliance: to => this.issue({t:'diplomacy',p:this.myPlayer,to,action:'offer'}),
      onStance: (s) => s === 'rally' ? this._armRally() : this._orderStance(s),
      onRestart: () => this._restartOrReturn(),
      resultSeat: () => this.game?.conquest && this.mpRole === 'spectator' ? -1 : this.myPlayer,
      onConquestInvite: () => this._inviteFromConquest(),
      onNewRivals: () => this._rematchSiege(null, true),
      inviteRematchRole: game => game === this.game && this._canInviteRematch() ? this.mpRole : null,
      onInviteRematch: () => this._inviteRematch(),
      canRematchSiege: game => this._canRematchSiege(game),
      onRematchSiege: difficulty => this._rematchSiege(difficulty),
      isWorldBattle: () => !!this._match?.world,
      onRetry: () => this._retryMission(),
      canRetry: (game) => !this._match?.world && retryAllowed({
        netMode: !!this.netMode,
        mode: game?.mode,
        levelId: game?.levelId,
        unlocked: Math.min(LEVELS.length, Number(this.profile?.campaign || 0) + 1),
        hero: this.ui.selectedHero,
      }),
      onQuit: () => this._quitToMenu(),
      onPause: () => this.togglePauseMenu(),
      onResume: () => this.closePauseMenu(),
      canToggleGuide: () => this._canToggleGuide(),
      onToggleGuide: () => {
        if (!this.ui.pauseOpen || !this._canToggleGuide()) return;
        this._setMatchGuide(!this.ui.guide, false);
        this.closePauseMenu();
      },
      onContinue: () => this.continueGame(),
      onCampaignMap: () => this._openOverworld(),
      onWorldVisibility: visible => visible ? this._showStrategicWorld() : this.strategicMap?.hide(),
      onEnterWorld: () => this._enterLeaderWorld(),
      onLeaderEntry: () => {
        if (!this.auth?.isSignedIn()) { this._guestSession = true; this.ui.noteGuestSession(); }
        this.ui._accountAccepted = true;
      },
      onGuestPlay: () => this._playAsGuest(),
      onDailyOpen: () => this._openDaily(),
      onDailyPlay: () => this._startDaily(),
      onDailySignIn: () => this._approveGuestDaily(),
      onDailyEmail: (email) => this._approveGuestDaily(email),
      onShareReplay: () => this._shareReplay(),
      onReplayToggle: () => this.setSpeed(0),
      onReplaySpeed: (speed) => this.setSpeed(speed),
      onReplaySeek: (step) => this._seekReplay(step),
      onReplayCast: step => {
        if (!this.replay || !this.game?.conquest) return;
        this._seekReplay(step);
        if (!this.replay.follow) this._toggleReplayFollow();
        this.setSpeed(.5);
      },
      onReplayFollow: () => this._toggleReplayFollow(),
      onReplaySeed: () => this._playReplaySeed(),
      onReplayExit: () => { location.href = '/'; },
      onQuickStart: (draft) => this._quickStart(draft),
      onQuickInvite: (draft) => this._quickStart(draft, { invite: true }),
      onShareInvite: () => this._requestShareInvite(),
      onShareCreate: () => this._openShareLobby(),
      onShareLeave: () => this._leaveShareLink(),
      onShareCancelStart: () => { if (this.mpRole === 'host') this._cancelShareBegin(true); },
      onShareReady: (ready) => this._setShareReady(ready),
      onShareOpponents: opponents => this._setShareOpponents(opponents),
      onQuickRandom: () => this.ui.fillQuickSetup(randomizeQuickSetup()),
      onCoachSkip: () => this._skipCoach(),
      onCoachAction: action => this._useCoachAction(action),
      onSignIn: () => this._signIn(),
      onEmailSignIn: (email) => this._signInWithEmail(email),
      onSignOut: () => this._signOut(),
      onOfflineContinue: () => this.ui.setAccount({ ready: true, enabled: false, signedIn: false, reason: 'static', name: this.profile.name }),
      onUsername: (username) => this._claimUsername(username),
      onLobbyOpen: () => this._openLobby(),
      titleHero: () => this.profile && this._customHeroKey(),
      onHeroStage: (container, hero) => heroStage(this._getPortraitRenderer(), container, hero,
        scene => this._disposeObject3D(scene), this.audio),
      onTitleHero: key => this._rememberCustomHero(key),
      onCustomOpen: () => this._openCustomGames(),
      onCustomRefresh: () => this._openCustomGames(true),
      onCustomCreate: (options) => this.createCustomGame(options),
      onCustomJoin: (room) => this.joinOnlineGame(room),
      onCustomPlay: (map) => this.playArcadeMap(map),
      onContinueSolo: map => this._continueSolo(map),
      canSaveSolo: () => !!this._soloSession,
      onNextScenario: action => this._nextScenario(action),
      onLocalLobby: (map, slots) => this.openLocalLobby(map, slots),
      onHostSlot: (seat, slot) => this._setHostSlot(seat, slot),
      onChatSend: (text) => this._sendLobbyChat(text),
      onRoomChatSend: (text) => this._sendRoomChat(text, 'room'),
      onGameChatSend: (text) => this._sendGameChat(text),
      isLocalMessage: message => message.user_id ? message.user_id === this.lobby?.me?.id : message.sender === this.myPlayer,
      onAddFriend: (handle) => this._addFriend(handle),
      onAcceptFriend: (id) => this._acceptFriend(id),
      onRemoveFriend: (id) => this._removeFriend(id),
      onInviteFriend: (userId) => this._inviteFriend(userId),
      onCreateGame: (visibility) => this.createOnlineGame(visibility),
      onJoinCode: (code) => this.joinByCode(code),
      onLevelPick: (id) => { this._updateRoomSettings({ level: id }); this._noteShareSetup(); },
      onDifficultyPick: (difficulty) => { this._updateRoomSettings({ difficulty }); this._noteShareSetup(); },
      onModePick: (m) => this._pickSetupMode(m),
      onRoomReady: (ready) => this._setRoomReady(ready),
      onRoomLeave: () => this._leaveOnlineRoom(),
      onMatchLeave: () => this._leaveOnlineMatch(),
      onRoomReconnect: (userId) => this._retryRoomConnection(userId),
      onRoomRemovePlayer: (userId) => this._removeRoomPlayer(userId),
    });

    this._setupLights();
    this._setupParticles();
    // Horde meshes and GLB kits are the heavy title-time work. Paint the
    // shell first, then build them on the next frame. startGame also calls
    // this, so a fast Play still has meshes before the first zombie draw.
    this._setupCoins();
    this._setupBars();
    this._setupCorpses();
    this._setupInput();

    this.buildingMeshes = new Map();  // building id -> {mesh, b, spawnT}
    this.unitMeshes = new Map();
    this.plotMeshes = new Map();      // plot id -> {group, state fields}
    this.waveMarkers = [];

    // Co-op lockstep state (up to 3 players, host-sequenced star topology).
    this.myPlayer = 0;
    this.mpRole = null;
    this.net = null;
    this.peers = [];
    this.spectators = [];
    this.pendingSpectators = [];
    this.pendingPeer = null;
    this.guestHeroes = [];
    this.guestNames = [];
    this.guestCmdQueues = [];
    this.peerUserIds = [];    // online rooms: account id per peer slot, for reconnects
    this.netMode = false;
    this.outbox = [];
    this.simFrame = 0;
    this.inbox = new Map();
    this.hashes = { local: new Map() };
    this._recentWindows = []; // host: last few windows, resent for redundancy
    this._windowHistory = new Map();
    this.startExpectedGuests = 0;
    this.startReadyGuests = new Set();
    this.startBarrier = false;

    // Terrain readability: pulses + one-time warnings when a hero shoves
    // against impassable ground (lava, deep water, woods, crags).
    this.blockFx = [];
    this._blockT = 0;
    this._blockWarned = {};
    this.desynced = false;
    this.netPrimed = false;
    this.netStallT = 0;
    this.netBufferTarget = NET_GUEST_BUFFER_MIN;
    this.netDiagnostics = { route: 'peer', rttMs: 0, jitterMs: 0, bufferedBytes: 0 };
    this._missingWindow = -1;
    this._missingRequestAt = 0;
    this._frameMs = 16.7;
    this._diagUiAt = 0;
    this._cameraPinned = true;
    this._attackMoveArmed = false;
    this.slowFrameT = 0;
    this.autoQualityDropped = false;

    // Profiles & saves. Production identity comes from Supabase; localStorage is only
    // a development/offline mirror.
    this.auth = new AuthClient();
    this.authStatus = { ready: false, enabled: false, signedIn: false };
    const invite=partyCode(location.search);
    if(invite) sessionStorage.setItem('zillions-party-invite',invite);
    this._authenticatedEntryHandled = false;
    this.profile = this._loadProfile();
    this.meta = loadMeta();
    this.profile.metaCurrency = this.meta.currency;
    normalizeMmoCharacters(this.profile);
    const initialCharacter = selectedMmoCharacter(this.profile);
    this._legacyCustomHero = this.profile.lastHero === initialCharacter?.proxyHero ? null : this.profile.lastHero;
    if (initialCharacter) {
      this.ui.selectedHero = initialCharacter.proxyHero;
      this.profile.lastHero = initialCharacter.proxyHero;
    }
    this.autosaveT = 20;
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && this.game?.conquest) this._releaseBattleInput();
      if (document.hidden && this._soloSession) this._autosave(true);
    });
    window.addEventListener('beforeunload', () => {
      this._autosave(true);
      // A refresh is also an unload. Publishing close/leave here races the
      // next page: the dying page's message can arrive after the resumed
      // lobby and tell the friend the host left. A real close stops the
      // heartbeat, and that silence is what ends the room.
      this._tab?.release();
    });

    this.groanAcc = 0;
    this.deathSfxT = 0;
    this.bhitSfxT = 0;
    this.smokeT = 0;
    this.minimapT = 0;
    this.fogOfWar = null;

    this.ui.setProfile(this.profile);
    this.ui.setKeybinds(this.binds());
    this.ui.setFeel(this.feel());
    this.ui.setQualityUI(this.tacticalVisuals.choice, this.tacticalVisuals.quality);
    // Settings restore: volumes apply inside AudioSys before any sound.
    // The graphics choice lives in its own key. An older settings blob only
    // fills that key when the player has never picked a preset.
    const restored = this._restoreSettings();
    let savedQuality = null;
    try { savedQuality = localStorage.getItem('zillions_graphics_quality'); } catch { /* storage can be blocked */ }
    if (!savedQuality && restored.quality) this.tacticalVisuals.applyQuality(restored.quality);
    if (savedQuality) delete restored.quality;
    this.ui.setQualityUI(this.tacticalVisuals.choice, this.tacticalVisuals.quality);
    this.ui.setSettingsUI(restored);
    this.ui.fillHeroGrid(HEROES);
    // Living hub: connect the lobby quietly in the background so the main
    // menu shows live presence/games/chat before the player clicks PLAY.
    // Failures stay silent — solo play must never feel blocked by the lobby.
    this._hubChatLog = [];
    this._hubChatDirty = false;
    setTimeout(() => {
      if (!this.auth?.isSignedIn()) return;
      this._openLobby().then((l) => {
        if (!l || !l.connected) return;
        l.loadChat().then((rows) => {
          this._hubChatLog = rows || [];
          this.ui.hubChat(this._hubChatLog);
          this.root?.querySelector?.('#hub-panel')?.classList.remove('hidden');
        }).catch(() => {});
      }).catch(() => {});
    }, 1500);
    void getSupabaseClient().then((client) => {
      try { client.realtime?.connect?.(); } catch { /* the invite subscribe connects too */ }
    }).catch(() => {});
    this._returnCustom = sessionStorage.getItem('zillions-return-custom') === '1';
    this._bootFromLink();
    this.ui.setAccount(this.authStatus);
    this.ui.setCampaign(this.profile.campaign || 0);
    if (this.profile.lastHero && !this.ui._customBattle) this.ui.preselectHero(this.profile.lastHero);
    const save = this._loadSave();
    if (save) this.ui.setContinue(save.snap);
    this.ui.refreshSoloSaves();
    this.showLoginBackdrop();
    this._initAuth();

    window.addEventListener('resize', () => this.resize());
    this.resize();
    this.clock = new THREE.Clock();

    // Traditional menus own startup. The renderer stays parked behind an
    // opaque login/character-select shell until the player enters a world.
    this.scene.background = new THREE.Color(0x030711);
    this.scene.fog.color.setHex(0x030711);
    this.frameGuard = new FrameGuard((error) => this._handleFrameError(error));
    this.renderer.setAnimationLoop(() => this.frameGuard.run(() => this.frame()));
    this._boot = { shellMs: Math.round(performance.now() - this._bootStart) };
    window.__zillionsBoot = this._boot;
    // The coop end-to-end test reads this. It is only installed when that
    // test has pointed the page at its in-process relay.
    if (globalThis.__zillionsShareRelay || globalThis.__zillionsProbeEnabled) {
      globalThis.__zillionsProbe = () => ({
        frame: this.simFrame,
        over: !!this.game?.over, paused: !!this.paused,
        windows: this.inbox?.size || 0, bufferTarget: this.netBufferTarget,
        missingWindow: this._missingWindow, frameError: this._frameError?.message || '',
        gold: this.game ? Math.floor(this.game.gold) : null,
        role: this.mpRole,
        net: !!this.netMode,
        barrier: !!this.startBarrier,
        peers: this.peers?.length || 0,
        open: !!(this.net?.open || [...(this._shareHands?.values() || [])].some((peer) => peer.open)),
        code: this._shareCode || '',
        hash: (() => { try { return this.game && !this.startBarrier ? this._stateHash() : null; } catch { return null; } })(),
        hashLog: this._hashLog || [],
        stallMs: this.mpRole === 'guest' && this._stallSince && !this._resyncing ? Math.round(performance.now() - this._stallSince) : 0,
        resyncMs: this._resyncing ? Math.round(performance.now() - (this._resyncStarted || performance.now())) : 0,
        self: this._shareSelf || '',
        roster: this._shareLobby ? shareRoster(this._shareLobby, this._shareSelf) : [],
      });
    }
    requestAnimationFrame(() => this._ensurePresentation());
  }

  // Presentation-only. Safe to call more than once. Never touches the sim.
  _ensurePresentation() {
    if (this._presentationReady) return;
    this._presentationReady = true;
    const started = performance.now();
    this._setupZombieMeshes();
    // The title and Hall use the fantasy roster. Legacy character previews
    // request their own models on first use. Defer the siege kit until launch.
    this._boot = { ...(this._boot || {}), hordeMs: Math.round(performance.now() - started) };
    window.__zillionsBoot = this._boot;
  }

  // ---------------- title diorama ----------------
  // A real last stand still runs on the surface. The extra geometry makes it
  // read as one small battlefield on a much larger planet under siege.
  showMenuBackdrop(levelId = 1) {
    if (this.game || this.menuTerrain) return;
    const level = levelById(levelId);
    const map = new GameMap(level.seed, level.theme);
    this.menuMap = map;
    this.menuTerrain = map.buildTerrain();
    this.scene.add(this.menuTerrain);
    this._applyPresentation();
    if (!this._menuProjV) this._menuProjV = new THREE.Vector3();
    this.menuShow = new MenuVignette({
      scene: this.scene, map, horde: this.horde,
      makeUnitMesh: (u) => this._makeUnitMesh(u),
      burst: (x, y, z, o) => this.burst(x, y, z, o),
      stream: (fx, fy, fz, tx, ty, tz, o) => this.stream(fx, fy, fz, tx, ty, tz, o),
      addCorpse: (c) => { if (this.corpses.length >= 300) this.corpses.shift(); this.corpses.push(c); },
      dispose3D: (obj) => this._disposeObject3D(obj),
      light: new THREE.PointLight(0xffd39a, 0, 34, 1.8),
      dummy: new THREE.Object3D(), color: new THREE.Color(),
      project: (x, y, z) => this._menuProjV.set(x, y, z).project(this.camera),
      initialCount: Number.parseInt(localStorage.getItem('zillions-title-stands') || '0', 10) || 0,
    });
    this._buildTitleSpace();
  }

  showLoginBackdrop() {
    if (this.game || this.titleSpace) return;
    this.focus.set(MAP_SIZE / 2, 0, MAP_SIZE / 2);
    this.camera.position.set(MAP_SIZE / 2 + 22, 27, MAP_SIZE / 2 + 35);
    this.camera.lookAt(this.focus);
    this._buildTitleSpace();
  }

  _buildTitleSpace() {
    const group = new THREE.Group();
    group.name = 'planet-edge-title';
    const planet = new THREE.Mesh(
      new THREE.SphereGeometry(185, 48, 24),
      toyMat({ color: 0x101923, emissive: 0x07101d, emissiveIntensity: 0.45 }),
    );
    planet.position.set(MAP_SIZE / 2, -185, MAP_SIZE / 2 + 18);
    group.add(planet);
    const atmosphere = new THREE.Mesh(
      new THREE.SphereGeometry(187.2, 48, 24),
      new THREE.MeshBasicMaterial({ color: 0x4ca8e8, transparent: true, opacity: 0.12, side: THREE.BackSide, depthWrite: false }),
    );
    atmosphere.position.copy(planet.position);
    group.add(atmosphere);

    const starGeo = new THREE.BufferGeometry();
    const stars = new Float32Array(1100 * 3);
    for (let i = 0; i < 1100; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 170 + Math.random() * 220;
      stars[i * 3] = MAP_SIZE / 2 + Math.sin(a) * r;
      stars[i * 3 + 1] = 45 + Math.random() * 180;
      stars[i * 3 + 2] = MAP_SIZE / 2 - 80 + Math.cos(a) * r;
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(stars, 3));
    const starField = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xdbeaff, size: 0.95, transparent: true, opacity: 0.9, depthWrite: false, fog: false }));
    group.add(starField);

    // Sparse starship navigation overlays replace the old ringed moon. Keep
    // them faint: the besieged world must remain the only large celestial body.
    const constellationGeo = new THREE.BufferGeometry();
    constellationGeo.setAttribute('position', new THREE.Float32BufferAttribute([
      -92,45,-150, -78,59,-151, -78,59,-151, -61,50,-152, -61,50,-152, -45,67,-153,
       55,61,-156,  70,47,-155,  70,47,-155,  87,58,-157,  87,58,-157, 101,43,-158,
       -8,82,-162,   7,72,-161,   7,72,-161,  21,88,-163,  21,88,-163,  36,79,-162,
    ], 3));
    const constellations = new THREE.LineSegments(
      constellationGeo,
      new THREE.LineBasicMaterial({ color: 0x7799b8, transparent: true, opacity: 0.18, depthWrite: false, fog: false }),
    );
    group.add(constellations);

    // A deterministic low-resolution surface makes the orbit shot read as a
    // world at a glance. Ground combat lighting is controlled elsewhere and
    // stays deliberately dark around the troops.
    const texW = 256, texH = 128;
    const globePixels = new Uint8Array(texW * texH * 4);
    for (let y = 0; y < texH; y++) {
      const lat = (y / (texH - 1) - 0.5) * Math.PI;
      for (let x = 0; x < texW; x++) {
        const lon = (x / texW) * Math.PI * 2;
        const landNoise = Math.sin(lon * 2.15 + Math.sin(lat * 3.1) * 1.7)
          + Math.sin(lon * 4.7 - lat * 2.3) * 0.48
          + Math.cos(lon * 7.3 + lat * 5.1) * 0.2;
        const polar = Math.abs(lat) > 1.18;
        const land = landNoise > 0.48 && !polar;
        const daylight = 0.92 + 0.12 * Math.cos(lon + 0.65) * Math.cos(lat);
        const base = polar ? [214, 230, 238] : land ? [78, 148, 96] : [46, 118, 176];
        const i = (y * texW + x) * 4;
        globePixels[i] = Math.round(base[0] * daylight);
        globePixels[i + 1] = Math.round(base[1] * daylight);
        globePixels[i + 2] = Math.round(base[2] * daylight);
        globePixels[i + 3] = 255;
      }
    }
    const globeTexture = new THREE.DataTexture(globePixels, texW, texH, THREE.RGBAFormat);
    globeTexture.colorSpace = THREE.SRGBColorSpace;
    globeTexture.needsUpdate = true;
    const orbitalGlobe = new THREE.Mesh(
      new THREE.SphereGeometry(105, 48, 28),
      new THREE.MeshBasicMaterial({ map: globeTexture, color: 0xa9cfe0, fog: false }),
    );
    group.add(orbitalGlobe);
    const signalGeo = new THREE.BufferGeometry();
    const signalPoints = new Float32Array(90 * 3);
    for (let i = 0; i < 90; i++) {
      const y = 1 - (i / 89) * 2;
      const radius = Math.sqrt(1 - y * y);
      const a = i * 2.399963;
      signalPoints[i * 3] = Math.cos(a) * radius * 105.8;
      signalPoints[i * 3 + 1] = y * 105.8;
      signalPoints[i * 3 + 2] = Math.sin(a) * radius * 105.8;
    }
    signalGeo.setAttribute('position', new THREE.BufferAttribute(signalPoints, 3));
    const signals = new THREE.Points(signalGeo, new THREE.PointsMaterial({ color: 0xff9d55, size: 1.7, transparent: true, opacity: 0.72, depthWrite: false, fog: false }));
    orbitalGlobe.add(signals);
    const orbitalGlow = new THREE.Mesh(
      new THREE.SphereGeometry(108, 48, 28),
      new THREE.MeshBasicMaterial({ color: 0x8fd4ff, transparent: true, opacity: 0.55, side: THREE.BackSide, depthWrite: false, fog: false }),
    );
    group.add(orbitalGlow);

    const system = new THREE.Group();
    system.name = 'star-system';
    const planetSpecs = [
      { id: 'earth', color: 0x3c8f6b, emissive: 0x123828, radius: 8.4, x: 0, y: 0, z: 0 },
      { id: 'cinder', color: 0x6d4636, emissive: 0x24140e, radius: 4.4, x: 18, y: 11, z: -8 },
      { id: 'verge', color: 0x3c4d68, emissive: 0x121824, radius: 5.2, x: 13, y: -12, z: -2 },
      { id: 'reach', color: 0x56485f, emissive: 0x1a1520, radius: 3.6, x: -16, y: 8, z: -12 },
    ];
    const planets = planetSpecs.map((spec) => {
      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(spec.radius, 9, 7),
        toyMat({ color: spec.color, emissive: spec.emissive, emissiveIntensity: spec.id === 'earth' ? 0.45 : 0.12 }),
      );
      mesh.position.set(spec.x, spec.y, spec.z);
      if (spec.id !== 'earth') mesh.material.transparent = true, mesh.material.opacity = 0.72;
      const shell = new THREE.Mesh(
        new THREE.SphereGeometry(spec.radius * 1.08, 9, 7),
        new THREE.MeshBasicMaterial({ color: spec.id === 'earth' ? 0x8fd4ff : 0x667088, transparent: true, opacity: spec.id === 'earth' ? 0.22 : 0.08, side: THREE.BackSide, depthWrite: false, fog: false }),
      );
      mesh.add(shell);
      if (spec.id === 'earth') {
        for (let i = 0; i < 5; i++) {
          const mark = new THREE.Mesh(
            new THREE.SphereGeometry(0.45, 5, 4),
            toyMat({ color: 0xf1bf66, emissive: 0xf1bf66, emissiveIntensity: 0.8 }),
          );
          const a = i * 1.27;
          mark.position.set(Math.cos(a) * 6.2, Math.sin(a * 1.4) * 3.4, Math.sin(a) * 5.4);
          mesh.add(mark);
        }
      }
      system.add(mesh);
      return { id: spec.id, mesh };
    });
    group.add(system);
    this._systemShift = new THREE.Vector3();
    this._systemT = 0;

    const ships = new THREE.Group();
    for (let i = 0; i < 5; i++) {
      const ship = new THREE.Mesh(new THREE.BoxGeometry(5 + i * 0.7, 0.8, 1.8), new THREE.MeshBasicMaterial({ color: 0x24384d }));
      ship.position.set(MAP_SIZE / 2 + 38 + i * 13, 54 + (i % 2) * 9, MAP_SIZE / 2 - 105 - i * 7);
      ship.rotation.y = -0.35;
      ships.add(ship);
    }
    group.add(ships);

    const streakMat = new THREE.MeshBasicMaterial({ color: 0xffb45b, transparent: true, opacity: 0.7, depthWrite: false });
    const streaks = [];
    for (let i = 0; i < 4; i++) {
      const streak = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.2, 18, 6), streakMat.clone());
      streak.rotation.z = 0.48;
      streak.userData.seed = i * 1.73;
      group.add(streak); streaks.push(streak);
    }

    // Diablo-style account presence belongs only to a created MMO character.
    // Legacy named heroes remain in Custom Games and must never impersonate an
    // empty persistent roster.
    const titleCharacter = selectedMmoCharacter(this.profile);
    const heroKey = titleCharacter?.proxyHero || Object.keys(HEROES)[0];
    const heroDef = HEROES[heroKey] || HEROES[Object.keys(HEROES)[0]];
    const titleHero = new THREE.Group();
    titleHero.scale.setScalar(2.65);
    titleHero.visible = !!titleCharacter;
    group.add(titleHero);
    const heroPedestal = new THREE.Mesh(
      new THREE.CircleGeometry(3.1, 40),
      new THREE.MeshBasicMaterial({ color: heroDef.color || 0x65a9ff, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide }),
    );
    heroPedestal.visible = !!titleCharacter;
    group.add(heroPedestal);
    const heroLight = new THREE.PointLight(heroDef.color || 0x65a9ff, 2.2, 16, 1.8);
    heroLight.visible = !!titleCharacter;
    group.add(heroLight);
    group.userData = { atmosphere, limb: planet, constellations, orbitalGlobe, orbitalGlow, signals, ships, streaks, titleHero, heroPedestal, heroLight, system, planets };
    this.titleSpace = group;
    this.scene.add(group);
    this.scene.background = new THREE.Color(0x020711);
    this.scene.fog.color.setHex(0x07101b);
    this.scene.fog.density = 0.0024;
  }

  _updateTitleSpace(t) {
    if (!this.titleSpace) return;
    const { atmosphere, limb, constellations, orbitalGlobe, orbitalGlow, signals, ships, streaks, titleHero, heroPedestal, heroLight, system, planets } = this.titleSpace.userData;
    const systemView = this._systemViewActive();
    const selected = this.profile?.mmoCharacters?.find(c => c.id === this.profile.mmoCharacterId);
    const showTitleCharacter = !!selected && !systemView;
    if (showTitleCharacter) {
      const key=selected.proxyHero||'scott';
      const signature=JSON.stringify([selected.id,key,selected.chapterLeader,selected.classKey,selected.raceKey,selected.appearance,selected.customization,selected.equipment,this._appearanceRevision]);
      if (titleHero.userData.signature!==signature) {
        const old=titleHero.userData.body;
        if(old){titleHero.remove(old);this._disposeObject3D(old);}
        const resolved=this._heroBody({hero:true,key,def:HEROES[key]||HEROES.scott,characterStyle:characterCamp(selected,[]).characterStyle});
        titleHero.add(resolved.node);titleHero.userData.body=resolved.node;
        titleHero.userData.heroArt=resolved.kind;titleHero.userData.signature=signature;
        heroPedestal.material.color.setHex(HEROES[key]?.color||0x65a9ff);
        heroLight.color.copy(heroPedestal.material.color);
      }
    }
    titleHero.visible = showTitleCharacter;
    heroPedestal.visible = showTitleCharacter;
    heroLight.visible = showTitleCharacter;
    if (limb) limb.visible = !systemView;
    atmosphere.visible = !systemView;
    orbitalGlobe.visible = !systemView;
    orbitalGlow.visible = !systemView;
    if (system) system.visible = systemView;
    if (systemView) this._easeSystem(t, system, planets);
    atmosphere.material.opacity = 0.1 + Math.sin(t * 0.35) * 0.025;
    const cameraLocal = (x, y, z) => new THREE.Vector3(x, y, z).applyQuaternion(this.camera.quaternion).add(this.camera.position);
    constellations.position.copy(cameraLocal(0, 0, 0));
    constellations.quaternion.copy(this.camera.quaternion);
    orbitalGlobe.position.copy(cameraLocal(18, -36, -210));
    orbitalGlow.position.copy(orbitalGlobe.position);
    orbitalGlobe.rotation.y = t * 0.025;
    if (this._loadingZoom) {
      this._loadZoom = Math.min(0.22, (this._loadZoom || 0) + 0.008);
      orbitalGlobe.scale.setScalar(1 + this._loadZoom);
    } else if (this._loadZoom) {
      this._loadZoom = 0;
      orbitalGlobe.scale.setScalar(1);
    }
    signals.material.opacity = 0.55 + Math.sin(t * 2.1) * 0.18;
    const heroPos = cameraLocal(7.8, -4.5, -18);
    titleHero.position.copy(heroPos);
    titleHero.quaternion.copy(this.camera.quaternion);
    // The marine template already faces +Z (marineHeroFacingYaw), like every
    // other hero body, so one display yaw suits all of them.
    titleHero.rotateY(-.28);
    const body = titleHero.userData.body;
    if (body) {
      body.position.y = Math.sin(t * 1.5) * 0.025;
      body.rotation.z = Math.sin(t * 0.65) * 0.015;
    }
    heroPedestal.position.copy(cameraLocal(7.8, -5.05, -18));
    heroPedestal.quaternion.copy(this.camera.quaternion);
    heroLight.position.copy(cameraLocal(5.6, -1.3, -15));
    ships.position.x = Math.sin(t * 0.08) * 3;
    for (let i = 0; i < streaks.length; i++) {
      const s = streaks[i];
      const p = (t * (0.07 + i * 0.008) + s.userData.seed) % 1;
      s.position.set(MAP_SIZE / 2 - 55 + i * 34 + p * 22, 78 - p * 72, MAP_SIZE / 2 - 82 + i * 5);
      s.material.opacity = Math.sin(p * Math.PI) * 0.75;
    }
    if (systemView) this._layoutSystemMarkers();
  }

  _systemViewActive() {
    if (this.game || !this.titleSpace) return false;
    const screen = this.ui?.root?.querySelector?.('#screen-overworld');
    const overlay = this.ui?.root?.querySelector?.('#overlay');
    return !!screen && !screen.classList.contains('hidden') && !!overlay && !overlay.classList.contains('hidden');
  }

  _easeSystem(t, system, planets) {
    const dt = Math.min(0.05, Math.max(0, t - (this._systemT || t)));
    this._systemT = t;
    const id = this.ui?._focusedPlanet || 'earth';
    const body = planets.find((planet) => planet.id === id) || planets[0];
    if (!this._systemShift) this._systemShift = new THREE.Vector3();
    const goal = body.mesh.position.clone().multiplyScalar(-1);
    this._systemShift.lerp(goal, 1 - Math.exp(-dt * 3.4));
    const cameraLocal = (x, y, z) => new THREE.Vector3(x, y, z).applyQuaternion(this.camera.quaternion).add(this.camera.position);
    const anchor = window.innerWidth <= 760 ? cameraLocal(0, 10, -105) : cameraLocal(-18, -1, -76);
    const shift = this._systemShift.clone().applyQuaternion(this.camera.quaternion);
    system.position.copy(anchor).add(shift);
    system.quaternion.copy(this.camera.quaternion);
    for (const planet of planets) planet.mesh.rotation.y = t * (planet.id === 'earth' ? 0.12 : 0.05);
  }

  _layoutSystemMarkers() {
    const planets = this.titleSpace?.userData?.planets;
    const system = this.titleSpace?.userData?.system;
    if (!planets || !system || !this.ui?.root) return;
    system.updateMatrixWorld(true);
    const width = window.innerWidth;
    const height = window.innerHeight;
    const point = this._menuProjV || new THREE.Vector3();
    this._menuProjV = point;
    const project = (object) => {
      object.getWorldPosition(point);
      point.project(this.camera);
      return { x: (point.x * 0.5 + 0.5) * width, y: (-point.y * 0.5 + 0.5) * height };
    };
    const spanOf = (planet, at) => {
      const radius = planet.mesh.geometry.parameters.radius;
      const edge = system.localToWorld(planet.mesh.position.clone().add(new THREE.Vector3(radius, 0, 0)));
      edge.project(this.camera);
      return Math.max(72, Math.min(320, Math.abs((edge.x * 0.5 + 0.5) * width - at.x) * 2));
    };
    for (const planet of planets) {
      const label = this.ui.root.querySelector(`#system-labels [data-planet="${planet.id}"]`);
      if (!label) continue;
      const at = project(planet.mesh);
      const span = spanOf(planet, at);
      label.style.left = `${at.x}px`;
      label.style.top = `${at.y + span * 0.58}px`;
    }
    const earth = planets.find((planet) => planet.id === 'earth');
    const map = this.ui.root.querySelector('#chapter-map');
    if (!earth || !map || map.classList.contains('hidden')) return;
    const at = project(earth.mesh);
    const span = spanOf(earth, at);
    map.style.left = `${at.x - span / 2}px`;
    map.style.top = `${at.y - span / 2}px`;
    map.style.width = `${span}px`;
    map.style.height = `${span}px`;
  }

  _clearMenuBackdrop() {
    if (this.menuShow) { this.menuShow.dispose(); this.menuShow = null; }
    if (this.menuTerrain) { this.scene.remove(this.menuTerrain); this._disposeObject3D(this.menuTerrain); this.menuTerrain = null; }
    if (this.titleSpace) { this.scene.remove(this.titleSpace); this._disposeObject3D(this.titleSpace); this.titleSpace = null; }
    this.menuMap = null;
  }

  // ---------------- mission select ----------------
  // "Enter World" opens the campaign mission select for the selected
  // character. The game is a siege game: every run starts from here.
  _openCampaignSelect(level = null) {
    if (this.game) return;
    if (this.auth?.isSignedIn() && !selectedMmoCharacter(this.profile)) {
      this.ui.showCharacterCreator();
      return;
    }
    this.ui.showSetup({ mode: 'campaign', level });
  }

  _setCharacterPreview(style) {
    const canvas = document.getElementById(style.canvasId || 'creator-preview-canvas');
    if (!canvas) return;
    this.characterPreviews ||= new Map();
    let p = this.characterPreviews.get(canvas.id);
    if (p && p.canvas !== canvas) { this._disposeObject3D(p.model); p = null; }
    if (!p) {
      const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(32,1,.05,30);
      scene.add(new THREE.HemisphereLight(0xf1f6ff,0x303443,1.6));
      const key = new THREE.DirectionalLight(0xffecd1,2.1);key.position.set(3,4,4);scene.add(key);
      const rim = new THREE.DirectionalLight(0xa4d8ff,1.3);rim.position.set(-3,2,-2);scene.add(rim);
      p = {canvas,scene,camera,model:null};
      this.characterPreviews.set(canvas.id,p);
    }
    // Setters often run for hidden screens during auth hydration. No model
    // allocation or GPU context until a player actually sees this preview.
    p.style=style;
    p.signature=JSON.stringify(style);
  }

  _refreshPreviewModel(p) {
    const style=p.style, key=style.proxyHero || 'scott';
    const characterStyle = style.matchPick
      ? null
      : chapterLeaderStyle(style) ? null : style;
    if (characterStyle && !marineKitReady() && !this._previewKitRequest) {
      this._previewKitRequest = loadMarineKit().then(ok=>{if(ok) this._appearanceRevision=(this._appearanceRevision||0)+1;}).catch(()=>{});
    }
    const {kind,node}=this._heroBody({hero:true,key,def:HEROES[key]||HEROES.scott,characterStyle});
    if (p.model) {p.scene.remove(p.model);this._disposeObject3D(p.model);}
    const bounds=new THREE.Box3().setFromObject(node),sz=bounds.getSize(new THREE.Vector3());
    const center=bounds.getCenter(new THREE.Vector3());
    const fit=1.65/Math.max(sz.y,sz.x*.82,sz.z*.82,.01);
    node.scale.multiplyScalar(fit);
    node.position.set(-center.x*fit,-bounds.min.y*fit,-center.z*fit);
    p.model=node;p.kind=kind;p.key=key;p.scene.add(node);
    // Orbit the camera instead of rotating/translating the object's origin.
    const yaw=.45;
    const midY=Math.max(.3,sz.y*fit*.5);
    p.camera.position.set(Math.sin(yaw)*3.6,midY+.30,Math.cos(yaw)*3.6);
    p.camera.lookAt(0,midY,0);
  }

  _renderCharacterPreview() {
    // The title launcher briefly mounts the custom browser underneath
    // deployment. Its hidden selection belongs to the siege roster.
    if (this._loadingZoom || this._preparingBattlefield || this._startLock) return;
    for (const [id,p] of this.characterPreviews || []) {
      if (!p.canvas.isConnected) {this._disposeObject3D(p.model);this.characterPreviews.delete(id);continue;}
      // Character cards live in the menus. Never force a layout pass on
      // every battlefield frame just to discover they are all hidden.
      if (this.game?.conquest && this.ui.overlayHidden()) continue;
      if (!p.canvas.getClientRects().length || !p.canvas.clientWidth || !p.canvas.clientHeight) continue;
      const w=p.canvas.clientWidth,h=p.canvas.clientHeight;
      const version=p.signature+'|'+(this._appearanceRevision||0);
      if (version===p.version && w===p.w && h===p.h) continue;
      if (version!==p.version) this._refreshPreviewModel(p);
      p.version=version;p.w=w;p.h=h;
      // A single renderer stamps stills into visible 2D canvases on changes.
      // No GL context per route, per hero card or per idle frame.
      const renderer = this._getPortraitRenderer();
      if (!renderer) return;
      p.renderer=renderer;
      const pixelRatio=Math.min(devicePixelRatio||1,1.5);
      renderer.setPixelRatio(pixelRatio);renderer.setSize(w,h,false);
      p.camera.aspect=w/h;p.camera.updateProjectionMatrix();
      renderer.render(p.scene,p.camera);
      p.canvas.width=renderer.domElement.width;p.canvas.height=renderer.domElement.height;
      p.canvas.getContext('2d').drawImage(renderer.domElement,0,0);
    }
  }

  _getPortraitRenderer() {
    if (this._portraitRendererFailed) return null;
    try {
      return this._portraitRenderer ||= new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      this._portraitRendererFailed = true;
      return null;
    }
  }

  _renderBattlePortrait() {
    const hero = !this.replay && this.mpRole !== 'spectator' ? this.myHero() : null;
    this._portraitMotion ||= window.matchMedia('(prefers-reduced-motion: reduce)');
    const field = !!this.game?.conquest;
    const painted = field && (this.tacticalVisuals.quality !== 'high' || this.motionPreference.matches);
    if (!hero || this._portraitMotion.matches || this.game?.over || painted) {
      if (this._battlePortrait?.hero) this._battlePortrait.clear();
      return;
    }
    if (document.hidden) return;
    // Keep the model resident across revives. While the hero is down
    // the original painting and respawn clock carry the HUD.
    if (field && hero.dead) {
      this._battlePortrait?.canvas.classList.remove('portrait-live');
      return;
    }
    if (!this._battlePortrait) {
      const canvas = this.ui.root.querySelector('#a-face .hud-portrait-canvas');
      if (!canvas) return;
      this._battlePortrait = new LiveHeroPortrait(canvas, {
        makeModel: unit => this.game?.conquest ? briarfordUnit(unit, false) : this._heroBody(unit),
        disposeModel: (model) => this._disposeObject3D(model),
        renderer: () => this._getPortraitRenderer(),
      });
    }
    this._battlePortrait.render(hero, {
      now: performance.now(),
      revision: this._appearanceRevision,
      paused: this.paused || !this.ui.overlayHidden(),
    });
  }

  // ---------------- match tickets ----------------
  // A signed-in match starts with a server ticket (api/match-start.js). It
  // carries the match seed every peer runs, the room the match is credited
  // to, and makes the end-of-match report single use. Signed-out play needs
  // no ticket and keeps the fixed seed it always had.
  _isCustomBattle() { return this.lobby?.game ? isCustomGame(this.lobby.game) : !!this.ui._customBattle; }

  async _requestMatchTicket({ levelId, mode, difficulty, roomId = null, joinToken = null, manualCoop = false, hero = null, encounter = null }) {
    if (this._isCustomBattle() || !this.auth?.isSignedIn() || this.mpRole === 'spectator') return null;
    if (isLocalCastleTrial(levelId) || levelById(levelId)?.localOnly) return null;
    const character = selectedMmoCharacter(this.profile);
    if (!character) return null;
    try {
      return await matchStartRequest({
        characterId: character.id, levelId, mode, difficulty, roomId, joinToken,
        ...((encounter || (this._worldEncounter?.characterId === character.id && this._worldEncounter.level === levelId && mode === 'campaign' && this._worldEncounter.id)) ? {worldEncounter:encounter||this._worldEncounter.id} : {}),
        ...(manualCoop ? { manualCoop: { displayName: this._publicName(), hero } } : {}),
      });
    } catch (error) {
      console.warn('match ticket failed', error);
      return { ok: false, error: error?.message || 'match_start_failed' };
    }
  }

  // Co-op host: get the ticket (and, for invite-code games, a private room)
  // BEFORE telling guests to start, so every peer runs the ticket's seed and
  // knows the room id from the first frame — not looked up at match end.
  async _launchHostMatch(d, hero, mode) {
    if (this._shareBeginNeed && !this._shareBeginFinished) {
      this._shareFanBegin();
      this._shareSig = '';
      this._renderShareHost();
      return;
    }
    if (this._hostLaunching) return;
    this._hostLaunching = true;
    try {
      if (this._shareLobby && !this._shareLobby.started && !this._shareCanLaunch()) return;
      const level = this.ui.selectedLevel || 1;
      if (levelById(level).conquest) seatConquestGuests(this);
      const lineup = this._gameLineup(hero);
      if ((levelById(level).laneDuel || mode === 'battle-or-ally') && !hasRivalTeams(lineup)) {
        this.ui._clearBusy(); return;
      }
      const lobbyRoom = this.onlineMode && this.lobby?.game ? this.lobby.game.id : null;
      if(this._worldEncounter && !this._isCustomBattle() && lobbyRoom){
        const character=selectedMmoCharacter(this.profile);
        try {await worldRequest('room',{characterId:character.id,requestId:crypto.randomUUID(),target:{id:lobbyRoom,actors:[this.auth.user.id,...this.peerUserIds]}});}
        catch {this.ui.showBanner('Every encounter participant must join this room before launch. Return to the world to withdraw missing participants.','bad',6500);return;}
      }
      // The server only issues room tickets for a room that is in game.
      if (lobbyRoom) await this.lobby.touchGame({ status: 'playing' }).catch((err) => console.warn('room status failed', err));
      const ticket = await this._requestMatchTicket({ levelId: level, mode, difficulty: d, roomId: lobbyRoom, manualCoop: !lobbyRoom, hero });
      if(this._worldEncounter && !this._isCustomBattle() && !ticket?.world){if(lobbyRoom)await this.lobby.touchGame({status:'open'}).catch(()=>{});this.ui.showBanner('Could not reserve the shared encounter. Return to the world and retry.','bad',6000);return;}
      const match = {
        world:ticket?.world||null,
        ticket: ticket?.ok ? ticket.ticket : null,
        seed: ticket?.ok ? ticket.seed : (levelById(level).castleFlagship || levelById(level).conquest ? crypto.getRandomValues(new Uint32Array(1))[0] : null),
        roomId: ticket?.ok ? ticket.roomId : lobbyRoom,
        joinToken: ticket?.ok ? ticket.joinToken || null : null,
        error: ticket && !ticket.ok ? ticket.error : null,
      };
      const shared = sharedMatchFields(match);
      const culture = cultureKey(this.ui.selectedCulture);
      const seated = (this._shareLobby?.seats || []).filter((seat) => !seat.host);
      if (shareOpponents(this._shareLobby) && (this.peers.length !== 1 || !this._shareCanLaunch())) return;
      const authority = !lobbyRoom && selectSnapshotMode(this._shareLobby, seated,
        this._snapshotCapabilities, this._shareGuestSessions, lineup.length)
        ? { epoch: crypto.randomUUID() } : null;
      if (seated.length) {
        const missing = seated.filter((seat) => !this.peers.some((peer) => peer.shareId === seat.id && peer.open));
        if (missing.length) {
          const names = missing.map((seat) => seat.name || 'A guest').join(', ');
          this.ui.showBanner(`${names} ${missing.length === 1 ? 'is' : 'are'} not connected. The match will not start without them.`, 'bad', 5200);
          this._shareSig = '';
          this._renderShareHost();
          return;
        }
        const heroes = lineup;
        this._shareBeginNeed = new Set(seated.map((seat) => seat.id));
        this._shareBegan = new Set();
        this._shareBeginFinished = false;
        this._shareBeginAt = Date.now();
        this._shareBeginReminded = false;
        this._shareBeginPayload = { d, heroes, level, mode, culture, match: shared, attempt: crypto.randomUUID(), ...(authority ? { authority } : {}) };
        this.startExpectedGuests = seated.length;
        this.startReadyGuests.clear();
        this.startBarrier = true;
        this._shareSig = '';
        this._renderShareHost();
        this._shareFanBegin();
        return;
      }
      this._sealShareLobby();
      const heroes = lineup;
      this.startExpectedGuests = this.peers.length;
      this.startReadyGuests.clear();
      this.startBarrier = !matchStartReady(this.startExpectedGuests, 0);
      this.peers.forEach((p, i) => p.send({ t: 'start', d, heroes, you: i + 1, level, mode, culture, match: shared }));
      await this.startGame(d, null, { heroes, myPlayer: 0, role: 'host', level, mode, culture, match, authority });
    } finally {
      this._hostLaunching = false;
    }
  }

  // The match fields a host shares with its guests (never its own ticket).
  _sharedMatchFields() { return sharedMatchFields(this._match); }

  _sharedMatch(raw) { return parseSharedMatch(raw); }

  // What this peer needs at match end: ticket, room, the exact hero setups the
  // sim started from, and (for resumed runs) the input log so far.
  _beginMatchRecord({ snap, mp, heroKeys, levelId, mode, difficulty, soloTicket }) {
    const sameRoom = snap && mp?.role === 'guest' && mp?.match?.roomId
      && this._match?.roomId === mp.match.roomId;
    const resumed = snap ? this._resumeMatch || (sameRoom ? this._match : null) : null;
    this._resumeMatch = null;
    const given = mp?.match || null;
    const match = {
      ticket: resumed?.ticket || given?.ticket || (soloTicket?.ok ? soloTicket.ticket : null),
      seed: resumed?.seed ?? given?.seed ?? (soloTicket?.ok ? soloTicket.seed : null),
      roomId: resumed?.roomId || given?.roomId || null,
      joinToken: resumed?.joinToken || given?.joinToken || null,
      heroes: JSON.parse(JSON.stringify(resumed?.heroes || heroKeys || null)),
      log: resumed?.log || null,
      error: given?.error || (soloTicket && !soloTicket.ok ? soloTicket.error : null),
      ticketPromise: null,
      world: resumed?.world || given?.world || soloTicket?.world || (mode === 'campaign' && this._worldEncounter?.local && this._worldEncounter.level === levelId ? {encounter:this._worldEncounter.id,troops:this._worldEncounter.troops,characterId:this._worldEncounter.characterId} : null),
    };
    // Guests (and resumed co-op peers) fetch their own ticket for the room in
    // the background; it is only needed when the match ends.
    if (!match.ticket && match.roomId && mp && mp.role !== 'spectator' && this.auth?.isSignedIn()) {
      const request = resumed?.ticketPromise || this._requestMatchTicket({
        levelId, mode, difficulty, roomId: match.roomId, joinToken: match.joinToken, encounter:match.world?.encounter,
      });
      match.ticketPromise = request.then((ticket) => {
        if (ticket?.ok) {
          if (match.seed != null && ticket.seed !== match.seed) console.warn('room seed differs from the host seed');
          match.ticket = ticket.ticket;
          if(ticket.world)match.world=ticket.world;
        } else match.error = ticket?.error || 'match_start_failed';
        return ticket;
      });
    }
    return match;
  }

  // ---------------- game start ----------------

  _canToggleGuide() {
    const game = this.game;
    return !!(game?.conquest && !game.over && this._customBattle && !this._practice
      && !this.netMode && !this.mpRole && !this.onlineMode && !this._shareLobby && !this.lobby?.game
      && !this.replay && !this._seedRun && !this._startLock && this.myPlayer === 0);
  }

  _setMatchGuide(enabled, opening = true) {
    this.ui.guide?.dismiss();
    this.ui.guide = enabled ? guidedStart(this, opening) : null;
    this.ui._upgradePanelKey = null;
    if (this.ui.conquestDeck) this.ui.conquestDeck.learning = null;
    this.ui.root.classList.toggle('learning-conquest', enabled);
    this._hudInsetsCache = null;
  }

  async startGame(difficulty, heroKey, mp = null, snap = null, localLineup = null, practice = false) {
    this._practice?.dispose();
    this._practice = null;
    this._setMatchGuide(false);
    // A delayed asset request can settle after the guest has already
    // started a newer recovery. Only the owner of the window buffer may
    // mount the battlefield or clear that attempt's loading indicator.
    const superseded = () => mp?.resyncBuffer && mp.resyncBuffer !== this._resyncBuffer;
    const previousFogGame = snap && mp?.preserveFog && this.netMode && this.mpRole === 'guest'
      && mp.myPlayer === this.myPlayer ? this.game : null;
    this._customBattle = this._isCustomBattle();
    if(this._customBattle)this._worldEncounter=null;
    const seedTrial = this._startingSeedRun?.soloTrial === true;
    this._seedRun = !!this._startingSeedRun;
    this._startingSeedRun = false;
    this._cancelAim();
    this._attackMoveArmed = false;
    this._rallyArmed = false;
    this._zoneArmed = false;
    this._crewSelected = false;
    this._keepPeek = null;
    if (snap && !isCompatibleSnapshot(snap)) {
      this.ui.showBanner('This saved siege uses an older colony layout. Start a new siege; account progression is unchanged.', 'bad', 8000);
      return;
    }
    this._finishMissionIntro();
    const mode = snap ? snap.mode || 'campaign' : mp ? mp.mode || 'campaign' : this.ui.selectedMode || 'campaign';
    const daily = mode === 'daily' ? (this._dailyChallenge || dailyChallenge(dailyKey())) : null;
    const levelId = snap ? snap.level || 1 : daily ? daily.levelId : mp ? mp.level || 1 : this.ui.selectedLevel || 1;
    const level = levelById(levelId);
    this.ui.setDeploymentLoading(true, level, undefined, mode);
    try {
    this._ensurePresentation();
    // The host can finish startup first and send window zero while this guest
    // is still loading assets. Keep the existing Map alive across every await
    // so early windows are not discarded when the sim is initialized.
    const matchInbox = inboxForMatchStart(mp?.role, this.inbox);
    this.audio.init();
    this._loadingZoom = true;
    // Briarford generates the entire valley locally, including the bridge.
    if (!level.conquest && !this.assetsLoaded) {
      this.ui.setDeploymentLoading(true, null, 'Loading expedition assets');
      await this._loadArt();
      if (superseded()) return;
    }
    if(level.castleTrial || level.laneTest)this._customBattle=true; // never grant campaign progression or rewards
    const seed = snap ? snap.seed : daily ? daily.mapSeed : level.seed;
    const heroKeys = snap ? localLineup || snap.heroKeys : daily ? daily.hero : mp ? mp.heroes
      : localLineup ? localLineup
      : (this.ui._localHostSetup || (this._shareLobby?.custom && this.mpRole === 'host')) ? this._gameLineup(heroKey) : { k: heroKey, camp: this.campFor(heroKey) };
    // The base culture: a resumed run keeps its own, a guest takes the host's,
    // a fresh solo/host run uses the setup pick. It sets which army the camps
    // muster (sim) and which kit the base is built from (art).
    const cultureId = cultureKey(daily ? daily.culture : snap ? snap.culture : mp ? mp.culture : this.ui.selectedCulture);
    setActiveCulture(cultureId);
    // Conquest renders its own captains, squads, guards and buildings.
    if (!level.conquest) {
      const fieldedHeroes = fieldedHeroNames(heroKeys).filter((name) => name !== 'nightshed' && !marineHeroLoaded(name));
      this.ui.setDeploymentLoading(true, null, fieldedHeroes.length ? 'Loading colony kit and heroes' : 'Loading colony kit');
      await Promise.all([loadKitCulture(cultureId), this._loadArt({ heroes: fieldedHeroes })]);
      if (superseded()) return;
    }
    // A seed run uses the shared match seed and does not take a reward ticket.
    const forcedSeed = Number.isInteger(practice?.seed) ? practice.seed >>> 0
      : Number.isInteger(this._forcedSeed) ? this._forcedSeed >>> 0 : null;
    this._forcedSeed = null;
    // Solo signed-in runs fetch their ticket (and match seed) first.
    const soloTicket = !snap && !mp && mode !== 'daily' && forcedSeed == null
      ? await this._requestMatchTicket({ levelId, mode, difficulty })
      : null;
    if (!snap && !mp && this._worldEncounter && this.auth?.isSignedIn() && !soloTicket?.world) {
      this.ui.showBanner('The fleet could not reserve this battle. Return to the world and try again; your troops are unchanged.', 'bad', 7000);
      return;
    }
    this._match = this._beginMatchRecord({ snap, mp, heroKeys, levelId, mode, difficulty, soloTicket });
    // Host broadcasts the seed in its start payload; an offline solo run owns its own.
    if (!snap && !mp && (level.castleFlagship || level.conquest) && this._match.seed == null) this._match.seed = forcedSeed ?? crypto.getRandomValues(new Uint32Array(1))[0];
    if(snap&&this.auth?.isSignedIn()&&this._match.world&&!this._match.ticket){
      const restoredTicket=await this._requestMatchTicket({levelId,mode,difficulty,roomId:this._match.roomId,encounter:this._match.world.encounter});
      if (superseded()) return;
      if(!restoredTicket?.ok){this.ui.showBanner('Battle recovery is temporarily unavailable. Your saved battle is unchanged; retry or return to the world.','bad',7000);return false;}
      this._match.ticket=restoredTicket.ticket;this._match.seed=restoredTicket.seed;this._match.world=restoredTicket.world;
    }
    if(!snap&&!this.auth?.isSignedIn()&&this._match.world?.characterId)await reserveLocalEncounter(this._match.world);
    this._worldEncounter = null;
    this.ui.setDeploymentLoading(true, null, 'Preparing terrain and routes');
    this.map = new GameMap(seed, level.theme, {
      size: level.size, nests: level.nests, clearingYards: clearingYardsForSave(snap),
    });
    this.pal = level.theme.palette; // drives sky/fog grading
    const matchSeed = daily ? daily.seed : (forcedSeed != null ? forcedSeed : this._match.seed);
    this.game = new Game(this.map, daily ? 'normal' : difficulty, heroKeys, snap, levelId, mode,
      { ...(Number.isInteger(matchSeed) ? {rngSeed:matchSeed} : {}), culture:cultureId, ...(daily?{daily}:{}),
        worldArmy:this._match.world ? this._match.world.army || [this._match.world.troops] : [],
        soloTrial: mode === 'labyrinth' && this._customBattle && !mp && !this.mpRole
          && !this.lobby?.game && !this._shareLobby && (!this._seedRun || seedTrial),
        builderOpening:this._customBattle, instantTownClaim:this._customBattle });
    if (previousFogGame) carryFogExploration(previousFogGame, this.game, mp.myPlayer);
    // Every played run keeps an input log so it can be shared. A resumed run
    // continues the log it saved. A resume without one, and a spectator, cannot
    // be replayed from the first step.
    if (mp?.role !== 'spectator') {
      const log = this._match.log || (this.game.conquest && mp?.role === 'guest' && mp.recording);
      this.game.inputLog = snap ? (Array.isArray(log) ? log.slice() : null) : [];
    }
    if (practice) preparePractice(this.game, practice.mastery);
    if (!this._customBattle && mode !== 'daily' && this.auth?.isSignedIn() && mp?.role !== 'spectator' && !this._match.ticket && !this._match.ticketPromise) {
      this.ui.showBanner(`Rewards are unavailable for this match (${this._match.error || 'no match ticket'}).`, 'bad', 6000);
    }
    this._preparingBattlefield = true;
    this._mountMatchView({ mode, level, snap, mp, heroKey, matchInbox });
    await this.game.primeFoundingRoutes(() => new Promise(resolve => setTimeout(resolve, 0)));
    // Build the initial visible actors without advancing combat or drawing.
    // Await shader compilation while heartbeats and loading UI remain live.
    this.ui.setDeploymentLoading(true, null, 'Preparing battlefield graphics');
    this._warmupFrame = true;
    try { this.frame(); } finally { this._warmupFrame = false; }
    await compileBattlefield(this);
    // Texture/buffer upload belongs to loading too, before startReady.
    this.tacticalVisuals.setFieldLook(!!this.game?.conquest);
    this.tacticalVisuals.render();
    if (this._customBattle && !this._seedRun && !snap && mp?.role !== 'spectator' && !level.conquest) {
      try { localStorage.setItem('zillions:last-custom-map', mode + '-' + levelId); } catch {}
    }
    // A launch button can sit inside the scrolling margin. Absorb mouse
    // movement through the loading screen before the first live frame.
    if (level.conquest) (this._heroEdge ||= new HeroCameraEdge()).commit(this._pointer);
    if (practice) {
      this._practice = mountPractice(this, practice.mastery);
      // Give players time to read Start and Refill before pressing them.
      this.ui.root.querySelector('#hero-practice').addEventListener('pointermove', e => {
        this._heroEdge.commit({ x:e.clientX, y:e.clientY, in:true });
      });
    }
    this._netClockLast = performance.now();
    this.acc = 0;
    } catch (error) {
      if (!superseded()) {
        this._loadingZoom = false;
        this._finishMissionIntro();
      }
      throw error;
    } finally {
      if (!superseded()) {
        this._preparingBattlefield = false;
        this._warmupFrame = false;
        this.ui.setDeploymentLoading(false);
      }
    }
  }

  // Shared battlefield presentation for a live match and a replay.
  _mountMatchView({ mode, level, snap = null, mp = null, heroKey = null, matchInbox = null, replay = false }) {
    this._loadingZoom = false;
    this._clearMenuBackdrop();
    this.slowFrameT = 0;
    this.autoQualityDropped = false;
    this._wallTiles = null; // wall adjacency cache is per-map
    this._gateSupports = null;
    this._cinderGates = null;
    for (const c of this.payCoins) this.scene.remove(c.mesh);
    this.payCoins = [];
    this.zombieAttacks.clear();
    this.lastPay = false;
    this._endExtras = null;
    if (!replay && !snap && heroKey && mode !== 'daily' && !this._customBattle) {
      this.profile.lastHero = heroKey;
      this._saveProfile();
    }
    this.myPlayer = mp ? mp.myPlayer : replay ? this.replay.viewer : 0;
    setFogViewer(this.game,mp?.role==='spectator'?null:this.myPlayer);
    this.netMode = !!mp;
    this._snapshotHost = mp?.authority && mp.role === 'host'
      ? new SnapshotHost(mp.authority.epoch, this.peers.length) : null;
    this._snapshotGuest = mp?.authority && mp.role === 'guest'
      ? new SnapshotGuest(mp.myPlayer, mp.authority, mp.frame) : null;
    this._netPumpStop();
    if (this.netMode) {
      this.mpRole = mp.role;
      this.simFrame = 0;
      this.outbox = [];
      this.inbox = matchInbox;
      this.hashes = { local: new Map() };
      this.netPrimed = false;
      this.netStallT = 0;
      this.speed = 1;
      this.desynced = false;
      this._recentWindows = [];
      this._windowHistory = new Map();
      this.netBufferTarget = adaptiveWindowTarget(this.netDiagnostics.rttMs, this.netDiagnostics.jitterMs);
      this._bufferSince = null;
      this._missingWindow = -1;
      this._missingRequestAt = 0;
      this._netClockLast = performance.now();
      // Co-op keeps the graphics the player chose. The sim pump below keeps
      // windows flowing even when the render loop hitches, so guests no
      // longer pay for the host's frame drops.
      this._netPumpStart();
      if (this.onlineMode && this.lobby) this.lobby.setMatchActive(true);
    }
    this._clearWorldMeshes();
    for (const f of this.blockFx) { this.scene.remove(f.mesh); this._disposeObject3D(f.mesh); }
    this.blockFx = [];
    this._blockT = 0;
    this._blockWarned = {};
    // Rejoin/restore can enter startGame without a page reload. A prior
    // landform must not remain above the new map and hide its units.
    if (this.terrain) { this.scene.remove(this.terrain); this._disposeObject3D(this.terrain); }
    this.terrain = this.map.buildTerrain();
    this.scene.add(this.terrain);
    this._rememberCulledProps(this.terrain);
    this._setupFogOfWar();
    // The plaza and city appear where (and when) the city is founded.
    if (this.plaza) { this.scene.remove(this.plaza); this.plaza = null; }
    this._clearSiteMarkers();
    this._clearNestMeshes();
    this._clearLootMeshes();
    this._clearNodeMarkers();
    if(this._builderMesh){this.scene.remove(this._builderMesh);this._disposeObject3D(this._builderMesh);this._builderMesh=null;}
    const localSite=this.game.site;
    if(this.game.commanderBases){
      this._syncCommanderPlazas();
      this._makeSiteMarkers();
    } else
    if (localSite >= 0) {
      const s = this.map.sites[localSite];
      this.plaza = this._buildPlaza(s.x, s.z);
      this.scene.add(this.plaza);
      if (this.game.soloCastleExpansion) this._makeSiteMarkers();
    } else {
      // Labyrinth runs never found a city, but their one safe room still
      // flies the beacon — as a Sanctuary, not a claim on the ground.
      this._makeSiteMarkers();
    }
    // Terrain and the plaza are built after the boot presentation pass.
    // Dress them for the tier that is already selected, including a hard refresh on High.
    this._applyPresentation();
    this.map.drawMinimap(document.getElementById('minimap-base'));
    this.ui.hideStart();
    this.ui.initHUD(this.game, this.myPlayer,
      this.game.mode === 'campaign' && !this._customBattle && this.mpRole !== 'spectator' ? selectedMmoCharacter(this.profile) : null);
    this.ui.setGameChatEnabled(this.netMode);
    if (this.netMode) this.ui.gameChatFill([]);
    this.setSpeed(1);
    // Gameplay uses a fixed world/minimap orientation: left in the viewport is
    // left on the minimap. The menu can orbit, but a run must not inherit it.
    this.camYaw = 0;
    if (level.laneTest) {
      if (this._worldCameraDistance == null) this._worldCameraDistance = this.camDist;
      this.camDist = level.conquest ? conquestZoom(innerWidth, innerHeight) : 32;
      this._camDistTarget = null;
    } else if (this._worldCameraDistance != null) {
      this.camDist = this._worldCameraDistance;
      this._worldCameraDistance = null;
      this._camDistTarget = null;
    }
    this._cameraPinned = true;
    this._recenter = false;
    this.lastDir = { x: 0, z: 0, s: false };
    this._buildPlotId = null;
    this._buildSiteIdx = null;
    this._buildCardOpen = false;
    this._selection.clear();
    this._buildingSelection.clear();
    const startingHero = this.myHero();
    if (startingHero && !replay) this._selection.add(startingHero.id);
    this._lastBuildingClick = null;
    this._boxDrag = null;
    if (this.ui.setControlMode) this.ui.setControlMode();
    const brief = scenarioBrief(level, mode) || level;
    // Briarford already guides the first order under the post buttons.
    // A second arrival message would cover the controls on small screens.
    if (!level.conquest || (snap && this._customBattle && !mp)) this.ui.showFieldBanner(replay
      ? `${brief.name} — replay. Pause, change speed, or scrub. Follow the leader, or fly the camera.`
      : snap && this._customBattle && !mp
      ? `${brief.name} · Solo run resumed.`
      : level.laneDuel
      ? 'Twin Outposts Duel — lead your troops and destroy the rival Keep.'
      : level.laneTest
      ? `Twin Outposts — ${brief.blurb}`
      : level.terrainStudy
      ? `${level.name} — explore the landscape and choose a founding pocket. No enemy waves in this pass.`
      : mode === 'daily'
      ? `${level.name} — DAILY SIEGE. Same map, same waves, same modifiers for every commander today.`
      : mode === 'survival' || mode === 'labyrinth'
      ? `${brief.name} · ${brief.blurb}`
      : mode === 'battle-or-ally' && level.castleFlagship
      ? 'Hold a ruin for 15 seconds to found your Keep. Survive the invasion and destroy rival Keeps.'
      : this.game.ironRain && !level.castleFlagship
      ? `${level.name} — ${brief.blurb || 'Defend the Keep. Destroy all hives and defeat their commander.'}`
      : this.game.ironRain
      ? `Defend your Keep. Break all 12 invasion fronts, then defeat the Regent.`
      : `${level.name} — raze every hive, then break the counterattack. ${level.boss.icon} ${level.boss.name} leads it.`, '', 4500);
    const h = this.myHero();
    if (h) this.focus.set(h.x, 0, h.z);
    const skipIntro = replay || level.laneTest || this._skipMissionIntro || (this.profile.games > 0);
    this._skipMissionIntro = false;
    if (!replay && !snap && !mp && mode === 'campaign' && !skipIntro && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.missionIntro = { elapsed: 0, distance: this.camDist };
      this.ui.showMissionIntro(level, () => this._finishMissionIntro());
    }
    // Opening lessons open on arrival, not on the first wave: the frame loop
    // starts them on the first frame the mission intro is gone.
    this._pendingLessons = !replay && !level.laneTest && !level.kitHold
      && !(snap && this._customBattle) && this.mpRole !== 'spectator';
  }

  // The first lesson fires on 'Enter battlefield' (or the intro's own end).
  // Lessons are for a profile that has never seen them, and showing them once
  // marks the profile however this match ends — the skip button only hides
  // the card. Labyrinth trials and the Daily Siege have no coach: the trial
  // keeps its own opening notes.
  _openOpeningLessons() {
    if (!this._pendingLessons || this.missionIntro || !this.game) return;
    this._pendingLessons = false;
    if (this.profile.games || this.profile.tutorialDone) return;
    // The bot match card follows actual claims and construction. Timed
    // occupation tips can still say to claim a ruin after the Keep is built.
    if (this.game.castleCapture && isCastleBotMatch(this.game)) return;
    const touch = !!window.matchMedia?.('(hover: none) and (pointer: coarse)')?.matches;
    if(this.game.level.terrainStudy)return;
    const plan = !this.game.castleCapture && coachPlan(this.game, { touch });
    if (plan) this._startCoach(plan);
    else if (this.game.mode !== 'daily') this._startTutorial();
  }

  // Paused Watch frames have no elapsed time to age out old effects.
  // Drop the draw counts as well as the records behind the pooled meshes.
  _clearBattleEffects() {
    for (const {mesh} of this.abilityFx) {
      mesh.removeFromParent();
      this._disposeObject3D(mesh);
    }
    this.abilityFx.length = 0;
    for (const p of this.projectiles) this._destroyProjectile(p);
    this.projectiles.length = 0;
    if (this._projCore) this._projCore.count = this._projTrail.count = 0;
    this.pcount = 0;
    this.points.geometry.setDrawRange(0, 0);
    if (this.corpses) this.corpses.length = 0;
    if (this.corpseMesh) this.corpseMesh.count = 0;
    this._clearOrderMarker();
    this.hitFeedback?.clear();
    this._hitFeel = { hold:0, gap:0 };
    this._hitStop = 0;
    this._presentHold = false;
  }

  _clearWorldMeshes() {
    this._clearBattleEffects();
    this.castleScore.update(null);
    this._clearCombatCues();
    this._clearApprovedMarks();
    this._kitUpSeen = null;
    this._kitUp?.clear();
    this.tacticalVisuals.setSelection([]);
    for (const {group} of this._selectionRings.values()) {
      group.removeFromParent();
      this._disposeObject3D(group);
    }
    this._selectionRings.clear();
    if (this._inspectRing) {
      this._inspectRing.removeFromParent();
      this._disposeObject3D(this._inspectRing);
      this._inspectRing = null;
    }
    if (this.fieldArt) {
      this.fieldArt.tags?.forEach(({tag}) => tag.remove());
      this.scene.remove(this.fieldArt.root);
      this._disposeObject3D(this.fieldArt.root);
      this.fieldArt = null;
    }
    this._clearBuildingFootprints();
    this._clearCrewYard();
    this._plotRevealKey = null;
    this._battlePortrait?.clear();
    clearTynorCues(this);
    clearNightshedEffects(this);
    clearRykusFields(this);
    clearFieldZones(this);
    if (this.replay?.seeking && this.game?.conquest) seekFieldMagic(this);
    else clearFieldMagic(this);
    this.shake = 0;
    this._hudInsetsCache = null;
    this._heroRoute = null;
    this._earlyCast = null;
    this._heroEdge = this._padCast = this._heroPad = null;
    this._aimMargin = 0;
    this._padActive = false;
    delete this.canvas.dataset.order;
    for (const rec of this.buildingMeshes?.values() || []) {
      this.scene.remove(rec.mesh);
      this._disposeObject3D(rec.mesh);
    }
    this.buildingMeshes?.clear();
    for (const rec of this.unitMeshes?.values() || []) {
      this.scene.remove(rec.mesh);
      this._disposeObject3D(rec.mesh);
    }
    this.unitMeshes?.clear();
    for (const rec of this.plotMeshes?.values() || []) {
      this.scene.remove(rec.group);
      this._disposeObject3D(rec.group);
    }
    this.plotMeshes?.clear();
    this._ghostMat = null;
    this._clearNestMeshes();
    this._clearLootMeshes();
    this._clearSiteMarkers();
    if (this.plaza) { this.scene.remove(this.plaza); this._disposeObject3D(this.plaza); this.plaza = null; }
    for (const c of this.payCoins || []) this.scene.remove(c.mesh);
    this.payCoins = [];
    this.coinBorn?.clear();
    if (this.coinMesh) this.coinMesh.count = 0;
    this.horde?.begin();
    this.horde?.commit();
    // Kit scenery, the wall-foot heaps and the night lights belong to the
    // battlefield: none of them may linger in the menu scene.
    for (const key of ['_rampartDress', '_rubble', 'moundMesh', 'carcassMesh']) {
      const obj = this[key];
      if (obj) { this.scene.remove(obj); this._disposeObject3D(obj); this[key] = null; }
    }
    this._rampartDressFor = undefined; this._rubbleKey = undefined; this._rubbleFor = undefined;
    this.nightArt?.dispose(); this.nightArt = null;
  }

  _replayClock(steps) {
    const seconds = Math.max(0, Math.round(steps * SIM_DT));
    return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
  }

  _replayBarState() {
    const session = this.replay;
    if (!session?.replay) return null;
    const frames = session.replay.frames;
    let note = '';
    if (session.seeking) note = 'Simulating…';
    else if (session.checked) note = session.hashOk
      ? 'Replay matches the recorded result.'
      : 'This replay does not match the recorded result.';
    return {
      paused: !!session.paused,
      finished: session.checked,
      hero: this.game.conquest ? this.myHero() : null,
      viewer: session.viewer,
      log: session.replay.log,
      seeking: !!session.seeking,
      speed: session.speed,
      frames,
      step: session.step,
      follow: session.follow !== false,
      label: `${this._replayClock(session.step)} / ${this._replayClock(frames)}`,
      note,
    };
  }

  async _bootFromLink() {
    const id = replayIdFromLocation(location.pathname, location.search, window.__ZILLIONS_REPLAY__ || '');
    if (!id) return this._consumeShareLink();
    // A replay link should never claim a seat, even with a pasted invite
    // parameter or on a later refresh after Play this seed.
    clearShareLocation(location, history);
    this._replayBoot = id;
    this.ui.showReplayGate('Loading replay…');
    try {
      const result = await replayReadRequest(id);
      if (!result) {
        this.ui.showReplayGate('Replay links need the game server.');
        return;
      }
      if (!result.ok || !result.replay?.log) {
        this.ui.showReplayGate(replayProblem(result));
        return;
      }
      await this.startReplay(result.replay, new URLSearchParams(location.search).get('seat'));
    } catch (error) {
      this.ui.showReplayGate(error?.message === 'not_found'
        ? replayProblem({ error: 'not_found' })
        : 'This replay could not be loaded.');
    }
  }

  async startReplay(raw, seat) {
    const opened = openReplay(raw, {
      mapFactory: (mapSeed, theme, opts) => new GameMap(mapSeed, theme, opts),
    });
    if (opened.status !== 'ready') {
      this.ui.showReplayGate(replayProblem(opened));
      return;
    }
    const level = levelById(opened.replay.levelId);
    this.ui.setDeploymentLoading(true, level, 'Loading replay', opened.replay.mode);
    this._finishMissionIntro();
    try {
      this.audio.init();
      this._clearMenuBackdrop();
      this._ensurePresentation();
      setActiveCulture(cultureKey(opened.replay.culture));
      if (!level.conquest) {
        if (!this.assetsLoaded) {
          this.ui.setDeploymentLoading(true, null, 'Loading expedition assets');
          await this._loadArt();
        }
        const replayHeroes = fieldedHeroNames(opened.replay.leaders).filter((name) => name !== 'nightshed' && !marineHeroLoaded(name));
        if (replayHeroes.length) this.ui.setDeploymentLoading(true, null, 'Loading replay heroes');
        await Promise.all([loadKitCulture(cultureKey(opened.replay.culture)), this._loadArt({ heroes: replayHeroes })]);
      }
      this._match = null;
      this.netMode = false;
      this.mpRole = null;
      this.myPlayer = 0;
      this.paused = false;
      this.map = opened.map;
      this.pal = level.theme.palette;
      this.game = opened.game;
      this.replay = {
        ...opened,
        viewer: replayViewer(opened.replay.levelId, seat, opened.replay.leaders),
        speed: 1,
        paused: false,
        follow: true,
        acc: 0,
        seeking: false,
        seekTo: 0,
        checked: false,
        hashOk: false,
      };
      this._mountMatchView({ mode: opened.replay.mode, level, replay: true });
      this.ui.hideStart();
      this.ui.showReplayBar(this._replayBarState());
    } catch (error) {
      this.replay = null;
      this.ui.showReplayGate('This replay could not be played.');
      console.warn('replay failed', error);
    } finally {
      this.ui.setDeploymentLoading(false);
    }
  }

  _seekReplay(step) {
    if (!this.replay) return;
    const frames = this.replay.replay.frames;
    this.replay.seekTo = Math.max(0, Math.min(frames, step | 0));
    this.replay.seeking = this.replay.seekTo !== this.replay.step;
    this.replay.checked = false;
    if (this.replay.seeking && this.game.conquest) {
      // Clear transient gestures before jumping to another fight.
      seekFieldMagic(this);
      this._clearBattleEffects();
      for (const rec of this.unitMeshes.values()) {
        rec.cast = rec.hit = rec.attack = rec.channelShot = null;
      }
    }
    this.ui.setReplayBar(this._replayBarState());
  }

  _toggleReplayFollow() {
    if (!this.replay) return;
    this.replay.follow = !this.replay.follow;
    this.ui.setReplayBar(this._replayBarState());
  }

  _noteReplayEnd() {
    if (!this.replay || this.replay.checked || (this.replay.step < this.replay.replay.frames && !this.game.over)) return;
    this.replay.checked = true;
    this.paused = this.replay.paused = true;
    this.replay.hashOk = this.replay.step === this.replay.replay.frames
      && (stateHash(this.game) | 0) === (this.replay.replay.hash | 0)
      && (!this.game.conquest || this.game.won === this.replay.replay.won);
    this.ui.setReplayBar(this._replayBarState());
  }

  _advanceReplay(dt) {
    const session = this.replay;
    if (!session) return;
    if (session.seeking) {
      const before = session.game;
      const result = playReplayTo(session, session.seekTo, { maxSteps: 240 });
      if (session.game !== before) {
        this.game = session.game;
        // Rewinding replaces the Game. Its local fog viewer is not serialized.
        setFogViewer(this.game, this.myPlayer);
        this._flushReplayPresentation();
      } else this.game = session.game;
      if (result.done) {
        session.seeking = false;
        session.acc = 0;
        if (session.step >= session.replay.frames || session.game.over) this._noteReplayEnd();
      }
      this.ui.setReplayBar(this._replayBarState());
      return;
    }
    if (session.paused || session.step >= session.replay.frames) {
      if (session.step >= session.replay.frames) this._noteReplayEnd();
      return;
    }
    session.acc += dt * session.speed;
    let guard = 0;
    while (session.acc >= SIM_DT && guard < 64 && session.step < session.replay.frames && !session.game.over) {
      playReplayTo(session, session.step + 1, { maxSteps: 1 });
      this.game = session.game;
      session.acc -= SIM_DT;
      guard++;
    }
    if (session.acc > SIM_DT * 4) session.acc = 0;
    if (session.step >= session.replay.frames || session.game.over) this._noteReplayEnd();
    this.ui.setReplayBar(this._replayBarState());
  }

  _flushReplayPresentation() {
    this._clearWorldMeshes();
    this._clearNodeMarkers();
    this._wallTiles = null;
    this._gateSupports = null;
    this._cinderGates = null;
    if (!this.game || !this.map) return;
    if (this.game.site >= 0) {
      const site = this.map.sites[this.game.site];
      if (site) {
        this.plaza = this._buildPlaza(site.x, site.z);
        this.scene.add(this.plaza);
      }
    } else this._makeSiteMarkers();
  }

  async _shareReplay() {
    const button = this.ui.root.querySelector('#b-share-replay');
    const replay = buildShareReplay(this.game, {
      leaders: this.game?.conquest ? this.game.heroSetups : this._match?.heroes || this.game?.heroSetups,
      difficulty: this.game?.diffKey,
    });
    if (!replay) {
      this.ui.setReplayShareNote(Array.isArray(this.game?.inputLog)
        ? 'This replay is too large to share.'
        : 'This run has no complete input log to share.');
      return;
    }
    const viewer = replayViewer(replay.levelId, this.myPlayer + 1, replay.leaders);
    if (button) { button.disabled = true; button.textContent = 'Sharing…'; }
    try {
      const result = await replayPublishRequest(replay);
      if (!result?.id) {
        if (button) { button.disabled = false; button.textContent = 'Share replay'; }
        this.ui.setReplayShareNote('Replay links need the game server.');
        return;
      }
      const url = `${location.origin}${shareReplayPath(result.id, viewer)}`;
      let copied = false;
      try { if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(url); copied = true; } } catch { copied = false; }
      if (button) button.textContent = copied ? 'Link copied' : 'Share replay';
      this.ui.setReplayShareNote(copied ? url : `Copy this link: ${url}`);
    } catch (error) {
      if (button) { button.disabled = false; button.textContent = 'Share replay'; }
      const code = error?.message || '';
      const text = code === 'rate_limited' ? 'Too many shared replays this hour. Try again later.'
        : code === 'replay_too_large' ? 'This replay is too large to share.'
        : code === 'sim_version_mismatch' ? 'This build cannot share a replay the server would accept.'
        : code === 'replay_not_configured' ? 'Replay storage is not set up on the server yet.'
        : 'The replay could not be shared.';
      this.ui.setReplayShareNote(text);
    }
  }

  async _playReplaySeed() {
    const spec = this.replay?.replay;
    if (!spec) return;
    const hero = leaderKey(spec.leaders[0]);
    if (this._replayBoot) {
      // Play this seed leaves Watch. A later refresh from the menu must
      // not reopen the recording or intercept normal account navigation.
      const url = new URL(location.href);
      url.searchParams.delete('r');
      url.searchParams.delete('seat');
      if (url.pathname.startsWith('/r/')) url.pathname = '/';
      history.replaceState(null, '', url);
      document.title = 'Zillions';
      this._replayBoot = null;
    }
    this.replay = null;
    this.paused = true;
    this.ui.hideReplayBar();
    this._clearWorldMeshes();
    this._startingSeedRun = { soloTrial: spec.soloTrial === true };
    this.ui._localHostSetup = false;
    this.ui._customBattle = spec.mode !== 'daily' && !spec.worldArmy?.length;
    this._forcedSeed = spec.mode === 'daily' ? null : (spec.seed >>> 0);
    this.ui.selectedCulture = spec.culture;
    setActiveCulture(cultureKey(spec.culture));
    this._skipMissionIntro = true;
    try {
      if (spec.mode === 'daily') {
        this.game = null;
        this._dailyChallenge = dailyChallenge(spec.day);
        await this._startDaily(this._dailyChallenge);
        return;
      }
      this.game = null;
      this.ui.selectedMode = spec.mode;
      this.ui.selectedLevel = spec.levelId;
      this.ui.selectedDiff = spec.difficulty;
      this.ui.selectedHero = hero;
      const lineup = seedLineup(spec);
      await this.startGame(spec.difficulty, hero, null, null, lineup);
      if (spec.leaders.slice(1).some(seat => !seat.computer)) {
        this.ui.showFieldBanner('You control the first hero. Computers fill the other player seats.', '', 6000);
      }
    } catch (error) {
      this._seedRun = false;
      this.ui.showBanner('That seed could not be started.', 'bad', 4000);
      console.warn('seed run failed', error);
    }
  }

  // Presentation-only arrival. Never runs for network, Watch or restored games.
  _finishMissionIntro() {
    if (this.missionIntro && !this.missionIntro.held) {
      this.camDist = this.missionIntro.distance;
      this.lastDir = { x: 0, z: 0, s: false };
    }
    this.missionIntro = null;
    this.ui?.hideMissionIntro();
  }

  // A cobbled plaza + a lane out to every gate this city actually has — the
  // city looks designed even before anything is built, and it looks like ITS
  // plan: a square fort gets a square plaza, a crescent gets two lanes, not
  // four. Falls back to a plain ring if the plan is not known yet.
  _syncCommanderPlazas(){
    if(this.plaza){this.scene.remove(this.plaza);this._disposeObject3D(this.plaza);}
    // Briarford has one stone court per Keep, shared by its commanders.
    if (this.game.conquest) { this.plaza = null; return; }
    this.plaza=new THREE.Group();
    this.game.commanderBases.forEach((b,p)=>{
      const site=this.map.sites[b.site];
      if(site)this.plaza.add(this._buildPlaza(site.x,site.z,p,b.site));
    });
    this.scene.add(this.plaza);
  }

  _buildPlaza(cx, cz,seat=null,siteIdx=this.game?.site) {
    // The colony's landing terrace: light poured-pad concrete with an amber
    // guide ring, and paved walkways out to the gates a shade lighter than
    // the ground — markings on a pad, not dark bars stamped across the city.
    const g = new THREE.Group();
    const hq = (this.game && this.game.plots || []).find((p) => p.kind === 'hq' && (seat==null || p.ownerSeat===seat));
    const plan = hq && hq.plan;
    const squarePlaza = plan && ['fort', 'keyhole'].includes(plan.key);
    // On a terraced site the pad and walkways are draped over the ground so
    // they follow the steps instead of floating flat over the lower terraces.
    const terraced = !!this.map._tileCH;
    const drape = (mesh, lift) => {
      if (!terraced) return mesh;
      mesh.updateMatrix();
      const geo = mesh.geometry.clone();
      geo.applyMatrix4(mesh.matrix);
      const pa = geo.attributes.position;
      for (let k = 0; k < pa.count; k++) pa.setY(k, this.map.groundY(pa.getX(k), pa.getZ(k)) + lift);
      geo.computeVertexNormals();
      mesh.geometry = geo;
      mesh.position.set(0, 0, 0); mesh.rotation.set(0, 0, 0); mesh.scale.set(1, 1, 1);
      return mesh;
    };
    const plazaY = this.map.groundY(cx, cz);
    if (this.game.levelId === 3) {
      g.add(buildCinderCourtyard(this.map, cx, cz));
    } else {
      const disc = new THREE.Mesh(
        squarePlaza ? new THREE.PlaneGeometry(plan?.kit ? 8 : 9.2, plan?.kit ? 8 : 9.2, 24, 24) : new THREE.RingGeometry(0.01, 4.6, 48, 16),
        environmentMaterial(this.game.culture === 'european' ? 'armor' : 'stone', { color: 0xa6a091 }),
      );
      disc.rotation.x = -Math.PI / 2;
      if (squarePlaza && plan.key === 'fort') disc.rotation.z = -plan.facing;
      disc.position.set(cx, plazaY + 0.015, cz);
      drape(disc, 0.03);
      disc.receiveShadow = true;
      g.add(disc);
      const ringGeo = new THREE.RingGeometry(4.38, 4.58, 64);
      ringGeo.rotateX(-Math.PI / 2);
      const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({
        color: 0x736d5c, transparent: true, opacity: 0.7, depthWrite: false,
      }));
      ring.position.set(cx, plazaY + 0.03, cz);
      drape(ring, 0.05);
      if (!squarePlaza) g.add(ring);
      else { ring.geometry.dispose(); ring.material.dispose(); }
    }
    const laneMat = environmentMaterial(this.game.culture === 'european' ? 'armor' : 'stone', { color: 0x9e998b });
    // Render the reserved streets, including bent approaches through an inner
    // ward, rather than guessing radial strips from a generic city radius.
    const streets = plan?.streets || (plan?.gates || [0, Math.PI / 2, Math.PI, -Math.PI / 2]).map(a =>
      [[cx, cz], [cx + Math.cos(a) * (plan?.reach || 14), cz + Math.sin(a) * (plan?.reach || 14)]]);
    if (plan?.roads) g.add(buildColonyStreets(this.map, plan.roads, this.game?.culture));
    if (plan?.kit) g.add(buildFortressBoundary(this.map, plan, cx, cz));
    const referenceId = this.map.sites?.[siteIdx]?.referenceId;
    const authoredApproach = hasAuthoredApproachArt(this.game, referenceId);
    for (const [[ax, az], [bx, bz]] of (plan?.roads || authoredApproach || ['defended-west-cove','P27','P23','P21','P18','P15','played-south','played-SE','P26','P22','P20','P16','P13','P12','P02','P03','P04','P05','P06','P08','P09','P10','P11'].includes(referenceId) ? [] : streets)) {
      const len = Math.hypot(bx - ax, bz - az);
      if (len < 0.1) continue;
      const a = Math.atan2(bz - az, bx - ax);
      const lane = new THREE.Mesh(new THREE.PlaneGeometry(1.2, len, 2, terraced ? Math.ceil(len * 3) : 1), laneMat);
      lane.rotation.x = -Math.PI / 2;
      lane.rotation.z = Math.PI / 2 - a;
      lane.position.set((ax + bx) / 2, plazaY + 0.012, (az + bz) / 2);
      lane.receiveShadow = true;
      drape(lane, 0.025);
      g.add(lane);
    }
    // Switchback roads down the cliff face below each gate: a paved ribbon
    // draped over the cut so the zig-zag reads from the game camera.
    const site = (this.map.sites || []).reduce((b, s) => (!b || Math.hypot(s.x - cx, s.z - cz) < Math.hypot(b.x - cx, b.z - cz) ? s : b), null);
    if (terraced && site && site.switchbacks) {
      const ribbon = (pts, w, y, mat) => {
        const P = [];
        for (let q = 1; q < pts.length; q++) {
          const [ax, az, ah] = pts[q - 1], [bx, bz, bh] = pts[q];
          const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L * 3));
          const nx = -(bz - az) / L * w / 2, nz = (bx - ax) / L * w / 2;
          // Overrun each leg by half a width so the turns are filled.
          const ex = (bx - ax) / L * w / 2, ez = (bz - az) / L * w / 2;
          for (let k = 0; k < n; k++) {
            const f0 = k / n, f1 = (k + 1) / n;
            const x0 = ax + (bx - ax) * f0 - (k === 0 ? ex : 0), z0 = az + (bz - az) * f0 - (k === 0 ? ez : 0);
            const x1 = ax + (bx - ax) * f1 + (k === n - 1 ? ex : 0), z1 = az + (bz - az) * f1 + (k === n - 1 ? ez : 0);
            // The road's own grade, lifted onto the ground where the ground
            // swells a little; never climbing onto the rock beside it.
            const h0 = ah + (bh - ah) * f0, h1 = ah + (bh - ah) * f1;
            const v = [[x0 + nx, z0 + nz, h0], [x0 - nx, z0 - nz, h0], [x1 - nx, z1 - nz, h1], [x1 + nx, z1 + nz, h1]];
            for (const idx of [0, 1, 2, 0, 2, 3]) {
              const [vx, vz, vh] = v[idx];
              const gy = this.map.groundY(vx, vz);
              P.push(vx, (gy > vh && gy - vh < 0.25 ? gy : vh) + y, vz);
            }
          }
        }
        // Round landing at every turn (and both ends): a fan of the same
        // half-width, so a hairpin never leaves a wedge of the layer below
        // showing on its outer side.
        const lift = (vx, vz, vh) => { const gy = this.map.groundY(vx, vz); return (gy > vh && gy - vh < 0.25 ? gy : vh) + y; };
        for (let q = 0; q < pts.length; q++) {
          const [cx0, cz0, ch] = pts[q];
          const seg = 14, r = w / 2;
          for (let k = 0; k < seg; k++) {
            const a0 = (k / seg) * Math.PI * 2, a1 = ((k + 1) / seg) * Math.PI * 2;
            const p0x = cx0 + Math.cos(a0) * r, p0z = cz0 + Math.sin(a0) * r;
            const p1x = cx0 + Math.cos(a1) * r, p1z = cz0 + Math.sin(a1) * r;
            P.push(cx0, lift(cx0, cz0, ch), cz0, p1x, lift(p1x, p1z, ch), p1z, p0x, lift(p0x, p0z, ch), p0z);
          }
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
        geo.computeVertexNormals();
        const m = new THREE.Mesh(geo, mat);
        // The road never takes the cliff's cast shadow: the cut sits in the
        // lee of the rim on some maps and the zig-zag must still read.
        m.receiveShadow = false;
        return m;
      };
      // Pale packed roadbed between dark kerbs, so the zig-zag reads as a
      // road against snow and violet moor alike; a lamp post at every turn
      // and along the long legs marks the way up from the default camera.
      // Stacked ribbons a few cm apart z-fight from the game camera; a
      // polygon offset keeps the kerb strictly under the bed and the bed
      // under the centre line.
      const layer = (color, o) => toyMat({ color, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: o, polygonOffsetUnits: o * 4 });
      // Graphite edges separate the pale roadbed from both snow and moor;
      // amber tread bands identify the graded route at normal play zoom.
      const edgeMat = layer(0x514c55, -1);
      const roadMat = environmentMaterial(this.game.culture === 'european' ? 'armor' : 'stone', { color: 0xb0a99b, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -12 });
      const centreMat = layer(plan?.kit ? 0xb5b0a2 : 0xc5b078, -5);
      const posts = [];
      for (const pts of site.switchbacks) {
        const entrance = pts.reduce((low, p) => p[2] < low[2] ? p : low, pts[0]);
        const marker = this._makeLabelSprite('↗', 'RAMP');
        marker.position.set(entrance[0], entrance[2] + 1.3, entrance[1]);
        g.add(marker);
        g.add(ribbon(pts, 1.85, 0.04, edgeMat));
        g.add(ribbon(pts, 1.55, 0.06, roadMat));
        // Broad transverse tread bands make the grade and each turn readable
        // at play zoom. These are paint, not extra collision obstacles.
        for (let q = 1; q < pts.length; q++) {
          const [ax, az, ah] = pts[q - 1], [bx, bz, bh] = pts[q];
          const L = Math.hypot(bx - ax, bz - az);
          if (L < 0.1) continue;
          const nx = -(bz - az) / L, nz = (bx - ax) / L;
          for (let d = 0.65; d < L - 0.3; d += 1.65) {
            const f = d / L, x = ax + (bx - ax) * f, z = az + (bz - az) * f, h = ah + (bh - ah) * f;
            g.add(ribbon([[x - nx * 0.55, z - nz * 0.55, h], [x + nx * 0.55, z + nz * 0.55, h]], 0.16, 0.08, centreMat));
          }
        }
        for (let q = 1; q < pts.length; q++) {
          const [ax, az, ah] = pts[q - 1], [bx, bz, bh] = pts[q];
          const L = Math.hypot(bx - ax, bz - az);
          const nx = -(bz - az) / L, nz = (bx - ax) / L;
          const n = Math.max(1, Math.round(L / 2.2));
          for (let k = q === 1 ? 0 : 1; k <= n; k++) {
            const f = k / n;
            const px = ax + (bx - ax) * f, pz = az + (bz - az) * f, ph = ah + (bh - ah) * f;
            for (const side of [-1, 1]) posts.push([px + nx * 1.15 * side, pz + nz * 1.15 * side, ph, k === n || k === 0]);
          }
        }
      }
      if (posts.length) {
        const postGeo = new THREE.CylinderGeometry(0.06, 0.08, 0.7, 5).translate(0, 0.35, 0);
        const capGeo = new THREE.OctahedronGeometry(0.11, 0).translate(0, 0.78, 0);
        const postMesh = new THREE.InstancedMesh(postGeo, toyMat({ color: 0x2f2a33 }), posts.length);
        const capMesh = new THREE.InstancedMesh(capGeo, new THREE.MeshBasicMaterial({ color: 0xffc35a }), posts.length);
        const M = new THREE.Matrix4();
        posts.forEach(([px, pz, ph, turn], k) => {
          const gy = this.map.groundY(px, pz);
          const y = Math.abs(gy - ph) < 0.6 ? Math.max(gy, ph) : ph;
          const sc = turn ? 1.3 : 1;
          M.makeScale(sc, sc, sc).setPosition(px, y, pz);
          postMesh.setMatrixAt(k, M);
          capMesh.setMatrixAt(k, M);
        });
        postMesh.castShadow = true;
        g.add(postMesh);
        g.add(capMesh);
      }
    }
    mergeStaticMeshes(g);
    return g;
  }

  // ---------------- city sites & hive nests ----------------

  _makeSiteMarkers() {
    // One beacon per site: gold flag, ground glow, floating name plaque
    // (src/site-beacon.js). The Labyrinth's single site is the one safe room
    // behind the hero, so its plaque says so instead of promising a city.
    const sanctuary = this.game?.mode === 'labyrinth';
    this.siteMarkers = [];
    for (let i = 0; i < this.map.sites.length; i++) {
      const s = this.map.sites[i];
      const beacon = buildSiteBeacon({
        name: (sanctuary && this.map.labyrinthLayout?.start?.label)
          || (this.game.level.castleFlagship && castleClaimNotes[s.referenceId]?.[0]) || s.name || `SITE ${i + 1}`,
        caption: sanctuary ? 'Sanctuary' : this.game.soloCastleExpansion ? 'Base site' : 'Founding site',
      });
      if (sanctuary && beacon.label) {
        // Center the sanctuary name over the clearing, away from the minimap.
        beacon.label.position.x = 0;
        beacon.label.position.z = 1.6;
        beacon.label.scale.multiplyScalar(.82);
      }
      beacon.group.position.set(s.x, this.map.groundY(s.x, s.z), s.z);
      beacon.groundAt = (x, z) => this.map.groundY(s.x + x, s.z + z) - beacon.group.position.y;
      for (const path of s.switchbacks || []) {
        const entrance = path.reduce((low, p) => p[2] < low[2] ? p : low, path[0]);
        const marker = this._makeLabelSprite('↗', 'RAMP');
        marker.position.set(entrance[0] - s.x, entrance[2] + 1.3 - beacon.group.position.y, entrance[1] - s.z);
        beacon.group.add(marker);
      }
      beacon.group.userData.siteRef=s.referenceId;beacon.group.userData.siteIdx=i;
      this.scene.add(beacon.group);
      this.siteMarkers.push(beacon);
    }
  }

  _clearSiteMarkers() {
    for (const m of this.siteMarkers || []) {
      this.scene.remove(m.group);
      this._disposeObject3D(m.group); // also frees the promoted PBR twins and the plaque canvas
    }
    this.siteMarkers = [];
    this._surveyed = null;
  }

  // Ride up to a flagged site and the ground tells you what it is. The three
  // sites on a map are different bargains — a shore with fewer ways in, a
  // crag shelf, ore inside the walls — so the player needs to be told which is
  // which before they commit the run to one.
  _surveySites() {
    if (!this._canFoundHere()) return;
    const h = this.myHero();
    if (!h || h.dead) return;
    if (this.map.referenceStudy && this.game.castlePlanVersion >= 1) return; // The persistent claim button now carries this scout report.
    this._surveyed = this._surveyed || new Set();
    this.map.sites.forEach((s, i) => {
      if (this._surveyed.has(i)) return;
      if ((h.x - s.x) ** 2 + (h.z - s.z) ** 2 > 10 * 10) return;
      this._surveyed.add(i);
      const siteName = s.name || `Site ${i + 1}`;
      // The Labyrinth's site is a Sanctuary: nothing to found there, so the
      // banner names the room and stops short of a build prompt.
      if (this.game.mode === 'labyrinth') {
        this.ui.showLocationBanner(`🏳️ ${siteName}`, s.hint || 'The only safe ground behind you.', 4200);
        return;
      }
      // Survey the ground the way a real siege engineer would: how much of the
      // wall line does the land itself already close?
      const survey = surveySite(this.map, s, { levelId: this.game.levelId, siteIdx: i });
      const pct = Math.round(survey.natural * 100);
      const wall = pct >= 45 ? `The land itself closes ${pct}% of the wall line — you build the gaps.`
        : pct >= 18 ? `Crag and wood close ${pct}% of the wall line; the rest you build.`
          : 'Open on nearly every side: you will be building the whole wall.';
      // The survey is the authoritative claim about this ground, so drop the
      // generic "open on every side" flavour when the wall line says otherwise.
      const hint = s.switchbacks?.length ? 'Raised site — enter by the marked switchback ramps. ' : (s.kind === 'crossroads' && pct >= 30) ? '' : `${s.hint || ''} `;
      this.ui.showLocationBanner(
        `🏳️ ${siteName}`,
        `${hint}${wall} A ${survey.plan.label} would stand here · stand on this ground and press Claim (or ${keyLabel(this.binds().build)}) · ${KEEP_PRICE} gold`,
        5600,
      );
    });
  }

  _makeNestMesh(n) {
    if (usesCinderSiegeArt(this.game)) {
      const hive = buildCinderHive(n.id, n.alive);
      hive.position.set(n.x, this.map.groundY(n.x, n.z), n.z);
      hive.userData.cinderAlive = n.alive;
      return hive;
    }
    // The hive: a breathing chitin boil, not a rock. Layered mounds under a
    // ribcage of grown spines, egg sacs glued to the flanks, glowing brood
    // fissures, and a ring of churned dead earth so it stains the map around
    // itself. Deterministic per nest id so peers agree on the dressing.
    const g = new THREE.Group();
    const vid = (n.id || 0) * 7919;
    const rot = (k) => ((vid >> k) % 628) / 100;
    const mat = (c, e = 0) => toyMat({ color: c, emissive: e ? c : 0x000000, emissiveIntensity: e });
    const HIDE = 0x3a2a4a, HIDE2 = 0x2c2038, VEIN = 0xb44dff, SAC = 0x8a5cc0, EARTH = 0x2e2433;

    // Churned dead-earth ring.
    const ringGeo = new THREE.CircleGeometry(3.1, 20);
    ringGeo.rotateX(-Math.PI / 2);
    const ring = new THREE.Mesh(ringGeo, toyMat({ color: EARTH, transparent: true, opacity: 0.85, depthWrite: false }));
    ring.position.y = 0.03;
    ring.receiveShadow = true;
    g.add(ring);

    const mound = new THREE.Mesh(new THREE.SphereGeometry(2.2, 12, 8), mat(HIDE));
    mound.scale.y = 0.55;
    mound.position.y = 0.4;
    mound.castShadow = true;
    g.add(mound);
    g.userData.mound = mound;
    // Secondary boils shoulder out of the main mound.
    for (let i = 0; i < 3; i++) {
      const a = rot(i) + i * 2.1;
      const boil = new THREE.Mesh(new THREE.SphereGeometry(0.7 + (i % 2) * 0.25, 9, 6), mat(i % 2 ? HIDE2 : HIDE));
      boil.scale.y = 0.6;
      boil.position.set(Math.cos(a) * 1.6, 0.35, Math.sin(a) * 1.6);
      boil.castShadow = true;
      g.add(boil);
    }
    // The grown ribcage: paired spines curving over the crown.
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + rot(3);
      const h = 1.2 + (i % 3) * 0.5;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.22 + (i % 2) * 0.08, h, 5), mat(HIDE2));
      spike.position.set(Math.cos(a) * 1.5, 0.75 + h * 0.25, Math.sin(a) * 1.5);
      spike.rotation.z = Math.cos(a) * 0.55;
      spike.rotation.x = -Math.sin(a) * 0.55;
      spike.castShadow = true;
      g.add(spike);
    }
    // Egg sacs glued low on the flanks — matte, faintly lit from within.
    for (let i = 0; i < 5; i++) {
      const a = rot(i + 1) + i * 1.35;
      const r = 1.9 + (i % 2) * 0.45;
      const sac = new THREE.Mesh(new THREE.SphereGeometry(0.24 + (i % 3) * 0.08, 7, 5), mat(SAC, 0.25));
      sac.scale.y = 1.25;
      sac.position.set(Math.cos(a) * r, 0.22, Math.sin(a) * r);
      sac.castShadow = true;
      g.add(sac);
    }
    // Brood fissures: the glow that tells you where to shoot.
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 1.1;
      const blob = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 6), mat(VEIN, 1.8));
      blob.scale.set(1, 0.55, 1.6);
      blob.position.set(Math.cos(a) * 1.1, 1.02, Math.sin(a) * 1.1);
      blob.rotation.y = -a;
      g.add(blob);
    }
    const maw = new THREE.Mesh(new THREE.SphereGeometry(0.5, 9, 6), mat(VEIN, 1.4));
    maw.scale.y = 0.4;
    maw.position.y = 1.42;
    g.add(maw);
    g.position.set(n.x, this.map.groundY(n.x, n.z), n.z);
    return g;
  }

  _syncNests(t) {
    if (!this.game) return;
    const cinder = usesCinderSiegeArt(this.game);
    this.nestMeshes = this.nestMeshes || new Map();
    for (const n of this.game.nests) {
      let mesh = this.nestMeshes.get(n.id);
      const drawNest = n.alive || (cinder && !n.offMap);
      if (mesh && (!drawNest || (cinder && mesh.userData.cinderAlive !== n.alive))) {
        this.scene.remove(mesh);
        this._disposeObject3D(mesh);
        this.nestMeshes.delete(n.id);
        mesh = null;
      }
      if (drawNest && !mesh) {
        mesh = this._makeNestMesh(n);
        this.scene.add(mesh);
        dressObject(mesh, this.tacticalVisuals?.preset?.materials !== 'lambert');
        this.nestMeshes.set(n.id, mesh);
      }
      const pulse = Math.sin(t * 2.2 + n.id * 2);
      if (mesh?.userData.mound) {
        const beat = 1 + pulse * 0.05;
        mesh.userData.mound.scale.set(beat, 0.55 * beat, beat);
      } else if (mesh?.userData.organ) {
        mesh.userData.organ.material.emissiveIntensity = 0.85 + pulse * 0.16;
      }
    }
  }

  // Field loot: a small floating find with its own icon over it. Hidden caches
  // are not drawn at all — you have to walk near them to spot them.
  _syncLoot(t) {
    if (!this.game) return;
    this.lootMeshes = this.lootMeshes || new Map();
    const live = new Set();
    const vision = this.game.loot.length ? fogVisionSources(this.game) : [];
    for (const l of this.game.loot) {
      const visible = !l.hidden && visibleInFog(vision, l.x, l.z);
      live.add(l.id);
      let mesh = this.lootMeshes.get(l.id);
      if (mesh) mesh.visible = visible;
      if (!visible) continue;
      if (!mesh) {
        const it = itemInfo(l.key);
        mesh = new THREE.Group();
        const gem = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.34, 0),
          toyMat({ color: 0xffd75e, emissive: 0xa8791a, emissiveIntensity: 0.6 }),
        );
        gem.castShadow = true;
        mesh.add(gem);
        mesh.userData.gem = gem;
        const label = this._makeLabelSprite(it ? it.icon : '📦', '');
        label.position.y = 1.5;
        label.scale.set(2.2, 1.1, 1);
        mesh.add(label);
        mesh.userData.label = label;
        mesh.userData.gy = this.map.groundY(l.x, l.z);
        mesh.position.set(l.x, mesh.userData.gy, l.z);
        this.scene.add(mesh);
        this.lootMeshes.set(l.id, mesh);
      }
      mesh.position.set(l.x, mesh.userData.gy + 0.55 + Math.sin(t * 2.4 + l.id) * 0.12, l.z);
      mesh.userData.gem.rotation.y = t * 1.4 + l.id;
    }
    for (const [id, mesh] of this.lootMeshes) {
      if (live.has(id)) continue;
      this.scene.remove(mesh);
      this._disposeObject3D(mesh);
      this.lootMeshes.delete(id);
    }
    const pointer = this._pointer;
    const browsing = this.lootMeshes.size && pointer?.in && !this.paused && !this.game.over && this.ui.overlayHidden()
      && !document.querySelector('dialog[open]') && document.elementFromPoint(pointer.x, pointer.y) === this.canvas;
    const loot = browsing ? this._lootUnderPointer(pointer.x, pointer.y) : null;
    this.ui.showItemTooltip('field-loot', loot?.key, pointer?.x, pointer?.y);
  }

  _lootUnderPointer(x, y) {
    if (!this.lootMeshes?.size) return null;
    const rect = this.canvas.getBoundingClientRect();
    const point = new THREE.Vector3();
    let best = null, distance = 20;
    for (const item of this.game.loot) {
      const mesh = this.lootMeshes.get(item.id);
      if (item.hidden || !mesh?.visible) continue;
      for (const height of [0, mesh.userData.label.position.y]) {
        point.copy(mesh.position);
        point.y += height;
        point.project(this.camera);
        if (point.z < -1 || point.z > 1) continue;
        const dx = rect.left + (point.x + 1) * rect.width / 2 - x;
        const dy = rect.top + (1 - point.y) * rect.height / 2 - y;
        const radius = Math.hypot(dx, dy);
        if (radius < distance) {
          best = item;
          distance = radius;
        }
      }
    }
    return best;
  }

  _clearLootMeshes() {
    for (const m of (this.lootMeshes || new Map()).values()) { this.scene.remove(m); this._disposeObject3D(m); }
    this.lootMeshes = new Map();
    this.ui.showItemTooltip('field-loot');
  }

  _clearNestMeshes() {
    for (const m of (this.nestMeshes || new Map()).values()) { this.scene.remove(m); this._disposeObject3D(m); }
    this.nestMeshes = new Map();
  }

  // Found the city at the nearest site — if the hero is standing on one.
  _canFoundHere() {
    return !!this.game && (this.game.commanderBases ? this.game.canFound(this.myPlayer) : this.game.phase === 'found');
  }

  // Claim a town: the flag clicked in its panel, or the nearest flag when B is
  // pressed. The simulation insists the hero stands on the ground (claimTown)
  // and answers a denied claim with an event the HUD explains.
  _tryFound(siteIdx = null, rideToSite = true) {
    const h = this.myHero();
    if (!h || h.dead || this.replay || this.mpRole === 'spectator' || this.paused || this.missionIntro
      || this.game?.castleCapture || !this._canFoundHere()) return;
    if (this.game.instantTownClaim && !this.game.commanderBases) {
      const index = Number.isInteger(siteIdx) ? siteIdx : nearbyTownClaim(this.game, this.myPlayer);
      const site = this.map.sites[index];
      if (!site) return;
      if (claimState(this.game, index, this.myPlayer).near) {
        this.issue({ t: 'found', s: index, p: this.myPlayer });
      } else if (rideToSite) {
        this.issue({ t: 'horder', k: 'move', x: site.x, z: site.z, p: this.myPlayer });
      }
      return;
    }
    let best = -1;
    if (Number.isInteger(siteIdx) && this.map.sites[siteIdx]) best = siteIdx;
    else {
      let bd = Infinity;
      this.map.sites.forEach((s, i) => {
        const d = (h.x - s.x) ** 2 + (h.z - s.z) ** 2;
        if (d < bd) { bd = d; best = i; }
      });
    }
    if (best < 0 || !this.map.sites[best]) {
      this.ui.showBanner('🏳️ No town chosen. Click a gold flag, then press Claim.', '', 2800);
      this.audio.deny();
      return;
    }
    const state = claimState(this.game, best, this.myPlayer);
    if (state.near) { this.issue({ t: 'found', s: best, p: this.myPlayer }); return; }
    this._rideAndClaim(best);
  }

  // Claim while far: ride to the flag first, through the player's own move
  // order, and press the claim the moment the hero stands on the town's
  // ground. Any other order the player gives drops the intent.
  _rideAndClaim(siteIdx) {
    const site = this.map.sites[siteIdx];
    // In a networked match the move order is applied at a lockstep window, so
    // the intent waits for it instead of reading as "steered elsewhere".
    this._claimRide = { site: siteIdx, since: this.game ? this.game.time : 0, applied: false };
    this.issue({ t: 'horder', x: site.x, z: site.z, p: this.myPlayer });
    this.ui.showBanner(`🏳️ Riding to ${site.name || 'the flag'} — the claim starts when you arrive · ${KEEP_PRICE} gold`, '', 2800);
  }

  _updateRideClaim() {
    const ride = this._claimRide;
    if (!ride) return;
    const drop = () => { this._claimRide = null; };
    if (this.replay || !this.game || this.game.phase !== 'found' || this.missionIntro) { drop(); return; }
    const h = this.myHero();
    if (!h || h.dead) { drop(); return; }
    const moving = h.orderKind === 'move' && h.orderX != null;
    if (moving) ride.applied = true;
    else if (ride.applied || this.game.time - ride.since > 3) { drop(); return; } // steered elsewhere, or the move never started
    if (!ride.applied) return;
    const state = claimState(this.game, ride.site, this.myPlayer);
    if (!state.near || state.progress > 0) return;
    drop();
    this.issue({ t: 'found', s: ride.site, p: this.myPlayer });
  }

  _startCoach(plan) {
    this._coach = freshCoach(plan);
    this._coachPaintKey = null;
    this._coachRecoveryTick = null;
    this._coachRecovery = null;
    this._coachOrigin = null;
    this._coachSawAttack = false;
    // Opening the card marks nothing: a first-time player who quits in the first
    // seconds still gets the lessons next match. The profile is marked only on
    // real progress (founding — see _paintCoach), completion, or skip.
    this._paintCoach();
  }

  _noteCoach(event) {
    if (!this._coach) return;
    this._coach = coachAdvance(this._coach, event);
    this._paintCoach();
  }

  _paintCoach() {
    if (!this._coach || coachComplete(this._coach)) {
      if (this._coach && coachComplete(this._coach)) {
        this.profile.tutorialDone = true;
        this._saveProfile();
      }
      this._coach = null;
      this.ui.hideCoach();
      return;
    }
    // First real progress: once the city stands, the lessons have landed and
    // never come back for this profile, however the match ends.
    if (this._coach.founded && !this.profile.tutorialDone) {
      this.profile.tutorialDone = true;
      this._saveProfile();
    }
    const binds = this.binds();
    const labels = Object.fromEntries(Object.entries({ build: 'build', defend: 'stance_defend',
      push: 'stance_push', north: 'move_up', west: 'move_left', south: 'move_down', east: 'move_right',
      ability: 'ability1', ability2: 'ability2', ability3: 'ability3', ability4: 'ability4',
      center: 'camera_center' }).map(([label, action]) => [label, keyLabel(binds[action])]));
    const step = this._coachRecovery || coachStep(this._coach, labels);
    if(step.id==='move' && this.game?.phase!=='found'){step.title='Lead your hero';step.body='Right-click the ground to move. Right-click an enemy to attack-move. Your party has already established the outpost.';}
    const siege = this.game?.firstSiege;
    if (['stances', 'attack', 'victory'].includes(step.id)) {
      if (siege?.stage === 'warning') step.title += ` · ${Math.max(0, Math.ceil(this.game.nests[siege.nestId]?.musterT || 0))}s`;
      if (siege?.stage === 'defend') step.title += ` · ${siege.waveIds.length} left`;
    }
    // The flag lesson names the nearest site that has no city yet (the founded
    // one is excluded) so the rider can match it to the world label and the
    // blinking minimap ring.
    const hero = this.myHero();
    const pointer = step.id === 'ride' ? ridePointer(this.map?.sites, hero?.x, hero?.z, this.game?.site) : null;
    this.ui.setCoach(step, this._coach.index, this._coach.steps.length, pointer?.text || '', this._coach.kicker);
  }

  _lookAt(x, z) {
    this._keepPeek = null;
    this._cameraPinned = false;
    this._recenter = false;
    // A minimap click or other manual look has to beat Follow. Holding Space
    // still follows until the key comes up; a later release must not re-pin.
    this._cameraHoldWasPinned = false;
    if (this._cameraLock) {
      this._cameraLock = false;
      this.ui.setCameraLock(false);
    }
    this.focus.x = x;
    this.focus.z = z;
  }

  _useCoachAction(expected) {
    if (!this._coach || this.replay || this.mpRole === 'spectator') return;
    const action = firstSiegeRecovery(this.game, this.myPlayer, coachStep(this._coach)?.id)?.action;
    if (!action || action.kind !== expected.kind || action.id !== expected.id) return;
    if (action.kind === 'approve-home') {
      if (this.netMode || this.paused || this._zoneArmed || !this.ui.overlayHidden()) return;
      this.issue({ t: 'builderZone', p: this.myPlayer, ids: action.ids, on: true });
      return;
    }
    if (action.kind === 'plot') {
      const plot = this.game.plots.find(plot => plot.id === action.id);
      if (!plot || !this.game._ownsPlot(this.myPlayer, plot)) return;
      this._clearSelection();
      this._buildSiteIdx = null;
      this._buildPlotId = plot.id;
      this._buildCardOpen = true;
      this._lookAt(...this.game.plotCenter(plot));
      this._paintBuildCard(this.myHero());
      this.ui.focusBuildCard();
    } else {
      this._lookAt(action.x, action.z);
    }
  }

  _skipCoach() {
    this._coach = null;
    this.profile.tutorialDone = true;
    this._saveProfile();
    this.ui.hideCoach();
  }

  _startTutorial() {
    this._tutT=0;
    if(this.game?.castleCapture){
      const touch=matchMedia('(pointer: coarse)').matches;
      this._tut={steps:[[1.5,'move'],[5,'found'],[23,'expand'],[45,'takeover']].map(([time,key])=>[time,()=>occupationHint(this.game,this.myPlayer,key,touch)]),i:0};
      return;
    }
    const binds = this.binds();
    const build = keyLabel(binds.build);
    const push = keyLabel(binds.stance_push);
    const tower = keyLabel(binds.tower_priority);
    const steps = [
      [1.5, '🕹️ Right-click the ground to move. Right-click an enemy to attack. Hold SHIFT to sprint.'],
      [5, `🏳️ This land is unclaimed! Ride to a gold flag — the rings blink on your minimap — stand on its ground and press Claim (or ${build} for the nearest flag). ${this.game.instantTownClaim ? 'Claim to build the Keep immediately' : `Hold it ${CLAIM_SECONDS}s: the first hero there owns the town`} · ${KEEP_PRICE} gold.`],
      [14, `💰 Click a glowing foundation and choose Build — it works from anywhere (or press ${build} for the nearest one). Pay the price, then wait while it rises.`],
      [24, `⚔️ Every gate is a ward: towers to hold it and a camp to muster at it. Press ${push} and those squads push out along the lanes on their own.`],
      [30, '🧱 Crag, water and deep wood are already wall — you only pay for the gaps. Out on the approaches, a fence across a pass costs almost nothing and funnels them into your tower.'],
      [36, this.game?.ironRain ? '🚩 Capture ground, then build a Forward Camp to extract its resources. Defend it to keep the income.' : '🚩 Stand on a lane node with no enemies nearby to take it. Held nodes pay you and let you raise a Forward Camp.'],
      [48, this.game?.ironRain ? '🔥 Destroy bases to stop their reinforcements. The last base deploys its commander when attacked.' : '🔥 Every hive keeps mustering until you raze it. Raze them all, then break the counterattack.'],
      [62, `🔧 Click a damaged building and choose Repair. Select a tower and press ${tower} to change what it shoots.`],
    ];
    // The labyrinth trials have no colony, no gold and no army: base-building
    // advice there is noise. Give them their own opening notes.
    const center = keyLabel(binds.camera_center);
    const touch = window.matchMedia('(pointer: coarse)').matches;
    const labSteps = [
      [5, touch ? 'Tap open ground to move. Tap a visible enemy and choose Attack.'
        : `Right-click to move or attack. Hold Shift to sprint. Press ${center} to find your hero.`],
      [14, 'Break a chamber’s heart to earn a blessing. At each fork, entering a room seals the other path.'],
    ];
    this._tut = { steps: this.game?.mode === 'labyrinth' ? labSteps : steps, i: 0 };
  }

  async _initAuth() {
    try {
      const status = await this.auth.init();
      await this._applyAuth(status);
      this.auth.onAuthChange((next) => {
        this._applyAuth(next).catch((err) => {
          console.warn('auth sync failed', err);
          this.ui.setAccount({ ...this.auth.status(), error: 'Profile sync failed. Try again.' });
        });
      });
    } catch (err) {
      console.warn('auth init failed', err);
      this.authStatus = {
        ready: true,
        enabled: false,
        signedIn: false,
        reason: 'config_error',
        error: err.message || 'Cloud sign-in failed.',
      };
      this.ui.setAccount(this.authStatus);
      if(this._returnCustom)this._resumeCustomBrowser();
    }
  }

  _resumeCustomBrowser() {
    this._returnCustom=false;
    try { sessionStorage.removeItem('zillions-return-custom'); } catch {}
    this._authenticatedEntryHandled=true;
    this._openCustomGames();
  }

  async _applyAuth(status) {
    this.authStatus = status;
    if(!status.signedIn){clearTimeout(this._presenceBadgeExpiry);this.ui.setPlayersOnline(null);}
    if (status.signedIn) {
      // Auth emits USER_UPDATED while chapter/roster writes are in flight.
      // An older hydration must not replace the founder/companion being saved.
      if (this._chapterSaving || this._founderCreating || this._chapterRecruiting) return;
      await this.auth.ensureProfile(this.profile);
      const cloud = this.auth.profileFromBundle(await this.auth.loadProfileBundle());
      if (this._chapterSaving || this._founderCreating || this._chapterRecruiting) return;
      if (cloud) {
        this.profile = { ...this.profile, ...cloud, name: cloud.name || this.profile.name };
      }
      normalizeMmoCharacters(this.profile);
      for (const entry of this.profile.mmoCharacters || []) quarantineForAuthoritativeLoad(entry);
      const character = selectedMmoCharacter(this.profile);
      if (character) {
        if (!this.ui._customBattle) this.ui.selectedHero = character.proxyHero;
        this.profile.lastHero = character.proxyHero;
        try { await this._ensureAuthoritativeEconomy(character, { persistProfile: false }); }
        catch { this.ui.showBanner('Online inventory is unavailable. Legacy gear remains archived and no changes were made.', 'bad', 3200); }
      }
      // Claim any match the server never confirmed (closed tab, offline).
      this._flushPendingMatches().catch((err) => console.warn('pending match flush failed', err));
      this._flushPendingDaily().catch((err) => console.warn('pending daily flush failed', err));
      this._syncAccountUpgrades().catch((err) => console.warn('account upgrade sync failed', err));
      // Auth events are read/hydration boundaries. Persisting account metadata
      // here calls auth.updateUser(), which emits another auth event and used
      // to recurse until Supabase rate-limited /auth/v1/user.
      this._storeProfileLocally();
      this.ui.setProfile(this.profile);
      this.ui.setCampaign(this.profile.campaign || 0);
      if (this.profile.lastHero && !this.ui._customBattle) this.ui.preselectHero(this.profile.lastHero);
      const cloudSave = await this.auth.loadLatestSave();
      if (cloudSave?.snap) {
        try { localStorage.setItem('zillions_save', JSON.stringify(cloudSave)); } catch { /* ignore */ }
        const compatible = this._loadSave();
        this.ui.setContinue(compatible?.snap || null);
      }
    } else if (status.enabled) {
      document.querySelector('#friend-party-dialog')?.close();
      this.ui.root.querySelector('#social-panel')?.close();
      clearInterval(this._socialTimer);
      this.lobby?.disconnect?.();
      this.lobby = null;
      this.ui.lobbyFriends([]); this.ui.socialParty(null);
      this._authenticatedEntryHandled = false;
    }
    this.authStatus = this.auth.status({ error: status.error, reason: status.reason });
    this.ui.setAccount(this.authStatus);
    // Account presence and incoming invitations exist before opening Social.
    if (this.authStatus.signedIn && !this.authStatus.needsUsername) void this._openLobby();
    // A shared replay owns the screen. Account hydration above still ran.
    if (this._replayBoot) return;
    if (this._returnCustom && status.ready && !status.needsUsername) {
      this._resumeCustomBrowser(); return;
    }
    const retry = this._consumeBootRetry(status);
    if (retry) {
      this._authenticatedEntryHandled = true;
      this.ui._accountAccepted = true;
      if (!status.signedIn) {
        this._guestSession = true;
        this.ui.noteGuestSession();
      }
      this.ui.selectedLevel = retry.level;
      this.ui.selectedMode = 'campaign';
      this.ui.selectedHero = retry.hero;
      this.ui.selectedDiff = retry.difficulty;
      setTimeout(() => this.startGame(retry.difficulty || 'normal', retry.hero), 0);
      return;
    }
    // Keep the current menu when an account finishes loading. A stale world
    // marker must not route username setup through the old character screen.
    if (!WORLD_PLAY_ENABLED && status.signedIn && !status.needsUsername && !this._authenticatedEntryHandled) {
      this._authenticatedEntryHandled = true;
      this.ui._accountAccepted = true;
      sessionStorage.removeItem('zillions-return-to-world');
      // The title stays up. Play is the way into a custom game.
      return;
    }
    if (WORLD_PLAY_ENABLED && status.signedIn && sessionStorage.getItem('zillions-return-to-world') === '1') {
      sessionStorage.removeItem('zillions-return-to-world');
      // Returning from a finished run: straight back to mission select.
      // No character yet (created mid-session edge)? Land on the roster,
      // one click from making one — never a dead title screen.
      const returning = selectedMmoCharacter(this.profile);
      this._authenticatedEntryHandled = true;
      this.ui._accountAccepted = true;
      if (returning) setTimeout(() => this.ui._showScreen('main'), 0);
      else setTimeout(() => this.ui.showCharacterCreator(), 0);
      return;
    }
    // WoW grammar: authentication ends at Character Select. The player chooses
    // who enters; the generic signed-out title never doubles as account home.
    if (status.signedIn && !status.needsUsername && !this._authenticatedEntryHandled
      && this._guestSession && !this._quickCommitted && !selectedMmoCharacter(this.profile)
      && this.ui._lastScreen === 'quick') {
      this._authenticatedEntryHandled = true;
      return;
    }
    if (status.signedIn && !status.needsUsername && !this._authenticatedEntryHandled) {
      this._authenticatedEntryHandled = true;
      this.ui._accountAccepted = true;
      if (selectedMmoCharacter(this.profile)) setTimeout(() => {this.ui._showScreen('main');if(sessionStorage.getItem('zillions-party-invite'))this._openFriendParty();}, 0);
      else setTimeout(() => this.ui.showCharacterCreator(), 0);
    }
  }

  _restartOrReturn() {
    const game = this.game;
    // Active shared matches use the confirmed End Match or Leave action.
    if (this.netMode && game && !game.over) return;
    if (this.netMode || this.onlineMode || this.lobby?.game) {
      if (!this._customBattle && game?.over && game.mode === 'campaign' && selectedMmoCharacter(this.profile)) {
        try { sessionStorage.setItem('zillions-return-to-world', '1'); } catch { /* blocked storage */ }
      }
      if (this._customBattle) return this._leaveOnlineMatch();
      location.reload();
      return;
    }
    if (game && !game.over && this._match?.world) {
      this.ui.showBanner('This battle belongs to your fleet. Resume it, or return to the world to withdraw.','info',6000);return;
    }
    if (game && !game.over) {
      if (this._practice?.game === game) return this._retryPractice();
      const diff = game.diffKey || 'normal';
      // A rematch bypasses setup. Restart from Pause must retain its bots too.
      const lineup = this._customBattle && (this._soloSession || game.heroSetups.length > 1) ? structuredClone(game.heroSetups) : null;
      const hero = lineup?.[0].k || this.ui.selectedHero;
      const mode = game.mode;
      const level = game.levelId;
      const guided = this.ui.guide?.game === game && this.ui.guide.opening;
      const session = this._soloSession;
      if (session) discardSolo(session);
      const seedRun = this._seedRun;
      this._leaveSoloMatch();
      if (session) this._soloSession = { map: session.map };
      if (seedRun) {
        this._startingSeedRun = { soloTrial: game.soloTrial };
        this._forcedSeed = game.rngSeed;
      }
      this.ui.selectedMode = mode;
      this.ui.selectedLevel = level;
      if (guided) return this.playArcadeMap({ level, mode, localLineup:lineup, guided:true });
      this.startGame(diff, hero, null, null, lineup);
      return;
    }
    if (game?.conquest || game?.mode === 'daily') return this._returnToBriarford();
    const custom = this._customBattle;
    const campaign = !custom && !!(game?.over && game.mode === 'campaign' && selectedMmoCharacter(this.profile));
    this._leaveSoloMatch(custom ? 'custom' : 'characters');
    if (custom) { this._customBattle = false; this._openCustomGames(); }
    else if (campaign) this.ui.showOverworld();
    else {
      this.ui._playTab = 'campaign';
      this.ui._showScreen('main');
    }
  }

  _enterLeaderWorld() {
    if (this.game && !this.game.over) return;
    const character=selectedMmoCharacter(this.profile);
    if (!character) {this.ui.showCharacterCreator();return;}
    // The selected character enters the persistent strategic layer.
    this._openOverworld();
  }

  async _showStrategicWorld() {
    if(this._localFleetReturn){try{await this._localFleetReturn();this._localFleetReturn=null;}catch{this.ui.showBanner('Fleet return is waiting for browser storage. Keep this tab open and retry.','bad',7000);}}
    if(this.ui.nav.current()?.name!=='overworld')return;
    const character = selectedMmoCharacter(this.profile);
    if (!character) return;
    if (!this.strategicMap) this.strategicMap = new StrategicMap(this.ui.root.querySelector('#screen-overworld'), {
      character: () => selectedMmoCharacter(this.profile),
      signedIn: () => !!this.auth?.isSignedIn(),
      cleared: () => Number(this.profile.campaign || 0),
      onBack: () => this.ui._showScreen('main'),
      onTrade: () => this.ui.showCharacterSheet('shop'),
      savedEncounter: () => {const s=this._loadSave();return s?.match?.world?.encounter||s?.world?.encounter;},
      onResume: () => this.continueGame(),
      onCoop: async (level,encounter,troops,room) => {
        const character=selectedMmoCharacter(this.profile);
        this._worldEncounter={id:encounter,troops,level,characterId:character.id,local:false};
        this.ui.selectedMode='campaign';this.ui.selectedLevel=level;this.ui._customBattle=false;
        try {
          if(room){const lobby=await this._openLobby();if(lobby.game?.id===room.id){this.ui.showSetup({online:lobby.game,mode:lobby.game.mode});this._onRoomUpdate(lobby.game);return;}if(lobby.game)throw new Error('Leave your current battle lobby first.');const row=await lobby.findByCode(room.code);if(!row)throw new Error('This encounter room has closed. Withdraw from the encounter, then prepare a new battle.');await this.joinOnlineGame(row);}
          else {if(this.lobby?.game)throw new Error('Leave your current battle lobby first.');await this.createOnlineGame('private');if(!this.lobby?.game)throw new Error('Could not open encounter room.');await worldRequest('room',{characterId:character.id,requestId:crypto.randomUUID(),target:{id:this.lobby.game.id,actors:[this.auth.user.id]}});}
        }catch(e){this.ui.showBanner(e.message||'Could not open the encounter room. Return to the world and retry.','bad',6000);}
      },
      onBattle: (level, encounter, troops) => {
        this._worldEncounter = {id:encounter,troops,level,characterId:selectedMmoCharacter(this.profile)?.id,local:!this.auth?.isSignedIn()};
        this.ui.showSetup({mode:'campaign',level});
      },
    });
    this.strategicMap.show();
  }

  _openOverworld() {
    if (!WORLD_PLAY_ENABLED) return;
    if (this.game && !this.game.over) return;
    if (this.auth?.isSignedIn() && !selectedMmoCharacter(this.profile)) {
      this.ui.showCharacterCreator();
      return;
    }
    this.ui._customBattle = false;
    this.ui.preselectHero(selectedMmoCharacter(this.profile)?.proxyHero);
    this.ui.showOverworld();
  }

  // Solo returns drop the battlefield and rebuild the menu scene in place.
  // A live room still reloads: WebRTC seats, the lockstep inbox, and the
  // host's ready barrier are not safe to reconstruct mid-page.
  _retryPractice(mastery = this._practice?.mastery) {
    const g=this.game;
    if (this._startLock || !g?.conquest || this._practice?.game !== g || this.netMode || this.replay || g.over) return;
    this._releaseBattleInput();
    this._earlyCast=null;
    this._heroRoute?.clear();
    // Reuse the level, participants and battle seed. Launch through the
    // normal local reset so no cast, fog or temporary summon survives.
    return this._launchPrepared(g.diffKey, g.hero.key, g.mode, false,
      structuredClone(g.heroSetups), { seed:g.rngSeed, mastery });
  }

  _finishPractice(browse) {
    if (this._practice?.game !== this.game || !this._practice || this.netMode || this.replay) return;
    const key = this.game.heroes[0].key;
    this._returnToBriarford();
    if (browse) this.ui.openPracticeHall(key);
  }

  _quitToMenu() {
    if (this.netMode || this.onlineMode || this.lobby?.game) return this._leaveOnlineMatch();
    if (this.game?.conquest || this.game?.mode === 'daily') return this._returnToBriarford();
    const custom = this._customBattle;
    if (this._soloSession && !this.game?.over && !this._autosave(true)
        && !window.confirm('This browser could not save your run. Quit anyway and lose the latest progress?')) return;
    this._leaveSoloMatch(custom ? 'custom' : 'characters');
    if (custom) { this._customBattle=false; return this._openCustomGames(); }
    this.ui._playTab = 'campaign';
    this.ui._showScreen('main');
  }

  _leaveSoloMatch(destination = 'characters') {
    this._setMatchGuide(false);
    this._practice?.dispose();
    this._practice = null;
    this._soloSession = null;
    this._loadingZoom = false;
    this.paused = false;
    this.missionIntro = null;
    this._pendingLessons = false;
    this._coach = null;
    this._tut = null;
    this._attackMoveArmed = false;
    this._rallyArmed = false;
    this._zoneArmed = false;
    this._crewSelected = false;
    this._pointer = null;
    this.keys.clear();
    this._keepPeek = null;
    this._recenter = false;
    this._camDistTarget = null;
    this.shake = 0;
    this.acc = 0;
    this.replay = null;
    this._netPumpStop();
    this._clearWorldMeshes();
    this._clearNodeMarkers();
    this._rememberCulledProps(null);
    if (this.terrain) { this.scene.remove(this.terrain); this._disposeObject3D(this.terrain); this.terrain = null; }
    if (this.fogOfWar) {
      this.scene.remove(this.fogOfWar.mesh);
      this.fogOfWar.mesh.geometry.dispose();
      this.fogOfWar.buildingSight.dispose();
      this.fogOfWar.exploredSight.dispose();
      this.fogOfWar.material.dispose();
      this.fogOfWar = null;
    }
    for (const fx of this.blockFx || []) { this.scene.remove(fx.mesh); this._disposeObject3D(fx.mesh); }
    this.blockFx = [];
    this.game = null;
    this.map = null;
    this.netMode = false;
    this.pointerLock?.release();
    this.mpRole = null;
    this.ui.hideMatchChrome();
    this.ui.nav.leaveMatch(destination);
    this.showLoginBackdrop();
  }

  _consumeBootRetry(status) {
    const unlocked = Math.min(LEVELS.length, Number(this.profile?.campaign || 0) + 1);
    if (status?.signedIn && status.needsUsername) {
      clearRetry(sessionStorage);
      return null;
    }
    const signedIn = !!(status?.signedIn && !status.needsUsername);
    const character = signedIn ? selectedMmoCharacter(this.profile) : null;
    const allowedHeroes = signedIn
      ? (character?.proxyHero ? [character.proxyHero] : [])
      : localRetryHeroes(this.profile, this.ui.selectedHero);
    return consumeRetry(sessionStorage, { allowedHeroes, maxLevel: unlocked });
  }

  _retryMission() {
    if (this._match?.world) return this._restartOrReturn();
    const unlocked = Math.min(LEVELS.length, Number(this.profile?.campaign || 0) + 1);
    const hero = this.ui.selectedHero;
    if (!retryAllowed({
      netMode: !!this.netMode, mode: this.game?.mode, levelId: this.game?.levelId, unlocked, hero,
    }) || !this.game?.over) {
      clearRetry(sessionStorage);
      return this._restartOrReturn();
    }
    if (this.auth?.isSignedIn()) {
      const character = selectedMmoCharacter(this.profile);
      if (!character?.proxyHero || hero !== character.proxyHero) {
        clearRetry(sessionStorage);
        return this._restartOrReturn();
      }
    }
    // Preserve the exact mission setup across the clean reload. Startup already
    // owns authentication/profile hydration; the retry marker is consumed once
    // that entry path is ready instead of trying to reuse stale scene state.
    const stored = storeRetry(sessionStorage, {
      difficulty: this.game.diffKey, hero: this.ui.selectedHero,
      level: this.game.levelId, mode: this.game.mode,
    });
    if (stored) location.reload();
    else this._restartOrReturn();
  }

  async _signIn() {
    try {
      this.audio.init();
      await this.auth.signInWithGoogle();
    } catch (err) {
      this.ui.setAccount({ ...this.auth.status(), error: err.message || 'Google sign-in failed.' });
    }
  }

  async _signInWithEmail(email) {
    try {
      this.audio.init();
      const address = await this.auth.signInWithEmail(email);
      this.ui.showBanner(`Check ${address} for your secure sign-in link.`, '', 8000);
      const status = this.ui.root.querySelector('#account-status');
      if (status) status.textContent = 'Sign-in link sent. Check your email to continue.';
    } catch (error) {
      this.ui.showBanner(`Sign-in failed: ${error.message}`, 'bad', 6000);
    } finally {
      this.ui._clearBusy();
    }
  }

  async _signOut() {
    try {
      this._authenticatedEntryHandled = false;
      await this.auth.signOut();
      await this._applyAuth(this.auth.status());
    } catch (err) {
      this.ui.showBanner(err.message || 'Could not log out. Try again.', 'bad', 3600);
    }
  }

  async _claimUsername(username) {
    try {
      await this.auth.setUsername(username);
      const cloud = this.auth.profileFromBundle(await this.auth.loadProfileBundle());
      if (cloud) {
        this.profile = { ...this.profile, ...cloud, name: cloud.name || this.profile.name };
        normalizeMmoCharacters(this.profile);
        this._saveProfile();
        this.ui.setProfile(this.profile);
        this.ui.setCampaign(this.profile.campaign || 0);
      }
      await this._applyAuth(this.auth.status());
    } catch (err) {
      this.ui.setAccount({
        ...this.auth.status(),
        signedIn: true,
        needsUsername: true,
        error: err.message || 'Could not claim that username.',
      });
    }
  }

  // ---------------- co-op networking ----------------

  issue(cmd) {
    if (this.replay) return;
    if (!this.game || this.missionIntro) return;
    if (this.mpRole === 'spectator') return;
    if (this.game.conquest && cmd.p === this.myPlayer) {
      this._practice?.command(cmd);
      if (this.ui.guide?.waiting && startsPractice(cmd)) this.ui.guide.dismiss();
      const hud = this.ui.banners;
      if (hud?.returnPlan && (cmd.t === 'hhalt' || cmd.t === 'horder'
          || (!this.myHero()?.dead && (cmd.t === 'cast' || cmd.t === 'dodge' || (cmd.t === 'hdir' && (cmd.x || cmd.z)))))) {
        hud.returnPlan = null;
      }
      if (this._earlyCast && (['horder','hhalt','focus','dodge','cast'].includes(cmd.t)
        || (cmd.t === 'hdir' && (cmd.x || cmd.z)))) this._earlyCast = null;
      if (cmd.t === 'horder') this._heroRoute ||= new HeroRoute();
      this._heroRoute?.issued(cmd, this.game.time);
    }
    if (!this.netMode) { this.game.exec(cmd); return; }
    if (this.mpRole === 'host') this.outbox.push(cmd);
    else if (this._snapshotGuest) this._snapshotGuest.issue(cmd, performance.now(), this.net);
    else this.net.send({ t: 'cmd', c: cmd });
  }

  _loadProfile() {
    try {
      return {
        name: '', games: 0, wins: 0, kills: 0, bestDay: 0, lastHero: null, tutorialDone: false,
        campaignHeroes: {}, relics: [], questsDone: {}, mmoCharacters: [], mmoCharacterId: null,
        ...JSON.parse(localStorage.getItem('zillions_profile') || '{}'),
      };
    } catch { return { name: '', games: 0, wins: 0, kills: 0, bestDay: 0, lastHero: null, campaignHeroes: {}, relics: [], questsDone: {}, mmoCharacters: [], mmoCharacterId: null }; }
  }

  async _saveChapter(draft) {
    if (this.game || this._chapterSaving) return;
    const chapter = chapterIdentity({ ...draft, founderId: chapterFounder(this.profile)?.id });
    if (!chapter.name) { this.ui.showBanner('Give your chapter a name.', 'bad', 2500); return; }
    this._chapterSaving = true;
    try {
      this.profile.chapter = chapter;
      const founder = chapterFounder(this.profile);
      if (founder && this.auth?.isSignedIn()) await this._ensureAuthoritativeEconomy(founder, { persistProfile: false });
      this._storeProfileLocally();
      if (this.auth?.isSignedIn()) await this.auth.syncLocalProfile(this.profile);
      this.ui.setProfile(this.profile);
      this.ui._showScreen('main');
      if (!chapterFounder(this.profile)) this.ui.showCharacterCreator();
      else this.ui.showBanner(`${chapter.name} is ready. Choose your next conquest.`, '', 3000);
    } catch (err) {
      this.ui.showBanner('Chapter could not sync. Your changes are kept here; save again to retry.', 'bad', 5000);
    } finally {
      this._chapterSaving = false;
      this.ui._clearBusy();
    }
  }

  async _recruitChapterLeader(key, { persist = true } = {}) {
    if (this.game || this._chapterRecruiting) return;
    if (!(leaderRecord(this.profile,key) ? leaderAvailable(this.profile,key) : recruitmentAllowed(this.profile,key))) { this.ui.showBanner('This recruit needs a compatible chapter culture and the required conquest.', 'bad', 3000); return; }
    this._chapterRecruiting = true;
    try {
      let character = leaderRecord(this.profile, key);
      if (!character) {
        const leader = CHAPTER_LEADERS.find(l => l.key === key);
        character = makeMmoCharacter(HEROES[key].name, leader.classKey, chapterIdentity(this.profile.chapter).color);
        character.id = `chapter_${key}_v1`;
        character.chapterLeader = key;
        character.proxyHero = key;
        character.firstHourGuideDismissed = true;
        if (!addMmoCharacter(this.profile, character)) throw new Error('roster_full');
      }
      this.profile.mmoCharacterId = character.id;
      this.profile.lastHero = character.proxyHero;
      this.ui.selectedHero = character.proxyHero;
      if (this.auth?.isSignedIn()) await this._ensureAuthoritativeEconomy(character, { persistProfile: false });
      if (persist) {
        this._storeProfileLocally();
        if (this.auth?.isSignedIn()) await this.auth.syncLocalProfile(this.profile);
        this.ui.setProfile(this.profile);
      }
      return character;
    } catch (err) {
      this.ui.showBanner(err?.message === 'roster_full' ? 'The roster is full. Your existing leaders and equipment have been preserved.' : 'Recruitment could not sync. Select this leader again to retry.', 'bad', 5000);
      throw err;
    } finally { this._chapterRecruiting = false; }
  }

  async _selectMmoCharacter(id) {
    this._worldEncounter=null;
    normalizeMmoCharacters(this.profile);
    const character = this.profile.mmoCharacters.find((entry) => entry.id === id);
    if (!character) return;
    if (character.chapterLeader && !leaderAvailable(this.profile, character.chapterLeader)) return;
    this.profile.mmoCharacterId = character.id;
    this.profile.lastHero = character.proxyHero;
    this.ui.selectedHero = character.proxyHero;
    if (this.auth?.isSignedIn() && !Number.isFinite(character.authoritativeBalance)) {
      try { await this._ensureAuthoritativeEconomy(character); }
      catch {
        this.ui.showBanner('Online inventory is unavailable. This character is using no persistent gear.', 'bad', 3000);
      }
    }
    this._saveProfile();
    this.ui.setProfile(this.profile);
  }

  _playAsGuest() {
    this.audio.init();
    const signedIn = !!this.auth?.isSignedIn() && !this.auth.status().needsUsername;
    if (!signedIn) {
      this._guestSession = true;
      this.ui.noteGuestSession();
    }
    const returning = !!(chapterFounder(this.profile) || this.profile.quickSetupDone);
    this.ui._accountAccepted = true;
    if (returning) {
      this.ui._showScreen('main');
      return;
    }
    this.ui.showQuickSetup(normalizeQuickSetup({
      chapterName: this.profile.chapter?.name || QUICK_DEFAULTS.chapterName,
      founderName: QUICK_DEFAULTS.founderName,
      army: this.ui.selectedCulture,
      color: this.profile.chapter?.color,
      emblem: this.profile.chapter?.emblem,
    }));
  }

  async _quickStart(raw, { invite = false } = {}) {
    if (this.game || this._quickCommitted) return;
    const draft = normalizeQuickSetup(raw);
    this._quickCommitted = true;
    this.ui.selectedCulture = draft.army;
    this.ui.selectedDiff = draft.difficulty;
    this.ui._diffPicked = true;
    this.ui.selectedMode = 'campaign';
    this.ui.selectedLevel = Math.min(LEVELS.length, Math.max(1, Number(this.profile.campaign || 0) + 1));
    try { localStorage.setItem('zillions.culture', draft.army); } catch { /* private mode */ }
    try {
      if (!chapterIdentity(this.profile.chapter).name) {
        this.profile.chapter = chapterIdentity({ ...this.profile.chapter, name: draft.chapterName, color: draft.color, emblem: draft.emblem });
      }
      if (!chapterFounder(this.profile)) {
        await this._createMmoCharacter({ name: draft.founderName, appearance: draft.color, raceKey: 'human', customization: {}, quiet: true });
      }
      if (!chapterFounder(this.profile)) throw new Error('founder_missing');
      const character = await this._bindDeployedLeader(draft.leader);
      if (!character?.proxyHero) throw new Error('leader_missing');
      this.profile.quickSetupDone = true;
      this._storeProfileLocally();
      if (this.auth?.isSignedIn()) await this.auth.syncLocalProfile(this.profile);
      this.ui.setProfile(this.profile);
      this._skipMissionIntro = true;
      this.ui.selectedLeader = draft.leader;
      this.ui.selectedHero = character.proxyHero;
      if (invite) {
        await this._openShareLobby();
        return;
      }
      await this.startGame(draft.difficulty, character.proxyHero);
    } catch (err) {
      this._quickCommitted = false;
      this.ui._clearBusy();
      this.ui.showBanner('The siege could not start. Your names are still here.', 'bad', 3600);
      console.warn('quick start failed', err);
    }
  }

  async _createMmoCharacter({ name, appearance, raceKey, customization, faction, quiet = false } = {}) {
    if (this.game || this._founderCreating) return;
    const clean = String(name || '').trim().slice(0,18);
    if (!clean) { this.ui.showBanner('Choose a leader name.', 'bad', 2200); return; }
    const founder = chapterFounder(this.profile);
    const identity = chapterIdentity(this.profile.chapter);
    if (!identity.name) this.profile.chapter = chapterIdentity({ ...faction, name: String(faction?.name || '').trim() || `${clean}'s expedition` });
    this._founderCreating = true;
    const character = makeMmoCharacter(clean, 'vanguard', appearance, raceKey, customization);
    try {
      if (!addMmoCharacter(this.profile, character)) throw new Error('roster_full');
      this.profile.chapter = chapterIdentity({ ...this.profile.chapter, founderId: founder?.id || character.id });
      this.profile.lastHero = character.proxyHero;
      this.ui.selectedHero = character.proxyHero;
      this._storeProfileLocally();
      if (this.auth?.isSignedIn()) {
        await this._ensureAuthoritativeEconomy(character, { persistProfile: false });
        await this.auth.syncLocalProfile(this.profile);
      }
      this.ui.setProfile(this.profile);
      if (!quiet) {
        this.ui._showScreen('main');
        this.ui.showBanner(`${clean} is ready. Enter the world when you are ready.`, '', 3000);
      }
    } catch (err) {
      this.ui.setProfile(this.profile);
      this.ui._showScreen('main');
      if (err?.message === 'roster_full') {this.ui.showBanner('Your character roster is full.', 'bad', 4000);return;}
      this.ui._showCharacterCreator();
      this.ui.showBanner('Character could not sync. Your character is preserved here; save the campaign banner to retry.', 'bad', 5000);
    } finally { this._founderCreating = false; }
  }

  async _ensureAuthoritativeEconomy(character, { persistProfile = true } = {}) {
    if (!this.auth?.isSignedIn()) return null;
    character = this.profile.mmoCharacters?.find((entry) => entry.id === character?.id) || character;
    let result;
    try {
      result = await loadAuthoritativeEconomy(character);
    } catch (error) {
      if (!String(error?.message || '').includes('character_not_found')) throw error;
      archiveLegacyOfflineEconomy(character);
      result = await registerAuthoritativeCharacter(character);
    }
    if (result?.ok) {
      applyEconomySnapshotToProfile(this.profile, character, result);
      const current = this.profile.mmoCharacters?.find((entry) => entry.id === character.id);
      this.profile.metaCurrency = current?.authoritativeBalance ?? this.profile.metaCurrency;
      if (persistProfile) this._saveProfile();
    }
    return result;
  }

  // The signed-in upgrade tree lives on the server. The first time an account
  // signs in with a local (guest) tree, it is offered once; the server grants
  // what fits its cap and never imports local Alloy.
  async _syncAccountUpgrades() {
    if (!this.auth?.isSignedIn()) return null;
    let state = await accountUpgradeRequest('state');
    if (!state?.ok) return null;
    const localNodes = Object.keys(loadMeta().nodes || {});
    if (!state.imported && localNodes.length) {
      const imported = await accountUpgradeRequest('import_local', { requestId: 'import-local-v1', nodes: localNodes })
        .catch((error) => (error?.message === 'already_imported' ? null : Promise.reject(error)));
      if (imported?.ok) {
        state = { ...state, imported: true, owned: imported.owned };
        if (imported.granted?.length) {
          this.ui.showBanner(`⬡ ${imported.granted.length} upgrade${imported.granted.length === 1 ? '' : 's'} from this browser now belong to your account.`, '', 3200);
        }
      }
    }
    this.profile.accountUpgrades = [...(state.owned || [])];
    return state;
  }

  async _buyAccountUpgrade(nodeId) {
    if (!this.auth?.isSignedIn()) return null;
    const result = await accountUpgradeRequest('buy', { requestId: crypto.randomUUID(), nodeId });
    if (result?.ok) {
      this.profile.accountUpgrades = [...(result.owned || [])];
      this.profile.metaCurrency = result.wallet?.balance ?? this.profile.metaCurrency;
      for (const entry of this.profile.mmoCharacters || []) {
        if (Number.isFinite(entry.authoritativeBalance)) entry.authoritativeBalance = result.wallet.balance;
      }
      this._storeProfileLocally();
    }
    return result;
  }

  // Signed-in rewire: the server charges the Alloy and clears the Lattice it
  // holds for this character in one transaction; only then does the local
  // copy reset. The profile is synced first so the server counts the same
  // points the sheet shows.
  async _rewireLatticeOnServer(character) {
    if (!this.auth?.isSignedIn() || !character) return null;
    await this._ensureAuthoritativeEconomy(character);
    character = this.profile.mmoCharacters?.find((entry) => entry.id === character.id) || character;
    await this.auth.syncLocalProfile(this.profile);
    const result = await accountUpgradeRequest('rewire_lattice', { requestId: crypto.randomUUID(), characterId: character.id });
    if (!result?.ok) return result;
    rewireLattice(character);
    for (const entry of this.profile.mmoCharacters || []) {
      if (Number.isFinite(entry.authoritativeBalance)) entry.authoritativeBalance = result.wallet.balance;
    }
    this.profile.metaCurrency = result.wallet?.balance ?? this.profile.metaCurrency;
    this._saveProfile();
    return result;
  }

  async _marketBuy(character, vendorId, offerIndex) {
    if (!this.auth?.isSignedIn()) return null;
    await this._ensureAuthoritativeEconomy(character);
    character = this.profile.mmoCharacters?.find((entry) => entry.id === character?.id) || character;
    const result = await buyAuthoritativeItem(character, vendorId, offerIndex);
    if (result?.ok) { applyEconomySnapshotToProfile(this.profile, character, result); this._saveProfile(); }
    return result;
  }

  async _marketSell(character, itemIndex) {
    if (!this.auth?.isSignedIn()) return null;
    await this._ensureAuthoritativeEconomy(character);
    character = this.profile.mmoCharacters?.find((entry) => entry.id === character?.id) || character;
    const itemId = character.itemInstances?.[Number(itemIndex)]?.id;
    if (!itemId) throw new Error('item_not_found');
    const result = await sellAuthoritativeItem(character, itemId);
    if (result?.ok) { applyEconomySnapshotToProfile(this.profile, character, result); this._saveProfile(); }
    return result;
  }

  async _authorityEquip(character, itemIndex, slot) {
    if (!this.auth?.isSignedIn()) return null;
    await this._ensureAuthoritativeEconomy(character);
    character = this.profile.mmoCharacters?.find((entry) => entry.id === character?.id) || character;
    const instance = character.itemInstances?.[Number(itemIndex)];
    if (!instance) throw new Error('item_not_found');
    const result = await equipAuthoritativeItem(character, instance.id, slot, instance.revision);
    if (result?.ok) { applyEconomySnapshotToProfile(this.profile, character, result); this._saveProfile(); }
    return result;
  }

  async _authorityUnequip(character, slot) {
    if (!this.auth?.isSignedIn()) return null;
    await this._ensureAuthoritativeEconomy(character);
    character = this.profile.mmoCharacters?.find((entry) => entry.id === character?.id) || character;
    const revision = character.equipmentInstanceRevisions?.[slot] ?? null;
    const result = await unequipAuthoritativeItem(character, slot, revision);
    if (result?.ok) { applyEconomySnapshotToProfile(this.profile, character, result); this._saveProfile(); }
    return result;
  }

  async _craftMutation(character, mutation) {
    if (!this.auth?.isSignedIn()) throw new Error('sign_in_required');
    await this._ensureAuthoritativeEconomy(character);
    character = this.profile.mmoCharacters?.find((entry) => entry.id === character?.id) || character;
    const result = await mutation(character);
    if (result?.ok) { applyEconomySnapshotToProfile(this.profile, character, result); this._saveProfile(); }
    return result;
  }

  _deleteMmoCharacter(id) {
    normalizeMmoCharacters(this.profile);
    const index = this.profile.mmoCharacters.findIndex((entry) => entry.id === id);
    if (index < 0) return;
    const [removed] = this.profile.mmoCharacters.splice(index, 1);
    const next = this.profile.mmoCharacters[Math.min(index, this.profile.mmoCharacters.length - 1)] || null;
    this.profile.mmoCharacterId = next?.id || null;
    this.profile.lastHero = next?.proxyHero || null;
    this.ui.selectedHero = next?.proxyHero || 'alexander';
    this._saveProfile();
    this.ui.setProfile(this.profile);
    this.ui.showBanner(`${removed.name} was deleted.`, '', 2400);
  }

  // Campaign deployment and the character who keeps its level, gear and rewards
  // are one identity. Vanguard is the founder. The other playable leaders are
  // their own companions, created the first time they deploy.
  async _bindDeployedLeader(leaderKey) {
    const character = ensureDeployedLeader(this.profile, leaderKey);
    if (!character) return null;
    this.profile.mmoCharacterId = character.id;
    this.profile.lastHero = character.proxyHero;
    this.ui.selectedLeader = leaderKey;
    this.ui.selectedHero = character.proxyHero;
    if (this.auth?.isSignedIn()) await this._ensureAuthoritativeEconomy(character, { persistProfile: false });
    return selectedMmoCharacter(this.profile) || character;
  }

  async _launchPrepared(difficulty, hero, mode, hostMatch, localLineup = null, practice = false) {
    if (this._startLock) return;
    this._startLock = true;
    const mapName = levelById(this.ui.selectedLevel || 1).name;
    try {
      if (mode === 'campaign' && !this._isCustomBattle() && this.ui.selectedLeader) {
        const character = await this._bindDeployedLeader(this.ui.selectedLeader);
        if (!character?.proxyHero) {
          this.ui._clearBusy();
          this.ui.showBanner('That leader could not be readied.', 'bad', 3000);
          return;
        }
        hero = character.proxyHero;
      }
      if (hostMatch) await this._launchHostMatch(difficulty, hero, mode);
      else {
        const map = this._isCustomBattle() && !this.mpRole && !this.lobby?.game && !this._shareLobby
          && (!localLineup || (localLineup.length === 1 && !localLineup[0].computer))
          && (!this.ui._localHostSetup || this._gameLineup(hero).length === 1)
          && localScenario(this.ui.selectedLevel, mode);
        const save = map && soloSave(map);
        if (save && !window.confirm(`Start ${map.name} over? This replaces its unfinished solo run on this device.`)) {
          this.ui._clearBusy();
          return;
        }
        this._sealShareLobby();
        await this.startGame(difficulty, hero, null, null, localLineup, practice);
        this._soloSession = map && this.game?.heroKeys.length === 1 ? { map, when: save?.when } : null;
      }
    } catch (err) {
      this.ui._clearBusy();
      this.ui.showBanner(`${mapName} could not start. Try starting the battle again.`, 'bad', 6000);
      console.warn('battle launch failed', err);
    } finally {
      this._startLock = false;
    }
  }

  // The WC3-style persistent campaign hero this profile brings into a run.
  campFor(key) {
    const character = selectedMmoCharacter(this.profile);
    if ((this.ui.selectedMode || 'campaign') === 'campaign' && character && key === character.proxyHero) {
      const camp=characterCamp(character,this.profile.relics||[]);
      // A named Custom Games pick stays that hero even if a persistent
      // character shares its proxy key. Existing stats/equipment are untouched.
      return this._isCustomBattle() ? {...camp,characterStyle:null} : camp;
    }
    const ch = (this.profile.campaignHeroes || {})[key] || {};
    return {
      level: ch.level || 1, xp: ch.xp || 0,
      items: ch.items ? [...ch.items] : [],
      upgrades: ch.upgrades ? { ...ch.upgrades } : {},
      relics: [...(this.profile.relics || [])],
    };
  }

  _tabSession() {
    if (!this._tab) this._tab = createTabSession();
    return this._tab;
  }

  _publicName() {
    const founder = chapterFounder(this.profile);
    return seatDisplayName({
      accountName: this.lobby?.me?.name || '',
      username: this.profile.username || '',
      founderName: founder?.name || '',
      profileName: this.profile.name || '',
    });
  }

  // Share seats never borrow the online-lobby account name or the host's
  // label. The id is this tab's commander id.
  _shareHostLabel() {
    const seat = this._shareLobby?.seats?.find((entry) => entry.host);
    return seat?.name || this._shareLobby?.hostName || (this.mpRole === 'host' ? this._publicName() : '');
  }

  _shareDisplayName() {
    const founder = chapterFounder(this.profile);
    const own = founder?.name || this.profile.username || this.profile.name || '';
    return shareGuestName({
      name: own,
      id: this._shareSelf || this._shareSelfId(),
      hostName: this.mpRole === 'host' ? '' : this._shareHostLabel(),
    });
  }

  _heroPayload(key = this.ui.selectedHero) {
    return { t: 'hero', k: key, camp: this.campFor(key), name: this._publicName() };
  }

  _rememberCustomHero(key) {
    if (!this.profile || !Object.hasOwn(HEROES, key)) return;
    this.profile.customHero = key;
    this._storeProfileLocally();
  }

  async _pickHero(key) {
    if (this._isCustomBattle()) this._rememberCustomHero(key);
    if ((this.ui.selectedMode || 'campaign') === 'campaign' && !this._isCustomBattle() && this.ui.selectedLeader && leaderHeroKey(this.ui.selectedLeader) === key) {
      try {
        const character = await this._bindDeployedLeader(this.ui.selectedLeader);
        if (character?.proxyHero) key = character.proxyHero;
      } catch (err) {
        this.ui.showBanner('That leader could not be readied.', 'bad', 3000);
        console.warn('leader deploy failed', err);
        return;
      }
    }
    const msg = this._heroPayload(key);
    if (this.mpRole === 'guest' && this.net?.open) this.net.send(msg);
    if (this.mpRole === 'host') this._syncSetupRoster();
    else if (this.ui._localHostSetup) this.ui.renderLocalHostRoster(this._localHostSlots);
    if (this._shareLobby && this.mpRole === 'host') {
      this._shareLobby = withSeatHero(this._shareLobby, this._shareSelf, key, this._publicName(), Date.now());
      this._sharePublishLobby();
      this._renderShareHost();
    }
    if (this._shareLobby && this.mpRole === 'guest') {
      this._shareReadyIntent = null;
      this._sharePublish({
        t: 'join', name: this._shareDisplayName(), hero: key, claim: true,
        protocolVersion: LOBBY_PROTOCOL_VERSION, clientVersion: CLIENT_VERSION,
        unlockedLevel: highestUnlockedLevel(this.profile?.campaign),
      });
    }
    if (this.lobby?.game) {
      this.lobby.updateRoomPlayer({ hero: key, ...(this.mpRole === 'guest' ? { ready: false } : {}) }).catch((e) => {
        console.warn('room hero update failed', e);
      });
    }
  }

  _roomRosterFromGame(game) {
    const players = [...(game?._players || [])]
      .sort((a, b) => Number(a.seat || 99) - Number(b.seat || 99));
    return players.map((p, i) => {
      const peerIndex = this.peerUserIds?.indexOf(p.user_id) ?? -1;
      const local = p.user_id === game.host_id || p.user_id === this.lobby?.me?.id;
      const connected = local || (peerIndex >= 0 && !!this.peers[peerIndex]?.open);
      const reconnecting = !!this.onlinePending?.has(p.user_id);
      return {
        seat: Number(p.seat || i + 1),
        userId: p.user_id,
        name: p.display_name || 'Commander',
        hero: p.hero,
        host: p.user_id === game.host_id,
        you: p.user_id === this.lobby?.me?.id,
        ready: !!p.ready && (p.user_id === game.host_id || !game._needsReadyReset),
        state: connected ? 'connected' : reconnecting ? 'reconnecting' : 'disconnected',
        unlockedLevel: Math.max(1, Number(p.unlocked_level) || 1),
      };
    });
  }

  _manualRosterPlayers() {
    return [
      { seat: 1, name: this.mpRole === 'host' ? this._publicName() : 'Host', hero: this.mpRole === 'host' ? this.ui.selectedHero : null, host: true, you: this.mpRole === 'host', state: 'connected' },
      ...this.peers.map((_, i) => ({
        seat: i + 2,
        name: this.guestNames[i] || `Player ${i + 2}`,
        hero: this.guestHeroes[i],
        host: false,
        you: false,
        state: 'connected',
      })),
    ];
  }

  _guestRoster(players = [], mySeat = 2) {
    return (players || []).map((p) => ({
      ...p,
      host: Number(p.seat || 0) === 1 || !!p.host,
      you: Number(p.seat || 0) === Number(mySeat || 2),
      hero: Number(p.seat || 0) === Number(mySeat || 2) ? (p.hero || this.ui.selectedHero) : p.hero,
    }));
  }

  _syncSetupRoster() {
    if (this._shareLobby && !this._shareLobby.closed && (this.mpRole === 'host' || this.mpRole === 'guest')) return;
    if (this.lobby?.game) return this._onRoomUpdate(this.lobby.game);
    if (this.mpRole !== 'host' && this.mpRole !== 'guest') return;
    const players = this._manualRosterPlayers();
    this.ui.roomRoster(players, {
      maxPlayers: 4,
      isHost: this.mpRole === 'host',
      mode: this.ui.selectedMode || 'campaign',
    });
    if (this.mpRole === 'host' && this.peers.length) {
      this._broadcast({ t: 'lobbyRoster', n: players.length, players, mode: this.ui.selectedMode || 'campaign' });
    }
    return players;
  }

  _storeProfileLocally() {
    try { localStorage.setItem('zillions_profile', JSON.stringify(this.profile)); return true; } catch { return false; }
  }

  _saveProfile() {
    const stored = this._storeProfileLocally();
    if (this.auth?.isSignedIn()) {
      this.auth.syncLocalProfile(this.profile).catch((err) => console.warn('profile sync failed', err));
    }
    return stored;
  }

  _loadSave() {
    try {
      const s = JSON.parse(localStorage.getItem('zillions_save') || 'null');
      if (s?.snap && !isCompatibleSnapshot(s.snap)) {
        // Keep the original before a new siege can replace the active slot.
        localStorage.setItem(`zillions_save_legacy_v${s.snap.v}`, JSON.stringify(s));
        this.ui.showBanner('An older siege was archived because the colony layout changed. Start a new siege; account progression is unchanged.', '', 8000);
        return null;
      }
      return s?.snap ? s : null;
    } catch { return null; }
  }

  // Guests never autosave — the host owns the co-op save.
  // The snapshot is taken synchronously (it must reflect one exact sim tick),
  // but serializing + persisting it is deferred to idle time: in co-op every
  // host frame hitch becomes a stall broadcast to all guests, and stringify +
  // localStorage on the hot path was a guaranteed periodic hitch.
  _autosave(force = false) {
    if (this._customBattle && this._soloSession && this.game && !this.netMode && !this.replay && !this._seedRun && !this.game.over) {
      const session = this._soloSession;
      const persist = () => {
        if (session !== this._soloSession || !this.game || this.game.over) return;
        const saved = saveSolo(session, this.game);
        if (!saved && !session.warned) {
          session.warned = true;
          this.ui.showBanner('Solo save failed. Check browser storage and close other tabs playing this map.', 'bad', 6500);
        }
        return saved;
      };
      if (!force && typeof requestIdleCallback === 'function') requestIdleCallback(persist, { timeout: 3000 });
      else return persist();
      return;
    }
    if (!this.game || this._customBattle || this.replay || this._seedRun || this.game.over || this.game.mode === 'daily' || this.mpRole === 'guest' || this.mpRole === 'spectator') return;
    if (!force && this.paused) return;
    try {
      const save = { when: Date.now(), snap: this.game.snapshot(), ...(this._match?.world ? {world:this._match.world,roomId:this._match.roomId||null} : {}) };
      // The local save also keeps the match ticket and the input log so far,
      // so a resumed signed-in run can still be verified later. The
      // cloud copy retains the encounter reference, never the reward ticket.
      const m = this._match;
      const match = m ? {
        ticket: m.ticket || null, seed: m.seed ?? null, roomId: m.roomId || null, joinToken: m.joinToken || null,
        heroes: m.heroes, world:m.world||null, log: this.game.inputLog ? this.game.inputLog.slice() : null,
      } : null;
      const persist = () => {
        try {
          try { localStorage.setItem('zillions_save', JSON.stringify(match ? { ...save, match } : save)); }
          catch { localStorage.setItem('zillions_save', JSON.stringify(save)); }
          if (this.auth?.isSignedIn()) this.auth.syncLatestSave(save).catch((err) => console.warn('save sync failed', err));
        } catch { /* storage full */ }
      };
      if (!force && typeof requestIdleCallback === 'function') requestIdleCallback(persist, { timeout: 4000 });
      else persist();
    } catch { /* snapshot failed */ }
  }

  _dailyBoardCurrent() {
    const overlay = this.ui.root?.querySelector?.('#overlay');
    return {
      ticket: this._dailyTicket,
      current: this._dailyTicket,
      screen: this.ui._lastScreen,
      overlayHidden: !overlay || overlay.classList.contains('hidden'),
      inGame: !!this.game,
    };
  }

  async _openDaily() {
    const ticket = (this._dailyTicket = (this._dailyTicket || 0) + 1);
    const challenge = dailyChallenge(dailyKey());
    this._dailyChallenge = challenge;
    const level = levelById(challenge.levelId);
    this._dailyGuest = this._readStashedDaily(PENDING_DAILY_KEY + '_guest');
    const view = {
      ...challenge,
      guestScore: this._dailyGuest?.score,
      guestDay: this._dailyGuest?.replay.day,
      levelName: level?.name || 'Frontier',
      localSeed: challenge.seed,
      canSubmit: !!this.auth?.enabled,
    };
    this._dailyOutdated = false;
    this.ui.showDaily(view, { loading: true });
    const paint = (board) => {
      const here = this._dailyBoardCurrent();
      if (!acceptDailyBoardPaint({ ...here, ticket, current: this._dailyTicket })) return;
      this._dailyOutdated = !!board.staleClient;
      this.ui.showDaily(view, board, { navigate: false });
    };
    try {
      const board = await dailyBoardRequest(challenge.day);
      if (!board) paint({ unavailable: true });
      else if (board.challenge && (board.challenge.seed >>> 0) !== (challenge.seed >>> 0)) paint({ ...board, staleClient: true });
      else paint(board);
    } catch (error) {
      paint({ error: error?.message || 'board_unavailable' });
    }
  }

  async _startDaily(requested = null) {
    // Drop a board response that is still in flight. Play has left the brief.
    this._dailyTicket = (this._dailyTicket || 0) + 1;
    if (this.game) return;
    const challenge = requested?.day
      ? requested
      : (this._dailyChallenge?.day === dailyKey() ? this._dailyChallenge : dailyChallenge(dailyKey()));
    this._dailyChallenge = challenge;
    this._worldEncounter = null;
    this.ui._customBattle = false;
    this.ui._localHostSetup = false;
    this._beforeDailyDiff = this.ui.selectedDiff;
    this.ui.selectedMode = 'daily';
    this.ui.selectedLevel = challenge.levelId;
    this.ui.selectedDiff = 'normal';
    this._skipMissionIntro = true;
    try {
      await this.startGame('normal', challenge.hero);
    } catch (error) {
      this.ui.selectedMode = 'campaign';
      this.ui._clearBusy();
      this.ui.showBanner('Today\'s siege could not start.', 'bad', 3600);
      console.warn('daily start failed', error);
    }
  }

  // Guest replays stay separate from the login outbox until the player
  // requests submission. The local score only selects a replay; the server
  // still computes every leaderboard score from the recording.
  _stashDaily(replay, score, key = PENDING_DAILY_KEY) {
    if (!replay) return null;
    const prior = this._readStashedDaily(key);
    if (prior?.replay.day === replay.day && prior.replay.v === replay.v &&
        Number.isSafeInteger(prior.score) && prior.score >= score) return prior;
    try {
      const entry = { v: 1, replay, score, savedAt: Date.now() };
      localStorage.setItem(key, JSON.stringify(entry));
      return entry;
    } catch { return null; }
  }

  async _approveGuestDaily(email) {
    const key = PENDING_DAILY_KEY + '_guest';
    // An interrupted Google redirect or email typo may lead to another click
    // on the same results. Only retry the exact run shown on this screen.
    const entry = this._readStashedDaily(key) || this._readStashedDaily();
    if (!entry || JSON.stringify(entry) !== JSON.stringify(this._dailyGuest)) {
      this.ui.showBanner('The saved run changed. Reopen Daily Siege to check it.', 'bad', 4500);
      return;
    }
    const queued = this._stashDaily(entry.replay, entry.score);
    if (!queued) {
      this.ui.showBanner('This browser could not queue your score. Your guest run is still saved.', 'bad', 4500);
      return;
    }
    this._dailyGuest = queued;
    this._dropStashedDaily(entry, key);
    if (!this.auth.isSignedIn()) return email == null ? this._signIn() : this._signInWithEmail(email);
    if (this.ui.dailyBriefOpen()) this._openDaily();
    if (this.auth.status().needsUsername) {
      this.ui.showBanner('Choose a username in Account to submit your score.', '', 5000);
      return;
    }
    return this._flushPendingDaily();
  }

  _readStashedDaily(key = PENDING_DAILY_KEY) {
    try {
      const raw = JSON.parse(localStorage.getItem(key) || 'null');
      if (!raw?.replay || !acceptableDay(raw.replay.day, new Date())) return null;
      return raw;
    } catch { return null; }
  }

  _dropStashedDaily(expected, key = PENDING_DAILY_KEY) {
    try {
      const current = this._readStashedDaily(key);
      if (expected && JSON.stringify(current) !== JSON.stringify(expected)) return;
      localStorage.removeItem(key);
    } catch { /* ignore */ }
  }

  async _finishDailyRun(won) {
    const challenge = this._dailyChallenge || dailyChallenge(dailyKey());
    const standing = this.game?.dailyResult || { waves: 0, cityHp: 0, cityMaxHp: 1, seconds: 0, won: !!won };
    const score = dailyScore(standing);
    this._dailyReplay = buildDailyReplay(this.game, challenge);
    // A failed write must never submit an older pending run as this one.
    const guest = !this.auth?.isSignedIn();
    const pending = !this._dailyOutdated && this.auth?.enabled &&
      this._stashDaily(this._dailyReplay, score, guest ? PENDING_DAILY_KEY + '_guest' : PENDING_DAILY_KEY);
    this._dailyGuest = guest ? pending : null;
    const reason = this._dailyOutdated ? 'Local score only. Update the game to play today’s leaderboard challenge.'
      : !this.auth?.enabled ? 'Local score only. Leaderboard submission is unavailable here.'
      : !pending ? 'Local score only. This browser could not save the run for submission.'
      : this.auth.status().needsUsername ? 'Choose a username in Account to submit this score.' : '';
    const retained = pending && pending.replay !== this._dailyReplay;
    const status = reason || (retained ? `Your best pending score is ${pending.score}. ` +
      (guest ? 'Sign in to submit that run for verification.' : 'Checking that run…') : '');
    this._endExtras = { dailyGuest: !reason && guest, dailyStatus: status,
      dailyScore: score, dailyLine: formatDailyStanding(standing) };
    if (!reason && !guest) queueMicrotask(() => {
      this._submitStashedDaily({ expected: pending }).catch((err) => console.warn('daily submit failed', err));
    });
  }

  async _flushPendingDaily() {
    if (!this.auth?.isSignedIn() || this.auth.status().needsUsername) return;
    if (!this._readStashedDaily()) return;
    await this._submitStashedDaily({ quiet: true });
  }

  async _submitStashedDaily({ quiet = false, expected = null } = {}) {
    const stashed = this._readStashedDaily();
    const current = this._dailyReplay;
    const replay = expected?.replay || current;
    if (!stashed || (!quiet && replay && JSON.stringify(replay) !== JSON.stringify(stashed.replay))) {
      if (!quiet) this.ui.setDailyStatus('No matching score was available to submit.');
      return null;
    }
    const show = text => {
      if (!quiet && this._dailyReplay === current) this.ui.setDailyStatus(text);
    };
    try {
      const result = await dailyScoreRequest({ replay: stashed.replay });
      if (!result?.ok || !Number.isFinite(result.score) || !Number.isInteger(result.rank) || result.rank < 1) {
        const message = 'No leaderboard result was confirmed. This score is still pending on this device.';
        if (quiet) this.ui.showBanner(message, '', 5000);
        else show(message);
        return null;
      }
      this._dropStashedDaily(stashed);
      const watch = shareReplayPath(result.replayId || '');
      const link = watch ? ` Replay ${location.origin}${watch}` : '';
      const line = (result.improved
        ? `Saved. Rank ${result.rank} with ${result.score}.`
        : `Your best score for this day stands at ${result.score}. Rank ${result.rank}.`) + link;
      if (!quiet) show(line);
      else this.ui.showBanner(line, '', 5000);
      return result;
    } catch (error) {
      const code = error?.message || 'daily_unverified';
      if (code === 'daily_unverified' || code === 'daily_closed' || code === 'invalid_replay' || code === 'unsupported_replay_version') {
        this._dropStashedDaily(stashed);
      }
      const text = code === 'unsupported_replay_version'
        ? 'This Daily Siege was played on an earlier version. Play today’s siege again to submit a score.'
        : code === 'daily_unverified'
          ? 'The server replay did not match this run, so the score was not saved.'
        : code === 'daily_timeout'
          ? 'The server could not finish checking this run in time. It is still saved on this browser.'
          : code === 'sign_in_required'
            ? 'Sign in to save your score.'
            : 'The score could not be saved.';
      if (!quiet) show(text);
      else if (code !== 'daily_closed') this.ui.showBanner(text, 'bad', 5000);
      return null;
    }
  }

  _recordGameEnd(won) {
    if (this.mpRole === 'spectator') return;
    if (this._customBattle) {
      this._endExtras = { customBattle:true, local:true, seedRun:!!this._seedRun, grants:[], quests:[] };
      if (this.game?.conquest && !this.replay && !this._seedRun) {
        this._endExtras.career = finishConquest(this.game, this.myPlayer, this.netMode);
      }
      if (this._soloSession && !this.netMode && !this.replay && !this._seedRun) {
        this._endExtras.solo = finishSolo(this._soloSession, this.game, won);
        this._soloSession = null;
      }
      this._netPumpStop();
      this.lobby?.setMatchActive(false);
      if (this.lobby?.game && this.mpRole === 'host') this.lobby.endGame();
      return;
    }
    if (this._seedRun) {
      this._seedRun = false;
      this._endExtras = { seedRun: true, local: true };
      return;
    }
    if (this.game?.mode === 'daily') {
      this._finishDailyRun(won);
      return;
    }
    persistRunTelemetry(this.game);
    this._endExtras = null;
    if (this._match?.world?.characterId && !this.auth?.isSignedIn()) {
      const world={...this._match.world},outcome={won:!!won,troopsLost:this.game.expeditionLosses?.[0]||0};
      this._localFleetReturn=()=>settleLocalEncounter(world,outcome);
      this._localFleetReturn().then(()=>{this._localFleetReturn=null;}).catch(()=>this.ui.showBanner('Battle complete, but the fleet return could not be saved. Keep this tab open and retry when browser storage is available.','bad',8000));
    }
    const h = this.game.heroes[this.myPlayer];
    try { localStorage.removeItem('zillions_save'); } catch { /* ignore */ }
    if (this.auth?.isSignedIn()) {
      // Signed in: the server is the only source of XP, loot, Alloy and
      // stats. Nothing is granted locally; the end screen shows what the
      // server confirms.
      this.auth.clearLatestSave().catch((err) => console.warn('save clear failed', err));
      const character = selectedMmoCharacter(this.profile);
      this._endExtras = character ? {
        heroKey: character.proxyHero, heroName: character.name, level: character.level,
        grants: [], quests: [], pending: true,
      } : { pending: true, grants: [], quests: [] };
      this._submitMatchResult(won, h, character);
    } else {
      this._recordGuestGameEnd(won, h);
      const saved = this._saveProfile();
      this._endExtras = { ...this._endExtras, saved, local: true, campaignCleared: this.profile.campaign,
        ...(!saved ? { error: 'Browser storage is unavailable. Progress remains in this tab but is not saved.' } : {}) };
    }
    this._netPumpStop();
    if (this.lobby) this.lobby.setMatchActive(false);
    if (this.lobby && this.lobby.game && this.mpRole === 'host') this.lobby.endGame();
  }

  // What the client claims happened. The server bounds-checks every field,
  // re-derives loot and quests itself (src/match-rewards.js), and keeps the
  // input log of a best run so a future leaderboard can replay it.
  _matchReport(won) {
    return buildMatchReport(this.game, { won: !!won, heroIndex: this.myPlayer, heroKey: this.ui.selectedHero || null });
  }

  // The recorded inputs, kept for leaderboard verification (src/match-replay.js).
  _matchReplay() { return matchReplayPayload(this.game, this._match, this.myPlayer); }

  async _submitMatchResult(won, h, character) {
    const quests = this.game?.questResults || [];
    const match = this._match || {};
    // Captured now, synchronously: the report and log describe this game.
    const report = this._matchReport(won);
    const replay = this._matchReplay();
    if (!character?.id) {
      this._endExtras = { pending: false, error: 'Create a character to earn rewards.', grants: [], quests };
      this.ui.setEndRewards?.(this._endExtras);
      return;
    }
    if (!match.ticket && match.ticketPromise) await match.ticketPromise.catch(() => null);
    if (!match.ticket) {
      this._endExtras = {
        pending: false, grants: [], quests,
        error: `This match started without a reward ticket (${match.error || (match.roomId ? 'room' : 'offline')}). No rewards were granted.`,
      };
      this.ui.setEndRewards?.(this._endExtras);
      return;
    }
    const userId = this.auth?.user?.id || null;
    if (!userId) {
      this._endExtras = { pending: false, grants: [], quests, error: 'Sign in to earn rewards. No rewards were granted.' };
      this.ui.setEndRewards?.(this._endExtras);
      return;
    }
    const pending = {
      // The account that played this match. The outbox only ever resends or
      // drops a report for the account that is signed in.
      userId,
      requestId: globalThis.crypto?.randomUUID?.() || `match-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`,
      characterId: character.id,
      // The room comes from match start, not from lobby state at match end
      // (which can already be cleared). The server takes it from the ticket.
      roomId: match.roomId || null,
      ticket: match.ticket,
      worldEncounter: match.world?.encounter || null,
      report,
      ...(replay ? { replay } : {}),
    };
    const queued = queuePendingMatch(pending);
    const endGame = this.game;
    let sending = false;
    const submit = async () => {
      if (sending) return;
      sending = true;
      const active = () => this.game === endGame && this.auth?.user?.id === pending.userId;
      if (active()) { this._endExtras = { pending: true, grants: [], quests }; this.ui.setEndRewards?.(this._endExtras); }
      try {
        const result = await this._sendMatchResult(pending);
        if (this.auth?.user?.id === pending.userId) this._applyMatchResult(character, result, quests, { quiet: !active() });
      } catch (error) {
        console.warn('match result failed', { requestId: pending.requestId, status: error?.status, code: error?.message });
        const retryable = retryableMatchError(error);
        if (!retryable) dropPendingMatch(pending.requestId, pending.userId);
        if (active()) {
          this._endExtras = {
            pending: false, saved: false, grants: [], quests,
            retry: retryable ? submit : null,
            error: retryable
              ? `Rewards are not confirmed yet. Retry now.${queued ? ' This report is saved for retry when you sign in again.' : ' Keep this tab open until confirmation.'}`
              : 'Rewards could not be saved because this match report was rejected. Your previous progress is unchanged.',
          };
          this.ui.setEndRewards?.(this._endExtras);
        }
      } finally { sending = false; }
    };
    await submit();
  }

  async _sendMatchResult(pending) {
    // Never send one account's report with another account's session. Not a
    // rejection either: the report stays queued for its own account.
    if (!pending.userId || pending.userId !== this.auth?.user?.id) {
      throw Object.assign(new Error('account_changed'), { status: 0 });
    }
    if (pending.characterId) {
      const character = this.profile.mmoCharacters?.find((entry) => entry.id === pending.characterId);
      // A character the server has never seen is registered first; the
      // economy snapshot also refreshes stash and wallet afterwards.
      if (character && !Number.isFinite(character.authoritativeBalance)) await this._ensureAuthoritativeEconomy(character);
    }
    const result = await matchResultRequest(pending);
    if (!result?.ok) throw Object.assign(new Error(result?.error || 'match_result_failed'), { status: 503 });
    // Reward acceptance and fleet settlement are separate idempotent commits.
    // Never turn accepted rewards into a failed result if the world is offline.
    // The encounter remains recoverable from its accepted ticket/report.
    if (pending.worldEncounter && pending.userId === this.auth?.user?.id) {
      try { await worldRequest('resolve', {characterId:pending.characterId,encounter:pending.worldEncounter,requestId:`settle-${pending.requestId}`}); }
      catch { result.worldPending = true; }
    }
    dropPendingMatch(pending.requestId, pending.userId);
    return result;
  }

  // Replays reports that never reached the server (closed tab, offline).
  // Same requestId, so the server grants each match at most once.
  async _flushPendingMatches() {
    if (!this.auth?.isSignedIn()) return;
    const userId = this.auth.user?.id;
    // Only this account's own reports; another account's stay untouched.
    for (const pending of readPendingMatches(userId)) {
      try {
        const result = await this._sendMatchResult(pending);
        const character = this.profile.mmoCharacters?.find((entry) => entry.id === pending.characterId);
        if (character) this._applyMatchResult(character, result, [], { quiet: true });
      } catch (error) {
        if (!retryableMatchError(error)) { dropPendingMatch(pending.requestId, userId); continue; }
        // Rate limited or the server is busy: stop and try again next time
        // rather than burn through the queue.
        if (error?.status === 429 || error?.status >= 500) break;
      }
    }
  }

  // Render exactly what the server granted.
  _applyMatchResult(character, result, quests = [], { quiet = false } = {}) {
    const p = this.profile;
    const current = p.mmoCharacters?.find((entry) => entry.id === character?.id) || character;
    if (current && result.character) {
      current.level = result.character.level;
      current.xp = result.character.xp;
      current.stats = { instances: 0, victories: 0, kills: 0, ...(result.character.stats || {}) };
      current.progressRevision = result.character.progressRevision;
    }
    const st = result.stats || {};
    p.games = st.gamesPlayed ?? p.games;
    p.wins = st.wins ?? p.wins;
    p.kills = st.kills ?? p.kills;
    p.bestDay = st.bestDay ?? p.bestDay;
    p.campaign = st.campaignCleared ?? p.campaign;
    p.bestSurvival = st.bestSurvival ?? p.bestSurvival;
    if (st.relics) p.relics = [...st.relics];
    if (st.questsDone) p.questsDone = { ...st.questsDone };
    if (st.labyrinthClears) p.labyrinthClears = { ...st.labyrinthClears };
    if (result.wallet) p.metaCurrency = result.wallet.balance;
    normalizeMmoCharacters(p);
    if (!quiet) {
      const serverQuests = new Set(result.questsCompleted || []);
      this._endExtras = {
        heroKey: current?.proxyHero, heroName: current?.name, level: current?.level,
        grants: [...(result.grantedItems || []), ...(result.relicsGranted || [])],
        quests: (result.quests || quests).map((q) => {
          const authored = quests.find((entry) => entry.id === q.id) || {};
          return { ...authored, ...q, desc: authored.desc || q.desc || '', done: !!q.done, claimed: serverQuests.has(q.id) };
        }),
        xp: result.xpGained, levels: result.levelsGained || [], alloy: result.alloyGained || 0,
        skipped: result.skippedItems || [], pending: false, saved: true, campaignCleared: st.campaignCleared,
      };
      this.ui.setEndRewards?.(this._endExtras);
      if(result.worldPending)this.ui.showBanner('Rewards saved. Fleet return is pending—use Recover battle result in the world.','info',7000);
    }
    this.ui.setProfile(p);
    this.ui.setCampaign(p.campaign || 0);
    // Pull the stash/wallet snapshot the server just changed.
    if (current) this._ensureAuthoritativeEconomy(current).catch((err) => console.warn('economy refresh failed', err));
    else this._storeProfileLocally();
  }

  // Guest / offline play: progress lives only in this browser (localStorage
  // profile + meta ledger) and is never sent to, or trusted by, the server.
  _recordGuestGameEnd(won, h) {
    const p = this.profile;
    p.games++;
    if (won && this.game.mode !== 'survival') p.wins++;
    // Only campaign wins advance the war for Earth — a labyrinth trial id
    // (9001+) written here would unlock the whole galaxy.
    if (won && this.game.mode === 'campaign') {
      p.campaign = Math.max(p.campaign || 0, this.game.levelId);
    }
    if (this.game.mode === 'survival') {
      p.bestSurvival = Math.max(p.bestSurvival || 0, this.game.threatLevel);
    }
    if (won && this.game.mode === 'labyrinth') {
      p.labyrinthClears = { ...(p.labyrinthClears || {}), [this.game.levelId]: true };
    }
    p.kills += this.game.stats.kills;
    p.bestDay = Math.max(p.bestDay, this.game.threatLevel);
    p.lastHero = this.ui.selectedHero;
    const metaAward = awardRun({ ...runScore(this.game), won: !!won });
    this.meta = metaAward.meta;
    p.metaCurrency = metaAward.currency;

    // WC3-style persistence: the campaign hero keeps every level and item —
    // and quest/boss rewards granted here await them on the next map.
    // Named heroes belong to Custom Games. Their legacy career records remain
    // available there, but persistent campaign instances write to the selected
    // player-created character instead.
    if (h && this.game.mode !== 'campaign') {
      p.campaignHeroes = p.campaignHeroes || {};
      p.relics = p.relics || [];
      p.questsDone = p.questsDone || {};
      const cur = (p.campaignHeroes[h.key] = p.campaignHeroes[h.key] || { level: 1, xp: 0, items: [], upgrades: {} });
      const grants = [];
      // Whatever the hero was still carrying off the field is theirs to keep —
      // in survival too. Waves are the only progression a survival run has, so
      // the finds have to survive the run.
      const finds = [...new Set(h.pack || [])].filter((k) => ITEMS[k] && !(cur.items || []).includes(k));
      if (finds.length) {
        cur.items = [...(cur.items || []), ...finds];
        grants.push(...finds);
      }
      // Levels, career gear and quest/boss rewards are the campaign's ladder.
      if (this.game.mode === 'campaign') {
        if (h.level > cur.level || (h.level === cur.level && h.xp > (cur.xp || 0))) {
          cur.level = h.level;
          cur.xp = Math.round(h.xp);
        }
        cur.items = [...new Set([...(cur.items || []), ...(h.items || [])])];
        cur.upgrades = { ...(cur.upgrades || {}), ...(h.upgrades || {}) };
        for (const q of this.game.questResults || []) {
          if (!q.done || p.questsDone[q.id]) continue;
          p.questsDone[q.id] = true;
          const it = ITEMS[q.reward];
          if (!it) continue;
          if (it.kind === 'relic') {
            if (!p.relics.includes(q.reward)) { p.relics.push(q.reward); grants.push(q.reward); }
          } else if (!cur.items.includes(q.reward)) {
            cur.items.push(q.reward);
            grants.push(q.reward);
          }
        }
        if (won) {
          const drop = BOSS_DROPS[this.game.levelId];
          if (drop && !cur.items.includes(drop)) { cur.items.push(drop); grants.push(drop); }
        }
      }
      this._endExtras = {
        heroKey: h.key, heroName: h.def.name, level: cur.level, grants,
        quests: this.game.mode === 'campaign' ? (this.game.questResults || []) : [],
      };
      this.ui.refreshHeroBadges(p);
    }
    if (h && this.game.mode === 'campaign') {
      const character = selectedMmoCharacter(p);
      if (character) {
        p.relics = p.relics || [];
        p.questsDone = p.questsDone || {};
        const rewards = [...new Set(h.pack || [])].filter((key) => ITEMS[key]);
        for (const q of this.game.questResults || []) {
          if (!q.done || p.questsDone[q.id]) continue;
          p.questsDone[q.id] = true;
          if (ITEMS[q.reward]?.kind === 'relic') {
            if (!p.relics.includes(q.reward)) p.relics.push(q.reward);
          } else if (ITEMS[q.reward]) rewards.push(q.reward);
        }
        const drop = won ? BOSS_DROPS[this.game.levelId] : null;
        if (drop) rewards.push(drop);
        const xp = Math.max(25, Math.floor(this.game.stats.kills * 0.35))
          + (this.game.stats.nests || 0) * 30
          + (won ? 180 + this.game.levelId * 25 : 0);
        const result = recordMmoInstance(character, {
          won,
          kills: this.game.stats.kills,
          xp,
          items: [...new Set([...(h.items || []), ...rewards])],
        });
        character.upgrades = { ...(character.upgrades || {}), ...(h.upgrades || {}) };
        this._endExtras = {
          heroKey: character.proxyHero,
          heroName: character.name,
          level: character.level,
          grants: result.items,
          quests: this.game.questResults || [],
          xp,
          levels: result.levels,
        };
        this.ui.setProfile(p);
      }
    }
  }

  async _continueSolo(map) {
    if (this._startLock || this.game || this.netMode || this.lobby?.game || this.mpRole || this._shareLobby) return;
    const save = soloSave(map);
    if (!save) {
      this.ui.showBanner('This solo save is no longer available.', 'bad', 4500);
      this.ui.refreshSoloSaves();
      return;
    }
    this._startLock = true;
    const { snap } = save;
    this._worldEncounter = null;
    this.ui._localHostSetup = false;
    this.ui._customBattle = true;
    this.ui.selectScenario(map);
    this.ui.selectedMode = snap.mode;
    this.ui.selectedLevel = snap.level;
    this.ui.selectedCulture = snap.culture;
    this.ui.preselectHero(snap.heroKeys[0]);
    this.ui._chooseDifficulty(snap.diff);
    // Resume only the local roster and log. Never hydrate a ticket, account
    // encounter or room identifier from a custom save.
    this._resumeMatch = { seed: snap.rngSeed, heroes: save.heroes, log: Array.isArray(save.log) ? save.log : null };
    try {
      await this.startGame(snap.diff, null, null, snap, save.heroes);
      this._soloSession = { map, when: save.when };
    } catch (error) {
      this._resumeMatch = null;
      this._leaveSoloMatch('custom');
      this._openCustomGames();
      this.ui.showBanner('This run could not be restored. The saved copy is unchanged.', 'bad', 6000);
      console.warn('custom restore failed', error);
    } finally {
      this._startLock = false;
    }
  }

  async continueGame() {
    const save = this._loadSave();
    if (!save) return;
    await recoverableRestore(async () => {
      if (this.mpRole === 'host' && this.peers.length) {
        if (save.snap.heroKeys.length !== this.peers.length + 1) {
          this.ui.mpStatus(`❌ That save is for ${save.snap.heroKeys.length} players — you have ${this.peers.length + 1} connected.`);
          return;
        }
        const shared = sharedMatchFields(save.match);
        this.peers.forEach((p, i) => p.send({ t: 'start', snap: save.snap, you: i + 1, match: shared }));
        this._resumeMatch = save.match || (save.world ? {world:save.world,roomId:save.roomId||null} : null);
        await this.startGame(save.snap.diff, null, { myPlayer: 0, role: 'host' }, save.snap);
      } else if (!this.mpRole) {
        this._resumeMatch = save.match || (save.world ? {world:save.world,roomId:save.roomId||null} : null);
        await this.startGame(save.snap.diff, null, null, save.snap);
      }
    }, (error) => this._discardBrokenSave(error));
  }

  _discardBrokenSave(error) {
    console.error('saved game restore failed', error);
    try { localStorage.removeItem('zillions_save'); } catch { /* blocked storage */ }
    this.ui.setContinue(null);
    this.ui.showBanner('That save could not be restored and was removed. Start a new war.', 'bad', 8000);
    if (this.auth?.isSignedIn()) {
      this.auth.clearLatestSave().catch((cloudError) => console.warn('cloud save clear failed', cloudError));
    }
  }

  _handleFrameError(error) {
    this._finishMissionIntro();
    this.paused = true;
    this._netPumpStop();
    console.error('game frame failed', error);
    this.ui.showBanner('The battlefield stopped after an error. Reload to continue.', 'bad', 15000);
  }

  async hostGame() {
    this.audio.init();
    this.mpRole = 'host';
    await this._newInvite();
  }

  // Each joining player gets their own invite/reply exchange.
  async _newInvite() {
    const peer = new NetSession();
    this._attachNetDiagnostics(peer);
    this.pendingPeer = peer;
    const idx = this.peers.length; // becomes player idx+1
    peer.onOpen = () => {
      this.peers.push(peer);
      this.guestHeroes.push(null);
      this.guestNames.push(null);
      this.guestCmdQueues.push([]);
      this.peerUserIds.push(null); // manual invites have no account id — no auto-reconnect
      this.pendingPeer = null;
      const players = this._manualRosterPlayers();
      peer.send({ t: 'lobby', n: this.peers.length + 1, players });
      this.ui.mpLobby(this.peers.length, this.peers.length < 3, players, { mode: this.ui.selectedMode || 'campaign' });
      this._syncSetupRoster();
    };
    peer.onMessage = (m) => this._onHostMsg(idx, m);
    peer.onClose = () => {
      if (this.netMode && this.game && !this.game.over) {
        this.game.msg(`⚠️ Player ${idx + 2} disconnected — their hero fights on alone.`, 'warn');
      }
    };
    try {
      const code = await peer.host();
      this.ui.mpShowHost(code, this.peers.length);
    } catch (e) {
      this.ui.mpStatus('❌ Could not create a session (WebRTC unavailable).');
    }
  }

  _guestPlayer(idx) {
    return guestPlayer(idx, this.game?.conquest && this.game.heroSetups);
  }

  _onHostMsg(idx, m) {
    if (m.t==='customHostEndedAck') { this._shareEnding?.ack(idx); return; }
    if (m.t === 'hero') {
      this.guestNames[idx] = m.name || this.guestNames[idx] || `Player ${idx + 2}`;
      if (this.netMode) return; // reconnecting player mid-game — roster is locked
      this.guestHeroes[idx] = m.camp ? { k: m.k, camp: m.camp } : m.k;
      const shareIdForPeer = this.peers[idx]?.shareId;
      if (shareIdForPeer && this._shareLobby) {
        this._shareLobby = withSeatHero(this._shareLobby, shareIdForPeer, m.k, this._shareGuestLabel(m.name, shareIdForPeer), Date.now());
        this._sharePublishLobby();
        this._renderShareHost();
      }
      if (!(this._shareLobby && !this._shareLobby.closed)) {
        const players = this._manualRosterPlayers();
        this.ui.mpLobby(this.peers.length, this.peers.length < 3, players, { mode: this.ui.selectedMode || 'campaign' });
        this._syncSetupRoster();
      }
    }
    else if (m.t === 'startReady') {
      const shareGuest = this.peers[idx]?.shareId;
      if (this._shareBeginNeed) {
        if (shareGuest && this._shareBeginNeed.has(shareGuest)) this._shareNoteBegan(shareGuest, m.attempt);
        return;
      }
      this.startReadyGuests.add(idx);
      if (matchStartReady(this.startExpectedGuests, this.startReadyGuests.size)) {
        this.startBarrier = false;
        this._netClockLast = performance.now();
        this.acc = 0;
        this.ui.setWaiting(false);
        this.ui.showBanner('⚔️ All players loaded — the war begins.', '', 2600);
      } else {
        const pending = this.startExpectedGuests - this.startReadyGuests.size;
        this.ui.setWaiting(true, `⏳ Waiting for ${pending} player${pending === 1 ? '' : 's'} to load…`);
      }
    }
    else if (m.t === 'input' || m.t === 'worldDone') this._snapshotHost?.receive(idx, m, this.game);
    else if (m.t === 'cmd' && !this._snapshotHost) {
      const command = guestCommand(m.c, this._guestPlayer(idx), this.game?.heroes.length || 0, this.game);
      if (command && this.guestCmdQueues[idx]) this.guestCmdQueues[idx].push(command);
    }
    else if (m.t === 'needWindow') {
      const peer = this.peers[idx];
      if (!peer) return;
      const start = Number(m.w);
      const recent = [];
      for (let n = start; n < start + 32; n++) {
        const commands = this._windowHistory.get(n);
        if (commands) recent.push([n, commands]);
      }
      if (recent.length) {
        peer.sendFast({ t: 'w', w: recent[0][0], c: recent[0][1], p: recent.slice(1) });
        return;
      }
      this._sendGuestResync(idx, m.recovery);
    }
    else if (m.t === 'snap') this._sendGuestResync(idx, m.recovery);
    else if (m.t === 'snapDone') {
      const peer = this.peers[idx];
      if (peer && m.recovery && peer._sentRecovery === m.recovery) peer._doneRecovery = m.recovery;
    }
    else if (m.t === 'h') this._checkGuestHash(m.w, m.h, idx);
    else if (m.t === 'chat' && this.netMode && !this.lobby?.game) {
      const peer = this.peers[idx];
      if (!peer || performance.now() < (peer.chatAfter || 0)) return;
      const guest = this._shareLobby?.seats.find(s => s.id === peer.shareId);
      const msg = relayChat(m.text, guest?.name || this.guestNames[idx], this._guestPlayer(idx));
      if (!msg) return;
      peer.chatAfter = performance.now() + 550;
      this.ui.gameChatAdd(msg);
      this._broadcast(msg);
    }
  }

  _broadcast(msg) {
    for (const p of this.peers) p.send(msg);
  }

  _startPendingSpectators() {
    // Called only before commands at a whole lockstep boundary. The snapshot
    // does not contain that window yet, so the first buffered packet is exact.
    for (const rec of this.pendingSpectators) {
      if (rec.started || !rec.peer.open) continue;
      rec.started = true;
      rec.frame = this.simFrame;
      rec.buffer = [];
      rec.overflow = false;
      rec.peer.send({ t: 'spectateStart', snap: this.game.snapshot(), frame: rec.frame });
    }
  }

  _broadcastSpectators(msg) {
    for (const rec of this.pendingSpectators) {
      if (!rec.started || rec.overflow) continue;
      if (rec.buffer.length >= NET_SPECTATOR_BUFFER) {
        // Do not grow memory indefinitely on a slow-loading watcher. Once its
        // current restore finishes, Ready requests a fresh boundary snapshot.
        rec.buffer.length = 0;
        rec.overflow = true;
      } else rec.buffer.push(msg);
    }
    for (const p of this.spectators) p.send(msg);
  }

  _checkGuestHash(w, h, idx) {
    const mine = this.hashes.local.get(w);
    if (mine === undefined || mine === h || this.desynced) return;
    const decision = desyncRecovery({ attempts: this._desyncAttempts || [], now: Date.now() });
    this._desyncAttempts = decision.attempts;
    if (decision.action === 'terminal') {
      this.desynced = true;
      this._broadcast({ t: 'desync' });
      this.ui.showBanner('⚠️ Games desynced — everyone should refresh and reconnect.', 'bad', 10000);
      return;
    }
    const peer = this.peers[idx];
    if (!peer?.open || !this.game) return;
    this.ui.showBanner('Restoring the shared battlefield…', '', 2500);
    peer.send(withGuestRecording({
      t: 'resync', snap: this.game.snapshot(), you: this._guestPlayer(idx), frame: this.simFrame,
      match: this._sharedMatchFields(), reason: 'desync',
    }, this.game, peer));
  }

  async joinGame(code) {
    this.audio.init();
    this.mpRole = 'guest';
    this.net = new NetSession();
    this._attachNetDiagnostics(this.net);
    this.net.onOpen = () => this.net.send(this._heroPayload());
    this.net.onMessage = (m) => this._onGuestMsg(m);
    this.net.onClose = () => {
      if (this.netMode && this.game && !this.game.over) {
        this.pause();
        this.ui.showBanner('⚠️ Connection to the host was lost.', 'bad', 8000);
      }
    };
    try {
      const reply = await this.net.join(code);
      this.ui.mpShowReply(reply);
    } catch (e) {
      this.ui.mpStatus('❌ Bad invite code.');
    }
  }

  // Share-link co-op. The link only exchanges WebRTC signaling. Command
  // windows, the load barrier, and the hash stay on the existing lockstep path.
  // Friends join before Start. After that the link refuses a new hero.
  _shareSelfId() {
    if (shareId(this._shareSelf)) return this._shareSelf;
    const id = this._tabSession().id;
    this._shareSelf = shareId(id) ? id : crypto.randomUUID();
    return this._shareSelf;
  }

  _shareLiveness() {
    return { receivedAt: this._shareReceivedAt || null, hostPresent: !!this._shareHostPresent };
  }

  _noteSharePresence(members) {
    const list = Array.isArray(members) ? members : [];
    const ids = list.map((member) => member?.id).filter(Boolean);
    this._sharePresentIds = ids.length ? new Set(ids) : null;
    const hostId = this._shareLobby?.hostId;
    this._shareHostPresent = !!(hostId && list.some((member) => member?.role === 'host' && member.id === hostId));
    if (this._shareHostPresent) this._shareReceivedAt = Date.now();
  }

  _shareTrackPresence() {
    if (!this._shareCode || !this._shareSelf) return;
    const payload = {
      id: this._shareSelf,
      role: this.mpRole === 'host' ? 'host' : 'guest',
      name: this._shareDisplayName(),
    };
    for (const hub of this._shareHubList || []) hub.track?.(this._shareCode, payload);
  }

  _consumeShareLink() {
    let parsed = null;
    try { parsed = parseShareLocation(location.search); } catch { parsed = null; }
    if (!parsed) return;
    this._guestSession = true;
    this.ui.noteGuestSession();
    this.ui._accountAccepted = true;
    this.ui._shareLive = true;
    if (!parsed.ok) {
      this.ui.showShareNotice({ title: 'Invite link', copy: shareFailureCopy('invalid'), tone: 'bad' });
      return;
    }
    void this._enterShare(parsed.code);
  }

  async _enterShare(code) {
    let hostCode = '';
    try { hostCode = sessionStorage.getItem('zillions.share.host') || ''; } catch { /* private mode */ }
    if (new URLSearchParams(location.search).get('custom')!=='1') await this._ensureDefaultCommander();
    if (hostCode === code) {
      this._resumeShareHost(code);
      return;
    }
    this._joinShareLink(code);
  }

  _rememberShareHost() {
    if (!this._shareCode || !this._shareUrl) return;
    try { sessionStorage.setItem('zillions.share.host', this._shareCode); } catch { /* private mode */ }
    try { history.replaceState(null, '', this._shareUrl); } catch { /* ignore */ }
  }

  _resumeShareHost(code) {
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(`zillions.share.${code}`) || 'null'); } catch { saved = null; }
    const lobby = saved?.lobby;
    // Duplicate tabs can inherit the host marker. A reload or rematch must
    // still own the saved seat and reclaim this browser's hosting lease.
    const restorable = lobby?.code === code && !lobby.closed
      && (lobby.started || lobby.expiresAt > Date.now())
      && Array.isArray(lobby.seats) && lobby.seats.every(seat => seat?.id)
      && lobby.seats.find(seat => seat.host)?.id === lobby.hostId;
    if (restorable && lobby.hostId === this._shareSelfId() && this._tabSession().claimLease({ kind:'share' }).ok) {
      this._shareCode = code;
      this._shareUrl = shareUrl(location.origin, code, lobby.custom);
      this._shareLobby = { ...lobby, seats: lobby.seats.map((seat) => ({ ...seat, linked: !!seat.host, transport: '' })) };
      // A mailbox can replay the previous match's join followed by its
      // Ready message. Never bind either to the reopened invite.
      try {
        const retired = JSON.parse(sessionStorage.getItem('zillions.share.retired') || 'null');
        if (retired?.code === code) this._retiredShareSessions = new Set(retired.sessions);
      } catch { /* no saved rematch */ }
      this._shareGuestSessions = new Map(lobby.seats.filter((seat) => !seat.host).map((seat) => [seat.id, seat.session]));
      this._shareSeen = new Set();
      this._shareHands = new Map();
      this._shareFailed = false;
      this.mpRole = 'host';
      this.ui._shareLive = true;
      if (lobby.custom) this.ui.preselectHero(lobby.seats.find(s=>s.host)?.hero);
      if (lobby.started || !shareClientMatch(lobby).ok) {
        // A refreshed host cannot resume an in-flight simulation or keep
        // advertising seats under the previous build's protocol.
        this._shareLobby = closeLobby(this._shareLobby, Date.now());
        this._bindShareTransport('host');
        if (lobby.started) this._sharePublishLobby(); // _leaveShareLink closes staging rooms.
        this._leaveShareLink();
        this.ui.showBanner(!lobby.started ? shareFailureCopy('incompatible') : lobby.custom
          ? 'Refreshing ended the shared match. Host a new game to invite your friends again.'
          : 'The invite ended when the host refreshed. Resume your saved siege from Play Solo.', '', 8000);
        return;
      }
      this.ui.selectedLevel = lobby.level || 1;
      this.ui.showSetup({ mode: lobby.mode || 'campaign', share:true, custom:!!lobby.custom || isLocalCastleTrial(lobby.level) });
      this.ui.setRoomSettings({
        level: lobby.level || 1,
        difficulty: lobby.difficulty || 'casual',
        isHost: true,
        mode: lobby.mode || 'campaign',
      });
      this._bindShareTransport('host');
      this._startShareHeartbeat();
      this._shareSig = '';
      this._renderShareHost();
      this._rememberShareHost();
      return;
    }
    this.ui.showShareNotice({
      title: 'Could not restore invite', tone: 'bad',
      copy: restorable
        ? 'This lobby belongs to another tab. Return to that tab to host, or use Join with the invite link to play as a guest.'
        : 'The saved lobby is unavailable or has ended. Go back and create a new invite.',
    });
  }

  async _requestShareInvite() {
    if (levelById(this.ui.selectedLevel)?.localOnly && !levelById(this.ui.selectedLevel).laneTest) { this.ui.showBanner('This map is solo only.', '', 3000); return; }
    this.ui._clearBusy();
    if (this.game && !this.game.over) {
      this.ui.showBanner(shareFailureCopy('started'), 'bad', 5200);
      return;
    }
    if (this.onlineMode && this.lobby?.game) {
      this.ui.showBanner('Leave this room before creating an invite link.', 'bad', 4000);
      return;
    }
    if (this.mpRole === 'guest' && this._shareCode) {
      this.ui.showBanner('You are already in this siege. The host shares the invite.', '', 3200);
      return;
    }
    if (!this.auth?.isSignedIn()) {
      this._guestSession = true;
      this.ui.noteGuestSession();
      this.ui._accountAccepted = true;
    }
    if (!this.ui._customBattle && !isLocalCastleTrial(this.ui.selectedLevel)) await this._ensureDefaultCommander();
    if (!this.ui._diffPicked) this.ui.selectedDiff = QUICK_DEFAULTS.difficulty;
    if (!this.ui.selectedLevel) this.ui.selectedLevel = 1;
    this._openShareLobby();
    if (this._shareUrl) this.ui.copyShareUrl(this._shareUrl);
  }

  async _ensureDefaultCommander() {
    if (!this.ui.selectedMode) this.ui.selectedMode = 'campaign';
    if (!this.ui._diffPicked) this.ui.selectedDiff = QUICK_DEFAULTS.difficulty;
    if (chapterFounder(this.profile)) {
      const founder = chapterFounder(this.profile);
      if (founder?.proxyHero) this.ui.selectedHero = founder.proxyHero;
      return;
    }
    await this._createMmoCharacter({
      name: QUICK_DEFAULTS.founderName,
      faction: { name: QUICK_DEFAULTS.chapterName, color: QUICK_DEFAULTS.color, emblem: QUICK_DEFAULTS.emblem },
      appearance: QUICK_DEFAULTS.color,
      raceKey: 'human',
      customization: {},
      quiet: true,
    });
    const character = await this._bindDeployedLeader(QUICK_DEFAULTS.leader);
    this.profile.quickSetupDone = true;
    this._storeProfileLocally();
    if (character?.proxyHero) this.ui.selectedHero = character.proxyHero;
    this.ui.setProfile(this.profile);
  }

  _showShareDraft() {
    if (!this.ui._diffPicked) this.ui.selectedDiff = QUICK_DEFAULTS.difficulty;
    this.ui.showSetup({ mode: this.ui.selectedMode || 'campaign', share: true });
    this.ui.setRoomSettings({
      level: this.ui.selectedLevel || 1,
      difficulty: this.ui.selectedDiff || QUICK_DEFAULTS.difficulty,
      isHost: true,
      mode: this.ui.selectedMode || 'campaign',
    });
    this.ui.showShareDraft();
  }

  _openShareLobby() {
    this.ui._clearBusy();
    if (this._shareLobby && !this._shareLobby.closed && !this._shareLobby.started) {
      this.ui._shareLive = true;
      this.ui.showSetup({ mode: this._shareLobby.mode, share:true, custom:!!this._shareLobby.custom || isLocalCastleTrial(this._shareLobby.level) });
      this.ui.setRoomSettings({
        level: this._shareLobby.level,
        difficulty: this._shareLobby.difficulty,
        isHost: true,
        mode: this._shareLobby.mode,
      });
      this._shareSig = '';
      this._renderShareHost();
      return;
    }
    const claim = this._tabSession().claimLease({ kind: 'share' });
    if (!claim.ok) {
      this.ui.showBanner('This browser already has a lobby open in another tab. Use that tab, or close it before hosting here.', 'bad', 5500);
      return;
    }
    const id = this._shareSelfId();
    const code = randomShareCode();
    this._shareCode = code;
    this._shareUrl = shareUrl(location.origin, code, this.ui._customBattle);
    this._shareSeen = new Set();
    this._shareHands = new Map();
    this._shareFailed = false;
    this.mpRole = 'host';
    this._shareLobby = createLobby({
      code,
      hostId: id,
      hostName: this._publicName(),
      custom: !!this.ui._customBattle,
      hero: this.ui.selectedHero || 'scott',
      unlockedLevel: highestUnlockedLevel(this.profile?.campaign),
      now: Date.now(),
      mode: this.ui.selectedMode || 'campaign',
      level: this.ui.selectedLevel || 1,
      difficulty: this.ui.selectedDiff || QUICK_DEFAULTS.difficulty,
    });
    if (this.ui._localHostSetup) this._shareLobby.hostSlots = { ...this._localHostSlots };
    this._rememberShareHost();
    this.ui._shareLive = true;
    this.ui.showSetup({ mode: this._shareLobby.mode, share:true, custom:!!this._shareLobby.custom || isLocalCastleTrial(this._shareLobby.level) });
    this.ui.setRoomSettings({
      level: this._shareLobby.level,
      difficulty: this._shareLobby.difficulty,
      isHost: true,
      mode: this._shareLobby.mode,
    });
    this._shareIcePromise = this.lobby?.iceServers?.length ? Promise.resolve(this.lobby.iceServers) : loadShareIceServers();
    this._bindShareTransport('host');
    this._sharePublishLobby();
    this._startShareHeartbeat();
    this._shareSig = '';
    this._renderShareHost();
  }

  _startShareHeartbeat() {
    this._stopShareHeartbeat();
    const tick = () => {
      this._tabSession().touch();
      if (this.mpRole === 'host' && this._shareLobby) {
        this._tabSession().refreshLease();
        this._reapShareSeats();
        this._sharePublishLobby();
        this._shareTrackPresence();
        for (const seat of this._shareLobby.seats || []) {
          if (seat.host || seat.linked) continue;
          this._shareSendPing(seat.id);
          this._shareConsiderLink(seat.id);
        }
        this._sharePollBegin();
        return;
      }
      if (this.mpRole !== 'guest' || !this._shareLobby) return;
      const mine = this._shareLobby.seats?.find((seat) => seat.id === this._shareSelf);
      this._retryShareReady();
      if (mine && !mine.linked) this._shareSendPing(this._shareLobby.hostId);
      this._shareSendCatchup();
      if (this._shareRejoinArmed || (this.netMode && this.game && !this.game.over && !this.net?.open)) {
        this._shareRejoinTick();
        return;
      }
      if (this.netMode) {
        this._sharePublish({ t: 'here', name: this._shareDisplayName() });
        return;
      }
      const decision = admitGuest(this._shareLobby, { id: this._shareSelf }, Date.now(), this._shareLiveness());
      if (!decision.ok) this._failShare(decision.reason);
      else {
        this._sharePublish({ t: 'here', name: this._shareDisplayName() });
        this._shareTrackPresence();
        const mine = this._shareLobby.seats?.find((seat) => seat.id === this._shareSelf);
        if (mine && !mine.linked) this._shareSendPing(this._shareLobby.hostId);
      }
    };
    try {
      const src = `setInterval(() => postMessage(0), ${SHARE_HEARTBEAT_MS});`;
      this._shareWorker = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })));
      this._shareWorker.onmessage = tick;
    } catch {
      this._shareBeat = setInterval(tick, SHARE_HEARTBEAT_MS);
    }
  }

  _stopShareHeartbeat() {
    if (this._shareWorker) {
      try { this._shareWorker.terminate(); } catch { /* already gone */ }
      this._shareWorker = null;
    }
    clearInterval(this._shareBeat);
    this._shareBeat = null;
  }

  _joinShareLink(code) {
    this._shareFailed = false;
    this._shareSession = crypto.randomUUID();
    this._shareReadyIntent = null;
    this._shareCode = code;
    this._shareSelf = this._shareSelfId();
    this._shareSeen = new Set();
    this._shareHands = new Map();
    this._shareAnnounced = false;
    this._shareGuestShown = false;
    this._shareLobby = null;
    this._retiredShareSessions = null;
    this._nextInvite = false;
    this._awaitInviteRematch = false;
    this.mpRole = 'guest';
    this._shareIcePromise = this.lobby?.iceServers?.length ? Promise.resolve(this.lobby.iceServers) : loadShareIceServers();
    this.ui._shareLive = true;
    this.ui.showShareNotice({ title: 'Joining siege', copy: 'Looking for the host…' });
    this._bindShareTransport('guest');
    clearTimeout(this._shareDiscover);
    // Count live event-loop turns, not wall time. A cold CI page can block
    // the thread longer than the old 8s timer, and that timer then fired
    // before the in-flight lobby poll resolved and called the link invalid.
    let turns = 0;
    this._shareDiscover = setInterval(() => {
      if (this._shareLobby || this._shareFailed) { clearTimeout(this._shareDiscover); return; }
      turns += 1;
      if (turns * 2000 >= SHARE_DISCOVER_MS * 4) this._failShare('invalid');
    }, 2000);
    this._startShareHeartbeat();
  }

  _bindShareTransport(role) {
    this._shareHubList = [createBrowserHub()];
    this._shareUnsubs = [];
    const code = this._shareCode;
    const generation = this._shareGeneration = (this._shareGeneration || 0) + 1;
    const onMessage = (message) => { if (generation === this._shareGeneration) this._onShareMessage(message); };
    const relayUrl = globalThis.__zillionsShareRelay;
    if (relayUrl) {
      // The browser hub still writes the lobby snapshot this tab reloads.
      // The relay is what the other browser actually hears.
      const local = createBrowserHub();
      const hub = createRelayHub(relayUrl);
      this._shareHubList = [local, hub];
      this._shareUnsubs = [
        local.subscribe(this._shareCode, onMessage, { replay: role === 'guest' ? 'lobby' : 'none' }),
        hub.subscribe(this._shareCode, onMessage),
      ];
      this._shareRelay = true;
      this._shareReach = 'subscribed';
      if (this.mpRole === 'host') this._sharePublishLobby();
      return;
    }
    this._shareUnsubs.push(this._shareHubList[0].subscribe(this._shareCode, onMessage, { replay: role === 'guest' ? 'lobby' : 'none' }));
    this._shareRelay = undefined;
    this._shareReach = 'connecting';
    getSupabaseClient().then((client) => {
      if (generation !== this._shareGeneration || code !== this._shareCode) return;
      try { client.realtime?.connect?.(); } catch { /* subscribe connects as well */ }
      const hub = createSupabaseHub(client, {
        presenceKey: this._shareSelf,
        onStatus: (status) => {
          if (generation !== this._shareGeneration) return;
          this._shareReach = status;
          this._shareSig = '';
          if (status === 'subscribed' && this.mpRole === 'host') this._sharePublishLobby();
          this._renderShareHost();
        },
      });
      this._shareHubList.push(hub);
      this._shareRelay = true;
      this._shareUnsubs.push(hub.subscribe(this._shareCode, onMessage));
      if (hub.onPresence) {
        this._shareUnsubs.push(hub.onPresence(this._shareCode, (members) => {
          if (generation !== this._shareGeneration) return;
          this._noteSharePresence(members);
        }));
      }
      this._shareTrackPresence();
      if (this.mpRole === 'host') this._sharePublishLobby();
      this._shareSig = '';
      this._renderShareHost();
    }).catch(() => {
      if (generation !== this._shareGeneration) return;
      this._shareRelay = false;
      this._renderShareHost();
    });
  }

  _sharePublish(partial) {
    if (!this._shareCode || !this._shareSelf) return;
    const session = this.mpRole === 'host'
      ? partial.session ?? this._shareGuestSessions?.get(partial.to)
      : this._shareSession;
    const message = { v: 1, id: shareMessageId(), at: Date.now(), from: this._shareSelf, ...partial, session };
    if (partial.t === 'join' && snapshotsEnabled()) message.hostSnapshots = 1;
    for (const hub of this._shareHubList || []) {
      try { hub.publish(this._shareCode, message); } catch { /* one transport can fail */ }
    }
  }

  _sharePublishLobby() {
    if (!this._shareLobby) return;
    this._shareLobby = touchLobby(this._shareLobby, Date.now());
    this._sharePublish({ t: 'lobby', lobby: publicShareLobby(this._shareLobby) });
  }

  _noteShareSetup() {
    if (!this._shareLobby || this.mpRole !== 'host' || this._shareLobby.started || this.netMode) return;
    const nextMode = this.ui.selectedMode || 'campaign';
    const cap = lobbySeatLimit(this.ui.selectedLevel, nextMode);
    if (shareLobbyPositions(this._shareLobby).some(seat => seat > cap)) {
      this.ui.showBanner('A player is seated beyond this map’s slot limit. Free that seat before switching.', 'bad', 4200);
      this.ui.applySetupMode(this._shareLobby.mode);
      this._shareSig = '';
      this._renderShareHost();
      return;
    }
    const opponents = shareOpponents(this._shareLobby) && this.ui.selectedLevel === this._shareLobby.level;
    this._shareLobby = clearGuestReady({
      ...this._shareLobby,
      mode: this.ui.selectedMode || 'campaign',
      level: this.ui.selectedLevel || 1,
      difficulty: this.ui.selectedDiff || 'normal',
      opponents, maxPlayers: opponents ? 2 : cap,
      hostSlots: this._shareLobby.level === this.ui.selectedLevel && this._shareLobby.mode === this.ui.selectedMode ? this._shareLobby.hostSlots : {},
    }, Date.now());
    this._shareSig = '';
    this._sharePublishLobby();
    this._renderShareHost();
  }

  _sealShareLobby() {
    if (!this._shareLobby || this.mpRole !== 'host' || this._shareLobby.started) return;
    for (const [id, peer] of [...(this._shareHands || [])]) {
      if (peer.open) continue;
      peer.shareDropped = true;
      this._shareHands.delete(id);
      try { peer.destroy(); } catch { /* handshake already dead */ }
      this._shareLobby = releaseGuest(this._shareLobby, id, Date.now());
      this._sharePublish({ t: 'reject', to: id, reason: 'started' });
    }
    this._shareLobby = markStarted(this._shareLobby, Date.now());
    this._sharePublishLobby();
  }

  _shareRoster() {
    return (this._shareLobby?.seats || []).map((seat, index) => {
      const view = shareSeatState(seat);
      return {
        seat: seat.position ?? index + 1,
        userId: seat.id,
        name: seat.name,
        hero: seat.hero,
        host: !!seat.host,
        you: seat.id === this._shareSelf,
        ready: view.ready,
        unlockedLevel: seat.unlockedLevel || 1,
        state: view.state,
      };
    });
  }

  _shareSoloBlocked() {
    if (!this._shareHadGuest || !this._shareLobby || this._shareLobby.started || shareOpponents(this._shareLobby)) return false;
    return !(this._shareLobby.seats || []).some((seat) => !seat.host);
  }

  _shareRememberGuests() {
    if ((this._shareLobby?.seats || []).some((seat) => !seat.host)) {
      this._shareHadGuest = true;
      this._shareSoloConfirm = false;
    }
  }

  _shareGuestLabel(name, id) {
    const aliases = [this._shareHostLabel(), this._shareLobby?.hostName, this._publicName()].filter(Boolean);
    let label = name;
    for (const hostName of aliases) label = shareGuestName({ name: label, id, hostName });
    return label;
  }

  // A data channel that never opens does not close, so the seat stays and
  // Start waits forever. A later heartbeat replaces that handshake without
  // removing the seat. The gap keeps a slow ICE attempt from being restarted
  // on every 2s check-in.
  _shareKickLink(message) {
    if (!message?.from || this._shareLobby?.started) return;
    // A delayed heartbeat can repair a handshake, never claim a seat.
    const seat = this._shareLobby?.seats?.find(s => !s.host && s.id === message.from);
    if (!seat?.session || seat.session !== message.session || seat.transport === 'relay') return;
    if (this._shareWebrtcFailed?.has(message.from)) return;
    const peer = this._shareHands?.get(message.from);
    if (peer?.open || peer?.relay || this._sharePendingJoins?.has(message.from)) return;
    const last = this._shareOfferAt?.get(message.from) || 0;
    if (last && Date.now() - last < 12000) return;
    void this._acceptShareGuest({
      ...message,
      t: 'join',
      hero: seat.hero,
      claim: true,
      ready: !!seat.ready,
      rejoin: !!peer,
      protocolVersion: LOBBY_PROTOCOL_VERSION,
      clientVersion: CLIENT_VERSION,
    });
  }

  _shareSendPing(to) {
    if (!to || to === this._shareSelf) return;
    this._sharePublish({ t: 'ping', n: Date.now() % 1000000, to });
  }

  _shareFanBegin() {
    const payload = this._shareBeginPayload;
    if (!payload || !this._shareBeginNeed) return;
    this.peers.forEach((peer, index) => {
      const id = peer.shareId;
      if (!id || !this._shareBeginNeed.has(id) || this._shareBegan?.has(id)) return;
      const start = { ...payload, you: guestPlayer(index, levelById(payload.level).conquest && payload.heroes) };
      this._sharePublish({ t: 'begin', to: id, start });
      if (peer.open) peer.send({ t: 'start', ...start });
    });
  }

  _shareNoteBegan(id, attempt) {
    if (attempt !== this._shareBeginPayload?.attempt) return;
    if (!this._shareBeginNeed?.has(id) || this._shareBegan?.has(id)) return;
    this._shareBegan.add(id);
    if ([...this._shareBeginNeed].every((guestId) => this._shareBegan.has(guestId))) void this._shareFinishBegin();
  }

  async _shareFinishBegin() {
    if (this._shareBeginFinished || !this._shareBeginPayload) return;
    if ([...this._shareBeginNeed].some(id => !this._shareLobby?.seats?.some(seat => seat.id === id))) {
      this._cancelShareBegin();
      return;
    }
    this._shareBeginFinished = true;
    const { d, heroes, level, mode, culture, match, authority } = this._shareBeginPayload;
    this._sealShareLobby();
    await this.startGame(d, null, { heroes, myPlayer: 0, role: 'host', level, mode, culture, match, authority });
    this.startBarrier = false;
    this._netClockLast = performance.now();
    this.acc = 0;
    this.ui.setWaiting(false);
    this.ui.showBanner('⚔️ All players loaded — the war begins.', '', 2600);
  }

  _cancelShareBegin(byHost = false) {
    if (!this._shareBeginNeed || this._shareBeginFinished) return;
    const attempt = this._shareBeginPayload?.attempt;
    this._shareBeginNeed = null;
    this._shareBeginPayload = null;
    this._shareBegan = null;
    this.startBarrier = false;
    this._shareLobby = clearGuestReady({ ...this._shareLobby, cancelledStart: attempt }, Date.now());
    this._shareSig = '';
    this._sharePublishLobby();
    this._renderShareHost();
    this.ui.showBanner(byHost ? 'Back in the lobby. Players can ready up again.' : 'Launch canceled: a player left. Wait for everyone to reconnect and mark Ready.', '', 6000);
  }

  _sharePollBegin() {
    if (!this._shareBeginNeed || this._shareBeginFinished) return;
    for (const id of [...this._shareBeginNeed]) {
      if (!this._shareLobby?.seats?.some((seat) => seat.id === id && !seat.host)) { this._cancelShareBegin(); return; }
    }
    if (!this._shareBeginNeed.size) {
      this._shareBeginNeed = null;
      this._shareBeginPayload = null;
      this.startBarrier = false;
      this._shareSig = '';
      this._renderShareHost();
      this.ui.showBanner('The guest left before entering. Press Start again to play alone.', '', 6000);
      return;
    }
    const missing = [...this._shareBeginNeed].filter((id) => !this._shareBegan?.has(id));
    if (!missing.length) {
      void this._shareFinishBegin();
      return;
    }
    if (!this._shareBeginReminded && Date.now() - this._shareBeginAt > 20000) {
      this._shareBeginReminded = true;
      const names = missing.map((id) => this._shareLobby?.seats?.find((seat) => seat.id === id)?.name || 'A guest');
      this.ui.showBanner(`${names.join(', ')} did not enter the match. Still waiting for their acknowledgement.`, 'bad', 8000);
      this._shareSig = '';
      this._renderShareHost();
    }
    this._shareFanBegin();
  }

  async _acceptShareBegin(start) {
    if (!start || this.mpRole === 'host') return;
    if (start.authority && (!this._shareLobby?.custom || !snapshotsEnabled())) return;
    if (start.attempt && start.attempt === this._shareLobby?.cancelledStart) return;
    if (this._shareBeginLoading) return;
    if (this._shareLobby?.started && !this.game && !start.snap) {
      this._sharePublish({ t: 'catchup' });
      return;
    }
    if (this._shareBeginAcked && this.game && this.netMode) {
      this._sharePublish({ t: 'began', attempt: this._shareStartAttempt });
      return;
    }
    if (this._shareBeginAcked) return;
    this._shareBeginLoading = true;
    this._shareStartAttempt = start.attempt;
    const generation = this._shareGeneration;
    try {
      this.ui.setWaiting(true, '⏳ Loading the shared battlefield…');
      const match = this._sharedMatch(start.match);
      if (start.snap) await this.startGame(start.snap.diff, null, { myPlayer: start.you, role: 'guest', match }, start.snap);
      else await this.startGame(start.d, null, { heroes: start.heroes, myPlayer: start.you, role: 'guest', level: start.level, mode: start.mode, culture: start.culture, match, authority: start.authority });
      if (generation !== this._shareGeneration) return;
      this._shareBeginAcked = true;
      this._sharePublish({ t: 'began', attempt: start.attempt });
      if (this.net?.open) this.net.send({ t: 'startReady', attempt: start.attempt });
      this.ui.setWaiting(true, '⏳ Loaded — waiting for host to begin…');
    } catch (error) {
      this._shareBeginAcked = false;
      this.ui.showBanner('Could not enter the match. Still trying.', 'bad', 4000);
      console.warn('share begin failed', error);
    } finally {
      if (generation === this._shareGeneration) this._shareBeginLoading = false;
    }
  }

  _shareSendCatchup() {
    if (this.mpRole !== 'guest' || !this._shareLobby?.started || this.game || this._shareBeginAcked || this._shareBeginLoading) return;
    if (this._resyncing && performance.now() < this._resyncRetryAt) return;
    const mine = this._shareLobby.seats?.find((seat) => seat.id === this._shareSelf && !seat.host);
    if (!mine) return;
    const now = Date.now();
    if (this._shareCatchupAt && now - this._shareCatchupAt < 2000) return;
    this._shareCatchupAt = now;
    this._sharePublish({ t: 'catchup' });
  }

  _shareRelayProven(id) {
    return !!(this._shareSawPing?.has(id) && this._shareSawPong?.has(id));
  }

  // One decision for the seat label and START. WebRTC wins when its own
  // ping comes back within a few seconds. Otherwise the realtime channel,
  // which already proved both directions, carries lockstep.
  _shareConsiderLink(id) {
    const seat = this._shareLobby?.seats?.find((entry) => entry.id === id && !entry.host);
    if (!seat || seat.linked || seat.transport) return;
    const peer = this._shareHands?.get(id);
    const since = this._shareSeatedAt?.get(id) || Number(seat.joinedAt) || Date.now();
    const webrtcUp = !!(peer && peer.open && !peer.relay && this._shareWebrtcPong?.has(id));
    if (webrtcUp) {
      this._shareMarkLinked(id, 'webrtc');
      return;
    }
    const waiting = !this._shareWebrtcFailed?.has(id) && Date.now() - since < SHARE_LINK_FALLBACK_MS;
    if (waiting) return;
    if (this._shareRelayProven(id)) this._shareUseRelay(id);
  }

  _shareMarkLinked(id, transport) {
    if (!this._shareLobby?.seats?.some((seat) => seat.id === id)) return;
    this._shareLobby = {
      ...this._shareLobby,
      seats: this._shareLobby.seats.map((seat) => (seat.id === id ? { ...seat, linked: true, transport } : seat)),
    };
    this._shareSig = '';
    this._sharePublishLobby();
    this._renderShareHost();
  }

  _shareUseRelay(id) {
    const seat = this._shareLobby?.seats?.find((entry) => entry.id === id);
    if (!seat || seat.transport === 'relay') {
      if (seat && !seat.linked) this._shareMarkLinked(id, 'relay');
      return;
    }
    const old = this._shareHands?.get(id);
    if (old && !old.relay) {
      old.onClose = null;
      try { old.destroy(); } catch { /* the data channel is not the match */ }
      this._shareHands.delete(id);
      const idx = this.peers.indexOf(old);
      if (idx >= 0 && !this.netMode) {
        this.peers.splice(idx, 1);
        this.guestHeroes.splice(idx, 1);
        this.guestNames.splice(idx, 1);
        this.guestCmdQueues.splice(idx, 1);
        this.peerUserIds.splice(idx, 1);
      }
    }
    const peer = createShareRelayPeer(id);
    peer._emit = (obj) => this._shareSendTo(id, obj);
    peer.onMessage = (incoming) => {
      if (incoming?.t === 'probe' || incoming?.t === 'probeAck') return;
      const idx = this.peers.indexOf(peer);
      if (idx >= 0) this._onHostMsg(idx, incoming);
    };
    peer.onOpen = () => this._bindSharePeer(peer, id);
    this._shareHands.set(id, peer);
    peer.markOpen();
    this._shareMarkLinked(id, 'relay');
  }

  _shareSendTo(to, body) {
    const chunkId = `${Date.now().toString(36)}-${(this._shareChunkSeq = (this._shareChunkSeq || 0) + 1)}`;
    for (const part of packShareLink(body, chunkId)) this._sharePublish({ t: 'link', to, ...part });
  }

  _shareAcceptLink(from, body) {
    if (!body) return;
    if (this.mpRole === 'host') {
      const peer = this._shareHands?.get(from);
      peer?.deliver?.(body);
      return;
    }
    if (this.net?.relay) {
      this.net.deliver(body);
      return;
    }
    this._shareInbox ??= [];
    this._shareInbox.push(body);
    this._ensureGuestRelay();
  }

  _ensureGuestRelay() {
    const mine = this._shareLobby?.seats?.find((seat) => seat.id === this._shareSelf);
    if (this.mpRole !== 'guest' || !mine?.linked || mine.transport !== 'relay') return;
    if (this.net?.relay) return;
    if (this.net) {
      this.net.onClose = null;
      try { this.net.destroy(); } catch { /* replaced by the relay */ }
      this.net = null;
    }
    const hostId = this._shareLobby.hostId;
    const net = createShareRelayPeer(hostId);
    net._emit = (obj) => this._shareSendTo(hostId, obj);
    net.onMessage = (incoming) => {
      if (incoming?.t === 'probe' || incoming?.t === 'probeAck') return;
      this._onGuestMsg(incoming);
    };
    net.onOpen = () => {
      this._shareRejoinArmed = false;
      this._shareLostAt = 0;
      try { net.send(this._heroPayload()); } catch { /* the next window still carries it */ }
    };
    this.net = net;
    this._attachNetDiagnostics(net);
    const queued = this._shareInbox || [];
    this._shareInbox = [];
    net.markOpen();
    for (const body of queued) net.deliver(body);
  }

  _shareOpenIds() {
    const openIds = new Set();
    for (const seat of this._shareLobby?.seats || []) {
      const peer = this._shareHands?.get(seat.id);
      const recent = Date.now() - Number(seat.joinedAt || 0) < 8000;
      if (!seat.host && seat.linked && peer?.open && recent) openIds.add(seat.id);
    }
    return openIds;
  }

  _shareCanLaunch() {
    if (!this._shareLobby || this._shareLobby.started) return true;
    const gate = shareLaunchReady(this._shareLobby, this._shareOpenIds());
    if (gate.ready) return true;
    if (gate.blockers.length) {
      const names = gate.blockers.map((seat) => seat.name).join(', ');
      this.ui.showBanner(`Level ${this._shareLobby.level} is still locked for ${names}.`, 'bad', 5200);
    } else if (gate.connecting) {
      this.ui.showBanner('Start unlocks when every friend is connected.', '', 4200);
    } else {
      this.ui.showBanner('Start unlocks when every friend marks Ready.', '', 4200);
    }
    this._shareSig = '';
    this._renderShareHost();
    return false;
  }

  _setShareOpponents(opponents) {
    if (this.mpRole !== 'host' || this.netMode || this._hostLaunching || this._shareBeginNeed || this._startLock) return;
    const room = setShareOpponents(this._shareLobby, opponents, Date.now());
    if (room === this._shareLobby) return;
    this._shareLobby = room;
    this._shareSoloConfirm = false;
    this._shareSig = '';
    this._sharePublishLobby();
    this._renderShareHost();
  }

  _setShareReady(ready) {
    if (this.mpRole !== 'guest' || !this._shareCode) return;
    const room = this._shareLobby;
    const setup = this._shareReadySetup();
    const mine = room?.seats?.find(seat => seat.id === this._shareSelf);
    const hero = this.ui.selectedHero;
    // A quick Ready can beat the host's acknowledgment of a hero pick.
    // Wait for exactly that one change, including its new ready epoch.
    if (ready && room?.custom && mine && hero && mine.hero !== hero) {
      const next = withSeatHero(room, mine.id, hero, mine.name, Date.now());
      this._shareReadyIntent = { ready:true, beforePick:setup, setup:shareReadySetup(next, mine.id) };
      return;
    }
    this._shareReadyIntent = { ready: !!ready, setup };
    this._retryShareReady();
  }

  _shareReadySetup() {
    return shareReadySetup(this._shareLobby, this._shareSelf);
  }

  _retryShareReady() {
    const intent = this._shareReadyIntent;
    if (!intent) return;
    if (this._shareLobby?.started || this._shareLobby?.closed) {
      this._shareReadyIntent = null;
      return;
    }
    const mine = this._shareLobby?.seats?.find((seat) => seat.id === this._shareSelf);
    const setup = this._shareReadySetup();
    if (intent.beforePick && intent.beforePick === setup) return;
    if (intent.setup !== setup || mine?.ready === intent.ready) {
      this._shareReadyIntent = null;
      return;
    }
    intent.beforePick = null;
    this._sharePublish({ t: 'ready', ready: intent.ready, setup: intent.setup });
  }

  _renderShareHost() {
    if (this.mpRole !== 'host' || !this._shareLobby || this.netMode) return;
    const name = this._publicName();
    const hostSeat = this._shareLobby.seats?.find((seat) => seat.host);
    if (hostSeat && hostSeat.name !== name) {
      this._shareLobby = withSeatHero(this._shareLobby, hostSeat.id, hostSeat.hero, name, Date.now());
      this._shareLobby = { ...this._shareLobby, hostName: name };
      this._sharePublishLobby();
    }
    for (const seat of this._shareLobby.seats || []) {
      if (seat.host) continue;
      const label = shareGuestName({ name: seat.name, id: seat.id, hostName: name });
      if (label === seat.name) continue;
      this._shareLobby = withSeatHero(this._shareLobby, seat.id, seat.hero, label, Date.now());
      this._sharePublishLobby();
    }
    const players = this._shareRoster();
    const gate = shareLaunchReady(this._shareLobby, this._shareOpenIds());
    const entering = !!(this._shareBeginNeed && !this._shareBeginFinished);
    const waitingOn = entering
      ? [...this._shareBeginNeed].filter((id) => !this._shareBegan?.has(id)).map((id) => this._shareLobby.seats?.find((seat) => seat.id === id)?.name || 'a guest')
      : [];
    const sig = `${JSON.stringify(players)}:${JSON.stringify(this._shareLobby.hostSlots)}:${this._shareLobby.mode}:${this._shareLobby.level}:${this._shareLobby.difficulty}:${this._shareLobby.maxPlayers}:${gate.ready}:${String(this._shareRelay)}:${this._shareReach || ''}:${this._shareSoloConfirm ? 1 : 0}:${waitingOn.join(',')}`;
    if (sig === this._shareSig && this.ui.root.querySelector('#share-url')) return;
    this._shareSig = sig;
    this._shareRememberGuests();
    const commanders = players.length + Object.values(this._shareLobby.hostSlots || {}).filter(s => s?.type === 'computer').length;
    const opponents = shareOpponents(this._shareLobby);
    const waitingForRival = opponents && players.length < 2;
    const blocked = (opponents || players.length > 1) && !gate.ready;
    const soloLeft = this._shareSoloBlocked();
    const offline = this._shareReach === 'connecting' || this._shareReach === 'reconnecting';
    const status = entering
      ? `Waiting for ${waitingOn.join(', ')} to load the battlefield.`
      : offline
      ? "Can't reach room, reconnecting…"
      : waitingForRival ? 'Send the invite link to your opponent.'
      : gate.blockers.length
      ? `Level ${this._shareLobby.level} is locked for ${gate.blockers.map((seat) => seat.name).join(', ')}.`
      : gate.connectingSeats?.length
        ? `Waiting for ${gate.connectingSeats.map((seat) => seat.name).join(', ')} to connect.`
        : gate.notReady?.length
          ? `Waiting for ${gate.notReady.map((seat) => seat.name).join(', ')} to mark Ready.`
          : players.length > 1
            ? opponents ? 'Both sides are ready.' : `${commanders} commanders in this siege. Start when you are ready.`
            : 'Invite link ready. Set the map and difficulty, then send it.';
    const startLabel = entering
      ? `WAITING FOR ${waitingOn.join(', ').toUpperCase()} TO ENTER`
      : waitingForRival ? 'WAITING FOR AN OPPONENT'
      : opponents && gate.ready ? 'START · WEST VS EAST'
      : soloLeft
      ? (this._shareSoloConfirm ? 'PRESS AGAIN — START ALONE' : 'GUEST LEFT — START ALONE')
      : gate.ready && commanders > players.length
      ? `▶  START — ${commanders} HEROES`
      : shareStartLabel(players, gate, this.ui._startCopyFor(this._shareLobby.mode));
    this.ui.showShareHost({
      url: this._shareUrl,
      status: soloLeft && !entering ? 'Your friend left this lobby. Press Start again to play alone.' : status,
      canCancelStart: entering,
      launchReady: !entering && (soloLeft || !blocked) && (!(levelById(this._shareLobby.level).laneDuel || this._shareLobby.mode === 'battle-or-ally') || hasRivalTeams(this._gameLineup(this.ui.selectedHero))),
      startLabel,
      players,
      relay: this._shareRelay,
      level: this._shareLobby.level,
      mode: this._shareLobby.mode,
      difficulty: this._shareLobby.difficulty,
      maxPlayers: lobbySeatLimit(this._shareLobby.level, this._shareLobby.mode),
      opponents: this._shareLobby.custom ? opponents : null,
      hostSlots: this._shareLobby.custom && !entering ? this._shareLobby.hostSlots || {} : null,
    });
  }

  _reapShareSeats() {
    if (!this._shareLobby || this.mpRole !== 'host' || this._shareLobby.started || this.netMode) return;
    // A guest constructing the battlefield can miss the ordinary lobby
    // heartbeat window before it can send began. Keep the existing launch
    // barrier (and explicit leave/cancel paths); defer inferred absence only.
    const now = Date.now();
    if (this._shareBeginNeed?.size && !this._shareBeginFinished &&
        now - this._shareBeginAt < 90000) return;
    const result = reapStaleSeats(this._shareLobby, now, {
      openIds: this._shareOpenIds(),
      presentIds: this._sharePresentIds || null,
    });
    if (!result.dropped.length) return;
    this._shareLobby = result.lobby;
    this._cancelShareBegin();
    for (const seat of result.dropped) this._dropShareHand(seat.id);
    this._shareSig = '';
    this._renderShareHost();
  }

  _dropShareHand(id) {
    const peer = this._shareHands?.get(id);
    if (!peer) return;
    if (this._shareBeginNeed && !this._shareBeginFinished) this._cancelShareBegin();
    peer.shareDropped = true;
    this._shareHands.delete(id);
    const idx = this.peers.indexOf(peer);
    if (idx >= 0 && !this.netMode) {
      this.peers.splice(idx, 1);
      this.guestHeroes.splice(idx, 1);
      this.guestNames.splice(idx, 1);
      this.guestCmdQueues.splice(idx, 1);
      this.peerUserIds.splice(idx, 1);
    }
    try { peer.destroy(); } catch { /* already closed */ }
  }

  _onShareMessage(message) {
    if (!message || typeof message !== 'object') return;
    if (message.t !== 'lobby' && message.id) {
      if (this._shareSeen?.has(message.id)) return;
      this._shareSeen = this._shareSeen || new Set();
      this._shareSeen.add(message.id);
    }
    if (message.from && message.from === this._shareSelf && message.t !== 'lobby') return;
    // A page nonce rejects replayed mailbox traffic without comparing clocks.
    if (this.mpRole === 'guest' && message.t !== 'lobby'
      && (message.to !== this._shareSelf || message.session !== this._shareSession)) return;
    if (this.mpRole === 'host' && this._retiredShareSessions?.has(message.session)) return;
    if (this.mpRole === 'host' && message.t === 'join') {
      // A real join always has a page nonce. Never send a stale rejection
      // to the incumbent session or replace its transport before validation.
      if (!message.session) return;
      if ((this._snapshotHost && message.hostSnapshots !== 1)
        || !shareClientMatch(this._shareLobby, { ...message, claim: true }).ok) {
        this._sharePublish({ t: 'reject', to: message.from, session: message.session, reason: 'incompatible' });
        return;
      }
      this._shareGuestSessions ??= new Map();
      this._shareGuestSessions.set(message.from, message.session);
      if (message.hostSnapshots === 1) {
        this._snapshotCapabilities ??= new Map();
        this._snapshotCapabilities.set(message.from, message.session);
      }
    }
    if (this.mpRole === 'host' && message.t !== 'join' && message.t !== 'lobby'
      && message.session !== this._shareGuestSessions?.get(message.from)) return;
    if (message.t === 'lobby' && message.lobby && this.mpRole !== 'host') this._onShareLobby(message.lobby);
    else if (message.t === 'join' && this.mpRole === 'host') this._acceptShareGuest(message);
    else if (message.t === 'offer' && this.mpRole === 'guest') this._acceptShareOffer(message);
    else if (message.t === 'answer' && this.mpRole === 'host') {
      this._shareLobby = touchSeatActivity(this._shareLobby, message.from, Date.now());
      this._acceptShareAnswer(message);
    }
    else if (message.t === 'ice') {
      if (this.mpRole === 'host') this._shareLobby = touchSeatActivity(this._shareLobby, message.from, Date.now());
      this._acceptShareIce(message);
    }
    else if (message.t === 'reject' && message.to === this._shareSelf) this._failShare(message.reason || 'invalid');
    else if (message.t === 'begin' && this.mpRole !== 'host' && (!message.to || message.to === this._shareSelf)) {
      void this._acceptShareBegin(message.start);
    }
    else if (message.t === 'began' && this.mpRole === 'host' && message.from) {
      this._shareNoteBegan(message.from, message.attempt);
    }
    else if ((message.t === 'catchup' || message.t === 'snap') && this.mpRole === 'host' && message.from && this.game && this.netMode) {
      const idx = this.peers.findIndex((peer) => peer.shareId === message.from);
      if (idx >= 0) this._sendGuestResync(idx, message.t === 'snap' ? message.recovery : null);
    }
    else if (message.t === 'ping') {
      if (message.to && message.to !== this._shareSelf) return;
      this._sharePublish({ t: 'pong', n: message.n, to: message.from });
      if (this.mpRole === 'host' && message.from) {
        this._shareSawPing ??= new Set();
        this._shareSawPing.add(message.from);
        this._shareConsiderLink(message.from);
      }
    }
    else if (message.t === 'pong') {
      if (message.to !== this._shareSelf || !message.from) return;
      this._shareSawPong ??= new Set();
      this._shareSawPong.add(message.from);
      if (this.mpRole === 'host') this._shareConsiderLink(message.from);
    }
    else if (message.t === 'link' && message.to === this._shareSelf) {
      this._shareChunks ??= new Map();
      const body = unpackShareLink(this._shareChunks, message);
      if (!body) return;
      this._shareAcceptLink(message.from, body);
    }
    else if (message.t === 'here' && this.mpRole === 'host' && message.from) {
      this._shareLobby = touchSeatActivity(this._shareLobby, message.from, Date.now());
      const label = this._shareGuestLabel(message.name, message.from);
      const seat = this._shareLobby?.seats?.find((entry) => entry.id === message.from);
      if (seat && label && seat.name !== label) {
        this._shareLobby = withSeatHero(this._shareLobby, message.from, seat.hero, label, Date.now());
        this._shareSig = '';
        this._sharePublishLobby();
        this._renderShareHost();
      }
      this._shareKickLink(message);
    }
    else if (message.t === 'ready' && this.mpRole === 'host') {
      this._shareLobby = touchSeatActivity(applyShareReady(this._shareLobby, message, Date.now()), message.from, Date.now());
      this._shareSig = '';
      this._sharePublishLobby();
      this._renderShareHost();
    }
    else if (message.t === 'leave' && this.mpRole === 'host') this._dropShareGuest(message.from);
  }

  _onShareLobby(lobby) {
    if (!lobby || lobby.code !== this._shareCode) return;
    // Ignore obsolete mailbox traffic before it can replace a live roster,
    // cancel a launch or offer a rematch on another simulation.
    if ((this.net?.open || this.netMode) && !shareClientMatch(lobby).ok) return;
    // The host may already have returned to setup while a guest is still
    // reading results. Join the new room only after that guest opts in.
    if (this.netMode && this._shareLobby?.started && !lobby.started && this._customBattle) {
      if (lobby.hostId === this._shareLobby.hostId && lobby.createdAt > this._shareLobby.createdAt) {
        this._nextInvite = !lobby.closed && lobby.custom && lobby.expiresAt > Date.now();
        if (this._nextInvite && this._awaitInviteRematch && this._canInviteRematch()) location.reload();
      }
      return;
    }
    if (lobby.cancelledStart && lobby.cancelledStart === this._shareStartAttempt) {
      // A fresh page nonce rejects old begins/acks and rebuilds player slots
      // from the current roster, even if cancellation arrived mid-load.
      location.reload();
      return;
    }
    this._shareReceivedAt = Date.now();
    this._shareLobby = lobby;
    const decision = admitGuest(lobby, { id: this._shareSelf }, this._shareReceivedAt, {
      receivedAt: this._shareReceivedAt,
      hostPresent: !!this._shareHostPresent,
    });
    if (!decision.ok) {
      if (this.net?.open || this.netMode) return;
      this._failShare(decision.reason);
      return;
    }
    clearTimeout(this._shareDiscover);
    const mine = lobby.seats?.find(seat => seat.id === this._shareSelf);
    const seated = !!mine && (!this._shareSession || mine.session === this._shareSession);
    if (this._shareReadyIntent?.beforePick) this._retryShareReady();
    if (!seated) this._shareAnnounced = false;
    if (!this._shareAnnounced) {
      this._shareAnnounced = true;
      this._shareJoinedAt = Date.now();
      // A restored seat owns the hero choice, including between custom matches.
      const returning = (lobby.started || lobby.custom) && mine;
      if (returning?.hero) this.ui.preselectHero(returning.hero);
      else if (lobby.custom) this._selectCustomHero();
      this.audio?.init();
      this._sharePublish({
        t: 'join', name: this._shareDisplayName(), hero: this.ui.selectedHero || 'scott', claim: true,
        protocolVersion: LOBBY_PROTOCOL_VERSION, clientVersion: CLIENT_VERSION,
        unlockedLevel: highestUnlockedLevel(this.profile?.campaign),
        ready: false,
        // A relay can still look open on the host after a guest reload.
        // Replace that page's channel before Start as well as in a match.
        rejoin: !!((mine && !seated) || lobby.started || this._shareRejoinArmed || (this.netMode && !this.net?.open)),
      });
      this._shareSendPing(lobby.hostId);
    }
    if (!this._shareGuestShown) {
      this._shareGuestShown = true;
      this.ui.selectedLevel = lobby.level || 1;
      this.ui.showSetup({ mode: lobby.mode || 'campaign', share:true, custom:!!lobby.custom || isLocalCastleTrial(lobby.level) });
    }
    if (!this.netMode) {
      this.ui.selectedLevel = lobby.level || 1;
      this.ui.selectedDiff = lobby.difficulty || 'normal';
      this.ui.setRoomSettings({
        level: lobby.level || 1,
        difficulty: lobby.difficulty || 'normal',
        isHost: false,
        mode: lobby.mode || 'campaign',
      });
    }
    const players = shareRoster(lobby, this._shareSelf);
    const sig = `${seated}:${JSON.stringify(players)}:${JSON.stringify(lobby.hostSlots)}:${lobby.mode}:${lobby.level}:${lobby.difficulty}:${lobby.maxPlayers}:${this.net?.open ? 'open' : 'wait'}`;
    this._ensureGuestRelay?.();
    if (this.netMode && this.game) return;
    if (this._shareGuestShown && sig === this._shareSig) return;
    this._shareSig = sig;
    const locked = !!mine && shareBlockers(lobby).some(seat=>seat.id===mine.id);
    if (!this._shareSeatAskedAt) this._shareSeatAskedAt = Date.now();
    if (mine) this._shareSeatAskedAt = 0;
    const waitingForSeat = !mine && Date.now() - (this._shareSeatAskedAt || Date.now()) > 8000;
    const rejoining = !!lobby.started && !this.game;
    this.ui.showShareGuest({
      canReady: seated && !locked,
      status: locked
        ? 'This mission is still locked for you. The host can pick an earlier one.'
        : rejoining ? 'Rejoining the match…'
        : seated ? `You're in as ${mine.name}. ${mine.ready ? 'Ready. The host starts the match.' : 'Select Ready so the host can start.'}`
        : this._shareReach === 'reconnecting' ? "Can't reach room, reconnecting…"
        : waitingForSeat ? 'No response to the seat request yet. Retrying.'
        : 'Sending your seat request…',
      players, level: lobby.level, mode: lobby.mode, difficulty: lobby.difficulty,
      // A two-player invite still has four field rows, including the bots.
      maxPlayers: shareOpponents(lobby) ? 4 : lobby.maxPlayers || 4,
      opponents: lobby.custom ? shareOpponents(lobby) : null,
      hostSlots: lobby.hostSlots,
      ready: !!mine?.ready,
      rejoining,
    });
    this._ensureGuestRelay?.();
  }

  async _acceptShareGuest(message) {
    if (this.mpRole !== 'host' || !this._shareLobby || !shareId(message.from)) return;
    const decision = admitGuest(this._shareLobby, {
      id: message.from, claim: true,
      protocolVersion: message.protocolVersion, clientVersion: message.clientVersion,
    }, Date.now());
    if (!decision.ok) {
      this._sharePublish({ t: 'reject', to: message.from, session: message.session, reason: decision.reason });
      return;
    }
    const previous = this._shareLobby.seats.find(seat => seat.id === message.from);
    // An older lobby broadcast can prompt the same page to repeat its
    // rejoin. Its relay is still open. Resetting only the host's counter
    // would silently strand all subsequent orders behind a sequence gap.
    const incumbent = this._shareHands?.get(message.from);
    if (message.rejoin && previous?.session && previous.session === message.session
      && incumbent?.relay && incumbent.open) {
      this._shareLobby = touchSeatActivity(this._shareLobby, message.from, Date.now());
      this._sharePublishLobby();
      return;
    }
    if (previous?.session && previous.session !== message.session) {
      this._retireSharePage(previous);
      if (!this._shareLobby.started) this._shareLobby = setSeatReady(this._shareLobby, message.from, false, Date.now());
      message = { ...message, rejoin: true };
    }
    const guestName = this._shareGuestLabel(message.name, message.from);
    if (message.rejoin) {
      this._shareSeatedAt ??= new Map();
      this._shareSeatedAt.set(message.from, Date.now());
      this._shareSawPing?.delete(message.from);
      this._shareSawPong?.delete(message.from);
      this._shareWebrtcPong?.delete(message.from);
      this._shareWebrtcFailed?.delete(message.from);
      if (this._shareLobby?.seats) {
        this._shareLobby = {
          ...this._shareLobby,
          seats: this._shareLobby.seats.map((seat) => (seat.id === message.from ? { ...seat, linked: false, transport: '' } : seat)),
        };
      }
    }
    if (this._shareHands?.has(message.from)) {
      const peer = this._shareHands.get(message.from);
      this._shareLobby = touchSeatActivity(withSeatHero(this._shareLobby, message.from, message.hero, guestName, Date.now()), message.from, Date.now());
      // A live hero change keeps the open channel. A rejoin replaces it even
      // when the old channel has not reported closed yet.
      if (peer?.open && !message.rejoin) {
        const idx = this.peers.indexOf(peer);
        if (idx >= 0) {
          this.guestHeroes[idx] = shareHero(message.hero);
          this.guestNames[idx] = guestName;
        }
        this._shareSig = '';
        this._sharePublishLobby();
        this._renderShareHost();
        return;
      }
      this._dropShareHand(message.from);
    }
    if (!decision.rejoining) {
      this._shareLobby = seatGuest(this._shareLobby, {
        id: message.from, name: guestName, hero: message.hero, claim: true,
        protocolVersion: message.protocolVersion, clientVersion: message.clientVersion,
        unlockedLevel: message.unlockedLevel,
      }, Date.now()).lobby;
    } else {
      this._shareLobby = withSeatHero(this._shareLobby, message.from, message.hero, guestName, Date.now());
    }
    this._shareLobby = { ...this._shareLobby, seats: this._shareLobby.seats.map(
      (seat) => seat.id === message.from ? { ...seat, session: message.session || seat.session } : seat) };
    // The guest now occupies a seat. Retire the solo Start button before
    // advertising the join or waiting for the connection to open.
    if (!this._shareLobby.started) this._renderShareHost();
    this._sharePublishLobby();
    this._shareSeatedAt ??= new Map();
    if (!this._shareSeatedAt.has(message.from)) this._shareSeatedAt.set(message.from, Date.now());
    this._shareSendPing(message.from);
    this._sharePendingJoins ||= new Set();
    if (this._sharePendingJoins.has(message.from)) return;
    this._sharePendingJoins.add(message.from);
    const generation = this._shareGeneration;
    const ice = this.lobby?.iceServers?.length ? this.lobby.iceServers : await (this._shareIcePromise || loadShareIceServers());
    if (generation !== this._shareGeneration || this._shareGuestSessions?.get(message.from) !== message.session) return;
    this._sharePendingJoins.delete(message.from);
    if (!this._shareLobby?.seats.some(s => s.id === message.from)) return;
    if (this._shareLobby.started && !this._canRestoreSharePeer(message.from)) return;
    if (this._shareLobby.seats.find((seat) => seat.id === message.from)?.transport === 'relay') return;
    const peer = new NetSession(ice);
    peer.shareId = message.from;
    this._shareHands.set(message.from, peer);
    this._attachNetDiagnostics(peer);
    const current = () => this._shareHands?.get(message.from) === peer;
    peer.onOpen = () => {
      if (!current()) return;
      this._bindSharePeer(peer, message.from);
      try { peer.send({ t: 'probe', n: 1 }); } catch { /* channel closed */ }
    };
    peer.onMessage = (incoming) => {
      if (!current()) return;
      if (incoming?.t === 'probe') { try { peer.send({ t: 'probeAck', n: incoming.n }); } catch { /* ignore */ } return; }
      if (incoming?.t === 'probeAck') {
        this._shareWebrtcPong ??= new Set();
        this._shareWebrtcPong.add(message.from);
        this._shareConsiderLink(message.from);
        return;
      }
      const idx = this.peers.indexOf(peer);
      if (idx >= 0) this._onHostMsg(idx, incoming);
    };
    peer.onClose = () => {
      if (!current() || peer.relay) return;
      this._shareWebrtcFailed ??= new Set();
      this._shareWebrtcFailed.add(message.from);
      this._shareHands.delete(message.from);
      this._shareLobby = { ...this._shareLobby, seats: this._shareLobby.seats.map(
        (seat) => seat.id === message.from ? { ...seat, linked: false, transport: '' } : seat) };
      this._shareConsiderLink(message.from);
    };
    peer.onIce = (cand) => { if (current()) this._sharePublish({ t: 'ice', to: message.from, cand }); };
    try {
      const sdp = await peer.hostTrickle();
      if (!current()) return;
      if (this._shareLobby?.started && !this._canRestoreSharePeer(message.from)) return;
      this._sharePublish({ t: 'offer', to: message.from, sdp });
      this._shareOfferAt ??= new Map();
      this._shareOfferAt.set(message.from, Date.now());
      this._shareSig = '';
      this._sharePublishLobby();
      this._renderShareHost();
    } catch {
      if (!current()) return;
      this._shareWebrtcFailed ??= new Set();
      this._shareWebrtcFailed.add(message.from);
      this._shareHands.delete(message.from);
      peer.onClose = null;
      try { peer.destroy(); } catch { /* ignore */ }
      this._shareConsiderLink(message.from);
    }
  }

  _canRestoreSharePeer(id) {
    if (!this.netMode || !this.game) return false;
    if (!this.game.over) return true;
    // The Keep can fall during a reload. While the host is on the report,
    // let the same commander recover that frame through the existing invite.
    return !!(this.game.conquest && !this._snapshotHost && this.mpRole === 'host'
      && this._canInviteRematch() && this._shareLobby.seats.some(s => !s.host && s.id === id)
      && this.peers.some(peer => peer.shareId === id));
  }

  _bindSharePeer(peer, id) {
    if (this.peers.includes(peer)) return;
    if (this._shareBeginNeed && !this._shareBeginFinished) this._cancelShareBegin();
    if (this._shareLobby?.started || this.netMode) {
      if (!this._canRestoreSharePeer(id)) {
        this._shareHands?.delete(id);
        try { peer.destroy(); } catch { /* ignore */ }
        return;
      }
      let idx = this.peers.findIndex((entry) => entry.shareId === id);
      if (idx >= 0) {
        const old = this.peers[idx];
        if (old && old !== peer) { try { old.destroy(); } catch { /* already dead */ } }
        this.peers[idx] = peer;
        this.guestCmdQueues[idx] = [];
      } else {
        const seat = this._shareLobby.seats.find((entry) => entry.id === id);
        this.peers.push(peer);
        this.guestHeroes.push(shareHero(seat?.hero));
        this.guestNames.push(seat?.name || 'Commander');
        this.guestCmdQueues.push([]);
        this.peerUserIds.push(null);
        idx = this.peers.length - 1;
      }
      peer.send(withGuestRecording({
        t: 'resync', snap: this.game.snapshot(), you: this._guestPlayer(idx), frame: this.simFrame, match: this._sharedMatchFields(),
        ...(this._snapshotHost ? { authority: this._snapshotHost.attach(idx) } : {}),
      }, this.game, peer));
      if (!this.game.over) this.ui.showBanner(`${this.guestNames[idx] || 'A friend'} reconnected.`, '', 2500);
      return;
    }
    const previous = this.peers.findIndex((entry) => entry.shareId === id && entry !== peer);
    if (previous >= 0) {
      this.peers.splice(previous, 1);
      this.guestHeroes.splice(previous, 1);
      this.guestNames.splice(previous, 1);
      this.guestCmdQueues.splice(previous, 1);
      this.peerUserIds.splice(previous, 1);
    }
    const seat = this._shareLobby.seats.find((entry) => entry.id === id);
    this.peers.push(peer);
    this.guestHeroes.push(shareHero(seat?.hero));
    this.guestNames.push(seat?.name || 'Commander');
    this.guestCmdQueues.push([]);
    this.peerUserIds.push(null);
    peer.send({ t: 'lobby', n: this.peers.length + 1, players: this._shareRoster() });
    this._shareSig = '';
    this._sharePublishLobby();
    this._renderShareHost();
  }

  async _acceptShareOffer(message) {
    if (message.to !== this._shareSelf || this._shareOffered === message.id) return;
    if (message.session !== this._shareSession) return;
    if (!this._shareLobby || message.from !== this._shareLobby.hostId) return;
    const rejoining = !!(this._shareLobby.started || this.netMode);
    if (rejoining && !this._shareLobby.seats?.some((seat) => seat.id === this._shareSelf)) return;
    if (this.net?.open) return;
    const generation = this._shareGeneration;
    this._shareOffered = message.id;
    if (this.net) {
      try { this.net.destroy(); } catch { /* replace a dead handshake */ }
    }
    const ice = this.lobby?.iceServers?.length ? this.lobby.iceServers : await (this._shareIcePromise || loadShareIceServers());
    // Relay discovery can finish while the ICE configuration is loading.
    if (generation !== this._shareGeneration || this._shareOffered !== message.id || this.net?.open) return;
    const net = new NetSession(ice);
    this.net = net;
    this._attachNetDiagnostics(net);
    net.onOpen = () => {
      this._shareRejoinArmed = false;
      this._shareLostAt = 0;
      this._shareHandshakeUntil = 0;
      net.send(this._heroPayload());
      try { net.send({ t: 'probe', n: 1 }); } catch { /* channel closed */ }
    };
    net.onMessage = (incoming) => {
      if (incoming?.t === 'probe') { try { net.send({ t: 'probeAck', n: incoming.n }); } catch { /* ignore */ } return; }
      if (incoming?.t === 'probeAck') return;
      this._onGuestMsg(incoming);
    };
    net.onClose = () => {
      if (this.net !== net) return;
      if (this._shareLobby?.seats?.find((seat) => seat.id === this._shareSelf)?.transport === 'relay') return;
      this._onShareLinkLost();
    };
    net.onIce = (cand) => this._sharePublish({ t: 'ice', to: message.from, cand });
    try {
      const sdp = await net.joinTrickle(message.sdp);
      if (this.net !== net) return;
      this._sharePublish({ t: 'answer', to: message.from, sdp });
    } catch {
      this._shareHandshakeUntil = 0;
      if (this.net === net) {
        this.net = null;
        net.onClose = null;
        try { net.destroy(); } catch { /* webrtc is unavailable; the realtime relay still carries the match */ }
      }
    }
  }

  _acceptShareAnswer(message) {
    if (message.to !== this._shareSelf) return;
    const peer = this._shareHands?.get(message.from);
    // A late answer or candidate can belong to the direct connection we replaced.
    if (peer && !peer.relay) peer.acceptReply(message.sdp).catch(() => {});
  }

  _acceptShareIce(message) {
    if (message.to !== this._shareSelf) return;
    const peer = this.mpRole === 'host' ? this._shareHands?.get(message.from) : this.net;
    if (peer && !peer.relay) peer.addIce(message.cand);
  }

  // A page can send its last Join after the host has removed it or a new
  // page has taken its place. Remember the page nonce, never ban the player.
  _retireSharePage({ id, session }) {
    if (session) {
      this._retiredShareSessions ??= new Set();
      this._retiredShareSessions.add(session);
      try {
        sessionStorage.setItem('zillions.share.retired', JSON.stringify({
          code: this._shareCode, sessions: [...this._retiredShareSessions],
        }));
      } catch { /* Still retired in this tab until reload. */ }
      if (this._shareGuestSessions?.get(id) === session) this._shareGuestSessions.delete(id);
      if (this._snapshotCapabilities?.get(id) === session) this._snapshotCapabilities.delete(id);
    }
    this._sharePendingJoins?.delete(id);
    this._shareOfferAt?.delete(id);
    this._shareSeatedAt?.delete(id);
    this._shareSawPing?.delete(id);
    this._shareSawPong?.delete(id);
    this._shareWebrtcPong?.delete(id);
    this._shareWebrtcFailed?.delete(id);
  }

  _dropShareGuest(id) {
    if (!this._shareLobby) return;
    if (this._shareLobby.started || this.netMode) {
      const peer = this._shareHands?.get(id);
      const idx = peer ? this.peers.indexOf(peer) : -1;
      if (idx >= 0 && this.game && !this.game.over && peer && !peer.shareNotified) {
        peer.shareNotified = true;
        this.game.msg(`⚠️ ${this.guestNames[idx] || `Player ${idx + 2}`} disconnected — their hero fights on.`, 'warn');
      }
      return;
    }
    const seat = this._shareLobby.seats.find(s => !s.host && s.id === id);
    if (!seat) return;
    this._retireSharePage(seat);
    this._dropShareHand(id);
    this._shareLobby = releaseGuest(this._shareLobby, id, Date.now());
    this._cancelShareBegin();
    this._shareSig = '';
    this._sharePublishLobby();
    this._renderShareHost();
  }

  _failShare(reason) {
    if (this._shareFailed) return;
    this._shareFailed = true;
    this._teardownShare();
    this.mpRole = null;
    this.ui.showShareNotice({ title: 'Could not join', copy: shareFailureCopy(reason), tone: 'bad' });
  }

  _leaveShareLink() {
    if (this.netMode && this.game && !this.game.over) return;
    if (this.mpRole === 'host' && this._shareLobby && !this._shareLobby.started) {
      this._shareLobby = closeLobby(this._shareLobby, Date.now());
      this._sharePublishLobby();
    } else if (this.mpRole === 'guest' && this._shareCode) {
      this._sharePublish({ t: 'leave' });
    }
    const hosted = this.mpRole === 'host';
    try { sessionStorage.removeItem('zillions.share.host'); } catch { /* private mode */ }
    clearShareLocation(location, history);
    this._teardownShare();
    if (hosted && this._tab?.ownsLease()) {
      this._tab.release();
      this._tab.touch();
    }
    this.ui._shareLive = false;
    this.ui.root?.querySelector?.('#screen-setup')?.classList.remove('sharemode');
    if (!this.netMode) this.mpRole = null;
    const inviteFrom = hosted && this.ui.nav?.current().params.inviteFrom;
    if (inviteFrom) {
      this.ui._showScreen(inviteFrom.screen);
      if (inviteFrom.screen === 'account') this.ui.focusTitleButton(inviteFrom.button);
      else this.ui.root.querySelector(inviteFrom.button).focus({ preventScroll:true });
      return;
    }
    // A reloaded host can close a stale match before setup even opens.
    // Return to the title for that case and for links without an opener.
    if (['title','share','setup'].includes(this.ui.nav?.current().name)) {
      this.ui._showScreen('account');
      const origin = this.ui.root.querySelector('#a-join').getClientRects().length ? '#a-join' : '#a-battles';
      this.ui.focusTitleButton(origin);
      return;
    }
    if (this.auth?.isSignedIn() || chapterFounder(this.profile) || this.profile.quickSetupDone) this.ui._showScreen('main');
    else this.ui._showScreen('account');
  }

  _onShareLinkLost() {
    this._shareRejoinArmed = true;
    if (this.netMode && this.game && !this.game.over && !this._shareLostAt) this._shareLostAt = Date.now();
    this._shareHandshakeUntil = 0;
    this._shareRejoinTick();
  }

  // Heartbeat calls this until the data channel is open again or grace ends.
  // One join is not enough: the host may still see the old channel as open,
  // and a dropped signaling message must not end the grace period.
  _shareRejoinTick() {
    const inMatch = !!(this.netMode && this.game && !this.game.over);
    if (inMatch && !this._shareLostAt) this._shareLostAt = Date.now();
    const step = shareRejoinStep({
      open: !!this.net?.open,
      inMatch,
      lostAt: this._shareLostAt || 0,
      now: Date.now(),
      hostAlive: !!(this._shareLobby && hostStillHere(this._shareLobby, Date.now(), this._shareLiveness())),
      armed: !!this._shareRejoinArmed || inMatch,
    });
    if (step === 'stop') {
      this._shareRejoinArmed = false;
      this._shareLostAt = 0;
      return;
    }
    if (step === 'giveUp') {
      this._shareRejoinArmed = false;
      this.pause();
      this.ui.setWaiting(false);
      this.ui.showBanner('Could not rejoin the host. Open the same invite from this tab while the seat is held.', 'bad', 8000);
      return;
    }
    if (step === 'hostLeft') {
      this._shareRejoinArmed = false;
      if (!this._shareFailed && !this.netMode) this._failShare('host_left');
      return;
    }
    if (step !== 'retry') return;
    if (inMatch) this.ui.setWaiting(true, 'Reconnecting to the host…');
    this._shareRetryJoin();
  }

  _shareRetryJoin() {
    const now = Date.now();
    if (this._shareHandshakeUntil && now < this._shareHandshakeUntil) return;
    this._shareHandshakeUntil = now + 8000;
    this._shareAnnounced = false;
    this._shareOffered = null;
    if (this._shareLobby) this._onShareLobby(this._shareLobby);
  }

  _cancelGuestRestore() {
    // Invalidate the pending startGame before the old tab can mount its
    // battlefield over the menu or clear a newer attempt's window buffer.
    this._resyncBuffer = null;
    this._resyncing = false;
    this._pendingRecovery = null;
    this._loadingZoom = false;
    this.ui.setDeploymentLoading(false);
    this.ui.setWaiting(false);
  }

  _teardownShare() {
    if (this._resyncing) this._cancelGuestRestore();
    this._shareGeneration = (this._shareGeneration || 0) + 1;
    this._shareBeginLoading = false;
    this._shareBeginAcked = false;
    this._snapshotCapabilities?.clear();
    this._snapshotHost = null;
    this._snapshotGuest = null;
    this._sharePendingJoins?.clear();
    this._shareGuestSessions?.clear();
    this._shareOfferAt?.clear();
    this._shareSeatedAt?.clear();
    this._shareSawPing?.clear();
    this._shareSawPong?.clear();
    this._shareWebrtcPong?.clear();
    this._shareWebrtcFailed?.clear();
    if (this.mpRole === 'host') {
      try { sessionStorage.removeItem('zillions.share.retired'); } catch { /* private mode */ }
    }
    this._stopShareHeartbeat();
    clearTimeout(this._shareDiscover);
    this._shareDiscover = null;
    for (const unsub of this._shareUnsubs || []) {
      try { unsub(); } catch { /* ignore */ }
    }
    this._shareUnsubs = [];
    this._shareHubList = [];
    if (!this.netMode) {
      for (const peer of this._shareHands?.values() || []) {
        peer.shareDropped = true;
        try { peer.destroy(); } catch { /* ignore */ }
      }
      this._shareHands = new Map();
      if (this.net && !this.game) {
        try { this.net.destroy(); } catch { /* ignore */ }
        this.net = null;
      }
      if (!this.game) {
        this.peers = [];
        this.guestHeroes = [];
        this.guestNames = [];
        this.guestCmdQueues = [];
        this.peerUserIds = [];
      }
    }
    this._shareLobby = null;
    this._retiredShareSessions = null;
    this._nextInvite = false;
    this._awaitInviteRematch = false;
    this._shareCode = null;
    this._shareAnnounced = false;
    this._shareGuestShown = false;
    this._shareSig = '';
  }

  async _onGuestMsg(m) {
    if (m.t === 'world') return this._snapshotGuest?.receive(m);
    if (m.t === 'w' && this._snapshotGuest) return;
    // Only the established host peer can end this invitation. A temporary
    // disconnect or public browser announcement must never eject a guest.
    if(m.t==='customHostEnded') {
      if (this.mpRole === 'guest' && (this.netMode || this._resyncing) && this._customBattle
          && this._shareCode && this._shareCode === m.code) {
        this.net?.send({ t: 'customHostEndedAck' });
        if (this._resyncing) this._cancelGuestRestore();
        this._reloadAfterMatch();
      }
      return;
    }
    if (m.t === 'countdown') {
      this.audio.init();
      this.audio.countdown(m.count);
      this.ui.showRoomCountdown(m.count);
    }
    else if (m.t === 'countdownCanceled') {
      this.ui.showBanner('Launch canceled because the room setup or player readiness changed.', 'bad', 4000);
      if (this.lobby?.game) this._onRoomUpdate(this.lobby.game);
    }
    else if (m.t === 'lobby') {
      this.mpSeat = m.n;
      this.ui.mpConnected(false, m.n, this._guestRoster(m.players, m.n));
    }
    else if (m.t === 'lobbyRoster') this.ui.roomRoster(this._guestRoster(m.players, this.mpSeat || 2), { isHost: false, mode: m.mode || this.ui.selectedMode || 'campaign' });
    else if (m.t === 'w') {
      // While a resync snapshot is being rebuilt, bank every window on the
      // side — the fresh sim needs the ones sent since the snapshot froze.
      const box = this._resyncing ? this._resyncBuffer : this.inbox;
      const next = this._resyncing ? 0 : this.game ? Math.ceil(this.simFrame / NET_STEP) : 0;
      if (m.w >= next) box.set(m.w, m.c);
      // Redundant copies of recent windows ride along in every packet, so a
      // late or lost packet no longer stalls the sim — a later one fills it.
      for (const [pw, pc] of m.p || []) {
        if (pw >= next && !box.has(pw)) box.set(pw, pc);
      }
    }
    else if (m.t === 'start') {
      await this._acceptShareBegin(m);
    }
    else if (m.t === 'spectateStart') {
      await this.startGame(m.snap.diff, null, { myPlayer: 0, role: 'spectator' }, m.snap);
      this.simFrame = m.frame;
      this.netPrimed = false;
      this.net.send({ t: 'spectateReady', frame: m.frame });
      this.ui.showBanner('Watching live — camera controls work, battle controls are read-only.', '', 5000);
    }
    else if (m.t === 'resync') {
      if (this.game?.conquest && this.game.over) return;
      if (m.authority && (!this._shareLobby?.custom || !snapshotsEnabled())) return;
      if (this._snapshotGuest && (!m.authority || m.frame < this.simFrame)) return;
      // Mid-game rejoin: the host froze one sim tick into a snapshot; rebuild
      // from it, then pick up lockstep at the host's frame counter using the
      // windows banked while the sim was rebuilding. A second snapshot while
      // that rebuild is in flight would restart it and drop the banked windows.
      // A rebuild that never finishes used to leave this flag set, which then
      // refused every later snapshot and froze the guest on the same window.
      if (m.recovery && m.recovery !== this._pendingRecovery) return;
      if (this._snapshotGuest && m.authority.epoch === this._snapshotGuest.epoch) {
        this._snapshotGuest.queue({ frame: m.frame, ack: m.authority.ack, snap: m.snap, events: [], messages: [] });
        return;
      }
      if (this._resyncing && (this._preparingBattlefield || performance.now() < this._resyncRetryAt)) return;
      const rejoining = !this.game || this._reconnectSince || this._shareLostAt;
      this._resyncing = true;
      this._resyncStarted = performance.now();
      // A refreshed tab has to fetch the art before battlefield preparation
      // begins. Give it the same 90s as a first launch. A warm repair keeps
      // the short retry interval so a stalled match can recover promptly.
      this._resyncRetryAt = this._resyncStarted + (this.game ? 8000 : 90000);
      const buf = new Map();
      this._resyncBuffer = buf;
      this.ui.setWaiting(true, 'Restoring the battlefield from the host…');
      // A direction may land after this snapshot, even when its receipt
      // beats the snapshot here. Keep the same guest's held input across
      // a warm repair so a release during loading still sends a stop.
      const held = this.net?.relay && this.game && this.netMode && this.myPlayer === m.you
        && (this.lastDir?.x || this.lastDir?.z || this.lastDir?.s);
      const pendingDirection = this.net?.pendingDirection ?? (held ? this.lastDir : null);
      for (const [pw, pc] of m.recent || []) if (pw != null && pc) buf.set(pw, pc);
      this.startGame(m.snap.diff, null, {
        myPlayer: m.you, role: 'guest', authority: m.authority, frame: m.frame, preserveFog: true, resyncBuffer: buf, match: this._sharedMatch(m.match),
        recording: m.recording,
      }, m.snap)
        .then(() => {
          if (this._resyncBuffer !== buf) return; // a timed-out attempt was replaced
          const next = Math.ceil(m.frame / NET_STEP);
          for (const k of [...buf.keys()]) { if (k < next) buf.delete(k); }
          // The old page may have disappeared with a movement key down.
          // Compare the new page's keys with the restored direction so a
          // release goes through lockstep once, preserving click orders.
          const hero = this._customBattle && !this._snapshotGuest && this.game?.heroes?.[m.you];
          if (hero) this.lastDir = pendingDirection ?? { x: hero.mx, z: hero.mz, s: hero.sprint };
          // A recovery receipt must not swallow the loaded acknowledgment.
          // The empty catch below used to drop startReady when bookkeeping threw.
          try { this._finishRecovery?.(); } catch { /* loss of the receipt is safe */ }
          this.simFrame = m.frame;
          this.inbox = buf;
          this.netPrimed = false;
          this.desynced = false;
          this._desyncAttempts = [];
          this._reconnectTries = 0;
          this._reconnectSince = 0;
          this._shareLostAt = 0;
          clearTimeout(this._reconnectT);
          this.ui.setWaiting(false);
          // Saves omit the end event. Reconstruct it from the surviving
          // sides without simulating a tick past the host's final frame.
          // The recording uses seat zero, the report uses the local seat.
          if (this._shareLobby?.custom && this.game?.conquest && !m.authority) {
            const result = castleSideResult(this.game.castleRelations);
            if (result) {
              buf.clear();
              this.game._gameOver(result.winners.includes(0));
              return;
            }
          }
          if (m.awaitStart && this.net?.open) this.net.send({ t: 'startReady' });
          this.ui.showFieldBanner(rejoining ? 'Reconnected to the battle.' : 'Battlefield synced.', '', 3500);
        })
        .catch(() => {})
        .finally(() => {
          if (this._resyncBuffer !== buf) return;
          this._resyncing = false;
          this._resyncBuffer = null;
        });
    }
    else if (m.t === 'desync' && !this.desynced) {
      this.desynced = true;
      this.ui.showBanner('⚠️ Games desynced — everyone should refresh and reconnect.', 'bad', 10000);
    }
    else if (m.t === 'chat' && this.netMode && !this.lobby?.game) {
      const msg = relayChat(m.text, m.name, m.sender);
      if (msg && msg.sender !== this.myPlayer) this.ui.gameChatAdd(msg);
    }
  }

  _stateHash() {
    return stateHash(this.game);
  }

  // ---------------- lockstep engine ----------------

  _attachNetDiagnostics(session) {
    session.onDiagnostics = (diag) => {
      this.netDiagnostics = diag;
      this.netBufferTarget = adaptiveWindowTarget(diag.rttMs, diag.jitterMs);
      this._refreshDiagnosticsUI();
    };
  }

  _refreshDiagnosticsUI(stalled = false) {
    if (!this.netMode) { this.ui.setNetworkDiagnostics(null); return; }
    const now = performance.now();
    if (!stalled && now - this._diagUiAt < 350) return;
    this._diagUiAt = now;
    this.ui.setNetworkDiagnostics({
      ...this.netDiagnostics,
      stalled,
      buffered: this.mpRole === 'guest' ? this._windowsBuffered() : 0,
      target: this.mpRole === 'guest' ? this.netBufferTarget : 0,
      frameMs: this._frameMs,
    });
  }

  // A missing window, its fallback snapshots and both signaling paths share
  // one identity. A reload creates a fresh page; late responses cannot match.
  _recoveryId() {
    if (this.mpRole !== 'guest' || !this._shareCode) return undefined;
    return this._pendingRecovery ||= crypto.randomUUID();
  }

  _finishRecovery() {
    const recovery = this._pendingRecovery;
    if (!recovery) return;
    this._pendingRecovery = null;
    try { this.net?.send?.({ t: 'snapDone', recovery }); } catch { /* loss is safe */ }
  }

  _requestMissingWindow(w) {
    if (this._resyncing || !this.net || !['guest', 'spectator'].includes(this.mpRole)) return;
    const now = performance.now();
    if (this._missingWindow === w && now - this._missingRequestAt < 180) return;
    this._missingWindow = w;
    this._missingRequestAt = now;
    this.net.send({ t: 'needWindow', w, recovery: this.mpRole === 'guest' ? this._recoveryId() : undefined });
  }

  // Host snapshot, same message a reload receives when its relay peer opens.
  _sendGuestResync(idx, recovery) {
    const peer = this.peers[idx];
    if (!peer || !this.game || !this.netMode) return;
    const now = Date.now();
    if (this.game.over && this._snapshotHost) {
      // Only a connected snapshot guest can need a final frame after
      // the automatic retries. Both recovery routes share the rate limit.
      if (!this._snapshotHost?.resendResult || now - (peer._resyncAt || 0) < 1000) return;
      peer._resyncAt = now;
      this._snapshotHost.resendResult(idx);
      return;
    }
    if (this.game.over && !this._canRestoreSharePeer(peer.shareId)) return;
    // Legacy/unsolicited reloads keep their old behavior. A tagged request
    // can be retransmitted after loss, but not on every redundant window.
    recovery = typeof recovery === 'string' && /^[0-9a-f-]{36}$/i.test(recovery) ? recovery : undefined;
    if (recovery && peer._doneRecovery === recovery) return;
    const retryMs = recovery && peer._sentRecovery === recovery ? 6000 : 1000;
    if (peer._resyncAt && now - peer._resyncAt < retryMs) return;
    peer._sentRecovery = recovery;
    peer._resyncAt = now;
    const recent = [...this._windowHistory.entries()].slice(-32);
    peer.send(withGuestRecording({
      t: 'resync', snap: this.game.snapshot(), you: this._guestPlayer(idx), frame: this.simFrame,
      match: this._sharedMatchFields(), recent, recovery,
      ...(this._snapshotHost ? { authority: this._snapshotHost.cursor(idx) } : {}),
    }, this.game, peer));
  }

  _canAskForSnapshot() {
    return this.mpRole === 'guest' && (this.net?.open || !!this._shareCode);
  }

  _askForSnapshot(force, { manual = false } = {}) {
    if (!this._canAskForSnapshot()) return false;
    if (this._resyncing) {
      if (this._preparingBattlefield || performance.now() < this._resyncRetryAt) return false;
      this._resyncing = false;
      this._resyncBuffer = null;
    }
    const now = Date.now();
    if (!manual && this._snapAskAt && now - this._snapAskAt < (force ? 800 : 1000)) return false;
    this._snapAskAt = now;
    this._guestSyncRequested = true;
    // Account-room guests have no share code. Omit recovery so the packet
    // stays the classic `{ t: 'snap' }` those peers already accept.
    const recovery = this._shareCode ? this._recoveryId() : undefined;
    const snap = recovery ? { t: 'snap', recovery } : { t: 'snap' };
    if (this._shareCode) this._sharePublish(snap);
    try { this.net?.send?.(snap); } catch { /* The share route can still deliver it. */ }
    return true;
  }

  _canRetryGuestSync(stallAge) {
    return stallAge >= 3000 && this.netMode && this.game && !this.game.over
      && !this.paused && !this._preparingBattlefield && !this._resyncing
      && !this._shareLobby?.closed && this._canAskForSnapshot();
  }

  _retryGuestSync() {
    const stallAge = this._stallSince ? performance.now() - this._stallSince : 0;
    const now = Date.now();
    if (!this._canRetryGuestSync(stallAge) || now - (this._manualSyncAt || 0) < 2000) return;
    if (this._askForSnapshot(true, { manual: true })) {
      this._manualSyncAt = now;
      this._showGuestWait(true, '', stallAge);
    }
  }

  _showGuestWait(visible, fallback, stallAge) {
    if (!visible || this.mpRole !== 'guest' || this._shareLobby?.closed) {
      this.ui.setWaiting(visible, fallback);
      return;
    }
    const awaitingHost = this._guestSyncRequested
      ? 'Waiting for a battlefield update from the host…'
      : 'Waiting for the next host update…';
    const reconnecting = !this.net?.open && (this._reconnectSince || this._shareRejoinArmed);
    const text = this._resyncing ? 'Restoring the battlefield from the host…'
      : reconnecting ? 'Reconnecting to the host…' : awaitingHost;
    this.ui.setWaiting(true, text, {
      retry: !reconnecting && this._canRetryGuestSync(stallAge),
      retryPending: Date.now() - (this._manualSyncAt || 0) < 2000,
    });
  }

  _trackStall(stalled, windowId) {
    if (this.mpRole !== 'guest') return;
    if (!stalled || windowId < 0) {
      this._stallSince = 0;
      this._guestSyncRequested = false;
      this._manualSyncAt = 0;
      this._stallWindow = -1;
      this._stallRetried = false;
      return;
    }
    const now = performance.now();
    if (this._stallWindow !== windowId || !this._stallSince) {
      this._stallWindow = windowId;
      this._stallSince = now;
      this._guestSyncRequested = false;
      this._stallRetried = false;
      this._missingRequestAt = 0;
      this._requestMissingWindow(windowId);
      return;
    }
    const action = stallRecovery(now - this._stallSince, this._stallRetried);
    if (action === 'retry-snapshot') {
      this._stallRetried = true;
      this._missingRequestAt = 0;
      this._requestMissingWindow(windowId);
      this._askForSnapshot(false);
      return;
    }
    if (action === 'snapshot') this._askForSnapshot(false);
    else if (action === 'resync') this._askForSnapshot(true);
  }

  _advanceSnapshots(now, dt) {
    if (this._snapshotGuest) {
      if (this._resyncing) return;
      const guest = this._snapshotGuest;
      guest.startedAt ??= now;
      this.game = guest.advance(this.game, now, this.net);
      this.simFrame = guest.frame;
      const waiting = now - (guest.receivedAt ?? guest.startedAt) > 3000;
      if (waiting && this._shareLobby?.closed) {
        this.ui.setWaiting(true, 'This invite has closed. Use Menu to leave the siege.');
        return;
      }
      if (waiting && !this._shareLostAt) this._askForSnapshot(false);
      if (!waiting && guest.applied && this._pendingRecovery) this._finishRecovery();
      if (!this._shareLostAt && !this._shareLobby?.closed && (guest.applied || waiting) && guest.waiting !== waiting) {
        guest.waiting = waiting;
        this.ui.setWaiting(waiting, 'Waiting for the host’s battlefield…');
      }
      return;
    }
    this.acc += dt;
    while (this.acc >= SIM_DT && !this.game.over) {
      this._snapshotHost.step(this.game, this.outbox);
      this.outbox.length = 0;
      this.simFrame++;
      this.acc -= SIM_DT;
      if (this.simFrame % SNAPSHOT_TICKS === 0 || this.game.over) {
        this._snapshotHost.publish(this.game, this.simFrame, this.peers)
          .catch(error => console.warn('Snapshot delivery failed', error));
      }
    }
  }

  // Host-sequenced lockstep: the host merges every player's commands into
  // numbered windows and broadcasts them; guests advance only as windows
  // arrive, so all sims stay in step. Driven by BOTH the render loop and the
  // pump (a worker timer) off one shared wall clock, so the host keeps
  // emitting windows even when rendering hitches or the tab is hidden.
  _advanceNetSim() {
    if (this._preparingBattlefield) return;
    if (!this.netMode || !this.game || this.paused || this.game.over) return;
    if (this.mpRole === 'host' && this.startBarrier) {
      this._netClockLast = performance.now();
      this.ui.setWaiting(true, '⏳ Waiting for every player to load…');
      return;
    }
    const now = performance.now();
    const elapsed = (now - (this._netClockLast ?? now)) / 1000;
    let dt = Math.min(elapsed, 0.25);
    this._netClockLast = now;

    if (this._snapshotHost || this._snapshotGuest) {
      this._advanceSnapshots(now, dt);
      return;
    }

    // A relay guest can lose an order while its receive buffer is empty.
    // Resend before waiting for a window. The host deduplicates by sequence.
    if (this.mpRole === 'guest' && this.game.conquest) this.net?.retryOrders?.();
    let carryTicks = 3;
    // Adaptive pacing: instead of stall-and-burst, a guest drifts its sim
    // rate a few percent to hold its measured jitter target in the bank.
    // Network jitter then shows up as imperceptible speed drift, not freezes.
    if (this.mpRole === 'guest' || this.mpRole === 'spectator') {
      // Look ahead only far enough to saturate the recovery rate. The usual
      // 32-window count can hide part of a long cold-load backlog.
      const maxRate = 3;
      const fullSpeedWindows = Math.ceil((maxRate - 1) / (NET_STEP * SIM_DT));
      const banked = this._windowsBuffered(this.netBufferTarget + 2 + fullSpeedWindows);
      if (banked < this.netBufferTarget) dt *= NET_PACE_SLOW;
      else if (banked >= this.netBufferTarget + 2) {
        // A snapshot rebuild can bank seconds of commands. A fixed +6%
        // would take minutes to repay that loading delay. Drain a large
        // consecutive backlog at up to 3x, easing back to normal jitter
        // pacing near the target. Still execute every fixed tick/command;
        // the per-pump step cap and missing-window barrier stay in force.
        const excessTicks = (banked - this.netBufferTarget - 2) * NET_STEP;
        const excessSeconds = excessTicks * SIM_DT;
        const rate = Math.min(maxRate, Math.max(NET_PACE_FAST, 1 + excessSeconds));
        // Long draws can batch a second of worker messages. The usual
        // 250ms wall-clock cap at 3x would leave a 1 FPS guest falling
        // further behind. Credit up to 500ms for confirmed excess only,
        // carrying that work across callbacks in chunks of ten ticks.
        dt = Math.max(dt * rate, Math.min(excessSeconds, Math.min(elapsed, .5) * rate));
        carryTicks = Math.max(3, Math.min(Math.floor(1.25 / SIM_DT), excessTicks - 10));
      }
    }

    // A breach's beat of slow-mo: solo only (peers keep lockstep pace). The
    // sim still steps fixed ticks, just fewer per real second, so outcomes
    // are unchanged.
    if (this._slowmoT > 0 && !this.mpRole) { this._slowmoT -= dt; dt *= 0.3; }
    this.acc += dt;
    let steps = 0;
    let stalled = false;
    let missingWindow = -1;
    while (this.acc >= SIM_DT && steps < 10 && !this.game.over) {
      if (this.simFrame % NET_STEP === 0) {
        const w = this.simFrame / NET_STEP;
        let bundle;
        if (this.mpRole === 'host') {
          this._startPendingSpectators();
          bundle = hostWindowCommands(w, this.outbox, this.guestCmdQueues,
            this.game.conquest && this.game.heroSetups);
          this.outbox = [];
          for (const q of this.guestCmdQueues) q.length = 0;
          // Each packet repeats the last few windows: on the unordered
          // channel a late/lost packet is healed by the next one instead of
          // freezing every guest.
          this._broadcastFast({ t: 'w', w, c: bundle, p: this._recentWindows.slice() });
          this._broadcastSpectators({ t: 'w', w, c: bundle, p: [] });
          this._recentWindows.push([w, bundle]);
          if (this._recentWindows.length > NET_REDUNDANCY) this._recentWindows.shift();
          rememberWindow(this._windowHistory, w, bundle, NET_HISTORY);
        } else {
          bundle = this.inbox.get(w);
          if (!bundle) {
            // A real gap. Re-arm the buffer so we come back with margin
            // instead of running window-to-window and stuttering forever.
            stalled = true;
            missingWindow = w;
            this.netPrimed = false;
            this._bufferSince = null;
            this._requestMissingWindow(w);
            break;
          }
          if (!this.netPrimed) {
            // The window channel is intentionally unordered. A large inbox is
            // not necessarily a usable buffer: [w, w+2] still has a hole at
            // w+1 and would restart for one tick, freeze, then repeat. Resume
            // only behind a consecutive run of windows.
            // The host stops sending when the Keep falls. A late guest
            // may have the last commands but fewer than its jitter target.
            // After two buffer durations drain only actual windows, still
            // stopping at each missing one via the guard above.
            this._bufferSince ??= now;
            const graceMs = Math.max(500, 2000 * NET_STEP * SIM_DT * this.netBufferTarget);
            if (!hasConsecutiveWindowBuffer(this.inbox, w, this.netBufferTarget)
              && now - this._bufferSince < graceMs) { stalled = true; break; }
            this._bufferSince = null;
            this.netPrimed = true;
          }
          if (this._pendingRecovery) this._finishRecovery();
          this.inbox.delete(w);
        }
        for (const c of bundle) this.game.exec(c);
        if (w > 0 && w % 30 === 0) {
          const hsh = this._stateHash();
          this._hashLog ??= [];
          this._hashLog.push([this.simFrame, hsh]);
          if (this._hashLog.length > 40) this._hashLog.shift();
          if (this.mpRole === 'host') this.hashes.local.set(w, hsh);
          else this.net.send({ t: 'h', w, h: hsh });
        }
      }
      this.game.update(SIM_DT);
      this.simFrame++;
      this.acc -= SIM_DT;
      steps++;
    }
    if (steps === 10 || stalled) this.acc = Math.min(this.acc, SIM_DT * (stalled ? 3 : carryTicks));
    this.netStallT = stalled ? this.netStallT + dt : 0;
    this._trackStall?.(stalled, missingWindow);
    const stallAge = this._stallSince ? performance.now() - this._stallSince : 0;
    const visibleStall = stalled && (this.netStallT > 0.25 || stallAge > 250);
    const closedInvite = this.mpRole === 'guest' && this._shareLobby?.closed;
    const stallText = stallAge >= 10000
      ? closedInvite ? 'This invite has closed. Use Menu to leave the siege.' : '⏳ Resyncing…'
      : this.netStallT > 1.2
        ? `⏳ Network catch-up — waiting for window ${Math.ceil(this.simFrame / NET_STEP)}…`
        : '⏳ Syncing battle…';
    this._showGuestWait(visibleStall, stallText, stallAge);
    this._refreshDiagnosticsUI(visibleStall);
  }

  // Consecutive windows banked ahead of the guest's next lockstep boundary.
  _windowsBuffered(limit) {
    const w = Math.ceil(this.simFrame / NET_STEP);
    return consecutiveWindowCount(this.inbox, w, limit);
  }

  _broadcastFast(msg) {
    for (const p of this.peers) p.sendFast(msg);
  }

  // The pump: a heartbeat that keeps the lockstep clock ticking when
  // requestAnimationFrame doesn't — heavy frames, GC pauses, hidden tabs.
  // Worker timers keep firing in backgrounded tabs where window timers are
  // throttled, so guests no longer freeze because the host alt-tabbed.
  _netPumpStart() {
    const periodMs = Math.round(SIM_DT * NET_STEP * 1000);
    const tick = () => this._advanceNetSim();
    try {
      const src = `setInterval(() => postMessage(0), ${periodMs});`;
      this._netWorker = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })));
      this._netWorker.onmessage = tick;
    } catch {
      this._netPumpTimer = setInterval(tick, periodMs);
    }
  }

  _netPumpStop() {
    if (this._netWorker) { try { this._netWorker.terminate(); } catch { /* gone */ } this._netWorker = null; }
    if (this._netPumpTimer) { clearInterval(this._netPumpTimer); this._netPumpTimer = null; }
  }

  // ---------------- scene setup ----------------

  // ---------------- online lobby ----------------

  async _openSocial() {
    const generation = this._socialGeneration = (this._socialGeneration || 0) + 1;
    clearInterval(this._socialTimer);
    this.keys?.clear();
    for (const id of ['l-friendcode','l-friendadd','m-party']) this.ui.root.querySelector('#'+id).disabled = !this.authStatus?.signedIn;
    if (!this.authStatus?.signedIn) { this.ui.lobbyFriends([]); this.ui.socialParty(null); this.ui.socialStatus('Sign in through Account to add friends and join parties.'); return; }
    const refresh = async () => {
      if (this._socialRefreshing || !this.ui.root.querySelector('#social-panel')?.open) return;
      this._socialRefreshing = true;
      try {
        const lobby = await this._openLobby();
        if (!lobby?.connected) throw new Error('Friends unavailable. Check your connection and Refresh.');
        await lobby.loadFriends();
        const party = await new FriendParty(lobby.sb).refresh();
        if (!this.authStatus?.signedIn) return;
        this.ui.socialParty(party);
        this.ui.socialStatus('Friends stay with your account across characters and games.');
      } catch (error) { this.ui.socialStatus(error.message || 'Could not load friends. Refresh to retry.'); }
      finally { this._socialRefreshing = false; }
    };
    this.ui.socialStatus('Loading friends and party…');
    await refresh();
    if (generation === this._socialGeneration && this.ui.root.querySelector('#social-panel')?.open) this._socialTimer = setInterval(refresh, 15000);
  }

  async _inviteToParty(userId) {
    try {
      if (!this.authStatus?.signedIn) throw new Error('Sign in to invite friends.');
      const lobby = await this._openLobby();
      if (!lobby?.connected) throw new Error('Friends unavailable. Refresh to reconnect.');
      const client = new FriendParty(lobby.sb);
      const party = await client.refresh() || await client.act('create');
      await lobby.sendSocialInvite(userId, { fromId:lobby.me.id, fromName:lobby.me.name, partyCode:party.code });
      this.ui.socialParty(party); this.ui.socialStatus('Party invite sent.');
    } catch (error) { this.ui.socialStatus(error.message || 'Could not invite your friend.'); }
  }

  async _openFriendParty() {
    try {
      if (!this.authStatus?.signedIn) throw new Error('Sign in to play with friends.');

      const lobby=await this._openLobby();
      if (!lobby?.connected) throw new Error('The lobby is unavailable. Retry when your connection recovers.');
      const client=new FriendParty(lobby.sb);
      showFriendParty({client,userId:lobby.me.id,code:partyCode(location.search)||sessionStorage.getItem('zillions-party-invite')||'',
        onJoined:()=>{sessionStorage.removeItem('zillions-party-invite');const url=new URL(location.href);url.searchParams.delete('party');history.replaceState(null,'',url);},
        hostRoom:async party=>{
          if(this.netMode)throw new Error('Finish or leave your current match first.');
          if(lobby.game)throw new Error('Leave your current room before opening the next match.');
          await this.createOnlineGame('private');
          if(!lobby.game || this.mpRole!=='host')throw new Error('Could not open the room. Retry.');
          try {await party.act('room',{room:lobby.game.id});}
          catch(error){await this._leaveOnlineRoom();throw error;}
        },
        joinRoom:async room=>{
          if(this.netMode)throw new Error('You are already in a match. Close this panel to return.');
          if(lobby.game?.id===room.id){this.ui.showSetup({online:lobby.game,mode:lobby.game.mode});this._onRoomUpdate(lobby.game);return;}
          if(lobby.game)throw new Error('Leave your current room before joining the party room.');
          const row=await lobby.findByCode(room.code);
          if(!row)throw new Error('That room has ended. Ask the leader to host the next match.');
          if(row.host_id===lobby.me.id)throw new Error('Your hosted room belongs to another tab. Return there or close it before hosting again.');
          await this.joinOnlineGame(row);
          if(!lobby.game || lobby.game.id!==room.id)throw new Error('Could not join. The match may have started or your game needs a refresh.');
        }});
    } catch(error){this.ui.showBanner(error.message||'Could not open your party.','bad',6000);}
  }

  async _openLobby() {
    if (this._lobbyOpening) return this._lobbyOpening;
    this._lobbyOpening = this._connectLobby().finally(() => { this._lobbyOpening = null; });
    return this._lobbyOpening;
  }

  async _connectLobby() {
    if (this.lobby && !this.lobby.connected) { this.lobby.disconnect?.(); this.lobby = null; }
    if (this.lobby) {
      if (this.lobby.connected) this.lobby.refreshGames().catch(() => {});
      return this.lobby;
    }
    this.lobby = new OnlineLobby({
      onChat: (m) => { this.ui.lobbyChatAdd(m); this._hubChatDirty = true; },
      onRoomChat: (m) => {
        if (m.channel === 'game') this.ui.gameChatAdd(m);
        else this.ui.roomChatAdd(m);
      },
      onGames: (g) => {
        this.ui.lobbyGames(g, (row) => this.joinOnlineGame(row), (row) => this.watchOnlineGame(row), this.lobby?.me?.id);
        this.ui.hubGames(g);
        this._customGames = g;
        if (this.ui._lastScreen === 'custom') this._renderCustomBrowser();
      },
      onOnline: (map) => {
        if (!this.authStatus?.signedIn) return;
        clearTimeout(this._presenceBadgeExpiry);
        this.ui.setPlayersOnline(map?.size ?? null);
        if (map) this._presenceBadgeExpiry = setTimeout(() => this.ui.setPlayersOnline(null), 120000);
        if (!this.lobby?.matchActive) {
          this.ui.lobbyOnline(map);
          this.ui.hubOnline(map?.size ?? null);
        }
      },
      onFriends: (friends) => { if (this.authStatus?.signedIn) this.ui.lobbyFriends(friends); },
      onInvite: (inv) => this.ui.showInviteToast(inv, () => this.acceptInvite(inv)),
      onRoom: (game) => this._onRoomUpdate(game),
      onKnock: (sig) => this._onKnock(sig),
      onSignal: (sig) => this._onSignal(sig),
      onRoomClosed: (reason) => this._handleRoomClosed(reason),
    });
    this.lobby.ownsRoom = () => {
      const lease = this._tabSession().lease();
      return !!(lease && lease.kind === 'room' && this._tabSession().ownsLease());
    };
    this.lobby.onHeartbeat = () => this._tabSession().refreshLease();
    this.lobby.connectedSeatIds = () => (this.peerUserIds || []).filter((id, index) => id && this.peers[index]?.open);
    this.ui.fillLore(LORE, TIPS);
    this.ui.lobbyStatus('Connecting…');
    try {
      const connecting = this.lobby;
      const me = await connecting.connect(this.profile.name || 'Commander', this.auth?.client || null);
      if (this.lobby !== connecting || !this.authStatus?.signedIn) { connecting.disconnect(); return null; }
      this.ui.lobbySetMe(me);
      this.ui.lobbyChatFill(await this.lobby.loadChat());
      this.ui.lobbyFriends(await this.lobby.loadFriends());
      this.lobby.refreshGames();
    } catch (e) {
      this.ui.lobbyStatus('❌ offline');
      if (this.ui._lastScreen !== 'custom') this.ui.showBanner('❌ Lobby unreachable — solo and manual invite codes still work.', 'bad', 6000);
    }
    return this.lobby;
  }

  _onRoomUpdate(game) {
    if (!game) return;
    this.ui._customBattle = isCustomGame(game);
    const isHost = this.mpRole === 'host';
    const isSpectator = this.mpRole === 'spectator';
    const rejoining = this.mpRole === 'guest' && game.status === 'in_game';
    const readiness = roomLaunchReadiness(game, this.peers.length + 1);
    const eligibility = roomLevelEligibility(game);
    const compatible = eligibility.eligible;
    const { connected, expectedPlayers, pending, waiting } = readiness;
    const needsRivals = game.custom && (game.mode === 'battle-or-ally' || levelById(game.level).laneDuel);
    const rivalsReady = !needsRivals || !isHost || hasRivalTeams(this._gameLineup(this.ui.selectedHero));
    const saving = game._setupPending || this._hostSlotsPending;
    const setupStatus = saving ? 'Saving room settings…'
      : game._needsReadyReset ? 'Select a setting again to reset Ready.' : '';
    const ready = readiness.ready && rivalsReady && !saving;
    const waitingToReady = waiting?.length || 0;
    const connectionBlockers = this._roomRosterFromGame(game).filter((player) => !player.host && player.state !== 'connected');
    const connectionNames = connectionBlockers.map((player) => `@${player.name}`).join(', ');
    this.ui.setRoomSettings({ level: game.level || 1, difficulty: game.difficulty || 'normal', isHost, mode: game.mode || 'campaign' });
    this.ui.setRoomExit({ isHost });
    this.ui.roomRoster(this._roomRosterFromGame(game), {
      maxPlayers: Math.min(game.max_players || 4, lobbySeatLimit(game.level, game.mode)),
      hostSlots: game.custom ? game.metadata?.hostSlots || {} : null,
      savingSlots: saving,
      isHost,
      code: game.join_code,
      mode: game.mode || this.ui.selectedMode || 'campaign',
      level: game.level || 1,
      difficulty: game.difficulty || 'normal',
      launchText: isHost
        ? setupStatus || (!compatible
          ? `Cannot start Level ${eligibility.level}: ${eligibility.blockers.map((p) => `@${p.name} has only unlocked through Level ${p.unlockedLevel}`).join('; ')}.`
          : pending
          ? `Waiting for ${connectionNames || `${pending} player${pending === 1 ? '' : 's'}`} to connect. Use Reconnect or Remove if this lasts more than 10 seconds.`
          : waitingToReady
          ? `${waitingToReady} player${waitingToReady === 1 ? ' has' : 's have'} not marked Ready.`
          : connected > 1 ? `The game connection is ready for ${connected} players. Use START to launch everyone.` : 'Share the room code. You can start now, or wait for more players.')
        : isSpectator ? 'You are connecting as a read-only watcher. The live battle will open automatically.'
        : rejoining ? 'Restoring your seat from the host’s battlefield.'
        : 'You are in the room. Pick your hero and wait for the host to press START.',
    });
    this.ui.setStartButton(isHost ? {
      text: setupStatus || roomStartLabel({
        compatible, ready, pending, waiting, connectionNames, expectedPlayers, blockers: eligibility.blockers,
      }),
      disabled: !ready || !compatible,
      title: setupStatus || (!rivalsReady ? 'Set up at least two opposing teams before starting.' : !compatible
        ? 'Choose a level every player has unlocked before starting.'
        : ready ? 'The host launches the match for everyone connected.' : pending
        ? 'Start unlocks when every player in the room has a working game connection.'
        : 'Start unlocks when every guest marks Ready.'),
    } : isSpectator ? {
      text: '⏳  LOADING LIVE BATTLE',
      disabled: true,
      title: 'Connecting to the host as a read-only spectator.',
    } : {
      text: rejoining ? 'Rejoining battle…' : '⏳  WAITING FOR HOST TO START',
      disabled: true,
      title: rejoining ? 'Restoring your seat from the host’s battlefield.' : 'Only the host can launch this room.',
    });
    const self = (game._players || []).find((player) => player.user_id === this.lobby?.me?.id);
    this.ui.setRoomReady({
      visible: !isHost && !isSpectator && game.status === 'open',
      ready: !!self?.ready,
    });
  }

  async _setRoomReady(ready) {
    if (!this.lobby?.game || this.mpRole !== 'guest') return;
    try {
      await this.lobby.updateRoomPlayer({ ready: !!ready });
    } catch (e) {
      this.ui.showBanner(`Could not update Ready: ${e.message || 'Server update failed.'} Retry when the connection recovers.`, 'bad', 6000);
    }
  }

  async _beginLaunchCountdown() {
    if (this._launchCountdownActive || this._hostSlotsPending || this.mpRole !== 'host' || !this.lobby?.game) return;
    const eligibility = roomLevelEligibility(this.lobby.game);
    const readiness = roomLaunchReadiness(this.lobby.game, this.peers.length + 1);
    if (!eligibility.eligible || !readiness.ready) {
      this._onRoomUpdate(this.lobby.game);
      return;
    }
    const roomId = this.lobby.game.id;
    const revision = this.lobby.game.metadata?.setupRevision;
    this._launchCountdownActive = true;
    this.ui._startActivated = false;
    this.audio.init();
    try {
      for (let count = 5; count >= 1; count--) {
        this.ui.showRoomCountdown(count);
        this.audio.countdown(count);
        this._broadcast({ t: 'countdown', count });
        await this.lobby.sendRoomChat(`Battle starts in ${count}…`, 'room').catch(() => {});
        await new Promise((resolve) => setTimeout(resolve, 1000));
        // Recheck after every wait, including the final second.
        const room = this.lobby?.game;
        if (room?.id !== roomId || room.metadata?.setupRevision !== revision ||
            !roomLaunchReadiness(room, this.peers.length + 1).ready || !roomLevelEligibility(room).eligible) {
          this.ui.showBanner('Launch canceled because the room setup or player readiness changed.', 'bad', 5000);
          this._broadcast({ t: 'countdownCanceled' });
          this._onRoomUpdate(room);
          return;
        }
      }
      this.ui.showRoomCountdown(0);
      this._broadcast({ t: 'countdown', count: 0 });
      this._launchCountdownComplete = true;
      this.ui.activateStart();
    } finally {
      this._launchCountdownActive = false;
    }
  }

  async _retryRoomConnection(userId = null) {
    if (!this.lobby?.game) return;
    if (this.mpRole === 'host' && userId) {
      const player = this._roomRosterFromGame(this.lobby.game).find((p) => p.userId === userId);
      this.ui.onlineStatus(`🔌 Asking @${player?.name || 'player'} to reconnect…`);
      await this.lobby.signal({ t: 'reconnectRequest', to: userId }).catch((e) => {
        this.ui.showBanner(`Could not request reconnect: ${e.message}`, 'bad', 5000);
      });
      return;
    }
    if (this.mpRole !== 'guest') return;
    try { if (this.net) this.net.destroy(); } catch { /* already closed */ }
    this.net = null;
    this.ui.onlineStatus('🔌 Reconnecting to host…');
    await this.lobby.signal({ t: 'knock', name: this._publicName() });
    this._armLobbyConnectionWatchdog();
  }

  async _removeRoomPlayer(userId) {
    if (this.mpRole !== 'host' || !userId || this.netMode || this._hostLaunching || this._launchCountdownActive) return;
    if (this._shareLobby) {
      if (this._shareLobby.started || this._shareBeginNeed || !this._shareLobby.seats.some(seat => !seat.host && seat.id === userId)) return;
      this._sharePublish({ t: 'reject', to: userId, reason: 'removed' });
      this._dropShareGuest(userId);
      return;
    }
    try {
      await this.lobby.removeRoomPlayer(userId);
      const idx = this.peerUserIds.indexOf(userId);
      if (idx >= 0) {
        try { this.peers[idx]?.destroy(); } catch { /* already closed */ }
        this.peers.splice(idx, 1);
        this.guestHeroes.splice(idx, 1);
        this.guestNames.splice(idx, 1);
        this.guestCmdQueues.splice(idx, 1);
        this.peerUserIds.splice(idx, 1);
      }
      this._syncSetupRoster();
    } catch (e) {
      this.ui.showBanner(`Could not remove player: ${e.message}`, 'bad', 5000);
    }
  }

  _armLobbyConnectionWatchdog() {
    clearTimeout(this._lobbyConnectionWatchdog);
    clearInterval(this._roomDialRetry);
    const roomId = this.lobby?.game?.id;
    this._roomDialRetry = setInterval(() => {
      if (!roomId || this.lobby?.game?.id !== roomId || this.mpRole !== 'guest' || this.netMode || this.net?.open) {
        clearInterval(this._roomDialRetry); this._roomDialRetry = null; return;
      }
      // A broadcast ACK proves server receipt, not host receipt. Retry the
      // invitation until the private connection itself proves both directions.
      this.lobby.signal({ t: 'knock', name: this._publicName() }).catch(() => {});
    }, 2000);

    this._lobbyConnectionWatchdog = setTimeout(() => {
      if (this.mpRole === 'guest' && !this.netMode && !this.net?.open && this.lobby?.game) {
        this.ui.onlineStatus('⚠️ Host connection stalled. Use RECONNECT TO HOST.');
        this.ui.setRoomReconnect({ visible: true, label: 'RECONNECT TO HOST' });
      }
    }, 10000);
  }

  _handleRoomClosed(reason = 'host_closed') {
    if (!this.lobby?.game || this.mpRole === 'host') return;
    if (this._resyncing) this._cancelGuestRestore();
    clearTimeout(this._lobbyConnectionWatchdog);
    for (const peer of this.peers) { try { peer.destroy(); } catch { /* closed */ } }
    try { this.net?.destroy(); } catch { /* closed */ }
    this.peers = [];
    this.net = null;
    this.mpRole = null;
    this.onlineMode = false;
    this.lobby._clearRoomState();
    // Match state (lockstep, scene, ticket, input) must not survive room closure.
    // Use the same clean menu boot as the host's explicit end-match action.
    // The account and persistent friend party are restored on startup.
    if (this.netMode) return this._reloadAfterMatch();
    this.ui.showLobby();
    const message = reason === 'removed' ? 'You were removed from the lobby.'
      : reason === 'match_ended' ? 'The host ended the match.'
      : 'The host closed the lobby.';
    this.ui.showBanner(message, 'bad', 6000);
  }

  async _leaveOnlineRoom() {
    if (!this.lobby?.game || this.netMode) {
      this.ui.showLobby();
      return;
    }
    if (this._resyncing) this._cancelGuestRestore();
    this.ui.onlineStatus('Leaving room…');
    try {
      // Canceling a rejoin is a disconnect from a running match. Keep
      // the guest seat available instead of deleting it as staging does.
      if (this.mpRole === 'guest' && this.lobby.game.status === 'in_game') await this.lobby.endGame();
      else await this.lobby.leaveRoom();
      this._releaseRoomLease();
      for (const peer of this.peers) { try { peer.destroy(); } catch { /* closed */ } }
      if (this.net) { try { this.net.destroy(); } catch { /* closed */ } }
      this.peers = [];
      this.net = null;
      this.mpRole = null;
      this.onlineMode = false;
      this.ui.showLobby();
    } catch (e) {
      this.ui.showBanner(`Could not leave the room: ${e.message || 'Server update failed.'} Try again.`, 'bad', 6000);
    }
  }

  _reloadAfterMatch() {
    if (this._customBattle) {
      this._nextInvite = false;
      this._awaitInviteRematch = false;
      // Reload disposes the lockstep runtime; never consume the invite again
      // on that boot. Keep unrelated URL options and the saved world identity.
      try {
        if (this.game?.conquest) sessionStorage.removeItem('zillions-return-custom');
        else sessionStorage.setItem('zillions-return-custom','1');
      } catch {}
      if (this._shareCode || new URLSearchParams(location.search).has('coop')) {
        try {
          sessionStorage.removeItem('zillions.share.host');
          if (this.mpRole === 'host') sessionStorage.removeItem('zillions.share.retired');
        } catch {}
        clearShareLocation(location, history);
      }
    }
    location.reload();
  }

  async _leaveOnlineMatch() {
    if (!this.lobby?.game || !this.netMode) {
      if (this._customBattle && this._shareCode && this.mpRole==='host' && this._shareLobby) {
        if(this._shareEnding)return;
        this._shareLobby=closeLobby(this._shareLobby,Date.now());this._sharePublishLobby();
        const pending=new Set(this.peers.flatMap((peer,i)=>peer?.open?[i]:[]));
        if (pending.size) await new Promise(resolve => {
          const notice = { t: 'customHostEnded', code: this._shareCode };
          // The relay can lose the end notice. Retry only on the same
          // relay peer within the existing acknowledgement deadline.
          const peers = this.peers.slice();
          const retry = () => {
            for (const i of pending) {
              const peer = peers[i];
              if (peer?.relay && peer.open && peer === this.peers[i]) peer.send(notice);
            }
          };
          const retries = [300, 600, 900].map(delay => setTimeout(retry, delay));
          const finish = () => {
            for (const id of retries) clearTimeout(id);
            clearTimeout(timer);
            resolve();
          };
          const timer = setTimeout(finish, 1200);
          this._shareEnding = { ack: i => { if (pending.delete(i) && !pending.size) finish(); } };
          this._broadcast(notice);
        });
        this._shareEnding=null;
        if(this._tab?.ownsLease() && this._tab.lease()?.kind==='share'){this._tab.release();this._tab.touch();}
      }
      return this._reloadAfterMatch();
    }
    try {
      if (this.mpRole === 'host') {
        try { await this.lobby.signal({ t: 'roomClosed', to: 'all', reason: 'match_ended' }); } catch { /* status update remains authoritative */ }
      }
      await this.lobby.endGame();
    } finally {
      this._releaseRoomLease();
      this._reloadAfterMatch();
    }
  }

  async _sendLobbyChat(text) {
    if (!this.lobby) return;
    try {
      await this.lobby.sendChat(text);
    } catch (e) {
      this.ui.showBanner('❌ Lobby chat failed: ' + e.message, 'bad', 4000);
    }
  }

  _updateRoomSettings(fields) {
    if (this.mpRole !== 'host' || !this.lobby?.game) return;
    this.lobby.updateGameSettings(fields).catch((e) => {
      console.warn('room settings update failed', e);
      this.ui.showBanner(this.lobby?.game?._needsReadyReset
        ? 'Settings saved. Select a setting again to reset Ready.'
        : 'Could not update the host game setup.', 'bad', 4000);
    });
  }

  // Multiplayer setups pick the war mode with header chips. Only whoever owns
  // the setup applies one: the online room host, or the local player in a
  // solo/manual-invite screen — a guest's click must not fork their view of
  // the room.
  _pickSetupMode(m) {
    // Any kind of guest — online room or manual invite — must not retarget
    // their local view; the host's setup is the room's truth.
    if (this.mpRole && this.mpRole !== 'host') return;
    if ((this.ui.selectedMode || 'campaign') === m) return;
    this.ui.applySetupMode(m);
    this._updateRoomSettings({ mode: m, level: this.ui.selectedLevel || 1 });
    this._syncSetupRoster();
    this._noteShareSetup();
  }

  async _sendRoomChat(text, channel = 'room') {
    if (!this.lobby || !this.lobby.game) return;
    try {
      await this.lobby.sendRoomChat(text, channel);
    } catch (e) {
      this.ui.showBanner('❌ Room chat failed: ' + e.message, 'bad', 4000);
    }
  }

  async _sendGameChat(text) {
    if (!this.game || !this.netMode) return;
    if (this.lobby?.game) {
      await this._sendRoomChat(text, 'game');
      return;
    }
    if (performance.now() < (this._chatAfter || 0)) return;
    const msg = relayChat(text, this._publicName(), this.myPlayer);
    if (!msg) return;
    this._chatAfter = performance.now() + 550;
    this.ui.gameChatAdd(msg);
    if (this.mpRole === 'host') this._broadcast(msg);
    else if (this.net?.open) this.net.send(msg);
  }

  async _addFriend(handle) {
    if (!this.lobby?.connected) { this.ui.socialStatus('Friends unavailable. Refresh to reconnect.'); return; }
    try {
      this.ui.lobbyFriends(await this.lobby.addFriend(handle));
      this.ui.socialStatus('Friend request sent.');
    } catch (e) {
      this.ui.socialStatus('Friend request failed: ' + e.message);
      this.ui.showBanner('❌ Friend request failed: ' + e.message, 'bad', 4000);
    }
  }

  async _acceptFriend(id) {
    if (!this.lobby) return;
    try {
      this.ui.lobbyFriends(await this.lobby.acceptFriend(id));
    } catch (e) {
      this.ui.socialStatus('Could not accept friend: ' + e.message);
      this.ui.showBanner('❌ Could not accept friend: ' + e.message, 'bad', 4000);
    }
  }

  async _removeFriend(id) {
    if (!this.lobby) return;
    try {
      this.ui.lobbyFriends(await this.lobby.removeFriend(id));
    } catch (e) {
      this.ui.socialStatus('Could not update friend: ' + e.message);
      this.ui.showBanner('❌ Could not update friend: ' + e.message, 'bad', 4000);
    }
  }

  async _inviteFriend(userId) {
    if (!this.lobby) return;
    try {
      await this.lobby.inviteFriend(userId);
      this.ui.socialStatus('Lobby invite sent.');
      this.ui.showBanner('⚔️ Invite sent.', '', 2200);
    } catch (e) {
      this.ui.socialStatus('Lobby invite failed: ' + e.message);
      this.ui.showBanner('❌ Invite failed: ' + e.message, 'bad', 4000);
    }
  }

  _renderCustomBrowser() {
    const games = (this._customGames || []).filter(isCustomGame).map(game => ({
      ...game, canRejoin: canRejoinRoom(game, this.lobby?.me?.id),
    }));
    this.ui.showCustomBrowser({ games, offline: !this.lobby?.connected || this._customRefreshFailed, signInRequired: this.authStatus?.enabled && !this.authStatus?.signedIn, loading: !!this._customRefreshPending, hostName: this._publicName() });
  }

  _customHeroKey(seatedHero) {
    const character = selectedMmoCharacter(this.profile);
    const legacy = this._legacyCustomHero || (this.profile.games > 0 ? this.profile.lastHero : null);
    return customGameHero(seatedHero || this.profile.customHero, legacy, character?.proxyHero);
  }

  _selectCustomHero(seatedHero) {
    this.ui.preselectHero(this._customHeroKey(seatedHero));
  }

  _openCustomGames(refresh = false) {
    this._worldEncounter=null;
    if (!refresh) {
      this.ui._playBriarfordFromRooms = null;
      this._selectCustomHero();
    }
    this.ui._showScreen('custom');
    if ((this.authStatus?.enabled && !this.authStatus.signedIn) || (!refresh && this.ui._customView !== 'rooms')) { this._renderCustomBrowser(); return; }
    if (this._customRefreshPending) return;
    this._customRefreshPending = true;
    this._customRefreshFailed = false;
    this._renderCustomBrowser();
    this._openLobby().then(lobby => lobby?.connected && lobby.refreshGames())
      .catch(() => { this._customRefreshFailed = true; }).finally(() => {
        this._customRefreshPending = false;
        if (this.ui._lastScreen === 'custom') this._renderCustomBrowser();
      });
  }

  openLocalLobby(map, slots = {}) {
    this._worldEncounter = null;
    this._localHostSlots = normalizeHostSlots(slots, lobbySeatLimit(map.level, map.mode));
    this.ui.showLocalHostSetup(map, this._localHostSlots);
  }

  _gameLineup(hero) {
    const level = this.ui.selectedLevel || 1;
    const mode = this.ui.selectedMode || 'campaign';
    const slots = this._shareLobby?.hostSlots || this.lobby?.game?.metadata?.hostSlots
      || (this.ui._localHostSetup ? this._localHostSlots : null);
    const humans = [{ k: hero, camp: this.campFor(hero) },
      ...this.peers.map((_, index) => {
        const guest = this.guestHeroes[index] || 'scott';
        return { ...(typeof guest === 'string' ? { k: guest } : guest), human: true };
      })];
    if (levelById(level)?.conquest) return fieldTeam(humans, this.ui.selectedDiff, shareOpponents(this._shareLobby));
    const roomPlayers = this.lobby?.game?._players;
    const seats = roomPlayers ? [1, ...this.peers.map((_, i) =>
      roomPlayers.find(player => player.user_id === this.peerUserIds[i])?.seat ?? i + 2)]
      : this._shareLobby && this.mpRole === 'host' ? [1, ...this.peers.map((peer, i) =>
        this._shareLobby.seats.find(seat => seat.id === peer.shareId)?.position ?? i + 2)] : undefined;
    return addComputerCommanders(humans, slots, lobbySeatLimit(level, mode), seats, mode === 'battle-or-ally');
  }

  async _setHostSlot(seat, slot) {
    if (this._startLock || this._hostLaunching || this._hostSlotsPending || this._launchCountdownActive || this._shareBeginNeed || this.netMode || this.mpRole === 'guest') return;
    const level = this.ui.selectedLevel, mode = this.ui.selectedMode;
    const limit = lobbySeatLimit(level, mode);
    if (this._shareLobby && this.mpRole === 'host') {
      const humans = shareLobbyPositions(this._shareLobby);
      this._shareLobby = clearGuestReady({ ...this._shareLobby,
        hostSlots: normalizeHostSlots({ ...this._shareLobby.hostSlots, [seat]: slot }, limit, humans) }, Date.now());
      this._shareSig = '';
      this._sharePublishLobby();
      this._renderShareHost();
    } else if (this.lobby?.game && this.mpRole === 'host') {
      const room = this.lobby.game;
      const slots = normalizeHostSlots({ ...room.metadata?.hostSlots, [seat]: slot }, limit, room._players?.map(player => player.seat) || [1]);
      this._hostSlotsPending = true;
      this._onRoomUpdate(room);
      try { await this.lobby.updateGameSettings({ hostSlots: slots }); }
      catch (error) {
        this.ui.showBanner(error.message, 'bad', 4000);
        await this.lobby.refreshCurrentGame().catch(() => {});
      } finally {
        this._hostSlotsPending = false;
        this._onRoomUpdate(this.lobby.game);
      }
    } else if (this.ui._localHostSetup) {
      this._localHostSlots = normalizeHostSlots({ ...this._localHostSlots, [seat]: slot }, limit);
      this.ui.renderLocalHostRoster(this._localHostSlots);
    }
  }

  _canInviteRematch() {
    const room = this._shareLobby;
    return !!(this.game?.over && this.netMode && this._customBattle && !this.onlineMode && !this.lobby?.game
      && !this.replay && !this._shareEnding && room?.custom && room.started && !room.closed
      && room.code === this._shareCode && room.expiresAt > Date.now() && room.seats.length > 1
      && (this.mpRole === 'host' ? room.hostId === this._shareSelf
        : this.mpRole === 'guest' && room.seats.some(seat => !seat.host && seat.id === this._shareSelf)));
  }

  _inviteRematch() {
    if (this.ui._lastScreen !== 'results' || !this._canInviteRematch()) {
      this.ui.showBanner('This invite has ended. Create a new invite in Custom Games.', 'bad', 5000);
      return false;
    }
    if (this.mpRole === 'guest') {
      this._awaitInviteRematch = true;
      if (this._nextInvite) location.reload();
      return true;
    }
    // Reuse the host refresh path so no lockstep windows, ready votes or
    // WebRTC handshakes from the finished match enter the next one.
    const now = Date.now();
    const room = clearGuestReady({
      ...this._shareLobby, started: false, createdAt: now, cancelledStart: null,
      seats: this._shareLobby.seats.map(seat => ({
        ...seat, joinedAt: now, session: '', linked: !!seat.host, transport: '',
      })),
    }, now);
    try {
      const sessions = [...(this._retiredShareSessions || []), ...this._shareLobby.seats.map(s => s.session).filter(Boolean)];
      sessionStorage.setItem('zillions.share.retired', JSON.stringify({ code: room.code, sessions }));
      sessionStorage.setItem('zillions.share.host', room.code);
      localStorage.setItem('zillions.share.' + room.code, JSON.stringify({ lobby: publicShareLobby(room) }));
    } catch {
      this.ui.showBanner('Could not save the room. Allow browser storage or create a new invite.', 'bad', 5000);
      return false;
    }
    this._stopShareHeartbeat();
    this._shareLobby = room;
    location.reload();
    return true;
  }

  _canRematchSiege(game) {
    return !!(game?.over && game === this.game && (game.level?.conquest || game.soloCastleExpansion || isBotSiege(game)) && this._customBattle
      && !this.netMode && !this.mpRole && !this.onlineMode && !this.lobby?.game && !this._shareLobby
      && !this._match?.roomId && !this._match?.world && !this.replay && !this._seedRun);
  }

  _rematchSiege(difficulty, rotateRivals = false) {
    // Read the current run at click time. The hidden result buttons must
    // not hold the previous map and its units in memory after teardown.
    const game = this.game;
    if (this._startLock || this.ui._lastScreen !== 'results' || !this._canRematchSiege(game)) return;
    // Use the starting roster, not the current diplomacy state or setup controls.
    // Leave the old seed, world, ticket and input log behind.
    const lineup = rotateRivals ? nextRivals(game)
      : game.level?.conquest || isBotSiege(game) ? structuredClone(game.heroSetups) : null;
    if (rotateRivals && !lineup) return;
    const guided = !rotateRivals && this.ui.guide?.game === game && this.ui.guide.opening;
    this._leaveSoloMatch('custom');
    this.ui.preselectHero(game.heroKeys[0]);
    this.ui.selectedCulture = game.culture;
    const nextDiff = lineup ? game.diffKey : difficulty || game.diffKey;
    if (!guided && this.ui.selectedDiff !== nextDiff) this.ui._chooseDifficulty(nextDiff);
    this.ui._showScreen('custom');
    this._renderCustomBrowser();
    return this.playArcadeMap({ level: game.levelId, mode: game.mode, localLineup: lineup, guided });
  }

  _returnToBriarford() {
    if (this.game?.mode === 'daily') {
      this.ui.selectedMode = 'campaign';
      this.ui.selectedDiff = this._beforeDailyDiff || 'normal';
    }
    this._leaveSoloMatch('title');
    this._customBattle = this.ui._customBattle = false;
    this.ui._localHostSetup = false;
    this.ui._showScreen('account');
  }

  _inviteFromConquest() {
    const game = this.game;
    if (this._startLock || this.ui._lastScreen !== 'results' || !game?.conquest || !this._canRematchSiege(game)) return;
    this._returnToBriarford();
    this.ui._customBattle = true;
    this.ui.selectedMode = game.mode;
    this.ui.selectedLevel = game.levelId;
    this.ui.preselectHero(game.heroKeys[0]);
    this.ui._chooseDifficulty(game.diffKey);
    return this.ui.inviteFromMenu({ screen:'account', button:'#a-friends' });
  }

  _nextScenario(action = 'next') {
    const solo = this._endExtras?.solo;
    const previous = this.game;
    if (this._startLock || this.ui._lastScreen !== 'results' || !previous?.over || !solo
        || !this._customBattle || this.netMode || this.mpRole || this.onlineMode || this._shareLobby
        || this.lobby?.game || this.replay || this._seedRun || previous.heroSetups?.length !== 1
        || solo.map.id !== localScenario(previous.levelId, previous.mode)?.id) return;
    const target = action === 'retry' ? solo.map : action === 'browse' ? solo.progress?.suggested : solo.next;
    if (!target) return;
    this._leaveSoloMatch('custom');
    this.ui.selectScenario(target);
    this.ui.preselectHero(previous.heroKeys[0]);
    this.ui.selectedCulture = previous.culture;
    if (this.ui.selectedDiff !== previous.diffKey) this.ui._chooseDifficulty(previous.diffKey);
    this.ui._showScreen('custom');
    this._renderCustomBrowser();
    // A different collection is a suggestion. Another tab may also have
    // saved the target since the outcome was shown. Let the player choose.
    if (action === 'browse' || (action === 'next' && solo.nextSaved) || soloSave(target)) {
      this.ui.browseScenario(target);
      return;
    }
    return this.playArcadeMap({ ...target, localLineup: structuredClone(previous.heroSetups) });
  }

  playArcadeMap(map) {
    if (!map || this._startLock) return;
    const practice = map.practice === true;
    const guided = map.guided === true && !practice;
    if ((practice || guided) && (this.game || this.mpRole || this.netMode || this.lobby?.game ||
        this._shareLobby || !levelById(map.level)?.conquest))
      return this.ui.showBanner(guided ? 'Leave the room to start a guided match.' : 'Leave the current room before starting practice.', 'info', 3000);
    this._worldEncounter = null;
    this.ui._localHostSetup = false;
    this.ui._customBattle = true;
    this.ui.selectedMode = map.mode || 'campaign';
    this.ui.selectedLevel = Number(map.level) || 1;
    const difficulty = practice || guided ? 'casual' : this.ui.selectedDiff || 'normal';
    const launch = this._launchPrepared(difficulty, this.ui.selectedHero, this.ui.selectedMode, false, map.localLineup, practice);
    if (!guided) return launch;
    return launch.then(() => {
      if (this.game?.conquest && !this.game.steps && !this.netMode && !this.replay) {
        this._setMatchGuide(true);
      }
    });
  }

  async createCustomGame({ name, mapId, mode, mapName, difficulty, maxPlayers, visibility = 'public' } = {}) {
    if (isLocalCastleTrial(mapId) && !levelById(mapId)?.castleFlagship) { this.ui.showBanner('This preview supports local invite links only.', '', 3000); return; }
    if (levelById(mapId)?.localOnly && !levelById(mapId).laneTest) { this.ui.showBanner('This map is solo only.', '', 3000); return; }
    this._worldEncounter=null;
    if (this.authStatus?.enabled && !this.authStatus.signedIn) {
      this.ui.showBanner('Sign in from Account to host a lobby, or use Invite by link.', '', 4500);
      return;
    }
    const lobby = await this._openLobby();
    if (!lobby?.connected) {
      this.ui.showBanner('Cannot reach the lobby server. Solo play still works.', 'bad', 4500);
      return;
    }
    if (lobby.game) {
      this.ui.showBanner('Leave your current room before hosting another.', 'bad', 4000);
      return;
    }
    if (!this._claimRoomLease()) return;
    this.audio.init(); this.mpRole = 'host'; this.onlineMode = true; this.onlinePending = new Map();
    try {
      const game = await lobby.createGame({ visibility: visibility === 'private' ? 'private' : 'public', level: mapId || 1, mode: mode || 'campaign', difficulty: difficulty || 'normal', unlockedLevel: highestUnlockedLevel(this.profile.campaign), name, maxPlayers: Math.min(maxPlayers || 4, lobbySeatLimit(mapId, mode)), kind: 'custom', mapName });
      await lobby.updateRoomPlayer({ hero: this.ui.selectedHero }).catch(() => {});
      const room = lobby.game || game;
      this.ui.showSetup({ online: room, mode: room.mode });
      this._onRoomUpdate(room);
      this.ui.roomChatFill(await lobby.loadRoomChat(room.id, 'room'));
    } catch (error) {
      this.ui.showBanner(`❌ Could not create the game: ${error.message}`, 'bad', 5000);
      this._releaseRoomLease();
      this.mpRole = null; this.onlineMode = false;
    }
  }

  _claimRoomLease() {
    const claim = this._tabSession().claimLease({ kind: 'room' });
    if (claim.ok) return true;
    this.ui.showBanner('This browser already has a lobby open in another tab. Use that tab, or close it before hosting here.', 'bad', 5500);
    return false;
  }

  _releaseRoomLease() {
    const lease = this._tab?.lease();
    if (lease?.kind !== 'room' || !this._tab.ownsLease()) return;
    this._tab.release();
    this._tab.touch();
  }

  async createOnlineGame(visibility) {
    const lobby = await this._openLobby();
    if (!lobby || !lobby.connected || lobby.game) return;
    if (!this._claimRoomLease()) return;
    this.audio.init();
    this.mpRole = 'host';
    this.onlineMode = true;
    this.onlinePending = new Map();
    try {
      const game = await lobby.createGame({
        visibility,
        level: this.ui.selectedLevel || 1,
        mode: this.ui.selectedMode || 'campaign',
        difficulty: this.ui.selectedDiff || 'normal',
        unlockedLevel: highestUnlockedLevel(this.profile.campaign),
      });
      await lobby.updateRoomPlayer({ hero: this.ui.selectedHero }).catch(() => {});
      const room = lobby.game || game;
      this.ui.showSetup({ online: room, mode: room.mode });
      this._onRoomUpdate(room);
      this.ui.roomChatFill(await lobby.loadRoomChat(room.id, 'room'));
    } catch (e) {
      this.ui.showBanner('❌ Could not create the game: ' + e.message, 'bad', 5000);
      this._releaseRoomLease();
      this.mpRole = null;
      this.onlineMode = false;
    }
  }

  // Host side of the automatic handshake: a guest knocked — offer them a
  // private relay session through the signaling channel. Mid-game, a knock from a
  // player who already holds a seat is a reconnect: rebuild the link and
  // resync them from a live snapshot.
  async _onKnock(sig) {
    if (sig.role === 'spectator') return this._acceptSpectator(sig);
    if (!this.onlinePending) return;
    const rejoinIdx = this.peerUserIds.indexOf(sig.from);
    if (rejoinIdx >= 0 && this.peers[rejoinIdx]?.open) return;
    const rejoining = this.netMode && this.game && !this.game.over && rejoinIdx >= 0;
    if (this.netMode && !rejoining) return;           // mid-game seats are not open to strangers
    if (!this.netMode && this.peers.length >= 3) return;
    if (this.onlinePending.has(sig.from)) return;
    await this.lobby.refreshCurrentGameBounded();
    if (!this.lobby.game?._players?.some(p => p.user_id === sig.from)) return;
    if (this.onlinePending.has(sig.from)) return;
    const session = crypto.randomUUID();
    const peer = new RoomRelay(this.lobby.sb, { room: this.lobby.game.id, self: this.lobby.me.id, remote: sig.from, session });
    this._attachNetDiagnostics(peer);
    const idx = rejoining ? rejoinIdx : this.peers.length;
    peer.onOpen = async () => {
      clearInterval(peer.offerRetry);
      this.onlinePending.delete(sig.from);
      if (rejoining) {
        const old = this.peers[idx];
        // A synchronous close from the obsolete relay must not disconnect
        // this replacement or remove its readiness from the start barrier.
        this.peers[idx] = peer;
        try { old?.destroy(); } catch { /* already dead */ }
        this.guestCmdQueues[idx] = [];
        // One live tick, frozen and shipped: the guest rebuilds from it and
        // rejoins lockstep at our frame counter.
        peer.send(withGuestRecording({
          t: 'resync', snap: this.game.snapshot(), you: this._guestPlayer(idx), frame: this.simFrame,
          match: this._sharedMatchFields(), awaitStart: !!this.startBarrier,
        }, this.game, peer));
        this.game.msg(`⚔️ ${this.guestNames[idx] || `Player ${idx + 2}`} reconnected — their hero fights again.`, 'good');
      } else {
        this.peers.push(peer);
        this.guestHeroes.push(null);
        this.guestNames.push(sig.name || null);
        this.guestCmdQueues.push([]);
        this.peerUserIds.push(sig.from);
        // The guest's roster is whatever we send here — re-read the room first
        // so their freshly written seat is in it, not our pre-join snapshot.
        await this.lobby.refreshCurrentGameBounded();
        peer.send({ t: 'lobby', n: this.peers.length + 1, players: this._roomRosterFromGame(this.lobby.game) });
        this.ui.onlineStatus(`🟢 ${this.peers.length + 1} players connected. START when ready.`);
        this._syncSetupRoster();
        if (this.lobby.game) this.lobby.touchGame({ players: this.peers.length + 1 });
      }
    };
    peer.onMessage = (m) => { const live = this.peers.indexOf(peer); if (live >= 0) this._onHostMsg(live, m); };
    peer.onClose = () => {
      clearInterval(peer.offerRetry);
      if (this.onlinePending?.get(sig.from) === peer) this.onlinePending.delete(sig.from);
      // Handshakes can complete out of order and the lobby can reseat peers.
      const liveIdx = this.peers.indexOf(peer);
      if (liveIdx < 0) return;
      if (this.startBarrier) this.startReadyGuests.delete(liveIdx);
      if (this.netMode && this.game && !this.game.over) {
        this.game.msg(`⚠️ Player ${liveIdx + 2} disconnected — their hero fights on until they return.`, 'warn');
      } else if (!this.netMode) {
        this.peers.splice(liveIdx, 1);
        this.guestHeroes.splice(liveIdx, 1);
        this.guestNames.splice(liveIdx, 1);
        this.guestCmdQueues.splice(liveIdx, 1);
        this.peerUserIds.splice(liveIdx, 1);
        this.lobby?.refreshCurrentGame().catch(() => {});
        this._syncSetupRoster();
      }
    };
    this.onlinePending.set(sig.from, peer);
    // An abandoned handshake must not squat the pending slot forever — that
    // would silently eat every later knock (and reconnect) from this player.
    setTimeout(() => {
      if (this.onlinePending?.get(sig.from) === peer && !peer.open) {
        this.onlinePending.delete(sig.from);
        peer.destroy();
      }
    }, 20000);
    try {
      const offer = () => this.lobby.signal({ t: 'relayOffer', to: sig.from, session }).catch(() => {});
      peer.offerRetry = setInterval(offer, 2000);
      await peer.connect();
      await offer();
    } catch (e) {
      console.warn('Room relay connection failed:', e.message);
      peer.destroy();
      this.onlinePending.delete(sig.from);
      if (!rejoining) this.ui.onlineStatus('❌ Could not reach the joining player. Ask them to try JOIN again.');
    }
  }

  async _acceptSpectator(sig) {
    if (!this.netMode || this.mpRole !== 'host' || !this.game || this.game.over || !this.onlinePending) return;
    if (this.onlinePending.has(sig.from)) return;
    const peer = new NetSession(this.lobby?.iceServers);
    const rec = { peer, name: sig.name || 'Watcher', started: false, buffer: [] };
    this._attachNetDiagnostics(peer);
    peer.onOpen = () => {
      this.onlinePending.delete(sig.from);
      this.pendingSpectators.push(rec);
      this.ui.showBanner(`👁️ @${rec.name} is watching.`, '', 2600);
    };
    peer.onMessage = (m) => {
      if (m.t === 'needWindow' && this.spectators.includes(peer)) {
        const commands = this._windowHistory.get(Number(m.w));
        if (commands) peer.send({ t: 'w', w: Number(m.w), c: commands, p: [] });
        return;
      }
      // A Watch connection can acknowledge loading or request a lost window;
      // never send it through the player command/seat handler.
      if (m.t !== 'spectateReady' || !rec.started || m.frame !== rec.frame) return;
      if (rec.overflow) { rec.started = false; return; }
      for (const packet of rec.buffer) peer.send(packet);
      rec.buffer.length = 0;
      this.pendingSpectators = this.pendingSpectators.filter((entry) => entry !== rec);
      if (!this.spectators.includes(peer)) this.spectators.push(peer);
    };
    peer.onClose = () => {
      this.pendingSpectators = this.pendingSpectators.filter((entry) => entry !== rec);
      this.spectators = this.spectators.filter((entry) => entry !== peer);
    };
    this.onlinePending.set(sig.from, peer);
    setTimeout(() => {
      if (this.onlinePending?.get(sig.from) === peer && !peer.open) {
        this.onlinePending.delete(sig.from);
        peer.destroy();
      }
    }, 20000);
    try {
      const code = await peer.host();
      await this.lobby.signal({ t: 'offer', to: sig.from, sdp: code, role: 'spectator' });
    } catch (e) {
      this.onlinePending.delete(sig.from);
    }
  }

  // Guest side: the host's offer arrived — answer it. ICE candidates trickle
  // both ways through the signaling channel afterwards.
  async _onSignal(sig) {
    if (sig.t === 'roomClosed') return this._handleRoomClosed(sig.reason);
    if (sig.t === 'reconnectRequest' && this.mpRole === 'guest') return this._retryRoomConnection();
    if (sig.t === 'relayOffer' && this.mpRole === 'guest') {
      if (this.net?.open) return;
      if (sig.from !== this.lobby?.game?.host_id || !/^[0-9a-f-]{36}$/i.test(sig.session || '')) return;
      if (this.net?.session === sig.session && !this.net.closed) return;
      if (this.net) { this.net.onClose = null; this.net.destroy(); }
      const peer = new RoomRelay(this.lobby.sb, { room: this.lobby.game.id, self: this.lobby.me.id, remote: sig.from, session: sig.session });
      peer.session = sig.session; this.net = peer;
      peer.onOpen = () => {
        clearTimeout(this._lobbyConnectionWatchdog);
        this.ui.setRoomReconnect({ visible: false });
        this._reconnectTries = 0; this._reconnectSince = 0;
        if (!this.netMode && this.lobby.game?.status === 'in_game') {
          this.ui.onlineStatus('Connected. Restoring the battle…');
        } else if (!this.netMode) {
          peer.send(this._heroPayload());
          this.ui.onlineStatus('Connected. Choose your hero and mark Ready.');
        }
      };
      peer.onMessage = m => this._onGuestMsg(m);
      peer.onClose = () => this._onHostLinkLost();
      try { await peer.connect(); }
      catch (error) { console.warn('Room relay connection failed:', error.message); this.ui.onlineStatus('Room relay unavailable. Reconnect to retry.'); if (this.netMode) this._scheduleReconnect(); }
      return;
    }
    if (sig.t === 'offer' && (this.mpRole === 'guest' || this.mpRole === 'spectator')) {
      const wasInGame = !!this.netMode;
      this.net = new NetSession(this.lobby?.iceServers);
      this._attachNetDiagnostics(this.net);
      this.net.onOpen = () => {
        clearTimeout(this._lobbyConnectionWatchdog);
        this.ui.setRoomReconnect({ visible: false });
        if (this.mpRole === 'guest') {
          this._reconnectTries = 0;
          this._reconnectSince = 0;
          if (!this.netMode) {
            this.net.send(this._heroPayload());
            this.ui.onlineStatus('🟢 Connected! Pick your hero — the host starts the war.');
          }
        } else {
          this.ui.onlineStatus('🟢 Connected to the host. Loading the live battle…');
        }
      };
      this.net.onMessage = (m) => this._onGuestMsg(m);
      this.net.onClose = () => this._onHostLinkLost();
      try {
        this.net.onIce = (cand) => { this.lobby.signal({ t: 'ice', to: sig.from, cand }).catch(() => {}); };
        const reply = await this.net.joinTrickle(sig.sdp);
        await this.lobby.signal({ t: 'answer', to: sig.from, sdp: reply });
      } catch (e) {
        if (wasInGame) this._scheduleReconnect();
        else this.ui.onlineStatus(`❌ Handshake failed: ${e.message}. Try JOIN again.`);
      }
    } else if (sig.t === 'answer' && this.mpRole === 'host' && this.onlinePending) {
      const peer = this.onlinePending.get(sig.from);
      if (peer) peer.acceptReply(sig.sdp).catch(() => {});
    } else if (sig.t === 'ice') {
      // Trickled candidate: route to whichever session speaks to that player.
      if (this.mpRole === 'host') {
        const peer = this.onlinePending?.get(sig.from)
          || (this.peerUserIds.indexOf(sig.from) >= 0 ? this.peers[this.peerUserIds.indexOf(sig.from)] : null);
        if (peer) peer.addIce(sig.cand);
      } else if (this.net) {
        this.net.addIce(sig.cand);
      }
    }
  }

  // The host link dropped mid-game. If this is a lobby (signaled) match, the
  // room is still alive in Supabase — knock again and the host will offer a
  // fresh session plus a resync snapshot. Manual invite-code games can't
  // re-signal, so they keep the old pause-and-banner behavior.
  _onHostLinkLost() {
    if (!this.netMode || !this.game || this.game.over) return;
    if (this.onlineMode && this.lobby?.game && this.lobby.connected) {
      this._reconnectTries = 0;
      this._scheduleReconnect(0);
    } else {
      this.pause();
      this.ui.showBanner('⚠️ Connection to the host was lost.', 'bad', 8000);
    }
  }

  _scheduleReconnect(delayMs = null) {
    if (!this.netMode || !this.game || this.game.over) return;
    if (!this._reconnectSince) this._reconnectSince = Date.now();
    this._reconnectTries = (this._reconnectTries || 0) + 1;
    if (!withinRejoinGrace(this._reconnectSince, Date.now())) {
      this.pause();
      this.ui.setWaiting(false);
      this.ui.showBanner('⚠️ Could not reach the host again. Rejoin from the lobby while your seat is held.', 'bad', 8000);
      return;
    }
    const wait = delayMs != null ? delayMs : Math.min(8000, 500 * 2 ** (this._reconnectTries - 1));
    this.ui.setWaiting(true, '🔌 Reconnecting…');
    clearTimeout(this._reconnectT);
    this._reconnectT = setTimeout(() => {
      if (!this.netMode || !this.game || this.game.over || this.net?.open) return;
      this.lobby.signal({ t: 'knock', name: this._publicName(), ...(this.mpRole === 'spectator' ? { role: 'spectator' } : {}) })
        .catch(() => {})
        .finally(() => {
          // If the host's offer doesn't land, try again with backoff.
          clearTimeout(this._reconnectT);
          this._reconnectT = setTimeout(() => {
            if (this.netMode && this.game && !this.game.over && !this.net?.open) this._scheduleReconnect();
          }, 6000);
        });
    }, wait);
  }

  async joinOnlineGame(row, { compact = false } = {}) {
    const lobby = await this._openLobby();
    if (!lobby || !lobby.connected || this.netMode) return;
    const compatibility = roomCompatibility(row);
    if (!compatibility.compatible) {
      this.ui.showBanner(compatibility.reason, 'bad', 7000);
      return;
    }
    if (!this._claimRoomLease()) return;
    this.audio.init();
    this.mpRole = 'guest';
    this.onlineMode = true;
    const rejoining = row.status === 'in_game';
    if (rejoining && !canRejoinRoom(row, lobby.me?.id)) {
      this._releaseRoomLease();
      this.mpRole = null;
      this.onlineMode = false;
      this.ui.showBanner('This war is already in progress. Use Watch unless you already hold a player seat.', 'bad', 5000);
      return;
    }
    this.ui.selectedMode = row.mode || 'campaign';
    this.ui.selectedLevel = row.level || 1;
    this.ui.selectedDiff = row.difficulty || 'normal';
    if (isCustomGame(row)) {
      const seated = (row._players || []).find(player => player.user_id === lobby.me?.id);
      this._selectCustomHero(seated?.hero);
    }
    if (!compact) this.ui.showSetup({ online: row, mode: row.mode });
    this.ui.onlineStatus(rejoining ? '🔌 War in progress — rejoining…' : '🔗 Knocking on the host\'s gate…');
    this.ui.setStartButton({
      text: rejoining ? '🔌  REJOINING THE WAR…' : '⏳  WAITING FOR HOST TO START',
      disabled: true,
      title: rejoining ? 'Reconnecting you to the running match.' : 'Only the host can launch this room.',
    });
    try {
      await lobby.joinGame(row, highestUnlockedLevel(this.profile.campaign));
      if (lobby.game?.status === 'open') await lobby.updateRoomPlayer({ hero: this.ui.selectedHero }).catch(() => {});
      const joinedRoom = lobby.game || row;
      this._onRoomUpdate(joinedRoom);
      const mySeat = (joinedRoom._players || []).find((player) => player.user_id === lobby.me?.id)?.seat || 2;
      this.ui.onlineStatus(`✅ YOU ARE IN — PLAYER ${mySeat}. Connecting to the host…`);
      this.ui.roomChatFill(await lobby.loadRoomChat(joinedRoom.id, 'room'));
      this._armLobbyConnectionWatchdog();
    } catch (e) {
      this._releaseRoomLease();
      this.mpRole = null;
      this.onlineMode = false;
      this.ui.onlineStatus(`❌ Could not join: ${e.message}. Try JOIN again.`);
    }
  }

  async watchOnlineGame(row) {
    const lobby = await this._openLobby();
    if (!lobby || !lobby.connected || this.netMode) return;
    const compatibility = roomCompatibility(row);
    if (!compatibility.compatible) {
      this.ui.showBanner(compatibility.reason, 'bad', 7000);
      return;
    }
    this.audio.init();
    this.mpRole = 'spectator';
    this.onlineMode = true;
    this.ui.showSetup({ online: row, mode: row.mode });
    this.ui.onlineStatus(`👁️ Connecting to @${row.host_name}'s live war…`);
    this.ui.setStartButton({ text: '⏳  LOADING LIVE BATTLE', disabled: true, title: 'Connecting to the host as a read-only spectator.' });
    try {
      await lobby.watchGame(row);
    } catch (e) {
      this.mpRole = null;
      this.onlineMode = false;
      this.ui.onlineStatus(`❌ Could not watch: ${e.message}. The host may have left.`);
    }
  }

  async joinByCode(code) {
    if (!code || !code.trim()) return;
    const lobby = await this._openLobby();
    if (!lobby || !lobby.connected) return;
    const row = await lobby.findByCode(code);
    if (row) this.joinOnlineGame(row);
    else this.ui.showBanner('❌ No open war with that code.', 'bad', 4000);
  }

  async acceptInvite(inv) {
    if (inv.partyCode) {
      if (!/^[A-Z0-9]{10}$/.test(inv.partyCode)) return;
      sessionStorage.setItem('zillions-party-invite', inv.partyCode);
      return this._openFriendParty();
    }
    this.ui.root.querySelector('#social-panel')?.close();
    const lobby = await this._openLobby();
    const row = await lobby.findByCode(inv.joinCode);
    if (row) this.joinOnlineGame(row);
    else this.ui.showBanner('❌ That war has already ended.', 'bad', 4000);
  }

  _setupLights() {
    // One key light, a cool hemisphere, and a little ambient. Low leaves tone
    // mapping off so picked colours stay put. Medium and High add AgX, a
    // PMREM room, and soft shadows. The shadow camera tightens on High.
    this.sun = new THREE.DirectionalLight(0xffffff, 2.3);
    this.sun.position.set(85, 52, 24);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    const s = 62;
    Object.assign(this.sun.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 10, far: 320 });
    this.sun.shadow.bias = -0.0006;
    this.sun.shadow.normalBias = 0.02;
    this.scene.add(this.sun, this.sun.target);
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x1d3557, 0.75);
    this.scene.add(this.hemi);
    this.amb = new THREE.AmbientLight(0x6a7fb0, 0.35);
    this.scene.add(this.amb);
    this.scene.fog = new THREE.Fog(0xa8cfc4, 90, 240);
    this.scene.background = new THREE.Color(0xa8cfc4);
    this.tacticalVisuals.attachSun(this.sun);
    this._applyPresentation();
  }

  // Quality, tone mapping, IBL and the Lambert/PBR switch. Presentation only.
  _applyPresentation() {
    const preset = this.tacticalVisuals?.preset;
    if (!preset || !this.renderer) return;
    applyColorPipeline(this.renderer, preset);
    if (preset.ibl) {
      if (!this._envMap) {
        try { this._envMap = createRoomEnvironment(this.renderer); } catch { this._envMap = null; }
      }
      this.scene.environment = this._envMap || null;
    } else {
      this.scene.environment = null;
    }
    if (this.sun) {
      const soft = preset.shadowType === 'pcfsoft' && preset.shadows;
      this.sun.shadow.bias = soft ? -0.00018 : -0.0006;
      this.sun.shadow.normalBias = soft ? 0.05 : 0.02;
      this.sun.shadow.radius = soft ? (preset.tier === 'high' ? 1.15 : 2.5) : 1;
    }
    dressObject(this.scene, preset.materials !== 'lambert');
  }

  // ---------------- particles ----------------

  _setupParticles() {
    const MAXP = 3000;
    this.pmax = MAXP;
    this.pcount = 0;
    this.pdata = new Float32Array(MAXP * 8); // x y z vx vy vz life maxlife
    const geo = new THREE.BufferGeometry();
    this.pPos = new Float32Array(MAXP * 3);
    this.pCol = new Float32Array(MAXP * 3);
    this.pSize = new Float32Array(MAXP);
    geo.setAttribute('position', new THREE.BufferAttribute(this.pPos, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('color', new THREE.BufferAttribute(this.pCol, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('size', new THREE.BufferAttribute(this.pSize, 1).setUsage(THREE.DynamicDrawUsage));

    const cnv = document.createElement('canvas');
    cnv.width = cnv.height = 64;
    const ctx = cnv.getContext('2d');
    const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.5, 'rgba(255,255,255,0.45)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(cnv);

    const mat = new THREE.ShaderMaterial({
      uniforms: { tex: { value: tex } },
      vertexShader: `
        attribute float size; varying vec3 vC;
        void main(){ vC = color; vec4 mv = modelViewMatrix * vec4(position,1.0);
          gl_PointSize = size * (180.0 / -mv.z); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `
        uniform sampler2D tex; varying vec3 vC;
        void main(){ vec4 t = texture2D(tex, gl_PointCoord); gl_FragColor = vec4(vC, 1.0) * t; }`,
      vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    });
    this.points = new THREE.Points(geo, mat);
    this.points.frustumCulled = false;
    this.scene.add(this.points);
  }

  burst(x, y, z, { count = 10, color = 0xffffff, speed = 3, life = 0.5, size = 0.5, spread = 0.4, up = 1.5 } = {}) {
    const preset = this.tacticalVisuals?.preset;
    const fxScale = (preset?.fxScale ?? 1) * (this.netMode ? 0.75 : 1);
    const cap = preset?.particles ?? this.pmax;
    count = Math.max(1, Math.ceil(count * fxScale));
    const c = new THREE.Color(color);
    for (let i = 0; i < count; i++) {
      if (this.pcount >= cap || this.pcount >= this.pmax) return;
      const j = this.pcount++;
      const o = j * 8;
      const a = Math.random() * Math.PI * 2;
      const r = Math.random() * spread;
      this.pdata[o] = x + Math.cos(a) * r;
      this.pdata[o + 1] = y + Math.random() * 0.2;
      this.pdata[o + 2] = z + Math.sin(a) * r;
      const sp = speed * (0.4 + Math.random() * 0.8);
      this.pdata[o + 3] = Math.cos(a) * sp;
      this.pdata[o + 4] = up * (0.5 + Math.random());
      this.pdata[o + 5] = Math.sin(a) * sp;
      const lf = life * (0.6 + Math.random() * 0.7);
      this.pdata[o + 6] = lf; this.pdata[o + 7] = lf;
      const k = j * 3;
      const v = 0.75 + Math.random() * 0.35;
      this.pCol[k] = c.r * v; this.pCol[k + 1] = c.g * v; this.pCol[k + 2] = c.b * v;
      this.pSize[j] = size * (0.7 + Math.random() * 0.6);
    }
  }

  // Thronefall build animation: real little coins pop out of the hero's purse
  // one by one and arc into the plot. Meshes are pooled and reused.
  _spawnPayCoins(fx, fz, tx, tz, n) {
    if (!this._payCoinGeo) {
      this._payCoinGeo = new THREE.CylinderGeometry(0.13, 0.13, 0.05, 10);
      this._payCoinMat = toyMat({ color: 0xf3c53d, emissive: 0xf3c53d, emissiveIntensity: 0.35 });
    }
    for (let i = 0; i < n; i++) {
      if (this.payCoins.length >= 48) return;
      const mesh = new THREE.Mesh(this._payCoinGeo, this._payCoinMat);
      mesh.castShadow = true;
      this.scene.add(mesh);
      this.payCoins.push({
        mesh,
        fx: fx + (Math.random() - 0.5) * 0.3, fz: fz + (Math.random() - 0.5) * 0.3,
        tx: tx + (Math.random() - 0.5) * 0.5, tz: tz + (Math.random() - 0.5) * 0.5,
        t: -i * 0.06, // stagger the purse
        dur: 0.34 + Math.random() * 0.08,
        spin: 4 + Math.random() * 6,
      });
    }
  }

  _updatePayCoins(dt) {
    if (!this.payCoins.length) return;
    for (let i = this.payCoins.length - 1; i >= 0; i--) {
      const c = this.payCoins[i];
      c.t += dt;
      if (c.t < 0) { c.mesh.visible = false; continue; }
      const p = Math.min(1, c.t / c.dur);
      c.mesh.visible = true;
      c.mesh.position.set(
        lerp(c.fx, c.tx, p),
        lerp(0.95, 0.2, p) + Math.sin(p * Math.PI) * 1.1,
        lerp(c.fz, c.tz, p),
      );
      c.mesh.rotation.x = c.t * c.spin;
      c.mesh.rotation.z = c.t * c.spin * 0.6;
      if (p >= 1) {
        this.burst(c.tx, 0.35, c.tz, { count: 2, color: 0xffe9a8, speed: 0.7, life: 0.2, size: 0.35, up: 0.8 });
        this.payTickT -= 1;
        if (this.payTickT <= 0) { this.audio.payTick(); this.payTickT = 2; }
        this.scene.remove(c.mesh);
        this.payCoins.splice(i, 1);
      }
    }
  }

  // A directed streak of particles from A to B (coin streams, tracers).
  stream(fx, fy, fz, tx, ty, tz, { count = 4, color = 0xffd75e, size = 0.4, life = 0.35 } = {}) {
    for (let i = 0; i < count; i++) {
      const t = Math.random();
      this.burst(lerp(fx, tx, t), lerp(fy, ty, t) + Math.sin(t * Math.PI) * 0.8, lerp(fz, tz, t),
        { count: 1, color, speed: 0.3, life, size, spread: 0.08, up: 0.4 });
    }
  }

  _projectileSpec(kind) {
    const specs = {
      hero: { color: 0x9fd6ff, trail: 0xe6f7ff, speed: 18, size: 0.24, tail: 0.14, arc: 0.25 },
      soldier: { color: 0xfff2b0, trail: 0xffd75e, speed: 20, size: 0.2, tail: 0.12, arc: 0.12 },
      ranger: { color: 0x9dff8a, trail: 0xd8ffd0, speed: 17, size: 0.2, tail: 0.14, arc: 0.35 },
      sniper: { color: 0xd9b7ff, trail: 0xffffff, speed: 25, size: 0.18, tail: 0.18, arc: 0.18 },
      tower: { color: 0xffd75e, trail: 0xfff2b0, speed: 18, size: 0.24, tail: 0.16, arc: 0.32 },
      outpost: { color: 0x8fd8ff, trail: 0xd8f3ff, speed: 17, size: 0.22, tail: 0.14, arc: 0.18 },
      outpostSiege: { color: 0xffd75e, trail: 0xfff2b0, speed: 14, size: 0.3, tail: 0.18, arc: 0.42 },
      ballista: { color: 0xffffff, trail: 0xffd75e, speed: 16, size: 0.34, tail: 0.22, arc: 0.55 },
      flame: { color: 0xff7a2e, trail: 0xffd75e, speed: 11, size: 0.3, tail: 0.16, arc: 0.12 },
      shotgun: { color: 0xfff2b0, trail: 0xffd75e, speed: 18, size: 0.18, tail: 0.1, arc: 0.08 },
      grenade: { color: 0xffb84d, trail: 0xd8b45e, speed: 10, size: 0.34, tail: 0.18, arc: 2.2 },
      siege_tank: { color: 0xffbc6f, trail: 0xffe4a9, speed: 20, size: 0.34, tail: 0.23, arc: 0.16 },
      gunship: { color: 0x9af4ff, trail: 0xe2fbff, speed: 27, size: 0.20, tail: 0.17, arc: 0.08 },
      anti_air: { color: 0xffbd75, trail: 0xfff3c9, speed: 21, size: 0.23, tail: 0.23, arc: 0.8 },
      strike_plane: { color: 0xff9957, trail: 0xffe4a9, speed: 20, size: 0.37, tail: 0.21, arc: 0.12 },
      spore: { color: 0xa6df77, trail: 0xddfbb1, speed: 10, size: 0.34, tail: 0.25, arc: 0.7 },
      spit: { color: 0xc9d84e, trail: 0xefff7a, speed: 9, size: 0.28, tail: 0.16, arc: 0.42 },
    };
    return specs[kind] || specs.soldier;
  }

  _shotVector(e) {
    const dx = (e.tx ?? e.x ?? e.fx) - e.fx;
    const dz = (e.tz ?? e.z ?? e.fz) - e.fz;
    const d = Math.hypot(dx, dz) || 1;
    return { sx: dx / d, sz: dz / d, rx: dz / d, rz: -dx / d };
  }

  _muzzlePoint(e, kind, extra = {}) {
    const fx = extra.fx ?? e.fx;
    const fz = extra.fz ?? e.fz;
    if (fx == null || fz == null) return { x: 0, y: extra.fy ?? e.fy ?? 0.7, z: 0 };
    const v = this._shotVector({ ...e, fx, fz, tx: extra.tx ?? e.tx, tz: extra.tz ?? e.tz });
    let side = 0, forward = 0.35, y = extra.fy ?? e.fy ?? 0.72;
    if (kind === 'tower' || kind === 'ballista' || kind === 'flame' || kind === 'outpost' || kind === 'outpostSiege') {
      forward = kind === 'ballista' ? 0.85 : 0.68;
      y = extra.fy ?? e.fy ?? 3.1;
    } else if (kind === 'spit' || kind === 'spore') {
      forward = 0.42;
      y = extra.fy ?? e.fy ?? 0.92;
    } else if (e.fromId) {
      const rec = this.unitMeshes.get(e.fromId);
      const u = rec && rec.u;
      const rig = rec?.mesh.userData.arsenal;
      if (rig?.muzzle && rec.mesh.visible) {
        if (rig.turret) rig.turret.rotation.y = Math.atan2(v.sx, v.sz) - rec.mesh.rotation.y;
        const point = rig.muzzle.getWorldPosition(new THREE.Vector3());
        return { x: point.x + fx - u.x, y: point.y, z: point.z + fz - u.z };
      }
      const muzzle = rec?.mesh.userData.rykusMuzzle || rec?.mesh.userData.tynorSerpent?.muzzle;
      if (muzzle && rec.mesh.visible) {
        const offset = muzzle.getWorldPosition(new THREE.Vector3()).sub(rec.mesh.position);
        const yaw = Math.atan2(v.sx, v.sz) - rec.mesh.rotation.y;
        const c = Math.cos(yaw), s = Math.sin(yaw);
        return { x: fx + offset.x * c + offset.z * s,
          y: this.map.groundY(fx, fz) + this._lift(u) + offset.y,
          z: fz + offset.z * c - offset.x * s };
      }
      if (u && u.hero) {
        side = u.key === 'scott' ? 0.26 : 0.3;
        forward = u.def.melee ? 0.55 : 0.58;
        y = extra.fy ?? e.fy ?? 0.92;
      } else {
        side = 0.2;
        forward = 0.48;
        y = extra.fy ?? e.fy ?? 0.74;
      }
    }
    return {
      x: fx + v.sx * forward + v.rx * side,
      y: y + (e.sourceAirHeight || 0) + this.map.groundY(fx, fz),
      z: fz + v.sz * forward + v.rz * side,
    };
  }

  _targetPoint(e, kind, extra = {}) {
    const tx = extra.tx ?? e.tx ?? e.x;
    const tz = extra.tz ?? e.tz ?? e.z;
    let y = extra.ty;
    if (y == null) {
      if (e.targetKind === 'nest') y = 1.45;
      else if (e.targetKind === 'building') y = 1.0;
      else y = kind === 'ballista' ? 0.75 : Math.max(0.52, 0.62 * (e.targetScale || 1));
    }
    return { x: tx, y: y + (e.targetAirHeight || 0) + this.map.groundY(tx, tz), z: tz };
  }

  _ensureProjectiles() {
    if (this._projCore) return;
    const max = 120;
    this._projMax = max;
    this._projCoreGeo = new THREE.SphereGeometry(1, 8, 6);
    this._projTrailGeo = new THREE.CylinderGeometry(1, 1, 1, 5);
    this._projCoreMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 1, depthWrite: false });
    this._projTrailMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.7, depthWrite: false });
    this._projCore = new THREE.InstancedMesh(this._projCoreGeo, this._projCoreMat, max);
    this._projTrail = new THREE.InstancedMesh(this._projTrailGeo, this._projTrailMat, max);
    this._projUp = new THREE.Vector3(0, 1, 0);
    this._projHead = new THREE.Vector3();
    this._projTail = new THREE.Vector3();
    this._projMid = new THREE.Vector3();
    this._projDir = new THREE.Vector3();
    this._projColor = new THREE.Color();
    this._projDummy = new THREE.Object3D();
    for (const mesh of [this._projCore, this._projTrail]) {
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.frustumCulled = false;
      mesh.count = 0;
      mesh.renderOrder = 30;
      this.scene.add(mesh);
    }
    this._projTrail.renderOrder = 29;
  }

  _spawnProjectile(e, extra = {}) {
    this._ensureProjectiles();
    const cap = this.tacticalVisuals?.preset?.projectiles ?? this._projMax;
    if (this.projectiles.length >= cap) this.projectiles.shift();
    const kind = extra.kind || e.kind || 'soldier';
    const spec = { ...this._projectileSpec(kind), ...extra };
    spec.kind = kind;
    const muzzle = this._muzzlePoint(e, kind, extra);
    const hit = this._targetPoint(e, kind, extra);
    const from = new THREE.Vector3(muzzle.x, muzzle.y, muzzle.z);
    const to = new THREE.Vector3(hit.x, hit.y, hit.z);
    const dist = Math.hypot(to.x - from.x, to.z - from.z);
    const dur = spec.dur || clamp(dist / spec.speed, 0.24, kind === 'grenade' || kind === 'ballista' ? 0.82 : 0.58);
    this.projectiles.push({ from, to, targetId:e.type==='herorelease'?e.targetId:null, targetKind:e.targetKind, sourceHero:e.type==='herorelease'?e.fromId:null, serial:e.serial, t: 0, dur, spec, impact: extra.impact || e.impact || null });
  }

  _destroyProjectile(p) {
    if (!p?.core) return;
    this.scene.remove(p.core, p.trail);
    if (p.core.material && p.core.material !== this._projCoreMat) p.core.material.dispose();
    if (p.trail?.material && p.trail.material !== this._projTrailMat) p.trail.material.dispose();
  }

  _projectilePos(p, q, out) {
    const s = clamp(q, 0, 1);
    out.set(
      lerp(p.from.x, p.to.x, s),
      lerp(p.from.y, p.to.y, s) + Math.sin(s * Math.PI) * p.spec.arc,
      lerp(p.from.z, p.to.z, s),
    );
    return out;
  }

  _updateProjectiles(dt) {
    if (!this.projectiles.length) {
      if (this._projCore && this._projCore.count) {
        this._projCore.count = 0;
        this._projTrail.count = 0;
      }
      return;
    }
    this._ensureProjectiles();
    const cap = this.tacticalVisuals?.preset?.projectiles ?? this._projMax;
    const cull = !!this.tacticalVisuals?.preset?.frustumCull && this._frustum;
    const head = this._projHead;
    const tail = this._projTail;
    const mid = this._projMid;
    const dir = this._projDir;
    const dummy = this._projDummy;
    let write = 0;
    let n = 0;
    for (let i = 0; i < this.projectiles.length; i++) {
      const p = this.projectiles[i];
      if (p.targetId != null && p.targetKind !== 'building') {
        const targets = p.targetKind === 'nest' ? this.game?.nests
          : p.targetKind === 'rival' ? this.game?.units : this.game?.zombies;
        const target = targets?.find(unit => unit.id === p.targetId);
        if (target) p.to.set(target.x, this.map.groundY(target.x, target.z) + .7, target.z);
      }
      if(p.sourceHero!=null){
        const hero=this.game?.heroes.find(h=>h.id===p.sourceHero);
        const shot=hero?.attackShots?.find(s=>s.serial===p.serial);
        p.t=shot ? p.dur-shot.t : p.dur;
      }else p.t += dt;
      const q = Math.min(1, p.t / p.dur);
      if (q >= 1) {
        this._projectileImpact(p);
        continue;
      }
      this.projectiles[write++] = p;
      if (n >= this._projMax) continue;
      this._projectilePos(p, q, head);
      if (cull && !sphereVisible(this._frustum, head.x, head.y, head.z, 0.8)) continue;
      this._projectilePos(p, q - p.spec.tail, tail);
      const fade = q > 0.82 ? (1 - q) / 0.18 : 1;
      const pulse = (1 + Math.sin(q * Math.PI * 6) * 0.12) * Math.max(0.04, fade);
      dummy.position.copy(head);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(p.spec.size * pulse);
      dummy.updateMatrix();
      this._projCore.setMatrixAt(n, dummy.matrix);
      this._projColor.setHex(p.spec.color);
      this._projCore.setColorAt(n, this._projColor);
      mid.copy(head).add(tail).multiplyScalar(0.5);
      dir.copy(head).sub(tail);
      const len = Math.max(0.04, dir.length());
      dummy.position.copy(mid);
      dummy.quaternion.setFromUnitVectors(this._projUp, dir.normalize());
      dummy.scale.set(p.spec.size * 0.24, len, p.spec.size * 0.24);
      dummy.updateMatrix();
      this._projTrail.setMatrixAt(n, dummy.matrix);
      this._projColor.setHex(p.spec.trail);
      this._projTrail.setColorAt(n, this._projColor);
      n++;
    }
    this.projectiles.length = Math.min(write, cap);
    this._projCore.count = n;
    this._projTrail.count = n;
    this._projCore.instanceMatrix.needsUpdate = true;
    this._projTrail.instanceMatrix.needsUpdate = true;
    if (this._projCore.instanceColor) this._projCore.instanceColor.needsUpdate = true;
    if (this._projTrail.instanceColor) this._projTrail.instanceColor.needsUpdate = true;
  }

  _projectileImpact(p) {
    const kind = p.impact?.kind || p.spec.kind;
    const color = p.impact?.color ?? p.spec.color;
    const x = p.to.x, y = p.to.y, z = p.to.z;
    if (p.impact?.ring !== false) {
      this._impactRing(x, z, {
        color,
        count: p.impact?.count || (kind === 'ballista' ? 18 : 12),
        radius: p.impact?.radius || (kind === 'ballista' ? 1.35 : kind === 'flame' ? 1.25 : 0.9),
        life: p.impact?.life || 0.22,
        size: p.impact?.size || p.spec.size * 1.5,
      });
    }
    this.burst(x, y, z, {
      count: p.impact?.burst || (kind === 'flame' ? 16 : kind === 'shotgun' ? 8 : 5),
      color,
      speed: p.impact?.speed || (kind === 'flame' ? 2.4 : 1.4),
      life: p.impact?.life || 0.32,
      size: p.impact?.size || p.spec.size * 1.7,
      up: p.impact?.up || 1.1,
      spread: p.impact?.spread || 0.12,
    });
  }

  _impactRing(x, z, { color = 0xffd75e, count = 14, radius = 1.1, life = 0.22, size = 0.36 } = {}) {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      this.burst(x + Math.cos(a) * radius, this.map.groundY(x, z) + 0.18, z + Math.sin(a) * radius,
        { count: 1, color, speed: 0.45, life, size, spread: 0.02, up: 0.2 });
    }
  }

  _spawnAbilityRing(x, z, { color, radius = 1, to = radius, life = 0.5, opacity = 0.8, width = 0.16, delay = 0 } = {}) {
    const cap = this.tacticalVisuals?.preset?.decals ?? 32;
    if (this.abilityFx.length >= cap) return;
    const geo = new THREE.RingGeometry(Math.max(0.05, radius - width), radius, this.tacticalVisuals?.quality === 'low' ? 28 : 64);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({
      color, transparent: true, opacity: 0, depthWrite: false,
      blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, this.map.groundY(x, z) + 0.11, z);
    this.scene.add(mesh);
    this.abilityFx.push({ mesh, t: -delay, life, from: radius, to, opacity });
  }

  // Gate fields: a slow shimmer and a scan line while shut; on opening the
  // curtain folds down into the rail in a fifth of a second and is gone.
  // Presentation only, driven by frame time.
  _updateGateAnims(dt) {
    if (!this._gateAnims?.size) return;
    for (const a of this._gateAnims) {
      const { curtain, scan } = a;
      if (!curtain.parent?.parent) { this._gateAnims.delete(a); continue; }
      a.t += dt;
      if (a.open) {
        const p = Math.min(1, a.t / 0.2);
        curtain.scale.y = 1 - p * p;
        curtain.material.opacity = 0.7 * (1 - p);
        curtain.visible = p < 1;
        if (p >= 1) this._gateAnims.delete(a);
        continue;
      }
      curtain.material.opacity = 0.62 + 0.1 * Math.sin(a.t * 5.3) + 0.04 * Math.sin(a.t * 17.1);
      const v = (a.t % 1.6) / 1.6;
      scan.position.y = 0.1 + v * a.h;
      scan.material.opacity = 0.75 * Math.sin(v * Math.PI);
    }
  }

  _updateAbilityFx(dt) {
    for (let i = this.abilityFx.length - 1; i >= 0; i--) {
      const fx = this.abilityFx[i];
      fx.t += dt;
      if (fx.t < 0) continue;
      const p = Math.min(1, fx.t / fx.life);
      const scale = (fx.from + (fx.to - fx.from) * p) / fx.from;
      fx.mesh.scale.setScalar(scale);
      fx.mesh.material.opacity = fx.opacity * Math.sin(p * Math.PI);
      if (p >= 1) {
        this.scene.remove(fx.mesh);
        fx.mesh.geometry.dispose();
        fx.mesh.material.dispose();
        this.abilityFx.splice(i, 1);
      }
    }
  }

  _updateParticles(dt) {
    let n = this.pcount;
    for (let i = 0; i < n; i++) {
      const o = i * 8;
      this.pdata[o + 6] -= dt;
      if (this.pdata[o + 6] <= 0) {
        n--;
        this.pdata.copyWithin(o, n * 8, n * 8 + 8);
        this.pCol.copyWithin(i * 3, n * 3, n * 3 + 3);
        this.pSize[i] = this.pSize[n];
        i--;
        continue;
      }
      this.pdata[o] += this.pdata[o + 3] * dt;
      this.pdata[o + 1] += this.pdata[o + 4] * dt;
      this.pdata[o + 2] += this.pdata[o + 5] * dt;
      this.pdata[o + 4] -= 6 * dt; // gravity
      if (this.pdata[o + 1] < 0.02) { this.pdata[o + 1] = 0.02; this.pdata[o + 4] *= -0.3; }
      const k = i * 3;
      this.pPos[k] = this.pdata[o];
      this.pPos[k + 1] = this.pdata[o + 1];
      this.pPos[k + 2] = this.pdata[o + 2];
    }
    this.pcount = n;
    this.points.geometry.setDrawRange(0, n);
    this.points.geometry.attributes.position.needsUpdate = true;
    this.points.geometry.attributes.color.needsUpdate = true;
    this.points.geometry.attributes.size.needsUpdate = true;
  }

  // ---------------- zombies (instanced) ----------------

  // Load GLB art once; when the toy kit lands, hand it to the map props and
  // rebuild the horde pools on kit geometry. Presentation only.
  // `heroes` names the marine heroes the caller needs in place before it
  // goes on: a siege's fielded heroes at deployment. Other marine heroes load when a mesh first asks for them.
  _loadArt(options = {}) {
    // Seeded kit marines for colony troops (default on; ?marines=0 opts out).
    // The kit loads alongside the art so the first troops already use it.
    const marineKit = MARINE_FLAGS.units ? loadMarineKit().catch(() => false) : null;
    const quality = () => this.tacticalVisuals?.choice || 'auto';
    if (!this._artLoading) {
      const marineHeroQuality = quality();
      this._marineHeroLod = marineHeroUsesLod(marineHeroQuality);
      this._artLoading = loadAssets({ marineHeroQuality, heroes: options.heroes }).then(() => marineKit).then(() => {
        this.assetsLoaded = true;
        this._appearanceRevision=(this._appearanceRevision||0)+1;
        setMapKit(kitGeometry);
        const choiceNow = this.tacticalVisuals?.choice || 'auto';
        if (marineHeroUsesLod(choiceNow) !== this._marineHeroLod) this._syncMarineHeroDetail();
        if (hasKit('enemy_walker') && this.horde) {
          this.horde.dispose();
          this.horde = new HordeArt(this.scene, ZMAX, kitGeometry);
          this._applyShadowBudget();
          this._applyPresentation();
        }
      });
      return this._artLoading;
    }
    const heroes = (options.heroes || []).filter((n) => !marineHeroLoaded(n));
    if (!heroes.length) return this._artLoading;
    return Promise.all([this._artLoading, ...heroes.map((n) => loadMarineHero(n, quality()))]).then(() => this._artLoading);
  }

  // A marine hero GLB the screen wants but does not have yet (a character
  // picked after boot, a preview). The kit stand-in shows meanwhile; the
  // appearance revision re-resolves the title stage and previews when it lands.
  _requestHeroModel(name) {
    if (!MARINE_FLAGS.heroes || marineHeroLoaded(name) || this._heroModelRequests?.has(name)) return;
    (this._heroModelRequests = this._heroModelRequests || new Set()).add(name);
    loadMarineHero(name, this.tacticalVisuals?.choice || 'auto').then((ok) => {
      if (ok) this._appearanceRevision = (this._appearanceRevision || 0) + 1;
    });
  }

  // Low uses the hero LOD file. Medium, High, and Auto keep the full GLB.
  // Reloads are chained so a quick toggle cannot finish out of order.
  _syncMarineHeroDetail() {
    if (!MARINE_FLAGS.heroes || !this.assetsLoaded) return;
    const choice = this.tacticalVisuals?.choice || 'auto';
    const low = marineHeroUsesLod(choice);
    if (low === this._marineHeroLod) return;
    this._marineHeroLod = low;
    const generation = (this._marineHeroGeneration = (this._marineHeroGeneration || 0) + 1);
    const apply = () => reloadMarineHeroes(choice).then(() => {
      if (generation !== this._marineHeroGeneration) return;
      this._dropMarineHeroLodMeshes();
      this._appearanceRevision=(this._appearanceRevision||0)+1;
    }).finally(() => {
      // Clones shared the retired template's albedo and normal map. Free both
      // only after those meshes are gone. A superseded reload leaves the
      // batch for the reload that actually drops the meshes.
      if (generation === this._marineHeroGeneration) releaseRetiredHeroTextures();
    });
    this._marineHeroJob = Promise.resolve(this._marineHeroJob).then(apply, apply);
  }

  _dropMarineHeroLodMeshes() {
    if (!this.unitMeshes) return;
    for (const [id, rec] of this.unitMeshes) {
      if (!rec.u?.hero || !marineHeroHasLod(rec.u.key)) continue;
      this.scene.remove(rec.mesh);
      this._disposeObject3D(rec.mesh);
      this.unitMeshes.delete(id);
    }
  }

  _setupZombieMeshes() {
    // Per-type authored silhouettes, instanced — see horde-art.js. The menu
    // vignette writes into the same pools, so the menu horde IS the game's.
    this.horde = new HordeArt(this.scene, ZMAX, kitGeometry);
    if (!this.impostors) this.impostors = new UnitImpostors(this.scene, ZMAX);
    this._zdummy = new THREE.Object3D();
    this._zcolor = new THREE.Color();
    this._applyShadowBudget();
    this._applyPresentation();
  }

  _applyShadowBudget() {
    const preset = this.tacticalVisuals?.preset;
    if (!preset) return;
    if (this.horde) {
      for (const set of Object.values(this.horde.sets)) {
        set.body.castShadow = !!preset.hordeShadows;
        set.arms.castShadow = !!preset.hordeShadows;
        if (set.otherWing) set.otherWing.castShadow = !!preset.hordeShadows;
        set.eyes.castShadow = false;
      }
    }
    if (this.coinMesh) this.coinMesh.castShadow = !!preset.coinShadows;
    if (this.corpseMesh) this.corpseMesh.castShadow = !!preset.corpseShadows;
  }

  _rememberCulledProps(root) {
    this._culledProps = [];
    root?.traverse((node) => {
      if (node.isInstancedMesh && node.count > 24) {
        rememberInstances(node);
        this._culledProps.push(node);
      }
    });
  }

  _cullProps() {
    const props = this._culledProps;
    if (!props?.length || !this._frustum) return;
    const preset = this.tacticalVisuals?.preset;
    const maxDistance = preset?.foliageDistance || 0;
    const pad = preset?.shadows ? 8 : 0;
    for (const mesh of props) {
      if (mesh.userData.keptShadow == null) mesh.userData.keptShadow = mesh.castShadow;
      mesh.castShadow = !!preset?.shadows && !!mesh.userData.keptShadow && (preset.hordeShadows || !maxDistance);
      cullInstances(mesh, this._frustum, {
        maxDistance, focusX: this.focus.x, focusZ: this.focus.z, pad,
      });
    }
  }

  _beginCull() {
    if (this.camera && this._frustum) cameraFrustum(this.camera, this._frustum);
    this._cullProps();
  }

  _updateZombieMeshes(t, dt = 0) {
    if (this._presentHold) return;
    const g = this.game;
    const n = Math.min(g.zombies.length, ZMAX);
    const c = this._zcolor;
    if (g.conquest && !this.horde.sets.post_walker) {
      this.horde.install(watchmen, 8);
      this._applyShadowBudget();
    }
    this.horde.begin();
    const vision=fogVisionSources(g);
    const preset = this.tacticalVisuals?.preset;
    const lod = preset?.impostorDistance || 0;
    const cull = !!preset?.frustumCull && this._frustum;
    for (let i = 0; i < n; i++) {
      const zb = g.zombies[i];
      if(!visibleInFog(vision,zb.x,zb.z))continue;
      // A surge bug stands on its pile or rides its climb; one latched on a
      // ladder clings to the wall face, on the bug below it.
      const rung = zb.swarm ? ladderPose(g, zb) : null;
      const px = rung ? rung.x + Math.sin(t * 3 + zb.phase) * 0.035 : zb.x, pz = rung ? rung.z : zb.z;
      const ground = this.map.groundY(px, pz) + (zb.swarm ? swarmY(g, zb) : 0);
      const s0 = zb.def.scale || 1;
      const air = arsenalHeight(zb);
      if (cull && !sphereVisible(this._frustum, px, ground + air + 0.8, pz, 1.5 * s0)) continue;
      const dx = px - this.focus.x;
      const dz = pz - this.focus.z;
      if (!g.conquest && this._impostorOpen && lod > 0 && !combatSilhouette(zb, this.myHero()) && (dx * dx + dz * dz) > lod * lod) {
        const yaw = rung ? rung.yaw : Math.atan2(zb.dirX, zb.dirZ);
        this.impostors.write(px, ground + air, pz, yaw, s0, s0, s0, zb.def.color || 0x9aa87a, zb.type);
        continue;
      }
      const windup = zb.windup?.duration > 0
        ? clamp(1 - zb.windup.t / zb.windup.duration, 0, 1) : 0;
      const dive = zb.windup?.kind === 'dive' ? windup * 1.5 : 0;
      const emergence = zb.windup?.kind === 'ambush' ? Math.sin(Math.PI * windup) * -0.24 : 0;
      const bob = ground + air - dive + emergence
        + Math.sin(t * 7 + zb.phase) * (air ? 0.16 : 0.05);
      const yaw = rung ? rung.yaw : Math.atan2(zb.dirX, zb.dirZ);
      // Hit pulse: a fast, meaty squash on damage.
      const pulse = zb.hitFlash > 0 ? 1 + zb.hitFlash * 1.4 : 1;
      const s = zb.def.scale;
      let lunge = 0;
      const attack = this.zombieAttacks.get(zb.id);
      if (attack) {
        attack.t -= dt;
        if (attack.t <= 0) this.zombieAttacks.delete(zb.id);
        else lunge = Math.sin((1 - attack.t / attack.dur) * Math.PI) * 0.42;
      }
      const ax = attack ? attack.tx - zb.x : Math.sin(yaw);
      const az = attack ? attack.tz - zb.z : Math.cos(yaw);
      const ad = Math.hypot(ax, az) || 1;
      // Tint over the baked palette: white at rest, flushed in the lunge,
      // washed on the hit, doused blue under a hero's aura.
      if (lunge > 0.01) c.setRGB(1.7, 0.65, 0.55);
      else if (zb.hitFlash > 0) c.setRGB(1.6, 1.2, 1.2);
      else if (zb.auraSources && zb.auraSources.length) c.setHex(0x9fd6ff);
      else if (zb.boss) c.setHex(zb.def.color).multiplyScalar(1.5); // champion wears its own color
      else c.setRGB(1.12, 0.78, 0.72);
      // Eyes: hunting dead burn red, idle wanderers smoulder amber.
      const eyeHex = zb.auraSources && zb.auraSources.length ? 0x7fd6ff : zb.state === 2 ? 0xff4636 : 0xd8973a;
      if (g.conquest && this.horde.sets['post_' + zb.type]) {
        const quiet = this.motionPreference.matches;
        const hover = zb.type === 'spitter';
        const amount = quiet ? lunge * .22 : lunge;
        const breathe = quiet ? 0 : Math.sin(t * (hover ? 3 : 6) + zb.phase);
        if (!zb.hitFlash && !zb.auraSources?.length && !lunge) c.setRGB(1,1,1);
        this.horde.write('post_' + zb.type, px + ax / ad * amount,
          ground + (hover ? .19 + .083 * breathe : .017 * breathe), pz + az / ad * amount,
          .04 + amount * .61, yaw, breathe * .035, s * pulse, s * (2 - pulse), s * pulse,
          quiet ? 0 : t, zb.phase, amount, c,
          zb.auraSources?.length ? 0x99e7ff : lunge ? 0xff451c : 0xffdd66, windup);
        continue;
      }
      // Climbing: nose up the pile and the wall face, nose down over the
      // deck. A bug pressing high on a heap rears against the wall.
      let climbPitch = 0;
      if (zb.climb) climbPitch = zb.climb.t < 0.6 ? -1.05 : 0.75;
      else if (rung) climbPitch = -1.3 + Math.sin(t * 4 + zb.phase) * 0.08; // flat to the face
      else if (zb.fall) climbPitch = 2.6 * (1 - zb.fall.t);                 // tumbling off
      else if (zb.swarm && zb.pressK != null) climbPitch = -Math.min(0.6, (ground - this.map.groundY(zb.x, zb.z)) * 0.45);
      this.horde.write(
        zb.boss ? 'brute' : zb.type, // bosses ride the hulk silhouette
        px + (ax / ad) * lunge, bob, pz + (az / ad) * lunge,
        (climbPitch || ((zb.state === 2 ? 0.22 : 0.05) + lunge * 0.8 + dive * 0.27
          - (zb.windup?.kind === 'breach' ? windup * 0.23 : 0))), yaw, Math.sin(t * 5 + zb.phase) * 0.06,
        s * (pulse + lunge * 0.25), s * (2 - pulse - lunge * 0.2), s * (pulse + lunge * 0.25),
        t, zb.phase, lunge, c, eyeHex, windup,
      );
    }
    this.horde.commit();
    this._updateSwarmPiles();
  }

  // The dead at the wall foot: a chitin mound leaning on the outer face of
  // each piled wall tile, its height the pile's dead, strewn with carcasses
  // (one per body, up to 18). Positions hash from the tile, so heaps hold
  // still from frame to frame.
  _updateSwarmPiles() {
    const g = this.game, piles = g.piles;
    if (!piles?.size && !this.moundMesh) return;
    const MAXP = 96, PER = 18;
    if (!this.moundMesh) {
      const mat = toyMat({ color: 0xffffff, vertexColors: true });
      this.moundMesh = new THREE.InstancedMesh(buildMoundGeometry(), mat, MAXP);
      this.carcassMesh = new THREE.InstancedMesh(buildSkitterCorpseGeometry(), mat, MAXP * PER);
      for (const m of [this.moundMesh, this.carcassMesh]) {
        m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        m.castShadow = true; m.receiveShadow = true;
        m.frustumCulled = false; m.count = 0;
        this.scene.add(m);
      }
      this._pileDummy = new THREE.Object3D();
    }
    const d = this._pileDummy, N = this.map.size;
    const hx = g.hq?.cx ?? N / 2, hz = g.hq?.cz ?? N / 2;
    const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
    let mi = 0, ci = 0;
    for (const [k, dead] of piles || []) {
      if (mi >= MAXP || dead < 0.05) continue;
      const tx = k % N, tz = (k / N) | 0;
      const vx = tx + 0.5 - hx, vz = tz + 0.5 - hz;
      // Outward from the hold, along the wall's facing axis.
      const [nx, nz] = Math.abs(vx) >= Math.abs(vz) ? [Math.sign(vx), 0] : [0, Math.sign(vz)];
      const fx = tx + 0.5 + nx * 0.5, fz = tz + 0.5 + nz * 0.5;   // the wall face
      const y0 = this.map.groundY(fx + nx * 0.6, fz + nz * 0.6);
      const yaw = Math.atan2(nx, nz);
      const reach = 0.6 + dead * 0.55;                             // how far the heap spills out
      d.position.set(fx + nx * reach * 0.35, y0 - 0.08, fz + nz * reach * 0.35);
      d.rotation.set(0, yaw, 0);
      d.scale.set(1.25, Math.max(0.15, dead * 0.95), reach);
      d.updateMatrix();
      this.moundMesh.setMatrixAt(mi++, d.matrix);
      const bodies = Math.min(PER, Math.round(dead / 0.14));
      for (let i = 0; i < bodies && ci < MAXP * PER; i++) {
        const u = hash(k, i * 3 + 1), v = hash(k, i * 3 + 2), w = hash(k, i * 3 + 3);
        const out = 0.1 + u * reach * 1.1, side = (v - 0.5) * 1.3;
        const surf = Math.max(0, dead * (1 - out / (reach * 1.25)));
        d.position.set(fx + nx * out + nz * side, y0 + surf * 0.9 - 0.04, fz + nz * out + nx * side);
        d.rotation.set((w - 0.5) * 0.9, w * Math.PI * 2, (u - 0.5) * 0.9 + (i % 3 === 0 ? Math.PI : 0));
        d.scale.setScalar(0.8 + v * 0.25);
        d.updateMatrix();
        this.carcassMesh.setMatrixAt(ci++, d.matrix);
      }
    }
    this.moundMesh.count = mi; this.carcassMesh.count = ci;
    this.moundMesh.instanceMatrix.needsUpdate = true;
    this.carcassMesh.instanceMatrix.needsUpdate = true;
  }

  // ---------------- coins ----------------

  _setupCoins() {
    const MAXC = 400;
    const geo = new THREE.CylinderGeometry(0.22, 0.22, 0.07, 12);
    const mat = toyMat({ color: 0xf5c542, emissive: 0xc79a1e, emissiveIntensity: 0.55 });
    this.coinMesh = new THREE.InstancedMesh(geo, mat, MAXC);
    this.coinMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.coinMesh.castShadow = true;
    this.coinMesh.frustumCulled = false;
    this.coinMesh.count = 0;
    this.scene.add(this.coinMesh);
    this.coinBorn = new Map(); // coin id -> spawn time (for the pop-out bounce)
  }

  _updateCoins(t) {
    const g = this.game;
    const d = this._zdummy;
    let i = 0;
    const occupied = new Set();
    for (const cn of g.coins) {
      const cell = `${Math.floor(cn.x * 2)},${Math.floor(cn.z * 2)}`;
      if (occupied.has(cell)) continue;
      occupied.add(cell);
      if (i >= 400) break;
      if (!this.coinBorn.has(cn.id)) this.coinBorn.set(cn.id, t);
      const age = t - this.coinBorn.get(cn.id);
      // Pop out of the building with a little bounce, then hover and spin.
      const bounce = age < 0.5 ? Math.abs(Math.sin(age * Math.PI * 2)) * (0.5 - age) * 2.2 : 0;
      const big = cn.v >= 4 ? 1.5 : 1;
      d.position.set(cn.x, this.map.groundY(cn.x, cn.z) + 0.32 + bounce + Math.sin(t * 2.5 + cn.id) * 0.07, cn.z);
      d.rotation.set(Math.PI / 2 + 0.35, 0, t * 2.2 + cn.id);
      d.scale.setScalar(big);
      d.updateMatrix();
      this.coinMesh.setMatrixAt(i, d.matrix);
      i++;
    }
    if (this.coinBorn.size > 600) {
      const live = new Set(g.coins.map((cn) => cn.id));
      for (const id of this.coinBorn.keys()) if (!live.has(id)) this.coinBorn.delete(id);
    }
    this.coinMesh.count = i;
    this.coinMesh.instanceMatrix.needsUpdate = true;
  }

  // ---------------- corpse physics ----------------
  // Cheap ballistic ragdolls: killed zombies get launched away from the
  // damage source, tumble through the air, bounce, and sink into the mud.

  _setupCorpses() {
    const MAXC = 600;
    // Toy-style kill pop: every dead drone shatters into a handful of crystal
    // shards that bounce and shrink away. No bodies, no gore.
    const geo = buildShardGeometry();
    this.corpseMesh = new THREE.InstancedMesh(geo, toyMat({ color: 0xffffff, vertexColors: true }), MAXC);
    this.corpseMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.corpseMesh.castShadow = true;
    this.corpseMesh.frustumCulled = false;
    this.corpseMesh.count = 0;
    this.scene.add(this.corpseMesh);
    this.corpses = [];
  }

  spawnCorpse(e) {
    const f = e.force || 1;
    const n = e.big ? 7 : 4;
    const gy = this.map.groundY(e.x, e.z);
    for (let k = 0; k < n; k++) {
      const cap = this.tacticalVisuals?.preset?.corpses ?? 600;
      if (this.corpses.length >= cap) this.corpses.shift();
      const a = (k / n) * Math.PI * 2 + Math.random() * 0.8;
      const sp = (1.6 + Math.random() * 1.8) * (0.7 + 0.3 * f);
      this.corpses.push({
        x: e.x, y: gy + 0.5 + Math.random() * 0.3, z: e.z, gy,
        vx: Math.cos(a) * sp + (e.dx || 0) * 1.5 * f, vy: 3 + Math.random() * 2.5,
        vz: Math.sin(a) * sp + (e.dz || 0) * 1.5 * f,
        rx: Math.random() * Math.PI * 2, ry: Math.random() * Math.PI * 2, rz: 0,
        wx: (Math.random() - 0.5) * 16, wy: (Math.random() - 0.5) * 12,
        life: 0.8 + Math.random() * 0.5, max: 1.3,
        scale: (e.big ? 1.6 : 1) * (0.7 + Math.random() * 0.6),
        color: e.big ? 0xc8a6ff : k % 2 ? 0xb9a2f0 : 0x9fe8ff,
      });
    }
  }

  _updateCorpses(dt) {
    const d = this._zdummy, c = this._zcolor;
    let i = 0;
    for (const p of this.corpses) {
      p.life -= dt;
      if (p.life <= 0) continue;
      const floor = (p.gy || 0) + 0.16;
      if (p.y > floor || Math.abs(p.vy) > 0.5) {
        p.vy -= 22 * dt;
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        p.rx += p.wx * dt; p.ry += p.wy * dt;
        if (p.y < floor) { p.y = floor; p.vy *= -0.35; p.vx *= 0.55; p.vz *= 0.55; p.wx *= 0.4; }
      }
      d.position.set(p.x, p.y, p.z);
      d.rotation.set(p.rx, p.ry, p.rz);
      d.scale.setScalar(p.scale * Math.min(1, p.life / 0.4)); // shrink away
      d.updateMatrix();
      this.corpseMesh.setMatrixAt(i, d.matrix);
      c.setHex(p.color);
      this.corpseMesh.setColorAt(i, c);
      i++;
    }
    this.corpses = this.corpses.filter((p) => p.life > 0);
    this.corpseMesh.count = i;
    this.corpseMesh.instanceMatrix.needsUpdate = true;
    if (this.corpseMesh.instanceColor) this.corpseMesh.instanceColor.needsUpdate = true;
  }

  // ---------------- health bars ----------------

  _setupBars() {
    const MAXB = 300;
    const bgGeo = new THREE.PlaneGeometry(1, 0.12);
    const fgGeo = new THREE.PlaneGeometry(1, 0.12);
    fgGeo.translate(0.5, 0, 0); // scale from the left edge
    this.barBg = new THREE.InstancedMesh(bgGeo, new THREE.MeshBasicMaterial({ color: 0x1a1a22, depthWrite: false }), MAXB);
    this.barFg = new THREE.InstancedMesh(fgGeo, new THREE.MeshBasicMaterial({ depthWrite: false }), MAXB);
    for (const m of [this.barBg, this.barFg]) {
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      m.frustumCulled = false;
      m.renderOrder = 10;
      m.count = 0;
      this.scene.add(m);
    }
  }

  _updateBars() {
    const g = this.game;
    const d = this._zdummy, c = this._zcolor;
    let i = 0;
    const MAXB = 300;
    const q = this.camera.quaternion;

    const add = (x, y, z, frac, w, thickness = 1, structure = false) => {
      if (i >= MAXB) return;
      d.position.set(x, y, z);
      d.quaternion.copy(q);
      d.scale.set(w + (structure ? w * .06 : 0), thickness * (structure ? 1.5 : 1), 1);
      d.updateMatrix();
      this.barBg.setMatrixAt(i, d.matrix);
      const left = (this._barLeft || (this._barLeft = new THREE.Vector3())).set(-w / 2, 0, 0).applyQuaternion(q);
      d.position.set(x + left.x, y + left.y + 0.001, z + left.z);
      d.scale.set(Math.max(0.01, w * frac), thickness, 1);
      d.updateMatrix();
      this.barFg.setMatrixAt(i, d.matrix);
      if (structure) c.setHex(frac <= .3 ? 0xff4545 : frac <= .6 ? 0xffbf47 : 0x65e3aa);
      else c.setHSL(lerp(0, 0.33, frac), 0.9, 0.45);
      this.barFg.setColorAt(i, c);
      i++;
    };

    const gy = (x, z) => this.map.groundY(x, z);
    // World-space bars retain a readable pixel size at normal play zoom.
    // Wall arcs show their weakest damaged section, not dozens of overlapping
    // bars or an average that hides the section about to fall.
    const vision=fogVisionSources(g);
    const damaged = g.buildings.filter(b=>b.alive && b.hp < b.maxHp - .5 && (!vision||!rivalInView(g,b)||visibleInFog(vision,b.cx,b.cz)));
    const wallWorst = new Map();
    for(const b of damaged)if(b.kind==='wall') {
      const prior=wallWorst.get(b.plotId);
      if(!prior || b.hp/b.maxHp < prior.hp/prior.maxHp)wallWorst.set(b.plotId,b);
    }
    const heightPx = damaged.length ? Math.max(1,this.renderer.getSize(_barViewport).y) : 1;
    for (const b of damaged) {
      if(b.kind==='wall' && wallWorst.get(b.plotId)!==b)continue;
      const height=this.buildingMeshes.get(b.id)?.healthHeight ?? this._buildingHeight(b.kind);
      const y=gy(b.cx,b.cz)+height+.6;
      const distance=this.camera.position.distanceTo((this._barPoint||(this._barPoint=new THREE.Vector3())).set(b.cx,y,b.cz));
      const pixel=2*Math.tan(this.camera.fov*Math.PI/360)*distance/heightPx;
      add(b.cx,y,b.cz,b.hp/b.maxHp,Math.max(1.6,48*pixel),Math.max(1.5,(b.hp/b.maxHp<=.3?7:5)*pixel/.12),true);
    }
    for (const n of g.nests) {
      if (n.alive && n.hp < n.maxHp && visibleInFog(vision,n.x,n.z)) add(n.x, gy(n.x, n.z) + 2.6, n.z, n.hp / n.maxHp, 2.2);
    }
    for (const u of g.units) {
      if (g.conquest && u.hero) continue;
      if (u.hp < u.maxHp && !hiddenByWeave(g,u) && (!rivalInView(g, u) || visibleInFog(vision, u.x, u.z))) {
        add(u.x, gy(u.x, u.z) + this._lift(u) + arsenalHeight(u) + 1.45, u.z, Math.max(0, u.hp / u.maxHp), 0.8);
      }
    }
    for (const zb of g.zombies) {
      if (zb.type === 'brute' && zb.hp < zb.maxHp && visibleInFog(vision,zb.x,zb.z)) { add(zb.x, gy(zb.x, zb.z) + 2.1, zb.z, zb.hp / zb.maxHp, 1.1); if (i >= MAXB) break; }
    }
    this.barBg.count = this.barFg.count = i;
    this.barBg.instanceMatrix.needsUpdate = true;
    this.barFg.instanceMatrix.needsUpdate = true;
    if (this.barFg.instanceColor) this.barFg.instanceColor.needsUpdate = true;
  }

  _buildingHeight(kind) {
    return { hq: 4.2, mill: 3.4, tower: 3.2, camp_militia: 2.2, camp_ranger: 2.2, camp_sniper: 2.2,
      outpost: 3.1, workshop: 2.8, hero_forge: 3.4, wall: 1.2, motor_pool: 2.4, airfield: 2, kiln: 2.6 }[kind] || 2.0;
  }

  // ---------------- plot foundations ----------------

  _makeLabelSprite(text, sub = '', textLabel = false) {
    const wide = String(sub || '').length > 10 || (textLabel && text.length > 10);
    const fitted = fittedLabel(sub || '', wide ? 496 : 240);
    const cnv = document.createElement('canvas');
    cnv.width = wide ? 512 : 256;
    cnv.height = 128;
    const ctx = cnv.getContext('2d');
    ctx.textAlign = 'center';
    if (textLabel) {
      const title = fittedLabel(text, cnv.width - 32);
      ctx.font = `700 ${Math.min(36, title.size)}px system-ui, sans-serif`;
      ctx.strokeStyle = '#111d2a';
      ctx.fillStyle = '#e4edf4';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 7;
      ctx.strokeText(text, cnv.width / 2, 66);
      ctx.fillText(text, cnv.width / 2, 66);
    } else {
      ctx.font = '64px serif';
      ctx.fillText(text, cnv.width / 2, 62);
    }
    if (sub) {
      ctx.font = `bold ${fitted.size}px system-ui, sans-serif`;
      ctx.fillStyle = '#ffd75e';
      ctx.strokeStyle = 'rgba(0,0,0,0.8)';
      ctx.lineWidth = 6;
      ctx.strokeText(sub, cnv.width / 2, 108);
      ctx.fillText(sub, cnv.width / 2, 108);
    }
    const tex = new THREE.CanvasTexture(cnv);
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
    const sp = new THREE.Sprite(mat);
    sp.scale.set(wide ? 4.6 : 2.4, 1.2, 1);
    return sp;
  }

  _plotRole(plot, nt, compact = false) {
    if (!nt || nt.branch) return compact ? 'choose' : 'Choose its final upgrade.';
    const def = nt.def;
    const kind = PLOT_KINDS[plot.kind];
    const roles = [];
    if (kind.unit) {
      const u = UNITS[kind.unit];
      const count = def.count || 0;
      roles.push(compact
        ? `${count} ${u.icon}/${def.every}s`
        : `Musters ${count} ${u.name}${count === 1 ? '' : 's'} every ${def.every}s, forever.`);
    }
    if (def.dmg) {
      const splash = def.splash ? ' splash' : '';
      roles.push(compact ? `${def.dmg} dmg` : `${def.dmg} damage${splash}, ${def.range} tile range.`);
    }
    if (def.income && this.game?.economy.income === 0) {
      roles.push(compact ? 'No income' : 'Buildings earn no gold here.');
    } else if (def.income) {
      const perMinute = def.income / SIEGE.incomePeriod * 60 * (this.game?.economy.income || 1) * (1 + (this.game?.relicMods.income || 0));
      const current = this.game?.buildings.find(b => b.plotId === plot.id && b.alive);
      const currentRate = (current?.def.income || 0) / SIEGE.incomePeriod * 60 * (this.game?.economy.income || 1) * (1 + (this.game?.relicMods.income || 0));
      roles.push(compact ? `+${perMinute.toFixed(1)} gold/min` : currentRate > 0
        ? `Income ${currentRate.toFixed(1)} → ${perMinute.toFixed(1)} gold/min.`
        : `Produces ${perMinute.toFixed(1)} gold/min automatically.`);
    }
    if (def.repairRate) roles.push(compact ? `${def.repairRate}/s repair` : `Automatically repairs ${def.repairRate} HP/s within ${def.repairRadius} tiles.`);
    if (def.heroDmg) roles.push(compact ? `heroes +${Math.round(def.heroDmg * 100)}% dmg` : `All heroes gain +${Math.round(def.heroDmg * 100)}% damage, +${def.heroHp} HP, and ${Math.round(def.heroCdr * 100)}% cooldown reduction.`);
    if (roles.length) return roles.join(compact ? ' · ' : ' ');
    if (def.zap) return compact ? 'zap wall' : `Damages and slows enemies that chew it.`;
    if (plot.kind === 'wall') return compact ? `${def.hp} HP` : `${def.hp} HP barrier. Blocks and buys time.`;
    return compact ? `${def.hp} HP` : `${def.hp} HP structure.`;
  }

  _makePipSprite() {
    const cnv = document.createElement('canvas');
    cnv.width = 256; cnv.height = 96;
    const tex = new THREE.CanvasTexture(cnv);
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
    sprite.scale.set(3.0, 1.125, 1);
    return { sprite, ctx: cnv.getContext('2d'), tex, key: -1 };
  }

  // Draw `total` coin slots, `filled` of them paid — gold discs vs open rings.
  _drawPips(pips, total, filled) {
    const key = total * 100 + filled;
    if (pips.key === key) return;
    pips.key = key;
    const ctx = pips.ctx;
    ctx.clearRect(0, 0, 256, 96);
    const perRow = Math.min(total, 6);
    const rows = Math.ceil(total / perRow);
    for (let i = 0; i < total; i++) {
      const row = (i / perRow) | 0;
      const inRow = row === rows - 1 ? total - perRow * row : perRow;
      const cx = 128 - (inRow * 36) / 2 + 18 + (i - row * perRow) * 36;
      const cy = 30 + row * 38 - (rows - 1) * 10;
      ctx.beginPath();
      ctx.arc(cx, cy, 13, 0, Math.PI * 2);
      if (i < filled) {
        ctx.fillStyle = '#f5c542';
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#8a6a1e';
      } else {
        ctx.fillStyle = 'rgba(10,14,30,0.3)';
        ctx.fill();
        ctx.lineWidth = 3.5;
        ctx.strokeStyle = 'rgba(255,255,255,0.92)';
      }
      ctx.stroke();
    }
    pips.tex.needsUpdate = true;
  }

  // The build pad: a glowing hex plate on the exact spot a piece will rise
  // (fixed posts, Thronefall-style). An unlit cyan rim + faint fill reads at
  // any zoom, and a small holo-gem floats above it. Cost + icon ride a tag
  // sprite (see _syncPlots), so every free spot says what goes there and
  // what it costs without opening a menu.
  _makeBeacon(x, z, r = 1.15, role = 'defense') {
    const grp = new THREE.Group();
    if (!this._padMats) {
      this._padMats = {
        rim: new THREE.MeshBasicMaterial({ color: 0x8ff3ff, transparent: true, opacity: 0.9, depthWrite: false }),
        fill: new THREE.MeshBasicMaterial({ color: 0x8ff3ff, transparent: true, opacity: 0.16, depthWrite: false }),
        plate: toyMat({ color: 0x5d6b80 }),
        gem: new THREE.MeshBasicMaterial({ color: 0xbff8ff }),
      };
    }
    this._rolePadMats ||= {};
    const colors = { economy: 0xe0be68, army: 0x83c6eb, defense: 0xe3997b, support: 0xb8a4e5, armor: 0xe7ac61, air: 0x8ff3ff };
    const m = this._rolePadMats[role] ||= Object.fromEntries(Object.entries(this._padMats).map(([key,mat])=>{
      const copy=mat.clone(); if(key!=='plate')copy.color.setHex(colors[role]); return [key,copy];
    }));
    const segments = { economy: 4, army: 3, defense: 6, support: 8, armor: 4, air: 12 }[role];
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.98, r * 1.04, 0.08, segments), m.plate);
    plate.position.set(x, 0.04, z);
    plate.rotation.y = Math.PI / 6;
    plate.receiveShadow = true;
    grp.add(plate);
    const fillGeo = new THREE.CircleGeometry(r * 0.86, segments);
    fillGeo.rotateX(-Math.PI / 2);
    const fill = new THREE.Mesh(fillGeo, m.fill);
    fill.position.set(x, 0.09, z);
    fill.rotation.y = Math.PI / 6;
    fill.userData.noOutline = true;
    grp.add(fill);
    const rimGeo = new THREE.RingGeometry(r * 0.86, r * 0.98, segments);
    rimGeo.rotateX(-Math.PI / 2);
    const rim = new THREE.Mesh(rimGeo, m.rim);
    rim.position.set(x, 0.095, z);
    rim.rotation.y = Math.PI / 6;
    rim.userData.noOutline = true;
    grp.add(rim);
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(Math.min(0.2, r * 0.22), 0), m.gem);
    gem.position.set(x, 0.75, z);
    grp.add(gem);
    grp.userData.gem = gem;
    grp.userData.rim = rim;
    return grp;
  }

  _makePlotGroup(plot) {
    const g = new THREE.Group();
    const kind = PLOT_KINDS[plot.kind];
    const anchor = plot.anchor || plot.gate;
    const [mx, mz] = plot.kind === 'wall' && anchor ? [anchor[0] + 0.5, anchor[1] + 0.5] : [plot.cx, plot.cz];
    const padR = plot.kind === 'wall' ? 0.5 : plot.kind === 'hq' ? 2.3 : 1.2;
    const role = plotPresentationRole(plot.kind);
    const beacon = this._makeBeacon(mx, mz, padR, role);
    g.add(beacon);
    g.userData.beacon = beacon;
    const label = this._makeLabelSprite(kind.icon, '');
    label.position.set(mx, 2.1, mz);
    g.add(label);
    g.userData.label = label;
    g.userData.labelPos = [mx, mz];

    // Ghost preview: a translucent night-blue silhouette of the building that
    // WILL rise here — you see what you're paying for (Thronefall's trick).
    if (plot.kind !== 'wall' && plot.kind !== 'hq') {
      const preview = {
        kind: plot.kind, branch: null, plotTier: 1, gate: false,
        size: plot.size, x: plot.x, z: plot.z, cx: plot.cx, cz: plot.cz, id: 0,
        plotId: plot.kind === 'motor_pool' || plot.kind === 'airfield' ? plot.id : undefined,
      };
      const ghost = this._makeBuildingMesh(preview);
      if (!this._ghostMat) {
        // Unlit night-blue: reads as a shadow of the future, never as stone.
        this._ghostMat = new THREE.MeshBasicMaterial({ color: 0x1c2438, transparent: true, opacity: 0.45, depthWrite: false });
      }
      ghost.traverse((o) => { if (o.isMesh) { o.material = this._ghostMat; o.castShadow = false; o.receiveShadow = false; } });
      ghost.position.set(plot.cx, 0, plot.cz);
      g.add(ghost);
      g.userData.ghost = ghost;
    }

    // Coin pips: the cost as a row of slots that FILL as your gold streams in.
    const pips = this._makePipSprite();
    const [lx0, lz0] = g.userData.labelPos;
    pips.sprite.position.set(lx0, 3.0, lz0);
    g.add(pips.sprite);
    g.userData.pips = pips;

    // Glow ring at the pay point + radial progress arc.
    const [px, pz] = this.game.payPoint(plot);
    const ringGeo = new THREE.RingGeometry(1.46, 1.55, 40);
    ringGeo.rotateX(-Math.PI / 2);
    const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: 0xffd75e, transparent: true, opacity: 0.35, depthWrite: false }));
    ring.position.set(px, 0.05, pz);
    g.add(ring);
    g.userData.ring = ring;

    const prog = new THREE.Mesh(
      new THREE.RingGeometry(1.05, 1.32, 40, 1, -Math.PI / 2, 0.01),
      new THREE.MeshBasicMaterial({ color: 0xffe9a8, transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide }),
    );
    prog.rotation.x = -Math.PI / 2;
    prog.position.set(px, 0.07, pz);
    g.add(prog);
    g.userData.prog = prog;
    g.userData.progFrac = 0;
    g.userData.payPoint = [px, pz];
    // The whole plot group rides the ground once: every child (beacon, ghost,
    // rings, labels) keeps its old relative height.
    g.position.y = this.map.groundY(mx, mz);
    return g;
  }

  _ensureScaffold(rec, plot) {
    const ud = rec.group.userData;
    if (ud.scaffold) return;
    const scaffold = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({ color: 0xf0c36a });
    const reach = Math.max(0.9, (plot.size || 2) * 0.42);
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.4, 0.22), mat);
      post.position.set(dx * reach, 1.2, dz * reach);
      scaffold.add(post);
    }
    for (const rot of [0, Math.PI / 2]) {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(reach * 2.1, 0.16, 0.16), mat);
      beam.position.set(0, 2.35, 0);
      beam.rotation.y = rot;
      scaffold.add(beam);
    }
    const [mx, mz] = ud.labelPos || [plot.cx, plot.cz];
    scaffold.position.set(mx, 0, mz);
    rec.group.add(scaffold);
    ud.scaffold = scaffold;
  }

  _showPlotWork(rec, plot) {
    const ud = rec.group.userData;
    const work = plot.work;
    const rising = work.mode === 'build' || work.mode === 'rebuild';
    rec.group.children.forEach((ch) => {
      if (ch === ud.label || ch === ud.workLabel || ch === ud.ring || ch === ud.prog || ch === ud.scaffold) return;
      ch.visible = rising && (ch === ud.beacon || ch === ud.ghost);
    });
    if (rising) this._ensureScaffold(rec, plot);
    if (ud.scaffold) ud.scaffold.visible = rising;
    const frac = clamp(1 - work.left / Math.max(0.001, work.time), 0, 1);
    const [px, pz] = ud.payPoint || [plot.cx, plot.cz];
    ud.ring.visible = true;
    ud.ring.position.set(px, 0.05, pz);
    ud.ring.material.color.setHex(0xffe9a8);
    ud.ring.material.opacity = 0.9;
    ud.prog.visible = true;
    ud.prog.position.set(px, 0.07, pz);
    ud.prog.material.color.setHex(work.mode === 'repair' ? 0x75dfff : 0xffd75e);
    if (Math.abs(frac - (ud.progFrac || 0)) > 0.02) {
      ud.progFrac = frac;
      ud.prog.geometry.dispose();
      ud.prog.geometry = new THREE.RingGeometry(1.05, 1.32, 40, 1, -Math.PI / 2, Math.max(0.01, frac * Math.PI * 2));
    }
    const verb = work.mode === 'repair' ? 'Repair' : work.mode === 'rebuild' ? 'Rebuild' : work.mode === 'upgrade' ? 'Upgrade' : 'Building';
    const sub = constructionTimeLeft(work, this.game.workRate(work));
    const key = `${verb}|${sub}`;
    if (ud.workLabelKey !== key) {
      this._clearPlotWorkLabel(ud);
      ud.workLabelKey = key;
      const [lx, lz] = ud.labelPos;
      ud.workLabel = this._makeLabelSprite(work.mode === 'upgrade' ? '⬆️' : '🏗️', `${verb} ${sub}`);
      ud.workLabel.position.set(lx, 2.5, lz);
      rec.group.add(ud.workLabel);
    }
    ud.label.visible = false;
    ud.workLabel.visible = true;
    if (ud.pips) ud.pips.sprite.visible = false;
    if (ud.tag) ud.tag.visible = false;
  }

  _clearPlotWorkLabel(data) {
    if (!data.workLabel) return;
    data.workLabel.removeFromParent();
    this._disposeObject3D(data.workLabel);
    data.workLabel = null;
    data.workLabelKey = null;
  }

  _syncPlots(t) {
    const g = this.game;
    const mh = this.myHero();
    if (this._lastPlotList !== g.plots || this._lastPlotCount !== g.plots.length) {
      this._lastPlotList = g.plots;
      this._lastPlotCount = g.plots.length;
      const live = new Set(g.plots.map(plot => plot.id));
      for (const [id, rec] of this.plotMeshes) {
        if (live.has(id)) continue;
        rec.group.removeFromParent();
        this._disposeObject3D(rec.group);
        this.plotMeshes.delete(id);
      }
    }
    if (this._ghostMat) this._ghostMat.opacity = 0.42 + Math.sin(t * 1.8) * 0.08;
    // The highlighted plot is the one the build card would order. A second
    // nearest-ring search can disagree with game.buildTargetFor().
    let pipPlotId = this._buildPlotId ?? -1;
    if (!(pipPlotId >= 0) && g.buildTargetFor && mh && !mh.dead) {
      const target = g.buildTargetFor(mh);
      if (target) pipPlotId = target.plot.id;
    }
    // An Iron Rain claim can reveal dozens of foundations at once. Stage
    // their first GPU uploads across frames instead of presenting them all
    // in the same frame as the Keep and plaza.
    let newFoundations = this.map.referenceStudy && !this._warmupFrame ? 10 : Infinity;
    for (const plot of g.plots) {
      // Conquest towers stand until destroyed and can never be rebuilt.
      // A foundation would draw a false tower over the rubble for its owner.
      if (g.conquest && plot.kind === 'tower') continue;
      if (rivalInView(g,plot) || !g.firstSiegePlotVisible(plot)) {
        const hidden = this.plotMeshes.get(plot.id);
        if (hidden) hidden.group.visible = false;
        continue;
      }
      // A Forward Camp doesn't exist until the node under it is yours.
      if (g.plotLocked(plot)) {
        const hidden = this.plotMeshes.get(plot.id);
        if (hidden) hidden.group.visible = false;
        continue;
      }
      let rec = this.plotMeshes.get(plot.id);
      if (!rec) {
        if (newFoundations <= 0 && !plot.work && plot.id !== pipPlotId) continue;
        newFoundations--;
        const group = this._makePlotGroup(plot);
        dressObject(group, this.tacticalVisuals?.preset?.materials !== 'lambert');
        this.scene.add(group);
        rec = { group, tier: -1 };
        this.plotMeshes.set(plot.id, rec);
      }
      rec.group.visible = true;
      const ud = rec.group.userData;
      const act = g.firstSiegePlotActionable(plot) ? g.plotAction(plot) : null;
      // `nt` keeps the shape the rest of this function has always read.
      const nt = !act ? null
        : act.mode === 'branch' ? act.nt
        : { def: act.def || { name: act.label }, cost: act.cost, mode: act.mode };
      const built = plot.tier > 0 && !plot.ruined;
      // Foundation scenery hides once the structure is standing.
      rec.group.children.forEach((ch) => {
        if (ch !== ud.label && ch !== ud.ring && ch !== ud.prog && ch !== ud.scaffold && (!ud.pips || ch !== ud.pips.sprite)) ch.visible = !built;
      });
      if (plot.work) {
        this._showPlotWork(rec, plot);
        continue;
      }
      this._clearPlotWorkLabel(ud);
      if (ud.scaffold) ud.scaffold.visible = false;

      if(plot.ruinSection&&!plot.tier)ud.beacon.visible=false;
      if (!nt) { // fully built or maxed.
        ud.label.visible = false;
        if (ud.tag) ud.tag.visible = false;
        ud.ring.visible = false;
        ud.prog.visible = false;
        if (ud.pips) ud.pips.sprite.visible = false;
        continue;
      }

      const activePayPoint = mh && !mh.dead ? g.payPoint(plot, mh) : ud.payPoint;
      const heroNear = mh && !mh.dead &&
        (mh.x - activePayPoint[0]) ** 2 + (mh.z - activePayPoint[1]) ** 2 < 100;
      // Minimal at distance: only the beacon marks a plot. Icon, ghost and
      // pips appear when this is the plot you'd actually fund.
      const active = plot.id === pipPlotId || (nt.branch && heroNear);
      if (active && activePayPoint) {
        ud.ring.position.set(activePayPoint[0], 0.05, activePayPoint[1]);
        ud.prog.position.set(activePayPoint[0], 0.07, activePayPoint[1]);
      } else if (ud.payPoint) {
        ud.ring.position.set(ud.payPoint[0], 0.05, ud.payPoint[1]);
        ud.prog.position.set(ud.payPoint[0], 0.07, ud.payPoint[1]);
      }
      if (ud.ghost) ud.ghost.visible = !built && plot.id === pipPlotId;
      if (ud.beacon.visible) {
        const gem = ud.beacon.userData.gem;
        gem.rotation.y = t * 2;
        gem.position.y = 0.75 + Math.sin(t * 2.4 + plot.id) * 0.08;
      }
      // Keep the role beacons on the field. Near the hero, add names and prices.
      const showPrice = heroNear && !built && !nt.branch && !active;
      const plotName = PLOT_KINDS[plot.kind].name;
      if (showPrice) {
        const tagKey = plotName + '|' + Math.ceil(nt.cost);
        if (ud.tagKey !== tagKey) {
          ud.tagKey = tagKey;
          if (ud.tag) { rec.group.remove(ud.tag); ud.tag.material.map.dispose(); ud.tag.material.dispose(); }
          ud.tag = this._makeLabelSprite(plotName, `${Math.ceil(nt.cost)} gold`, true);
          ud.tag.scale.set(2.0, 1.0, 1);
          const [tx, tz] = ud.labelPos;
          ud.tag.position.set(tx, 1.7, tz);
          rec.group.add(ud.tag);
        }
      }
      if (ud.tag) ud.tag.visible = showPrice;
      const wantSub = plot.ruinSection&&!plot.tier ? 'Repair this ruin' : nt.branch ? 'Choose an option'
        : nt.mode === 'repair' ? 'repair'
        : nt.mode === 'rebuild' ? 'rebuild'
        : this._plotRole(plot, nt, true);
      const actionLabel = nt.mode === 'repair' ? 'Repair' : nt.mode === 'rebuild' ? 'Rebuild' : built ? 'Upgrade' : plotName;
      const wantKey = actionLabel + '|' + wantSub;
      ud.label.visible = active;
      if (ud.label.visible && ud.labelKey !== wantKey) {
        ud.labelKey = wantKey;
        const [lx, lz] = ud.labelPos;
        rec.group.remove(ud.label);
        ud.label.material.map.dispose();
        ud.label.material.dispose();
        ud.label = this._makeLabelSprite(actionLabel, wantSub, true);
        ud.label.position.set(lx, built ? 3.1 : 2.1, lz);
        rec.group.add(ud.label);
      }
      if (ud.label.visible) ud.label.position.y = (built ? 3.1 : 2.1)
        + (this.motionPreference.matches ? 0 : Math.sin(t * 2 + plot.id) * 0.12);

      if (ud.pips) ud.pips.sprite.visible = false;
      ud.ring.visible = !!active;
      ud.prog.visible = false;
      if (active) {
        ud.ring.material.color.setHex(nt.branch ? 0xb98fdc : nt.mode === 'repair' ? 0x75dfff : 0xffd75e);
        ud.ring.material.opacity = 0.55 + Math.sin(t * 3 + plot.id) * 0.15;
      }

      // (Coin flight itself rides the 'paycoin' event — see _spawnPayCoins.)
    }
  }

  // ---------------- building meshes ----------------

  _makeBuildingMesh(b) {
    if (this.game?.conquest) return briarfordBuilding(b, rivalInView(this.game, b));
    // Colony-kit construction lives in building-art.js; the renderer only
    // supplies the wall-plot occupancy (the rampart line), the arch tiles,
    // each gate's principal tile and the keep (walls face away from it).
    const plots = this.game.plots;
    const cinderFortress = this.game.levelId === 3;
    if (!this._wallTiles || this._wallTilesFor !== plots.length) {
      const N = this.game.map.size;
      this._wallTilesFor = plots.length;
      this._wallTiles = new Set();
      this._archTiles = new Set();
      this._gateMain = new Set();
      this._gateSupports = new Map();
      this._cinderGates = cinderFortress
        ? new Map(cinderGateLandmarks(plots).map(({ plotId, side }) => [plotId, side]))
        : null;
      for (const p of plots) {
        if (p.kind !== 'wall') continue;
        for (const [x, z] of p.tiles) this._wallTiles.add(z * N + x);
        for (const [x, z] of p.arch || (p.gate ? [p.gate] : [])) this._archTiles.add(z * N + x);
        if (p.gate) {
          const key=p.gate[1]*N+p.gate[0];
          this._gateMain.add(key);
          this._gateSupports.set(key,gateSupports(p.wardTiles?{...p,tiles:p.wardTiles}:p,this.game.map));
        }
      }
    }
    const hq = this.game.buildings.find((o) => o.kind === 'hq');
    const center = hq ? [hq.cx, hq.cz] : null;
    const plan = plots.find(p=>p.kind==='hq')?.plan;
    const frontageTile = plan?.roads?.connections?.find(c=>c.plotId===b.plotId)?.tile;
    const frontage = frontageTile == null ? null :
      [frontageTile % this.map.size + .5, Math.floor(frontageTile / this.map.size) + .5];
    const ownedWard = b.kind === 'wall' ? plots.find(p => p.id === b.plotId) : null;
    const controlledGate = ownedGate(this.game, ownedWard);
    // Bulkhead walls (a level with rampart walks) draw their own wall pieces.
    const bulkhead = b.kind === 'wall' && this._bulkhead && this._bulkhead.wall.has(b.z * this.map.size + b.x);
    const kitTower = b.kind === 'tower' && !!this._bulkhead;
    const mesh = bulkhead ? buildBulkheadTile(b, this._bulkhead) : kitTower ? buildBulkheadTower(b, b.plotTier) : buildBuildingMesh(b, {
      controlledGate, gateOpen: ownedWard?.gateOpen,
      mapSize: this.game.map.size, wallTiles: this._wallTiles,
      archTiles: this._archTiles, gateMain: this._gateMain, gateSupports: this._gateSupports,
      liveWallTiles: b.gate ? new Set(this.game.buildings.filter(o=>o.kind==='wall'&&o.alive).map(o=>o.z*this.map.size+o.x)) : null,
      center, frontage, fortressKit: !!plan?.kit, armoredWalls: this.game.culture === 'european',
      cinderFortress,
      gateSide: this._cinderGates?.get(b.plotId),
      gatePlot: cinderFortress && b.gate ? plots.find(plot => plot.id === b.plotId) : null,
      groundY: (x, z) => this.map.groundY(x, z),
    });
    if (!bulkhead && b.gate && controlledGate) {
      // One shutter per surviving arch tile: never draw a closed door across a breach.
      const [A,B]=this._gateSupports.get(ownedWard.gate[1]*this.map.size+ownedWard.gate[0])||[];
      const yaw = A && B ? -Math.atan2(B[1] - A[1], B[0] - A[0]) : 0;
      const { root, panel } = buildCastleShutter(yaw, !!ownedWard.gateOpen);
      mesh.add(root);
      mesh.userData.gatePlot = ownedWard.id;
      mesh.userData.gateShutter = panel;
    }
    if (!bulkhead && deckPlot(ownedWard)) {
      const height = deckHeight(this.map, ownedWard, b.x, b.z);
      const plate = new THREE.Mesh(new THREE.BoxGeometry(1.02, .14, 1.02),
        new THREE.MeshLambertMaterial({ color: 0x737d78 }));
      plate.name = 'wall-deck';
      plate.position.y = height - .07;
      plate.castShadow = true;
      mesh.add(plate);
      const ramp = wallRamp(this.game, b.x, b.z);
      if (ramp) {
        const { dx, dz } = ramp;
        const footY = this.map.groundY(b.cx + dx, b.cz + dz) - this.map.groundY(b.cx, b.cz);
        const slope = new THREE.Mesh(rampWedgeGeometry(dx, dz, footY, height, RAMP_WIDTH),
          new THREE.MeshLambertMaterial({ color: 0x808a80 }));
        slope.name = 'wall-ramp';
        slope.userData.wallId = b.id;
        slope.userData.plotId = ownedWard.id;
        slope.castShadow = true;
        slope.receiveShadow = true;
        mesh.add(slope);
      }
    }
    const painted = new Map();
    mesh.traverse(part => {
      if (part.isMesh && part.material?.isMeshLambertMaterial && part.geometry.getAttribute('color')) {
        const original = part.material;
        if (!painted.has(original)) {
          const material = environmentMaterial(this.game.culture === 'european' ? 'armor' : 'building', { vertexColors: true, flatShading: true,
            color: original.color, opacity: original.opacity, transparent: original.transparent, side: original.side });
          painted.set(original, material);
        }
        part.material = painted.get(original);
      }
    });
    for (const original of painted.keys()) original.dispose();
    dressObject(mesh, this.tacticalVisuals?.preset?.materials !== 'lambert');
    return mesh;
  }

  _syncBuildings(dt = 0) {
    const g = this.game;
    this._syncRampartDress();
    const coast = this.terrain?.userData.coastalRuins;
    if (coast) {
      const id = this.map.sites[g.site]?.referenceId;
      updateCoastalRuins(coast, id, id === 'P01' && g.buildings.some(b => b.kind === 'tower' && !b.dead && b.hp > 0), !g.northBayLock, id==='P01'?g.plots.filter(p=>p.coastalLock):[]);
    }
    this._syncRubble();
    const seen = new Set();
    this._kitUp ??= new Map();
    // The first sync of a match only records what stands; later ones flash.
    this._kitUpReady = this._kitUpSeen === g;
    this._kitUpSeen = g;
    const flashed = new Set();
    for (const b of g.buildings) {
      seen.add(b.id);
      const plot = g.plots.find((p) => p.id === b.plotId);
      const artTier = (plot ? plot.tier : 1) + ':' + (plot ? plot.branch || '' : '');
      const supportKey = b.gate ? (this._gateSupports?.get(b.z*this.map.size+b.x)||[]).map(([x,z])=>!this._wallTiles.has(z*this.map.size+x)||!!g.occ[z*this.map.size+x]).join(',') : '';
      const ramp = deckPlot(plot) ? wallRamp(g, b.x, b.z) : null;
      // A bulkhead wall's pylons and doors both show their gate's state.
      const gateTile = !!(b.gate || this._bulkhead?.gateOf.has(b.z*this.map.size+b.x));
      // Kit doors rebuild on a state change; other castle gates animate their shutter.
      const kitGate = gateTile && !!this._bulkhead;
      const tierKey = artTier + ':' + supportKey + (ramp ? `:ramp:${ramp.dx},${ramp.dz}` : '')
        + (kitGate && plot?.gateOpen ? ':open' : '') + (kitGate ? ':d' + (plot?.doorTier | 0) : '');
      // A purchase flash: a kit tower raised or upgraded, or a door reinforced.
      if (this._bulkhead && plot && (b.kind === 'tower' || gateTile)) {
        const up = (plot.tier | 0) * 10 + (plot.doorTier | 0), was = this._kitUp.get(plot.id);
        if (this._kitUpReady && (was == null ? b.kind === 'tower' : up > was) && !flashed.has(plot.id)) {
          flashed.add(plot.id);
          const fx = plot.gate ? plot.gate[0] + 0.5 : b.cx, fz = plot.gate ? plot.gate[1] + 0.5 : b.cz;
          this._spawnAbilityRing(fx, fz, { color: 0xffc35a, radius: 1.2, to: 6, life: 1.1, opacity: 1, width: 0.5 });
          this.burst?.(fx, this.map.groundY(fx, fz) + 1.5, fz, { count: 24, color: 0xffd27a, speed: 3, life: 0.9, size: 0.18, spread: 0.6, up: 2.5 });
        }
        this._kitUp.set(plot.id, Math.max(up, was ?? -1));
      }
      let rec = this.buildingMeshes.get(b.id);
      const priorSpawnT = rec?.artTier === artTier ? rec.spawnT : undefined;
      if (rec && rec.tierKey !== tierKey) { // upgraded in place — rebuild the mesh
        this.scene.remove(rec.mesh);
        this._disposeObject3D(rec.mesh);
        this.buildingMeshes.delete(b.id);
        rec = null;
      }
      if (!rec) {
        b.plotTier = plot ? plot.tier : 1;
        b.branch = plot ? plot.branch : null;
        const mesh = this._makeBuildingMesh(b);
        // Kit gates animate their field: collect them for the frame loop.
        mesh.traverse?.((o) => { if (o.userData?.anim) (this._gateAnims ??= new Set()).add(o.userData.anim); });
        mesh.position.set(b.cx, this.map.groundY(b.cx, b.cz), b.cz);
        this.scene.add(mesh);
        const materials = [];
        mesh.traverse((o) => {
          if (!o.isMesh || o.userData.skirt) return;
          for (const material of (Array.isArray(o.material) ? o.material : [o.material])) {
            if (!material || materials.includes(material)) continue;
            material.userData.artBaseColor = material.color?.clone() || null;
            material.userData.artBaseEmissive = material.emissive?.clone() || null;
            material.userData.artBaseEmissiveIntensity = material.emissiveIntensity || 0;
            materials.push(material);
          }
        });
        const occlusionBounds = new THREE.Box3().setFromObject(mesh);
        const healthHeight = occlusionBounds.max.y - mesh.position.y;
        rec = { mesh, b, tierKey, artTier, healthHeight, occlusionBounds, spawnT: priorSpawnT ?? this.clock.elapsedTime, materials };
        this.buildingMeshes.set(b.id, rec);
      }
      rec.mesh.visible=!rivalInView(g,b)||visibleInFog(fogVisionSources(g),b.cx,b.cz);
      const shutter = rec.mesh.userData.gateShutter;
      if (shutter && rec.mesh.visible) {
        setGateFrameSignal(rec.mesh, !!plot.gateOpen);
        const allyCrossing = !g.commanderBases && g.units.some(unit =>
          !unit.dead && !unit.deck && Math.abs(unit.x - b.cx) < 1.3 && Math.abs(unit.z - b.cz) < 1.3);
        const target = plot.gateOpen || allyCrossing ? .16 : 1;
        const current = shutter.scale.y;
        const travel = Math.min(Math.abs(target - current), dt * 3.4);
        shutter.scale.y = this.motionPreference.matches ? target : current + Math.sign(target - current) * travel;
      }
    }
    for (const [id, rec] of this.buildingMeshes) {
      if (!seen.has(id)) {
        this.scene.remove(rec.mesh);
        this._disposeObject3D(rec.mesh);
        this.buildingMeshes.delete(id);
      }
    }
  }

  // ---------------- units ----------------

  // scene.remove() only detaches an object from the render graph — it does
  // NOT free the GPU geometry/material/texture buffers three.js allocated
  // for it. Every despawn path that drops a dynamically-built mesh (unit,
  // loot, nest) must dispose it explicitly or those buffers leak for the
  // rest of the session.
  // The rampart walk's scenery (plated floor, curbs, ramps), once per match.
  _syncRampartDress() {
    const g = this.game;
    const key = gameKit(g)?.rampart ? g.plots.find(p => p.kind === 'hq' && p.rampart) : null;
    const live = key ? standingRampKey(g) : '';
    if (this._rampartDressFor === key && this._rampartLive === live && (key || !this._rampartDress)) return;
    if (this._rampartDress) { this.scene.remove(this._rampartDress); this._disposeObject3D(this._rampartDress); this._rampartDress = null; }
    this._rampartDressFor = key;
    this._rampartLive = live;
    this._bulkhead = key ? bulkheadContext(g, (x, z) => this.map.groundY(x, z)) : null;
    if (!key) return;
    const N = this.map.size;
    const isPath = (x, z) => this.map.tiles[z * N + x] === TILE.PATH;
    this._rampartDress = buildRampartDress(g, this._bulkhead, isPath);
    dressObject(this._rampartDress, this.tacticalVisuals?.preset?.materials !== 'lambert');
    this.scene.add(this._rampartDress);
  }

  // Rubble on every kit wall tile whose building has fallen.
  _syncRubble() {
    const ctx = this._bulkhead;
    const N = this.map.size;
    let down = [];
    if (ctx) {
      const up = new Set();
      for (const b of this.game.buildings) if (b.kind === 'wall' && b.alive) up.add(b.z * N + b.x);
      down = [...ctx.wall].filter(k => !up.has(k));
    }
    const key = this._rubbleFor === this._rampartDress ? down.join(',') : null;
    if (key !== null && key === this._rubbleKey) return;
    if (this._rubble) { this.scene.remove(this._rubble); this._disposeObject3D(this._rubble); this._rubble = null; }
    this._rubbleKey = down.join(','); this._rubbleFor = this._rampartDress;
    if (!ctx || !down.length) return;
    this._rubble = buildRubble(down, ctx);
    dressObject(this._rubble, this.tacticalVisuals?.preset?.materials !== 'lambert');
    this.scene.add(this._rubble);
  }

  // Height of a unit above the ground: a castle deck station or a rampart walk.
  _lift(u) { return wallHeight(u) + rampartY(this.game, u); }

  _disposeObject3D(obj) {
    if (!obj) return;
    obj.traverse((o) => {
      // Toy-kit geometry is shared with its template — never free it here.
      if (o.geometry && !o.geometry.userData.kitShared && !o.userData.sharedGeometry) o.geometry.dispose();
      if (o.isInstancedMesh) o.dispose();
      o.userData.rykusSkeleton?.dispose();
      if (o.userData.ink) return; // shared ink-outline material
      const mats = Array.isArray(o.material) ? o.material : (o.material ? [o.material] : []);
      for (const mat of mats) {
        const pair = mat?.userData?.pbrSource || mat?.userData?.lambertStandIn || null;
        if(!o.userData.templateTextures) for (const texture of materialTextures(mat)) texture.dispose();
        if (!o.userData.templateTextures && pair && pair !== mat) for (const texture of materialTextures(pair)) texture.dispose();
        disposePresentationMaterial(mat, new Set(), !!o.userData.templateTextures);
      }
    });
  }

  // A toy-kit figurine (shared geometry, per-unit material copies so stealth
  // fades and hit flashes stay per unit). Null when the kit piece is absent.
  _kitFigure(name) {
    if (!hasKit(name)) return null;
    const node = kitClone(name);
    const shared = kitMaterials();
    const body = shared.body.clone(), glow = shared.glow.clone();
    node.traverse((o) => { if (o.isMesh) o.material = o.material === shared.glow ? glow : body; });
    return {
      node,
      limbs: {
        legL: assetPart(node, 'leg_l'), legR: assetPart(node, 'leg_r'),
        armL: assetPart(node, 'arm_l'), armR: assetPart(node, 'arm_r'),
      },
    };
  }

  // One appearance decision for the battlefield, account stage, Armory and
  // Custom Games. A customized character never borrows a named hero's GLB.
  _heroBody(u) {
    if (!u.characterStyle && HEROES[u.key]?.trait) return briarfordUnit(u, false);
    if (u.key === 'nightshed' && !u.characterStyle) {
      const rig = buildTynorSerpent();
      return { kind: 'serpent', node: rig.node, rig };
    }
    if (!u.characterStyle) {
      const marine = MARINE_FLAGS.heroes && assetClone('marineHero_' + u.key);
      if (marine) {
        marine.scale.setScalar(.6);
        return {kind:'marine', node:marine, weapon:assetPart(marine,'weapon'), limbs:{
          legL:assetPart(marine,'leg_l'),legR:assetPart(marine,'leg_r'),
          armL:assetPart(marine,'arm_l'),armR:assetPart(marine,'arm_r'),
        }};
      }
      // Not loaded yet: show a stand-in below and fetch the model for the
      // next resolve (title stage and previews re-resolve on the revision).
      this._requestHeroModel(u.key);
      const kit = this._kitFigure('hero_' + u.key);
      if (kit) { kit.node.scale.multiplyScalar(.78); return {kind:'kit', ...kit}; }
      const authored = u.key === 'scott' && assetClone('heroScott');
      if (authored) {
        authored.scale.setScalar(.6);
        return {kind:'slice',node:authored,weapon:assetPart(authored,'weapon'),limbs:{
          legL:assetPart(authored,'leg_l'),legR:assetPart(authored,'leg_r'),
        }};
      }
    }
    return {kind:u.characterStyle ? 'custom' : 'procedural', ...buildUnitModel(u)};
  }

  _makeUnitMesh(u) {
    const field = !!this.game?.conquest;
    const rival = field && rivalInView(this.game, u);
    const tint = rival ? 0xff4b72 : 0x26eed3;
    const g = new THREE.Group();
    const body = new THREE.Group();
    g.add(body);
    g.userData.body = body;
    const weaponParts = [];
    const trackWeapon = (mesh) => {
      mesh.userData.restPos = mesh.position.clone();
      mesh.userData.restRot = mesh.rotation.clone();
      weaponParts.push(mesh);
      return mesh;
    };

    if (u.hero) {
      const d = u.def;
      const model = field ? briarfordUnit(u, rival) : this._heroBody(u);
      if (u.key === 'sniper' && model.kind === 'marine') {
        const rig = bindRykusRig(model.node);
        if (rig) Object.assign(model, rig);
      }
      body.add(model.node);
      if (!field && u.key === 'sniper') {
        g.userData.rykusChest = model.chest;
        g.userData.rykusWalk = model.walk;
        g.userData.rykusMuzzle = assetPart(model.node, 'socket_muzzle');
        g.userData.rykusTells = buildRykusTellRig();
        g.add(g.userData.rykusTells.node);
      }
      g.userData.heroArt = model.kind;
      if (model.pose) {
        g.userData.captainPose = model.pose;
        g.userData.captainStride = model.strideLength;
        g.userData.muzzle = model.node.getObjectByName('socket_muzzle');
        g.userData.ability = model.node.getObjectByName('socket_ability');
      }
      if (model.kind === 'serpent') g.userData.tynorSerpent = model.rig;
      g.userData.limbs = model.limbs;
      if (model.kind === 'marine') {
        g.userData.marineHero = true;
        g.userData.twoHanded = model.node.userData.twoHanded === true;
      }
      if (model.kind === 'kit') {
        g.userData.outlines = addInkOutline(model.node, d.color || 0x0e0b10);
        g.userData.bob = { node: model.node, y: model.node.position.y };
      }
      if (model.weapon) trackWeapon(model.weapon);
      for (const part of model.weaponParts || []) weaponParts.push(part);
      // Hero marker: a bright gold ring on a dark backing disc, so the hero
      // reads against sand, grass and snow alike.
      const backGeo = new THREE.RingGeometry(0.46, 0.8, 32);
      backGeo.rotateX(-Math.PI / 2);
      const back = new THREE.Mesh(backGeo, new THREE.MeshBasicMaterial({ color: 0x14100c, transparent: true, opacity: 0.42, depthWrite: false }));
      back.position.y = field ? .075 : .025;
      back.userData.keepOpacity = true;
      g.add(back);
      const haloGeo = new THREE.RingGeometry(0.55, 0.7, 32);
      haloGeo.rotateX(-Math.PI / 2);
      const halo = new THREE.Mesh(haloGeo, new THREE.MeshBasicMaterial({ color: field && this.myHero() !== u ? tint : 0xffcf4d, transparent: true, opacity: 0.9, depthWrite: false }));
      halo.position.y = field ? .08 : .03;
      g.add(halo);
      // Passive aura: a soft breathing ring at the aura's true radius.
      // (The whole hero group is scaled 1.18×, so compensate.)
      if (d.aura) {
        const S = 1.18;
        const auraR = u.auraRadius || d.aura.radius * (1 + ((u.mods && u.mods.auraR) || 0));
        const auraFillGeo = new THREE.CircleGeometry(auraR / S, 56);
        auraFillGeo.rotateX(-Math.PI / 2);
        const auraFill = new THREE.Mesh(auraFillGeo, new THREE.MeshBasicMaterial({ color: d.aura.color, transparent: true, opacity: 0.03, depthWrite: false }));
        auraFill.position.y = 0.035;
        g.add(auraFill);
        const auraGeo = new THREE.RingGeometry(Math.max(0.2, auraR - 0.12) / S, auraR / S, 72);
        auraGeo.rotateX(-Math.PI / 2);
        const aura = new THREE.Mesh(auraGeo, new THREE.MeshBasicMaterial({ color: d.aura.color, transparent: true, opacity: 0.16, depthWrite: false }));
        aura.position.y = 0.05;
        g.add(aura);
        const pulseGeo = new THREE.RingGeometry(Math.max(0.2, auraR - 0.82) / S, Math.max(0.3, auraR - 0.62) / S, 72);
        pulseGeo.rotateX(-Math.PI / 2);
        const pulse = new THREE.Mesh(pulseGeo, new THREE.MeshBasicMaterial({ color: d.aura.color, transparent: true, opacity: 0.18, depthWrite: false }));
        pulse.position.y = 0.065;
        g.add(pulse);
        aura.userData.baseRadius = auraR;
        auraFill.userData.baseRadius = auraR;
        pulse.userData.baseRadius = auraR;
        g.userData.aura = aura;
        g.userData.auraFill = auraFill;
        g.userData.auraPulse = pulse;
      }
      if (u.key === 'danny') {
        // The Weave must remain readable for its full duration. Three broken,
        // counter-rotating rings make a moving tear in the world instead of
        // relying on Daniel becoming faint and easy to lose in the horde.
        const weave = new THREE.Group();
        for (let i = 0; i < 3; i++) {
          const geo = new THREE.RingGeometry(0.72 + i * 0.18, 0.82 + i * 0.18, 32, 1, i * 0.7, Math.PI * 1.35);
          geo.rotateX(-Math.PI / 2);
          const ring = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
            color: i === 1 ? 0x72cfff : 0x7dffb2, transparent: true,
            opacity: 0.82 - i * 0.12, depthWrite: false, blending: THREE.AdditiveBlending,
          }));
          ring.position.y = 0.12 + i * 0.05;
          weave.add(ring);
        }
        weave.visible = false;
        g.add(weave);
        g.userData.weave = weave;
      }
      g.scale.setScalar(1.18);
    } else if (field) {
      const troop = briarfordUnit(u, rival);
      body.add(troop.node);
      g.userData.limbs = troop.limbs;
      g.userData.companyPose = troop.animate;
    } else if (hasArsenalModel(u.key)) {
      const rig = buildArsenalModel(u);
      body.add(rig.node);
      g.userData.arsenal = rig;
    } else {
      // Colony troops: one corps, three trades. The authored art-slice
      // rifleman stays on for the line trooper it was modeled as; rangers,
      // snipers and hero summons get their own procedural rigs (unit-art.js)
      // so the army reads apart at a glance.
      const d = u.def;
      // Marines (default on, ?marines=0 opts out): a unique seeded marine per unit (same on every peer).
      const marine = MARINE_FLAGS.units ? marineForUnit(u, { matchSeed: this.game?.rngSeed ?? 0, culture: activeCulture() }) : null;
      const kit = marine ? null : this._kitFigure(`unit_${u.key}`);
      const authored = !marine && !kit && u.key === 'soldier' ? assetClone('humanRifleman') : null;
      if (marine) {
        marine.node.scale.multiplyScalar(0.42);
        body.add(marine.node);
        g.userData.limbs = marine.limbs;
        g.userData.marineNode = marine.node;
        if (marine.weapon) trackWeapon(marine.weapon);
      } else if (kit) {
        // Toy-kit block figurine: YOUR men — shield knights, rangers, marksmen.
        g.userData.outlines = addInkOutline(kit.node, d.color || 0x4a7ab8);
        body.add(kit.node);
        g.userData.limbs = kit.limbs;
      } else if (authored) {
        authored.scale.setScalar(0.48);
        authored.traverse((o) => {
          if (!o.isMesh) return;
          const materials = Array.isArray(o.material) ? o.material : [o.material];
          for (const material of materials) {
            if (material?.name === 'mat_hull') material.color.setHex(d.color);
          }
        });
        body.add(authored);
        const weapon = assetPart(authored, 'weapon');
        if (weapon) trackWeapon(weapon);
        g.userData.limbs = {
          legL: assetPart(authored, 'leg_l'), legR: assetPart(authored, 'leg_r'),
          armL: assetPart(authored, 'arm_l'), armR: assetPart(authored, 'arm_r'),
        };
      } else {
        const model = buildUnitModel(u);
        body.add(model.node);
        g.userData.limbs = model.limbs;
        for (const part of model.weaponParts) weaponParts.push(part);
      }
    }
    const team = field ? tint : u.hero ? (u.def?.color || 0x59c8ff) : (u.def?.color || 0x4a7ab8);
    const teamGeo = new THREE.RingGeometry(u.hero ? 0.78 : 0.32, u.hero ? 0.92 : 0.46, 28);
    teamGeo.rotateX(-Math.PI / 2);
    const teamRing = new THREE.Mesh(teamGeo, new THREE.MeshBasicMaterial({ color: team, transparent: true, opacity: 0.92, depthWrite: false }));
    teamRing.position.y = field ? .085 : .04;
    teamRing.userData.keepOpacity = true;
    teamRing.userData.teamColor = team;
    g.add(teamRing);
    g.userData.teamRing = teamRing;
    const affectedGeo = new THREE.RingGeometry(0.38, 0.48, 28);
    affectedGeo.rotateX(-Math.PI / 2);
    const affected = new THREE.Mesh(affectedGeo, new THREE.MeshBasicMaterial({ color: 0x9fd6ff, transparent: true, opacity: 0.5, depthWrite: false }));
    affected.position.y = 0.085;
    affected.visible = false;
    g.add(affected);
    g.userData.affected = affected;
    if (weaponParts.length) g.userData.weaponParts = weaponParts;
    dressObject(g, this.tacticalVisuals?.preset?.materials !== 'lambert');
    return g;
  }

  _syncUnits(t, dt = 0, jumping = false) {
    if (this._presentHold) return;
    // Marine LOD: full kit near the camera, ~1.5k-tri kit beyond a cut-off
    // that pulls in as the army grows or the camera zooms out.
    const marineCount = this._marineCount || 0;
    const lodFactor = marineCount > 120 ? 1.0 : marineCount > 45 ? 1.12 : 1.35;
    const marineLodFar = this.camDist > 78 ? 0 : this.camDist * lodFactor;
    let marinesSeen = 0;
    const g = this.game,vision=g.castleRelations?fogVisionSources(g):null;
    let rykusVision = vision;
    if (g.conquest) heroTags(this, u => !hiddenByWeave(g,u) && visibleInFog(vision,u.x,u.z));
    const seen = new Set();
    for (const u of g.units) {
      seen.add(u.id);
      let rec = this.unitMeshes.get(u.id);
      if (!rec) {
        const mesh = this._makeUnitMesh(u);
        this.scene.add(mesh);
        rec = { mesh, u, lastHp: u.hp };
        this.unitMeshes.set(u.id, rec);
      }
      // On a jump, start hit and movement cues at the new playhead.
      if (jumping) {
        rec.lastHp = u.hp;
        rec.weaveTrail = null;
      }
      if (u.hero && (jumping || !rec.mesh.visible)) rec.attackPose = null;
      if(hiddenByWeave(g,u) || (vision && rivalInView(g,u) && !visibleInFog(vision,u.x,u.z))){rec.mesh.visible=false;continue;}
      if (u.hp < rec.lastHp && !u.dead) rec.hit = { t: 0.22, dur: 0.22 };
      const teamRing = rec.mesh.userData.teamRing;
      if (teamRing) teamRing.material.color.setHex(rec.hit ? 0xfff6ee : teamRing.userData.teamColor);
      rec.lastHp = u.hp;
      const ground = this.map.groundY(u.x, u.z)+this._lift(u);
      const preset = this.tacticalVisuals?.preset;
      const lod = preset?.impostorDistance || 0;
      const dx = u.x - this.focus.x;
      const dz = u.z - this.focus.z;
      const far = this._impostorOpen && lod > 0 && !u.hero && (dx * dx + dz * dz) > lod * lod;
      const rig = rec.mesh.userData.arsenal;
      const serpent = rec.mesh.userData.tynorSerpent;
      const air = arsenalHeight(u);
      const hidden = this._impostorOpen && preset?.frustumCull
        && !sphereVisible(this._frustum, u.x, ground + air + 0.8, u.z, serpent ? 4.3 : u.hero || rig ? 2.4 : 1.3);
      if (far || hidden) {
        rec.mesh.visible = false;
        if (far && !hidden) {
          if (g.conquest) {
            const side = rivalInView(g, u) ? 'rivalGuard' : 'alliedGuard';
            this.impostors.write(u.x, ground + air, u.z, u.facing, 1, 1, 1, 0xffffff, side);
          } else this.impostors.write(u.x, ground + air, u.z, u.facing, u.def.scale || 1, u.def.scale || 1, u.def.scale || 1, u.def.color || 0xd8c7a2, u.key);
        }
        continue;
      }
      rec.mesh.visible = true;
      rec.mesh.position.set(u.x, ground, u.z);
      rec.mesh.rotation.y = u.facing;
      // Hoverbike idle: the hero floats on its wash, bobbing and rocking.
      const bob = rec.mesh.userData.bob;
      if (bob) {
        const ph = t * 2.6 + (u.id % 7);
        bob.node.position.y = bob.y + 0.05 + Math.sin(ph) * 0.045;
        bob.node.rotation.z = Math.sin(ph * 0.63) * 0.035;
        bob.node.rotation.x = Math.sin(ph * 0.81 + 1) * 0.02;
      }
      // Render-only local lead makes a guest's own hero answer immediately
      // while lockstep catches up. Never apply this to the host or another
      // guest: their meshes must stay on confirmed simulation positions.
      if (!this._snapshotGuest && u === g.heroes[this.myPlayer] && this.mpRole === 'guest' && !u.dead && this.lastDir) {
        if (this._leadX === undefined) { this._leadX = 0; this._leadZ = 0; }
        const spd = (u.def.speed || 3.5) * (u.sprintMul || 1);
        const look = 0.16;
        const targetX = (this.lastDir.x || 0) * spd * look;
        const targetZ = (this.lastDir.z || 0) * spd * look;
        const response = 1 - Math.exp(-12 * (dt || 0.016));
        this._leadX += (targetX - this._leadX) * response;
        this._leadZ += (targetZ - this._leadZ) * response;
        if (Math.abs(this._leadX) > 3 || Math.abs(this._leadZ) > 3) {
          this._leadX = 0;
          this._leadZ = 0;
        }
        rec.mesh.position.set(
          u.x + this._leadX,
          this.map.groundY(u.x + this._leadX, u.z + this._leadZ),
          u.z + this._leadZ,
        );
      }
      if(u.hero){
        const a=u.attack;
        rec.attack=a ? {t:a.t,dur:a.duration,kind:u.weapon?.melee?'melee':'hero'}
          : u.attackRecovery>0 ? {t:u.attackRecovery,dur:.24,kind:u.weapon?.melee?'melee':'hero'} : null;
      }
      let attackPulse = 0;
      let attackKind = '';
      if (rec.attack) {
        if(!u.hero)rec.attack.t -= dt;
        attackKind = rec.attack.kind || '';
        const p = clamp(1 - rec.attack.t / rec.attack.dur, 0, 1);
        attackPulse = Math.sin(p * Math.PI);
        if (rec.attack.t <= 0) rec.attack = null;
      }
      if(u.hero)attackPulse=u.attack ? -.45*(1-u.attack.t/u.attack.duration) : Math.min(1,(u.attackRecovery||0)/.24);
      for (const cue of ['hit', 'cast']) {
        if (!rec[cue]) continue;
        rec[cue].t -= dt;
        if (rec[cue].t <= 0) rec[cue] = null;
      }
      const cue = rec.hit || rec.cast || rec.attack;
      const cuePulse = u.hero && !rec.hit && !rec.cast ? Math.max(0,attackPulse) : cue ? Math.sin(clamp(1 - cue.t / cue.dur, 0, 1) * Math.PI) : 0;
      const artState = unitArtState(u, {
        hitT: rec.hit?.t, castT: rec.cast?.t, attackT: rec.attack?.t,
      });
      const pose = unitPose(artState, t * (artState === 'run' ? 10 : 1.8) + u.id, {
        pulse: cuePulse, melee: attackKind === 'melee',
      });
      const captainPose = rec.mesh.userData.captainPose;
      const rykus = rec.mesh.userData.rykusTells;
      const meridian = captainPose && u.key === 'alexander' && !u.dead
        ? u.spells?.effects?.find(e => e.key === 'meridian' && e.delay > 0) : null;
      const channel = u.hero && u.key === 'sniper' ? rykusChannel(u) : meridian;
      const limbs = rec.mesh.userData.limbs;
      const reduced = this.motionPreference.matches;
      const groundedHero = u.hero && !bob && (serpent || (limbs?.legL && limbs?.legR));
      const gait = groundedHero ? advanceHeroLocomotion(rec.locomotion, u, dt, {
        aim: !!(u.attack || u.attackRecovery > 0 || channel || rec.cast), reduced,
        strideLength: captainPose && rec.mesh.userData.captainStride * rec.mesh.scale.z,
      }) : null;
      if (gait) {
        rec.locomotion = gait;
        rec.mesh.rotation.y = gait.yaw;
      }
      const chest = rec.mesh.userData.rykusChest;
      const walkRig = rec.mesh.userData.rykusWalk;
      const walk = walkRig && gait ? rykusWalkPose(gait, reduced) : null;
      if (chest && gait) {
        const combat = !!(rec.attack || channel || rec.cast || rec.hit || rec.railKick > 0 || u.dead);
        const carry = rykusCarryPose(gait, {
          combat, reduced,
        });
        chest.position.set(0, carry.y, -carry.z);
        // These two Trellis axes are authored opposite the battlefield.
        chest.rotation.set(-carry.pitch, carry.yaw, -carry.roll + (combat ? 0 : gait.pose.roll));
      }
      let railTarget = null;
      if (channel) {
        rykusVision ||= fogVisionSources(g);
        railTarget = spellOpponents(g, u).find(target => target.id === channel.targetId && !target.dead
          && visibleInFog(rykusVision, target.x, target.z)) || null;
        if (railTarget) rec.mesh.rotation.y = Math.atan2(railTarget.x - u.x, railTarget.z - u.z);
      }
      if (rykus && rec.railKick > 0) {
        const progress = 1 - rec.railKick / 0.34;
        rec.railKick = Math.max(0, rec.railKick - dt);
        if (!u.moving && !rec.hit) Object.assign(pose, rykusRiflePose('rail', progress));
      } else if (channel && !rec.hit) {
        Object.assign(pose, rykusChannelPose(channel.delay));
        pose.armPitch = -0.18 * clamp((2 - channel.delay) / .34, 0, 1);
      } else if (u.hero && u.attack && !rec.hit && !rec.cast) {
        const prep = 1 - u.attack.t / u.attack.duration;
        if (rykus && attackKind === 'hero') Object.assign(pose, rykusRiflePose('aim', prep));
        else Object.assign(pose, { y: 0, z: -.1 * prep, pitch: .18 * prep, roll: -.08 * prep });
      } else if (rykus && attackKind === 'hero' && artState === 'attack') {
        Object.assign(pose, rykusRiflePose('recoil', 1 - attackPulse));
      }
      if (gait && !serpent) {
        const step = gait.pose;
        if (artState === 'run' || artState === 'idle') {
          const idle = artState === 'idle' ? pose.y * (1 - gait.blend) * .45 : 0;
          pose.y = idle + (walk ? -walk.drop * walkRig.scale : step.y);
          pose.pitch = walk ? 0 : step.pitch;
          pose.roll = walk ? 0 : step.roll;
        } else {
          // Keep planted legs under recoil without erasing the weapon pose.
          pose.y += walk ? -walk.drop * walkRig.scale : step.y * .60;
          pose.roll += step.roll * .35;
        }
        pose.stride = step.stride;
      }
      const weaponParts = rec.mesh.userData.weaponParts || [];
      for (const part of weaponParts) {
        const rp = part.userData.restPos;
        const rr = part.userData.restRot;
        if (rp) part.position.copy(rp);
        if (rr) part.rotation.copy(rr);
      }
      // The renderer owns this pose state machine. Simulation state remains
      // untouched, so animation can never affect multiplayer determinism.
      const body = rec.mesh.userData.body;
      if (rig) {
        animateArsenal(rig, u, {
          time: t, dt, attack: attackPulse, hit: artState === 'hit' ? cuePulse : 0,
          aim: rec.attack?.aim,
        });
      } else if (serpent) {
        if (!u.moving && rec.cast?.targetX != null) {
          rec.mesh.rotation.y = Math.atan2(rec.cast.targetX - u.x, rec.cast.targetZ - u.z);
        }
        const { x, y, z } = rec.mesh.position;
        const heading = rec.mesh.rotation.y;
        const cos = Math.cos(heading), sin = Math.sin(heading), scale = rec.mesh.scale.x;
        poseTynorSerpent(serpent, {
          dt, moving: u.moving, drive: gait?.blend, windup: u.attack ? 1 - u.attack.t / u.attack.duration : 0,
          recoil: Math.max(0, attackPulse), cast: rec.cast?.kind,
          charge: rec.cast && !rec.hit ? cuePulse : 0, hit: rec.hit ? cuePulse : 0,
          reduced,
          terrainOffset: (localX, localZ) =>
            (this.map.groundY(x + scale * (localX * cos + localZ * sin), z + scale * (localZ * cos - localX * sin)) - y) / scale,
        });
      } else if (captainPose) {
        if (!u.moving && rec.cast?.targetX != null && !channel) {
          const x = rec.cast.targetX - u.x, z = rec.cast.targetZ - u.z;
          if (x*x + z*z > .01) rec.mesh.rotation.y = Math.atan2(x, z);
        }
        // Channeled shots resolve separately from a basic attack. The
        // next draw can begin while the hand is still following through.
        let release = 0;
        if (rec.channelShot) {
          const shot = rec.channelShot;
          if (channel || rec.cast || shot.t <= 0 || u.attackRecovery > 0) rec.channelShot = null;
          else {
            release = shot.t / .31;
            if (!u.moving && !u.attack) rec.mesh.rotation.y = shot.yaw;
            shot.t -= dt;
          }
        }
        const settle = g.conquest && !reduced && !channel && !release && !rec.cast && !u.dead && !u.dodgeT;
        const swing = advanceAttackPose(settle ? rec.attackPose : null, u, dt,
          settle ? clamp(this.replay?.acc ?? this.acc ?? 0, 0, SIM_DT) : 0);
        rec.attackPose = settle ? swing : null;
        captainPose({
          time: t + (u.id % 11) * .61, phase: gait?.phase, move: gait?.blend, bank: gait?.bank,
          charge: swing?.charge, recovery: Math.max(release, swing?.recovery || 0), attackWeight: swing?.attackWeight,
          sightUp: clamp((u.spells?.aimT || 0)*4, 0, 1),
          channel: channel ? clamp(((meridian ? 1.35 : 2) - channel.delay) * 3, 0, 1) : 0,
          cast: rec.cast ? rec.cast.t / rec.cast.dur : 0,
          skill: rec.cast?.kind ?? (release && u.key==='alexander' ? 'meridian' : ''),
          shroud: clamp((u.weaveT || 0)*5, 0, 1), ambush: u.spells?.ambushT > 0,
          heat: u.spells?.heat, soul: u.spells?.soul, essence: u.spells?.essence,
          victories: Math.round((u.spells?.cullArmor || 0) / .015),
          might: u.key === 'sven' && u.spellBuffs?.[`gods_strength:${u.id}`]?.t > 0,
          brewHits: u.spells?.brewHits, fault: u.spells?.faultT > 0,
          threads: u.spells?.thread, sharp: u.spells?.quillT > 0,
          hit: rec.hit ? rec.hit.t / rec.hit.dur : 0, reduced,
        });
      } else if (body) {
        body.position.x = gait?.pose.x || 0;
        body.position.y = pose.y;
        body.position.z = pose.z;
        body.rotation.x = pose.pitch;
        body.rotation.z = pose.roll;
      }
      if (rec.mesh.userData.companyPose) {
        rec.mesh.userData.companyPose(t + u.id * .61, pose.stride, attackPulse, reduced);
      } else if (limbs && !captainPose) {
        const stride = pose.stride;
        if (walk) applyRykusWalk(walkRig, walk);
        else if (gait) applyHeroLegPose(limbs, gait.legs, rec.mesh.userData.marineHero ? marineHeroForwardZ(u.key) : 1);
        else {
          if (limbs.legL) limbs.legL.rotation.x = stride;
          if (limbs.legR) limbs.legR.rotation.x = -stride;
        }
        if (rec.mesh.userData.twoHanded) {
          if (pose.armPitch != null) {
            if (limbs.armL) limbs.armL.rotation.x = pose.armPitch;
            if (limbs.armR) limbs.armR.rotation.x = pose.armPitch;
          } else applyTwoHandArms(limbs, twoHandArmCues({
            stride: chest ? 0 : stride,
            attacking: !!(u.hero && u.attack),
            attackT: u.attack?.t ?? 0,
            attackDuration: u.attack?.duration ?? 0,
            attackRecovery: u.hero ? (u.attackRecovery || 0) : 0,
            cast: artState === 'cast' ? cuePulse : 0,
          }));
        } else {
          if (limbs.armL) limbs.armL.rotation.x = -stride * 0.55 - attackPulse * 0.45 - (artState === 'cast' ? cuePulse * 1.05 : 0);
          if (limbs.armR) limbs.armR.rotation.x = stride * 0.55 - attackPulse * 0.65 - (artState === 'cast' ? cuePulse * 1.05 : 0);
        }
      }
      if (g.conquest && u.hero && !captainPose) {
        const draw = u.attack && !rec.cast ? clamp(1 - u.attack.t / u.attack.duration, 0, 1) : 0;
        fieldSwing(u, limbs, body, draw, Math.max(0, attackPulse), reduced);
      }
      const marineNode = rec.mesh.userData.marineNode;
      if (marineNode) {
        marinesSeen++;
        let low = MARINE_FLAGS.lod === 'lo';
        if (MARINE_FLAGS.lod === 'auto') {
          const d = this.camera.position.distanceTo(rec.mesh.position);
          const wasLow = marineNode.userData.marineLod?.low;
          low = d > marineLodFar + (wasLow ? -2 : 2); // hysteresis: no flicker at the edge
        }
        setMarineLod(marineNode, low);
      }
      if (weaponParts.length && allowsSeparateWeaponRecoil(rec.mesh.userData.twoHanded === true, attackPulse)) {
        for (const part of weaponParts) {
          const rp = part.userData.restPos;
          const rr = part.userData.restRot;
          if (!rp || !rr) continue;
          if (attackKind === 'melee') {
            part.position.z = rp.z + 0.32 * attackPulse;
            part.rotation.x = rr.x - 1.15 * attackPulse;
            part.rotation.y = rr.y + 0.32 * attackPulse;
          } else {
            part.position.z = rp.z - 0.28 * attackPulse;
            part.position.y = rp.y + 0.06 * attackPulse;
            part.rotation.x = rr.x - 0.2 * attackPulse;
          }
        }
      }
      if (rykus) {
        const source = railTarget ? this._muzzlePoint({
          fromId: u.id, fx: u.x, fz: u.z, tx: railTarget.x, tz: railTarget.z,
        }, 'sniper') : null;
        syncRykusTells(rykus, rec.mesh, {
          channel, target: railTarget, source,
          groundY: (x, z) => this.map.groundY(x, z),
        });
      }
      if (u.hero) {
        if (u === this.myHero()) {
          const shells = rec.mesh.userData.occlusionShells ||= installHeroOcclusionShell(rec.mesh.userData.body);
          // Bound checks are presentation-only and cached at 10 Hz, not a scene raycast.
          if (t >= (rec.occlusionCheckAt || 0)) {
            rec.occlusionCheckAt = t + .1;
            rec.occluded = terrainOccludesHero(this.map, this.camera.position, rec.mesh.position)
              || (!this.game.conquest && structuresOccludeHero(this.buildingMeshes.values(), this.camera.position, rec.mesh.position));
          }
          for (const shell of shells) shell.visible = !u.dead && !!rec.occluded;
        }
        const wantOp = u.stealth ? 0.3 : 1;
        if (rec.op !== wantOp) {
          rec.op = wantOp;
          rec.mesh.traverse((o) => {
            if (o.isMesh && !o.userData.keepOpacity) {
              o.material.transparent = true;
              if (captainPose) o.material.forceSinglePass = true;
              o.material.opacity = wantOp;
            }
          });
          for (const o of rec.mesh.userData.outlines || []) o.visible = wantOp === 1;
        }
        const aura = rec.mesh.userData.aura;
        if (aura) {
          const fill = rec.mesh.userData.auraFill;
          const pulse = rec.mesh.userData.auraPulse;
          const visible = !u.stealth; // veiled heroes hum nothing
          const rank = u.auraRank || 0;
          const radius = u.auraRadius || aura.userData.baseRadius || 1;
          for (const part of [aura, fill, pulse]) {
            if (!part) continue;
            part.visible = visible;
            const base = part.userData.baseRadius || radius;
            part.scale.setScalar(radius / base);
          }
          aura.material.opacity = 0.10 + rank * 0.018 + Math.sin(t * 2.2 + u.id) * 0.015;
          if (fill) fill.material.opacity = rank ? 0.035 + rank * 0.018 + Math.sin(t * 1.3 + u.id) * 0.01 : 0.02;
          if (pulse) {
            pulse.rotation.z = t * (0.28 + rank * 0.04);
            pulse.material.opacity = rank ? 0.055 + rank * 0.012 : 0.025;
          }
        }
        const weave = rec.mesh.userData.weave;
        if (weave) {
          weave.visible = u.weaveT > 0 && !u.dead;
          if (weave.visible) {
            weave.children.forEach((ring, i) => {
              ring.rotation.z = t * (i % 2 ? -4.8 : 4.2) + i * 1.7;
              ring.material.opacity = 0.58 + Math.sin(t * 8 + i) * 0.22;
            });
            const last = rec.weaveTrail || { x: u.x, z: u.z, t: 0 };
            last.t -= dt;
            if (last.t <= 0 && ((u.x - last.x) ** 2 + (u.z - last.z) ** 2) > 0.04) {
              this.stream(last.x, 0.35, last.z, u.x, 0.35, u.z,
                { count: 7, color: 0x72cfff, size: 0.55, life: 0.42 });
              this.burst(u.x, 0.35, u.z,
                { count: 5, color: 0x7dffb2, speed: 0.35, life: 0.48, size: 0.58, up: 0.35, spread: 0.55 });
              last.x = u.x; last.z = u.z; last.t = 0.055;
            }
            rec.weaveTrail = last;
          } else rec.weaveTrail = null;
        }
      }
      const affected = rec.mesh.userData.affected;
      if (affected) {
        affected.visible = !!(u.auraSources && u.auraSources.length) && !u.dead;
        affected.material.opacity = 0.34 + Math.sin(t * 4.6 + u.id) * 0.12;
      }
    }
    this._marineCount = marinesSeen;
    for (const [id, rec] of this.unitMeshes) {
      if (!seen.has(id)) {
        const rig = rec.mesh.userData.arsenal;
        // Simulation removes a fallen hero immediately. Retain just the
        // visible figure for its collapse, never a target, aura or fog cue.
        const { captainPose, body, occlusionShells } = rec.mesh.userData;
        if (!jumping && captainPose && rec.u.dead && rec.mesh.visible && !hiddenByWeave(g, rec.u)
          && (!rivalInView(g, rec.u) || visibleInFog(vision, rec.u.x, rec.u.z))) {
          const reduced = this.motionPreference.matches;
          rec.fallTime = (rec.fallTime || 0) + dt;
          const progress = rec.fallTime / (reduced ? .2 : .91);
          if (progress < 1) {
            for (const child of rec.mesh.children) child.visible = child === body;
            for (const shell of occlusionShells || []) shell.visible = false;
            if (!reduced) captainPose({ time:t, down:Math.min(1,progress*1.19), fromLastPose:true });
            const fade = reduced ? progress : clamp((progress - .75) * 4, 0, 1);
            body.traverse(o => {
              if (o.isMesh && !o.userData.keepOpacity) o.material.opacity = (rec.op ?? 1) * (1 - fade);
            });
            continue;
          }
        }
        if (rec.destroyT > 0 && rig) {
          rec.destroyT -= dt;
          animateArsenal(rig, { ...rec.u, dead: true, moving: false }, {
            time: t, dt, attack: 0, hit: Math.max(0, rec.destroyT),
          });
          if (rec.destroyT > 0) continue;
        }
        this.scene.remove(rec.mesh);
        this._disposeObject3D(rec.mesh);
        this.unitMeshes.delete(id);
      }
    }
  }

  // ---------------- wave markers ----------------

  _setWaveMarkers(spots) {
    this._clearWaveMarkers();
    for (const [x, z] of spots || []) {
      const gr = new THREE.Group();
      const pillar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.5, 1.4, 14, 10, 1, true),
        new THREE.MeshBasicMaterial({ color: 0xff3c2e, transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide }),
      );
      pillar.position.set(x, 7, z);
      gr.add(pillar);
      const ringGeo = new THREE.RingGeometry(2.2, 2.7, 40);
      ringGeo.rotateX(-Math.PI / 2);
      const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: 0xff3c2e, transparent: true, opacity: 0.5, depthWrite: false }));
      ring.position.set(x, 0.06, z);
      gr.add(ring);
      gr.userData.ring = ring;
      gr.position.y = this.map.groundY(x, z);
      this.scene.add(gr);
      this.waveMarkers.push(gr);
    }
  }

  _clearWaveMarkers() {
    for (const m of this.waveMarkers) {
      this.scene.remove(m);
      this._disposeObject3D(m);
    }
    this.waveMarkers = [];
  }

  _clearNodeMarkers() {
    for (const m of this.nodeMarkers || []) {
      this.scene.remove(m);
      this._disposeObject3D(m);
    }
    this.nodeMarkers = null;
  }

  // A short red pulse over a hive that just mustered — the player should always
  // be able to see where the next push is coming from.
  _pingHive(x, z) {
    // Throttled: hives muster constantly, and a minimap that never stops
    // flashing tells the player nothing.
    const now = this.game ? this.game.time : 0;
    if (this._hivePingT && this._hivePingT > now) return;
    this._hivePingT = now + 6;
    this.ui.addPing(x, z);
    this.tacticalVisuals.pulse(x, z, { color: 0xff493d, radius: 4.2, life: 1.5 });
  }

  _clearCrewYard() {
    if (this._crewYardMesh) {
      this._crewYardMesh.removeFromParent();
      this._disposeObject3D(this._crewYardMesh);
      this._crewYardMesh = null;
    }
    this._crewYardState = null;
    this._crewYardLayout = null;
  }

  _syncCrewYard() {
    const g = this.game, seat = this.myPlayer;
    if (!g?.builderOpening) return;
    const rally = g.stanceFor(seat) === 'rally' && (g.commanderBases ? g.commanderBases[seat]?.rally : g.armyRally);
    const rallyTile = rally ? Math.floor(rally.z) * this.map.size + Math.floor(rally.x) : -1;
    const prior = this._crewYardState;
    // Occupancy changes whenever a building rises or falls. Plot additions can
    // also reserve a surface before they are built.
    if (prior?.game === g && prior.seat === seat && prior.stamp === g._occStamp &&
        prior.plots === g.plots && prior.count === g.plots.length && prior.rallyTile === rallyTile) return;
    const hq = g.hqFor(seat);
    const keep = hq?.alive && g.plots.find(plot => plot.id === hq.plotId);
    let tiles = [];
    if (keep) {
      const workshops = g.plots.filter(plot => plot.kind === 'workshop' && g._ownsPlot(seat, plot));
      const live = new Set(g.buildings.filter(b => b.kind === 'workshop' && b.alive).map(b => b.plotId));
      const facilities = workshops.length ? workshops.filter(plot => live.has(plot.id)) : [keep];
      tiles = facilities.flatMap(plot => crewYardTiles(this.map, g.plots, keep, plot))
        .filter(({x, z}) => {
          const tile = z * this.map.size + x;
          return tile !== rallyTile && !g.occ[tile];
        });
    }
    const layout = tiles.map(({x, z, dx, dz}) => `${x},${z},${dx},${dz}`).join(';');
    if (layout !== this._crewYardLayout) {
      this._clearCrewYard();
      this._crewYardLayout = layout;
      if (tiles.length) {
        this._crewYardMesh = buildCrewYard(this.map, tiles, g.level.theme.terrain);
        this.scene.add(this._crewYardMesh);
      }
    }
    this._crewYardState = { game: g, seat, stamp: g._occStamp, plots: g.plots, count: g.plots.length, rallyTile };
  }

  // Small amber construction rig, distinct from armed troops.
  _syncBuilder(t) {
    const b=this.game?.commanderBases ? this.game.commanderBases[this.myPlayer]?.crew : this.game?.builders;
    if(!b||b.recover>0){if(this._builderMesh)this._builderMesh.visible=false;return;}
    if(!this._builderMesh){
      const crew=new THREE.Group();crew.name='colony-builder';
      const rig=new THREE.Group();
      const armor=new THREE.MeshStandardMaterial({color:0xe7b44c,roughness:.75});
      const dark=new THREE.MeshStandardMaterial({color:0x293c4b,roughness:.8});
      const light=new THREE.MeshBasicMaterial({color:0x8eeaff});
      const box=(w,h,d,x,y,z,mat)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);m.castShadow=true;rig.add(m);return m;};
      box(.7,.75,.5,0,.85,0,armor);box(.46,.4,.43,0,1.43,0,armor);box(.4,.12,.04,0,1.46,.23,light);
      box(.23,.55,.27,-.22,.27,0,dark);box(.23,.55,.27,.22,.27,0,dark);
      box(.23,.6,.23,-.49,.88,0,armor);box(.23,.6,.23,.49,.88,0,armor);
      box(.5,.48,.27,0,.94,-.4,dark);
      box(.2,.18,.7,.5,.62,.3,dark).name='construction-tool';
      const ring=new THREE.Mesh(new THREE.RingGeometry(.42,.5,20),new THREE.MeshBasicMaterial({color:0xe7b44c,side:THREE.DoubleSide,transparent:true,opacity:.7,depthWrite:false}));ring.rotation.x=-Math.PI/2;ring.position.y=.04;rig.add(ring);
      rig.scale.setScalar(.42);
      crew.add(rig);
      for (let i = 1; i < 4; i++) crew.add(rig.clone());
      const bar=new THREE.Mesh(new THREE.BoxGeometry(1.4,.08,.08),new THREE.MeshBasicMaterial({color:0xf0d78c}));
      bar.name='work-progress';bar.position.y=1.35;bar.visible=false;crew.add(bar);
      this._builderMesh=crew;
    }
    const m=this._builderMesh;if(!m.parent)this.scene.add(m);m.visible=true;
    m.position.set(b.x,this.map.groundY(b.x,b.z)+(b.status==='Travelling'?Math.abs(Math.sin(t*9))*.06:0),b.z);
    const working=['Building','Repairing','Rebuilding','Upgrading'].includes(b.status);
    const workers=m.children.filter(child=>child.name!=='work-progress');
    workers.forEach((rig,i)=>{
      rig.visible=i<(b.workers||1);
      rig.position.set(0,0,-i*.72);
      const tool=rig.getObjectByName('construction-tool');
      if(tool)tool.rotation.x=working?Math.sin(t*14+i)*.9-.4:0;
    });
    const bar=m.getObjectByName('work-progress');
    const plot=b.job&&this.game.plots.find(item=>item.id===b.job.id);
    const work=plot?.work?.owner==='crew'?plot.work:null;
    if(bar){
      bar.visible=!!(working&&work);
      if(work){
        const frac=Math.max(.05,Math.min(1,1-work.left/Math.max(.001,work.time)));
        bar.scale.set(frac,1,1);
        bar.position.set(0,1.55,0);
      }
    }
    if(b.route[0])m.rotation.y=Math.atan2(b.route[0][0]-b.x,b.route[0][1]-b.z);
  }

  _clearApprovedMarks() {
    this._zoneGame = null;
    if (this._zoneMarks) {
      this._zoneMarks.removeFromParent();
      this._disposeObject3D(this._zoneMarks);
      this._zoneMarks = null;
    }
  }

  _syncApprovedMarks() {
    const g=this.game;
    const crew=g?.commanderBases?g.commanderBases[this.myPlayer]?.crew:g?.builders;
    const ids=crew?.approved||[];
    const key=ids.join(',');
    if(this._zoneKey===key&&this._zoneGame===g)return;
    this._clearApprovedMarks();
    this._zoneKey=key;this._zoneGame=g;
    if(!ids.length||!this.map)return;
    const group=new THREE.Group();group.name='approved-zones';
    for(const id of ids){
      const plot=g.plots.find(item=>item.id===id);if(!plot)continue;
      const radius=Math.max(.7,(plot.size||1)*.42);
      const ring=new THREE.Mesh(new THREE.RingGeometry(radius,radius+.14,28),new THREE.MeshBasicMaterial({color:0xe7b44c,transparent:true,opacity:.45,depthWrite:false,side:THREE.DoubleSide}));
      ring.rotation.x=-Math.PI/2;
      ring.position.set(plot.cx,this.map.groundY(plot.cx,plot.cz)+.08,plot.cz);
      group.add(ring);
    }
    this._zoneMarks=group;this.scene.add(group);
  }

  _clearCombatCues() {
    for (const mesh of this._combatCues || []) {
      mesh.removeFromParent();
      this._disposeObject3D(mesh);
    }
    if (this._aimRibbon) {
      this._aimRibbon.mesh.removeFromParent();
      this._disposeObject3D(this._aimRibbon.mesh);
      this._aimRibbon = null;
    }
    this._combatCues = [];
    this._combatCueGame = null;
  }

  // Outline the one object the local hero can act on; presentation only.
  _updateCombatCues(dt = 0) {
    const g=this.game;
    if(this._combatCueGame!==g) {
      this._clearCombatCues();
      this._combatCueGame=g;
    }
    if (this._aimRibbon) this._aimRibbon.mesh.visible = false;
    for(const mesh of this._combatCues)mesh.visible=false;
    if(!g)return;
    const vision=fogVisionSources(g),visible=(x,z)=>vision.some(v=>Math.hypot(v.x-x,v.z-z)<v.radius);
    let index=0;
    const cue=(x,z,r,color,opacity=.8,publicPost=false)=>{
      if(index>=48)return;
      let mesh=this._combatCues[index];
      const thin = publicPost || !!(g.conquest && r >= 4);
      if (!mesh || mesh.userData.publicPost !== publicPost || mesh.userData.thin !== thin) {
        if (mesh) { mesh.removeFromParent(); mesh.geometry.dispose(); mesh.material.dispose(); }
        const geo=new THREE.RingGeometry(thin ? .975 : .86,1,64);geo.rotateX(-Math.PI/2);
        mesh=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color,transparent:true,depthTest:!publicPost,depthWrite:false,side:THREE.DoubleSide}));
        mesh.userData.publicPost = publicPost;
        mesh.userData.thin = thin;
        // Only a public landmark requested by this team draws over fog.
        if (publicPost) mesh.renderOrder = 10001;
        this._combatCues[index] = mesh;
      }
      if(!mesh.parent)this.scene.add(mesh);
      mesh.visible=true;mesh.position.set(x,this.map.groundY(x,z)+.13,z);
      mesh.scale.setScalar(r);mesh.material.color.setHex(color);mesh.material.opacity=opacity;
      index++;
    };
    if (g.conquest) {
      const call = calledPost(g, this.myPlayer);
      if (call) {
        const pulse = this._portraitMotion.matches ? .5 : (g.time * .8) % 1;
        cue(call.x, call.z, call.radius + .7 + pulse, 0x8ae1ff, .96 - pulse * .55, true);
      }
      const drag = this._boxDrag;
      if (drag?.post && drag.touch && !drag.moved) {
        const progress = Math.min(1, (performance.now() - drag.downAt) / HOLD_TO_CALL_MS);
        if (progress > .28) cue(drag.post.x, drag.post.z, drag.post.radius * progress, 0x8ae1ff, .9, true);
      }
    }
    // Actual pending impacts, not event timers: pause/restore/Watch agree.
    for(const enemy of g.zombies) {
      const hit=enemy.windup;
      if (enemy.dead || !hit || !visible(hit.x, hit.z)) continue;
      // A retreat can put the Regent in fog before the marked ground leaves sight.
      if (hit.kind !== 'regent' && !visible(enemy.x, enemy.z)) continue;
      const p=1-hit.t/hit.duration;
      cue(hit.x,hit.z,hit.r,hit.kind==='acid'?0xdfff55:0xff7844,.95);
      cue(hit.x,hit.z,Math.max(.15,hit.r*p),0xffffff,.65);
    }
    const hero = this.myHero();
    const targetId = hero?.orderId ?? hero?.focusId ?? (hero?.attack?.rival ? hero.attack.id : null);
    const target = targetId != null ? combatTarget(g, hero, targetId) : hero?.target;
    if(hero&&!hero.dead&&(this._attackMoveArmed||hero.attack||hero.orderKind==='attack'||hero.orderKind==='hold'))
      cue(hero.x,hero.z,g.heroRange(hero),0x7edac1,.25);
    if(hero?.attack)cue(hero.x,hero.z,.65,0xffd27a,.35+.6*(1-hero.attack.t/hero.attack.duration));
    if (hero?.dead && this.pendingAbility != null) this._cancelAim();
    let marked = null;
    if (g.conquest) {
      const p = this._pointer;
      const live = hero && !hero.dead && !g.over && !this.replay && !this.paused && this.mpRole !== 'spectator';
      const world = live && p?.in && !this._boxDrag && document.elementFromPoint(p.x,p.y) === this.canvas;
      const aiming = this.pendingAbility != null || this._zoneArmed || this._rallyArmed;
      // Keep the chosen patch marked while the local caster closes the gap.
      const order = live && !aiming && hero.spells?.approach;
      if (order && order.id == null && visible(order.x, order.z)) {
        cue(order.x, order.z, heroAbility(hero.def, order.slot)?.radius || .75, 0xffbc51, .88);
      }
      const hovered = world && !aiming && this._visibleOpponentAt({ clientX:p.x, clientY:p.y },
        this.canvas.getBoundingClientRect(), vision);
      if (hovered) {
        cue(hovered.x, hovered.z, hovered.hero ? 1.16 : .72, 0xff8059, .93);
        marked = hovered;
      }
      const mode = !world ? '' : aiming ? 'aim' : hovered || this._attackMoveArmed ? 'attack' : 'move';
      if (this.canvas.dataset.order !== mode) this.canvas.dataset.order = mode;
    }
    if(hero&&!hero.dead&&this.pendingAbility!=null){
      const ab = heroAbility(hero.def, this.pendingAbility);
      if (ab?.range && ab.key !== 'assassinate') cue(hero.x, hero.z, ab.range, 0x7edac1, .4);
      if (ab?.crossBandBonus) {
        cue(hero.x, hero.z, 4, 0xcba0ff, .45);
        cue(hero.x, hero.z, 7, 0xffcf8a, .45);
        for (const { target, crossed } of faultlineMarks(g, hero, ab)) {
          if (!visible(target.x, target.z)) continue;
          const r = target.hero ? 1.15 : .75;
          cue(target.x, target.z, r, crossed ? 0xffda78 : 0xd1acff, .95);
          if (crossed) cue(target.x, target.z, r + .34, 0xfff7cf, .9);
        }
      }
      let advice = '';
      const ribbon = () => {
        this._aimRibbon ||= createAimRibbon();
        if (!this._aimRibbon.mesh.parent) this.scene.add(this._aimRibbon.mesh);
        return this._aimRibbon;
      };
      const cursor = this._touchAim || (this._pointer?.in && this._pointer);
      if (ab && (g.conquest || hero.key === 'nightshed') && (this._padCast || (cursor
        && document.elementFromPoint(cursor.x, cursor.y) === this.canvas))) {
        const { input, target: point, approach, warning } = this._padCast
          ? this._padAim(hero,ab,this._padCast.aim,vision)
          : this._spellAim({
            clientX: cursor.x, clientY: cursor.y, pointerType: this._touchAim ? 'touch' : 'mouse',
          }, hero, ab, vision);
        if (point) {
          const ink = approach ? 0xffbc51 : 0x72faff;
          if (approach) {
            advice = 'Step into range and cast.';
            const dx = approach.x - hero.x, dz = approach.z - hero.z, length = Math.hypot(dx,dz);
            for (let i=.65; i<length-.5; i+=.55) cue(hero.x+dx*i/length, hero.z+dz*i/length, .13, ink);
            cue(approach.x, approach.z, .42, ink, .95);
          }
          if (ab.target === 'enemy') {
            marked = point;
            cue(point.x, point.z, point.hero ? 1.18 : .78, ink, .98);
            if (ab.radius) cue(point.x, point.z, ab.radius, ink, .58);
          } else if (ab.spell === 'fan' || ab.spell === 'wave' || ab.pathStrike) {
            const end = ribbon().draw(this.map, hero, point, ab);
            if (end && ab.endRadius) cue(end.x, end.z, ab.endRadius, 0x98ffdf, .84);
          } else if (ab.spell === 'stride') {
            const dx = point.x - hero.x, dz = point.z - hero.z, length = Math.hypot(dx, dz);
            for (let i = 1; i < length - .65; i += .7) cue(hero.x + dx * i / length, hero.z + dz * i / length, .14, 0x98ffdf);
            cue(point.x, point.z, .65, 0x98ffdf, .95);
            const impact = ab.key === 'windstep' ? hero : point;
            if (ab.radius) cue(impact.x, impact.z, ab.radius, ab.color, .75);
          } else {
            if (ab.core) cue(point.x, point.z, ab.core, 0x98ffdf, .84);
            if (ab.spell === 'tide' && (point.x !== hero.x || point.z !== hero.z)) {
              ribbon().draw(this.map, hero, point, ab);
            }
            cue(point.x, point.z, ab.radius || .75, approach ? ink : ab.color || 0x8dffe5, .9);
          }
          if (g.conquest && !approach) advice = masteryAim(g,hero,ab,point,visible,cue);
        } else if (input && g.conquest && ab.target === 'point') {
          cue(input.x, input.z, .65, 0xff7788, .82);
          advice = warning?.hint;
          if (warning?.hit) ribbon().drawStop(this.map, hero, warning.hit);
        }
      }
      if (advice) {
        this._stepHint ||= this.ui.banners?.aim || ab.name;
        const message = ab.name + ' · ' + advice;
        if (message !== this.ui.banners?.aim) setBannerAim(this.ui, message);
      } else if (this._stepHint) {
        setBannerAim(this.ui, this._stepHint);
        this._stepHint = null;
      }
    }
    for(const caster of g.heroes)for(const e of caster.spells?.effects||[]){
      if (!g.conquest && (e.kind === 'blast' || e.kind === 'zone' || e.kind === 'ward') && e.key !== 'shrapnel' && visible(e.x, e.z)) {
        cue(e.x, e.z, e.radius, e.color || (e.delay > 0 ? 0xffce68 : 0x7edac1), .65);
        if (e.key === 'phase_brake' || e.key === 'compression_well') {
          const delay = caster.def.abilities[e.slot].delay;
          if (e.delay > 0) {
            cue(e.x, e.z, Math.max(.15, e.radius * (1 - e.delay / delay)), 0xf0d6ff, .7);
            if (caster.key === 'nightshed') cue(e.x, e.z, Math.max(.38, e.radius * e.delay / delay),
              e.key === 'phase_brake' ? 0xa8f1ff : 0xd8a7ff, .96);
          }
        }
      }
      if (!g.conquest && (e.kind === 'reinforce' || e.kind === 'redeploy') && visible(e.x, e.z)) {
        cue(e.x, e.z, e.radius, e.color, .9);
      }
    }
    if (hero && !hero.dead && target && !target.dead && !hiddenByWeave(g,target) && visible(target.x,target.z)) {
      const chosen = hero.orderId === target.id || hero.focusId === target.id;
      cue(target.x, target.z, target.hero ? .93 : .45, chosen ? 0xffc44c : 0xff7777, .95);
    }
    if (g.conquest) {
      markRivalTag(this, marked);
      syncFieldZones(this, visible);
      // Intermediate seek chunks must not establish a beat for channel
      // audio. Resume at the destination with a fresh timing baseline.
      if (!this.replay?.seeking) syncFieldMagic(this, visible);
    } else {
      syncTynorCues(this, g, hero, visible);
      syncNightshedEffects(this, g, visible, dt);
      syncRykusFields(this, g.heroes, visible, performance.now() / 1000);
    }
  }

  // Outline what the player selected: own units with a ring each, an
  // inspected enemy with a red one, else the plot the panel is about. This
  // is presentation state only; it never enters commands, snapshots, or
  // lockstep hashes.
  _updateTacticalSelection() {
    this._paintBattleSelectionSummary();
    this._paintBuildingFootprints();
    if(this._inspectRing)this._inspectRing.visible=false;
    let enemyShown=false;
    const selected=this.ui._battlePanel;
    if(selected?.mode==='unit' && selected.enemy && selected.game===this.game) {
      const unit=this.game.zombies.find(u=>u.id===selected.id)
        || this.game.units.find(u=>u.id===selected.id && rivalInView(this.game, u) && !hiddenByWeave(this.game,u));
      const visible=unit && !unit.dead && unit.hp>0 && fogVisionSources(this.game).some(v=>Math.hypot(v.x-unit.x,v.z-unit.z)<v.radius);
      if(visible) {
        if(!this._inspectRing){
          const geometry=new THREE.RingGeometry(.62,.73,32);geometry.rotateX(-Math.PI/2);
          this._inspectRing=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({color:0xff7777,transparent:true,opacity:.9,depthWrite:false}));
        }
        if(!this._inspectRing.parent)this.scene.add(this._inspectRing);
        this._inspectRing.visible=true;this._inspectRing.position.set(unit.x,this.map.groundY(unit.x,unit.z)+this._lift(unit)+.1,unit.z);
        enemyShown=true;
      }
    }
    // The selection: a ring under every own unit in it (gold for the hero).
    const alive=[],meshes=[];
    if(this.game && !this.replay) for(const id of this._selection){
      const unit=this.game.units.find(u=>u.id===id);
      if(!unit||unit.dead||unit.hp<=0)continue;
      alive.push(unit);
      const mesh=this.unitMeshes.get(unit.id)?.mesh;
      if(mesh)meshes.push(mesh);
    }
    this._paintSelectionRings(alive);
    if (alive.length) {
      const soft = !!this.game.conquest && alive.some(unit => unit.hero)
        && !this.ui.root.classList.contains('highContrast');
      this.tacticalVisuals.setSelection(meshes, soft ? 0xffe5a2 : 0x83e8ff, soft);
      return;
    }
    if(enemyShown){this.tacticalVisuals.setSelection([]);return;}
    if (this._buildingSelection.size) {
      const meshes = [...this.buildingMeshes.values()]
        .filter(({ b, mesh }) => b.alive && mesh.visible && this._buildingSelection.has(b.plotId))
        .map(({ mesh }) => mesh);
      const markers = [...this._buildingSelection].map(id => this.plotMeshes.get(id)?.group).filter(group => group?.visible);
      this.tacticalVisuals.setSelection([...meshes, ...markers], 0xffdf72);
      return;
    }
    const h = this.myHero();
    if (!this.game || !h || h.dead || this.game.phase !== 'live') {
      this.tacticalVisuals.setSelection([]);
      return;
    }
    // A selected plot outranks the plot underfoot: the panel is about it.
    // Gold regardless of where the hero stands — its orders work from anywhere.
    if (this._buildCardOpen && this._buildPlotId != null) {
      const plot = this.game.plots.find((p) => p.id === this._buildPlotId);
      if (plot && !this.game.plotLocked(plot) && this.game.firstSiegePlotVisible(plot)) {
        const meshes = [...this.buildingMeshes.values()]
          .filter(({ b, mesh }) => b.alive && mesh.visible && b.plotId === plot.id).map(({ mesh }) => mesh);
        if (!meshes.length) meshes.push(this.plotMeshes.get(plot.id)?.group);
        this.tacticalVisuals.setSelection(meshes, 0xffdf72);
        return;
      }
    }
    const target = this.game.buildTargetFor(h);
    if (!target) {
      this.tacticalVisuals.setSelection([]);
      return;
    }
    const building = [...this.buildingMeshes.values()].find((rec) => rec.b.plotId === target.plot.id);
    const plot = this.plotMeshes.get(target.plot.id);
    const color = target.act.mode === 'repair' || target.act.mode === 'rebuild' ? 0x75dfff
      : target.act.mode === 'branch' ? 0xd49aff : 0xffdf72;
    this.tacticalVisuals.setSelection([building ? building.mesh : plot?.group], color);
  }

  _clearBuildingFootprints() {
    if (!this._buildingFootprints) return;
    const { mesh } = this._buildingFootprints;
    this.scene.remove(mesh);
    mesh.geometry.dispose();
    mesh.material.dispose();
    this._buildingFootprints = null;
  }

  _paintBuildingFootprints() {
    const game = this.game;
    if (this.replay || !game || game.over) { this._clearBuildingFootprints(); return; }
    const selected = this._buildingSelection.size ? this._buildingSelection
      : this._buildCardOpen && this._buildPlotId != null ? new Set([this._buildPlotId]) : null;
    const plots = selected ? game.plots.filter(plot => selected.has(plot.id)
      && game._ownsPlot(this.myPlayer, plot) && !game.plotLocked(plot) && game.firstSiegePlotVisible(plot)) : [];
    const key = plots.map(plot => plot.id).join(',');
    if (this._buildingFootprints?.game === game && this._buildingFootprints.key === key) return;
    this._clearBuildingFootprints();
    if (!plots.length) return;
    const mesh = buildPlotOutline(plots, (x, z) => this.map.groundY(x, z));
    this.scene.add(mesh);
    this._buildingFootprints = { game, key, mesh };
  }

  _revealSelectedPlot(plot) {
    if (this._plotRevealKey === plot.id || !this.camera || this._boxDrag?.moved) return;
    this._plotRevealKey = plot.id;
    const rect = this.canvas.getBoundingClientRect();
    const points = new Map();
    const add = (x, z) => points.set(`${x},${z}`, new THREE.Vector3(x, this.map.groundY(x, z) + .2, z));
    for (const [x, z, nx, nz] of plotOutlineEdges([plot])) { add(x, z); add(nx, nz); }
    if (!points.size) return;
    const dx = Math.sin(this.camYaw), dz = Math.cos(this.camYaw);
    const sample = new THREE.Vector3();
    const groundAt = distance => Math.max(0, this.map.groundY(this.focus.x + dx * distance, this.focus.z + dz * distance));
    const projectBounds = distance => {
      const vertical = distance ? groundAt(distance) - this.focus.y : 0;
      const bounds = { left: Infinity, right: -Infinity, top: Infinity, bottom: -Infinity };
      for (const point of points.values()) {
        sample.set(point.x - dx * distance, point.y - vertical, point.z - dz * distance).project(this.camera);
        if (sample.z > 1) return null;
        const sx = rect.left + (sample.x + 1) * rect.width / 2;
        const sy = rect.top + (1 - sample.y) * rect.height / 2;
        bounds.left = Math.min(bounds.left, sx); bounds.right = Math.max(bounds.right, sx);
        bounds.top = Math.min(bounds.top, sy); bounds.bottom = Math.max(bounds.bottom, sy);
      }
      return { left: bounds.left - 4, right: bounds.right + 4, top: bounds.top - 4, bottom: bounds.bottom + 4 };
    };
    const initial = projectBounds(0);
    if (!initial || initial.right < 0 || initial.left > innerWidth || initial.top < 64) return;
    const covers = ['#command-deck', '#build-card'].map(selector =>
      this.ui.root.querySelector(selector).getBoundingClientRect());
    const shift = hudRevealDistance(projectBounds, covers, innerHeight, Math.min(20, this.camDist * .72));
    if (!shift) return;
    // Reopening a selection can reveal it again. Manual camera movement lasts.
    this._cameraPinned = false;
    this._recenter = false;
    this.focus.y = groundAt(shift);
    this.focus.x += dx * shift;
    this.focus.z += dz * shift;
  }

  _paintBattleSelectionSummary() {
    const game = this.game;
    const heroNow = this.myHero();
    this.ui.setHeroSelected(!!heroNow && this._selection.has(heroNow.id));
    if (!game || game.over || this.replay) { this.ui.showBattleSelection(''); return; }
    if (this._crewSelected) {
      const crew = game.commanderBases ? game.commanderBases[this.myPlayer]?.crew : game.builders;
      this.ui.showBattleSelection(crew ? `Builders · ${crew.workers || 1}` : 'Builders', crew ? builderStatus(game, crew) : '');
      return;
    }
    if (this._buildingSelection.size || (this._buildCardOpen && this._buildPlotId != null)) {
      const grouped = this._buildingSelection.size > 0;
      const plots = game.plots.filter(plot => grouped ? this._buildingSelection.has(plot.id) : plot.id === this._buildPlotId);
      if (grouped) {
        const built = new Set(game.buildings.filter(building => building.alive).map(building => building.plotId));
        const live = plots.filter(plot => this._isSelectableBuilding(plot, built));
        if (live.length !== this._buildingSelection.size) {
          this._selectBuildings(live.map(plot => plot.id));
          this._paintBattleSelectionSummary();
          return;
        }
        const label = plot => fortificationFamily(plot) === 'gate' ? 'Gate'
          : fortificationFamily(plot) === 'wall' ? 'Wall section' : PLOT_KINDS[plot.kind].name;
        const family = fortificationFamily(live[0]);
        const unit = family && live.every(plot => fortificationFamily(plot) === family)
          ? family === 'gate' ? 'gates' : 'wall sections' : 'buildings';
        if (game.isWholeFortificationWard(live, this.myPlayer)) {
          this.ui.showBattleSelection(wardLabel(live), `${live.reduce((sum, plot) => sum + plot.tiles.length, 0)} tiles`);
        } else this.ui.showBattleSelection(`${live.length} ${unit}`, this._summarizeSelected(live, label));
      } else if (plots[0] && game._ownsPlot(this.myPlayer, plots[0]) && !game.plotLocked(plots[0]) && game.firstSiegePlotVisible(plots[0])) {
        const plot = plots[0];
        const crew = game.commanderBases ? game.commanderBases[this.myPlayer]?.crew : game.builders;
        const marked = crew?.approved?.includes(plot.id) ? 'Auto-build approved' : 'Manual orders';
        const job = plot.work?.manualCrew ? 'Player order'
          : crew?.job?.id === plot.id && crew.reason ? builderJobReason(game, crew, plot) : marked;
        const details = fortificationFamily(plot)
          ? `${plot.tiles.length} tile${plot.tiles.length === 1 ? '' : 's'} · ${job}` : `${plot.tier ? 'Building' : 'Build site'} · ${job}`;
        this.ui.showBattleSelection(plot.name || PLOT_KINDS[plot.kind].name, details);
      } else this.ui.showBattleSelection('');
      return;
    }
    if (this._buildCardOpen && this._buildSiteIdx != null) {
      this.ui.showBattleSelection(game.map.sites[this._buildSiteIdx]?.name || 'Founding site');
      return;
    }
    const inspected = this.ui._battlePanel;
    if (inspected?.mode === 'unit' && inspected.enemy && inspected.game === game) {
      const enemy = game.zombies.find(unit => unit.id === inspected.id && !unit.dead && unit.hp > 0);
      this.ui.showBattleSelection(enemy && visibleInFog(fogVisionSources(game), enemy.x, enemy.z) ? enemy.def.name || 'Enemy' : '');
      return;
    }
    const units = game.units.filter(unit => this._selection.has(unit.id) && !unit.dead && unit.hp > 0);
    if (!units.length && game.conquest && heroNow?.dead) {
      this.ui.showBattleSelection('Returning', Math.ceil(heroNow.reviveT) + 's');
      return;
    }
    if (units.length > 1) this.ui.showBattleSelection(`${units.length} units`, this._summarizeSelected(units, unit => unit.def.name));
    else if (game.conquest && units[0]?.hero) {
      const key = units[0].key;
      const group = heroStories[key]?.group;
      this.ui.showBattleSelection(group, this.ui.guide && innerWidth <= 420 ? '' : battleRole(key).role);
    }
    else this.ui.showBattleSelection(units[0]?.def.name || '', units[0]?.hero ? 'Hero' : units.length ? 'Troop' : '');
  }

  _summarizeSelected(entries, labelFor) {
    const counts = new Map();
    for (const entry of entries) {
      const label = labelFor(entry);
      counts.set(label, (counts.get(label) || 0) + 1);
    }
    return [...counts].map(([label, count]) => `${count}× ${label}`).join(' · ');
  }

  // Rings under the selected units, pooled per unit id and capped like the
  // combat cues so a full army never costs a frame. A thick bright halo over a
  // faint disc, breathing slowly: the answer to "what have I selected" should be
  // readable from across the battlefield, not only from the HUD card.
  _paintSelectionRings(units) {
    const seen=new Set();
    const t=this.game?.time||0;
    for(const unit of units.slice(0,48)){
      seen.add(unit.id);
      let ring=this._selectionRings.get(unit.id);
      if(!ring){
        const group=new THREE.Group();
        const geometry=new THREE.RingGeometry(.58,.86,40);geometry.rotateX(-Math.PI/2);
        const halo=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({color:0x83e8ff,transparent:true,opacity:.95,depthWrite:false}));
        const disc=new THREE.Mesh(new THREE.CircleGeometry(.58,32).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0x83e8ff,transparent:true,opacity:.16,depthWrite:false}));
        group.add(halo,disc);
        this.scene.add(group);
        ring={group,halo,disc};
        this._selectionRings.set(unit.id,ring);
      }
      const color=unit.hero?0xffdf72:0x83e8ff;
      ring.halo.material.color.setHex(color);
      ring.disc.material.color.setHex(color);
      ring.group.scale.setScalar(this.motionPreference.matches ? 1 : 1+Math.sin(t*4+unit.id)*.05);
      ring.group.visible=true;ring.group.position.set(unit.x,this.map.groundY(unit.x,unit.z)+.1,unit.z);
    }
    for(const [id,ring] of this._selectionRings)if(!seen.has(id))ring.group.visible=false;
  }


  // Lane nodes: a capture ring and a banner in your colour, the hive's, or
  // nobody's. This is the front line made visible.
  _updateNodeMarkers(t) {
    const g = this.game;
    if (!g || !g.nodes || !g.nodes.length || g.phase === 'found') return;
    if (!this.nodeMarkers) {
      this.nodeMarkers = [];
      const cinder = usesCinderSiegeArt(g);
      for (const node of g.nodes) {
        if (node.offMap) continue;
        const gr = new THREE.Group();
        const ringGeo = new THREE.RingGeometry(SIEGE.captureRadius - 0.6, SIEGE.captureRadius, 44);
        ringGeo.rotateX(-Math.PI / 2);
        const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: 0xd8c07a, transparent: true, opacity: 0.35, depthWrite: false }));
        ring.position.set(node.x, 0.06, node.z);
        // The home node sits on the keep: its capture circle would ring the
        // castle like a target — the walls already say whose ground it is.
        const hq = (g.plots || []).find((p) => p.kind === 'hq');
        ring.visible = !(hq && Math.hypot(hq.cx - node.x, hq.cz - node.z) < SIEGE.captureRadius);
        gr.add(ring);
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 4.4, 6), toyMat({ color: 0x39332a }));
        pole.position.set(node.x, 2.2, node.z);
        gr.add(pole);
        const flag = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.8, 0.05), toyMat({ color: 0xd8c07a }));
        flag.position.set(node.x + 0.75, 3.8, node.z);
        gr.add(flag);
        const clearing = node.kind === 'clearing';
        const perMinute = PLOT_KINDS.kiln.tiers[0].income / SIEGE.incomePeriod * 60
          * (g.economy?.income ?? 1) * (1 + (g.relicMods?.income || 0));
        const label = this._makeLabelSprite(
          clearing ? String(node.name || '').toUpperCase() : (node.def ? node.def.icon : '🚩'),
          clearing ? `Field kiln · +${perMinute.toFixed(1)} gold/min` : String(node.name || '').toUpperCase(),
          clearing,
        );
        label.position.set(node.x, 5.4, node.z);
        label.scale.set(4.6, 2.3, 1);
        gr.add(label);
        gr.userData = { ring, flag, label, node };
        gr.position.y = this.map.groundY(node.x, node.z);
        if (cinder) {
          const beacon = buildCinderCampBeacon();
          beacon.position.set(node.x - 0.85, 4.6, node.z + 0.65);
          gr.add(beacon);
          gr.userData.beacon = beacon;
          gr.userData.campPlot = g.plots.find(plot => plot.nodeId === node.id);
          if (node.kind === 'ore' || node.kind === 'quarry') {
            const site = cinderLandmarkPosition(this.map, node);
            if (site) {
              const deposit = buildCinderDeposit(node.kind);
              deposit.position.set(site.x, site.y - gr.position.y, site.z);
              gr.add(deposit);
            }
          }
          dressObject(gr, this.tacticalVisuals?.preset?.materials !== 'lambert');
        }
        this.scene.add(gr);
        this.nodeMarkers.push(gr);
      }
    }
    for (const gr of this.nodeMarkers) {
      const { node, beacon, campPlot, ring, flag, label } = gr.userData;
      const powered = beacon && node.seen && node.owner === 'player' && campPlot?.tier > 0 && !campPlot.ruined;
      if (beacon) {
        beacon.visible = powered;
        label.position.y = powered ? 6.05 : 5.4;
      }
      // Grey until surveyed: the banner is there, but whose banner is not known.
      const col = !node.seen ? 0x76828d
        : node.owner === 'player' ? 0x59ff9c : node.owner === 'hive' ? 0xff3c2e : 0xd8c07a;
      const contested = node.cap > 0.05;
      ring.material.color.setHex(powered && !contested ? 0x7deaff : col);
      flag.material.color.setHex(col);
      ring.material.opacity = contested
        ? 0.3 + 0.5 * (0.5 + 0.5 * Math.sin(t * 9))
        : (node.owner === 'player' ? 0.34 : 0.2);
      flag.rotation.y = Math.sin(t * 2.2 + node.id) * 0.28;
    }
  }

  // ---------------- input ----------------

  _unitAimPoint(unit) {
    const height = this.map.groundY(unit.x, unit.z) + this._lift(unit) + arsenalHeight(unit);
    return new THREE.Vector3(unit.x, height + (unit.def.air ? .1 : unit.hero ? 1.3 : .9), unit.z);
  }

  _unitPointerHit(unit, e, rect, label) {
    // A nameplate specifies the candidate, never permission to target it.
    // Keep the same sight, cover and cast checks as a silhouette pick.
    if (label && unit !== label) return null;
    const world = this._unitAimPoint(unit);
    const screen = world.clone().project(this.camera);
    if (screen.z < -1 || screen.z > 1) return null;
    if (label) return { world, distance:0 };
    const dx = e.clientX - rect.left - (screen.x + 1) * rect.width / 2;
    const dy = e.clientY - rect.top - (1 - screen.y) * rect.height / 2;
    if (this.game.conquest && unit.hero) {
      const crown = world.clone();
      crown.y += 1.04;
      crown.project(this.camera);
      return { world, distance:silhouetteDistance(dx, dy, (crown.x - screen.x) * rect.width / 2,
        (screen.y - crown.y) * rect.height / 2, e.pointerType === 'touch') };
    }
    return { world, distance:Math.hypot(dx, dy) };
  }

  _padAim(hero, ability, stick, vision = fogVisionSources(this.game)) {
    const rect = this.canvas.getBoundingClientRect();
    return padAim(this.game,hero,ability,vision,stick,unit => {
      const world = this._unitAimPoint(unit);
      const p = world.clone().project(this.camera);
      if (Math.max(Math.abs(p.x),Math.abs(p.y),Math.abs(p.z)) > 1) return null;
      const x = rect.left + (1+p.x)*rect.width/2, y = rect.top + (1-p.y)*rect.height/2;
      return document.elementFromPoint(x,y) === this.canvas ? world : null;
    }, world => this._enemyBehindCover(world));
  }

  _spellAim(e, hero, ability, vision, rect = this.canvas.getBoundingClientRect()) {
    const label = ability.target === 'enemy' ? rivalTagAt(this,e) : null;
    return resolveSpellAim(this.game, hero, ability, vision, {
      touch: e.pointerType === 'touch',
      stepIn: !!this.game.conquest,
      project: unit => this._unitPointerHit(unit, e, rect, label),
      covered: world => this._enemyBehindCover(world),
      ground: () => this._groundUnderPointer(e, rect, { terrainOnly: true }),
    });
  }

  _cancelAim() {
    this.canvas.removeAttribute('data-aiming');
    this._touchAim = this._padCast = null;
    this.pendingAbility = null;
    this._stepHint = null;
    setBannerAim(this.ui);
  }

  // Return a selection pick only when no spell owns the click.
  _battlePick(e, quick = false) {
    const rect = this.canvas.getBoundingClientRect(), vision = fogVisionSources(this.game);
    if (this.pendingAbility != null) {
      const slot = this.pendingAbility, hero = this.myHero(), ab = heroAbility(hero?.def, slot);
      if (!hero || hero.dead || !ab) return this._cancelAim();
      const barrier = this.game.conquest && castBarrier(hero, slot, CAST_AHEAD, this.game);
      if (barrier) {
        this.ui.showFieldBanner(barrier, 'info', 1300);
        return this._cancelAim();
      }
      const { input, target, warning } = !e && this._padCast
        ? this._padAim(hero,ab,this._padCast.aim,vision)
        : this._spellAim(e,hero,ab,vision,rect);
      if (!target) {
        const hint = warning?.hint || aimHint(ab);
        if (this.game.conquest && !quick) {
          if (warning) this._stepHint ||= ab.name + ' · ' + aimHint(ab);
          setBannerAim(this.ui, ab.name + ' · ' + hint);
        } else this.ui.showFieldBanner(hint, 'info', 1500);
        return;
      }
      this._castWhenReady(hero, slot, input);
      return this._cancelAim();
    }

    const label = rivalTagAt(this,e);
    let best = null, closest = 26;
    for (const [actors, enemy] of [[this.game.units, false], [this.game.zombies, true]]) for (const unit of actors) {
      if (unit.dead || unit.hp <= 0 || hiddenByWeave(this.game, unit)) continue;
      const rival = rivalInView(this.game, unit);
      if ((enemy || rival) && !visibleInFog(vision, unit.x, unit.z)) continue;
      const hit = this._unitPointerHit(unit, e, rect, label);
      if (!hit || hit.distance >= closest || (rival && this._enemyBehindCover(hit.world))) continue;
      closest = hit.distance;
      best = { unit, enemy: enemy || rival, world: hit.world };
    }
    return { rect, best, closest };
  }

  _setupInput() {
    const cv = this.canvas;
    // Return pointer users to the field. Otherwise Space after a click
    // reactivates the focused control (Start has already become Retry).
    // Keep native keyboard activation and dialog focus intact.
    this.ui.root.addEventListener('click', (e) => {
      if (!e.detail || !this.game?.conquest || this.replay) return;
      const button = e.target.closest?.('button');
      if (button === document.activeElement && button?.closest('#hero-practice, #topbar, #command-deck, #minimap-wrap')
          && !button.closest('dialog')) button.blur();
    }, true);
    window.addEventListener('keydown', (e) => {
      queueMicrotask(() => this.pointerLock?.sync());
      if (document.querySelector?.('#social-panel[open], #friend-party-dialog[open], #a-join-dialog[open], #hero-hall[open], #hero-teams[open], #war-orders[open], #outpost-menu[open], #field-scoreboard[open], #field-report[open]')) return;
      const k = bindKey(e);
      if (!e.repeat && this._padActive) {
        this._padActive = false;
        this._heroPad?.reset();
        if (this._padCast && k !== 'escape') this._cancelAim();
      }
      if (e.repeat) {
        const typing = e.target && (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable);
        if (this.game && !typing) {
          const repeatAct = actionFor(this.binds(), k, 'battle');
          if (repeatAct) e.preventDefault();
        }
        return;
      }
      if (e.target && (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable)) {
        if (e.key === 'Escape') e.target.blur();
        return;
      }
      // Let native buttons handle activation without also building/dodging or opening chat.
      if (e.target?.tagName === 'BUTTON' && (k === ' ' || k === 'enter')) return;
      // A finished Conquest match belongs to its result buttons. Escape
      // must not replace them with the in-game pause menu.
      if (this.game?.conquest && this.game.over && !this.replay) return;
      if (this.ui.banners?.panKey(actionFor(this.binds(), k, 'battle'))) {
        e.preventDefault();
        return;
      }
      this.keys.add(k);
      if (this.game && k === 'enter' && this.netMode) {
        e.preventDefault();
        this.ui.openGameChat();
        return;
      }
      // Character info shortcuts work from the menus between missions.
      if (!this.game && actionFor(this.binds(), k, 'hub') === 'character_sheet' && this.ui._sheetCharacter?.()) {
        e.preventDefault();
        this.ui.showCharacterSheet('gear');
        return;
      }
      if (!this.game && actionFor(this.binds(), k, 'hub') === 'lattice_panel' && this.ui._sheetCharacter?.()) {
        e.preventDefault();
        this.ui.showCharacterSheet('lattice');
        return;
      }
      // Menus keep native Tab focus traversal. Character shortcuts remain above.
      if (!this.game && actionFor(this.binds(), k, 'hub') === 'menu') {
        e.preventDefault();
        this.ui.back();
        return;
      }
      if (!this.game) return;
      // Every in-battle key goes through the binding table. Nothing here
      // knows a letter, so the scheme, the Settings screen and the help page
      // cannot drift apart.
      const binds = this.binds();
      // Scoped: the battle loop can only ever pick an action that listens in a
      // battle. Conflict detection guarantees no two of those share a key.
      const act = actionFor(binds, k, 'battle');
      if (this.game.conquest && (this.replay || this.mpRole === 'spectator')
          && !['menu', 'mute', 'pause', 'camera_center', 'camera_ally', 'camera_keep'].includes(act)) return;
      if (act === 'menu' && this.ui.banners?.cancel()) {
        e.preventDefault();
        this._boxDrag = null;
        this._paintSelectBox(null);
        return;
      }
      const intent = pauseIntent({ paused: this.paused, menuOpen: this.ui.pauseOpen, action: act });
      if (intent === 'resume-menu') { e.preventDefault(); this.closePauseMenu(); return; }
      if (intent === 'resume') { e.preventDefault(); this.setSpeed(0); return; }
      if (intent === 'open-menu') { this.togglePauseMenu(); return; }
      if (this.paused) return;
      switch (act) {
        case 'outposts':
          if (this.game.conquest && !this.replay && this.ui.overlayHidden()) {
            e.preventDefault();
            this.ui.banners?.outposts?.show();
          }
          break;
        case 'hero_upgrade':
          if (this.game.conquest && !this.replay && this.ui.overlayHidden()) {
            e.preventDefault();
            this.ui.banners?.toggleUpgrade();
          }
          break;
        case 'dodge': {
          e.preventDefault();
          this._dodge();
          break;
        }
        case 'ability1': case 'ability2': case 'ability3': case 'ability4': {
          e.preventDefault();
          // U gives keyboard focus to the picker. Spend on the visible
          // slot even if it is passive. Never cast through a locked choice.
          if (this.game.conquest && this.ui._upgradesOpen && !this.replay &&
              e.target?.closest?.('#upgradepanel') && this.ui.overlayHidden()) {
            const option = this.ui.root.querySelector('#upgradepanel [data-position="' + (Number(act.at(-1)) - 1) + '"]');
            if (option) {
              if (!option.disabled) option.click();
              break;
            }
          }
          const def = this.myHero()?.def;
          const slot = castSlot(act, isHeld(binds, this.keys, 'second_bar'), def);
          if (slot != null && !heroAbility(def, slot)?.passive) this.tryCast(slot, true);
          break;
        }
        case 'hero_stop': case 'hero_hold':
          e.preventDefault();
          this._attackMoveArmed = this._zoneArmed = this._rallyArmed = false;
          this._cancelAim();
          this._clearOrderMarker();
          this.issue({t:'hhalt',p:this.myPlayer,k:act==='hero_stop'?'stop':'hold'});
          this.ui.showFieldBanner(act==='hero_stop'?'Stopped':'Holding position', 'info', 900);
          break;
        case 'attack_move':
          e.preventDefault();
          this.ui.banners?.cancel();
          this._cancelAim();
          this._rallyArmed = this._zoneArmed = false;
          this._attackMoveArmed = !this._attackMoveArmed;
          if (!this.game.conquest) this.ui.showFieldBanner(this._attackMoveArmed
            ? 'Attack-move armed. Click the ground, an enemy, or the minimap.' : 'Attack-move cancelled.', 'info', 1600);
          break;
        case 'camera_center':
          e.preventDefault();
          this._beginCameraHold();
          break;
        case 'select_hero':
          e.preventDefault();
          this._onSelectHeroKey();
          break;
        case 'camera_ally':
          e.preventDefault();
          this._lookAtAlly();
          break;
        case 'camera_keep':
          e.preventDefault();
          this._lookAtKeep();
          break;
        case 'build':
          e.preventDefault();
          if (this._canFoundHere()) this._tryFound();
          else this._onBuildKey(false);
          break;
        case 'build_alt':
          e.preventDefault();
          this._onBuildKey(true);
          break;
        case 'cancel_build':
          e.preventDefault();
          this._cancelBuildSelection();
          break;
        case 'stance_defend': e.preventDefault(); this._orderStance('defend'); break;
        case 'stance_follow': e.preventDefault(); this._orderStance('guard'); break;
        case 'stance_push': e.preventDefault(); this._orderStance('attack'); break;
        case 'stance_rally': e.preventDefault(); this._armRally(); break;
        case 'workers_develop': case 'workers_maintain': case 'workers_fortify': case 'workers_expand':
        case 'workers_economy': case 'workers_defense': case 'workers_troops': case 'workers_workshop':
          e.preventDefault();
          if (!this.game.commanderBases && this.myPlayer !== 0) this.ui.showFieldBanner('The host directs the shared colony crew.', 'info', 1600);
          else {
            const crew = this.game.commanderBases ? this.game.commanderBases[this.myPlayer]?.crew : this.game.builders;
            if (crew) this.issue({ t: 'builderOrder', s: act.slice(8), p: this.myPlayer });
            else this.ui.showFieldBanner('Found your colony before directing workers.', 'info', 1600);
          }
          break;
        case 'workers_approve':
          e.preventDefault();
          this._armZone();
          break;
        case 'tower_priority': this.issue({ t: 'towerpri', p: this.myPlayer, ...(this._buildCardOpen && this._buildPlotId != null ? { id: this._buildPlotId } : {}) }); break;
        case 'drop_item': this.issue({ t: 'drop', p: this.myPlayer, i: -1 }); break;
        case 'swap_set': this.issue({ t: 'swapset', p: this.myPlayer }); break;
        case 'character_sheet': e.preventDefault(); this.ui.showCharacterSheet('gear'); break;
        case 'lattice_panel': e.preventDefault(); this.ui.showCharacterSheet('lattice'); break;
        case 'mute': this.audio.setMuted(!this.audio.muted); this.ui.setMuteUI(this.audio.muted); break;
        case 'pause': e.preventDefault(); this.setSpeed(0); break;
        case 'menu':
          if (this._earlyCast) { this._earlyCast = null; break; }
          if (this.ui.banners?.returnPlan) { this.ui.banners.returnPlan = null; break; }
          if (this.pendingAbility != null || this._attackMoveArmed || this._rallyArmed || this._zoneArmed) {this._cancelAim();this._attackMoveArmed=false;this._rallyArmed=false;this._zoneArmed=false;break;}
          if (this.game.conquest && this.myHero()?.spells?.approach) {
            this.issue({ t:'hhalt', p:this.myPlayer, k:'stop' });
            break;
          }
          if (this.game.conquest && this.ui.banners?.closeUpgrade()) break;
          // Esc peels one layer at a time: the selection, then the building
          // panel, then an inspected enemy, then the menu.
          if (this._crewSelected || ((this._selection.size || this._buildingSelection.size) && !this._heroIsOnlySelection())) { this._controlHero(); break; }
          if (this._buildCardOpen) { this._closeBuildPanel(); this._restoreHeroSelection(); break; }
          if(this.ui._battlePanel){this.ui._battlePanel=null;this.ui.root.querySelector('#battle-details').classList.add('hidden');}else this.togglePauseMenu(); break;
        default:
          break;
      }
    });
    window.addEventListener('keyup', (e) => {
      const k = bindKey(e);
      this.keys.delete(k);
      if (this.game && actionFor(this.binds(), k, 'battle') === 'camera_center') this._releaseCameraHold();
    });
    window.addEventListener('blur', () => {
      this._releaseBattleInput();
      this.pointerLock?.release();
    });
    window.addEventListener('contextmenu', (e) => {
      if (!this.game || this.game.over) return;
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      e.preventDefault();
    });

    cv.addEventListener('wheel', (e) => {
      if (!this.game) return;
      e.preventDefault();
      const pixels = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaMode === 2 ? e.deltaY * 400 : e.deltaY;
      const step = clamp(pixels, -100, 100) / 100 * 0.045;
      const base = this._camDistTarget ?? this.camDist;
      this._camDistTarget = clamp(base * (1 + step), 22, 95);
      if (this.missionIntro) this.missionIntro.held = true;
    }, { passive: false });

    cv.addEventListener('pointermove', (e) => {
      if (!this._replayDrag || e.pointerId !== this._replayDrag.id) return;
      this._replayDrag.dx += e.clientX - this._replayDrag.x;
      this._replayDrag.dy += e.clientY - this._replayDrag.y;
      this._replayDrag.x = e.clientX;
      this._replayDrag.y = e.clientY;
    });
    cv.addEventListener('pointerup', (e) => {
      if (this._replayDrag && e.pointerId === this._replayDrag.id) this._replayDrag = null;
    });
    cv.addEventListener('pointercancel', (e) => {
      if (this._replayDrag && e.pointerId === this._replayDrag.id) this._replayDrag = null;
    });
    cv.addEventListener('contextmenu', (e) => e.preventDefault());
    // Edge panning follows the pointer over the whole window: the top bar and
    // the command bar cover the screen edges, so the canvas alone never sees
    // the moves that matter. Leaving the window (or blurring it) stops the pan.
    trackWindowPointer(window, (x, y) => {
      if (this.pointerLock?.isLocked()) return;
      this._pointer = { x, y, in: true };
    }, () => {
      if (this._pointer) this._pointer.in = false;
      this._heroEdge?.reset();
    });
    this.pointerLock = createMatchPointerLock({
      canvas: cv,
      minimap: this.ui.root.querySelector('#minimap-top'),
      document,
      window,
      onCursor: (x, y, active) => {
        if (!active) {
          if (this._pointer) this._pointer.in = false;
          return;
        }
        this._pointer = { x, y, in: true };
      },
      view: () => ({
        // The browser requires a battlefield click before capturing the mouse.
        enabled: this.feel().lockMouse === true,
        playing: battlefieldAllowsLock(document, {
          inMatch: !!(this.game && !this._preparingBattlefield),
          over: !!this.game?.over,
          paused: !!this.paused,
          preparing: !!this._preparingBattlefield,
        }),
        coarse: !!window.matchMedia?.('(hover: none) and (pointer: coarse)')?.matches,
      }),
    });
    window.addEventListener('pointerdown', (e) => {
      if (this._padCast) this._cancelAim();
      this._heroPad?.reset();
      this._padActive = false;
      // A HUD press, like a field order, holds its spot until the
      // pointer moves away. The exposed rim still pans normally.
      if (this.game?.conquest && !this.replay && (e.target === cv || e.target.closest?.('button'))) {
        (this._heroEdge ||= new HeroCameraEdge()).commit({ x:e.clientX, y:e.clientY, in:true });
      }
    },true);
    cv.addEventListener('pointerdown', (e) => {
      if (this.replay && this.replay.follow === false && (e.button === 2 || e.button === 1)) {
        this._replayDrag = { x: e.clientX, y: e.clientY, dx: 0, dy: 0, id: e.pointerId };
        return;
      }
      this.audio.init();
      if (!this.game || this.game.over || !this.ui.root.querySelector('#overlay').classList.contains('hidden')) return;
      if (e.pointerType === 'touch' && !e.isPrimary) {
        if (this._touchAim) this._cancelAim();
        this._boxDrag = null;
        this._paintSelectBox(null);
        return;
      }
      if (e.button === 2 && this.pendingAbility != null) return this._cancelAim();
      if (e.button === 2 && this.ui.banners?.cancel()) return;
      if (e.button === 2 || (e.button === 0 && this.pendingAbility == null && (this._attackMoveArmed || this._rallyArmed))) {
        this._issuePointerOrder(e);
        return;
      }
      if (e.button !== 0 || this.replay || this.mpRole === 'spectator') return;
      // Finger aiming has no hover. Reserve the gesture until release so
      // a thumb can adjust the reticle without also moving or calling.
      if (e.pointerType === 'touch' && this.game.conquest && this.pendingAbility != null) {
        this._touchAim = { id: e.pointerId, x: e.clientX, y: e.clientY };
        if (e.isTrusted) cv.setPointerCapture?.(e.pointerId);
        return;
      }
      const hit = this._battlePick(e);
      if (!hit) return;
      let { rect, best, closest } = hit;
      // A press is always a potential box. What it means is decided on
      // release: no movement makes it a click (unit, plot, flag or clear
      // ground), movement makes it a box-select.
      const exactPlot = best && (closest > 8 || e.altKey)
        ? this._plotUnderPointer(e, { exactOnly: true }) : null;
      const startPlot = best
        ? (closest > 13 || exactPlot?.kind === 'wall' || e.altKey ? exactPlot : null)
        : this._plotUnderPointer(e);
      if (startPlot) best = null;
      const touch = e.pointerType === 'touch';
      const calling = this.ui.banners?.calling();
      const post = this.game.conquest && !this.paused && !this._zoneArmed && (touch || calling || e.shiftKey)
        ? postAt(this.game, this._groundUnderPointer(e, rect, {terrainOnly:true})) : null;
      this._boxDrag={id:e.pointerId,x:e.clientX,y:e.clientY,shift:e.shiftKey,moved:false,
        touch, calling, post, downAt: performance.now(),
        enemy:!!best?.enemy,unit:best?.unit||null,world:best?.world||null,
        zone:!!this._zoneArmed, ground:this._zoneArmed?this._groundUnderPointer(e, rect, {terrainOnly:true}):null,
        structure: startPlot && this._isSelectableBuilding(startPlot) ? startPlot : null};
      if (e.isTrusted && !this.pointerLock?.isLocked()) cv.setPointerCapture?.(e.pointerId);
    });
    cv.addEventListener('pointermove', (e) => {
      if (this._touchAim && this._touchAim.id === e.pointerId) {
        this._touchAim.x = e.clientX;
        this._touchAim.y = e.clientY;
        return;
      }
      if (!this._boxDrag || e.pointerId !== this._boxDrag.id) return;
      const threshold = this._boxDrag.touch && this._boxDrag.post ? 10 : 5;
      if (!this._boxDrag.moved && Math.hypot(e.clientX - this._boxDrag.x, e.clientY - this._boxDrag.y) < threshold) return;
      this._boxDrag.moved = true;
      this._paintSelectBox(this._boxDrag.x, this._boxDrag.y, e.clientX, e.clientY);
    });
    cv.addEventListener('pointerup', (e) => {
      if (this._touchAim && this._touchAim.id === e.pointerId) {
        this._touchAim = null;
        if (!this.game || this.game.over || this.paused || this.replay || this.mpRole === 'spectator'
          || !this.ui.overlayHidden() || document.elementFromPoint(e.clientX, e.clientY) !== cv) {
          return this._cancelAim();
        }
        this._battlePick(e);
        return;
      }
      if (!this._boxDrag || e.pointerId !== this._boxDrag.id) return;
      const drag = this._boxDrag;
      this._boxDrag = null;
      this._paintSelectBox(null);
      if (callGesture(drag, performance.now())) {
        if (!drag.calling || this.ui.banners?.calling()) this.ui.banners?.signal(drag.post.id);
        return;
      }
      if (drag.calling) return;
      if (drag.moved) {
        if (this._zoneArmed && drag.zone && drag.ground) {
          const end = this._groundUnderPointer(e, undefined, { terrainOnly: true });
          if (end) this._approveRect(drag.ground, end);
          return;
        }
        this._boxSelect(drag, e);
        return;
      }
      this._clickSelect(drag, e);
    });
    cv.addEventListener('pointercancel', () => {
      if (this._touchAim) this._cancelAim();
      this._boxDrag = null;
      this._paintSelectBox(null);
    });
  }

  // A press that did not move: a unit under the pointer is selected (an
  // enemy is only inspected; shift toggles an own unit), else the plot or
  // founding flag under it opens its panel. Open ground moves on touch and
  // clears the selection on mouse.
  _clickSelect(drag, e) {
    const rect=this.canvas.getBoundingClientRect();
    if (this._zoneArmed && !this.replay && e.button !== 2) {
      const plot = drag.structure || this._plotUnderPointer(e);
      if (plot && this.game._ownsPlot(this.myPlayer, plot)) this._toggleZone([plot.id]);
      else this.ui.showFieldBanner('Click one of your plots, or drag a box around them.', 'info', 1600);
      return;
    }
      if(!this.replay && this.game.level.castleFlagship && this.game.phase==='live'){
        const ray=new THREE.Raycaster();ray.setFromCamera(new THREE.Vector2(2*(e.clientX-rect.left)/rect.width-1,1-2*(e.clientY-rect.top)/rect.height),this.camera);
        const objects=[...this.buildingMeshes.values()].filter(r=>r.mesh.visible && r.mesh.userData.gatePlot != null).map(r=>r.mesh);
        const hit=ray.intersectObjects(objects,true)[0];
        let root=hit?.object;while(root && root.userData.gatePlot==null)root=root.parent;
        if(root && (ray.intersectObject(this.terrain.getObjectByName('terrain')||this.terrain,false)[0]?.distance??Infinity)>=hit.distance-.04){
          const plot=this.game.plots.find(q=>q.id===root.userData.gatePlot);
          if (plot && this.game._ownsPlot(this.myPlayer, plot)) {
            drag = { ...drag, structure: plot, unit: null };
          } else {
            this.ui.showFieldBanner('Only the owner can operate this gate.','info',1500);
            return;
          }
        }
      }

    if (drag.unit) {
      this._lastBuildingClick = null;
      if (drag.enemy) {
        if (this.game.conquest && (drag.unit.dead || drag.unit.hp <= 0 || hiddenByWeave(this.game,drag.unit)
          || !visibleInFog(fogVisionSources(this.game),drag.unit.x,drag.unit.z))) return;
        if (!this._enemyBehindCover(this.game.conquest ? this._unitAimPoint(drag.unit) : drag.world)) {
          this._closeBuildPanel();
          this._clearSelection();
          this.ui.inspectUnit(this.game, drag.unit, true, { touch: e.pointerType === 'touch' });
        }
      } else {
        // Double-click takes every unit of that kind nearby, as Warcraft 3 does.
        const now = performance.now();
        const kind = unitKind(drag.unit);
        if (!drag.shift && isDoubleClick(this._lastUnitClick, now, kind)) {
          this._lastUnitClick = null;
          this._selectUnits(sameKindNearby(this.game.units, drag.unit).map((u) => u.id));
          this.audio.click();
          return;
        }
        this._lastUnitClick = { t: now, kind };
        this._selectUnits([drag.unit.id], { shift: drag.shift, toggle: true });
      }
      return;
    }
    if (this._crewUnderPointer(e)) {
      this._clearSelection();
      this._closeBuildPanel();
      this._crewSelected = true;
      this._paintBattleSelectionSummary();
      this.audio?.click?.();
      return;
    }
    this.ui._battlePanel = null;
    const plot = drag.structure || this._plotUnderPointer(e);
    if (plot) {
      const hero = this.myHero();
      const section = this._authoredWardSelection(plot);
      if (section.length <= 1 && plot.ruinSection && (!plot.tier || (plot.ruined && plot.clickRebuild)) && !drag.shift
        && hero && !hero.dead && Math.hypot(hero.x - plot.cx, hero.z - plot.cz) <= 5) {
        this.issue({ t: 'restoreRuin', p: this.myPlayer, id: plot.id });
      }
      if (this._isSelectableBuilding(plot)) {
        const now = performance.now();
        const kind = fortificationFamily(plot) || plot.kind;
        const sameKind = !drag.shift && isDoubleClick(this._lastBuildingClick, now, kind);
        this._lastBuildingClick = sameKind ? null : { t: now, kind };
        const ids = sameKind ? this._buildingsInBox({
          x0: rect.left, y0: rect.top, x1: rect.right, y1: rect.bottom,
        }, kind) : section;
        const toggle = !drag.shift || section.length <= 1 || section.every(id => this._buildingSelection.has(id));
        this._selectBuildings([...new Set([...ids, plot.id])], { shift: drag.shift, toggle });
      } else {
        this._lastBuildingClick = null;
        this._clearSelection();
        this._buildSiteIdx = null;
        this._buildPlotId = plot.id;
        this._buildCardOpen = true;
      }
      return;
    }
    this._lastBuildingClick = null;
    const site = this._siteUnderPointer(e);
    if (site != null) { this._buildSiteIdx = site; this._buildPlotId = null; this._buildCardOpen = true; this._clearSelection(); return; }
    this._closeBuildPanel();
    const loot = this._lootUnderPointer(e.clientX, e.clientY);
    if (loot) {
      this._clearSelection();
      this.ui.inspectLoot(this.game, loot, e.pointerType === 'touch');
      return;
    }
    if (e.pointerType === 'touch') {
      const ground = this._groundUnderPointer(e);
      if (ground) this._issueWorldOrder('move', ground);
      this._refreshSelectionPanel();
      return;
    }
    this._controlHero();
  }

  // Select own units by id: replace the selection, or with shift add (box) or
  // toggle (click). The HUD card follows: one unit shows its card, several a
  // summary.
  _selectUnits(ids, { shift = false, toggle = false } = {}) {
    const live = (ids || []).filter(id => this.game?.units.some(u => u.id===id && !u.dead && u.hp>0 &&
      (!this.game.commanderBases || (u.hero ? this.game.heroes.indexOf(u) : u.ownerSeat) === this.myPlayer)));
    this._selection = new Set(applySelection(this._selection, live, { shift, toggle }));
    this._buildingSelection.clear();
    this._crewSelected = false;
    this._closeBuildPanel();
    this._refreshSelectionPanel();
  }

  _clearSelection() {
    this._selection.clear();
    this._buildingSelection.clear();
    this._crewSelected = false;
    this._zoneArmed = false;
    this.ui._battlePanel = null;
  }

  _heroIsOnlySelection() {
    const hero = this.myHero();
    return !!hero && !this._buildingSelection.size && this._selection.size === 1 && this._selection.has(hero.id);
  }

  // Drop troops and buildings and put the hero back in hand. Esc and a click
  // on empty ground land here so the player is never left with no command.
  _controlHero() {
    const hero = this.myHero();
    // Approval intercepts even taps on open ground. Release it together
    // with the builder row before returning the field to the hero.
    this._crewSelected = false;
    this._zoneArmed = false;
    this._buildingSelection.clear();
    this._closeBuildPanel();
    if (this.ui._battlePanel && this.ui._battlePanel.mode !== 'items') this.ui._battlePanel = null;
    if (!hero) {
      this._selection.clear();
      this._refreshSelectionPanel();
      return;
    }
    this._selection = new Set([hero.id]);
    this._refreshSelectionPanel();
  }

  _restoreHeroSelection() {
    if (this._buildingSelection.size || this._buildCardOpen) return;
    if (this._selection.size && !this._heroIsOnlySelection()) return;
    const hero = this.myHero();
    if (!hero || hero.dead || hero.hp <= 0) return;
    this._selection = new Set([hero.id]);
    this._refreshSelectionPanel();
  }

  _onSelectHero({ center = false } = {}) {
    const hero = this.myHero();
    const alive = !!hero && !hero.dead && hero.hp > 0;
    if (!alive) { this._centerOnHero(); return; }
    this._controlHero();
    if (center) this._centerOnHero();
  }

  _onSelectHeroKey() {
    const now = performance.now();
    const hero = this.myHero();
    const alive = !!hero && !hero.dead && hero.hp > 0;
    const intent = heroKeyIntent({ now, last: this._heroKeyAt || 0, alive });
    this._heroKeyAt = now;
    if (intent === 'center') this._centerOnHero();
    else this._onSelectHero({ center: intent === 'select-center' });
  }

  // Plot orders stay on the build card. A builders change handles ids from
  // ui.setBuildCommands by replacing this method or cb.onCommandAction.
  _onCommandAction(_id) {}

  _authoredWardSelection(plot) {
    const ward = this.game.fortificationWardFor(plot, this.myPlayer);
    return ward.length > 1 ? ward.map(candidate => candidate.id) : [plot.id];
  }

  _isSelectableBuilding(plot, built) {
    return !!plot && this.game.phase === 'live'
      && this.game._ownsPlot(this.myPlayer, plot) && !this.game.plotLocked(plot)
      && this.game.firstSiegePlotVisible(plot)
      && (fortificationFamily(plot) || (built ? built.has(plot.id)
        : this.game.buildings.some(building => building.alive && building.plotId === plot.id)));
  }

  _selectBuildings(ids, { shift = false, toggle = false } = {}) {
    const built = new Set(this.game.buildings.filter(building => building.alive).map(building => building.plotId));
    const valid = this.game.plots.filter(plot => ids.includes(plot.id) && this._isSelectableBuilding(plot, built)).map(plot => plot.id);
    const current = this._buildingSelection.size ? this._buildingSelection : new Set([this._buildPlotId]);
    const kept = this.game.plots.filter(plot => current.has(plot.id))
      .filter(plot => this._isSelectableBuilding(plot, built)).map(plot => plot.id);
    const next = applySelection(kept, valid, { shift, toggle });
    this._clearSelection();
    this._closeBuildPanel();
    if (next.length === 1) {
      this._buildPlotId = next[0];
      this._buildCardOpen = true;
    } else if (next.length > 1) {
      this._buildingSelection = new Set(next);
      this.ui.inspectBuildings(this.game, next);
    }
  }

  _projectSelectionPoint(x, z, height, rect) {
    const world = new THREE.Vector3(x, this.map.groundY(x, z) + height, z);
    const screen = world.project(this.camera);
    return {
      x: rect.left + (screen.x + 1) * rect.width / 2,
      y: rect.top + (1 - screen.y) * rect.height / 2,
      behind: screen.z < -1 || screen.z > 1,
    };
  }

  _buildingsInBox(bounds, kind = null) {
    const plots = new Map(this.game.plots.map(plot => [plot.id, plot]));
    const visibleBuildings = [...this.buildingMeshes.values()]
      .filter(({ b, mesh }) => b.alive && mesh.visible)
      .map(({ b }) => b);
    const built = new Set(visibleBuildings.map(building => building.plotId));
    const candidates = visibleBuildings.flatMap(building => {
      const plot = plots.get(building.plotId);
      return this._isSelectableBuilding(plot, built)
        ? [{ plotId: plot.id, kind: fortificationFamily(plot) || plot.kind, x: building.cx, z: building.cz, height: .9 }]
        : [];
    });
    for (const plot of plots.values()) {
      const family = fortificationFamily(plot);
      if (!family || (kind && kind !== family) || built.has(plot.id) || !this._isSelectableBuilding(plot, built)) continue;
      for (const [x, z] of plot.tiles) candidates.push({ plotId: plot.id, kind: family, x: x + .5, z: z + .5, height: .12 });
    }
    const rect = this.canvas.getBoundingClientRect();
    return plotsInBox(candidates, bounds, point => this._projectSelectionPoint(point.x, point.z, point.height, rect), kind);
  }

  _refreshSelectionPanel() {
    const ids = [...this._selection].filter((id) => this.game?.units.some((u) => u.id === id && !u.dead && u.hp > 0));
    if (!ids.length) { this.ui._battlePanel = null; return; }
    if (ids.length === 1) {
      const unit = this.game.units.find((u) => u.id === ids[0]);
      if (unit?.hero) { this.ui._battlePanel = null; return; }
      this.ui.inspectUnit(this.game, unit, false);
      return;
    }
    this.ui.inspectSelection(this.game, ids);
  }

  // A drag from a building limits the box to its type. From the ground,
  // troops take precedence and an empty troop box can select structures.
  _boxSelect(drag, e) {
    this._lastBuildingClick = null;
    const bounds = { x0: drag.x, y0: drag.y, x1: e.clientX, y1: e.clientY };
    if (drag.structure && this._isSelectableBuilding(drag.structure)) {
      const ids = this._buildingsInBox(bounds, fortificationFamily(drag.structure) || drag.structure.kind);
      this._selectBuildings([...new Set([drag.structure.id, ...ids])], { shift: drag.shift });
      return;
    }
    const rect = this.canvas.getBoundingClientRect();
    const units = this.game.commanderBases ? this.game.units.filter(unit => unit.ownerSeat === this.myPlayer) : this.game.units;
    const ids = unitsInBox(units, bounds, unit => this._projectSelectionPoint(unit.x, unit.z, .9, rect));
    if (ids.length) {
      this._selectUnits(ids, { shift: drag.shift });
      this.audio.init();
      return;
    }
    const buildings = this._buildingsInBox(bounds);
    if (buildings.length) this._selectBuildings(buildings, { shift: drag.shift });
    else if (!drag.shift) {
      this._closeBuildPanel();
      this._clearSelection();
    }
  }

  // The drag rectangle, a thin dashed frame in screen space. Null hides it.
  _paintSelectBox(x0, y0, x1, y1) {
    let box = document.getElementById('select-box');
    if (x0 == null) { if (box) box.classList.add('hidden'); return; }
    if (!box) {
      box = document.createElement('div');
      box.id = 'select-box';
      box.className = 'hidden';
      box.setAttribute('aria-hidden', 'true');
      document.body.appendChild(box);
    }
    box.style.left = `${Math.min(x0, x1)}px`;
    box.style.top = `${Math.min(y0, y1)}px`;
    box.style.width = `${Math.abs(x1 - x0)}px`;
    box.style.height = `${Math.abs(y1 - y0)}px`;
    box.classList.remove('hidden');
  }

  // The current scheme. Cached because the movement path asks every frame.
  binds() {
    if (!this._binds) this._binds = loadBinds();
    return this._binds;
  }

  feel() {
    if (!this._feel) this._feel = loadFeel();
    return this._feel;
  }

  setBinds(next) {
    this._binds = saveBinds(next);
    this.ui.setKeybinds(this._binds);
    if (this._coach) this._paintCoach();
    return this._binds;
  }

  setFeel(next) {
    this._feel = saveFeel(next);
    this.ui.setFeel(this._feel);
    this.pointerLock?.sync();
    if (this._coach) this._paintCoach();
    return this._feel;
  }

  resetKeybinds() {
    this._binds = resetBinds();
    this._feel = loadFeel({ force: true });
    this.ui.setKeybinds(this._binds);
    this.ui.setFeel(this._feel);
    this.pointerLock?.sync();
    if (this._coach) this._paintCoach();
    return this._binds;
  }

  _crewUnderPointer(e) {
    const crew = this.game?.commanderBases ? this.game.commanderBases[this.myPlayer]?.crew : this.game?.builders;
    if (!crew || crew.recover > 0 || !this.camera) return false;
    const rect = this.canvas.getBoundingClientRect();
    const world = new THREE.Vector3(crew.x, this.map.groundY(crew.x, crew.z) + 0.8, crew.z);
    const screen = world.project(this.camera);
    if (screen.z < -1 || screen.z > 1) return false;
    const x = rect.left + (screen.x + 1) * rect.width / 2;
    const y = rect.top + (1 - screen.y) * rect.height / 2;
    return Math.hypot(x - e.clientX, y - e.clientY) < 28;
  }

  _armZone() {
    this.ui.banners?.cancel();
    if (!this.game || this.game.over || this.game.mode === 'labyrinth' || this.replay) return;
    if (!this.game.commanderBases && this.myPlayer !== 0) {
      this.ui.showFieldBanner('The host directs the shared colony crew.', 'info', 1600);
      return;
    }
    const crew = this.game.commanderBases ? this.game.commanderBases[this.myPlayer]?.crew : this.game.builders;
    if (!crew) { this.ui.showFieldBanner('Found your colony before directing workers.', 'info', 1600); return; }
    this._zoneArmed = !this._zoneArmed;
    this._rallyArmed = false;
    this._attackMoveArmed = false;
    this._cancelAim();
    this._crewSelected = true;
    this._paintBattleSelectionSummary();
    this.ui.showFieldBanner(this._zoneArmed
      ? 'Select plots or drag a box to approve them. Select your hero to finish.'
      : 'Approve cancelled.', 'info', 2600);
  }

  _toggleZone(ids) {
    const crew = this.game.commanderBases ? this.game.commanderBases[this.myPlayer]?.crew : this.game.builders;
    const approved = new Set(crew?.approved || []);
    const on = ids.some(id => !approved.has(id));
    this.issue({ t: 'builderZone', p: this.myPlayer, ids, on });
  }

  _approveRect(a, b) {
    const x0 = Math.min(a.x, b.x), x1 = Math.max(a.x, b.x);
    const z0 = Math.min(a.z, b.z), z1 = Math.max(a.z, b.z);
    const ids = this.game.plots.filter(plot => this.game._ownsPlot(this.myPlayer, plot)
      && plot.cx >= x0 && plot.cx <= x1 && plot.cz >= z0 && plot.cz <= z1).map(plot => plot.id);
    if (!ids.length) { this.ui.showFieldBanner('No plots in that box.', 'info', 1400); return; }
    this.issue({ t: 'builderZone', p: this.myPlayer, ids, on: true });
    this.ui.showFieldBanner(`Approved ${ids.length} plot${ids.length === 1 ? '' : 's'} for builders.`, 'info', 1600);
  }

  _upgradeSelection() {
    if (!this.game || this.game.phase !== 'live' || this.replay || this.game.over) return;
    if (this._buildingSelection.size > 1) {
      const offer = this.game.fortificationGroupOffers([...this._buildingSelection], this.myPlayer)[0];
      if (offer) this._orderFortificationGroup({ b: offer.key, mode: offer.mode, cost: offer.cost });
      else this.ui.showFieldBanner('Those plots do not share one upgrade.', 'info', 1600);
      return;
    }
    const id = this._buildPlotId;
    const plot = id != null ? this.game.plots.find(item => item.id === id) : null;
    if (!plot) { this.ui.showFieldBanner('Select a plot, then Upgrade. A builder walks over and does the work.', 'info', 2200); return; }
    if (plot.work) { this.ui.showFieldBanner('That plot is already queued for builders.', 'info', 1600); return; }
    const offers = this.game.plotOffers(plot);
    const crew = this.game.commanderBases ? this.game.commanderBases[this.myPlayer]?.crew : this.game.builders;
    const pref = crew?.branches?.[plot.kind];
    const offer = (pref && pref !== 'ask' && offers.find(item => item.branch === pref)) || (offers.length === 1 ? offers[0] : null);
    if (!offer) { this.ui.showFieldBanner('Set a tower or wall type under Builders, then Upgrade.', 'info', 2200); return; }
    this._orderPlot(plot.id, offer.branch || offer.key);
  }

  _armRally() {
    this.ui.banners?.cancel();
    if (!this.game || this.game.over || this.game.mode === 'labyrinth') return;
    this._rallyArmed = !this._rallyArmed;
    this._attackMoveArmed = false;
    this._zoneArmed = false;
    this._cancelAim();
    if (!this.game.conquest) this.ui.showFieldBanner(this._rallyArmed
      ? 'Choose a rally point. Left-click to confirm, right-click to cancel.' : 'Rally cancelled.', 'info', 2400);
  }

  _raidKeep(to,site=null){
    const g=this.game,keep=site==null ? g?.hqFor?.(to) : g?.buildings.find(b=>b.alive && b.expansionHall && b.ownerSeat===to && b.expansionSite===site);

    if(!keep || !castleCanAttackSeat(g.castleRelations,this.myPlayer,to) || !visibleInFog(fogVisionSources(g),keep.cx,keep.cz))return;
    site = keep.expansionSite ?? null;
    // The route can pass through a gate outside the Keep's own sight line.
    if (isCastleBotMatch(g) && !raidTarget(g, this.myPlayer, to, true, site)) {
      this.ui.showFieldBanner('Scout the approach before attacking.', 'info', 2500);
      return;
    }
    const q=quantizeOrder(keep.cx,keep.cz);
    this.issue({t:'horder',p:this.myPlayer,k:'attack',rival:to,...(site!=null?{site}:{}),...q});this._showOrderMarker(q.x,q.z,'attack');
  }

  _placeRally(q) {
    if (this.game.conquest && !rallyAllowed(this.game,this.myPlayer,q.x,q.z)) {
      this.ui.showFieldBanner('Choose open ground or select a post for your camp troops.', 'info', 2000);
      return;
    }
    this.issue({t:this.game.conquest ? 'armyRally' : 'rally', p:this.myPlayer, ...q});
    this._rallyArmed = false;
  }

  _issuePointerOrder(e) {
    const picked = this._pickPointer(e);
    if (this._zoneArmed && e.button === 2) {
      this._zoneArmed = false;
      this.ui.showFieldBanner('Approve cancelled.', 'info', 1200);
      return;
    }
    if (this._rallyArmed) {
      if (e.button === 2) { this._rallyArmed = false; return; }
      if (e.button === 0 && picked.ground) {
        const q = quantizeOrder(picked.ground.x, picked.ground.z);
        this._placeRally(q);
      }
      return;
    }
    if (Number.isInteger(picked.rival)) { this._attackMoveArmed=false; this._raidKeep(picked.rival,picked.site);return; }
    const order = pointerOrder({ button: e.button, armed: this._attackMoveArmed, enemy: !!picked.enemy });
    this._attackMoveArmed = false;
    if (!order) return;
    const point = picked.enemy ? picked.unit : picked.ground;
    if (!point) return;
    this._issueWorldOrder(order.k, point, picked.enemy ? picked.unit.id : null, e.button === 2 && e.shiftKey);
  }

  _issueMinimapOrder(x, z, button) {
    if (!this.game || this.game.over || this.replay || this.mpRole === 'spectator'
      || this.paused || this.missionIntro || this._preparingBattlefield || !this.ui.overlayHidden()) return false;
    if (this._rallyArmed && this.game.conquest && button === 0) {
      this._placeRally(quantizeOrder(x,z));
      return true;
    }
    if (this.pendingAbility != null || this._rallyArmed) {
      if (button === 2) {
        if (this.pendingAbility != null) this._cancelAim();
        else this._rallyArmed = false;
        return true;
      }
      return false;
    }
    const order = pointerOrder({ button, armed: this._attackMoveArmed });
    if (!order) return false;
    this._attackMoveArmed = false;
    const limit = this.map.size - 1 / 64;
    this._issueWorldOrder(order.k, { x: clamp(x, 0, limit), z: clamp(z, 0, limit) });
    return true;
  }

  _attackInspectedEnemy(id) {
    if (!this.game || this.game.over || this.replay || this.mpRole === 'spectator') return;
    const unit = combatTarget(this.game, this.myHero(), id);
    if (!unit || !visibleInFog(fogVisionSources(this.game), unit.x, unit.z)) return;
    this._cancelAim();
    this._attackMoveArmed = false;
    this._issueWorldOrder('attack', unit, id);
  }

  _issueWorldOrder(kind, point, target = null, append = false) {
    if (!this.game || this.game.over || this.replay || this.mpRole === 'spectator' || this.missionIntro) return;
    // The selection takes the order: troops move as one, the hero when he is
    // in it — or when nothing else is, which is the classic hero-only flow.
    const troops = combinedArmsFor(this.game.levelId, this.game.mode) ? [] : [...this._selection].filter(id =>
      this.game.units.some(unit => unit.id === id && acceptsUnitOrder(this.game, unit, this.myPlayer)));
    const hero = this.game.heroes[this.myPlayer];
    if (target != null && this.game.castleRelations && !combatTarget(this.game, hero, target)) {
      this.ui.showFieldBanner('Scouts can duel only in the same empty ruin.', 'info', 2200);
      return;
    }
    if (target != null && hero && !canShootEnemy(hero, point)) {
      this.ui.showFieldBanner('Equip a ranged weapon or muster anti-air troops to engage flyers.', 'info');
      return;
    }
    let heroSelected = !!hero && !hero.dead && this._selection.has(hero.id);
    const selectionEmpty = ![...this._selection].some((id) => this.game.units.some((unit) => unit.id === id && !unit.dead && unit.hp > 0));
    if (selectionEmpty && !heroSelected && hero && !hero.dead && !this._buildingSelection.size && !this._buildCardOpen) {
      this._selection = new Set([hero.id]);
      heroSelected = true;
      this._refreshSelectionPanel();
    }
    if (this.game.conquest && !heroSelected && !troops.length) {
      this.ui.showFieldBanner('Select your hero or camp troops. Post waves and reserves follow their own orders.', 'info', 2400);
      return;
    }
    const orders = selectionOrders({ troops, hero: heroSelected, k: kind, x: point.x, z: point.z, id: target });
    if (append && this.game.conquest && this._heroRoute && heroSelected && !troops.length) {
      const queued = this._heroRoute.append(hero, { ...orders[0], p:this.myPlayer });
      if (queued === 'repeat') return;
      if (queued === 'full') {
        this.ui.showFieldBanner('Route full · Up to eight more orders', 'info', 1200);
        return;
      }
      if (queued === 'queued') {
        this._showOrderMarker(orders[0].x, orders[0].z, kind);
        const n = this._heroRoute.pending.length;
        this.ui.showFieldBanner(n === 1 ? 'One order queued' : n + ' orders queued', 'info', 850);
        return;
      }
    }
    for (const cmd of orders) this.issue({...cmd,p:this.myPlayer});
    const marker = orders[0];
    if (marker) this._showOrderMarker(marker.x, marker.z, kind);
  }

  _advanceReturn() {
    const hud = this.ui.banners, { hero, cmd } = hud.returnPlan;
    // A reconnect or seat change invalidates the old hero reference.
    if (!this.game?.conquest || this.game.over || this.replay || this.mpRole === 'spectator'
        || hero !== this.myHero() || cmd.p !== this.myPlayer || this._preparingBattlefield || this.missionIntro) {
      hud.returnPlan = null;
      return;
    }
    if (hero.dead || this.paused) return;
    hud.returnPlan = null;
    if (hero.orderKind || !this.ui.overlayHidden()) return;
    this.issue(cmd);
    this._showOrderMarker(cmd.x, cmd.z, cmd.k);
  }

  _advanceRoute() {
    const path = this._heroRoute, game = this.game;
    if (!path) return;
    const hero = this.myHero();
    if (!game?.conquest || this.replay || this.mpRole === 'spectator' || game.over) path.clear();
    if (path.current && !this.paused && !this._preparingBattlefield && !this.missionIntro) {
      const leg = path.next(hero, game.time, id => {
        const target = combatTarget(game, hero, id);
        return target && !hiddenByWeave(game, target) && canShootEnemy(hero, target)
          && visibleInFog(fogVisionSources(game), target.x, target.z);
      });
      if (leg) {
        this.issue(leg);
        this._showOrderMarker(leg.x, leg.z, leg.k);
      }
    }
    markRoute(this, path);
    if (!path.current) this._heroRoute = null;
  }

  _enemyBehindCover(world) {
    const direction = world.clone().sub(this.camera.position), distance = direction.length();
    const ray = new THREE.Raycaster(this.camera.position, direction.normalize(), 0, distance - .2);
    if (this.terrain && ray.intersectObject(this.terrain, true).length) return true;
    if (!this.game.castleRelations) return false;
    for (const { b, mesh, occlusionBounds } of this.buildingMeshes.values()) {
      if (!b.alive || !mesh.visible || (occlusionBounds && !ray.ray.intersectsBox(occlusionBounds))) continue;
      if (ray.intersectObject(mesh, true).length) return true;
    }
    return false;
  }

  _visibleOpponentAt(e, rect, vision) {
    const label = rivalTagAt(this,e);
    const hits = [];
    const consider = unit => {
      if (unit.dead || unit.hp <= 0 || !visibleInFog(vision, unit.x, unit.z)) return;
      const hit = this._unitPointerHit(unit, e, rect, label);
      if (hit && hit.distance < 26) hits.push({ unit, hit });
    };
    for (const unit of this.game.zombies) consider(unit);
    if (this.game.castleRelations) for (const unit of this.game.units) {
      if (rivalInView(this.game, unit) && !hiddenByWeave(this.game, unit)) consider(unit);
    }
    // Most moves miss every unit. Only raycast actual candidates for cover.
    hits.sort((a, b) => a.hit.distance - b.hit.distance);
    return hits.find(row => !this._enemyBehindCover(row.hit.world))?.unit || null;
  }

  _pickPointer(e) {
    const cv = this.canvas;
    const rect = cv.getBoundingClientRect();
    const vision = fogVisionSources(this.game);
    const best = this._visibleOpponentAt(e, rect, vision);
    if(!best && this.game.castleRelations){
      const ray=new THREE.Raycaster();
      ray.setFromCamera(new THREE.Vector2(2*(e.clientX-rect.left)/rect.width-1,1-2*(e.clientY-rect.top)/rect.height),this.camera);
      const landHit=this.terrain ? ray.intersectObject(this.terrain,true)[0] : null;
      for(const b of this.game.buildings){
        if(!b.alive || (b.kind!=='hq' && !b.expansionHall) || !castleCanAttackSeat(this.game.castleRelations,this.myPlayer,b.ownerSeat) || !visibleInFog(vision,b.cx,b.cz)) continue;
        const mesh=this.buildingMeshes.get(b.id)?.mesh;
        const target=mesh&&ray.intersectObject(mesh,true)[0];
        if(target && (!landHit || landHit.distance+.04>=target.distance))return {enemy:true,rival:b.ownerSeat,site:b.expansionSite,ground:null};
      }
    }
    const ground = this._groundUnderPointer(e, rect);
    if (!best && ground && this._selection.size
      && this.game.units.some(unit => !unit.hero && this._selection.has(unit.id))) {
      const point = new THREE.Vector2((e.clientX - rect.left) / rect.width * 2 - 1,
        1 - (e.clientY - rect.top) / rect.height * 2);
      const ray = new THREE.Raycaster();
      ray.setFromCamera(point, this.camera);
      const decks = [...this.buildingMeshes.values()].filter(({ b, mesh }) => mesh.visible
        && b.kind === 'wall' && mesh.getObjectByName('wall-deck'));
      const hits = ray.intersectObjects(decks.map(({ mesh }) => mesh.getObjectByName('wall-deck')), false);
      const land = this.terrain.getObjectByName('terrain');
      const landHit = land && ray.intersectObject(land, false)[0];
      if (hits.length && (!landHit || hits[0].distance < landHit.distance + .04)) {
        const building = decks.find(({ mesh }) => hits[0].object.parent === mesh)?.b;
        if (building && this.game._ownsPlot(this.myPlayer, this.game.plots.find(plot => plot.id === building.plotId))) {
          return { enemy: false, unit: null, ground: { x: building.cx, z: building.cz } };
        }
      }
    }
    return { enemy: !!best, unit: best, ground };
  }

  _groundUnderPointer(e, rect = this.canvas.getBoundingClientRect(), { terrainOnly = false } = {}) {
    if (!this.terrain || !this.camera) return null;
    const pointer = new THREE.Vector2(
      (e.clientX - rect.left) / rect.width * 2 - 1,
      1 - (e.clientY - rect.top) / rect.height * 2,
    );
    const ray = new THREE.Raycaster();
    ray.setFromCamera(pointer, this.camera);
    const ground = terrainOnly && this.terrain.getObjectByName('terrain');
    const hit = ground ? ray.intersectObject(ground, false)[0] : ray.intersectObject(this.terrain, true)[0];
    return hit ? { x: hit.point.x, z: hit.point.z } : null;
  }

  _clearOrderMarker() {
    if (!this._orderMarker) return;
    this.scene.remove(this._orderMarker);
    this._orderMarker.geometry.dispose();
    this._orderMarker.material.dispose();
    this._orderMarker = null;
    this._orderMarkerLife = 0;
  }

  _showOrderMarker(x, z, kind) {
    this._clearOrderMarker();
    let mesh;
    if (this.game?.conquest) mesh = orderSigil(kind === 'attack');
    else {
      const geo = new THREE.RingGeometry(0.28, 0.5, 28);
      geo.rotateX(-Math.PI / 2);
      mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
        color: kind === 'attack' ? 0xff4d3a : 0xf3c53d,
        transparent: true, opacity: 0.92, depthWrite: false,
      }));
    }
    mesh.position.set(x, (this.map?.groundY(x, z) || 0) + 0.12, z);
    this.scene.add(mesh);
    this._orderMarker = mesh;
    this._orderMarkerLife = 0.7;
  }

  // Camera trauma is local presentation. Off clears it. The sim never sees it.
  _addShake(amount) {
    this.shake = bumpShake(this.shake, amount, screenShakeLevel(this.feel()));
  }

  _presentCue(event) {
    const cue = impactCue(event);
    if (!cue) return;
    if (cue.shake) this._addShake(cue.shake);
    if (cue.hitStop) {
      this._hitFeel = armHitStop(this._hitFeel, cue.hitStop);
      this._hitStop = this._hitFeel.hold;
    }
    if (cue.sample) this.audio.impactSample(cue.sample);
  }

  // Optional direct-move keys → a cardinal direction, sent through the lockstep
  // pipe only on change. Right-click orders are the main move. Directions stay
  // aligned with the minimap: north is always north.
  _releaseBattleInput() {
    this._earlyCast = null;
    this.keys.clear();
    this.ui.banners?.cancel();
    this._boxDrag = null;
    this._paintSelectBox(null);
    if (!this.game?.conquest) return;
    this._cancelAim();
    this._heroPad?.reset();

    // A hidden tab can stop drawing before the next input poll. The room
    // clock keeps running. Release held movement through its normal window
    // without cancelling a click order, buffered route or approach.
    if (!this.netMode || this.game.over || this.replay || this.missionIntro) return;
    const guest = this.mpRole === 'guest' && this.net?.open;
    if (!guest && this.mpRole !== 'host') return;
    // During a repair the relay can still owe a press or a release.
    if (guest) this.lastDir = this.net.pendingDirection ?? this.lastDir;
    if (!this.lastDir?.x && !this.lastDir?.z && !this.lastDir?.s) return;
    const idle = { x:0, z:0, s:false };
    try {
      this.issue({ t:'hdir', p:this.myPlayer, ...idle });
      this.lastDir = idle;
    } catch (error) {
      // A data channel may close before its close callback. Leave the
      // previous direction intact so the next input poll can retry.
      if (!guest || !['InvalidStateError','OperationError'].includes(error?.name)) throw error;
    }
  }

  _orderStance(stance) {
    this._rallyArmed = false;
    this.issue({ t: 'stance', s: stance, p: this.myPlayer });
  }

  _stanceBanner(stance) {
    const label = { defend: 'Defend bases', guard: 'Follow heroes', attack: 'Push lanes' }[stance];
    if (label) this.ui.showFieldBanner(label, 'info', 1400);
  }

  // Off-screen hero chip: whenever the player's hero is outside the view, pin
  // a chevron on the inset screen edge pointing at it, with the distance in
  // tiles. Clicking it runs the same recenter path as Space. Hidden while the
  // hero is on screen, dead, absent (spectator, replay), or the menu is up.
  _updateHeroIndicator() {
    const show = heroChipAllowed({
      game: this.game, replay: this.replay, preparing: this._preparingBattlefield, intro: this.missionIntro,
      role: this.mpRole, overlayHidden: this.ui.overlayHidden(), paused: this.paused,
    });
    const h = show ? this.myHero() : null;
    if (!h || h.dead) {
      this.ui.setHeroIndicator(null);
      this.ui.setHeroLocator(null);
      return;
    }
    // The camera moved this frame; refresh its matrices so the projection is current.
    this.camera.updateMatrixWorld();
    const head = (this.map?.groundY(h.x, h.z) || 0) + this._lift(h) + arsenalHeight(h) + 2.6;
    const ndc = _heroNdc.set(h.x, head, h.z).project(this.camera);
    const width = window.innerWidth, height = window.innerHeight;
    const x = (ndc.x + 1) * width / 2, y = (1 - ndc.y) * height / 2;
    const inset = this._hudInsets();
    const covered = this._hudInsetsCache.bounds.some(box =>
      x >= box.left && x <= box.right && y + 18 >= box.top && y - 18 <= box.bottom);
    const marker = heroIndicator(ndc, { width, height, inset, covered,
      distance: Math.hypot(h.x - this.focus.x, h.z - this.focus.z) });
    // On a short screen the expanded picker can reach above the
    // centerline. A horizontal marker must not cover its controls either.
    const upgrade = this._hudInsetsCache.upgrade;
    const overlaps = marker && upgrade && marker.y + 18 > upgrade.top
      && marker.x + 72 > upgrade.left && marker.x - 72 < upgrade.right;
    this.ui.setHeroIndicator(overlaps ? null : marker);
    const inView = Math.max(Math.abs(ndc.x), Math.abs(ndc.y), Math.abs(ndc.z)) <= 1;
    this.ui.setHeroLocator(!marker && inView ? { x, y: Math.max(22, y) } : null);
  }

  // Room the HUD leaves around the viewport for the hero chip: the chip's
  // center rides an inset rectangle, so each inset must exceed half the chip
  // (about 110x30) plus its lane. The command bar's real height comes from its
  // layout, read once per viewport size rather than every frame; the
  // responsive custom properties are the fallback while the bar is hidden.
  _hudInsets() {
    // A hidden bar has no box (top 0), so the estimate stands in until it is
    // back — which makes the bar's visibility part of the cache key: without
    // it the estimate would stick until the window resized. The class is read
    // (no layout) every frame; the boxes only on a cache miss.
    const barsUp = !this.ui.root.querySelector('#actionbar')?.classList.contains('hidden');
    // The upgrade picker is positioned above the deck and does not
    // increase the action bar's own height. Re-measure it on state changes.
    const picker = this.game?.conquest ? this.ui.root.querySelector('#upgradepanel:not(.hidden)') : null;
    const pickerState = picker ? (this.ui._upgradesOpen ? 'open' : 'prompt') : 'none';
    // The post row and its message have different widths. The message
    // can wrap, disappear or become a call button without a resize.
    const row = this.game?.conquest && this.ui.banners;
    const notice = row && (row.join.hidden ? row.advise : row.join);
    const objective = row?.objective && !row.objective.hidden ? row.objective : null;
    const controls = this.ui.guide && this.ui.root.querySelector('#hud-detail-toggle')?.getAttribute('aria-expanded');
    const large = this.ui.root.classList.contains('largeText');
    const size = `${window.innerWidth}x${window.innerHeight}|${barsUp ? 'bar' : 'nobar'}|${!!this.game?.conquest}|${pickerState}`
      + (row ? '|' + large + '|' + this.ui.overlayHidden() + '|' + notice.id + '|' + notice.textContent : '')
      + (this.ui.guide ? '|guide|' + controls + '|' + objective?.textContent : '');
    if (this._hudInsetsCache?.size === size) return this._hudInsetsCache.inset;
    const height = window.innerHeight;
    const box = (id) => this.ui.root.querySelector(id)?.getBoundingClientRect();
    // Only HUD boxes anchored in the lower half of the viewport bound the
    // bottom lane: on phones the minimap sits top-right and must not count.
    const topbar = box('#topbar');
    const upgrade = picker?.getBoundingClientRect();
    const bounds = [box('#actionbar'), box('#minimap-wrap'), topbar, upgrade].filter(r => r?.height > 0);
    const laneTop = bounds
      .filter((r) => r && r.height > 0 && r.top > height / 2)
      .reduce((top, r) => Math.min(top, r.top), height);
    const css = getComputedStyle(document.documentElement);
    const px = (name, fallback) => parseFloat(css.getPropertyValue(name)) || fallback;
    const estimate = height - Math.max(px('--command-height', 140), px('--minimap-size', 140)) - px('--command-gap', 12);
    const top = Math.max(this.game?.conquest ? (height < 480 ? 115 : 148) : 72, (topbar?.bottom || 0) + 20);
    const bottom = Math.max(laneTop < height ? height - laneTop : estimate,
      upgrade?.height ? height - upgrade.top : 0);
    const inset = { top, left: 72, right: 72, bottom: bottom + 24 };
    const labels = this.game?.conquest
      ? [...bounds, box('#command-deck'), box('#banners > div'), box('#ally-card'), box('#social-entry'),
          notice?.getBoundingClientRect(), objective?.getBoundingClientRect(), box('#hero-practice')]
        .filter(r => r?.height > 0) : bounds;
    this._hudInsetsCache = { size, inset, bounds, labels, large, upgrade: upgrade?.height ? upgrade : null };
    return inset;
  }

  _updateWaveApproach() {
    const approach = firstWaveApproach(this.game);
    if (!approach || !this.camera) { this.ui.setWaveApproach(null); return; }
    const point = new THREE.Vector3(approach.x, this.map?.groundY(approach.x, approach.z) || 0, approach.z);
    const screen = point.project(this.camera);
    const width = window.innerWidth;
    const height = window.innerHeight;
    let dx = (screen.x * 0.5 + 0.5) * width - width / 2;
    let dy = (1 - (screen.y * 0.5 + 0.5)) * height - height / 2;
    if (screen.z > 1) { dx = -dx; dy = -dy; }
    const edge = edgeMarker(dx, dy, width, height, 72);
    this.ui.setWaveApproach(edge ? { ...edge, label: approach.label } : null);
  }

  _updateHeroInput() {
    if (!this.game || this.game.over || this.mpRole === 'spectator') return;
    let dx = 0, dz = 0;
    const binds = this.binds();
    const active = document.activeElement;
    const editing = !!document.querySelector?.('#social-panel[open], #friend-party-dialog[open]') || (!!active && (/^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName) || active.isContentEditable));
    if (editing) this.keys.clear();
    if (isHeld(binds, this.keys, 'move_up')) dz -= 1;
    if (isHeld(binds, this.keys, 'move_down')) dz += 1;
    if (isHeld(binds, this.keys, 'move_left')) dx -= 1;
    if (isHeld(binds, this.keys, 'move_right')) dx += 1;
    const pad = this.game.conquest && readHeroPad(this, editing || !!dx || !!dz);
    if (pad) {
      dx = pad.move.x;
      dz = pad.move.z;
    }
    const s = !!pad?.sprint || isHeld(binds, this.keys, 'sprint');
    const last = this.lastDir;
    if (Math.abs(dx - last.x) > 0.001 || Math.abs(dz - last.z) > 0.001 || s !== last.s) {
      this.lastDir = { x: dx, z: dz, s };
      this.issue({ t: 'hdir', p: this.myPlayer, x: dx, z: dz, s });
    }
    if (pad) applyHeroPad(this,pad);
  }

  // B with nothing selected: the nearest actionable plot within
  // PLOT_PICK_RADIUS of the hero — a keyboard shortcut, not a requirement.
  // With the panel open on a plot, that plot.
  _plotForBuildKey() {
    const selected = this._buildPlotId != null
      ? this.game.plots.find((plot) => plot.id === this._buildPlotId)
      : null;
    if (selected && this.game._ownsPlot(this.myPlayer,selected) && this.game.firstSiegePlotVisible(selected) && !this.game.plotLocked(selected)) return selected;
    const hero = this.myHero();
    if (!hero || hero.dead) return null;
    const opening = this._botOpening();
    if (opening?.action === 'view') return opening.plot;
    // The hint uses the pay plate, which can differ from the plot center.
    const nearby = this._nearbyBuildTarget(hero);
    if (nearby) return nearby.plot;
    let best = null;
    let bestDist = PLOT_PICK_RADIUS * PLOT_PICK_RADIUS;
    for (const plot of this.game.plots) {
      if (!this.game._ownsPlot(this.myPlayer,plot) || (!plot.work && !this.game.plotOffers(plot).length)) continue;
      const [cx, cz] = this.game.plotCenter(plot);
      const dist = (hero.x - cx) ** 2 + (hero.z - cz) ** 2;
      if (dist < bestDist) { bestDist = dist; best = plot; }
    }
    return best;
  }

  _openPlotOrders(plot) {
    const section = this._authoredWardSelection(plot);
    if (section.length > 1) { this._selectBuildings(section); return; }
    this._clearSelection();
    this._buildSiteIdx = null;
    this._buildPlotId = plot.id;
    this._buildCardOpen = true;
  }

  _onBuildKey(alt) {
    if (!this.game || this.game.phase !== 'live' || this.replay) return;
    if (this._buildingSelection.size > 1) {
      const offer = this.game.fortificationGroupOffers([...this._buildingSelection], this.myPlayer)[alt ? 1 : 0];
      if (offer) this._orderFortificationGroup({ b: offer.key, mode: offer.mode, cost: offer.cost });
      return;
    }
    const plot = this._plotForBuildKey();
    if (!plot) {
      this.ui.showFieldBanner('Click any plot or building to open its panel — building works from anywhere.', 'info', 1800);
      return;
    }
    if (!this._buildCardOpen || this._buildPlotId !== plot.id) {
      this._openPlotOrders(plot);
      return;
    }
    this._clearSelection();
    if (plot.work) return;
    const offers = this.game.plotOffers(plot);
    const offer = alt ? offers[1] : offers[0];
    if (!offer || (alt && offers.length < 2)) return;
    this._orderPlot(plot.id, offer.branch || offer.key);
  }

  // A plot order from the panel. No walk: the hero can be anywhere.
  _orderPlot(id, choice) {
    const plot = this.game?.plots.find((item) => item.id === id);
    if (!plot || this.game.phase !== 'live' || this.game.over) return;
    this.issue({ t: 'raise', p: this.myPlayer, id, ...(choice ? { b: choice } : {}) });
  }

  _orderFortificationGroup({ b, mode, cost }) {
    if (this._buildingSelection.size < 2 || this.replay || !this.game || this.game.over) return;
    this.issue({ t: 'raiseGroup', p: this.myPlayer, ids: [...this._buildingSelection], b, mode, cost });
  }

  _closeBuildPanel() {
    this._plotRevealKey = null;
    this._buildCardOpen = false;
    this._buildPlotId = null;
    this._buildSiteIdx = null;
  }

  _botOpening() {
    if (!this.game?.castleBotsV2 || this.replay || this.mpRole === 'spectator' || this.paused
      || this.missionIntro || this._preparingBattlefield || !this.ui.overlayHidden()
      || this._buildingSelection.size || this._buildSiteIdx != null || this._crewSelected
      || this._zoneArmed || this._rallyArmed || this._attackMoveArmed || this.pendingAbility != null) return null;
    if (this._selection.size && !this._selection.has(this.myHero()?.id)) return null;
    return botOpening(this.game, this.myPlayer, this._buildCardOpen ? this._buildPlotId : null);
  }

  _paintBuildCard(hero, opening = null) {
    this._updateRideClaim();
    if (this.replay || !this.game || this.game.over || !this._buildCardOpen) {
      this.ui.showBuildCard(null);
      if (opening) this.ui.showBuildHint(null);
      else this._paintBuildNudge(hero);
      return;
    }
    if (this._buildSiteIdx != null) { this._paintSiteCard(hero); return; }
    if (this._buildPlotId == null || this.game.phase !== 'live') {
      this._closeBuildPanel();
      this.ui.showBuildCard(null);
      return;
    }
    const plot = this.game.plots.find((item) => item.id === this._buildPlotId);
    if (!plot || !this.game._ownsPlot(this.myPlayer,plot) || this.game.plotLocked(plot) || !this.game.firstSiegePlotVisible(plot)) {
      this._closeBuildPanel();
      this.ui.showBuildCard(null);
      return;
    }
    const state = this.game.plotHpState(plot);
    const current = plot.tier > 0 ? this.game.tierDef(plot, plot.tier) : null;
    const binds = this.binds();
    this.ui.showBuildHint(null);
    this.ui.showBuildCard({
      kind: 'plot',
      plotId: plot.id,
      plotKind: plot.kind,
      title: fortificationFamily(plot) && plot.name ? plot.name : current?.name || PLOT_KINDS[plot.kind].name,
      tileCount: fortificationFamily(plot) ? plot.tiles.length : 0,
      gateOpen: ownedGate(this.game, plot) && this.game.buildings.some(b => b.alive && b.plotId === plot.id && b.gate)
        ? !!plot.gateOpen : null,
      gateAdmitsAllies: !this.game.commanderBases,
      breach: plot.kind === 'wall' && plot.tier > 0 ? state.missing : 0,
      icon: PLOT_KINDS[plot.kind].icon,
      tier: plot.tier,
      hp: state.hp,
      maxHp: state.maxHp,
      gold: this.game.goldFor(this.myPlayer),
      work: plot.work,
      workRate: this.game.workRate(plot.work),
      workStatus: this.game.crewUpgradeStatus(plot),
      muster: current?.roster && !plot.ruined ? {
        names: current.roster.map(({ key, count }) => `${count} ${this.game.unitDef(key).name}${count === 1 ? '' : 's'}`),
        every: this.game._campEvery(current.every),
        sortie: !!current.sortie,
      } : null,
      canCancel: this.game.canCancelWork(plot, this.myPlayer),
      offers: plot.work ? [] : this.game.plotOffers(plot),
      keys: {
        confirm: keyLabel(binds.build),
        alt: keyLabel(binds.build_alt),
        cancel: keyLabel(binds.cancel_build),
      },
    });
    this._revealSelectedPlot(plot);
  }

  // A founding flag's panel: what the ground offers, and Claim — enabled
  // only while this hero stands on the ground and can pay (claimState).
  _paintSiteCard(hero) {
    const index = this._buildSiteIdx;
    const site = this.map?.sites?.[index];
    if (!site || this.game.castleCapture || this.game.phase !== 'found') {
      this._closeBuildPanel();
      this.ui.showBuildCard(null);
      return;
    }
    this._siteSurvey = this._siteSurvey || {};
    const survey = this._siteSurvey[index] || (this._siteSurvey[index] = surveySite(this.map, site, { levelId: this.game.levelId, siteIdx: index }));
    const pct = Math.round(survey.natural * 100);
    const blurb = `${site.switchbacks?.length ? 'Raised site — enter by the marked switchback ramps. ' : ''}${site.hint || ''} The land itself closes ${pct}% of the wall line; a ${survey.plan.label} would stand here.`;
    this.ui.showBuildHint(null);
    this.ui.showBuildCard({
      kind: 'site',
      siteIndex: index,
      title: site.name || `Site ${index + 1}`,
      icon: '🏳️',
      blurb,
      keys: { found: keyLabel(this.binds().build) },
      claim: claimState(this.game, index, this.myPlayer),
    });
  }

  _nearbyBuildTarget(hero) {
    if (!hero || hero.dead || this.replay || this.mpRole === 'spectator' || this.game?.phase !== 'live'
      || this.game.over || this._buildCardOpen || this._buildingSelection.size || this._zoneArmed
      || this._rallyArmed || this._attackMoveArmed || this.pendingAbility != null) return null;
    return this.game.buildTargetFor(hero);
  }

  _paintBuildNudge(hero) {
    const target = this._nearbyBuildTarget(hero);
    if (!target) { this.ui.showBuildHint(null); return; }
    const { plot, act } = target;
    const key = keyLabel(this.binds().build);
    if (this._authoredWardSelection(plot).length > 1) {
      this.ui.showBuildHint(plot, 'View fortification section', key);
      return;
    }
    const kind = PLOT_KINDS[plot.kind].name;
    const verb = act.mode === 'repair' ? 'Repair' : act.mode === 'rebuild' ? 'Rebuild' : plot.tier > 0 ? 'Upgrade' : 'Build';
    const name = act.def?.name;
    const action = name && name !== kind ? `${verb} ${name}` : verb;
    this.ui.showBuildHint(plot, `View ${kind}`, key, `${action} · ${Math.ceil(act.cost)} gold`);
  }

  _cancelBuildSelection() {
    const plot = this._buildPlotId != null
      ? this.game?.plots.find((item) => item.id === this._buildPlotId)
      : null;
    if (plot?.work) this.issue({ t: 'unraise', p: this.myPlayer, id: plot.id });
    else this._closeBuildPanel();
  }

  _siteUnderPointer(event) {
    return siteUnderPointer(this, event);
  }

  _plotUnderPointer(event, options) {
    return plotUnderPointer(this, event, options);
  }

  myHero() { return this.game ? this.game.heroes[this.myPlayer] : null; }

  // ---------------- terrain readability ----------------

  // When the player keeps pushing into impassable ground, say so — loudly the
  // first time (named banner: "Molten rock — impassable"), and with a red
  // pulse on the exact blocking tile every time. Nobody should die wondering
  // why their hero won't cross an orange river.
  _updateBlockedHint(dt) {
    const h = this.myHero();
    const ld = this.lastDir;
    if (this.paused || !h || h.dead || (!ld.x && !ld.z) || h.moving) {
      this._blockT = Math.max(0, this._blockT - dt * 3);
      return;
    }
    this._blockT += dt;
    if (this._blockT < 0.25) return;
    const len = Math.hypot(ld.x, ld.z) || 1;
    const tx = Math.floor(h.x + (ld.x / len) * 0.8);
    const tz = Math.floor(h.z + (ld.z / len) * 0.8);
    const t = this.map.tileAt(tx, tz);
    const label = this.map.terrainLabel(t);
    if (!label) { this._blockT = 0; return; } // blocked by a building, not terrain
    if (!this._blockPulseT || this.clock.elapsedTime - this._blockPulseT > 0.45) {
      this._blockPulseT = this.clock.elapsedTime;
      this._spawnBlockFx(tx, tz);
    }
    if (!this._blockWarned[t]) {
      this._blockWarned[t] = true;
      const icon = t === TILE.WATER ? (this.map.isLava() ? '🌋' : '🌊') : t === TILE.FOREST ? '🌲' : '⛰️';
      this.ui.showFieldBanner(`${icon} ${label} — impassable. Follow the bright rim to find a way around.`, 'bad', 4500);
      this.audio.deny();
    }
  }

  _spawnBlockFx(tx, tz) {
    const geo = new THREE.PlaneGeometry(1.04, 1.04);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({ color: 0xff5a4a, transparent: true, opacity: 0.55, depthWrite: false });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(tx + 0.5, Math.max(this.map.groundY(tx + 0.5, tz + 0.5), -0.08) + 0.1, tz + 0.5);
    this.scene.add(mesh);
    this.blockFx.push({ mesh, life: 0.55 });
  }

  _updateBlockFx(dt) {
    for (let i = this.blockFx.length - 1; i >= 0; i--) {
      const f = this.blockFx[i];
      f.life -= dt;
      f.mesh.material.opacity = Math.max(0, f.life) * 1.0;
      f.mesh.scale.setScalar(1 + (0.55 - f.life) * 0.6);
      if (f.life <= 0) {
        this.scene.remove(f.mesh);
        f.mesh.geometry.dispose();
        f.mesh.material.dispose();
        this.blockFx.splice(i, 1);
      }
    }
  }

  _castWhenReady(hero, slot, input) {
    const cmd = { t:'cast', p:this.myPlayer, slot, ...input };
    this._heroEdge?.commit(this._pointer);
    if (this.game.conquest && castWait(hero,slot) > 0) {
      this._earlyCast = { cmd, actor:hero, at:this.game.time, until:performance.now()+350 };
    } else this.issue(cmd);
  }

  _advanceCast() {
    const request = this._earlyCast;
    if (this.paused || this.replay || document.hidden || !this.ui.overlayHidden() ||
        this.mpRole === 'spectator' || this.myPlayer !== request.cmd.p) {
      this._earlyCast = null;
      return;
    }
    const ready = recheckCast(this.game, this.myHero(), request, performance.now());
    if (ready == null) return;
    this._earlyCast = null;
    if (ready) this.issue(request.cmd);
    else this.ui.showFieldBanner('Cast interrupted.', 'info', 800);
  }

  tryCast(slot = 0, keyboard = false) {
    if (!this.game || this.game.over || this.replay || this.mpRole === 'spectator') return;
    if (this.pendingAbility === slot) return this._cancelAim();
    if (this.game.conquest && (this.paused || !this.ui.overlayHidden())) return;
    const h = this.myHero();
    if (!h || h.dead) return;
    const ab=heroAbility(h.def,slot);
    if (!ab || ab.passive) { this.audio.deny(); return; }
    if (!heroAbilityUnlocked(h, slot)) {
      this.ui.showFieldBanner(`${ab.name} unlocks at level ${abilityRequiredLevel(ab)}.`, 'info');
      return;
    }
    if (this.game.conquest) {
      const reason = castBarrier(h,slot,CAST_AHEAD,this.game);
      if (reason) { this.ui.showFieldBanner(reason,'info',1300); this.audio.deny(); return; }
    } else if (abilityCooldown(h,slot)>0 || (h.spells?.mana ?? h.def.mana ?? 0) < spellManaCost(h,slot)
      || h.spells?.charges?.[slot]?.count === 0) { this.audio.deny(); return; }
    this._earlyCast = null;
    this._cancelAim();
    if (ab.target==='point' || ab.target==='enemy') {
      this.ui.banners?.cancel();
      this._attackMoveArmed = false;
      this._rallyArmed = false;
      this._zoneArmed = false;
      this.pendingAbility=slot;
      if (keyboard && this.game.conquest && isQuickCast(h,slot)) {
        const cursor = this._pointer;
        if (!cursor?.in || document.elementFromPoint(cursor.x, cursor.y) !== this.canvas) {
          this.ui.showFieldBanner('Move the cursor over the battlefield first.', 'info', 1300);
        } else {
          this._battlePick({clientX:cursor.x, clientY:cursor.y}, true);
        }
        // A miss must never arm the next unrelated mouse press.
        this._cancelAim();
        return;
      }
      if (this.game.conquest) {
        this.canvas.setAttribute('data-aiming', '');
        const touch = window.matchMedia('(pointer:coarse)').matches;
        const hint = ab.channel || ab.spell === 'stride' || ab.friendlyRelay || ab.spell === 'fan' || ab.spell === 'wave' ? aimHint(ab)
          : touch ? (ab.target === 'enemy' ? 'Tap an enemy or drag to aim.' : 'Tap ground or drag to aim.')
          : ab.target === 'enemy' ? 'Select an enemy. Right-click cancels.' : 'Select ground. Right-click cancels.';
        setBannerAim(this.ui, ab.name + ' · ' + hint);
        return;
      }
      if (ab.key === 'assassinate') {
        this.ui.showFieldBanner('Rail Lance · Click one visible enemy. Hold still while aiming.', 'info', 3500);
        return;
      }
      const targetHint = ab.friendlyRelay ? 'nearby ground or a friendly Keep or outpost'
        : ab.target === 'enemy' ? 'an enemy' : 'a point';
      this.ui.showFieldBanner(`${ab.name} · Select ${targetHint}. Select the ability again to cancel.`, 'info');
      return;
    }
    if (!this.game?.conquest && Math.random() < 0.4) this.audio.bark(h.key, 'attack');
    this._castWhenReady(h, slot);
  }

  togglePauseMenu(help = false) {
    if (!this.game) return;
    this._finishMissionIntro();
    if (this.ui.pauseOpen) { this.closePauseMenu(); return; }
    if (this.game.conquest) this._releaseBattleInput();
    if (!this.netMode) this.pause();
    this.ui.setMatchExit(this.netMode ? this.mpRole : null);
    this.ui.showPause(this.netMode, help, this._customBattle ? null : this._questStatus(), this._customBattle);
    this.pointerLock?.release();
  }

  // Live side-quest status for the pause menu (campaign only).
  _questStatus() {
    if (!this.game || this.game.mode !== 'campaign') return null;
    const lv = levelById(this.game.levelId);
    return (lv.quests || []).map((q) => ({
      name: q.name, desc: q.desc, reward: q.reward,
      claimed: !!(this.profile.questsDone || {})[q.id],
      done: !!q.check(this.game),
    }));
  }

  closePauseMenu() {
    if (this.ui.cancelPauseConfirmation()) return;
    this.ui.hidePause();
    if (!this.netMode && this.game && !this.game.over) this.setSpeed(this.speed || 1);
    this.pointerLock?.sync();
  }

  // setSpeed(0) toggles pause; 1/2 set speed and unpause.
  // Co-op runs locked at 1x — the lockstep would stall otherwise.
  setSpeed(s) {
    if (this.replay) {
      if (this.replay.checked && this.replay.paused) this._seekReplay(0);
      if (s === 0) this.replay.paused = !this.replay.paused;
      else if (s === .5 || s === 1 || s === 2 || s === 4 || s === 8) {
        this.replay.speed = s;
        this.replay.paused = false;
      }
      this.speed = this.replay.speed;
      this.paused = !!this.replay.paused;
      this.ui.setSpeedUI(this.replay.speed, this.replay.paused);
      this.ui.setReplayBar(this._replayBarState());
      return;
    }
    if (s === 0 && this.netMode && !this.paused) {
      if (this.game && !this.game.over) this.togglePauseMenu();
      return;
    }
    if (s === 0) this.paused = !this.paused;
    else { this.speed = this.netMode ? 1 : s; this.paused = false; }
    if (this.game?.conquest && this.paused) this._releaseBattleInput();
    this.ui.setSpeedUI(this.speed, this.paused, this.netMode);
    this.pointerLock?.sync();
  }

  // Settings: apply immediately and persist to localStorage. Volume and mute
  // compose inside AudioSys (gain = base * volume, or 0 when muted); quality
  // routes through TacticalVisuals so lockstep sim state stays untouched.
  _displayPreferences(s) {
    for (const key of ['highContrast','largeText','reduceEffects']) {
      if (typeof s[key] === 'boolean') this.ui.root.classList.toggle(key, s[key]);
    }
    if (typeof s.reduceEffects === 'boolean') this.motionPreference.reduced = s.reduceEffects;
  }

  applySettings(s = {}) {
    this._displayPreferences(s);
    try {
      const cur = JSON.parse(localStorage.getItem('zillions_settings') || '{}');
      localStorage.setItem('zillions_settings', JSON.stringify({ ...cur, ...s }));
    } catch { /* storage can be blocked */ }
    if (s.volume !== undefined) this.audio.setVolume(s.volume);
    if (s.music !== undefined) this.audio.setMusicVolume(s.music);
    if (s.sfx !== undefined) this.audio.setMuted(!s.sfx);
    if (s.quality !== undefined) {
      this.tacticalVisuals.applyQuality(s.quality);
      this.ui.setQualityUI(this.tacticalVisuals.choice, this.tacticalVisuals.quality);
    }
  }

  _restoreSettings() {
    let s = {};
    try { s = JSON.parse(localStorage.getItem('zillions_settings') || '{}'); } catch { /* ignore */ }
    if (s.volume !== undefined) this.audio.setVolume(s.volume);
    if (s.music !== undefined) this.audio.setMusicVolume(s.music);
    this._displayPreferences(s);
    if (s.sfx === false) this.audio.setMuted(true);
    return s;
  }

  pause() {
    this.paused = true;
    if (this.game?.conquest) this._releaseBattleInput();
    this.ui.setSpeedUI(this.speed, this.paused, this.netMode);
    this.pointerLock?.sync();
  }

  // ---------------- frame ----------------

  resize() {
    const w = window.innerWidth, h = window.innerHeight;
    if (this.game?.conquest && this._camDistTarget == null) this.camDist = conquestZoom(w,h);
    // CSS follows rotation immediately, even before the resize event.
    // Three should scale the drawing buffer without pinning the hit area.
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    frameConquest(this.camera,w,h,this.game?.conquest);
    this.camera.updateProjectionMatrix();
    this.tacticalVisuals.resize(w, h);
  }

  _panReplayCamera(dt) {
    let dx = 0;
    let dz = 0;
    const binds = this.binds();
    const active = document.activeElement;
    const editing = !!document.querySelector?.('#social-panel[open], #friend-party-dialog[open]') || (!!active && (/^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName) || active.isContentEditable));
    if (!editing) {
      if (isHeld(binds, this.keys, 'move_up')) dz -= 1;
      if (isHeld(binds, this.keys, 'move_down')) dz += 1;
      if (isHeld(binds, this.keys, 'move_left')) dx -= 1;
      if (isHeld(binds, this.keys, 'move_right')) dx += 1;
    }
    const speed = 22 * (this.camDist / 46);
    this.focus.x += dx * speed * dt;
    this.focus.z += dz * speed * dt;
    if (this._replayDrag) {
      const scale = this.camDist * 0.012;
      this.focus.x += this._replayDrag.dx * scale;
      this.focus.z += this._replayDrag.dy * scale;
      this._replayDrag.dx = 0;
      this._replayDrag.dy = 0;
    }
  }

  // Snap the camera onto the hero and keep it there until the player pans or
  // looks elsewhere. One path for Space, the Hero button when there is no
  // Keep, and the off-screen hero chip.
  _centerOnHero() {
    this._keepPeek = null;
    this._heroEdge?.commit(this._pointer);
    this._cameraPinned = true;
    this._recenter = true;
  }

  _beginCameraHold() {
    if (this._cameraHold) return;
    this._cameraHold = true;
    this._cameraHoldAt = performance.now();
    this._cameraHoldWasPinned = !!(this._cameraPinned || this._cameraLock);
    this._centerOnHero();
  }

  _releaseCameraHold() {
    if (!this._cameraHold) return;
    const long = performance.now() - (this._cameraHoldAt || 0) > 280;
    this._cameraHold = false;
    if (long && !this._cameraLock) this._cameraPinned = !!this._cameraHoldWasPinned;
  }

  _dodge() {
    // A roll pressed while down must not arrive on the first frame back.
    if (this.game?.conquest && this.myHero()?.dead) return;
    if (!this.game || this._canFoundHere() || this.paused || this.game.over || !this.ui.overlayHidden()) return;
    const dir = this.lastDir || { x: 0, z: 0 };
    this.issue({ t: 'dodge', p: this.myPlayer, x: dir.x, z: dir.z });
  }

  _toggleCameraLock() {
    this._cameraLock = !this._cameraLock;
    if (this._cameraLock) this._centerOnHero();
    else this._cameraPinned = false;
    this.ui.setCameraLock(!!this._cameraLock);
  }

  _lookAtAlly() {
    if (!this.game?.conquest || this.game.over || this.replay || this.mpRole === 'spectator'
        || !this.ui.overlayHidden() || this.missionIntro || this._preparingBattlefield) return;
    const ally = this.game.heroes[this.myPlayer ^ 1];
    if (ally && !ally.dead) this._inspectField(ally);
  }

  _inspectField(target) {
    // A quick look never orders the hero, changes the selected units or
    // drops Follow. Keep the original free-camera view across chained looks.
    this._heroEdge?.commit(this._pointer);
    this._recenter = false;
    this._keepPeek = {
      target, until:performance.now()+2500,
      origin:this._keepPeek?.origin || { x:this.focus.x, z:this.focus.z },
    };
  }

  _lookAtKeep() {
    const keep = this.game?.commanderBases ? this.game.hqFor(this.myPlayer) : this.game?.buildings.find((b) => b.kind === 'hq' && b.alive);
    if (!keep) {
      // No Keep yet (before founding) or none at all (the labyrinth trials):
      // the same button and key bring the camera back to the hero instead.
      this._centerOnHero();
      return;
    }
    if (this.game.conquest) return this._inspectField(keep);
    this._cameraPinned = false;
    this._keepPeek = { x: keep.cx ?? keep.x, z: keep.cz ?? keep.z, until: performance.now() + 2500 };
  }

  _updateCamera(dt) {
    frameConquest(this.camera,innerWidth,innerHeight,this.game?.conquest);
    if (!this.game) return;
    if (this._camDistTarget != null) {
      this.camDist += (this._camDistTarget - this.camDist) * (1 - Math.exp(-8 * dt));
      if (Math.abs(this._camDistTarget - this.camDist) < 0.02) this.camDist = this._camDistTarget;
    }

    const feel = this.feel();
    const binds = this.binds();
    const active = document.activeElement;
    const editing = !!document.querySelector?.('#social-panel[open], #friend-party-dialog[open]') || (!!active && (/^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName) || active.isContentEditable));
    let panX = 0, panZ = 0;
    if (!this.replay && !editing && !this.paused && !this._presentHold && this.ui.overlayHidden() && !this.game.over) {
      const held = (axis, action) => cameraAxisHeld(binds, this.keys, axis, {
        wasdCamera: !!feel.wasdCamera, actionFor, isHeld, cameraAction: action,
      });
      if (held('up', 'camera_up')) panZ -= 1;
      if (held('down', 'camera_down')) panZ += 1;
      if (held('left', 'camera_left')) panX -= 1;
      if (held('right', 'camera_right')) panX += 1;
      if (!this._padActive && feel.edgePan !== false && this._pointer?.in) {
        const pan = this.game.conquest
          ? (this._heroEdge ||= new HeroCameraEdge()).pan(this._pointer, innerWidth, innerHeight, performance.now())
          : edgePanDelta(this._pointer.x, this._pointer.y, window.innerWidth, window.innerHeight);
        panX += pan.panX;
        panZ += pan.panZ;
      }
    }
    const heldFollow = isHeld(binds, this.keys, 'camera_center');
    if ((panX || panZ) && !heldFollow) {
      this._keepPeek = null;
      this._cameraPinned = false;
      if (this._cameraLock) {
        this._cameraLock = false;
        this.ui.setCameraLock(false);
      }
    }
    const h = this.myHero();
    const followHero = !!(this.replay?.follow || this._cameraLock || heldFollow || this._cameraPinned);
    let visit = this._keepPeek?.target;
    if (visit && (heldFollow || this._recenter || visit.dead || visit.alive === false
      || this._keepPeek.until <= performance.now())) {
      if (!followHero && !this._recenter) {
        this.focus.x = this._keepPeek.origin.x;
        this.focus.z = this._keepPeek.origin.z;
      }
      visit = this._keepPeek = null;
    }
    const easeAim = this.game.conquest && !visit && this._cameraPinned && !this.replay && !this._cameraLock
      && !heldFollow && !this._recenter && !this._presentHold && h && !h.dead;
    if (!easeAim) this._aimMargin = 0;
    if (this.replay?.follow === false) {
      this._panReplayCamera(dt);
    } else if (visit) {
      this.focus.x = visit.cx ?? visit.x;
      this.focus.z = visit.cz ?? visit.z;
    } else if (this._recenter && h) {
      this.focus.x = h.x;
      this.focus.z = h.z;
      this._recenter = false;
      this._cameraPinned = true;
    } else if (followHero && h && !this._presentHold) {
      // Glued to the hero until the player pans. Tap Space to pin. Hold Space to follow.
      const lead = 1.6;
      const peek = this._keepPeek?.until > performance.now() && !h.mx && !h.mz && h.orderX == null ? this._keepPeek : null;
      // Leave room to see the enemy side on a narrow screen, without
      // steering the camera toward concealed units or rotating the map.
      const flank = this.game?.conquest && innerWidth < innerHeight ? (this.myPlayer < 2 ? 1 : -1) * 2.4 : 0;
      const offset = easeAim ? rainFraming(h,flank,this.camDist,this.camera.aspect) : flank;
      const tx = peek ? peek.x : h.x + (h.mx || 0) * lead + offset;
      const tz = peek ? peek.z : h.z + (h.mz || 0) * lead;
      const dx = tx - this.focus.x, dz = tz - this.focus.z;
      let k = 1 - Math.exp(-6 * dt);
      if (easeAim && (this.pendingAbility != null || this._aimMargin > 0)) {
        const pan = stepAimPan(dx, dz, this.camDist, this.camera.aspect,
          this.pendingAbility != null, dt, this._aimMargin);
        this._aimMargin = pan.margin;
        k *= pan.gain;
      }
      this.focus.x += dx * k;
      this.focus.z += dz * k;
    } else if ((panX || panZ) && !this._presentHold) {
      const len = Math.max(1, Math.hypot(panX, panZ));
      this.focus.x += (panX / len) * 30 * dt;
      this.focus.z += (panZ / len) * 30 * dt;
    }
    const mapSize = this.map?.size || MAP_SIZE;
    // Ride the relief: the focus point tracks the ground under it (softly, so
    // cresting a hill tilts the view instead of jolting it).
    if (this.map) {
      const gy = Math.max(0, this.map.groundY(this.focus.x, this.focus.z));
      this.focus.y += (gy - this.focus.y) * (1 - Math.exp(-4 * dt));
    }

    // Diorama angle: steep enough to read the whole base like a board game,
    // steeper still as you pull back.
    const elev = lerp(0.82, 1.05, clamp((this.camDist - 22) / 73, 0, 1));
    const hx = Math.cos(elev) * this.camDist, hy = Math.sin(elev) * this.camDist;
    // Pose the camera and refresh its world matrix at once: the renderer only
    // does that after this function returns, so a footprint measured from the
    // camera before `pose()` is last frame's.
    const pose = () => {
      this.camera.position.set(
        this.focus.x + Math.sin(this.camYaw) * hx,
        this.focus.y + hy,
        this.focus.z + Math.cos(this.camYaw) * hx,
      );
      this.camera.lookAt(this.focus.x, this.focus.y, this.focus.z);
      this.camera.updateMatrixWorld();
    };
    // Keep the viewport on the map: the ground the camera shows either side of
    // the focus (the screen corners dropped onto the ground) stays inside the
    // terrain, so the map never ends in a hard line against the sky. Measured
    // from THIS frame's pose — on flat ground the extents do not depend on
    // where the focus is, so measuring after posing is exact. Measured from
    // the previous frame's pose instead, the clamp lagged the pan by one step:
    // the focus slipped that step past the edge each frame and was pulled back
    // the next, a half-tile shimmer against any map edge (and a walking hero
    // dragged the focus off the map). When the clamp moves the focus, re-pose.
    pose();
    const ext = this._viewGroundExtent();
    // Reserve enough camera travel to follow either base in Twin Outposts,
    // even on a wide display or at maximum zoom.
    const travel = this.game.level?.laneTest ? mapSize * 0.56 : 0;
    const cx = clampViewAxis(this.focus.x, ext.l, ext.r, mapSize, undefined, travel);
    const cz = clampViewAxis(this.focus.z, ext.near, ext.far, mapSize, undefined, travel);
    if (cx !== this.focus.x || cz !== this.focus.z) {
      this.focus.x = cx; this.focus.z = cz;
      pose();
    }

    const shakeStep = stepCameraShake(this.shake, dt, {
      screenShake: screenShakeLevel(this.feel()),
      reduceMotion: !!this.motionPreference.matches,
    });
    this.shake = shakeStep.trauma;
    if (shakeStep.x || shakeStep.z) {
      // The shake slides the whole rig (position and target) together.
      // It is applied after the pose, so it never feeds the simulation.
      this.camera.position.x += shakeStep.x; this.camera.position.z += shakeStep.z;
      this.camera.lookAt(this.focus.x + shakeStep.x, this.focus.y, this.focus.z + shakeStep.z);
    }

    // Sun high and over the camera's left shoulder: the faces you look at
    // are lit, and shadows fall up-screen to the right like a lit tabletop.
    this.sun.position.set(this.focus.x - 34, this.focus.y + 78, this.focus.z + 26);
    this.sun.target.position.set(this.focus.x, this.focus.y, this.focus.z);
    const shadowSpan = shadowSpanFor(this.tacticalVisuals?.preset, this.camDist);
    if (Math.abs(shadowSpan - (this._shadowSpan || 0)) > 1) {
      this._shadowSpan = shadowSpan;
      Object.assign(this.sun.shadow.camera, { left: -shadowSpan, right: shadowSpan, top: shadowSpan, bottom: -shadowSpan });
      this.sun.shadow.camera.updateProjectionMatrix();
    }
  }

  // How much ground the camera shows either side of the focus: the four screen
  // corners, dropped onto the ground plane. The caller poses the camera first
  // (see _updateCamera), so this is the current frame's view. Returns zeros
  // when it cannot measure (then clampViewAxis falls back to the hard clamp).
  _viewGroundExtent() {
    const out = { l: 0, r: 0, near: 0, far: 0 };
    const cam = this.camera;
    if (!cam?.isPerspectiveCamera || !this.focus || cam.position.lengthSq() < 1) return out;
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (let i = 0; i < 4; i++) {
      _ndc.set(i & 1 ? 1 : -1, i & 2 ? 1 : -1);
      _cornerRay.setFromCamera(_ndc, cam);
      if (!_cornerRay.ray.intersectPlane(_groundPlane, _groundHit)) return out;
      minX = Math.min(minX, _groundHit.x); maxX = Math.max(maxX, _groundHit.x);
      minZ = Math.min(minZ, _groundHit.z); maxZ = Math.max(maxZ, _groundHit.z);
    }
    const span = Math.max(maxX - minX, maxZ - minZ);
    if (!Number.isFinite(span) || span > 6 * this.camDist * 4) return out;
    out.l = this.focus.x - minX; out.r = maxX - this.focus.x;
    out.near = this.focus.z - minZ; out.far = maxZ - this.focus.z;
    return out;
  }

  // No day and no night any more — but the sky still tells you something. The
  // light bleeds out of the world as Threat climbs, so a late siege LOOKS like
  // a late siege without ever gating the player on a clock.
  // Night surges: searchlights and flares (night-art.js), and a dry insect
  // bed while bugs hold ladders on the walls (a cue, not music).
  _updateNight(t) {
    const g = this.game;
    if (!g || !this.map) return;
    if (!this.nightArt || this.nightArt.scene !== this.scene) { this.nightArt?.dispose(); this.nightArt = new NightArt(this.scene); }
    this.nightArt.update(g, this.map, t);
    const ladders = g.ladders?.size || 0;
    if (ladders && t >= (this._chitterAt || 0)) {
      this.audio.chitter?.(Math.min(1, 0.3 + ladders / 12));
      this._chitterAt = t + 2.2 - Math.min(1.2, ladders * 0.08);
    }
  }

  _updateDayNight(dt) {
    const g = this.game;
    const dread = g.phase === 'found' ? 0 : Math.min(1, (g.threat || 0) / Math.max(1, THREAT.max * 0.7));
    const want = 1 - dread * 0.55;
    this._bright = this._bright === undefined ? want : this._bright + (want - this._bright) * (1 - Math.exp(-2.2 * dt));
    const b = this._bright;
    const pal = this.pal || {};
    const shadowHex = paletteShadow(pal);
    if (shadowHex !== this._shadowHex) {
      this._shadowHex = shadowHex;
      this.tacticalVisuals.setShadowColor(shadowHex);
    }
    const shadow = _tmpColA.setHex(shadowHex);
    const horizon = _tmpColB.setHex(pal.sky !== undefined ? pal.sky : 0xa8cfc4);
    const top = _tmpColC.setHex(paletteSkyTop(pal));
    // Threat drains the warmth out of the light toward the shadow colour —
    // a late siege LOOKS late without any day/night clock.
    const preset = this.tacticalVisuals?.preset;
    const pbr = preset?.materials === 'pbr';
    const high = preset?.tier === 'high';
    // Low keeps the previous fill. Medium and High drop the ambient floor so
    // the key, the shadow, and the room reflection actually show on the city.
    this.sun.intensity = lerp(1.2, pbr ? (high ? 3.35 : 2.85) : 2.3, b);
    this.sun.color.setRGB(1, pbr ? 0.88 : 0.93, pbr ? (high ? 0.68 : 0.76) : 0.8).lerp(shadow, (1 - b) * 0.35);
    this.hemi.intensity = lerp(0.48, pbr ? (high ? 0.34 : 0.5) : 0.75, b);
    this.hemi.color.setRGB(0.78, 0.88, 1).lerp(shadow, (1 - b) * 0.4);
    this.hemi.groundColor.copy(shadow);
    this.amb.intensity = pbr ? (high ? 0.045 : 0.11) : 0.35;
    if (g.level?.theme?.night) {
      // A cool night: a dim blue key, so beacons and light strips carry the scene.
      this.sun.intensity *= 0.5;
      this.sun.color.lerp(_tmpColD.setRGB(0.62, 0.74, 1), 0.65);
      this.hemi.intensity *= 0.75;
    }
    this.amb.color.copy(shadow).lerp(_tmpColD.setRGB(1, 1, 1), 0.45);
    horizon.lerp(shadow, (1 - b) * 0.6);
    top.lerp(shadow, (1 - b) * 0.7);
    // A night surge: the light drains to a cold blue-black, ground and sky
    // alike, so the searchlights and flares carry the approaches.
    const night = g.nightLevel || 0;
    if (night > 0) {
      this.sun.intensity *= 1 - 0.82 * night;
      this.sun.color.lerp(_tmpColD.setRGB(0.55, 0.66, 1), 0.7 * night);
      this.hemi.intensity *= 1 - 0.72 * night;
      this.hemi.color.lerp(_tmpColD.setRGB(0.35, 0.45, 0.75), night);
      this.hemi.groundColor.lerp(_tmpColD.setRGB(0.02, 0.03, 0.06), night);
      this.amb.intensity *= 1 - 0.78 * night;
      horizon.lerp(_tmpColD.setHex(0x0c1424), 0.85 * night);
      top.lerp(_tmpColD.setHex(0x04070e), 0.9 * night);
    }
    const mid = _tmpColE.copy(top).lerp(horizon, 0.45);
    mid.r = Math.min(1, mid.r * 1.06);
    mid.g = Math.min(1, mid.g * 1.02);
    this.scene.background = this.sky.set(top, horizon, mid) || horizon.clone();
    this.scene.fog.color.copy(horizon);
    const b2 = b;
    // Windows glow when it's dark.
    const glow = Math.max(lerp(0.85, 0, b2), 0.9 * (g.nightLevel || 0));
    if (Math.abs(glow - (this._winGlow || 0)) > 0.05) {
      this._winGlow = glow;
      for (const rec of this.buildingMeshes.values()) {
        rec.mesh.traverse((o) => {
          if (o.isMesh && o.userData.window) o.material.emissiveIntensity = glow;
        });
      }
    }
  }

  _setupFogOfWar() {
    if (this.fogOfWar) {
      this.scene.remove(this.fogOfWar.mesh);
      this.fogOfWar.mesh.geometry.dispose();
      this.fogOfWar.buildingSight.dispose();
      this.fogOfWar.exploredSight.dispose();
      this.fogOfWar.material.dispose();
      this.fogOfWar = null;
    }
    if (!this.game || !this.map) return;
    const size=this.map.size||MAP_SIZE;
    const buildingSight=new THREE.DataTexture(new Uint8Array(size*size),size,size,THREE.RedFormat);
    buildingSight.minFilter=buildingSight.magFilter=THREE.LinearFilter;
    const exploredSight = new THREE.DataTexture(new Uint8Array(size * size), size, size, THREE.RedFormat);
    exploredSight.minFilter = exploredSight.magFilter = THREE.LinearFilter;
    const points = Array.from({ length: MAX_VISION_SOURCES }, () => new THREE.Vector3(-9999, -9999, 0));
    const material = new THREE.ShaderMaterial({
      transparent: true,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        uVisionCount: { value: 0 },
        uVision: { value: points },
        uBuildingSight: { value: buildingSight },
        uExploredSight: { value: exploredSight },
        uMapSize: { value: size },
        uDarkness: { value: FOG_DARKNESS },
        uExploredVeil: { value: FOG_EXPLORED_VEIL },
        uInnerVeil: { value: FOG_INNER_VEIL },
        uSoftness: { value: FOG_BOUNDARY_FEATHER },
      },
      vertexShader: `
        varying vec2 vWorldXZ;
        void main() {
          vec4 world = modelMatrix * vec4(position, 1.0);
          vWorldXZ = world.xz;
          gl_Position = projectionMatrix * viewMatrix * world;
        }
      `,
      fragmentShader: `
        #define MAX_VISION ${MAX_VISION_SOURCES}
        uniform int uVisionCount;
        uniform vec3 uVision[MAX_VISION];
        uniform sampler2D uBuildingSight;
        uniform sampler2D uExploredSight;
        uniform float uMapSize;
        uniform float uDarkness;
        uniform float uExploredVeil;
        uniform float uInnerVeil;
        uniform float uSoftness;
        varying vec2 vWorldXZ;
        void main() {
          vec2 fogUV = vWorldXZ / uMapSize;
          float visible = texture2D(uBuildingSight, fogUV).r;
          float explored = texture2D(uExploredSight, fogUV).r;
          for (int i = 0; i < MAX_VISION; i++) {
            if (i >= uVisionCount) break;
            float distanceToScout = distance(vWorldXZ, uVision[i].xy);
            float sourceVisibility = 1.0 - smoothstep(
              uVision[i].z - uSoftness,
              uVision[i].z,
              distanceToScout
            );
            visible = max(visible, sourceVisibility);
          }
          float alpha = mix(mix(uDarkness, uExploredVeil, explored), uInnerVeil, visible);
          vec3 tone = mix(vec3(0.006, 0.009, 0.018), vec3(0.028, 0.047, 0.065), explored);
          gl_FragColor = vec4(tone, alpha);
        }
      `,
    });
    const coverage = this.game.conquest ? size * 3 : size;
    const geometry = new THREE.PlaneGeometry(coverage, coverage);
    geometry.rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(size / 2, 0.04, size / 2);
    mesh.renderOrder = 10000;
    mesh.frustumCulled = false;
    this.scene.add(mesh);
    this.fogOfWar = { mesh, material, points, buildingSight, exploredSight };
    this._updateFogOfWar();
  }

  _updateFogOfWar() {
    if (!this.fogOfWar) return;
    const sources = fogMobileSources(this.game);
    const structures=fogBuildingSources(this.game),f=this.fogOfWar;
    if (structures!==f.structures) {
      paintBuildingSight(f.buildingSight.image.data, f.buildingSight.image.width, structures);
      f.buildingSight.needsUpdate=true;f.structures=structures;
    }
    const memory = rememberFog(this.game, sources.concat(structures));
    if (f.exploration !== memory || f.explorationRevision !== memory.revision) {
      f.exploredSight.image.data = memory.tiles;
      f.exploredSight.needsUpdate = true;
      f.exploration = memory;
      f.explorationRevision = memory.revision;
    }
    for (let i = 0; i < this.fogOfWar.points.length; i++) {
      const source = sources[i];
      this.fogOfWar.points[i].set(
        source ? source.x : -9999,
        source ? source.z : -9999,
        source ? source.radius : 0,
      );
    }
    this.fogOfWar.material.uniforms.uVisionCount.value = sources.length;
  }

  _consumeEvents() {
    const g = this.game;
    if (this._practice?.game === g) this._practice.update();
    if (g.conquest && !this.replay && this.mpRole !== 'spectator') noteCombat(this.ui, g, this.myHero());
    if (g.conquest && !this.replay && !this._practice && !this._seedRun && this.mpRole !== 'spectator') noteConquestMoments(g, this.myPlayer);
    // The sim can run many ticks per frame (catch-up after a hidden tab, the
    // co-op pump). Replaying hundreds of stale FX events in one frame is a
    // hitch and an air-raid of sounds — keep only the freshest burst.
    if (g.events.length > 90) {
      // A busy frame can have more effects after the finishing blow. Keep
      // results, world changes and the latest local order in their original order.
      const older = g.events.slice(0, g.events.length - 30);
      const lastOrder = older.findLastIndex(e => e.player === this.myPlayer && ['hold', 'rally', 'orderconfirmed'].includes(e.type));
      const lastLevel = older.findLastIndex(e => e.type === 'levelup' && e.heroId === this.myHero()?.id);
      const keep = older.filter((e, i) => e.type === 'victory' || e.type === 'defeat'
        || e.type === 'founded' || e.type === 'firstsiege'
        || (e.type === 'expansionLost' && isBotSiege(g))
        || (e.type === 'outpostAttack' && e.player === this.myPlayer) || i === lastOrder || i === lastLevel);
      g.events.splice(0, g.events.length - 30, ...keep);
    }
    const vision=fogVisionSources(g);
    const hiddenEffects=new Set(['shot','spit','zdeath','death','groundstrike','cast','stealth']);
    for (const e of castleBattleEvents(g, vision, this.myPlayer)) {
      if (g.conquest && consumeFieldEvent(this, e, vision)) continue;
      if(hiddenEffects.has(e.type)) {
        const x=e.fx??e.x,z=e.fz??e.z;
        if(Number.isFinite(x) && !visibleInFog(vision,x,z) && !(Number.isFinite(e.tx)&&visibleInFog(vision,e.tx,e.tz)))continue;
      }
      this.audio.eventGain=eventHearingGain(this.myHero() || (this.isSpectator ? {x:this.focus.x,z:this.focus.z} : null),e);
      switch (e.type) {
        case 'stride':
          showStride(this, e, (x,z) => visibleInFog(vision, x, z));
          break;
        case 'conquestPing': {
          if (!g.conquest || e.player === this.myPlayer || this.replay || this.mpRole === 'spectator') break;
          if ((e.player >> 1) === (this.myPlayer >> 1)) this.audio.allyCall();
          break;
        }
        case 'heroElimination': {
          if (!g.conquest || this.replay || this.mpRole === 'spectator') break;
          if (e.player !== this.myPlayer && !e.assists.includes(this.myPlayer)) break;
          this.audio.takedown(e.player === this.myPlayer);
          const fallen = g.heroes[e.victim];
          if (!fallen || this.motionPreference.matches || !visibleInFog(vision, fallen.x, fallen.z)) break;
          this._spawnAbilityRing(fallen.x, fallen.z, { color: 0xffdb7d, radius: .4, to: 1.9, width: .14, life: .35, opacity: .8 });
          this.burst(fallen.x, this.map.groundY(fallen.x,fallen.z)+.65, fallen.z,
            {count:16, color:0xffda73, speed:1.7, life:.56, size:.35, up:3.7});
          break;
        }
        case 'outpost': {
          if (!g.conquest) break;
          const name = outpostName(e.kind);
          const post = g.conquest.sites[e.site];
          if ((this.myPlayer >> 1) === e.side) {
            this.ui.conquestNews = { game:g, until:g.time + 3, text:post.name + ' · ' + name + ' built' };
            this.audio.bannerCall(true);
          }
          break;
        }
        case 'conquestCapture':
        case 'conquestWave': {
          const captured = e.type === 'conquestCapture';
          const ours = (this.myPlayer >> 1) === e.side;
          const post = g.conquest.sites[e.site];
          this._spawnAbilityRing(e.x, e.z, { color: ours ? 0x6bffe1 : 0xff7186, radius: 1, to: post.radius,
            width: captured ? .36 : .14, life: captured ? .95 : .52, opacity: captured ? .96 : .5 });
          if (e.banner) {
            this.ui.conquestNews = { until: g.time + 3.5, game:g,
              text: post.name + (ours ? ' · Stay near the standard for armor.' : ' · Rival standard approaching. Focus the bearer.') };
            this.audio.bannerCall(ours);
          }
          if (captured) {
            this.ui.conquestNews = { until: g.time + 2.8, game: g,
              text: ours ? post.name + ' won · +' + e.count + ' troops marching'
                : 'Rivals took ' + post.name + ' · Enemy troops on the march' };
            this.audio.bannerCall(ours);
            if (!this.motionPreference.matches && visibleInFog(vision, e.x, e.z)) {
              this.burst(e.x, .6, e.z, { count: 26, color: ours ? 0x70ffe6 : 0xff8878,
                speed: 3.2, life: .68, size: .44, up: 4.8 });
            }
          }
          break;
        }
        case 'bossphase':
          if (g.ironRain?.longSiege && visibleInFog(vision, e.x, e.z)) {
            this._spawnAbilityRing(e.x, e.z, { color: 0x81ffef, radius: 5, to: 1, width: .32, life: .55, opacity: .9 });
          }
          break;
        case 'groundstrike': {
          if(visibleInFog(vision,e.x,e.z)) {
            if (e.kind === 'regent') {
              this._spawnAbilityRing(e.x, e.z, { color: 0xff6633, radius: .45, to: e.radius, width: .38, life: .34, opacity: .95 });
              this._spawnAbilityRing(e.x, e.z, { color: 0xffda77, radius: .8, to: e.radius, width: .17, life: .58, opacity: .9 });
              this.burst(e.x, .4, e.z, { count: this.motionPreference.matches ? 6 : 28, color: 0xffbb66, speed: 4, life: .52, size: .5, up: 4 });
              break;
            }
            if (e.heroKey === 'nightshed' && e.abilityKey === 'phase_brake') {
              this._spawnAbilityRing(e.x, e.z, { color: 0xb9f5ff, radius: .3, to: e.radius, width: .28, life: .38, opacity: .95 });
              this._spawnAbilityRing(e.x, e.z, { color: 0x8a83ff, radius: e.radius, to: e.radius * 1.18, width: .2, life: .4, opacity: .72 });
              this.burst(e.x, .55, e.z, { count: this.motionPreference.matches ? 7 : 24, color: 0xc8f8ff, speed: 3.5, life: .55, size: .45, up: 3.7 });
              break;
            }
            this._impactRing(e.x,e.z,{color:e.color||(e.kind==='acid'?0xdfff55:0xff7844),radius:e.radius,life:.28});
            this.burst(e.x, 0.35, e.z, { count: 16, color: e.color || 0xff7844, speed: 2.2, life: 0.4, size: 0.5, up: 1.6 });
          }
          break;
        }
        case 'herorelease': {
          if(e.fromId===this.myHero()?.id)this._coachSawAttack=true;
          if(!visibleInFog(vision,e.fx,e.fz)&&!visibleInFog(vision,e.tx,e.tz))break;
          if(e.kind==='melee')break; // melee sound and flash belong at contact
          if (e.heroKey === 'sniper' && e.kind === 'hero') {
            const muzzle = this._muzzlePoint(e, 'sniper');
            this.audio.shoot('sniper');
            this._spawnProjectile(e, {
              kind: 'sniper', dur: e.duration, arc: 0,
              color: 0xffeaba, trail: 0xffcd70, impact: null,
            });
            this.burst(muzzle.x, muzzle.y, muzzle.z, {
              count: 7, color: 0xffeaba, speed: 1.5, life: 0.1, size: 0.58,
            });
            break;
          }
          this.audio.shoot(e.color ? e.heroKey : e.kind === 'shotgun' ? 'shotgun' : 'soldier');
          this._spawnProjectile(e,{dur:e.duration,impact:null,...(e.color ? { color: e.color, trail: e.color } : {})});
          const muzzle=this._muzzlePoint(e,e.kind);
          this.burst(muzzle.x,muzzle.y,muzzle.z,{count:e.kind==='shotgun'?10:5,color:e.color || 0xffdf8a,speed:1,life:.12,size:.5});
          break;
        }
        case 'spellhit': {
          if (!visibleInFog(vision, e.tx, e.tz)) break;
          this.hitFeedback ||= new HitFeedback(this.scene, (x,z) => this.map.groundY(x,z));
          this.hitFeedback.addSpellHit(e);
          if (!e.continuous && e.fromId === this.myHero()?.id) this.audio.hitConfirm(e.crit);
          if (e.abilityKey === 'faultline') {
            this._spawnAbilityRing(e.tx, e.tz, { color: e.crit ? 0xffcd81 : 0xaeffda, radius: .18, to: .94, life: .26, opacity: .88, width: .19 });
          }
          break;
        }
        case 'heroimpact': {
          if(!visibleInFog(vision,e.tx,e.tz))break;
          this.hitFeedback ||= new HitFeedback(this.scene,(x,z)=>this.map.groundY(x,z));
          const contact = heroContactPoint(e);
          this.hitFeedback.show(contact);
          if(e.fromId===this.myHero()?.id&&e.damage>0)this.audio.hitConfirm(e.crit || e.precision);
          if (e.targetKind === 'building') {
            if (e.kind === 'melee') this.audio.melee();
            const hit = this._targetPoint(contact, e.kind);
            this.burst(hit.x, hit.y, hit.z, {count:8,color:0xffd27a,speed:2.2,life:.22,size:.36,up:1});
            break;
          }
          if (e.heroKey === 'sniper' && e.kind === 'hero') {
            if (e.damage > 0) {
              const hit = this._targetPoint(e, 'sniper');
              const strongHit = e.crit || e.precision;
              const color = strongHit ? 0xffcc75 : 0xffeaba;
              this.burst(hit.x, hit.y, hit.z, {
                count: strongHit ? 12 : 6, color, speed: 2.6, life: 0.18,
                size: 0.38, spread: 0.25, up: 0.6,
              });
            }
            break;
          }
          if(e.kind==='melee')this.audio.melee();
          this._impactRing(e.tx,e.tz,{color:e.kind==='melee'?0xffd27a:0xffefb0,radius:e.kind==='melee'?1:.55,life:.18,count:8});
          this.burst(e.tx,this.map.groundY(e.tx,e.tz)+.7,e.tz,{count:8,color:0xffd27a,speed:1.8,life:.22,size:.32,up:1});
          break;
        }
        case 'shot': {
          this._presentCue(e);
          if (e.fromId === this.myHero()?.id) this._coachSawAttack = true;
          if (visibleInFog(vision,e.tx,e.tz)) {
            this.hitFeedback ||= new HitFeedback(this.scene, (x, z) => this.map.groundY(x, z));
            this.hitFeedback.show(e);
            if (e.fromId === this.myHero()?.id && e.damage > 0) {
              this.audio.hitConfirm(e.crit);
              if (e.crit && performance.now() >= (this._criticalImpactAt || 0)) {
                this._criticalImpactAt = performance.now() + 90;
                this._impactRing(e.tx, e.tz, { color: 0xffe39a, radius: 1.0, count: 8, life: 0.16 });
              }
            }
          }
          this._unitAttackCue(e);
          if (e.abilityKey === 'assassinate') {
            const rec = this.unitMeshes.get(e.fromId);
            if (rec) rec.railKick = 0.34;
            if (e.fromId === this.myHero()?.id) this._addShake(SHAKE.assassinate);
            const muzzle = this._muzzlePoint(e, 'sniper');
            const hit = this._targetPoint(e, 'sniper');
            if (g.conquest) this.audio.shoot('ranger');
            else this.audio.railLance();
            if (visibleInFog(vision, e.fx, e.fz)) {
              this.burst(muzzle.x, muzzle.y, muzzle.z,
                { count: 10, color: 0xffe3ac, speed: 3.5, life: 0.18, size: 0.94, spread: 0.55, up: 0.35 });
            }
            if (visibleInFog(vision, e.tx, e.tz)) {
              this.stream(muzzle.x, muzzle.y, muzzle.z, hit.x, hit.y, hit.z,
                { count: 22, color: 0x9ef5ff, size: 0.85, life: 0.26 });
              this.burst(hit.x, hit.y, hit.z,
                { count: 20, color: 0xe6fbff, speed: 4.1, life: 0.32, size: 0.64, up: 1 });
              this._impactRing(e.tx, e.tz, { color: 0x9ef5ff, radius: 1.45, count: 12, life: 0.26 });
            }
            break;
          }
          if (e.kind === 'melee') {
            this.audio.melee();
            this._impactRing(e.tx, e.tz, { color: 0xffd27a, count: 18, radius: 1.25, life: 0.26, size: 0.42 });
            this.burst(e.tx, 0.7, e.tz, { count: 14, color: 0xffd27a, speed: 2.9, life: 0.3, size: 0.5, up: 1.6 });
            this.burst(e.tx, 0.6, e.tz, { count: 9, color: 0x9c1f1f, speed: 1.9, life: 0.4, size: 0.48, up: 1.3 });
            this._addShake(SHAKE.melee);
            break;
          }
          if (e.kind === 'siege_tank' || e.kind === 'strike_plane') {
            const plane = e.kind === 'strike_plane';
            const muzzle = this._muzzlePoint(e, e.kind);
            this.audio.shoot(plane ? 'tower' : 'shotgun');
            this.burst(muzzle.x, muzzle.y, muzzle.z,
              { count: plane ? 7 : 10, color: 0xffd299, speed: 1.3, life: 0.27, size: 0.74 });
            this._spawnProjectile(e, {
              ty: plane ? 0.17 : undefined,
              impact: { kind: e.kind, color: plane ? 0xffa268 : 0xffd590,
                count: plane ? 24 : 14, radius: plane ? 4.2 : 1.25,
                burst: plane ? 16 : 10, speed: 3.2, life: 0.44, size: 0.58, up: 1.3, spread: 0.55 },
            });
            break;
          }
          if (e.kind === 'shotgun') {
            // Point-blank thunder: pellets now travel to the actual hit volume
            // before the impact VFX fires, so the eye can track the shot.
            this.audio.shoot('shotgun');
            const muzzle = this._muzzlePoint(e, 'shotgun');
            this.burst(muzzle.x, muzzle.y, muzzle.z, { count: 14, color: 0xffe08a, speed: 2.0, life: 0.16, size: 0.78, spread: 0.3, up: 0.5 });
            const ang = Math.atan2(e.tx - e.fx, e.tz - e.fz);
            for (let p = 0; p < 9; p++) {
              const a = ang + (p - 4) * 0.13;
              const spread = 0.25 + Math.random() * 0.35;
              this._spawnProjectile(e, {
                kind: 'shotgun',
                tx: e.tx + Math.sin(a) * spread,
                tz: e.tz + Math.cos(a) * spread,
                ty: 0.6,
                dur: 0.22 + Math.random() * 0.04,
                impact: { kind: 'shotgun', color: 0xfff2b0, ring: p === 4, burst: p === 4 ? 12 : 2, radius: 1.1, speed: 2.2, life: 0.28, size: 0.38, up: 1.1 },
              });
            }
            this._addShake(SHAKE.shotgun);
            break;
          }
          if (e.kind === 'flame') {
            this.audio.shoot('tower');
            const muzzle = this._muzzlePoint(e, 'flame');
            this._spawnProjectile(e, { kind: 'flame', ty: 0.45, impact: { kind: 'flame', color: 0xff8a3c, count: 18, radius: 1.3, burst: 18, speed: 2.5, life: 0.34, size: 0.56, up: 1.6, spread: 1.2 } });
            this.stream(muzzle.x, muzzle.y, muzzle.z, e.tx, 0.5, e.tz, { count: 9, color: 0xff8a3c, size: 0.62, life: 0.34 });
            this._towerRecoil(e.fx, e.fz, e.tx, e.tz);
            break;
          }
          this.audio.shoot(g.conquest ? 'ranger' : e.kind === 'hero' ? 'soldier' : e.kind === 'ballista' || e.kind === 'outpostSiege' ? 'sniper' : e.kind === 'outpost' ? 'tower' : e.kind);
          this._spawnProjectile(e, {
            ty: e.kind === 'ballista' ? 0.8 : undefined,
            impact: {
              kind: e.kind,
              color: e.kind === 'ballista' ? 0xfff2b0 : 0xffd75e,
              count: e.kind === 'ballista' ? 16 : 12,
              radius: e.kind === 'ballista' ? 1.35 : 0.95,
              burst: e.kind === 'ballista' ? 10 : 6,
              speed: e.kind === 'ballista' ? 1.8 : 1.35,
              life: 0.28,
              size: e.kind === 'ballista' ? 0.44 : 0.34,
              up: 1.25,
            },
          });
          const muzzle = this._muzzlePoint(e, e.kind || 'soldier');
          const hit = this._targetPoint(e, e.kind || 'soldier', { ty: e.kind === 'ballista' ? 0.8 : undefined });
          this.burst(muzzle.x, muzzle.y, muzzle.z, { count: 6, color: 0xffe08a, speed: 1.0, life: 0.16, size: 0.58, spread: 0.12, up: 0.35 });
          const steps = 8;
          for (let i = 1; i < steps; i++) {
            const t = i / steps;
            this.burst(lerp(muzzle.x, hit.x, t), lerp(muzzle.y, hit.y, t), lerp(muzzle.z, hit.z, t),
              { count: 1, color: 0xfff2b0, speed: 0.1, life: 0.14, size: 0.38, spread: 0.02, up: 0 });
          }
          if (e.kind === 'tower' || e.kind === 'ballista' || e.kind === 'outpost' || e.kind === 'outpostSiege') this._towerRecoil(e.fx, e.fz, e.tx, e.tz);
          break;
        }
        case 'zdeath':
          this._presentCue(e);
          this.spawnCorpse(e);
          // A skitter pops in a small spray of ichor: a few flecks, readable.
          if (e.enemyType === 'skitter' && visibleInFog(vision, e.x, e.z)) this.burst(e.x, this.map.groundY(e.x, e.z) + 0.35, e.z, { count: 3, color: 0x9dbb34, speed: 1.6, life: 0.35, size: 0.22, up: 1.4 });
          if (e.big && this.audio.eventGain > 0 && performance.now() >= (this._eliteImpactAt || 0)) {
            this._eliteImpactAt = performance.now() + 300;
            this.audio.eliteBreak();
            this._impactRing(e.x, e.z, { color: 0xb9dfff, radius: 2.2, count: 16, life: 0.35 });
          }
          this.burst(e.x, 0.5, e.z, { count: e.big ? 22 : 10, color: 0xd9c8ff, speed: e.big ? 3.2 : 2.4, life: 0.4, size: e.big ? 0.7 : 0.5, up: 2 });
          this.burst(e.x, 0.55, e.z, { count: e.big ? 6 : 3, color: 0xffffff, speed: 0.6, life: 0.16, size: e.big ? 1.3 : 0.9, up: 0.4 });
          this.deathSfxT -= 1;
          if (this.deathSfxT <= 0) { this.audio.zombieDeath(); this.deathSfxT = 2; }
          break;
        case 'bite': {
          if (e.fromId) this.zombieAttacks.set(e.fromId, { t: 0.34, dur: 0.34, tx: e.tx ?? e.x, tz: e.tz ?? e.z });
          const aerial = e.sourceAirHeight > 0 || e.targetAirHeight > 0;
          const targetY = aerial ? this.map.groundY(e.x, e.z) + (e.targetAirHeight || 0) + 0.65 : 0.65;
          if (e.fx !== undefined) {
            const sourceY = aerial ? this.map.groundY(e.fx, e.fz) + (e.sourceAirHeight || 0) + 0.72 : 0.72;
            this.stream(e.fx, sourceY, e.fz, e.x, targetY, e.z, { count: 3, color: 0xff4636, size: 0.34, life: 0.18 });
          }
          this.burst(e.x, targetY + 0.05, e.z, { count: 4, color: 0xffb070, speed: 1.2, life: 0.3, size: 0.35, up: 1 });
          break;
        }
        case 'udeath': {
          const rec = this.unitMeshes.get(e.fromId);
          if (rec?.mesh.userData.arsenal) {
            rec.destroyT = rec.u.def.air ? 0.85 : 0.5;
            this.burst(e.x, arsenalHeight(rec.u) + 0.45, e.z,
              { count: 15, color: 0xffbe79, speed: 2.5, life: 0.52, size: 0.62, up: 1.3 });
          }
          this.burst(e.x, 0.5, e.z, { count: 20, color: 0xbfe0ff, speed: 2.5, life: 0.6, size: 0.55, up: 2 });
          this.audio.zombieDeath();
          break;
        }
        case 'build':
          if (!e.quiet) {
            this.audio.build();
            this.burst(e.x, 0.3, e.z, { count: 20, color: 0xc9b48a, speed: 2.4, life: 0.55, size: 0.65, up: 1.9, spread: 1.1 });
            this._addShake(SHAKE.build);
          }
          break;
        case 'branch':
          this.audio.train();
          this.burst(e.x, 0.4, e.z, { count: 14, color: 0xb98fdc, speed: 1.6, life: 0.5, size: 0.5, up: 1.8 });
          break;
        case 'paycoin':
          this._spawnPayCoins(e.fx, e.fz, e.tx, e.tz, e.n || 1);
          break;
        case 'refundcoin':
          this._spawnPayCoins(e.fx, e.fz, e.tx, e.tz, e.n || 1);
          this.audio.coin();
          this.stream(e.fx, 0.3, e.fz, e.tx, 0.9, e.tz, { count: Math.min(12, e.n || 1), color: 0xfff2b0, size: 0.48, life: 0.45 });
          break;
        case 'coinspawn':
          if (e.fx !== undefined) {
            this.stream(e.fx, 1.2, e.fz, e.x, 0.35, e.z, { count: 2, color: 0xffd75e, size: 0.35, life: 0.3 });
          }
          break;
        case 'coin':
          this.audio.coin();
          this.stream(e.x, 0.4, e.z, e.hx, 0.9, e.hz, { count: 3, color: 0xffd75e, size: 0.42, life: 0.25 });
          this.burst(e.hx, 0.9, e.hz, { count: 3, color: 0xfff2b0, speed: 0.8, life: 0.25, size: 0.4, up: 1 });
          break;
        case 'lootseen':
          this.audio.click();
          this.burst(e.x, 0.6, e.z, { count: 12, color: 0xa8e6ff, speed: 1.4, life: 0.7, size: 0.4, up: 1.6 });
          break;
        case 'lootdrop':
          this.burst(e.x, 0.6, e.z, { count: 6, color: 0xcfd8dc, speed: 1.0, life: 0.5, size: 0.35, up: 1.2 });
          break;
        case 'packFull':
          if (e.player === this.myPlayer) {
            const key = this.binds().drop_item;
            this.ui.showFieldBanner(key ? `Field pack full. Open it to choose a find, or press ${keyLabel(key)} to drop the newest.`
              : 'Field pack full. Open it to choose a find to drop.', 'bad', 4000);
          }
          break;
        case 'dropBlocked':
          if (e.player === this.myPlayer) this.ui.showFieldBanner('No clear ground nearby. Your item stayed in the field pack.', 'bad', 3200);
          break;
        case 'loot': {
          this.audio.build();
          this.burst(e.x, 1.0, e.z, { count: 18, color: 0xffe38a, speed: 2.0, life: 0.8, size: 0.5, up: 2.2 });
          const it = itemInfo(e.key);
          if (it) this.ui.showFieldBanner(`${it.icon} ${it.name}`, it.desc, 2600);
          break;
        }
        case 'income':
          this.audio.coin();
          this.burst(e.x, 2.6, e.z, { count: 4, color: 0xffd75e, speed: 1.1, life: 0.5, size: 0.45, up: 1.8 });
          break;
        case 'muster':
          this.audio.train();
          this.burst(e.x, 0.5, e.z, { count: 8, color: 0x8fd8ff, speed: 1.6, life: 0.5, size: 0.42, up: 1.6 });
          break;
        case 'hivemuster':
          this._pingHive(e.x, e.z);
          if (e.surge) this.audio.chitter?.(1);
          break;
        case 'surge':
          this.audio.alarm();
          this._addShake(SHAKE.surge);
          // Game._surge queues the full warning for the battle feed.
          break;
        case 'nodeseen':
          this.audio.click();
          this.ui.addPing(e.x, e.z);
          break;
        case 'loot':
          this.audio.build();
          this.burst(e.x, 0.7, e.z, { count: 30, color: 0xd8b45e, speed: 2.6, life: 1.0, size: 0.6, up: 2.4 });
          break;
        case 'nodetaken':
          this.audio.build();
          this.burst(e.x, 0.6, e.z, { count: 34, color: 0x59ff9c, speed: 3, life: 0.9, size: 0.65, up: 2.6 });
          break;
        case 'nodelost':
          this.audio.demolish();
          this.burst(e.x, 0.6, e.z, { count: 26, color: 0xff3c2e, speed: 2.6, life: 0.8, size: 0.6, up: 2.2 });
          break;
        case 'repair':
          this.burst(e.x, 1.0, e.z, { count: 3, color: 0x8fe8ff, speed: 1.0, life: 0.35, size: 0.34, up: 1.4 });
          break;
        case 'towerpriority':
          this.audio.click();
          this.burst(e.x, 2.8, e.z, { count: 8, color: 0xffe9a8, speed: 1.2, life: 0.4, size: 0.36, up: 1.2 });
          break;
        case 'spit': {
          const shot = e.enemyShot === 'spore' ? 'spore' : 'spit';
          const color = shot === 'spore' ? 0xa6df77 : 0xc9d84e;
          this.bhitSfxT -= 1;
          if (this.bhitSfxT <= 0) { this.audio.hitBuilding(); this.bhitSfxT = 4; }
          if (e.fromId) this.zombieAttacks.set(e.fromId, { t: 0.36, dur: 0.36, tx: e.x, tz: e.z });
          this._spawnProjectile(e, {
            kind: shot,
            fy: 0.92,
            ty: e.targetKind === 'building' ? 1.0 : 0.62,
            impact: { kind: shot, color, count: 10, radius: 0.75, burst: 8, speed: 1.4, life: 0.28, size: 0.34, up: 0.9, spread: 0.2 },
          });
          {
            const muzzle = this._muzzlePoint(e, shot, { fy: 0.92 });
            const hit = this._targetPoint(e, shot, { ty: e.targetKind === 'building' ? 1 : 0.65 });
            this.stream(muzzle.x, muzzle.y, muzzle.z, hit.x, hit.y, hit.z,
              { count: 2, color, size: 0.34, life: 0.22 });
          }
          break;
        }
        case 'claimStarted': {
          const site = this.map?.sites?.[e.site];
          this.ui.showFieldBanner(`🏳️ Claiming ${site?.name || 'the town'} — hold your ground · ${CLAIM_SECONDS}s`, '', 2600);
          this.audio.click();
          break;
        }
        case 'claimDenied': {
          if (e.p !== this.myPlayer) break;
          if (e.reason === 'gold') this.ui.showFieldBanner(`💰 Claiming a town costs ${KEEP_PRICE} gold.`, '', 2800);
          else this.ui.showFieldBanner('🚩 Your hero must stand on the town\'s ground to claim it — ride to the flag.', '', 3200);
          this.audio.deny();
          break;
        }
        case 'claimEnded': {
          if (e.reason === 'left') this.ui.showFieldBanner('The claim broke — your hero left the town\'s ground.', '', 2800);
          else if (e.reason === 'gold') this.ui.showFieldBanner(`💰 The Keep\'s price (${KEEP_PRICE} gold) left the purse — claim again.`, '', 3000);
          else if (e.reason === 'beaten') this.ui.showFieldBanner('🏳️ A rival claimed that town first — choose another.', '', 3200);
          break;
        }
        case 'outpostAttack': {
          if(e.player !== this.myPlayer) break;
          const site=g.map.sites[e.site], name=castleClaimNotes[site?.referenceId]?.[0] || site?.name || 'Your outpost';
          this.ui.addPing(e.x,e.z);
          this.audio.underattack();
          this.ui.showFieldBanner(name+' is under attack!', 'warn', 4000);
          break;
        }
        case 'gateState': if(e.id!=null&&!e.blocked){const gp=this.game.plots.find(p=>p.id===e.id);if(gp?.gate){const gx=gp.gate[0]+.5,gz=gp.gate[1]+.5,col=e.open?0x3ee6d2:0xff7a3d;
            // A brief, faint ripple in the door's new state colour.
            this._spawnAbilityRing(gx,gz,{color:col,radius:1,to:3.5,life:.45,opacity:.35,width:.12});}}
          if(e.player===this.myPlayer)this.ui.showFieldBanner(e.blocked?'Gate still open — clear the crossing first.':e.open?'Gate open — anyone can pass.':(g.commanderBases||gameKit(g)?.doors)?'Gate shut.':'Gate defended — allies can pass.',e.blocked?'warn':'info',1600);break;
        case 'expansionLost': case 'expansionClaimed': {
          if (e.type === 'expansionLost' && isBotSiege(g) && !this.netMode && !this.replay) {
            if (g.over) break;
            const loss = botBaseLoss(g, e, vision);
            if (loss) {
              this.ui.showFieldBanner(loss.text, loss.kind, 4000);
              break;
            }
          }
          if(e.player===this.myPlayer){
            const site=g.map.sites[e.site],name=castleClaimNotes[site?.referenceId]?.[0]||site?.name||'Your outpost';
            this.ui.showFieldBanner(e.type==='expansionLost'?name+' lost — gold and troop production stopped.':name+' claimed as an outpost.',e.type==='expansionLost'?'bad':'good',3800);
          }
          break;
        }
        case 'founded': {
          // Procedural plots grade their footprint. Authored Castle sites
          // reuse the existing terrain, minimap and beacon scene objects.
          const terrainChanged = !this.map.referenceStudy;
          if (terrainChanged) {
            this.scene.remove(this.terrain);
            this._disposeObject3D(this.terrain);
            this.terrain = this.map.buildTerrain();
            this.scene.add(this.terrain);
            this._rememberCulledProps(this.terrain);
            this.map.drawMinimap(document.getElementById('minimap-base'));
          }
          if (this.game.commanderBases) this._syncCommanderPlazas();
          else {
            if (this.plaza) this.scene.remove(this.plaza);
            this.plaza = this._buildPlaza(e.x, e.z);
            this.scene.add(this.plaza);
          }
          if (terrainChanged) this._applyPresentation();
          else if (this.tacticalVisuals?.preset) dressObject(this.plaza, this.tacticalVisuals.preset.materials !== 'lambert');
          if (!this.game.soloCastleExpansion && !this.game.commanderBases && !this._canFoundHere()) this._clearSiteMarkers();
          this.audio.build();
          this._addShake(SHAKE.founded);
          this.burst(e.x, 0.5, e.z, { count: 40, color: 0xffd75e, speed: 3, life: 0.9, size: 0.7, up: 3 });
          break;
        }
        case 'nestdown':
          this.audio.demolish();
          this._addShake(SHAKE.nestDown);
          this.burst(e.x, 0.8, e.z, { count: 40, color: 0xb44dff, speed: 3.4, life: 0.9, size: 0.7, up: 3 });
          this.burst(e.x, 0.5, e.z, { count: 24, color: 0x3a2a4a, speed: 2.6, life: 0.8, size: 0.7, up: 2.4 });
          break;
        case 'orderconfirmed':
          if (e.player === this.myPlayer) {
            this._noteCoach({ type: 'stance', stance: e.stance });
            this._stanceBanner(e.stance);
            this.audio.eventGain = 1;
            this.audio.click();
          }
          break;
        case 'firstsiege':
          this.audio.eventGain = 1;
          this.audio.levelup();
          this.ui.showFieldBanner(`FIRST SIEGE BROKEN · +${e.reward} gold. Repair, reinforce, then push the lanes.`, 'good', 3200);
          this._noteCoach({ type: 'firstsiege' });
          break;
        case 'rally':
          if (e.player === this.myPlayer) { this._noteCoach({ type: 'stance', stance: e.stance }); this._stanceBanner(e.stance); }
          this.audio.train();
          this.burst(e.x, 0.3, e.z, { count: 10, color: 0x59ff9c, speed: 1.4, life: 0.5, size: 0.45, up: 1.6 });
          break;
        case 'hold':
          if (e.player === this.myPlayer) { this._noteCoach({ type: 'stance', stance: e.stance }); this._stanceBanner(e.stance); }
          this._impactRing(e.x, e.z, { color: 0x8acbff, radius: 5.5, count: 20, life: 0.55 });
          this.audio.click();
          break;
        case 'bhit':
          this.bhitSfxT -= 1;
          if (this.bhitSfxT <= 0) { this.audio.hitBuilding(); this.bhitSfxT = 4; }
          if (e.fromId) this.zombieAttacks.set(e.fromId, { t: 0.36, dur: 0.36, tx: e.x, tz: e.z });
          if (e.fx !== undefined) this.stream(e.fx, 0.72, e.fz, e.x, 0.75, e.z, { count: 3, color: 0xff4636, size: 0.34, life: 0.18 });
          this._buildingHitCue(e.x, e.z);
          this.burst(e.x, 0.6, e.z, { count: 2, color: 0x565349, speed: 1.4, life: 0.3, size: 0.35, up: 1.2 });
          break;
        case 'breach':
          // The wall gives: debris and dust, a hard shake, a beat of slow-mo.
          this.burst(e.x, this.map.groundY(e.x, e.z) + 1.2, e.z, { count: 30, color: 0x5d6168, speed: 4.2, life: 1.2, size: 1.0, up: 3.4 });
          this.burst(e.x, this.map.groundY(e.x, e.z) + 0.6, e.z, { count: 26, color: 0xb19a74, speed: 2.0, life: 2.0, size: 2.4, up: 1.4, spread: 1.4 });
          this._addShake(e.gate ? SHAKE.breachGate : SHAKE.breachWall);
          this._slowmoT = Math.max(this._slowmoT || 0, 0.7);
          this.audio.breachBoom?.();
          break;
        case 'ladderCollapse':
          // A chain of bugs peels off the wall: a short punch and a chitin spray.
          this.burst(e.x, this.map.groundY(e.x, e.z) + 1.6, e.z, { count: Math.min(14, 2 * e.n), color: 0x8a5a32, speed: 2.4, life: 0.6, size: 0.3, up: 1.8 });
          this._addShake(SHAKE.ladder);
          this.audio.chitter?.(0.7);
          break;
        case 'flare':
          this.audio.flarePop?.();
          break;
        case 'bdestroyed':
          this.audio.demolish();
          this.burst(e.x, 0.5, e.z, { count: 30, color: 0x7c6a4a, speed: 3, life: 0.8, size: 0.7, up: 2.6 });
          this._addShake(SHAKE.buildingDown);
          break;
        case 'horde':
          this.audio.alarm();
          this._addShake(e.final ? SHAKE.hordeFinal : SHAKE.horde);
          break;

        case 'deny': this.audio.deny(); break;
        case 'cast': {
          if (!this.replay && this.mpRole !== 'spectator' && e.heroId === this.myHero()?.id) {
            this._battlePortrait?.noteCast(this.myHero(), e.key, performance.now());
          }
          this._presentCue(e);
          const caster = this.unitMeshes.get(e.heroId);
          if (e.key === 'assassinate') {
            this.audio.cast(e.key);
            break;
          }
          if (caster) {
            const duration = e.key === 'phase_brake' && e.targetX != null ? .70 : .52;
            caster.cast = { t: duration, dur: duration, kind: e.key, targetX: e.targetX, targetZ: e.targetZ };
          }
          this.audio.cast({ weave: 'smoke', grenade: 'shrapnel', hammer: 'sunstrike', fortify: 'shieldup', brew: 'splash', clone: 'shimmer', summon: 'shimmer' }[e.key] || e.key);
          const CAST_COLORS = {
            windstep: 0xa7efb4, stonebound: 0xf5ad66, bastion: 0x82deff,
            nightthorn: 0xde9eff, hearthmist: 0x9cf399, soulbloom: 0x70f5bb,
            hammer: 0x7a9cf0, grenade: 0xd8b45e, weave: 0x7fd85e, fortify: 0x8fd0ff, brew: 0xffb347, clone: 0xffa64d, summon: 0x8fd6ff, choir: 0xf0d060,
            shrapnel: 0x66e8ff, take_aim: 0xabbdff, assassinate: 0x9ef5ff,
            faultline: 0xcba0ff, phase_brake: 0xb593ff, compression_well: 0x866ad1,
            relay_field: 0x69e6d2, relief_column: 0x69e6d2, relay_step: 0x69e6d2,
            trueflight: 0xf3c53d, glass_sight: 0x9dffc2, meridian: 0xfff1c2,
            rift_lance: 0xd8721f, stillpoint: 0xffd27a, dread_well: 0x6a4fae, unmake: 0xfff1c9,
            mending_pulse: 0xb7f0c8, still_ward: 0x8fd6ff,
          };
          const col = CAST_COLORS[e.key] || 0xffe9a8;
          const R = e.radius;
          const n = Math.min(40, Math.round(R * 6));
          for (let i = 0; i < n; i++) {
            const a = (i / n) * Math.PI * 2;
            this.burst(e.x + Math.cos(a) * R * 0.85, 0.25, e.z + Math.sin(a) * R * 0.85,
              { count: 1, color: col, speed: 0.5, life: 0.45, size: 0.55, spread: 0.15, up: 1.4 });
          }
          this.burst(e.x, 0.4, e.z, { count: 14, color: col, speed: R * 0.8, life: 0.4, size: 0.5, up: 1.2 });
          if (e.key === 'hammer') {
            this._spawnAbilityRing(e.x, e.z, { color: 0xeaf2ff, radius: 0.45, to: R, life: 0.34, opacity: 0.95, width: 0.2 });
            this._spawnAbilityRing(e.x, e.z, { color: 0x7a9cf0, radius: 0.7, to: R * 1.18, life: 0.48, opacity: 0.72, width: 0.28, delay: 0.06 });
          } else if (e.key === 'weave') {
            this._spawnAbilityRing(e.x, e.z, { color: 0x72cfff, radius: 0.5, to: 2.3, life: 0.38, opacity: 0.85, width: 0.16 });
          } else if (e.key === 'fortify') {
            this._spawnAbilityRing(e.x, e.z, { color: 0x8fd0ff, radius: 0.4, to: R, life: 0.4, opacity: 0.9, width: 0.24 });
          } else if (e.key === 'brew') {
            this._spawnAbilityRing(e.x, e.z, { color: 0xffb347, radius: 0.4, to: R, life: 0.5, opacity: 0.6, width: 0.3 });
          }
          this._addShake(e.key === 'hammer' ? SHAKE.hammer : e.key === 'fortify' ? SHAKE.fortify : SHAKE.castHit);
          break;
        }
        case 'evade':
          if (g.conquest && e.dodgeId != null) break;
          this.burst(e.x, 1.0, e.z, { count: 6, color: 0xdfe8ff, speed: 1.0, life: 0.3, size: 0.34, up: 1.4 });
          break;
        case 'expire':
          this.burst(e.x, 0.5, e.z, { count: 10, color: 0xc9d8ff, speed: 1.1, life: 0.5, size: 0.5, up: 1.4 });
          break;
        case 'fortify':
          this.audio.click();
          this._impactRing(e.x, e.z, { color: 0x8fd0ff, count: 24, radius: e.r || 7, life: 0.5, size: 0.5 });
          break;
        case 'clone':
          this.burst(e.x, 0.5, e.z, { count: 18, color: 0xffa64d, speed: 1.8, life: 0.5, size: 0.5, up: 1.6 });
          break;
        case 'summon':
          this.burst(e.x, 0.6, e.z, { count: 20, color: 0x8fd6ff, speed: 1.6, life: 0.6, size: 0.5, up: 1.8 });
          break;
        case 'shieldproc':
          this.burst(e.x, 1.0, e.z, { count: 10, color: 0x9fd6ff, speed: 1.0, life: 0.4, size: 0.42, up: 1.4 });
          break;
        case 'nightshedEssence':
          queueNightshedEssence(this, g, e, (x, z) => visibleInFog(vision, x, z));
          break;
        case 'fracturemark':
        case 'fractureburst': {
          if (!visibleInFog(vision, e.x, e.z)) break;
          const burst = e.type === 'fractureburst';
          if (burst && g.heroes.some(hero => hero.id === e.fromId && hero.key === 'nightshed')) {
            queueNightshedImpact(this, e, (x, z) => visibleInFog(vision, x, z));
            break;
          }
          this._spawnAbilityRing(e.x, e.z, {
            color: 0xcba0ff, radius: .28, to: burst ? 1.2 : .72, life: .24, opacity: .8, width: .16,
          });
          if (burst) this.burst(e.x, .7, e.z, { count: e.crossedBand ? 15 : 9,
            color: e.crossedBand ? 0xffcf8a : 0xe9c6ff, speed: 2.4, life: .24, size: .38 });
          break;
        }
        case 'brewzone':
          this.burst(e.x, 0.2, e.z, { count: 6, color: e.color || 0xffb347, speed: 0.4, life: 0.5, size: 0.6, spread: 1.6, up: 0.4 });
          break;
        case 'mend':
          this._spawnAbilityRing(e.x, e.z, { color: e.color || 0xb7f0c8, radius: 0.4, to: e.radius || 4, life: 0.45, opacity: 0.8, width: 0.18 });
          this.burst(e.x, 0.8, e.z, { count: 14, color: e.color || 0xb7f0c8, speed: 1.2, life: 0.5, size: 0.45, up: 1.8 });
          break;
        case 'zap':
          this.burst(e.x, 0.6, e.z, { count: 5, color: 0x4dd8c8, speed: 1.8, life: 0.25, size: 0.4, up: 1.4 });
          break;
        case 'weavehit':
          this.burst(e.x, 0.7, e.z, { count: 8, color: 0x7fd85e, speed: 2.0, life: 0.35, size: 0.5, up: 1.5 });
          this.burst(e.x, 0.6, e.z, { count: 4, color: 0x9c1f1f, speed: 1.4, life: 0.3, size: 0.4, up: 1.2 });
          break;
        case 'grenade': {
          // Lobbed concussion grenade: arc trail, then a dirty knockback blast.
          this._spawnAbilityRing(e.tx, e.tz, { color: 0xffc45e, radius: e.r || 4, to: 0.35, life: 0.52, opacity: 0.68, width: 0.18 });
          this._spawnProjectile(e, { kind: 'grenade', fy: 1.0, ty: 0.45, dur: 0.52,
            impact: { kind: 'grenade', color: 0xffc45e, radius: e.r || 4, count: 30, burst: 22, speed: 3.0, life: 0.42, size: 0.54, up: 2.0, spread: 0.9 } });
          this.stream(e.fx, 1.0, e.fz, e.tx, 0.3, e.tz, { count: 8, color: 0xd8b45e, size: 0.4, life: 0.3 });
          this._addShake(SHAKE.grenade);
          break;
        }
        case 'stealth':
          this.audio.stealthOn();
          this.burst(e.x, 0.5, e.z, { count: 12, color: 0x8a8f96, speed: 0.8, life: 0.8, size: 0.8, up: 0.8 });
          break;
        case 'ping':
          this.ui.addPing(e.x, e.z);
          break;
        case 'underattack':
          this.audio.underattack();
          break;
        case 'bossspawn':
          this.audio.bossHorn();
          this._addShake(SHAKE.bossSpawn);
          this.burst(e.x, 0.5, e.z, { count: 30, color: 0xff3c2e, speed: 3, life: 1, size: 0.8, up: 3 });
          break;
        case 'bossdown':
          this.audio.victory();
          this._addShake(SHAKE.bossDown);
          this.burst(e.x, 0.6, e.z, { count: 60, color: 0xffd75e, speed: 4.5, life: 1.2, size: 0.8, up: 4 });
          this.burst(e.x, 0.5, e.z, { count: 40, color: 0xc8a6ff, speed: 3.5, life: 0.9, size: 0.7, up: 3 });
          break;
        case 'enrage':
          this.audio.bossHorn();
          this.burst(e.x, 0.8, e.z, { count: 24, color: 0xff5d2e, speed: 2.5, life: 0.8, size: 0.7, up: 2.5 });
          break;
        case 'roarwave': {
          this.audio.roar();
          const n = 36;
          for (let i = 0; i < n; i++) {
            const a = (i / n) * Math.PI * 2;
            this.burst(e.x + Math.cos(a) * e.r * 0.7, 0.4, e.z + Math.sin(a) * e.r * 0.7,
              { count: 1, color: 0xb98fdc, speed: 1.2, life: 0.5, size: 0.6, spread: 0.2, up: 1.4 });
          }
          this._addShake(SHAKE.roar);
          break;
        }
        case 'brood':
          this.burst(e.x, 0.4, e.z, { count: 14, color: 0x8fae3a, speed: 2, life: 0.6, size: 0.55, up: 2 });
          break;
        case 'levelup': {
          const local = !this.replay && this.mpRole !== 'spectator' && e.heroId === this.myHero()?.id;
          if (local) {
            this.audio.eventGain = 1;
            this.audio.levelup();
            this.ui.showHeroLevelUp(e.level, e.pointsEarned, e.skillPoints);
          }
          if (!local && !visibleInFog(vision, e.x, e.z)) break;
          const reduced = this.motionPreference.matches;
          this._spawnAbilityRing(e.x, e.z, { color: 0xffdd81, radius: reduced ? 1.6 : .7,
            to: reduced ? 1.6 : 3.5, life: reduced ? .45 : .68, width: .22 });
          if (reduced) break;
          this._spawnAbilityRing(e.x, e.z, { color: 0xfff3bf, radius: .5, to: 2.5, life: .5, delay: .1, width: .14 });
          const floor = this.map.groundY(e.x, e.z);
          this.burst(e.x, floor + .4, e.z, { count: 24, color: 0xffd75e, speed: 1.8, life: .82, size: .46, up: 4 });
          this.burst(e.x, floor + 1.1, e.z, { count: 10, color: 0xfff4c6, speed: .9, life: .58, size: .31, up: 2.8 });
          break;
        }
        case 'heroupgrade':
        case 'auraupgrade': {
          if (e.heroId === this.myHero()?.id && !this.replay && this.mpRole !== 'spectator') this.audio.click();
          if (this.motionPreference.matches || !visibleInFog(vision, e.x, e.z)) break;
          const floor = this.map.groundY(e.x, e.z);
          this.burst(e.x, floor + .3, e.z, { count: 12, color: 0x9fd6ff, speed: 1.2, life: .45, size: .4, up: 1.8 });
          break;
        }
        case 'herodown':
          if (g.conquest && e.heroId !== this.myHero()?.id) break;
          this.audio.herodown();
          this._addShake(SHAKE.heroDown);
          break;
        case 'revive':
          if (g.conquest && e.heroId !== this.myHero()?.id && !visibleInFog(vision,e.x,e.z)) break;
          if (!g.conquest || e.heroId === this.myHero()?.id) this.audio.revive();
          this.burst(e.x, 0.3, e.z, { count: 24, color: 0x9fd6ff, speed: 1.4, life: 0.8, size: 0.55, up: 2.8 });
          break;
        case 'victory': case 'defeat': {
          if (this._practice?.game === g) {
            queueMicrotask(() => { if (this.game === g) this._finishPractice(true); });
            break;
          }
          if(g.castleRelations){
            if(this.replay){this._noteReplayEnd();break;}
            const result=castleSideResult(g.castleRelations),won=result?.winners.includes(this.myPlayer)??false;
            const watching = g.conquest && this.mpRole === 'spectator';
            if (!watching) {
              if (won) this.audio.victory();
              else this.audio.defeat();
            }
            this.pause();
            this._recordGameEnd(won);
            this.ui.showEnd(won,g.stats,g.threatLevel,g.levelId,g.mode,0,watching ? null : this._endExtras,g);break;
          }
          if(e.type==='defeat'){
            if(this.replay){this._noteReplayEnd();break;}
            this.audio.defeat();this._addShake(SHAKE.defeat);this.pause();this._recordGameEnd(false);
            this.ui.showEnd(false,g.stats,g.threatLevel,g.levelId,g.mode,this.profile.bestSurvival||0,this._endExtras,g);break;
          }
          if (this.replay) { this._noteReplayEnd(); break; }
          this.audio.victory();
          this.pause();
          this._recordGameEnd(true);
          this.ui.showEnd(true, g.stats, g.threatLevel, g.levelId, g.mode, this.profile.bestSurvival || 0, this._endExtras, g);
          break;
        }
      }
    }
    this.audio.eventGain=1;
    g.events.length = 0;
  }

  // Kick a living unit into a visible attack pose on the exact shot event.
  _unitAttackCue(e) {
    if (!e.fromId) return;
    const rec = this.unitMeshes.get(e.fromId);
    if (!rec) return;
    const dur = e.kind === 'melee' ? 0.44 : e.kind === 'shotgun' ? 0.34 : e.heroKey ? 0.3 : 0.22;
    rec.attack = { t: dur, dur, kind: e.kind || 'shot', aim: { x: e.tx, z: e.tz } };
  }

  // Kick the nearest tower head toward its target with a little recoil.
  _towerRecoil(fx, fz, tx, tz) {
    for (const rec of this.buildingMeshes.values()) {
      if (rec.b.kind !== 'tower' && rec.b.kind !== 'outpost') continue;
      if (Math.abs(rec.b.cx - fx) < 0.6 && Math.abs(rec.b.cz - fz) < 0.6) {
        const head = rec.mesh.userData.head;
        if (head) {
          head.rotation.y = Math.atan2(tx - fx, tz - fz);
          rec.recoil = 0.16;
        }
        return;
      }
    }
  }

  _buildingHitCue(x, z) {
    let best = null;
    let bestD = 4;
    for (const rec of this.buildingMeshes.values()) {
      const d = (rec.b.cx - x) ** 2 + (rec.b.cz - z) ** 2;
      if (d < bestD) { best = rec; bestD = d; }
    }
    if (best) best.impact = { t: 0.2, dur: 0.2 };
  }

  _updateTutorial(dt) {
    if (this._coach && this.game) {
      const hero = this.myHero();
      if (hero) {
        if (!this._coachOrigin) this._coachOrigin = { x: hero.x, z: hero.z };
        const events = [];
        if (Math.hypot(hero.x - this._coachOrigin.x, hero.z - this._coachOrigin.z) > 1.4) events.push({ type: 'move' });
        if (this.game.phase !== 'found') events.push({ type: 'founded' });
        if (this.game.plots.some(plot => plot.kind !== 'hq' && plot.tier > 0)) events.push({ type: 'built' });
        if (this.game.soloCastleExpansion && this.game.builders?.approved?.length) events.push({ type: 'approved' });
        if (this.game.firstSiege?.stage === 'complete') events.push({ type: 'firstsiege' });
        if (this._coachSawAttack) { events.push({ type: 'attack' }); this._coachSawAttack = false; }
        if (events.length) this._coach = coachApply(this._coach, events);
        const siege = this.game.firstSiege;
        const ride = coachStep(this._coach)?.id === 'ride' ? ridePointer(this.map?.sites, hero.x, hero.z, this.game.site) : null;
        const recoveryTick = `${this._coach.index}:${this.game.phase}:${siege?.stage}:${Math.floor(this.game.time * 4)}`;
        if (recoveryTick !== this._coachRecoveryTick) {
          this._coachRecoveryTick = recoveryTick;
          this._coachRecovery = firstSiegeRecovery(this.game, this.myPlayer, coachStep(this._coach)?.id);
        }
        const paintKey = `${this._coach?.index}|${this.game.phase}|${siege?.stage}|${siege?.waveIds.length}|${Math.ceil(this.game.nests[siege?.nestId]?.musterT || 0)}|${ride?.key || ''}|${this._coachRecovery?.key || ''}`;
        if (paintKey !== this._coachPaintKey) { this._coachPaintKey = paintKey; this._paintCoach(); }
      }
      return;
    }
    if (!this._tut || !this.game) return;
    this._tutT = (this._tutT || 0) + dt;
    const step = this._tut.steps[this._tut.i];
    if (step && this._tutT >= step[0]) {
      const text=typeof step[1]==='function'?step[1]():step[1];
      if(text)this.ui.showFieldBanner(text, '', 5200);
      this._tut.i++;
      if (this._tut.i >= this._tut.steps.length) this._tut = null;
    }
  }

  _autoTuneQuality(dt) {
    // Only Auto moves. An explicit Low, Medium, or High choice stays where
    // the player put it. A sustained stretch under ~40 FPS steps one tier.
    this.tacticalVisuals.noteFrame(dt);
    const active = this.game ? !this.paused : false;
    if (!active || this.tacticalVisuals.choice !== 'auto') {
      this.slowFrameT = 0;
      return;
    }
    const slow = dt > 1 / 40;
    this.slowFrameT = slow ? this.slowFrameT + dt : Math.max(0, this.slowFrameT - dt * 0.5);
    if (this.slowFrameT < 2 || this.tacticalVisuals.quality === 'low') return;
    this.slowFrameT = 0;
    const next = stepDownTier(this.tacticalVisuals.quality);
    this.tacticalVisuals.applyTier(next);
    this.ui.setQualityUI(this.tacticalVisuals.choice, this.tacticalVisuals.quality);
    this.ui.showBanner(`Graphics stepped to ${next} to hold 40 FPS. Auto is still selected.`, '', 5500);
  }

  frame() {
    this.pointerLock?.sync();
    if (this._preparingBattlefield && !this._warmupFrame) return;
    const dt = Math.min(this.clock.getDelta(), 0.1);
    // Keep the camera on wall time. Play the recorded captain's gesture,
    // gait and particles on the same timeline as the recorded spells.
    const watching = this.replay && this.game?.conquest;
    const motionDt = watching ? (this.replay.paused || this.replay.seeking ? 0 : dt * this.replay.speed)
      : this.game?.conquest ? (this.paused ? 0 : dt * this.speed) : dt;
    const hit = tickHitStop(this._hitFeel, dt);
    this._hitFeel = { hold: hit.hold, gap: hit.gap };
    this._hitStop = hit.hold;
    this._presentHold = hit.present;
    this._frameMs = this._frameMs * 0.88 + dt * 1000 * 0.12;
    const t = this.clock.elapsedTime;
    this._autoTuneQuality(dt);
    this._refreshDiagnosticsUI(false);
    if (this.missionIntro) {
      this.missionIntro.elapsed += dt;
      const progress = Math.min(1, this.missionIntro.elapsed / 4);
      const eased = progress * progress * (3 - 2 * progress);
      if (!this.missionIntro.held) this.camDist = this.missionIntro.distance + 16 * (1 - eased);
      if (progress >= 1) this._finishMissionIntro();
    }
    if (this._pendingLessons && !this.missionIntro) this._openOpeningLessons();
    this._updateCamera(dt);
    this._updateHeroIndicator();
    this._beginCull();
    const hitVision=this.game ? fogVisionSources(this.game) : [];
    this.hitFeedback?.update(this._hitStop > 0 ? 0 : motionDt,(x,z)=>visibleInFog(hitVision,x,z));

    this._audioSceneAt = (this._audioSceneAt || 0) - dt;
    if (this._audioSceneAt <= 0) {
      this._audioSceneAt = 0.25;
      const g=this.game, listener=this.myHero();
      const nearby=g?.zombies?.filter(z=>!z.dead && hearingGain(listener,z)>0).length || 0;
      if (nearby >= 2) this._audioCombatUntil=t+5;
      const battleCue = this.castleScore.update(g, nearby, this.myPlayer);
      const watchingResult = g?.conquest && g.over && this.mpRole === 'spectator';
      this.audio.updateScene({inMatch:!!g && !watchingResult,over:g?.over,won:localScoreWin(g, this.myPlayer),phase:g?.phase,
        castleCue: g ? battleCue : 'preparation',biome:g?.level?.theme?.terrain,combat:!!g && t<(this._audioCombatUntil || 0),
        select:!!document.querySelector('#screen-setup:not(.hidden)')});
    }

    // The Briarford title is opaque. Resume the character stage only
    // once another screen can actually show it.
    if (!this.game && this.titleSpace && this.ui._lastScreen !== 'account') {
      this._updateTitleSpace(t);
    }
    if (!this.game || (this.game.over && !this.replay)) this.ui.pollMenuPad();

    if(!this.game&&this._builderMesh)this._builderMesh.visible=false;
    if (this.game) {
      if (!this._preparingBattlefield && !this.missionIntro && !this.replay) this._updateHeroInput();
      const jumping = this.replay?.seeking;
      if (this.replay) this._advanceReplay(dt);
      else if (!this._preparingBattlefield && !this.paused && !this.game.over && !this.missionIntro) {
        const simStarted = performance.now();
        let simTicks = 0;
        if (this.netMode) {
          const before = this.simFrame;
          this._advanceNetSim();
          simTicks = Math.max(0, this.simFrame - before);
        } else {
          if (this._practice?.waiting || this.ui.guide?.waiting) this.acc = 0;
          else this.acc += dt * this.speed;
          let steps = 0;
          while (this.acc >= SIM_DT && steps < 10) {
            this.game.update(SIM_DT);
            this.acc -= SIM_DT;
            steps++;
          }
          if (steps === 10) this.acc = 0;
          simTicks = steps;
        }
        if (simTicks > 0) this._simTickMs = (performance.now() - simStarted) / simTicks;
      }

      if (this.replay && (this.replay.speed > 2 || jumping) && this.game.events) {
        const keep = this.game.events.filter((event) => event.type === 'victory' || event.type === 'defeat');
        this.game.events.length = 0;
        for (const event of keep) this.game.events.push(event);
      }
      this._consumeEvents();
      if (this._earlyCast) this._advanceCast();
      if (this._heroRoute) this._advanceRoute();
      if (this.ui.banners?.returnPlan) this._advanceReturn();
      this._presentHold = this._presentHold || this._hitStop > 0;
      if (this._orderMarker) {
        this._orderMarkerLife -= dt;
        const life = this._orderMarkerLife;
        const pulse = this.game.conquest ? orderPulse(life, this.motionPreference.matches) : null;
        this._orderMarker.material.opacity = pulse?.opacity ?? Math.max(0, life / 0.7);
        this._orderMarker.scale.setScalar(pulse?.size ?? (1 + (0.7 - Math.max(life, 0)) * 0.85));
        if (life <= 0) this._clearOrderMarker();
      }
      this.map.syncLabyrinthDoors?.(this.game);
      this._syncBuildings(dt);
      // One presentation pass for every animation frame, however many
      // simulation ticks that frame had to catch up. The camera frustum was
      // built once above; props and units reuse it.
      if (this.impostors && !this._presentHold) {
        this.impostors.begin();
        this._impostorOpen = true;
      }
      // Let the captain breathe before the first order. Once paused,
      // freeze the pose as well as the combat timers, without a jump on resume.
      if (this.game.conquest && !watching) this._fieldPoseTime = (this._fieldPoseTime || 0) + motionDt;
      const poseTime = watching ? this.game.time + this.replay.acc : this.game.conquest ? this._fieldPoseTime : t;
      if (this.game.conquest) syncBriarford(this, poseTime);
      this._syncUnits(poseTime, motionDt, watching && jumping);
      if (this.game.conquest) syncStructureSight(this);
      this._syncBuilder(t);
      this._syncApprovedMarks();
      this._syncCrewYard();
      this._syncNests(t);
      this._syncLoot(t);
      this._syncPlots(t);
      if(this.game.pearlBell)syncCaisson(this,THREE,fogVisionSources(this.game));
      if(this.game.emptySaddle)syncSaddle(this,THREE,fogVisionSources(this.game));
      if(this.game.ninthDescent)syncDescent(this,THREE,fogVisionSources(this.game));
      if(this.game.paintedGiant)syncGiant(this,THREE,fogVisionSources(this.game));
      if(this.game.violetStair)syncViolet(this,THREE,fogVisionSources(this.game));
      if(this.game.bellTrench)syncBell(this,THREE,fogVisionSources(this.game));
      if(this.game.rotaryYard)syncRotary(this,THREE,fogVisionSources(this.game));
      if(this.game.ledger)syncLedger(this,THREE,fogVisionSources(this.game));
      if(this.game.orchard)syncOrchard(this,THREE,fogVisionSources(this.game));
      if(this.game.harpSections)syncHarp(this,THREE,fogVisionSources(this.game));
      if(this.game.wickOak)syncWick(this,THREE,fogVisionSources(this.game));
      if(this.game.prismShelf)syncPrism(this,THREE,fogVisionSources(this.game));
      if(this.game.heronFerry)syncHeron(this,THREE,fogVisionSources(this.game));
      if(this.game.blueLung)syncLung(this,THREE,fogVisionSources(this.game));
      if(this.game.lanternWhale)syncWhale(this,THREE,fogVisionSources(this.game));
      if(this.game.mourningLoom)syncLoom(this,THREE,fogVisionSources(this.game));
      if(this.game.siphonCrown)syncSiphon(this,THREE,fogVisionSources(this.game));
      if(this.game.starling)syncStarling(this,THREE,fogVisionSources(this.game));
      if(this.game.emberVault)syncEmberVault(this,THREE,fogVisionSources(this.game));
      if(this.game.stormglass)syncStormglass(this,THREE,fogVisionSources(this.game));
      if(this.game.rainJar)syncJar(this,THREE,fogVisionSources(this.game));
      if(this.game.hartsTable)syncHearth(this,THREE,fogVisionSources(this.game));
      if(this.game.letterwing)syncWing(this,THREE,fogVisionSources(this.game));
      if(this.game.stoneFace)syncFace(this,THREE,fogVisionSources(this.game));
      if(this.game.redKilns)syncKilns(this,THREE,fogVisionSources(this.game));
      if(this.game.nightDial)syncDial(this,THREE,fogVisionSources(this.game));
      if(this.game.gripWorks)syncGrip(this,THREE,fogVisionSources(this.game));
      if(this.game.assemblySections)syncAssembly(this,THREE,fogVisionSources(this.game));
      if(this.game.keelSections)syncKeel(this,THREE,fogVisionSources(this.game));
      if(this.game.cutSections)syncCut(this,THREE,fogVisionSources(this.game));
      if(this.game.ravineSections)syncMillPerimeter(this,THREE,fogVisionSources(this.game),true);
      if(this.game.millSections)syncMillPerimeter(this,THREE,fogVisionSources(this.game));
      this._updateTacticalSelection();
      this._updateCombatCues(dt);

      // The two pond schemes share an approach. Only flag the near one;
      // the far proposal is not a second settlement inside this ruin.
      const pondOwner=this.game.pearlBell&&this.siteMarkers?.length?pondSurveyOwner(this.game,this.map.sites,this.myHero()):null;
      for(const beacon of this.siteMarkers||[]){
        const group=beacon.group, idx=group.userData.siteIdx;
        const owner = this.game.soloCastleExpansion ? this.game.site === idx : this.game.commanderBases?.some((base,p)=>base.site===idx && this.game.hqFor(p)?.kind==='hq');
        const hero=this.myHero(), site=this.map.sites[idx];
        const post=this.game.expansionAt(idx);
        if(post && beacon.label){
          const visible=!this.game.castleRelations || !rivalInView(this.game,post) || visibleInFog(fogVisionSources(this.game),site.x,site.z);
          const state=!visible?'':post.state==='ruined'?'Ruined outpost':post.ownerSeat===this.myPlayer?'Your outpost':rivalInView(this.game,post)?'Enemy outpost':'Allied outpost';
          if(group.userData.status!==state){
            group.userData.status=state;
            if(group.userData.stateLabel){this._disposeObject3D(group.userData.stateLabel);group.remove(group.userData.stateLabel);group.userData.stateLabel=null;}
            beacon.label.visible=!state;
            if(state){
              const label=this._makeLabelSprite('⚑',state);
              label.position.copy(beacon.label.position);label.scale.copy(beacon.label.scale);
              group.add(label);group.userData.stateLabel=label;
            }
          }
        }
        const distance = hero && !hero.dead ? Math.hypot(hero.x - site.x, hero.z - site.z) : Infinity;
        group.visible=!owner && ((!this.game.commanderBases && !this.game.soloCastleExpansion) || this._canFoundHere() || distance < 24)
          && (!this.game.pearlBell || !['played-SW','P13'].includes(site.referenceId) || site.referenceId===pondOwner);
        if (!group.visible) continue;
        let radius = 0;
        const founding = this.game.phase === 'found';
        const occupation = !!this.game.castleCapture;
        if (post?.state !== 'held') {
          if (occupation) radius = CASTLE_OCCUPATION_RADIUS;
          else if (!founding && this.game.soloCastleExpansion) radius = expansionRadius(this.game);
          else if (founding && this.game.instantTownClaim) radius = townClaimRadius(this.game, idx);
        }
        const inside = founding && !occupation ? heroOnSite(hero, site, radius) : distance < radius;
        beacon.setBoundary(radius, inside, beacon.groundAt);
        if (post?.state === 'held') beacon.glow.visible = beacon.pulse.visible = false;
        beacon.update(t);
      }
      this._surveySites();
      this._updateBlockedHint(dt);
      this._updateBlockFx(dt);
      this._updateCoins(t);
      this._updateZombieMeshes(poseTime, motionDt);
      if (this._impostorOpen) {
        this.impostors.commit();
        this._impostorOpen = false;
      }
      this._updateBars();
      this._updateNodeMarkers(t);
      this._updateDayNight(dt);
      this._updateNight(t);
      this._updateFogOfWar();
      this._updateTutorial(dt);

      // Authored building state is presentation-only: construction reveal,
      // impact response, and readable damaged/critical material treatment.
      for (const rec of this.buildingMeshes.values()) {
        const age = t - (rec.spawnT || 0);
        const art = buildingArtState(rec.b, age);
        if (art.phase === 'constructing') {
          const k = clamp(age / 0.7, 0, 1);
          const eased = 1 - (1 - k) ** 3;
          rec.mesh.scale.set(0.86 + eased * 0.14, 0.08 + eased * 0.92, 0.86 + eased * 0.14);
        } else rec.mesh.scale.setScalar(1);
        if (rec.impact) {
          rec.impact.t -= dt;
          const p = Math.sin(clamp(1 - rec.impact.t / rec.impact.dur, 0, 1) * Math.PI);
          rec.mesh.rotation.z = p * 0.045;
          rec.mesh.scale.x *= 1 + p * 0.04;
          rec.mesh.scale.y *= 1 - p * 0.06;
          if (rec.impact.t <= 0) rec.impact = null;
        } else rec.mesh.rotation.z = 0;
        for (const material of rec.materials || []) {
          const base = material.userData.artBaseColor;
          if (base && material.color) {
            const soot = art.damage * (art.phase === 'critical' ? 0.58 : 0.38);
            material.color.setRGB(
              base.r * (1 - soot) + 0.18 * soot,
              base.g * (1 - soot) + 0.07 * soot,
              base.b * (1 - soot) + 0.035 * soot,
            );
          }
          const baseEmissive = material.userData.artBaseEmissive;
          if (baseEmissive && material.emissive) material.emissive.copy(baseEmissive);
          const baseIntensity = material.userData.artBaseEmissiveIntensity || 0;
          const flicker = art.phase === 'critical' ? (0.28 + Math.max(0, Math.sin(t * 17 + rec.b.id)) * 0.72) : 1;
          if (art.phase === 'critical' && material.emissive) material.emissive.lerp(_tmpColA.setHex(0xff321f), 0.72);
          material.emissiveIntensity = art.phase === 'critical' ? Math.max(0.5, baseIntensity) * flicker : baseIntensity;
          material.transparent = art.phase === 'constructing';
          material.opacity = art.phase === 'constructing' ? 0.48 + clamp(age / 0.7, 0, 1) * 0.52 : 1;
          mirrorPresentationTwin(material);
        }
        if (rec.recoil > 0) {
          rec.recoil -= dt;
          const head = rec.mesh.userData.head;
          if (head) head.position.z = -Math.max(0, rec.recoil) * 0.8;
        }
        const ud = rec.mesh.userData;
        if (ud.rotor) ud.rotor.rotation[ud.rotorAxis || 'z'] = t * 1.5;
        if (ud.flag) ud.flag.rotation.y = Math.sin(t * 3) * 0.25;
        if (ud.flame) ud.flame.scale.y = 1 + Math.sin(t * 9 + rec.b.id) * 0.25;
      }

      // Ambient groans when the horde is active.
      const listener=this.myHero();
      const aggro = this.game.zombies.filter(z=>!z.dead && hearingGain(listener,z)>0).length;
      if (aggro > 0 && Math.random() < Math.min(0.02, aggro * 0.0004)) this.audio.groan();

      // Wave marker pulse.
      const firstSiege = this.game.firstSiegeStatus?.();
      const warning = this.game.upcomingSiege();
      const sources = warning.length ? warning.map(({ nest }) => nest)
        : firstSiege?.nest?.alive ? [firstSiege.nest] : [];
      const markerKey = sources.map(nest => nest.id).join(',');
      if (markerKey !== this._firstSiegeMarkerKey || sources.length !== this.waveMarkers.length) {
        this._firstSiegeMarkerKey = markerKey;
        this._setWaveMarkers(sources.map(nest => [nest.x, nest.z]));
      }
      for (const m of this.waveMarkers) {
        const ring = m.userData.ring;
        const ph = (t * 1.2) % 1;
        ring.scale.setScalar(1 + ph * 1.6);
        ring.material.opacity = 0.55 * (1 - ph);
      }

      // Smoke from damaged buildings.
      this.smokeT -= dt;
      if (this.smokeT <= 0) {
        this.smokeT = 0.4;
        for (const b of this.game.buildings) {
          if (b.hp < b.maxHp * 0.4) {
            this.burst(b.cx + (Math.random() - 0.5), 1.2, b.cz + (Math.random() - 0.5),
              { count: 2, color: 0x555555, speed: 0.3, life: 1.2, size: 0.8, up: 1.2 });
          }
        }
      }

      const mh = this.myHero();
      this.ui.showBranch(null);
      const opening = this._botOpening();
      this._paintBuildCard(mh, opening);
      const canOrder = !this.replay && this.mpRole !== 'spectator';
      this.ui.update(this.game, this.myPlayer, {
        canOrder, opening,
        canClaim: canOrder && !this.paused && !this.missionIntro && !this._preparingBattlefield && this.ui.overlayHidden(),
        crewSelected: !!this._crewSelected,
        plotSelected: this._buildPlotId != null || this._buildingSelection.size > 0,
        zoneArmed: !!this._zoneArmed,
        rallyArmed: !!this._rallyArmed,
        attackMoveArmed: !!this._attackMoveArmed,
      });
      if (this.game.over) this.ui.suppressPauseVeil();
      this._updateWaveApproach();
      this.ui.updateBoss(this.game);

      this.autosaveT -= dt;
      if (this.autosaveT <= 0) {
        this.autosaveT = 20;
        this._autosave();
      }

      this.minimapT -= dt;
      if (this.minimapT <= 0) {
        this.minimapT = 0.15;
        const viewSize = this.camDist * 0.62;
        this.ui.drawMinimap(this.game, this.focus, viewSize, this.myPlayer, !this.replay && this.mpRole !== 'spectator');
      }
    }

    updateFieldWaypoint(this);
    this._updateParticles(motionDt);
    this._updateCorpses(motionDt);
    this._updatePayCoins(motionDt);
    this._updateProjectiles(motionDt);
    this._updateAbilityFx(motionDt);
    this._updateGateAnims(dt);
    this.tacticalVisuals.update(dt);
    if (this._preparingBattlefield) return;
    this.renderer.info.reset();
    this.tacticalVisuals.setFieldLook(!!this.game?.conquest);
    this.tacticalVisuals.render();
    if (this.perfHud) {
      const info = this.renderer.info.render;
      this.perfHud.update({
        fps: 1000 / Math.max(1, this._frameMs),
        drawCalls: info.calls,
        triangles: info.triangles,
        simMs: this._simTickMs || 0,
        label: `${this.tacticalVisuals.choice}${this.tacticalVisuals.choice === 'auto' ? ':' + this.tacticalVisuals.quality : ''}`,
      });
    }
    this._renderCharacterPreview(t);
    this._renderBattlePortrait();
  }
}

window.__app = new App(); // exposed for debugging
