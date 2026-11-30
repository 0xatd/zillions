// Original local history, not a recovered WC3 mission. No bonuses/free builds.
export const SETTLEMENT_RUINS={
 P09:{name:'The Last Grist',rebuildText:'Finish a mill to repair the old gristwheel.',title:'The Last Grist',story:'The millers cut the west crane’s counterweight to stop the convoy. Their last grain sled escaped through the south notch; its tracks still cross the yard.',rebuildKind:'mill',choice:'Cover the west haul road or hold the southern sled road. One patrol cannot watch both.'},
};
export function makeSettlementRuin(T,id,state='abandoned'){
 if(!SETTLEMENT_RUINS[id])return null;
 const g=new T.Group(),up=['restored','rebuilt'].includes(state),claimed=!['abandoned','ruin'].includes(state);g.name=id+'-'+state;
 const palette={stone:0x776e59,iron:0x474d49,copper:0x9d6948,timber:0x6e5440,ivory:0xc6b999,reed:0x6c7847,red:0xa45443,glass:0x397e7c};
 const mats={};for(const[k,color]of Object.entries(palette))mats[k]=new T.MeshStandardMaterial({color,roughness:.83,metalness:k==='iron'?.38:.13});
 mats.lamp=new T.MeshBasicMaterial({color:up?0x9eedc2:0xffb957});
 function add(geo,k,x,y,z){const m=new T.Mesh(geo,mats[k]);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;g.add(m);return m;}
 const box=(k,x,y,z,w,h,d)=>add(new T.BoxGeometry(w,h,d),k,x,y,z);
 function rod(k,a,b,r,R=r,n=8){let p=new T.Vector3(...a),q=new T.Vector3(...b),v=q.clone().sub(p);let m=add(new T.CylinderGeometry(R,r,v.length(),n),k,...p.clone().lerp(q,.5).toArray());m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return m;}
 function roof(k,x,y,z,w,d,theta){let m=box(k,x,y,z,w,.18,d);m.rotation.z=theta;}
 if(id==='P09'){
  // Shattered gristwheel and attached meal chute, perched on stone bearing plinths.
  for(const z of [-.48,.49]){box('stone',-.72,.64,z,.66,1.28,.58);rod('timber',[-1.72,.09,z],[-.72,1.77,z],.14);}
  const hub=[-.59,1.75,-.04],n=12,R=1.43;
  for(let i=0;i<n;i++){let t=i*2*Math.PI/n,u=(i+1)*2*Math.PI/n;if(!up&&i>=2&&i<=4)continue;
   for(const z of [-.23,.23]){const p=[hub[0]+R*Math.cos(t),hub[1]+R*Math.sin(t),z],q=[hub[0]+R*Math.cos(u),hub[1]+R*Math.sin(u),z];rod('copper',p,q,.075);if(!(i%2))rod('timber',[hub[0],hub[1],z],p,.075);}
   let m=box('timber',hub[0]+R*Math.cos(t),hub[1]+R*Math.sin(t),0,.39,.12,.62);m.rotation.z=t;
  }
  rod('iron',[-.59,1.75,-.62],[-.59,1.75,.7],.18);
  for(const x of [.73,1.70])for(const z of [-.90,.69])box('stone',x,.9,z,.3,1.8,.35);
  roof('copper',1.20,up?2.20:1.82,-.10,1.55,2.05,up?.15:-.29);
  let chute=box('timber',1.24,1.06,1.00,.84,.18,1.52);chute.rotation.x=.39;
 }
 if(claimed){
  box('iron',1.87,1.12,1.65,.11,2.24,.11);box('lamp',1.88,2.25,1.65,.28,.23,.28);
  if(up){box('glass',1.52,1.84,1.65,.69,.47,.075);}
 }
 return g;
}
