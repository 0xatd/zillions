// NE additions from the north/east camera pan (recording 26:39–26:50).
// Coordinates: minimap u east, v south. Heights are Zillions art estimates.
// Consume with applyCastleRelief's existing barrier-preserving/graded rules.
// This module deliberately owns no economy, spawn, or path-carving rules.
export const CASTLE_DETAIL_NE = [
  {
    id:'ne-east-oval-terrace',time:873.571,kind:'shelf',height:1.85,
    polygon:[[.893,.326],[.924,.319],[.956,.333],[.972,.357],[.967,.387],[.943,.399],[.911,.383],[.892,.355]],
    note:'Oval raised grass pocket with fenced plot, shown across 14:28–14:34. Lower routes flank both sides; exact southern ramp is obscured by HUD.',
  },
  {
    id:'ne-east-oval-west-lip',time:873.571,kind:'ridge',height:2.7,
    polygon:[[.883,.332],[.899,.326],[.902,.352],[.918,.377],[.939,.393],[.937,.407],[.909,.391],[.887,.363]],
    note:'Western curved stone face below oval terrace. Retypes only existing blocked cells; does not infer new collision from minimap grass.',
  },
  {
    id:'ne-east-oval-east-lip',time:873.571,kind:'ridge',height:2.9,
    polygon:[[.947,.321],[.969,.337],[.984,.363],[.981,.389],[.965,.403],[.956,.387],[.965,.363]],
    note:'Eastern darker drop of oval terrace, with outside north/south route retained.',
  },
  {
    id:'ne-coastal-pocket-floor',time:1605.571,kind:'shelf',height:1.45,
    polygon:[[.91,.068],[.941,.064],[.956,.082],[.952,.115],[.931,.125],[.91,.108]],
    note:'Fenced coastal pocket beneath the wooded shelf, open to the west/south lane. Exact plot function is unverified.',
  },
  {
    id:'ne-coastal-rock-lip',time:1604.571,kind:'ridge',height:3.05,
    polygon:[[.947,.032],[.974,.041],[.988,.072],[.986,.11],[.969,.133],[.953,.117],[.962,.084]],
    note:'Tall narrow wooded coastal lip east of fenced pocket; only existing forest/crag cells become cliff.',
  },
  {
    id:'ne-coastal-inner-step',time:1605.571,kind:'ridge',height:2.35,
    polygon:[[.899,.044],[.917,.041],[.937,.059],[.941,.079],[.928,.087],[.91,.069]],
    note:'Inner rock step northwest of fenced coastal pocket. Westward winding approach stays open.',
  },
  {
    id:'ne-fork-wooded-spine',time:1607.571,kind:'ridge',height:2.55,
    polygon:[[.764,.041],[.789,.04],[.801,.058],[.794,.081],[.783,.094],[.767,.079],[.758,.058]],
    note:'Long tree-topped stone spine between forked grass routes in the westward pan. Not the rejected 26:46 projection.',
  },
  {
    id:'ne-northern-arc-floor',time:1600.571,kind:'shelf',height:1.1,
    polygon:[[.735,.015],[.782,.012],[.823,.027],[.837,.05],[.82,.064],[.779,.059],[.744,.043]],
    note:'Broad northern clearing inside a curved wooded rock edge; southern grass/path approach remains graded.',
  },
  {
    id:'ne-northern-arc-rim',time:1600.571,kind:'ridge',height:2.5,
    polygon:[[.823,.012],[.856,.012],[.875,.027],[.881,.049],[.86,.064],[.84,.05],[.841,.03]],
    note:'Curved tree-topped cliff at the east side of northern clearing, traced only onto pre-existing blocked cells.',
  },
];

// Survey annotations, not economy objects or new collision/path commands.
export const CASTLE_DETAIL_NE_OBSERVATIONS = [
  {id:'ne-east-oval-fenced-plot',u:.928,v:.343,time:873.571,
    observed:'Fenced plot atop oval grass shelf, bounded by curved rock faces; outside paths on both west and east.',
    resourceType:null,resourceValue:null,confidence:'relative form medium; registration approximate'},
  {id:'ne-coastal-fenced-pocket',u:.932,v:.102,time:1605.571,
    observed:'Fenced rectangular plot inside a rocky coastal pocket, with western/southern access.',
    resourceType:null,resourceValue:null,confidence:'relative form medium; registration approximate'},
  {id:'ne-fork-approaches',u:.78,v:.095,time:1607.571,
    observed:'Two routes pass either side of a wooded spine and connect below it. No gate across either route is visible.',
    resourceType:null,resourceValue:null,confidence:'topology medium; widths approximate'},
];
