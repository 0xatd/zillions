// Presentation rules for the art-marines hero GLBs. No Three.js and no
// simulation state: the loader and the renderer both call these, and the
// tests can import them without a GPU. The only config it reads is the
// static HEROES roster, for the default selection order.
import { HEROES } from './config.js';

export const MARINE_HERO_NAMES = Object.freeze([
  'scott', 'alexander', 'danny', 'turtle', 'john', 'tiger', 'aaron',
  'sniper', 'tynor', 'draco',
]);

// Only these exports ship a separate Low-preset file. The other marine
// heroes keep a single GLB at every graphics setting.
export const MARINE_HERO_LOD_NAMES = Object.freeze(['sniper', 'tynor', 'draco']);

// Art-quality tier per selectable hero, from what actually ships in
// assets/art-marines (measured from the GLBs; see assets/art-marines/
// hero_stats.json and README_rykus.md). Every character-selection list
// shows tier 1 first, then 2, then 3, keeping the roster order inside a tier
// so unlock and progression order do not move (heroesByArtQuality).
//   1 = sculpted, textured hero GLB with its own Low-preset LOD file.
//   2 = dedicated hero GLB assembled from the shared modular marine kit
//       (one file, flat-shaded vertex colours, no textures, no LOD), or a
//       dedicated articulated mesh built directly by the renderer.
//   3 = no hero model at all: the renderer falls through to the procedural
//       stand-in rig in unit-art.js.
export const MARINE_HERO_ART_TIER = Object.freeze({
  sniper: 1, // Rykus: hero_sniper.glb, 48,743 tris, 2x 2048² textures, 10.4 MB, + hero_sniper_lod1.glb
  tynor: 1,
  draco: 1,
  scott: 2, // hero_scott.glb: kit build, 6,912 tris, no textures, no LOD
  alexander: 2, // hero_alexander.glb: kit build, 6,832 tris, no textures, no LOD
  danny: 2, // hero_danny.glb: kit build, 6,866 tris, no textures, no LOD
  turtle: 2, // hero_turtle.glb: kit build, 6,564 tris, no textures, no LOD
  john: 2, // hero_john.glb: kit build, 7,040 tris, no textures, no LOD
  tiger: 2, // hero_tiger.glb: kit build, 5,268 tris, no textures, no LOD
  nightshed: 2, // dedicated animated serpent mesh in tynor-serpent-art.js
  aaron: 2, // hero_aaron.glb: kit build, 7,132 tris, no textures, no LOD
  lina: 3, // not in MARINE_HERO_NAMES: no GLB, procedural stand-in on the field
  axe: 3, // not in MARINE_HERO_NAMES: no GLB, procedural stand-in on the field
  sven: 3, // not in MARINE_HERO_NAMES: no GLB, procedural stand-in on the field
  // These six use their original articulated field models in every mode.
  rowan: 2, iska: 2, corvin: 2, torren: 2, vesper: 2, kesh: 2,
});

// A hero missing from the table (a future roster entry with no art record
// yet) sorts after every known tier instead of failing the list.
export const UNKNOWN_HERO_ART_TIER = 9;

export function heroArtTier(key) {
  return MARINE_HERO_ART_TIER[key] ?? UNKNOWN_HERO_ART_TIER;
}

// Best art first: tier ascending, then the input order within a tier. The
// default is the HEROES roster as [key, hero] entries. Pass any other
// selection list (leader chips, lobby picks) and a `heroKeyOf` accessor to
// order it the same way. Returns a new array; the input is not mutated.
export function heroesByArtQuality(items = Object.entries(HEROES), heroKeyOf = ([key]) => key) {
  return items
    .map((item, index) => ({ item, index, tier: heroArtTier(heroKeyOf(item)) }))
    .sort((a, b) => a.tier - b.tier || a.index - b.index)
    .map((entry) => entry.item);
}

export function marineHeroAssetKey(name) {
  return `marineHero_${name}`;
}

export function marineHeroFullUrl(name) {
  return `assets/art-marines/hero_${name}.glb`;
}

export function marineHeroLodUrl(name) {
  return `assets/art-marines/hero_${name}_lod1.glb`;
}

export function marineHeroHasLod(name) {
  return MARINE_HERO_LOD_NAMES.includes(name);
}

// glTF forward axis of each exported file, as authored. The runtime's heading
// rotation (`mesh.rotation.y = atan2(dx, dz)`) points a model's local +Z along
// its travel direction, so a hero file must face +Z. The build_hero_marines.py
// exports do. The TRELLIS exports (Rykus, Tynor, Draco) were authored -Z
// forward and walked backwards on the battlefield.
export const MARINE_HERO_FORWARD_Z = Object.freeze({ sniper: -1, tynor: -1, draco: -1 });

export function marineHeroForwardZ(name) {
  return MARINE_HERO_FORWARD_Z[name] ?? 1;
}

// Yaw to bake into a marine template so every clone faces +Z like the rest.
export function marineHeroFacingYaw(name) {
  return marineHeroForwardZ(name) < 0 ? Math.PI : 0;
}

// The TRELLIS exports ship one baked normal map that is not a tangent-space
// map: across the model its blue channel tracks the NEGATIVE of the surface's
// object-space Z, so on the back, the top and the left flank it points into
// the surface. Three.js reads blue as "outward", which flips the shading normal
// inward there and renders the whole back side unlit. Drop the map; the painted
// albedo already carries the detail.
export const MARINE_HERO_DROP_NORMAL_MAP = Object.freeze(['sniper', 'tynor', 'draco']);

export function marineHeroDropsNormalMap(name) {
  return MARINE_HERO_DROP_NORMAL_MAP.includes(name);
}

// Canonical manifest entries. The full-detail file is the registered asset.
// Low-preset loading swaps in the LOD url at fetch time.
export function marineHeroManifest() {
  const manifest = {};
  for (const name of MARINE_HERO_NAMES) manifest[marineHeroAssetKey(name)] = marineHeroFullUrl(name);
  return manifest;
}

// The Low graphics choice only (`data-q="low"`, choice === 'low').
// Medium, High, and Auto stay on the full-detail file. Auto can resolve to
// a low tier; that resolved tier is not this switch.
export function marineHeroUsesLod(quality) {
  return quality === 'low';
}

// Preferred url first. On Low, a failed LOD fetch falls through to the full file.
export function marineHeroLoadUrls(name, quality) {
  const full = marineHeroFullUrl(name);
  if (marineHeroUsesLod(quality) && marineHeroHasLod(name)) return [marineHeroLodUrl(name), full];
  return [full];
}

// The marine heroes a match fields, from the Game's heroKeys shape (one key
// or an array of keys / { k } entries). Only these GLBs load for that match.
export function fieldedHeroNames(heroKeys) {
  const list = Array.isArray(heroKeys) ? heroKeys : [heroKeys];
  const names = [];
  for (const entry of list) {
    const name = typeof entry === 'string' ? entry : entry?.k;
    if (MARINE_HERO_NAMES.includes(name) && !names.includes(name)) names.push(name);
  }
  return names;
}

// glTF binary magic. A Git LFS pointer is ASCII ("version https://git-lfs...")
// and must not be handed to the parser.
export function isGlbBytes(bytes) {
  if (!bytes) return false;
  const view = ArrayBuffer.isView(bytes)
    ? new Uint8Array(bytes.buffer, bytes.byteOffset, bytes.byteLength)
    : new Uint8Array(bytes);
  return view.length >= 12
    && view[0] === 0x67 && view[1] === 0x6c && view[2] === 0x54 && view[3] === 0x46;
}

// asset_root.extras.two_handed, copied onto Object3D.userData by GLTFLoader.
export function extrasAreTwoHanded(extras) {
  return extras?.two_handed === true;
}

// Textures a marine-hero Lambert keeps. material.dispose() does not free them.
// `map` is the albedo; `normalMap` is the tangent normal on Rykus, Tynor and Draco.
export function materialTextures(material) {
  if (!material) return [];
  const found = [];
  for (const slot of ['map', 'normalMap']) {
    const texture = material[slot];
    if (texture && !found.includes(texture)) found.push(texture);
  }
  return found;
}

// Shared shoulder pitch for a two-handed rifle. Both arms use this same x
// so the left hand stays on the handguard. stride is the walk cycle (signed),
// recoil and windup are 0..1 attack phases, cast is the 0..1 ability pulse.
export function twoHandArmRotation({ stride = 0, recoil = 0, windup = 0, cast = 0 } = {}) {
  return stride * 0.12 + recoil * 0.30 - windup * 0.06 - cast * 0.35;
}

const clamp01 = (value) => Math.min(1, Math.max(0, Number(value) || 0));

// Map the renderer's attack clock onto the formula inputs. Windup is the
// committed shot; recoil is the recovery after it. They do not stack.
export function twoHandArmCues({
  stride = 0,
  attacking = false,
  attackT = 0,
  attackDuration = 0,
  attackRecovery = 0,
  cast = 0,
} = {}) {
  const windup = attacking && attackDuration > 0
    ? clamp01(1 - attackT / attackDuration)
    : 0;
  const recoil = attacking ? 0 : clamp01(attackRecovery / 0.24);
  return { stride, recoil, windup, cast: Math.max(0, Number(cast) || 0) };
}

// Drive arm_l and arm_r with one rotation.x. `cues` is the formula input
// ({ stride, recoil, windup, cast }), usually the result of twoHandArmCues.
// Returns that angle.
export function applyTwoHandArms(limbs, cues = {}) {
  const x = twoHandArmRotation(cues);
  if (limbs?.armL) limbs.armL.rotation.x = x;
  if (limbs?.armR) limbs.armR.rotation.x = x;
  return x;
}

// The rifle is parented under arm_r. A separate recoil offset pulls it out
// of the left hand, so two-handed heroes skip it. One-handed heroes keep
// the existing kick, and only while the attack pulse is positive.
export function allowsSeparateWeaponRecoil(twoHanded, attackPulse) {
  return twoHanded !== true && attackPulse > 0;
}
