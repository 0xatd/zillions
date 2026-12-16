// Pose and trail sample the same sub-tick clock. The simulation resolves
// the hit immediately. Only the bow's visual trail waits for release.
export const poseTime=g=>g.time+(g.remainder||0);
export const windup=kind=>kind==='brute'||kind==='boss'?.163:.108;

export function attackPhase(event,hero,age) {
  const bow=event.kind==='archer'||(event.source===hero.id&&hero.key==='sniper');
  const delay=event.ranged&&bow?windup(event.kind):0;
  const duration=event.ranged?.262:.17;
  return Math.min(1,(age-delay)/(duration-delay));
}
