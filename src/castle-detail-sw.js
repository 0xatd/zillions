// Southwest additions registered from main-view pans and minimap camera boxes.
// Bounds and heights are adaptations, not recovered Warcraft vertices/units.
// Apply through the shared relief pass: existing openings are never closed.
export const CASTLE_DETAIL_SW = [
  { id:'sw-plot-south-rock-spur', time:2300.921, kind:'ridge', height:2.3,
    polygon:[[.392,.659],[.408,.655],[.423,.667],[.419,.683],[.402,.681],[.389,.671]],
    note:'Small exposed rock spur below the open plot clearing; distinct from the already registered northern outcrop. Existing barriers only; exact bounds uncertain.' },
  { id:'sw-west-route-east-rock', time:6278.463, kind:'ridge', height:2.6,
    polygon:[[.145,.526],[.162,.525],[.178,.536],[.176,.551],[.161,.555],[.146,.545]],
    note:'Tree-topped exposed rock at the east side of the far-west branching route, visible lower-right in part09b local30. Preserve the lane west/north of it.' },
];

export const CASTLE_DETAIL_SW_OBSERVATIONS = [
  {id:'sw-central-plot-clearing',time:2319.921,u:.375,v:.64,kind:'plot-area',resourceType:null,resourceValue:null,
   note:'Broad low grassy clearing with fenced plots on north/east edges and tree fingers west/south. Neither a raised floor nor an exact fence collision boundary is established.'},
  {id:'sw-west-branching-route',time:6278.463,u:.09,v:.516,kind:'route',
   note:'Dirt route branches around a tree mass; northern continuation crosses quadrant boundary. Preserve existing openings, no measured ramp pitch or spawn inferred from combat.'},
  {id:'sw-survey-gap',time:null,u:.25,v:.85,kind:'coverage-gap',
   note:'Southern and far-southwestern founding candidates have no sufficient main-camera registration in this batch; minimap scaffold retained, not claimed surveyed.'},
];
