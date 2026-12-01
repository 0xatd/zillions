import {landmarkInSight,landmarkPlots} from './castle-landmark-sight.js';
import {TILE} from './config.js';
import {splitWardSections} from './castle-wall-walk.js';
// A new Iron Rain story, not evidence of an original CCD room.
export const emberStory='Before the evacuation, the archivists fired every family name into red clay. Their tablets lie in the dark kilns. Reopen the charcoal yard beyond the southern lock to light the vault again.';
export function gradeEmberVault(m){
 if(m.size!==384)return;m.emberWear=new Uint8Array(m.size*m.size);
 for(let z=112;z<=155;z++)for(let x=247;x<=295;x++){
 const i=m.idx(x,z),t=m.tiles[i];if(t===TILE.WATER)continue;
 const w=Math.max(0,Math.min(1,(x-247)/6,(295-x)/5,(z-112)/5,(155-z)/6));
 // The archive floor is a high firing bench; a graded charcoal haul ramp
 // drops south. The kiln shoulders occupy former impassable woodland only.
 const r=.38+2.55/(1+Math.exp((z-136)*.39));m.ledgeH[i]+=w*r;
 const clay=Math.exp(-((x-274)**2/145+(z-135)**2/48)),ash=Math.exp(-((x-268)**2/18+(z-144)**2/74));
 m.emberWear[i]=Math.floor(w*Math.max(clay,ash)*(.75+.21*Math.cos(x*.52+z*.31))*255);
 if(t===TILE.FOREST&&x>=276&&x<=288&&z>=136&&z<=145){m.tiles[i]=TILE.MOUNTAIN;m.ledgeH[i]+=w*(1.2+1.4*Math.cos(x*.46+z*.21)**2);}
 }}
export function emberPlots(plots){
 let id=Math.max(0,...plots.map(p=>p.id))+1;
 plots.push({id:id++,kind:'mill',name:'Charcoal Yard',x:269,z:148,size:2,cx:270,cz:149,emberFuel:true,tier:0,paid:0,branch:null});
 for(const [name,tiles,door,dx,dz]of [['Kiln Lock',Array.from({length:10},(_,i)=>[266+i,136]),4,0,-1],['Tablet Passage',Array.from({length:8},(_,i)=>[288,128+i]),3,-1,0]]){
 const gate=tiles[door],arch=[gate,tiles[door+1]],[x,z]=gate;
 plots.push({id:id++,kind:'wall',role:'rampart',clickRebuild:true,name,x,z,size:1,cx:x+.5,cz:z+.5,anchor:gate,tiles,gate,arch,wallWalk:tiles.filter(t=>!arch.includes(t)).map(([x,z])=>[x,z,dx,dz]),tier:0,paid:0,branch:null});
 }
 splitWardSections(plots,2);
 // The westernmost upright backs onto rock. Its ladder belongs on the
 // fuel-yard face, reachable from the friendly arch, not inside the cliff.
 const foot=plots.find(p=>p.ruinSection&&p.x===266&&p.z===136);foot.wallWalk=[[266,136,0,1]];
 return plots;
}
export function syncEmberVault(a,T,vision){
 const sitePlots=landmarkPlots(a.game,a.map,'P07');
 const g=a.game;if(!a.terrain||!g.emberVault)return;
 let root=a.terrain.userData.emberVault;const enabled=landmarkInSight(a.map,'P07',vision);if(!enabled&&!root)return;
 if(!root){root=new T.Group();a.terrain.userData.emberVault=root;a.terrain.add(root);const m=a.map,H=(x,z)=>m.groundY(x,z);
 const mat=c=>new T.MeshStandardMaterial({color:c,roughness:.88}),red=mat(0x975941),slate=mat(0x454343),coal=mat(0x292827),bone=mat(0xc0ac8d),ash=mat(0x948774),iron=mat(0x525a5c),tile=mat(0xb17d59),fire=new T.MeshStandardMaterial({color:0xe8963b,emissive:0xe56221,emissiveIntensity:1.1});
 function cluster(x,z,tag=null){const n=new T.Group();n.userData.at=[x,z];n.userData.name=tag;root.add(n);return n;}
 function mesh(n,geo,m,x,y,z){const b=new T.Mesh(geo,m);b.position.set(x,y,z);b.castShadow=true;b.receiveShadow=true;n.add(b);return b;}
 function box(n,m,x,y,z,w,h,d){return mesh(n,new T.BoxGeometry(w,h,d),m,x,y,z);}
 function cylinder(n,m,x,y,z,r,R,h,N=8){return mesh(n,new T.CylinderGeometry(r,R,h,N),m,x,y,z);}
 function brace(n,m,p,q,w){const A=new T.Vector3(...p),B=new T.Vector3(...q),v=B.clone().sub(A),mid=A.clone().lerp(B,.5);const b=box(n,m,mid.x,mid.y,mid.z,w,v.length(),w);b.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());}
 for(const p of emberPlots([]).filter(p=>p.ruinSection)){const s=cluster(p.cx,p.cz,p.name),axis=p.wardTiles[0][1]===p.wardTiles[1][1];for(const [x,z]of p.tiles){
 for(let j=0;j<3;j++){const q=(j-1)*.30,y=H(x+.5,z+.5),h=p.gate?[.60,.18,.55][j]:[.71,1.22,.84][(p.id+j)%3];
 box(s,j===1?slate:red,x+.5+(axis?q:0),y+h/2,z+.5+(axis?0:q),axis?.32:.77,h,axis?.77:.32);}}}
 // An underground vault presents two shadowed firing mouths toward the yard.
 // Shell ribs are radially laid firebrick; black recesses deliberately sit
 // behind them, so a dark oven cannot be mistaken for a navigable passage.
 const X=280.2,Z=138.35,y=H(X,Z),kiln=cluster(X,Z);const turn=.26;
 function place(x,h,z){return [X+x*Math.cos(turn)+z*Math.sin(turn),y+h,Z-x*Math.sin(turn)+z*Math.cos(turn)];}
 function brick(m,x,h,z,w,d,b,angle=0){const p=place(x,h,z),o=box(kiln,m,...p,w,d,b);o.rotation.order='YXZ';o.rotation.y=turn;o.rotation.z=angle;return o;}
 brick(slate,0,.17,0,6.8,.63,3.78);brick(red,0,1.24,.20,5.96,2.30,2.84);
 for(const [off,r]of [[-1.48,1.16],[1.35,.94]]){
 const deep=brick(coal,off,.96,-1.33,2*r,1.75,.15);brick(slate,off,.24,-1.63,2*r+.54,.21,.91);
 for(let j=0;j<=8;j++){const theta=Math.PI*j/8;
 brick(j===4?bone:j%3===0?tile:red,off+r*Math.cos(theta),1.08+r*Math.sin(theta),-1.61,.43,.60,.61,theta-Math.PI/2);}
 for(const side of [-1,1])brick(tile,off+side*r,.59,-1.61,.42,.94,.62);
 for(let j=0;j<4;j++)brick(iron,off-.61+j*.4,.98,-1.55,.09,1.34,.10);
 const coals=brick(fire,off,.64,-1.48,r*1.48,.32,.14);coals.userData.emberGlow=true;
 }
 for(const [xo,zo,height]of [[-1.4,.52,5.5],[1,.69,3.83]]){
 const [x,Y,z]=place(xo,0,zo);cylinder(kiln,red,x,Y+2.5,z,1.43,1.85,1.7);
 cylinder(kiln,slate,x,Y+3.0,z,1.03,1.18,.38);const shaft=cylinder(kiln,height>4?red:slate,x,Y+3.12+height/2,z,.64,.98,height);
 if(height<4){shaft.rotation.z=.09;const crack=box(kiln,coal,x+.21,Y+4.52,z-.76,.13,1.55,.10);crack.rotation.z=-.27;}
 // Firebrick ribs and a sagging inspection ladder give the stacks scale.
 for(const side of [-1,1])brace(kiln,iron,[x+side*.27,Y+2.41,z-.91],[x+side*.28-.13,Y+height+1.89,z-.70],.075);
 for(let j=0;j<height+1;j++)box(kiln,iron,x-.08,Y+2.74+j*.70,z-.85,.63,.07,.10);
 for(let j=0;j<3;j++)cylinder(kiln,iron,x,Y+3.27+j*height*.36,z,.98-j*.10,1-j*.10,.17);
 cylinder(kiln,coal,x,Y+3.15+height,z,.53,.53,.06);
 for(let j=0;j<6;j++){if(j===1||j===2&&height<4)continue;const t=j*Math.PI/3,cap=box(kiln,tile,x+.56*Math.cos(t),Y+3.19+height,z+.56*Math.sin(t),.38,.28,.28);cap.rotation.y=-t;}
 }
 // A collapsed crown lies on the apron. The short chimney has not
 // mysteriously recovered just because the city was claimed.
 const debris=cluster(277.6,137.35);
 for(let j=0;j<5;j++){let x=277.8+j*.44,z=137.5+.28*Math.sin(j*1.5),k=box(debris,j%3?red:slate,x,H(x,z)+.15,z,.52,.31,.41);k.rotation.set(.08*j,j*.42,.15*j);}
 // The original divided ash hopper still bridges the chambers. The
 // repaired fuel yard raises a hot blast pipe and the burner's saffron flag.
 brace(kiln,iron,place(-1.85,2.60,-1.58),place(-1.85,3.58,-1.60),.17);
 brace(kiln,iron,place(1.72,2.60,-1.58),place(1.72,3.29,-1.60),.17);
 brace(kiln,slate,place(-1.85,3.58,-1.60),place(1.72,3.29,-1.60),.24);
 const staff=brick(iron,-2.54,4.65,-.78,.12,2.75,.12);staff.userData.emberGlow=true;
 const banner=brick(tile,-2.02,5.61,-.78,.94,.55,.08,-.07);banner.userData.emberGlow=true;
 // Three tablet stacks survive on the uphill lip. The last stack still
 // carries a piece of the iron strap that once held the rows together.
 for(let i=0;i<3;i++){const x=277.2+i*.68,z=137.25+.17*i,n=cluster(x,z),h=H(x,z);
 for(let j=0;j<3+i%2;j++){const b=box(n,j%2?bone:tile,x,h+j*.15+.13,z,.66,.13,1.05);b.rotation.y=.17*i-.14;}
 if(i===2)brace(n,iron,[x-.20,h+.46,z-.52],[x-.20,h+.47,z+.52],.06);}
 // Ground-conforming soot lanes and refractory paving run from the kiln
 // to the kiln lock, fork to the fuel shed, and turn up to the archive.
 function lane(points,width){for(let j=1;j<points.length;j++){const [x,z]=points[j-1],[X,Z]=points[j],dx=X-x,dz=Z-z,L=Math.hypot(dx,dz),N=Math.ceil(L/.84),sx=dz/L,sz=-dx/L;
 for(let k=0;k<N;k++){const t=k/N,px=x+t*dx,pz=z+t*dz;if(!m.isWalkable(px|0,pz|0))continue;const n=cluster(px,pz),verts=[],colors=[];
 for(let row=0;row<3;row++){if(row!==1&&(k+row+2*j)%9===2)continue;const w=width*(row/3-.5),W=w+width/3-.045,c=new T.Color((j+k+row)%4?0x8d7162:0xa2876c);
 for(const [u,v]of [[.02,w],[.97,W],[.97,w],[.02,w],[.02,W],[.97,W]]){const xx=px+dx*u/N+sx*v,zz=pz+dz*u/N+sz*v;verts.push(xx,H(xx,zz)+.105,zz);colors.push(c.r,c.g,c.b);}}
 const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(verts,3));geom.setAttribute('color',new T.Float32BufferAttribute(colors,3));geom.computeVertexNormals();
 if(!root.userData.rutek)root.userData.rutek=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});n.add(new T.Mesh(geom,root.userData.rutek));
 }}}
 lane([[277,135.5],[274.1,134.0],[270.5,134.4],[270.65,137.5],[269.3,140.7],[269.9,145.2],[270.1,148.4]],2.35);
 lane([[270.5,134.4],[268.8,132.6],[265.5,130.5],[261.2,129.3],[259.7,125.7]],1.45);
 lane([[274.1,134],[278,132.5],[283,132.0],[288.5,131.6],[291.9,130.8]],1.36);
 const yard=cluster(268,148);for(let k=0;k<3;k++){const x=267.7+k*.70,z=147.8+.12*k,Y=H(x,z);
 const log=cylinder(yard,coal,x,Y+.39,z,.26,.29,2.1);log.rotation.x=Math.PI/2;box(yard,iron,x,Y+.63,z-.43,.05,.09,.19);}
 }
 root.visible=enabled;if(!enabled)return;const fueled=sitePlots.some(p=>p.emberFuel&&p.tier);
 for(const n of root.children){const [x,z]=n.userData.at,p=n.userData.name&&sitePlots.find(p=>p.name===n.userData.name);n.userData.plotId=p?.id;n.visible=(!p?.tier||p.ruined)&&vision.some(v=>Math.hypot(v.x-x,v.z-z)<v.radius);if(n.children.length>30)for(const part of n.children)if(part.userData.emberGlow)part.visible=fueled;}
}
