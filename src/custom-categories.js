// Menu taxonomy only. A category never grants admission, enables a ruleset,
// or changes a save/room mode. Iron Rain requires an explicit authored tag.
export function customCategory(mode, level) {
  if (mode==='survival' || mode==='labyrinth') return mode;
  if (level?.customCategory==='iron-rain') return 'iron-rain';
  return mode==='campaign'?'campaign':'custom';
}
export const CUSTOM_CATEGORY_LABEL=Object.freeze({
  campaign:'Campaign','iron-rain':'Iron Rain',survival:'Survival',labyrinth:'Labyrinth',custom:'Custom',
});
