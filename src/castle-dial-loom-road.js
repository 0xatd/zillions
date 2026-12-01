// A sighted courier road, not a new crossing: the apparently nearby ruins
// are separated by the ridge. The southern delivery route doubles back east.
const stops = [
  // Shoulder of the dial's Solstice Door descent and first westward bend.
  [129.4,287.1,0,0], [127.45,294.7,-1.1,0], [125.5,302.3,0,0],
  // Opposite head of the road below the Bolt Gate; it turns southeast.
  [151.5,301.6,.35,1], [150.65,305.65,.7,1], [153.8,309.0,.6,1],
];
export function syncDialLoomRoad(app,T,vis) {
 const data=app.terrain.userData;
 let group=data.dialLoomRoad;
 const near=([x,z])=>vis.some(v=>Math.hypot(v.x-x,v.z-z)<v.radius);
 if(!stops.some(near)){if(group)group.visible=false;return;}
 if(!group) {
   group=data.dialLoomRoad=new T.Group();app.terrain.add(group);
   const mat=color=>new T.MeshStandardMaterial({color,roughness:.88,side:T.DoubleSide});
   const stone=mat(0x847e70),wood=mat(0x584638),brass=mat(0xc79858),linen=mat(0xb36865),chalk=mat(0xe0cc9c);
   for(const [i,[x,z,yaw,loom]] of stops.entries()) {
     const q=new T.Group();group.add(q);q.position.set(x,app.map.groundY(x,z),z);q.rotation.y=yaw;
     const part=(geo,m,X,Y,Z)=>{const o=new T.Mesh(geo,m);o.position.set(X,Y,Z);o.castShadow=true;q.add(o);return o;};
     const box=(m,X,Y,Z,W,H,D)=>part(new T.BoxGeometry(W,H,D),m,X,Y,Z);
     const first=i%3===0,s=first?1:.72;q.scale.setScalar(s);
     box(stone,0,.16,0,.72,.32,.77);box(wood,0,1.18,0,.24,2.08,.22);
     if(!loom){
       // Brass dial-plates repeat the circular instrument above the door.
       const disc=part(new T.CylinderGeometry(.52,.52,.13,12,1,false,0,Math.PI*1.62),brass,0,2.12,0);disc.rotation.x=Math.PI/2;
       box(chalk,.08,2.17,.09,.065,.71,.065).rotation.z=-.52;
     }else{
       // A strip of madder-dyed cloth cut into two tails; no faction color.
       box(wood,.28,2.13,0,1.02,.15,.16);
       for(const [dx,drop]of [[.19,.8],[.51,.54]])box(linen,dx,2.10-drop/2,.01,.30,drop,.08).rotation.z=-.08;
     }
     // Short timber guide rail parallel to the outgoing track, never across it.
     box(wood,0,.68,.59,.14,.14,1.14);box(stone,0,.25,1.08,.28,.50,.32);
   }
 }
 group.visible=true;group.children.forEach((q,i)=>{q.visible=near(stops[i]);});
}
