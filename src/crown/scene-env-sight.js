// Fen's quiver and ribbon project past his shoulders during a turn.
// The fourth component scales the cutaway without changing its depth.
export function captainSight(mesh,hero) {
  mesh.userData.keepViewer.set(hero.x,1.08,hero.z,hero.hp>0?1.42:0);
}
