// Bespoke human frontier architecture for the photographed neutral settlements.
// No simulation objects, collision proxies, turrets, loot or copied WC3 assets.
import * as THREE from 'three';

function solid(parent,geo,mat,x,y,z) {
  const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;parent.add(m);return m;
}
const box=(g,m,x,y,z,w,h,d)=>solid(g,new THREE.BoxGeometry(w,h,d),m,x,y,z);
function roof(g,m,w,d,rise,y) {
  // Folded metal roof: low eaves, sloped shoulders and broad flat spine.
  const section=[[-w/2,0],[-w/2+.23,rise*.6],[-w*.24,rise],[w*.24,rise],[w/2-.23,rise*.6],[w/2,0]];
  const p=[],tri=(a,b,c)=>p.push(...a,...b,...c);
  for(let i=0;i<section.length;i++){
    const j=(i+1)%section.length,[x,h]=section[i],[X,H]=section[j];
    tri([x,h,-d/2],[x,h,d/2],[X,H,-d/2]);tri([x,h,d/2],[X,H,d/2],[X,H,-d/2]);
    if(i>0&&i<section.length-1){
      tri([section[0][0],0,-d/2],[x,h,-d/2],[X,H,-d/2]);
      tri([section[0][0],0,d/2],[X,H,d/2],[x,h,d/2]);
    }
  }
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(p,3));geo.computeVertexNormals();
  solid(g,geo,m,0,y,0);
}
export function makeSurveyPalette() {
  const metal=(c)=>new THREE.MeshLambertMaterial({color:c});
  return {street:new THREE.MeshLambertMaterial({vertexColors:true,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,side:THREE.DoubleSide}),wall:metal(0xb8b0a0),frame:metal(0x424b50),sill:metal(0x747c79),
    caps:[metal(0x507a82),metal(0x915947),metal(0xb39865)],
    windows:metal(0x263e4c),lamp:new THREE.MeshBasicMaterial({color:0xfbcb72}),
    beacon:new THREE.MeshBasicMaterial({color:0x70dbf1})};
}
// Positive local Z faces the road. Rotations snap to cardinal directions so
// every solid remains in the fitted square. Elevation of individual footings
// accommodates the split elevations on these terraces.
export function habitat(group,map,p,side,yaw,variant,mt) {
  const [x,z]=p,r=side*.39,c=Math.cos(yaw),s=Math.sin(yaw);
  const heights=[[-r,-r],[r,-r],[-r,r],[r,r]].map(([a,b])=>({a,b,h:map.groundY(x+a*c+b*s,z-a*s+b*c)}));
  const y=Math.max(...heights.map(v=>v.h))+.04,g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=yaw;group.add(g);
  const hall=side>=4,w=side*(hall?.68:.61),d=side*(hall?.84:.73);
  const h=side*(hall?.52:.40),roofH=side*(hall?.31:.28);
  for(const {a,b,h:ground}of heights)box(g,mt.sill,a,-(y-ground)/2-.02,b,.22,y-ground+.08,.22);
  box(g,mt.frame,0,.13,0,w+.09,.26,d+.07);
  box(g,mt.wall,0,h/2+.2,0,w,h,d);
  box(g,mt.windows,0,h*.71+.2,d*.506,w*.82,h*.29,.04);
  for(const xx of [-.30,-.075,.15,.37])box(g,mt.sill,w*xx,h*.72+.2,d*.517,.055,h*.33,.07);
  box(g,mt.frame,-w*.29,h*.29+.18,d*.512,w*.25,h*.58,.05);
  box(g,mt.lamp,-w*.29,h*.57+.21,d*.526,w*.19,.065,.05);
  // The camera often sees the back of the row. Rear windows and side
  // pressure-door ribs keep the architecture readable from either end.
  for(const sign of [-1,1]){
    box(g,mt.windows,sign*w*.504,h*.66+.19,0,.035,h*.30,d*.78);
    for(const z of [-.26,0,.26])box(g,mt.sill,sign*w*.517,h*.66+.19,z*d,.055,h*.36,.07);
  }
  box(g,mt.windows,0,h*.68+.19,-d*.506,w*.68,h*.26,.04);
  for(const xx of [-.21,.07,.26])box(g,mt.sill,w*xx,h*.68+.19,-d*.517,.06,h*.31,.06);
  roof(g,mt.caps[variant%3],w+.12,d+.10,roofH,h+.18);
  // Spine glazing on the folded roof. Broken frames and strips remain
  // legible at the normal RTS camera, rather than reading as one blank box.
  const top=h+roofH+.20;
  box(g,mt.frame,-w*.08,top,0,w*.25,.07,d*.77);
  for(let i=-1;i<=1;i++)box(g,mt.windows,-w*.08,top+.05,i*d*.25,w*.19,.04,d*.19);
  for(const j of [-1,1])box(g,mt.sill,j*w*.288,top-.045,0,.06,.065,d*.95);
  // Narrow service drum beside the living bay, without enlarging the
  // registered blocked pad. Raised collars and capped ends give this a
  // turning silhouette distinct from the main pitched-roof hall.
  const R=side*.096,xx=side*.387,yy=.24+R;
  const drum=solid(g,new THREE.CylinderGeometry(R,R,d*.57,10),mt.sill,xx,yy,0);drum.rotation.x=Math.PI/2;
  for(const j of [-1,0,1]){const hoop=solid(g,new THREE.CylinderGeometry(R*1.07,R*1.07,.08,10),mt.frame,xx,yy,j*d*.27);hoop.rotation.x=Math.PI/2;}
  box(g,mt.frame,xx,.11,0,R*1.50,.2,d*.49);
  if(hall){box(g,mt.frame,0,.45,d*.43,w*.60,.9,d*.15);
    box(g,mt.sill,0,.96,d*.43,w*.66,.15,d*.20);
    box(g,mt.lamp,0,.82,d*.51,w*.38,.10,.04);}

  box(g,mt.frame,w*.17,h+roofH+.24,-d*.21,w*.22,.18,d*.30);
  for(const off of [-.08,0,.08])box(g,mt.sill,w*.17,h+roofH+.34,d*(-.21+off),w*.19,.035,.035);
  if(variant%3===0){
    box(g,mt.frame,-w*.27,h+roofH*.66+.47,-d*.28,.10,.78,.10);
    box(g,mt.beacon,-w*.27,h+roofH*.66+.9,-d*.28,.13,.10,.13);
  }
}
export function transitArch(group,map,a,b,sa,sb,mt){
  const dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz);if(L<2)return;
  const ay=map.groundY(...a),by=map.groundY(...b);
  // Lift the beam above the *whole* passage, not just the two end cells.
  let high=Math.max(ay,by);for(let j=1;j<Math.ceil(L*2);j++){const t=j/Math.ceil(L*2);high=Math.max(high,map.groundY(a[0]+dx*t,a[1]+dz*t));}
  const top=high+3.8,rot=Math.atan2(dx,dz),cx=(a[0]+b[0])/2,cz=(a[1]+b[1])/2;
  for(const [p,y,size]of [[a,ay,sa],[b,by,sb]]){
    box(group,mt.sill,p[0],y+.25,p[1],size*.96,.50,size*.96);
    box(group,mt.wall,p[0],(y+top)/2,p[1],size*.73,top-y,size*.73);
    for(const t of [.26,.73])box(group,mt.frame,p[0],y+(top-y)*t,p[1],size*.77,.16,size*.77);
    box(group,mt.sill,p[0],top+.19,p[1],size*.97,.42,size*.97);
  }
  const arm=box(group,mt.frame,cx,top-.04,cz,.75,.56,L);arm.rotation.y=rot;
  box(group,mt.wall,cx,top+.20,cz,.92,.20,L).rotation.y=rot;
  for(const t of [.18,.32,.68,.82])box(group,mt.sill,a[0]+dx*t,top-.04,a[1]+dz*t,.81,.61,.17).rotation.y=rot;
  box(group,mt.caps[0],cx,top+.49,cz,.83,.46,.78).rotation.y=rot;
  solid(group,new THREE.OctahedronGeometry(.30),mt.beacon,cx,top+.84,cz);
}

// Shallow inset pavers sit on the surveyed street rather than drawing a network
// between approximate sites. Skip blocked/steep cells, and sample the grade at
// each vertex so the street never flies over a gap. No occupancy or lights.
export function civicPavers(group,map,points,width,mt) {
  const verts=[],cols=[];
  const pt=(x,z)=>[x,map.groundY(x,z)+.046,z];
  function slab(line,t,half,long,color,offset){
    const {x,z,dx,dz}=line,midX=x+t*dx+offset*dz,midZ=z+t*dz-offset*dx;
    const corners=[[-long,-half],[-long,half],[long,half],[long,-half]].map(([l,w])=>pt(midX+l*dx+w*dz,midZ+l*dz-w*dx));
    if(![pt(midX,midZ),...corners].every(([X,,Z])=>map.isWalkable(Math.floor(X),Math.floor(Z))))return;
    if(Math.max(...corners.map(p=>p[1]))-Math.min(...corners.map(p=>p[1]))>.55)return;
    const c=new THREE.Color(color);
    for(const j of [0,3,1,1,3,2]){verts.push(...corners[j]);cols.push(c.r,c.g,c.b);}
  }
  let n=0;
  for(let k=1;k<points.length;k++){
    const [x,z]=points[k-1],[ex,ez]=points[k],L=Math.hypot(ex-x,ez-z),line={x,z,dx:(ex-x)/L,dz:(ez-z)/L},count=Math.ceil(L/1.4);
    for(let i=0;i<count;i++,n++){
      const t=(i+.5)*L/count;
      // Wheel tracks of weathered structural concrete, separated by native
      // street material. Keep high-contrast wayfinding at junctions only.
      for(const sign of [-1,1])slab(line,t,width*.205,.45*L/count,0x837d65,sign*width*.32);
      if(n%7===0)for(const sign of [-1,1])slab(line,t,.055,.30,0xbaaf87,sign*width*.61);
    }
  }
  if(!verts.length)return;
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(cols,3));g.computeVertexNormals();
  const m=new THREE.Mesh(g,mt.street);m.receiveShadow=true;group.add(m);
}
