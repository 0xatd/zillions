import {landmarkInSight,landmarkPlots} from './castle-landmark-sight.js';
// P23: A traveling puppet company lowered its giant's mask onto this shelf.
// During the evacuation the rope crews turned a parade rig into a cargo lift.
import {TILE} from './config.js';
export const giantStory='The showboat crew cut the Painted Giant from its strings and used the rig to lift evacuees aboard. Its painted face still watches the old rope mills.';
const parts=[],gates=[[331,343],[324,352],[337,357]];
for(const [i,coords] of [[[322,343],[342,343]],[[324,350],[324,354],[327,354]],[[328,354],[328,357],[343,357]]].entries()){const tiles=[coords[0]];for(const [X,Z]of coords.slice(1)){let[x,z]=tiles.at(-1);while(x!==X||z!==Z){x+=Math.sign(X-x);z+=Math.sign(Z-z);tiles.push([x,z]);}}
 const gi=tiles.findIndex(t=>String(t)===String(gates[i]));for(let j=0;j<tiles.length;){const s=j,gate=j===gi;j++;if(!gate){const d=tiles[j]&&[tiles[j][0]-tiles[s][0],tiles[j][1]-tiles[s][1]];while(j<tiles.length&&j!==gi&&j-s<3&&tiles[j][0]-tiles[j-1][0]===d[0]&&tiles[j][1]-tiles[j-1][1]===d[1])j++;}
 parts.push({name:['Parade','Winch','Rope'][i]+(gate?' gate':' sill '+(s+1)),w:i,gate:gate?gates[i]:null,wardGate:gates[i],wardTiles:tiles.slice(Math.max(0,gi-4),gi+5),tiles:tiles.slice(s,j)});}}
export function giantPlots(m,ps){for(const[id,x,z]of [[5,329,345],[12,335,345],[8,325,350],[18,337,353]]){const p=ps.find(a=>a.id===id&&a.kind==='tower');if(p)Object.assign(p,{x,z,cx:x+1,cz:z+1});}
 let id=1+Math.max(0,...ps.map(p=>p.id));for(const a of parts){const tiles=a.tiles.filter(([x,z])=>m.isWalkable(x,z));if(!tiles.length)continue;const [x,z]=tiles[tiles.length>>1],d=a.w===0?[0,1]:a.w===1?[1,0]:[0,-1];ps.push({...a,tiles,id:id++,kind:'wall',role:'rampart',ruinSection:true,clickRebuild:true,anchor:[x,z],x,z,cx:x+.5,cz:z+.5,size:1,arch:a.gate?tiles:[],wallWalk:a.gate?[]:tiles.filter(([x,z])=>m.isWalkable(x+d[0],z+d[1])).map(([x,z])=>[x,z,...d]),tier:0,paid:0,branch:null});}return ps;}
const roads=[[[331.2,338.4],[331.6,343.5],[332.6,345.3],[335.6,346],[337.1,347.2],[337.4,350.4],[336.7,353.2],[337.2,355],[337.5,357.5],[337.4,360.7]],[[337.2,350.3],[335.6,352.1],[332.4,352.8],[330.0,351.6],[327.5,351.15],[324.5,352.45],[322.6,354.3],[320.8,358.4]]];
function dist(x,z){let best=1e4;for(const l of roads)for(let i=1;i<l.length;i++){const[a,b]=l[i-1],[c,d]=l[i],u=c-a,v=d-b,t=Math.min(1,Math.max(0,((x-a)*u+(z-b)*v)/(u*u+v*v)));best=Math.min(best,(x-a-t*u)**2+(z-b-t*v)**2);}return best;}
export function gradeGiant(m){m.paintedGiant=true;for(let z=327;z<=366;z++)for(let x=311;x<=352;x++){const k=m.idx(x,z);if(m.tiles[k]===TILE.WATER)continue;const f=Math.max(0,Math.min(1,(x-311)/5,(352-x)/6,(z-327)/5,(366-z)/6)),D=((x-342.5)/6.4)**2+((z-345)/8.4)**2,bench=Math.exp(-((x-326)**2/47+(z-350)**2/19)),cut=dist(x,z);
 m.ledgeH[k]+=f*(3.7*Math.exp(-D)+1.81*bench+1.1*Math.exp(-((z-343.4)**2/4+(x-333)**2/52))-.60*Math.exp(-cut/4));
 if(m.tiles[k]===TILE.FOREST&&((x>=341&&x<=349&&z>=342&&z<=355)||(x>=316&&x<=324&&z>=344&&z<=350)||(x>=325&&x<=330&&z>=352&&z<=354))){m.tiles[k]=TILE.MOUNTAIN;m.ledgeH[k]+=.77;}}}
export function giantWear(x,z,old){if(x<314||x>347||z<331||z>365)return old;return Math.max(old,.80*Math.exp(-dist(x+.5,z+.5)/3.4));}
export function syncGiant(a,T,v){
 const sitePlots=landmarkPlots(a.game,a.map,'P23');const g=a.game;if(!a.terrain||!g.paintedGiant)return;let root=a.terrain.userData.paintedGiant;const show=landmarkInSight(a.map,'P23',v);if(!show||!v.some(s=>Math.abs(s.x-333)<s.radius+20&&Math.abs(s.z-347)<s.radius+22)){if(root)root.visible=false;return;}
 if(!root){root=new T.Group();a.terrain.userData.paintedGiant=root;a.terrain.add(root);const mat=c=>new T.MeshStandardMaterial({color:c,roughness:.86,side:T.DoubleSide}),red=mat(0xb74c39),bone=mat(0xe1c595),blue=mat(0x526e79),iron=mat(0x404748),wood=mat(0x95704a),gold=mat(0xc49453),chalk=mat(0xc7ac81),dark=mat(0x353c3a);
 const H=(x,z)=>a.map.groundY(x,z),G=(x,z,name)=>{const q=new T.Group();root.add(q);q.position.set(x,H(x,z),z);q.userData.name=name;q.userData.at=[x,z];return q;};
 const mesh=(q,geo,x,y,z,m)=>{const b=new T.Mesh(geo,m);b.position.set(x,y,z);q.add(b);b.castShadow=b.receiveShadow=true;return b;};
 const box=(q,x,y,z,w,h,d,m)=>mesh(q,new T.BoxGeometry(w,h,d),x,y,z,m);
 function rod(q,A,B,r,R,m){const a=new T.Vector3(...A),b=new T.Vector3(...B),d=b.clone().sub(a),pt=a.lerp(b,.5),n=mesh(q,new T.CylinderGeometry(R,r,d.length(),8),pt.x,pt.y,pt.z,m);n.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return n;}
 for(const p of giantPlots(a.map,[])){const q=G(p.cx,p.cz,p.name);for(const [i,[x,z]]of p.tiles.entries()){const A=x+.5-q.position.x,B=z+.5-q.position.z,Y=H(x+.5,z+.5)-q.position.y,h=p.gate?.30:.48+(i%2)*.22;box(q,A,Y+h/2,B,.90,h,.75,wood);box(q,A,Y+h+.07,B,.86,.15,.64,bone);if(!i){const n=box(q,A+.29,Y+h+.34,B,.20,.68,.47,p.gate?red:blue);n.rotation.z=.08;}}}
 // Beached theatrical scow. The mask, derrick, deck house, winch and
 // striped paddle sit on one continuous hull, partly grounded on the shoal.
 const boat=G(345.75,346.6);boat.position.y=.10;
 const frames=[[-6.1,.12],[-5.2,1.31],[-3.9,1.95],[2.8,2.00],[4.1,1.61],[5.9,.14]];
 const skin=(strip,m)=>{const pts=[],ids=[];for(let i=0;i<frames.length;i++){const [z,w]=frames[i];for(const [mul,h]of strip)pts.push(mul*w,h,z);if(i){const n=i*2;ids.push(n-2,n-1,n+1,n-2,n+1,n);}}const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.setIndex(ids);geo.computeVertexNormals();mesh(boat,geo,0,0,0,m);};
 for(const side of [-1,1]){skin([[side*.63,-.23],[side,.63]],wood);skin([[side,.62],[side,.97]],red);skin([[side,.96],[side,1.16]],bone);skin([[side,1.15],[0,1.16]],wood);}
 for(let i=0;i<12;i++){const z=-4.3+i*.72;box(boat,0,1.18,z,Math.min(3.65,4.4-Math.abs(z)*.26),.063,.09,iron);}
 const wheel=new T.Group();boat.add(wheel);wheel.position.set(2.0,1.14,.65);wheel.rotation.y=Math.PI/2;
 for(const z of [-.26,.26]){const rim=mesh(wheel,new T.TorusGeometry(1.44,.135,6,16),0,0,z,red);}
 for(let i=0;i<10;i++){const t=i*.628,dx=Math.cos(t),dy=Math.sin(t);rod(wheel,[0,0,.31],[dx*1.4,dy*1.4,.31],.07,.07,gold);box(wheel,dx*1.34,dy*1.34,0,.20,.52,.72,i%2?blue:bone).rotation.z=t;}
 for(const side of [-1,1]){box(boat,side*1.17,1.8,-3.7,.21,1.36,.22,blue);box(boat,side*1.17,1.8,-2.09,.21,1.36,.22,blue);}
 box(boat,0,2.54,-2.9,2.93,.22,2.37,bone);for(let i=0;i<5;i++)box(boat,(i-2)*.54,2.68,-2.9,.5,.10,2.26,i%2?red:blue);
 // Sagging hawser and timber gangplank physically join the rocks to the hull.
 const plank=G(342.8,348.6),aX=340.7,aZ=348.7,bX=344.3,bZ=348.5,n=7;
 for(let i=0;i<=n;i++){const t=i/n,X=aX+(bX-aX)*t,Z=aZ+(bZ-aZ)*t,y=H(aX,aZ)*(1-t)+1.33*t;box(plank,X-plank.position.x,y-plank.position.y+.07,Z-plank.position.z,.51,.14,.97,i%3?wood:chalk);}
 // Two massive carved cheeks and an open speaking mouth make the giant read
 // as a hollow painted wooden puppet. Eye openings are actual gaps, with
 // mechanical pivots/slats visible behind them. The brow cracks at its nose.
 const mask=G(345.1,346.6);mask.position.y=1.22;mask.rotation.y=-.36;mask.rotation.z=-.16;mask.rotation.x=-.37;
 const fac=(x,y,z,w,h,d,m)=>{const p=mesh(mask,new T.IcosahedronGeometry(1,0),x,y,z,m);p.scale.set(w,h,d);return p;};
 for(const s of [-1,1]){fac(s*1.42,2.32,.48,1.36,.92,.63,red);fac(s*1.71,3.22,.23,.73,1.40,.62,bone);
 const brow=box(mask,s*1.03,4.46,.41,1.94,.46,.77,bone);brow.rotation.z=s*.23;
 rod(mask,[s*1.73,4.20,.67],[s*.50,3.99,.85],.15,.12,dark);rod(mask,[s*.46,3.39,.91],[s*1.76,3.44,.61],.14,.11,blue);box(mask,s*1.06,3.76,-.16,.88,.68,.26,iron);
 fac(s*.99,3.75,.0,.24,.30,.21,gold);rod(mask,[s*2.14,2.40,.19],[s*1.24,.82,.61],.32,.28,bone);
 const stripe=box(mask,s*1.47,2.26,1.01,.65,.21,.13,bone);stripe.rotation.z=s*.15;
 rod(mask,[s*2.08,2.87,-.10],[s*2.51,3.04,.11],.31,.23,gold);
 }
 fac(0,3.31,.72,.61,1.20,1.06,red);fac(.06,2.93,1.28,.60,.46,.50,gold);
 fac(0,.83,.53,1.62,.54,.73,blue);rod(mask,[-1.10,1.41,.83],[.02,1.15,1.14],.15,.19,red);rod(mask,[.02,1.15,1.14],[1.41,1.72,.77],.19,.12,red);
 for(let i=-2;i<=2;i++){const t=i*.5,cap=box(mask,t,4.90-.06*Math.abs(i),.06,.48,1.00-.19*Math.abs(i),.89,i%2?red:blue);cap.rotation.z=t*.25;}
 // The cross-shaped marionette controller remains lodged above the old
 // freight apron. A snapped string hangs slack; three intact lines still
 // connect the yoke to the mask. No functioning tower granted on discovery.
 const gan=G(345.8,344.3);gan.position.y=1.22;for(const s of [-1,1]){rod(gan,[s*2.02,.23,-1.23],[s*1.15,6.34,-.76],.26,.18,wood);rod(gan,[s*1.43,.22,.84],[s*1.15,6.34,-.76],.22,.16,blue);}
 rod(gan,[-2.96,6.35,-.8],[2.91,6.35,-.8],.21,.22,gold);rod(gan,[.12,6.35,-3.12],[.12,6.35,1.4],.20,.18,wood);
 for(const [x,z,X,Z,Y]of [[-2.61,-.8,-2.96,1.08,2.73],[2.53,-.8,.06,2.17,3.15],[.12,-2.9,-1.88,-.16,4.91],[.12,1.40,-.23,1.77,2.83]])rod(gan,[x,6.26,z],[X,Y,Z],.043,.043,iron);
 // Articulated wooden hand from the same effigy is set by the mine pass.
 const hand=G(322.1,348.9);hand.rotation.y=-.43;box(hand,0,.43,0,1.57,.72,1.17,red);for(let i=0;i<4;i++){const A=(i-1.5)*.43,z=1.14+.32*Math.sin(i);rod(hand,[A,.43,.49],[A-.05,.55,z],.18,.16,bone);rod(hand,[A-.05,.55,z],[A-.09,.37,z+.51],.14,.11,bone);}rod(hand,[.64,.49,-.20],[1.26,.63,.41],.22,.15,bone);
 // Unequal red and blue canvas strips mark the theater sides. Short gaps
 // between faded flagstones leave the lower lanes usable as landing aprons.
 for(const [x,z,len,ang]of [[327.2,353.7,1.72,.25]]){const p=G(x,z);box(p,0,.51,0,len,1.02,1.13,wood);box(p,0,1.13,0,len+.12,.19,1.23,chalk);for(let j=0;j<4;j++){const b=box(p,(j-1.5)*len/4,.67,.58,len/4-.09,.63,.09,j%2?blue:red);b.rotation.z=ang*.3;}}
 // The troupe's old chalk fan was laid out for performances on the beach.
 // Give the space a deliberate front and side aisles, never a square plaza.
 // Inset slate wedges remain flush and do not prebuild a defensive structure.
 for(let band=0;band<3;band++)for(let j=0;j<15;j++){
 if((j===3&&band!==0)||(j===10&&band===0))continue;
 const r=3.18+band*1.03,ang=.27+j*.123,x=332.0+r*Math.cos(ang),z=347.8+r*Math.sin(ang);
 if(!a.map.isWalkable(x|0,z|0))continue;const q=G(x,z);let b=box(q,0,.058,0,r*.103,.10,.71,j%5===0?red:band===1?blue:chalk);b.rotation.y=-ang-Math.PI/2;
 }
 // Three old skid beams tell how the enormous hand was dragged from the
 // west winch. The ribs in the cliff face are exposed timbers, not gates.
 for(const [x,z,l,rot]of [[321.4,349.6,2.0,-.20],[322.45,349.4,1.9,-.20],[323.33,349.8,2.45,-.29],[326.6,353.5,1.66,-.10]]){
 const q=G(x,z),b=box(q,0,.20,0,.19,.36,l,wood);b.rotation.y=rot;}
 // Harbor pilings and sagging lines tie the foot of the puppet stage to the
 // western boardwalk; open-water decorations never become defense positions.
 for(const [x,z,ex,ez]of [[344.0,341.3,345.0,342.0],[343.8,351.0,345.1,349.3]]){
 const q=G(x,z);q.position.y=0;rod(q,[0,-.2,0],[0,1.98,0],.21,.17,wood);rod(q,[0,1.72,0],[(ex-x)*.5,1.21,(ez-z)*.5],.056,.056,iron);rod(q,[(ex-x)*.5,1.21,(ez-z)*.5],[ex-x,1.32,ez-z],.056,.056,iron);}
 for(const l of roads)for(let j=1;j<l.length;j++){const[x,z]=l[j-1],[X,Z]=l[j],dx=X-x,dz=Z-z,L=Math.hypot(dx,dz),nx=dz/L,nz=-dx/L,p=G((x+X)/2,(z+Z)/2),n=Math.ceil(L/.9);
 for(let i=0;i<n;i++){const t=(i+.5)/n,A=x+t*dx,B=z+t*dz;for(const sign of [-1,1]){const xx=A+nx*sign*.69,zz=B+nz*sign*.69;
 const b=box(p,xx-p.position.x,H(xx,zz)-p.position.y+.058,zz-p.position.z,.30,.105,.52,(i+j)%4===0?(j%2?red:blue):chalk);b.rotation.y=Math.atan2(dx,dz);}}
 }
 }
 root.visible=true;for(const q of root.children){const [x,z]=q.userData.at,p=q.userData.name&&sitePlots.find(p=>p.name===q.userData.name);q.userData.plotId=p?.id;q.visible=(!p?.tier||p.ruined)&&v.some(s=>Math.hypot(s.x-x,s.z-z)<s.radius);}
}
