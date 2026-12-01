// Southeast quadrant only. Parent appends these records to CASTLE_RELIEF;
// importing this module alone has no effects on terrain generation.
// Main-camera projection and heights are provisional; no topology is invented.
export const CASTLE_DETAIL_SE = [
 {id:'se-looped-rock-outcrop',time:1716.6,kind:'ridge',height:3.2,polygon:[[.744,.642],[.775,.644],[.797,.665],[.79,.691],[.759,.694],[.743,.675]],note:'SE: wooded loop of exposed rock east of passing lane; only existing blocked cells. Source camera .730,.662, approximate footprint.'},
 {id:'se-far-east-wall',time:1714.6,kind:'ridge',height:3.5,polygon:[[.955,.641],[.98,.639],[.994,.66],[.99,.696],[.967,.704],[.95,.676]],note:'SE: rock wall visible along right edge of magic-vault view; eastern extent clipped. Existing open route to its west remains intact.'},
];
export const CASTLE_DETAIL_SE_OBSERVATIONS = [
 {time:1714.6,camera:[.914,.669],confidence:'medium visual / low-to-medium projection',kind:'event-visible',note:'Onscreen message explicitly says A Magic Vault has appeared on the map. Grab its treasures before it disappears! Structure with blue surround visible west of frame. This does not establish a fixed spawn point, recurrence timer or reward.'},
 {time:1716.6,camera:[.730,.662],confidence:'medium visual / low-to-medium projection',kind:'pocket-and-route',note:'Rocky wooded loop on east, winding lane on west/north, partial fenced plot below-left. No original income assignment inferred.'},
 {time:1752.6,camera:[.605,.838],confidence:'medium visual / low projection',kind:'open-clearing',note:'Open southern clearing between palm stands and rock formations. No raised shelf added because the view does not establish its height.'},
 {time:1753.6,camera:[.512,.881],confidence:'medium visual / low-to-medium projection',kind:'shoreline',note:'Southern lake with rocky/palm northern shore and open west approach. The camera footprint crosses the quadrant boundary; only u>=.5 geometry is authored here.'},
];
