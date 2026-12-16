// Both approaches have the same lengths and the same sight lines. Width and
// depth are full extents. Shrines, camp rings, bases and the vault are floor.
export const WIDTH = 80;
export const DEPTH = 64;

export function layout() {
  const bases = [8,72].map((x,side) => ({
    id:5+side, x, z:32, r:5, side, name:side ? 'Dusk refuge' : 'Dawn refuge',
  }));
  const shrines = [10,54].map((z,i) => ({
    id:7+i, x:40, z, r:4.5, name:i ? 'South shrine' : 'North shrine',
    side:-1, claimant:-1, progress:0, contested:false, spawnIn:0,
  }));
  const vault = { id:9, x:40, z:32, r:6, open:false, defeated:false, carrier:null };
  const camps = [
    [22,16,'Northwest'], [58,16,'Northeast'], [58,48,'Southeast'],
    [22,48,'Southwest'], [28,32,'West'], [52,32,'East'],
  ].map(([x,z,name],i) => ({
    id:10+i, name:name+(i<4?' key camp':' gold camp'), x,z,r:5,
    kind:i<4?'key':'gold', alive:0, respawn:0,
  }));

  const structures = [], brush = [];
  function wall(x,z,w,d) {
    structures.push({ id:20+structures.length, kind:'wall', x,z,w,d });
  }
  wall(40,1,80,2);
  wall(40,63,80,2);
  wall(1,32,2,60);
  wall(79,32,2,60);
  for (const mirrorX of [false,true]) {
    for (const mirrorZ of [false,true]) {
      const X = x => mirrorX ? 80-x : x;
      const Z = z => mirrorZ ? 64-z : z;
      // A flanking path outside the camp, a protected approach to a shrine
      // and a choice of two side entrances into the central chamber.
      for (const [x,z,w,d] of [
        [10,12,4,5], [18,6,7,3], [12,20,6,3], [20,26,3,7],
        [30,10,3,6], [29,22,7,3], [35,26,2,4],
      ]) wall(X(x),Z(z),w,d);
      for (const [x,z,r] of [
        [8,17,2.4], [15.5,27,2.8], [24.5,26,2.4], [34.5,15,2.7],
        [26,6,2.2], [30,18,2.2],
      ]) brush.push({ x:X(x), z:Z(z), r });
    }
    wall(40,mirrorX?44:20,4,3);
  }
  return { bases, shrines, vault, camps, structures, brush };
}
