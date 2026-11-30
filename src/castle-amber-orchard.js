import {landmarkInSight,landmarkPlots,landmarkOwned} from './castle-landmark-sight.js';
// P08. Original Zillions history. No claim about an original CCD encounter.
import {TILE} from './config.js';
export const orchardStory='When the frost front came, the gardeners sealed their last amberfruit tree inside the cliff nursery. Repair a farm to wake its grow lamps; take the eastern mill through the old frost door.';
export function gradeOrchard(m){
 m.orchard=true;
 for(let z=125;z<=158;z++)for(let x=309;x<=343;x++){
 const k=m.idx(x,z),a=((x-332)/12)**2+((z-135)/9)**2;
 m.ledgeH[k]+=1.6*Math.exp(-a);
 if(m.tiles[k]===TILE.FOREST&&((x-331)/6.9)**2+((z-135)/3.8)**2<1){m.tiles[k]=TILE.MOUNTAIN;m.ledgeW[k]=1;}
 }}
// Two different repairs: an exterior field boundary and a three-tile
// delivery passage locked between contiguous cliff faces. North and west
// are intentionally still open, rather than silent inaccessible exits.
export function orchardPlots(ps){
 let id=Math.max(0,...ps.map(p=>p.id))+1;
 for(const [name,x0,z,N,gi,inside] of [['Orchard frost door',338,139,3,1,1],['South seed yard',325,153,5,2,-1]]){
 const tiles=Array.from({length:N},(_,i)=>[x0+i,z]),gate=tiles[gi];
 for(const [i,at] of tiles.entries()){const [x,z]=at;ps.push({id:id++,kind:'wall',role:'rampart',ruinSection:true,clickRebuild:true,name:name+' · '+(i===gi?'gate':'sill '+(i+1)),x,z,size:1,cx:x+.5,cz:z+.5,anchor:at,tiles:[at],arch:i===gi?[at]:[],gate:i===gi?at:null,wardGate:gate,wardTiles:tiles,wallWalk:i===gi?[]:[[x,z,0,inside]],tier:0,paid:0,branch:null});}
 }return ps;
}
export function orchardWear(x,z,prior){
 if(x<310||x>343||z<126||z>157)return prior;
 const X=x-326,Z=z-142,edge=Math.min(1,(x-310)/4,(343-x)/3,(z-126)/4,(157-z)/4);
 const d=Math.hypot((X-4)/12,(Z+7)/9),terrace=Math.exp(-((d-1.18)**2)/.012)+.72*Math.exp(-((d-1.48)**2)/.012);
 const r=Math.exp(-((X-2.7-1.6*Math.sin(Z*.22))**2)/2.5);
 return prior+(Math.min(.75,.09+.46*terrace+.28*r)-prior)*edge;
}
export function syncOrchard(a,T,vision){
 const sitePlots=landmarkPlots(a.game,a.map,'P08');
 const game=a.game,show=landmarkInSight(a.map,'P08',vision);if(!a.terrain)return;
 let g=a.terrain.userData.orchard;if(!g&&!show)return;
 if(!g){g=new T.Group();a.terrain.add(g);a.terrain.userData.orchard=g;
 const mat=c=>new T.MeshStandardMaterial({color:c,roughness:.85,side:T.DoubleSide});
 const clay=mat(0xb48660),enamel=mat(0x74968b),iron=mat(0x4a554e),bark=mat(0x665041),leaf=mat(0xb89138),fruit=mat(0xdf9d44),cutting=mat(0x748243),stone=mat(0x848d77);
 const box=(q,x,y,z,w,h,d,m)=>{const b=new T.Mesh(new T.BoxGeometry(w,h,d),m);b.position.set(x,y,z);q.add(b);b.castShadow=true;return b;};
 const rod=(q,A,B,w,M)=>{const v=new T.Vector3(...A),u=new T.Vector3(...B),diff=u.clone().sub(v),o=new T.Mesh(new T.CylinderGeometry(w*.88,w,diff.length(),7),M);o.position.copy(v.lerp(u,.5));o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),diff.normalize());q.add(o);o.castShadow=true;};
 for(const p of orchardPlots([])){
 const q=new T.Group();q.userData.name=p.name;q.userData.xy=[p.cx,p.cz];g.add(q);
 const y=a.map.groundY(p.cx,p.cz);
 for(let i=0;i<3;i++){const o=(i-1)*.31,h=(p.gate?[.68,.16,.42]:[.92,1.12,.65])[i];box(q,p.cx+o,y+h/2,p.cz,.29,h,.74,i===1?enamel:clay);}
 }
 // The nursery's downhill service road skirts the south side of the
 // actual crag, bends around the farm apron, crosses the frost door, then
 // ends at the sawmill rather than disappearing into the forest.
 const strip=(points,width,tint,alpha)=>{
  const vs=[],cs=[],ix=[],colour=new T.Color(tint);let n=0;
  const track=new T.Group();track.userData.xy=points[Math.floor(points.length/2)];g.add(track);
  for(let j=1;j<points.length;j++){
   const [x,z]=points[j-1],[u,v]=points[j],L=Math.hypot(u-x,v-z),dx=(v-z)/L,dz=(x-u)/L,N=Math.max(1,Math.ceil(L/.48));
   for(let k=0;k<=N;k++){const t=k/N,X=x+(u-x)*t,Z=z+(v-z)*t;
    for(let c=-4;c<=4;c++){const f=c/4,w=f*width*(1+.045*Math.sin(n*.72)),A=X+w*dx,B=Z+w*dz;
     vs.push(A,a.map.groundY(A,B)+.08,B);
     cs.push(colour.r,colour.g,colour.b,alpha*(1-Math.abs(f)**3)*(.78+.20*Math.cos(f*10)));
     const h=n*9+c+4;if(c>-4&&n)ix.push(h-10,h-9,h,h-10,h,h-1);}
    n++;
   }
  }
  const buf=new T.BufferGeometry();buf.setAttribute('position',new T.Float32BufferAttribute(vs,3));buf.setAttribute('color',new T.Float32BufferAttribute(cs,4));buf.setIndex(ix);
  track.add(new T.Mesh(buf,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide})));
 };
 strip([[327.9,137.3],[328.7,139.7],[329.9,141.7],[332.3,143.5],[335.1,144.1],[338.1,143.8]],.94,0x826f57,.81);
 strip([[338.1,143.8],[340.3,142.7],[340.5,141.1],[339.5,139.4],[339.35,137.7],[339.5,135.8],[340.4,134.8]],.83,0x826f57,.88);
 strip([[328.2,151.9],[329.5,150.1],[330.4,147.5],[331.8,145.3],[333.3,143.8]],.81,0x927d58,.76);
 // Cultivation follows the contour, not rectangular beds. Shallow ridges
 // are ground dressing, never solid scenery on a plot or a crossing.
 for(let i=0;i<4;i++)strip([[330.1+i*.38,142.8+i*.74],[332.1+i*.36,144.2+i*.71],[334.2+i*.25,144.9+i*.67],[336.3+i*.18,145.2+i*.61],[338.0,145.2+i*.58]],.19,0x554a31,.75);
 // Surviving dwarf rootstocks: clumps prune down toward the field rather
 // than making the worn contour strips read as four tire marks. All plants
 // are low cuttings, on open ground outside any farm/HQ footprint.
 for(let row=0;row<3;row++)for(let j=0;j<5;j++){
  if((row*7+j)%7===0)continue;
  const x=331.6+j*.93+row*.27,z=143.94+row*.68+Math.sin(j*.55)*.72;
  if(!a.map.isWalkable(x|0,z|0))continue;
  const u=new T.Group();u.userData.xy=[x,z];u.position.set(x,a.map.groundY(x,z)+.06,z);g.add(u);
  const h=.29+((row+j)%3)*.12;rod(u,[0,0,0],[.08,h,0],.065,bark);
  for(const side of [-1,1]){const c=new T.Mesh(new T.IcosahedronGeometry(.19,0),(j+row)%4===0?leaf:cutting);c.position.set(side*.14,h-.03+.05*side,side*.06);c.scale.set(1.45,.70,1);u.add(c);}
 }
  // Retaining stone and the old pressure gauge on blocked shoulders mark the
 // three-cell breach, not the hero's HUD. Nobody gets an invisible wall.
 const works=(x,z)=>{const y=a.map.groundY(x,z),u=new T.Group();u.userData.xy=[x,z];u.position.set(x,y,z);g.add(u);return u;};
 for(const [x,z] of [[330.5,138.5],[331.8,139.4],[333.2,139.75],[334.6,139.75],[336.0,140.4],[337.15,139.75]]){
  if(a.map.isWalkable(x|0,z|0))continue;
  const u=works(x,z);box(u,0,.23,0,1.38,.52,.68,stone);box(u,0,.56,0,1.30,.22,.74,clay);
 }
 for(const [x,z,h] of [[337.4,139.4,2.85],[341.6,139.6,1.83]]){
 if(a.map.isWalkable(x|0,z|0))continue;const u=works(x,z);
 box(u,0,.32,0,.87,.62,1.44,stone);box(u,0,h*.53,0,.50,h,.66,enamel);box(u,0,h+.04,0,.84,.19,.94,clay);
 if(h>2){const gauge=new T.Mesh(new T.TorusGeometry(.53,.10,6,16),clay);gauge.position.set(0,h-.53,.42);u.add(gauge);
 rod(u,[0,h-.53,.44],[.28,h-.27,.44],.05,iron);}
 }
 // The abandoned loading apron previews the expansion even before a mill
 // occupies it. The plinth and saw carriage leave when its owner rebuilds.
 const skid=works(341,134);skid.userData.sawmill=true;
 for(const n of [-1,1]){box(skid,n*.55,.22,0,.18,.32,2.15,bark);box(skid,n*.53,.48,-.64,.25,.76,.29,enamel);}
 for(let j=0;j<3;j++)box(skid,0,.39,-.69+j*.65,1.68,.15,.23,clay);
 const saw=new T.Mesh(new T.CylinderGeometry(.67,.67,.11,15),iron);saw.rotation.x=Math.PI/2;saw.position.set(0,.81,-.62);skid.add(saw);
  // The split bell jar over a living amber tree: broad, asymmetric glass
 // facets, two exposed ribs, an open front and bronze retaining terraces.
 const q=new T.Group();q.userData.xy=[331.5,135.3];g.add(q);q.position.set(331.5,a.map.groundY(331.5,135.3),135.3);
 const lamp=new T.Group();q.userData.lamp=lamp;q.add(lamp);
 const glass=new T.MeshStandardMaterial({color:0x69c4b8,roughness:.34,metalness:.2,transparent:true,opacity:.44,depthWrite:false,side:T.DoubleSide});
 for(let j=0;j<2;j++){
 const base=new T.Mesh(new T.CylinderGeometry(3.55-j*.24,3.65-j*.2,.46,12),j?enamel:stone);base.position.y=.15+j*.41;base.scale.z=.8;q.add(base);}
 const point=(i,v)=>{const th=i*Math.PI/5,r=3.45*Math.cos(v*Math.PI/2);return [r*Math.cos(th),.73+4.95*Math.sin(v*Math.PI/2),r*.77*Math.sin(th)];};
 const tris=[];for(let i=0;i<10;i++)for(let j=0;j<4;j++){
 const A=point(i,j/4),B=point(i+1,j/4),C=point(i,(j+1)/4),D=point(i+1,(j+1)/4);
 if(!(i===2&&j>=2))rod(q,A,C,i%3===0?.16:.10,i%3===0?clay:enamel);
 if(j===1||j===3){if(i!==1&&i!==2)rod(q,A,B,.10,enamel);}
 if(i>=4&&i<=9&&!(i===7&&j>0))tris.push(...A,...C,...B,...C,...D,...B);
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(tris,3));geo.computeVertexNormals();q.add(new T.Mesh(geo,glass));
 rod(q,[0,.65,0],[-.36,2.37,-.05],.37,bark);rod(q,[-.36,2.37,-.05],[.45,3.60,-.15],.22,bark);
 for(let i=0;i<5;i++){const t=i*1.17,br=[1.62*Math.sin(t),2.78+.19*i,1.18*Math.cos(t)];rod(q,[-.36,2.1,-.05],br,.16,bark);
 const foliage=new T.Mesh(new T.IcosahedronGeometry(.84,0),mat(i%2?0x858945:0x66844b));foliage.position.set(...br);foliage.scale.set(1.10,.68,.93);q.add(foliage);
 const apple=new T.Mesh(new T.IcosahedronGeometry(.27,1),fruit);apple.position.set(br[0]+.24,br[1]-.36,br[2]+.3);q.add(apple);}
 // The nursery's double pressure seal is breached toward the old courtyards.
 for(const sign of [-1,1]){const x=sign*1.47;box(q,x,1.28,2.28,.43,1.95,.67,enamel);
 rod(q,[x,2.22,2.28],[sign*.68,2.98,2.18],.16,clay);}

 for(let i=0;i<8;i++){const ang=i*2.4,X=Math.cos(ang)*(1.38-i*.09),Z=Math.sin(ang)*(1.15-i*.07),Y=2.5+i*.25;
 rod(q,[-.30,1.8,0],[X,Y,Z],.12,bark);const c=new T.Mesh(new T.IcosahedronGeometry(.69-i*.024,0),i%3===0?fruit:leaf);c.scale.set(1.23,.75,1);c.position.set(X,Y,Z);q.add(c);}
 for(const sign of [-1,1]){rod(lamp,[sign*2.86,.93,0],[sign*1.1,4.38,0],.08,enamel);const bulb=new T.Mesh(new T.OctahedronGeometry(.24),new T.MeshBasicMaterial({color:0xffdc8a}));bulb.position.set(sign*1.1,4.3,0);lamp.add(bulb);}
 // Irrigation header/pipes broken downhill into the crop terraces on the
 // approach. The low lips are flush visual reminders, not free walls.
 for(const [cx,cz] of [[328,137],[332,140],[335,141]]){const group=new T.Group();group.userData.xy=[cx,cz];g.add(group);if(a.map.isWalkable(cx,cz))continue;
 const y=a.map.groundY(cx+.5,cz+.5);
 for(let j=0;j<2;j++)box(group,cx+.5,y+.28+j*.34,cz+.5,2.1-j*.55,.42,1.15-j*.17,j?clay:stone);
 }
 }
 g.visible=show;if(!show)return;
 for(const q of g.children){const p=q.userData.name&&sitePlots.find(p=>p.name===q.userData.name),[x,z]=q.userData.xy;
 q.userData.plotId=p?.id;q.visible=(!p?.tier||p.ruined)&&vision.some(s=>Math.hypot(s.x-x,s.z-z)<s.radius);if(q.userData.sawmill&&sitePlots.some(p=>p.kind==='mill'&&p.x===340&&p.tier&&!p.ruined))q.visible=false;if(q.userData.lamp)q.userData.lamp.visible=landmarkOwned(game,a.map,'P08')&&game.buildings.some(b=>b.kind==='farm'&&!b.dead);}
}
