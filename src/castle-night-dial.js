import {syncDialLoomRoad} from './castle-dial-loom-road.js';
import {landmarkInSight,landmarkPlots} from './castle-landmark-sight.js';
// Original P16 story. Meridian observatory crews built a clock massive enough
// to be read from orbit. When their sky went dark they broke its silvered
// shutters into three gates and evacuated the brass foundry down the mine road.
import {TILE} from './config.js';
const run=(x,z,n,v=false)=>Array.from({length:n},(_,i)=>[x+(v?0:i),z+(v?i:0)]);
const wards=[
 ['Polar Slit',[run(125,268,3),run(128,268,2),run(130,268,3)],false,1],
 ['Foundry Door',[run(122,271,3,true),run(122,274,2,true),run(122,276,2,true),run(122,278,2,true),run(122,280,2,true)],true,1],
 ['Solstice Door',[run(125,285,3),run(128,285,2),run(130,285,3)],false,-1]
];
export function dialWorks(plots){
 let id=Math.max(0,...plots.map(p=>p.id))+1;
 const aims=[['Pole Bastion',126,272,'Polar Slit'],['Foundry Bastion',125,275,'Foundry Door'],['Solstice Bastion',131,280,'Solstice Door'],['Brass Watch',114,277,'brass mine']];
 for(const [j,p] of plots.filter(v=>v.kind==='tower').entries()){const [name,x,z,serves]=aims[j];Object.assign(p,{name,x,z,cx:x+1,cz:z+1,serves,dialGun:j<3,dialOutpost:j===3});}
 for(const [ward,sections,v,side]of wards){const gateIndex=v?2:1,gate=sections[gateIndex][0],all=sections.flat();
 for(const [j,tiles]of sections.entries()){const [x,z]=tiles[tiles.length>>1],isGate=j===gateIndex;
 plots.push({id:id++,kind:'wall',role:'rampart',ruinSection:true,name:ward+(isGate?'':' · shutter '+(j+1)),x,z,size:1,cx:x+.5,cz:z+.5,anchor:[x,z],tiles,gate:isGate?gate:null,arch:isGate?tiles:[],wardGate:gate,wardTiles:all,wallWalk:isGate?[]:tiles.map(([a,b])=>[a,b,v?side:0,v?0:side]),tier:0,paid:0,branch:null});}}
 return plots;
}
export const DIAL_ROADS={
 ore:[[114.56,276.52],[116.52,276.51],[118.39,277.45],[119.55,278.07],[120.92,277.91],[122.51,277.21],[124.32,277.55],[126.27,277.68],[128.25,277.50],[130.24,277.09]],
 polar:[[128.48,266.62],[128.73,268.50],[129.23,270.01],[129.40,271.66],[128.67,273.13],[128.25,274.30],[128.63,275.32],[130.25,277.07]],
 winter:[[130.43,278.42],[130.37,280.49],[130.32,282.02],[129.42,283.13],[128.61,284.70],[128.65,285.82],[130.43,286.89],[131.05,287.83],[130.58,288.56],[128.29,289.00],[126.35,290.55]]
};
const roadOffset=(x,z,ps)=>{let d=1e4;for(let i=1;i<ps.length;i++){const[a,b]=ps[i-1],[u,v]=ps[i],k=u-a,j=v-b,t=Math.max(0,Math.min(1,((x-a)*k+(z-b)*j)/(k*k+j*j)));d=Math.min(d,Math.hypot(x-a-t*k,z-b-t*j));}return d;};
export function gradeDial(m){
 if(m.size!==384)return;
 for(let z=258;z<299;z++)for(let x=106;x<147;x++){const fade=Math.max(0,Math.min(1,(x-106)/7,(147-x)/7,(z-258)/6,(299-z)/7));if(!fade)continue;
 const k=m.idx(x,z),west=Math.min(1,Math.max(0,(x-115)/15)),rad=Math.hypot((x-137)*.96,(z-276)*1.14);
 // Three receiver benches step down to the west foundry. The distant
 // timber mouths remain low; the pass rises above both neighbouring fields.
 m.ledgeH[k]+=fade*(.36+west*(.38+2.5*Math.max(0,1-Math.abs(z-277)/15))+.7*Math.exp(-((rad-11)**2)/9));
 // The foundry's brass wagons incised a broad trough, flanked by two
 // benches of excavated spoil. Give the traveller a rising haul out of the
 // west workings while keeping every existing walkable connection.
 const ore=roadOffset(x+.5,z+.5,DIAL_ROADS.ore),oreFade=Math.max(0,Math.min(1,(x-109)/5,(129-x)/5,(z-266)/4,(287-z)/4));
 const shoulder=Math.min(1,Math.max(0,(ore-.83)/2.9)),pit=Math.exp(-((x-114.6)**2/28+(z-276.5)**2/14));
 m.ledgeH[k]+=fade*oreFade*(.28+3.45*shoulder-1.12*pit);
 // Polar hauling climbed along the high shoulder underneath the clock.
 // Winter wagons instead dropped into the hollow at the south timber plain.
 const polarBank=Math.exp(-((x-131)**2/66+(z-269)**2/57)),winterShelf=Math.exp(-((x-131)**2/62+(z-282)**2/18));
 m.ledgeH[k]+=fade*(3.65*polarBank+2.34*winterShelf);
 if(m.tiles[k]===TILE.FOREST&&((x>=119&&x<=125&&z>=264&&z<=271)||(x>=132&&x<=136&&z>=264&&z<=272)||(x>=131&&x<=136&&z>=284&&z<=291))){
 m.tiles[k]=TILE.MOUNTAIN;m.ledgeH[k]+=fade*(2.7+.6*Math.cos(z*.74));}
 if(m.tiles[k]===TILE.FOREST&&((x>=135&&x<=141&&z>=266&&z<=284&&rad<10.5)||(x>=121&&x<=124&&z>=282&&z<=286))){
 m.tiles[k]=TILE.MOUNTAIN;m.ledgeH[k]+=fade*Math.max(1.1,4.2-.28*rad);}
 }}
export function syncDial(a,T,sources){
 const sitePlots=landmarkPlots(a.game,a.map,'P16');
 if(!a.game.nightDial||!a.terrain)return;
 syncDialLoomRoad(a,T,sources);
 const show=landmarkInSight(a.map,'P16',sources);let root=a.terrain.userData.nightDial;
 if(!root&&!show)return;if(!root){root=new T.Group();a.terrain.add(root);a.terrain.userData.nightDial=root;
 const m=a.map,Y=(x,z)=>m.groundY(x,z),mk=(c,metal=.18)=>new T.MeshStandardMaterial({color:c,roughness:.76,metalness:metal,side:T.DoubleSide}),
 dark=mk(0x353b4d,.48),slate=mk(0x565e6c),blue=mk(0x639eab,.42),night=mk(0x42667e,.36),gold=mk(0xcc9e56,.43),ivory=mk(0xd7c9a1),chip=mk(0x916951),sand=mk(0xae9e80);
 const patch=(x,z)=>{const g=new T.Group();g.userData.at=[x,z];root.add(g);return g;};
 const mesh=(g,geo,mat,x,y,z)=>{const b=new T.Mesh(geo,mat);b.position.set(x,y,z);b.castShadow=b.receiveShadow=true;g.add(b);return b;};
 const box=(g,x,y,z,w,h,d,ma,rot=0)=>{const b=mesh(g,new T.BoxGeometry(w,h,d),ma,x,y,z);b.rotation.y=rot;return b;};
 function rod(g,A,B,r,R,ma,n=8){const a=new T.Vector3(...A),b=new T.Vector3(...B),v=b.clone().sub(a),o=mesh(g,new T.CylinderGeometry(R,r,v.length(),n),ma,0,0,0);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());o.position.copy(a.lerp(b,.5));return o;}
 const X=138.4,Z=275.1,H=Y(X,Z),sky=patch(X,Z),V=(x,y,z)=>[X+x,H+y,Z+z];
 // The brass-and-glass quadrant faces the camera across the yard. Its outer
 // calibrated arc is 120 degrees, not a circular portal. Three torn panels
 // expose the truss; the long needle projects beyond its silhouette.
 const angle=i=>(-67+i*12)*Math.PI/180,pt=(a,r,d=0)=>V(Math.sin(a)*r,.88+Math.cos(a)*r,.19*Math.sin(a)*r+d);
 const hub=V(0,.88,.0);
 for(let i=0;i<11;i++){
 const a=angle(i),b=angle(i+1);rod(sky,pt(a,5.3),pt(b,5.3),.16,.16,gold);rod(sky,pt(a,3.9),pt(b,3.9),.10,.10,dark);
 rod(sky,pt(a,5.38),pt(a,i%3===0?5.95:5.60),.07,.055,ivory);
 if(i===3||i===4||i===9){rod(sky,hub,pt(a,5.16),.095,.09,dark);continue;}
 const verts=[...pt(a,.68,.06),...pt(a,4.98,.06),...pt(b,4.98,.06),...pt(a,.68,.06),...pt(b,4.98,.06),...pt(b,.68,.06)];
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.computeVertexNormals();mesh(sky,geo,i%2?blue:night,0,0,0);rod(sky,hub,pt(a,5.1),.068,.07,dark);
 }
 rod(sky,pt(-1.13,1.72,.42),pt(.66,6.83,.42),.23,.07,gold);rod(sky,pt(.66,6.83,.42),pt(.66,7.52,.42),.17,0,ivory);
 // A second rim on deep stone piers makes the dial read as an instrument
 // standing in the landscape, not a flat fan pasted onto the skyline.
 for(let i=1;i<11;i+=2){const a=angle(i);rod(sky,pt(a,4.8,-.72),pt(a,4.8,.02),.09,.12,dark);rod(sky,pt(a,4.8,-.72),pt(angle(i+1),4.8,-.72),.09,.09,dark);}
 rod(sky,V(0,.88,-.52),V(0,.88,.54),.53,.53,gold);
 for(const s of [-1,1]){rod(sky,V(s*1.89,-.38,-.87),V(s*.33,.94,-.1),.41,.30,dark);box(sky,X+s*1.75,H-.06,Z-.76,1.36,.63,1.59,slate);}
 // Fallen toothed rim forms the court below. Calibration grooves are flush;
 // barrack and wall footprints remain functional and separately purchased.
 function ribbon(path,w,ma){for(let i=1;i<path.length;i++){const [x,z]=path[i-1],[u,v]=path[i],l=Math.hypot(u-x,v-z),nx=(v-z)/l*w,nz=(x-u)/l*w,n=Math.ceil(l*2),p=patch((x+u)/2,(z+v)/2),verts=[];
 for(let j=0;j<n;j++)for(const [di,side]of [[0,-1],[1,-1],[0,1],[0,1],[1,-1],[1,1]]){const t=(j+di)/n,px=x+(u-x)*t+side*nx,pz=z+(v-z)*t+side*nz;verts.push(px,Y(px,pz)+.047,pz);}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.computeVertexNormals();mesh(p,geo,ma,0,0,0);}}
 const curved=(r,a,b)=>Array.from({length:Math.ceil((b-a)*.24)+1},(_,i)=>{const f=(a+(b-a)*i/(Math.ceil((b-a)*.24)))*Math.PI/180;return [X-r*Math.cos(f),Z+r*Math.sin(f)];});
 ribbon(curved(6.35,-56,64),.35,slate);ribbon(curved(6.35,-56,64),.074,gold);ribbon(curved(9.22,-49,58),.19,sand);
 for(let i=-48;i<=63;i+=10){const a=i*Math.PI/180,at=r=>[X-r*Math.cos(a),Z+r*Math.sin(a)];ribbon([at(6.1),at((i+48)%20===0?7.57:7.18)],.10,ivory);}
 // Bedding colours fade into the adjacent soil on both verges. Broken
 // cobbles and the thin bronze meridian guide the eye between visible ends.
 const roadmat=new T.MeshLambertMaterial({vertexColors:true,transparent:true,side:T.DoubleSide,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});
 function road(points,w){
 for(let i=1;i<points.length;i++){const [x,z]=points[i-1],[u,v]=points[i],l=Math.hypot(u-x,v-z),nx=(v-z)/l,nz=(x-u)/l,n=Math.ceil(l*3),p=patch((x+u)/2,(z+v)/2),verts=[],cols=[];for(let j=0;j<n;j++)for(let k=0;k<6;k++)for(const [di,dk]of [[0,0],[1,0],[0,1],[0,1],[1,0],[1,1]]){
 const t=(j+di)/n,band=k+dk,off=(band-3)/3*w*(1+.12*Math.sin(4.3*t+i)),px=x+(u-x)*t+nx*off,pz=z+(v-z)*t+nz*off,c=new T.Color([0x887853,0xa39270,0x968770,0xb6a585,0x998771,0xaa956e,0x887853][band]);c.multiplyScalar(.93+.06*Math.sin(px*2.3+pz*.82));verts.push(px,Y(px,pz)+.053,pz);cols.push(...c.toArray(),[.08,.77,.92,.97,.92,.77,.08][band]);}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setAttribute('color',new T.Float32BufferAttribute(cols,4));geo.computeVertexNormals();mesh(p,geo,roadmat,0,0,0).renderOrder=1;}}
 // The three historic beds remain independently identifiable without the
 // buildings: a slag trench with wagon ruts, a pale rock traverse under
 // the quadrant, and a timber corduroy switchback into the southern hollow.
 function bed(points,profile,palette,jitter=.04){const total=points.slice(1).reduce((sum,v,i)=>sum+Math.hypot(v[0]-points[i][0],v[1]-points[i][1]),0),mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),vectors=points.map(([x,z],i)=>{
 const l=points[Math.max(0,i-1)],r=points[Math.min(points.length-1,i+1)],dx=r[0]-l[0],dz=r[1]-l[1],d=Math.hypot(dx,dz);return [dz/d,-dx/d];});let dist=0;
 for(let q=1;q<points.length;q++){const a=points[q-1],b=points[q],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.ceil(l*3),p=patch((a[0]+b[0])/2,(a[1]+b[1])/2),vs=[],cs=[];
 for(let j=0;j<n;j++)for(let k=0;k<profile.length-1;k++)for(const [di,dk]of [[0,0],[1,0],[0,1],[0,1],[1,0],[1,1]]){const t=(j+di)/n,tile=profile[k+dk],x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t,
 travel=dist+t*l,tip=Math.max(.12,Math.min(1,(travel+.45)/1.4,(total-travel+.26)/2.8)),w=tile*tip*(1+jitter*Math.sin(travel*.88+k+dk)),px=x+w*(vectors[q-1][0]*(1-t)+vectors[q][0]*t),pz=z+w*(vectors[q-1][1]*(1-t)+vectors[q][1]*t),c=new T.Color(palette[k]).multiplyScalar(.88+.12*Math.sin((dist+t*l)*2.6));
 vs.push(px,Y(px,pz)+.083,pz);cs.push(...c.toArray(),(k+dk===0||k+dk===profile.length-1?.12:.94)*Math.max(.10,Math.min(1,(total-travel+.06)/.9)));}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vs,3));g.setAttribute('color',new T.Float32BufferAttribute(cs,4));g.computeVertexNormals();mesh(p,g,mat,0,0,0).renderOrder=2;dist+=l;}}
 road(DIAL_ROADS.ore,2.05);
 bed(DIAL_ROADS.ore,[-1.59,-1.26,-.78,-.57,-.40,.40,.57,.78,1.26,1.59],[0x887257,0x665447,0x3c3833,0xa28e6e,0x755c49,0xa28e6e,0x3d3833,0x695446,0x90775c],.055);
 road(DIAL_ROADS.polar,1.18);
 bed(DIAL_ROADS.polar,[-.94,-.64,-.45,.38,.67,.94],[0x939782,0x949888,0xb6b8a1,0x9a9e8d,0x838d78],.07);
 road(DIAL_ROADS.winter,1.31);
 bed(DIAL_ROADS.winter,[-.99,-.69,-.44,.38,.68,.99],[0x85734f,0x6f654d,0x9e8e6b,0x6f624d,0x847553],.06);
 function crossways(path,spacing,w,mat,stagger,thick){let acc=0;for(let i=1;i<path.length;i++){const [x,z]=path[i-1],[u,v]=path[i],l=Math.hypot(u-x,v-z),nx=(v-z)/l,nz=(x-u)/l;for(let t=spacing-acc;t<l;t+=spacing){
 const cx=x+(u-x)*t/l,cz=z+(v-z)*t/l;if((cz|0)===268||(cz|0)===285)continue;const s=Math.sin(cx*3.9+cz*1.1),A=[cx-nx*w,cz-nz*w],B=[cx+nx*w+stagger*s,cz+nz*w+.12*s],P=patch(cx,cz);rod(P,[A[0],Y(...A)+.16,A[1]],[B[0],Y(...B)+.16,B[1]],thick*(.95+s*.10),thick,mat,5);}
 acc=(acc+l)%spacing;}}
 crossways(DIAL_ROADS.polar,1.04,.73,slate,.14,.080);
 crossways(DIAL_ROADS.winter,.70,.74,mk(0x614e3b,.08),.13,.096);
 // Jagged fan of pale kiln slag and spill benches make two asymmetrical
 // banks that visibly frame the haul cut – neither is a fake freestanding wall.
 const tailings=mk(0x9f8872),soot=mk(0x62615a);
 for(let i=0;i<20;i++){const t=i/19,cx=113.7+t*9.1,z=276.62+1.04*Math.sin(t*2.76),side=i%3===0?-1:1,
 px=cx+.22*Math.sin(i*2.48),pz=z+side*(1.71+.32*Math.cos(i*.86)),p=patch(px,pz),b=mesh(p,new T.DodecahedronGeometry(1,0),i%4===0?soot:tailings,px,Y(px,pz)+.07,pz);
 b.rotation.set(.12*i,-.26+.18*i,-.21);b.scale.set(.43+.22*Math.cos(i),.21+.13*Math.sin(i+.2),.31+.14*Math.cos(i*.6));}
 // Banded cross-sections of the northern granite and winter mill buttresses
 // belong only to the pre-existing ridge, not across any squad's route.
 for(const [x,z,scale]of [[124.4,267.0,1.1],[125.3,265.8,1.4],[133.4,267.0,1.4],[133.5,268.5,1.1],[133.8,285.7,.9],[133.55,287.25,1.3],[132.7,289.3,.87]]){
 if(m.isWalkable(x|0,z|0))continue;const p=patch(x,z),h=Y(x,z);
 for(let k=0;k<3;k++){const b=mesh(p,new T.DodecahedronGeometry(1,0),k===1?tailings:slate,x+.14*k,h+(.05+k*.28)*scale,z+.15*k);b.scale.set(scale*(1.02-k*.13),scale*(.27-k*.032),scale*(.86-k*.08));b.rotation.set(.05*k,.48,-.17);}}
 // Broken crucible and brass pour spout stand on the real mine lot while
 // unclaimed. Following the ruts now ends at an identifiable destination.
 {const x=113.02,z=275.82,h=Y(x,z),g=patch(x,z);g.userData.works='mine';
 mesh(g,new T.CylinderGeometry(.84,.65,.86,9,1,true),slate,x,h+.45,z);
 const lining=mesh(g,new T.TorusGeometry(.79,.16,5,12,5.06),chip,x,h+.91,z);lining.rotation.x=Math.PI/2;
 mesh(g,new T.CylinderGeometry(.64,.61,.14,9),dark,x,h+.61,z);
 for(const side of [-1,1]){box(g,x+side*.78,h+.60,z+.17,.19,1.03,.38,dark);rod(g,[x+side*.76,h+.95,z-.11],[x+side*.73,h+1.4,z-.19],.12,.10,gold);}
 box(g,x+.69,h+.61,z+.35,.83,.13,.31,gold,-.28);
 }
 // Slumped silver ore carts outside the west foundry approach, and the
 // shattered guide stone marking the split to the lower winter mill.
 for(const [x,z,rot]of [[116.85,276.17,-.29],[118,277.95,.36]]){
 const g=patch(x,z),h=Y(x,z);box(g,x,h+.23,z,.96,.46,.61,dark,rot);const pan=box(g,x+.12,h+.47,z,.81,.12,.51,blue,rot);pan.rotation.z=.13;
 for(const [dx,dz]of [[-.28,-.26],[.28,-.26],[-.28,.26],[.28,.26]]){rod(g,[x+dx,h+.15,z+dz-.04],[x+dx,h+.15,z+dz+.04],.14,.14,gold,7);}
 }
 for(const [x,z,sz]of [[131.4,287.5,.53],[131.9,287.9,.29],[126.6,265.8,.42]]){const g=patch(x,z),h=Y(x,z);const shard=mesh(g,new T.DodecahedronGeometry(1,0),slate,x,h+.17,z);shard.scale.set(sz,sz*.49,sz*.72);}
 for(const p of dialWorks([]).filter(v=>v.ruinSection)){const sc=patch(p.cx,p.cz);sc.userData.name=p.name;const vertical=p.name.startsWith('Foundry');
 for(const [i,[x,z]]of p.tiles.entries()){const cx=x+.5,cz=z+.5,y=Y(cx,cz),a=vertical?Math.PI/2:0;box(sc,cx,y+.12,cz,.96,.24,.70,slate,a);
 if(p.gate){const shift=i?.23:-.23;const px=cx+(vertical?0:shift),pz=cz+(vertical?shift:0);
 box(sc,px,y+.41,pz,.26,.82,.58,gold,a);const sh=box(sc,px,y+.66,pz,.37,.34,.44,night,a);sh.rotation.z=i?.15:-.21;
 if(vertical){const torn=box(sc,px+.05,y+.87,pz,.43,.52,.22,ivory,a);torn.rotation.x=i?-.30:.37;}continue;}
 const b=box(sc,cx,y+.48,cz,.78,.72+.25*Math.cos(x+z),.26,i%2?night:blue,a);b.rotation.z=.23*Math.sin(x+z);box(sc,cx,y+.20,cz,.85,.19,.42,gold,a);}}}
 root.visible=show;if(!show)return;for(const p of root.children){const at=p.userData.at,b=p.userData.name&&sitePlots.find(v=>v.name===p.userData.name);p.userData.plotId=b?.id;p.visible=!b?.tier&&!(p.userData.works&&sitePlots.some(t=>t.kind===p.userData.works&&t.tier&&t.cx===113))&&sources.some(s=>Math.hypot(s.x-at[0],s.z-at[1])<s.radius);}
}
