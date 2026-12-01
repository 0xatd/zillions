// The two routes were hand-traced on P09, not procedurally painted spokes.
// The western freight road threads the break in the rock lip; the evacuation
// sled road winds down the southern notch. Their junction is south of the HQ.
export const MILL_ROADS=[
 {name:'west-haul',points:[[-23,-8],[-20,-7],[-18,-3],[-16,-2.8],[-12,-2.8],[-8,-.8],[-5,1.7],[-3.2,3.1],[0,3.8],[4,3.2],[8.4,2.6],[11,1.5]]},
 {name:'south-sled',points:[[-3.2,3.1],[-3.6,5.8],[-4.2,8.1],[-2.4,10.6],[-1,12.6],[-2.4,15.5],[-2.6,18],[.3,21],[3,22.8]]},
 {name:'wheel-service',points:[[4,3.2],[5.2,1.8],[5.7,-.4],[6.7,-2.2],[8.7,-4.2]]},
];
export function buildMillHaulroad(T,map,fit){
 const g=new T.Group(),s=map.sites?.find(p=>p.referenceId==='P09');if(!s)return g;
 const ground=(x,z)=>map.groundY(x,z);
 const world=([x,z])=>[s.x+x+.5,s.z+z+.5];
 const floor=(x,z)=>map.isWalkable(Math.floor(x),Math.floor(z));
 const material=(color)=>new T.MeshLambertMaterial({color});
 const oak=material(0x756b50),iron=material(0x5f6058),clay=material(0x887457);
 const grainMat=new T.MeshLambertMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
 const pts=[],colors=[],trail=new T.Color();
 for(const [idx,road]of MILL_ROADS.entries()){
  const p=road.points.map(world),curve=new T.CatmullRomCurve3(p.map(([x,z])=>new T.Vector3(x,0,z)),false,'centripetal'),N=Math.ceil(curve.getLength()*3),prev=[];
  for(let n=0;n<=N;n++){
   const t=n/N,v=curve.getPointAt(t),dir=curve.getTangentAt(t),w=(idx===0?.93:idx===1?.73:.56)*(1+.10*Math.sin(n*.47+idx)),row=[];
   for(let c=0;c<7;c++){
    const off=(c-3)/3*w,x=v.x-dir.z*off,z=v.z+dir.x*off;
    const dirt=[0x7d815d,0x88815d,0x9b8866,0x92906b,0x9b8866,0x88815d,0x7d815d][c];
    trail.setHex(dirt).multiplyScalar(.93+.065*Math.sin(x*3.2+z*2.7)+.035*Math.cos(z*6));
    row.push({xyz:[x,ground(x,z)+.028,z],rgb:[...trail.toArray(),(c===0||c===6?.01:1)*Math.min(1,Math.min(n,N-n)/6)*(.66+.16*Math.sin(x+z))],pass:floor(x,z)});
   }
   for(let c=1;n&&c<7;c++){const a=prev[c-1],b=prev[c],d=row[c-1],e=row[c];if(!a.pass||!b.pass||!d.pass||!e.pass)continue;
    for(const v of[a,d,b,b,d,e]){pts.push(...v.xyz);colors.push(...v.rgb);}
   }prev.splice(0,prev.length,...row);
  }
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,4));geo.computeVertexNormals();
 const mesh=new T.Mesh(geo,grainMat);mesh.receiveShadow=true;mesh.name='grist-terrace-haul-ruts';g.add(mesh);
 function box(k,x,y,z,w,h,d,yaw=0){const o=new T.Mesh(new T.BoxGeometry(w,h,d),k);o.rotation.y=yaw;o.position.set(x,y,z);g.add(o);o.castShadow=o.receiveShadow=true;return o;}
 // A century of threshing and traffic wore through the green topsoil inside
 // the cliff ring. Stamp the actual floor height (never a flat square), with
 // irregular shoulders, a darker wheel-race and barley still growing on the
 // raised beds. Leave grass showing through toward the surrounding forest.
 const crust=[],rgba=[],patch=new T.Color(),stride=.58,hash=(u,v)=>{let n=Math.sin(u*127.1+v*311.7)*43758.5453;return n-Math.floor(n)};
 const sand=new T.Color(0xab9273),wet=new T.Color(0x68694e),moss=new T.Color(0x87915a);
 function sample(X,Z){
  const x=s.x+X,z=s.z+Z,band=Math.sin(.50*Z+1.6*Math.cos(.22*X))*.32+Math.cos(.51*X-.21*Z)*.18;
  const court=Math.exp(-((X+1.2)**2/109+(Z-.3)**2/47));
  const wheel=Math.exp(-((X-7.4)**2/13+(Z-1.4)**2/24)),soil=Math.exp(-((X+4)**2/45+(Z+5)**2/14));
  const race=.57*Math.exp(-((Z+4.4+1.42*Math.cos(.29*X))**2/2.7+(X-2)**2/75));
  const weight=court+.42*wheel+.25*soil+.28*band;
  const a=Math.max(0,Math.min(.89,weight*.92-.18+hash(X,Z)*.13));
  patch.copy(moss).lerp(sand,Math.max(0,Math.min(1,.25+.7*court+.42*wheel+.2*band))).lerp(wet,Math.min(.84,race+.17*hash(X+4,Z-2)));
  return {ok:floor(x,z),p:[x,ground(x,z)+.017,z],c:[...patch.toArray(),a]};
 }
 let prevRow=null;for(let Z=-12.8;Z<=10;Z+=stride){
  const row=[];for(let X=-16.2;X<=13.3;X+=stride)row.push(sample(X,Z));
  if(prevRow)for(let j=1;j<row.length;j++){let a=prevRow[j-1],b=prevRow[j],d=row[j-1],e=row[j];if(![a,b,d,e].every(n=>n.ok)||Math.max(a.c[3],b.c[3],d.c[3],e.c[3])<.015)continue;for(let u of[a,d,b,b,d,e]){crust.push(...u.p);rgba.push(...u.c);}}
  prevRow=row;
 }
 const floorGeo=new T.BufferGeometry();floorGeo.setAttribute('position',new T.Float32BufferAttribute(crust,3));floorGeo.setAttribute('color',new T.Float32BufferAttribute(rgba,4));floorGeo.computeVertexNormals();
 const coat=new T.Mesh(floorGeo,new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-.55,polygonOffsetUnits:-.55}));coat.name='weathered-threshing-yard';coat.receiveShadow=true;coat.renderOrder=1;g.add(coat);mesh.renderOrder=2;
 // Patches of terraced stone under the windlass, exposed at the northwest
 // corner and again where the east wagon loop turns, with a soil gap between.
 for(let sector=0;sector<2;sector++){
  const u=sector?-4.6:2.1,v=sector?-.30:-1.0;
  for(let j=0;j<7;j++)for(let i=0;i<12;i++){
   const n=hash(i+sector*21,j),ax=(i-5.5)*.67+(j%2)*.25,az=(j-3)*.51;
   if((ax*ax/20+az*az/3)>.75+.35*n||n<.16+.14*Math.sin(i*.67+j))continue;
   let x=s.x+u+ax+.18*az,z=s.z+v+az-.18*ax;if(!floor(x,z))continue;
   box(n<.28?iron:n<.69?clay:oak,x,ground(x,z)+.047,z,.53+.09*n,.089,.37+.07*n,.12+.12*n);
  }
 }
 // The cut at the west lip has two masonry wing walls, separated by the real
 // walkable gate. Each stone is inset in its blocked tile, not in the road.
 for(const [dx,dz]of [[-15,-8],[-15,-7],[-15,-6],[-15,-1],[-15,0],[-15,1],[-15,2],[-15,3],[-15,4]]){
   const[x,z]=world([dx,dz]);if(floor(x,z))continue;
   const y=ground(x,z),h=1.45+.22*Math.cos(dz*.52);
   box(clay,x,y+.30,z,.76,.6,.85);box(oak,x,y+.69,z,.69,.18,.83);
   box(clay,x,y+.84,z,.61,.24,.77);if(dz%2===0){box(iron,x,y+h*.5,z,.22,h,.19);}
 }
 // A stranded grain sled high on a blocked bank beside the southern bend.
 const sled=world([-4,12]);if(!floor(...sled)){const[x,z]=sled,y=ground(x,z);
  for(const q of [-.29,.29])box(iron,x+q,y+.14,z,.08,.14,.9);
  for(let i=0;i<4;i++)box(oak,x,y+.25,z-.31+i*.21,.69,.14,.17);
  box(clay,x+.06,y+.49,z+.11,.40,.34,.43,.12);}
 // The mill's tall granary is part of the skyline, not something placed on
 // the empty founding pad. Terraced retaining shoes follow the wooded lip.
 const stone=material(0xa09777),verdigris=material(0x658682),brick=material(0x967458),coal=material(0x4d5550);
 function cyl(k,x,y,z,r,R,h,n=10){const o=new T.Mesh(new T.CylinderGeometry(R,r,h,n),k);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;g.add(o);return o;}
 function bar(k,a,b,w,h){let p=new T.Vector3(...a),q=new T.Vector3(...b),v=q.clone().sub(p);let o=new T.Mesh(new T.BoxGeometry(w,h,v.length()),k);o.position.copy(p.addScaledVector(v,.5));o.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),v.normalize());o.castShadow=o.receiveShadow=true;g.add(o);return o;}
 // Scoured thresholds and broken furrows read as a once-working freight yard
 // in the open apron; the stone and weeds are flush, never phony obstructions.
 const silt=material(0x877e5e),chalk=material(0x9a9776),grass=material(0x79845c);
 for(let side=0;side<2;side++)for(let j=0;j<6;j++)for(let i=0;i<18;i++){
  const x=s.x+(side?2.3:-8.4)+j*.55+.1*Math.sin(i*.7+j),z=s.z+(side?-8.7:-8.0)+i*.35;
  if(i<2*Math.sin(j*1.4)+3||i>15+Math.cos(j*1.5)*2||!floor(x,z))continue;
  const y=ground(x,z);box((i+j)%4?grass:silt,x,y+.028,z,.14+.05*Math.sin(x*z),.058,.31);
 }
 // Inlaid loading pads below the wheel sheds, worn into the ground rather
 // than giant painted lines around a generic founding zone.
 for(let j=0;j<5;j++)for(let i=0;i<6;i++){
  if((j*3+i*7)%11<2)continue;const x=s.x+4.8+i*.83+(j%2)*.29,z=s.z-1.8+j*.55;
  if(floor(x,z))box((j+i)%4?chalk:silt,x,ground(x,z)+.047,z,.75,.075,.47,.015*Math.sin(i*j));
 }
 // The breach through the east weigh-house is readable from the apron:
 // thick rubble jambs, timber bents and a missing roof bay, not a solid box.
 const wheelPad=fit?.(s.x+12,s.z+2,5,5,5);if(wheelPad)map.millRuinAnchor={x:wheelPad[0],z:wheelPad[1],y:ground(...wheelPad)};
 const scaleHouse=fit?.(s.x+12,s.z-3.5,4,5,5);
 if(scaleHouse){const[x,z]=scaleHouse,y=ground(x,z);
  const metal=material(0x557673),plaster=material(0xbbad89);box(stone,x,y+.22,z,4.85,.44,4.83);
  for(const dz of [-1.74,0,1.74]){
   for(const dx of [-1.84,1.84]){
    const h=dz===1.74&&dx<0?1.12:3.18;
    box(brick,x+dx,y+h*.5+.3,z+dz,.74,h,.61);
    for(const cy of [.62,h-.14])box(stone,x+dx,y+cy+.28,z+dz,.87,.21,.75);
   }
   if(dz<1.74){
    bar(oak,[x-1.8,y+3.46,z+dz],[x,y+4.92,z+dz],.24,.29);
    bar(oak,[x,y+4.92,z+dz],[x+1.8,y+3.46,z+dz],.24,.29);
    bar(plaster,[x-1.76,y+3.46,z+dz],[x+1.76,y+3.46,z+dz],.19,.41);
   }
  }
  const panel=box(metal,x+.90,y+4.2,z-.90,2.40,.18,2.13);panel.rotation.z=-.63;
  for(let j=0;j<3;j++)bar(coal,[x,y+5.03,z-1.68+j*.64],[x+1.85,y+3.61,z-1.68+j*.64],.08,.10);
  box(brick,x+1.83,y+1.09,z+.85,.53,1.71,1.29);box(oak,x,y+.55,z,1.35,.33,2.74);
  // Salvage winch drum has lifted off its axle; abandoned rails end at it.
  const drum=cyl(metal,x-.27,y+1.01,z+.66,.58,.58,1.36,12);drum.rotation.z=Math.PI/2;
  bar(iron,[x-.91,y+.33,z-1.70],[x+.91,y+2.91,z+.91],.18,.20);
 }
 const caps=[];
 for(const [i,[dx,dz,S,H]]of [[2,-14,4,4.7],[7,-13,5,6.5],[12,-10,4,4.2]].entries()){
  const p=fit?.(s.x+dx,s.z+dz,3,S,S);if(!p)continue;const[x,z]=p,R=S*.425,y=ground(x,z);
  const low=Math.min(...[[-1,-1],[-1,1],[1,-1],[1,1]].map(([u,v])=>ground(x+u*R,z+v*R)));
  box(stone,x,(low+y+.08)/2,z,S*.90,Math.max(.25,y+.44-low),S*.90);
  cyl(stone,x,y+.47,z,R,R*.95,.94,8);cyl(brick,x,y+H*.5+.42,z,R*.93,R*.88,H,10);
  for(const f of [.16,.57,.92]){cyl(coal,x,y+H*f+.42,z,R*.98,R*.98,.19,10);cyl(stone,x,y+H*f+.58,z,R*.97,R*.97,.13,10);}
  for(let a=0;a<8;a++){const ang=a*Math.PI/4;let m=box(stone,x+R*.84*Math.sin(ang),y+H*.52+.35,z+R*.84*Math.cos(ang),.24,H*.92,.34,ang);}
  if(i===1){cyl(verdigris,x,y+H+.77,z,R*.99,.34,1.05,10);cyl(coal,x,y+H+1.54,z,.24,.23,.57,8);}
  else{cyl(coal,x,y+H+.47,z,R*.80,R*.80,.18,10);
   for(let j=0;j<5;j++){const a=-1.3+j*.56;box(stone,x+Math.sin(a)*R*.82,y+H+.73+(j%2)*.21,z+Math.cos(a)*R*.82,.40,.64+(j%2)*.40,.34,a);}}
  caps.push([x,y+H*.70,z]);
 }
 // High maintenance conveyor surviving from the mill. The supports remain on
 // blocked ground. Omit a span that approaches within troop height of terrain.
 for(let i=1;i<caps.length;i++){const a=caps[i-1],b=caps[i];let clear=true;
  for(let t=0;t<=1;t+=.05){let x=a[0]+(b[0]-a[0])*t,z=a[2]+(b[2]-a[2])*t,y=a[1]+(b[1]-a[1])*t;if(floor(x,z)&&y-ground(x,z)<4.3)clear=false;}
  if(clear){bar(coal,a,b,.72,.35);bar(verdigris,[a[0],a[1]+.32,a[2]],[b[0],b[1]+.32,b[2]],.48,.49);}
 }
 // Weathered freight crane crowns the two rock shoulders of the west cut.
 const A=fit?.(s.x-14.5,s.z-7.5,2,2,2),B=fit?.(s.x-14.5,s.z+1.8,2,2,2);
 if(A&&B){const [x,z]=A,[X,Z]=B;let high=0;for(let i=0;i<=24;i++)high=Math.max(high,ground(x+(X-x)*i/24,z+(Z-z)*i/24));
  // The dropped counterweight sheared the south pier. Keeping the broken
  // foreground half low exposes the real bought parapet, rather than hiding
  // defenders behind two enormous intact columns at the default camera yaw.
  const top=high+3.25,nearY=ground(X,Z),endX=x+.45*(X-x),endZ=z+.45*(Z-z);
  const y=ground(x,z);box(stone,x,y+.32,z,1.45,.64,1.45);box(brick,x,(top+y+.42)/2,z,.88,top-y-.42,.92);box(verdigris,x,top-.07,z,1.43,.26,1.2);
  for(const h of [.21,.59,.89])box(stone,x,y+h*(top-y),z,1.08,.16,1.07);
  box(stone,X,nearY+.27,Z,1.65,.54,1.72);box(brick,X-.19,nearY+.73,Z+.03,1.09,.43,1.12,-.12);
  for(let i=0;i<3;i++)box(stone,X-.47+i*.31,nearY+.97-i*.09,Z+.16,.26,.23,.53,.14*i);
  for(const q of [-.38,.38])bar(iron,[x+q,top+.1,z],[endX+q,top-.21,endZ],.14,.28);
  bar(iron,[x,top-1.05,z],[endX,top-.18,endZ],.14,.20);
  const hub=cyl(coal,X+.29,nearY+.64,Z-.33,.42,.42,.40,10);hub.rotation.z=1.15;
  const t=.22,wx=x*(1-t)+X*t,wz=z*(1-t)+Z*t;
  let winch=cyl(verdigris,wx,top+.16,wz,.55,.55,.92,10);winch.rotation.z=Math.PI/2;
  for(const q of [-.41,.41]){const rim=cyl(coal,wx+q,top+.16,wz,.64,.64,.12,12);rim.rotation.z=Math.PI/2;}
  for(const q of [-.31,.31])bar(coal,[wx+q,top+.10,wz],[wx+q,top-.97,wz],.045,.045);
  bar(stone,[wx-.36,top-.98,wz],[wx+.36,top-.98,wz],.12,.15);
  const a=[x,top+.78,z],b=[endX,top+.27,endZ];bar(oak,a,b,.22,.21);
  for(let i=0;i<4;i++){const t=i/4,u=(i+1)/4;bar(iron,[x*(1-t)+endX*t,top+(i%2?.63:.08)-t*.38,z*(1-t)+endZ*t],[x*(1-u)+endX*u,top+(i%2?.08:.63)-u*.38,z*(1-u)+endZ*u],.11,.13);}

 }
 return g;
}
// Retained east mill bench above a shallow, abandoned headrace that bends
// north of the apron. Western haul-road/gun shoulders stay high and the south
// evacuation notch stays low. The common grader still runs afterwards.
export function gradeWesternMillBench(map){
 const N=map.size,h=N-4,w=h*190/238,cx=Math.round((N-w)/2+239/760*w),cz=Math.round(2+373/952*h);
 for(let Z=-15;Z<=18;Z++)for(let X=-19;X<=18;X++){
  const x=cx+X,z=cz+Z;if(!map.inBounds(x,z))continue;
  const k=map.idx(x,z),base=map.ledgeH[k];
  if(map.isWalkable(x,z)){
   const pad=Math.exp(-((X-9)**2/38+(Z+2)**2/66));
   const race=Math.exp(-((Z+5.1+1.65*Math.cos(.29*X))**2/3.4+(X-1)**2/130));
   const notch=Math.exp(-((X+2.8)**2/13+(Z-13)**2/26));
   map.ledgeH[k]=Math.max(.12,base+.92*pad-.61*race-.48*notch);
  }else if(X>=-16&&X<=-13&&Z> -11&&Z<7){
   // Heighten the actual rock abutments, not the walkable gap between them.
   map.ledgeH[k]+=.91*Math.exp(-((X+14.5)**2/2.5+Z*Z/54));
  }
 }
}
