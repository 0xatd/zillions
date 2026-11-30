import {landmarkInSight,landmarkPlots} from './castle-landmark-sight.js';
// P26: original Letterwing mail station, never a reconstruction of CCD architecture.
import {TILE} from './config.js';
const row=(x,z,n)=>Array.from({length:n},(_,i)=>[x+i,z]);
const col=(x,z,n)=>Array.from({length:n},(_,i)=>[x,z+i]);
const wards=[
 ['Windbreak Gate',1,0,[['Pine · roots',row(282,179,4).concat(col(285,180,2))],['Windbreak Gate',col(285,182,2)],['Pine · elbow',row(285,184,6)],['Pine · hook',col(290,185,3)]]],
 ['Launch Gate',0,1,[['Strip · left socket',row(296,176,2)],['Launch Gate',row(298,176,2)],['Strip · right socket',row(300,176,2).concat(row(301,177,5))],['Strip · wheel curb',row(305,178,4)],['Strip · far stop',row(309,178,4).concat(col(312,179,2))]]],
 ['Apron Gate',0,-1,[['Apron · southern sill',row(296,190,3)],['Apron Gate',row(299,190,2)],['Apron · flap rail',row(301,190,5)],['Apron · wind anchor',row(306,190,5)]]]
];
export function wingWorks(plots){let id=Math.max(0,...plots.map(p=>p.id))+1;
const guns=[['Windbreak Bastion',288,180,'Windbreak Gate'],['Launch Bastion',298,179,'Launch Gate'],['Apron Bastion',299,186,'Apron Gate'],['Runner Watch',283,192,'south mine']];
for(const [i,p]of plots.filter(v=>v.kind==='tower').entries()){const [name,x,z,serves]=guns[i];Object.assign(p,{name,x,z,serves,cx:x+1,cz:z+1,wingGun:i<3,wingOutpost:i===3});}
for(const [g,dx,dz,parts]of wards){const gate=parts.find(p=>p[0]===g)[1][0],ext=parts.flatMap(p=>p[1]);for(const [name,tiles]of parts){const [x,z]=tiles[tiles.length>>1],entry=name===g;plots.push({id:id++,kind:'wall',role:'rampart',ruinSection:true,clickRebuild:true,name,x,z,size:1,cx:x+.5,cz:z+.5,anchor:[x,z],tiles,gate:entry?gate:null,arch:entry?tiles:[],wardGate:gate,wardTiles:ext,wallWalk:entry?[]:tiles.map(([a,b])=>[a,b,dx,dz]),tier:0,paid:0,branch:null});}}return plots;}
// Both routes join the same two aprons and remain walkable after every lot is built.
export const WING_ROUTES={
 runner:[[286.25,182.8],[289.75,182.95],[291.45,183.35],[293.48,184.6],[295.57,184.66],[297.75,184.6],[301.15,184.55],[304.24,184.58],[307.45,184.55]],
 freight:[[286.25,182.8],[286.9,180.3],[289.15,178.3],[292.4,177.85],[295.05,177.65],[297.55,177.95],[299.95,178.08],[301.25,179.25],[303.28,180.05],[305.45,180.85],[307.27,182.03],[307.45,184.55]]
};
export function gradeWing(m){if(m.size!==384)return;m.wingField=new Uint8Array(m.size*m.size);m.wingWear=new Uint8Array(m.size*m.size);
for(let z=159;z<=205;z++)for(let x=271;x<=321;x++){const k=m.idx(x,z),fade=Math.max(0,Math.min(1,(x-271)/6,(321-x)/6,(z-159)/6,(205-z)/6));if(!fade||m.tiles[k]===TILE.WATER)continue;
const u=x-295,v=z-182,track=v-.47*u-.6,axis=Math.exp(-track*track/7-u*u/190),lips=Math.exp(-((Math.abs(track)-3.0)**2)/2-u*u/170),rise=Math.exp(-((x-300)**2/84+(z-173)**2/72)),dip=Math.exp(-((x-286)**2/48+(z-177)**2/42));
m.ledgeH[k]+=fade*(1.25+3.9*rise+1.6*lips-1.3*axis-1.1*dip);
// The mail wagons switch up a northern freight ramp to a tiered loading
// bench. The runner uses the low western trench and a flight of shallow steps.
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);},
 ap=smooth((x-297)/9)*smooth((318-x)/7)*smooth((z-174)/7)*smooth((193-z)/6),
 quay=smooth((x-302)/3.3)*smooth((317-x)/5)*smooth((z-178)/3)*smooth((190-z)/3.6);
m.ledgeH[k]+=fade*(2.65*ap+2.25*quay+1.05*Math.exp(-((z-178.5)**2)/5-((x-293)**2)/54));
if(m.tiles[k]===TILE.FOREST&&x>=309&&x<=315&&z>=181&&z<=189){m.tiles[k]=TILE.MOUNTAIN;m.ledgeH[k]+=.45;}
if(m.isWalkable(x,z))m.ledgeH[k]=Math.max(.51,m.ledgeH[k]);
if(m.tiles[k]===TILE.FOREST&&x>=280&&x<=294&&z>=171&&z<=177 && Math.abs(z-175-.22*(x-287))<2.7){m.tiles[k]=TILE.MOUNTAIN;m.ledgeH[k]+=.85;}
m.wingField[k]=255*fade;m.wingWear[k]=255*fade*axis;}}
export function syncWing(a,T,vision){
 const sitePlots=landmarkPlots(a.game,a.map,'P26');if(!a.game.letterwing||!a.terrain)return;const show=landmarkInSight(a.map,'P26',vision);let root=a.terrain.userData.letterwing;if(!root&&!show)return;
 if(!root){root=new T.Group();a.terrain.add(root);a.terrain.userData.letterwing=root;const m=a.map,Y=(x,z)=>m.groundY(x,z),mat=h=>new T.MeshStandardMaterial({color:h,roughness:.93,side:T.DoubleSide}),chalk=mat(0xcec3a7),sand=mat(0xb2a38e),shale=mat(0x777873),black=mat(0x464842),rust=mat(0x986948),oak=mat(0x725d49),green=mat(0x718383);
 const patch=(x,z)=>{const g=new T.Group();root.add(g);g.userData.at=[x,z];return g;},mesh=(g,geo,ma,x,y,z)=>{const b=new T.Mesh(geo,ma);b.position.set(x,y,z);b.castShadow=b.receiveShadow=true;g.add(b);if(g.userData.cell!=null){b.userData.cell=g.userData.cell;b.userData.pick=b.raycast;}return b;},
 box=(g,x,y,z,w,h,d,ma,yaw=0)=>{const b=mesh(g,new T.BoxGeometry(w,h,d),ma,x,y,z);b.rotation.y=yaw;return b;},
 rod=(g,A,B,r,R,ma,n=7)=>{const a=new T.Vector3(...A),b=new T.Vector3(...B),v=b.clone().sub(a),o=mesh(g,new T.CylinderGeometry(R,r,v.length(),n),ma,0,0,0);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());o.position.copy(a.lerp(b,.5));return o;};

 // Torn, banked sailplane: main wing and shoulder spar are embedded in the
 // forest impact shelf. Hollow cockpit and broken port wing interrupt the foil.
 const wreck=patch(288.9,175.4),H=Y(288.9,175.4)+1.0,red=mat(0xbf4737),ivory=mat(0xe3d3a6),blue=mat(0x456476),cable=mat(0x3f4243);
 const P=(x,h,z)=>[288.9+x,H+h+.26*x,175.4+z+.20*x];
 function sail(poly,ma){const arr=[];for(let i=1;i<poly.length-1;i++)arr.push(...P(...poly[0]),...P(...poly[i]),...P(...poly[i+1]));const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(arr,3));geo.computeVertexNormals();mesh(wreck,geo,ma,0,0,0);}
 const beam=(u,v,r,R,ma)=>rod(wreck,P(...u),P(...v),r,R,ma,7);
 for(const [a,b,ch,tip,paint]of [[-1.1,-2.7,2.25,1.40,ivory],[.56,3.2,2.8,2.1,ivory],[3.2,4.1,2.1,1.84,red],[4.1,6.3,1.84,1.20,ivory],[6.3,7.15,1.2,.55,red]]){
 const back=u=>.75+u*.065,h=u=>.57+.075*Math.abs(u);sail([[a,h(a),back(a)],[b,h(b),back(b)],[b,h(b)+.13,back(b)-tip],[a,h(a)+.13,back(a)-ch]],paint);beam([a,h(a),back(a)],[b,h(b),back(b)],.11,.075,cable);}
 beam([-.7,.52,.64],[-3.72,.46,.93],.12,.055,oak);beam([-.71,.58,-1.27],[-2.99,.18,-.72],.085,.048,oak);
 beam([0,.38,-3.10],[0,.66,2.61],.23,.49,ivory);beam([0,.40,.12],[0,.26,3.78],.38,.20,red);
 const cabin=mesh(wreck,new T.SphereGeometry(1,8,5),blue,...P(0,.77,.08));cabin.scale.set(.53,.52,1.02);
 sail([[-1.54,.55,-2.54],[1.45,.55,-2.54],[1.05,.52,-3.30],[-1.2,.52,-3.36]],red);
 sail([[0,.55,-2.22],[0,1.63,-3.14],[0,1.68,-3.60],[0,.40,-3.35]],ivory);
 for(const [u,v]of [[.4,3.4],[-.32,-2.04]])beam([0,-.18,.28],[v,.66,-.6],.051,.052,cable);
 // A snapped landing-direction mast with three cloth bands at the high threshold.
 {const x=302.2,z=175.9,p=patch(x,z),h=Y(x,z);rod(p,[x,h,z],[x+.21,h+2.8,z],.13,.078,oak);
 for(let i=0;i<4;i++)rod(p,[x+.21+i*.34,h+2.73-i*.073,z+i*.13],[x+.55+i*.34,h+2.66-i*.073,z+.13+i*.13],.32-.049*i,.27-.049*i,i%2?ivory:red);}
 const ground=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
 function bed(points,width,colors){const prof=[-1,-.83,-.61,0,.61,.83,1],dirs=points.map((q,i)=>{const A=points[Math.max(i-1,0)],B=points[Math.min(i+1,points.length-1)],dx=B[0]-A[0],dz=B[1]-A[1],L=Math.hypot(dx,dz);return [dz/L,-dx/L];});let dist=0;
 for(let i=1;i<points.length;i++){const [x,z]=points[i-1],[u,v]=points[i],l=Math.hypot(u-x,v-z),n=Math.ceil(l*2.6),vs=[],cc=[],p=patch((x+u)/2,(z+v)/2);for(let j=0;j<n;j++)for(let q=0;q<6;q++)for(const [dt,dk]of [[0,0],[1,0],[0,1],[0,1],[1,0],[1,1]]){const f=(j+dt)/n,k=q+dk,w=prof[k]*width*(1+.09*Math.sin(dist+l*f+k*.13)),cx=x+(u-x)*f+w*(dirs[i-1][0]*(1-f)+dirs[i][0]*f),cz=z+(v-z)*f+w*(dirs[i-1][1]*(1-f)+dirs[i][1]*f);vs.push(cx,Y(cx,cz)+.055,cz);const c=new T.Color(colors[k]).multiplyScalar(.94+.06*Math.sin(cx*1.6+cz*.8));cc.push(...c.toArray(),(k===0||k===6)?.06:.94);}const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vs,3));geo.setAttribute('color',new T.Float32BufferAttribute(cc,4));geo.computeVertexNormals();mesh(p,geo,ground,0,0,0);dist+=l;}}

 // Swept diagonal skid with exposed ribs, and the narrower red-earth mine
 // courier trail. The dispatch gates meet the threshold/road rather than
 // forming another square around the keep.

 // Courtyard is a cart turning court, not a landing strip through the town.
 // Retain the impact scar only on the short final leg into the western pines.
 bed([[283.1,176.6],[285.7,177.6],[288.2,179.3],[291.2,180.0]],.52,[0x85765a,0x635846,0x9d8568,0x8a785f,0xa89574,0x655644,0x817255]);
 bed(WING_ROUTES.freight,1.22,[0x796652,0x644e3e,0xb19b76,0x948a72,0xac9572,0x6e5946,0x786957]);
 bed(WING_ROUTES.runner,.47,[0x625c50,0x847964,0x9d9075,0x978d78,0xa29479,0x7f715d,0x716654]);
 bed([[300.05,185],[300.05,190.6],[297.6,192.4],[294.2,192.2],[291.2,192.5],[289.0,191.5]],.60,[0x805d4b,0x946d52,0xa6805b,0x987450,0xaf8764,0x986c51,0x7c6451]);
 // A fan of broad setts on the graded east loading quay. These are ground
 // tiles, not obstacles. Three separate ramps receive the sorting chutes.
 {for(let col=0;col<6;col++)for(let row=0;row<10;row++){
 const x=305.2+col*.73+.13*Math.sin(row*.66),z=180.65+row*.69+.12*(col%2),h=Y(x,z),p=patch(x,z),w=.70,d=.65;
 const coords=[];for(const [u,v]of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){const a=x+.5*w*u,b=z+.5*d*v;coords.push(a,Y(a,b)+.10,b);}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(coords,3));geo.computeVertexNormals();mesh(p,geo,(col+row)%6===0?shale:(col===0||row===0||row===9)?sand:chalk,0,0,0);}}
 for(let i=0;i<7;i++){const x=300.7+i*.56,z=184.55,p=patch(x,z);rod(p,[x,Y(x,z-.48)+.10,z-.48],[x+.07,Y(x+.07,z+.48)+.11,z+.48],.091,.098,sand,5);}
 // Sorters' hall embedded in the already-closed east shelf. Three numbered
 // roof bays drop sacks into independent ramps. Its front floor is behind
 // the stone quay; no wall, column or chute straddles a playable route.
 {const g=patch(307.5,184.1),iron=mat(0x4c6167),copper=mat(0x935c49),brass=mat(0xd1a367);
 for(let j=0;j<3;j++){const x=311.42+(j===1?-.42:0),z=181.8+j*2.32,h=Y(x,z),hh=[3.25,4.15,2.75][j],sz=1.86;
 box(g,x+.67,h+.68,z,2.78,1.74,2.13,shale);
 box(g,x+1.13,h+hh*.59,z,1.70,hh,2.08,j%2?copper:rust);
 box(g,x-.23,h+hh*.62,z,.53,hh*.72,2.10,copper);
 for(const side of [-1,1])box(g,x-.64,h+hh*.46,z+side*.86,.39,hh*.91,.27,shale);
 box(g,x-.49,h+hh*.40,z,.49,hh*.38,1.37,black);
 const roof=box(g,x-.23,h+hh+.42,z,1.77,.19,sz+.38,iron);roof.rotation.z=.44;
 const rear=box(g,x+1.28,h+hh+.42,z,1.61,.17,sz+.38,copper);rear.rotation.z=-.44;
 rod(g,[x+.53,h+hh+.75,z-1.15],[x+.53,h+hh+.75,z+1.14],.084,.084,brass);
 // The roof of the dispatch branch lost two panels; postal spar and 
 // pale envelope flap run on the camera-facing roof, not only end-on.
 for(const v of [-.97,0,.98])rod(g,[x-1.06,h+hh+.08,z+v],[x+.52,h+hh+.79,z+v],.052,.050,brass);
 if(j===1){const pp=(q,v)=>[x+q,h+hh+.17+(q+1.03)*.45,z+v];
 for(const [A,B]of [[[-.91,-.76],[.38,-.76]],[[.38,-.76],[.38,.76]],[[.38,.76],[-.91,.76]],[[-.91,.76],[-.91,-.76]],[[-.91,-.76],[-.27,0]],[[-.27,0],[-.91,.76]]])rod(g,pp(...A),pp(...B),.074,.074,ivory);}

 // Each chute has an open channel and two side cheeks, sloping from a
 // dark pigeonhole toward a stone sorting pad.
 const ramp=box(g,x-1.08,h+.85,z,1.33,.17,.93,brass);ramp.rotation.z=.38;
 for(const v of [-.47,.47]){const q=box(g,x-1.08,h+.97,z+v,1.34,.25,.085,iron);q.rotation.z=.38;}

 for(let k=0;k<j+1;k++)box(g,x-.79,h+hh*.85,z+(k-j/2)*.30,.08,.29,.13,ivory);
 }
 // Large porcelain enamel envelope sign, visible from the founding camera.
 const x=311.35,z=187.67,h=Y(x,z)+2.35;
 rod(g,[x-1.45,h-2.1,z],[x-1.45,h+1.40,z],.14,.12,iron);rod(g,[x+1.45,h-1.8,z],[x+1.45,h+1.40,z],.15,.12,iron);
 box(g,x,h+.73,z,3.60,1.74,.20,copper);box(g,x,h+.74,z+.14,3.33,1.49,.13,ivory);
 rod(g,[x-1.55,h+1.38,z+.24],[x,h+.51,z+.24],.09,.09,copper);rod(g,[x,h+.51,z+.24],[x+1.55,h+1.38,z+.24],.09,.09,copper);
 for(const side of [-1,1])rod(g,[x+side*.63,h+.79,z+.23],[x+side*1.52,h+.12,z+.24],.05,.05,copper);
 }
 // The detached wingtip lies upside down at the far end of the skid with
 // its broken spars showing. Scored ground veers into the first wreck, not
 // to the keep. Fabric fragments diminish downwind from the severed joint.
 {const x=286.45,z=177.0,h=Y(x,z),g=patch(x,z),A=[x-1.9,h+.19,z-.25],B=[x+1.3,h+.52,z+.54],C=[x+.24,h+.70,z-.83],D=[x-1.72,h+.22,z-.77],v=[...A,...B,...C,...A,...C,...D],geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.computeVertexNormals();mesh(g,geo,red,0,0,0);rod(g,D,C,.07,.055,cable);rod(g,B,[x+1.72,h+.54,z+.58],.071,.042,oak);}
 for(let i=0;i<8;i++){const x=286.4+i*.59,z=178.4+i*.28+.64*Math.sin(i*1.77),p=patch(x,z),h=Y(x,z);const b=box(p,x,h+.13,z,.46-.016*i,.11,.22,i%3?oak:red,-.63+.21*i);b.rotation.z=.12*Math.cos(i);}
 // Dashed threshold bars and runway number deliberately weathered; the 
 // rutted, curving mine service lane has no airfield paint.
 for(let i=0;i<5;i++){const x=298.05+i*.36,z=174.15,p=patch(x,z);box(p,x,Y(x,z)+.11,z,.19,.09,1.18-.12*(i%3),i===0?red:ivory,.05);}
 for(const p of wingWorks([]).filter(v=>v.ruinSection)){const S=patch(p.cx,p.cz);S.userData.name=p.name;const vert=p.wardGate[0]===285;for(const [j,[x,z]]of p.tiles.entries()){
 S.userData.cell=m.idx(x,z);const cx=x+.5,cz=z+.5,h=Y(cx,cz),a=vert?Math.PI/2:0;box(S,cx,h+.10,cz,.98,.20,.64,black,a);if(p.gate){const off=j?.24:-.24;box(S,cx+(!vert?off:0),h+.44,cz+(vert?off:0),.27,.84,.54,chalk,a);continue;}
 const b=box(S,cx,h+.36,cz,.83,.53+.19*Math.sin(x+z),.46,j%3===0?shale:oak,a);b.rotation.z=.22*Math.cos(x+z);if(j===0)box(S,cx,h+.65,cz,.66,.16,.37,chalk,a);
 // Abandoned sorting racks become the new wall: cubby holes, bent
 // uprights and sloping awning in groups separated by ruined shutter gaps.
 if(!vert&&!p.gate&&j<3&&(p.name.startsWith('Strip')||p.name.startsWith('Apron'))){
 const top=.98+(p.name.includes('flap')?.38:0);box(S,cx,h+.56,cz-.16,.87,.83,.24,rust);
 for(const q of [-.35,0,.35])box(S,cx+q,h+.60,cz+.02,.065,.65,.27,j%2?oak:black);
 for(const q of [.36,.59,.85])box(S,cx,h+q,cz+.05,.84,.075,.35,sand);
 if(j!==1){const roof=box(S,cx,h+top,cz-.08,.96,.12,.70,blue);roof.rotation.x=-.16;}
 }}}
 }
 root.visible=show;if(!show)return;for(const p of root.children){const at=p.userData.at,b=p.userData.name&&sitePlots.find(v=>v.name===p.userData.name);p.userData.plotId=b?.id;p.visible=(!b?.tier||b.ruined)&&!(p.userData.depleted&&sitePlots.some(t=>t.kind==='mine'&&t.tier))&&vision.some(s=>Math.hypot(s.x-at[0],s.z-at[1])<s.radius);if(p.visible&&b?.ruined)for(const c of p.children){c.visible=!a.game.occ[c.userData.cell];c.raycast=c.visible?c.userData.pick:()=>{};}}
}
