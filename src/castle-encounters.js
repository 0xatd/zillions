// Measured observations on the 28 Nov four-hour recording, not wave rules.
// Coordinates are minimap UV (east/south). A marker sample is NOT a pathfinding
// waypoint or a world-space birth tile. Never interpolate across separate clips.
const uv = (u,v) => Object.freeze([u,v]);
const sample = (second,u,v) => Object.freeze({second,uv:uv(u,v)});
const entry = (id,kind,clip,sourceStart,samples,landmark) => Object.freeze({
  id,kind,clip,sourceStart, samples:Object.freeze(samples),landmark,
});
export const CASTLE_ENCOUNTERS = Object.freeze([
  entry('nw-shore-landing','announced-landing',17,3700,[sample(13,.06,.06)],
    'Northwest shore beside the water. The waterfall under the camera is elsewhere.'),
  entry('north-boss','observed-marker-track',15,2530,[
    sample(12,.72,.03),sample(20,.65,.05),sample(30,.60,.11),
    sample(45,.58,.17),sample(55,.57,.19)],
    'First visible on the north boundary east of the island; bends west then south.'),
  entry('north-boss-at-southern-defenses','observed-engagement',16,2700,[sample(10,.46,.60)],
    'Fighting at the northeast side of the southern colony; middle of march not recorded in these clips.'),
  entry('east-boss','observed-marker-track',18,4005,[
    sample(11,.98,.46),sample(25,.95,.45),sample(35,.85,.48),sample(45,.76,.53),
    sample(60,.60,.57),sample(70,.48,.56)],
    'Right boundary near middle, then west-southwest toward the south-central settlement.'),
  entry('nw-inland-clearing','observed-engagement',20,10445,[sample(26,.16,.20)],
    'Low circular shrine, wooded banks, structures north/south; fork lies east. Inland, not the pirate coast.'),
  entry('central-forest-gap','observed-engagement',21,10600,[sample(1,.40,.43)],
    'Recessed clearing with tall stepped rock on the east and wooded banks; battle on the lower floor.'),
  entry('ne-wooded-corridor','observed-engagement',22,10670,[sample(21,.66,.21)],
    'Elongated north/south grassy clearing, broken western rock and dense eastern tree bank.'),
]);

// Text explicitly locates the event but not a unique map pixel. Quest targets
// are not necessarily spawned: preserve the distinction from the named summon.
export const CASTLE_UNLOCATED_ENCOUNTERS = Object.freeze([
  Object.freeze({id:'royalty-summon',kind:'announced-summon',place:'inside Royalty Base at the camping villagers',clip:29,second:15,uv:null}),
  Object.freeze({id:'northern-forest-quest',kind:'quest-target',place:'northern forest',clip:25,second:10,uv:null}),
  Object.freeze({id:'southern-forest-quest',kind:'alternate-quest-target',place:'southern forest',clip:25,second:10,uv:null}),
]);
