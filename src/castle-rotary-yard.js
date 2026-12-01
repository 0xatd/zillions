import {landmarkInSight,landmarkPlots} from './castle-landmark-sight.js';
// P15 original Iron Rain story: the last rotary snowplow opened the evacuation
// route, then coasted into the cut. The rail crews never ran another shift.
import {TILE} from './config.js';
export const rotaryStory='The last plow cut a road for the evacuation train, then coasted into the rock. Beyond the freight doors its abandoned tie mills still stand.';
const N=[[204,236],[211,236],[211,237],[216,237],[216,236],[225,236],[225,237],[228,237],[229,237],[229,240],[230,240],[230,242],[231,242]];
const S=[[201,256],[209,256],[209,257],[216,257],[216,256],[224,256],[224,251],[232,251],[232,252],[236,252],[236,254],[240,254],[240,253],[242,253]];
const gates=[[218,236],[228,251]],pieces=[];
for(const [wi,corners] of [N,S].entries()){
 const tiles=[corners[0]];for(const dest of corners.slice(1)){let [x,z]=tiles.at(-1);while(x!==dest[0]||z!==dest[1]){x+=Math.sign(dest[0]-x);z+=Math.sign(dest[1]-z);tiles.push([x,z]);}}
 const gi=tiles.findIndex(([x,z])=>x===gates[wi][0]&&z===gates[wi][1]);
 for(let i=0;i<tiles.length;){const s=i,gate=s===gi;i+=gate?2:1;const dx=tiles[i]?.[0]-tiles[s][0],dz=tiles[i]?.[1]-tiles[s][1];if(!gate)while(i<tiles.length&&i!==gi&&i-s<5&&tiles[i][0]-tiles[i-1][0]===dx&&tiles[i][1]-tiles[i-1][1]===dz)i++;
 const run=tiles.slice(s,i),[x,z]=run[run.length>>1];pieces.push({name:(wi?'Cinder':'Timber')+(gate?' freight gate':' crib '+(s+1)),gate:gate?gates[wi]:null,wardGate:gates[wi],wardTiles:tiles.slice(gi-5,gi+7),x,z,tiles:run,dz:wi?-1:1});}
}
export function rotaryPlots(map,plots){
 for(const [id,x,z]of [[7,215,238],[12,222,238],[13,225,248],[19,231,248]]){const p=plots.find(p=>p.id===id&&p.kind==='tower');Object.assign(p,{x,z,cx:x+1,cz:z+1});}
 let id=Math.max(...plots.map(p=>p.id))+1;
 for(const p of pieces){const run=p.tiles.filter(([x,z])=>map.isWalkable(x,z));if(!run.length)continue;
 const [x,z]=run[run.length>>1],walk=p.gate?[]:run.filter(([x,z])=>map.isWalkable(x,z+p.dz)&&!pieces.some(b=>b.tiles.some(([a,c])=>a===x&&c===z+p.dz))).map(([x,z])=>[x,z,0,p.dz]);
 plots.push({...p,x,z,id:id++,kind:'wall',role:'rampart',ruinSection:true,clickRebuild:true,size:1,cx:x+.5,cz:z+.5,anchor:[x,z],tiles:run,wallWalk:walk,arch:p.gate?run:[],tier:0,paid:0,branch:null});}
 return plots;
}
const tracks=[[[216,230],[216.5,233],[218.6,236.5],[218.8,239],[217,241.8],[215.7,245.4],[216.7,248.6],[220.1,250.6],[224,250.1],[226,247.6],[226.7,245.2],[228.4,243.4],[231.7,242.1]],[[226.7,245.2],[227.2,247.4],[228.6,250],[228.9,252.5],[230.6,255],[234,257]]];
const depot=[232.3,241.7];
const distance=(x,z,route)=>{let best=1e3;for(let i=1;i<route.length;i++){let[a,b]=route[i-1],[c,d]=route[i],u=c-a,v=d-b,t=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v)));best=Math.min(best,(x-a-t*u)**2+(z-b-t*v)**2);}return best;};
export function gradeRotary(m){m.rotaryYard=true;for(let z=226;z<266;z++)for(let x=194;x<247;x++){const k=m.idx(x,z),t=m.tiles[k],fade=Math.max(0,Math.min(1,(x-194)/5,(247-x)/5,(z-226)/4,(266-z)/6));if(t===TILE.WATER)continue;
 const high=Math.exp(-((x-231.5)**2/52+(z-241)**2/39)),rim=Math.exp(-((Math.hypot((x-220.4)*.98,(z-245.8))-6.1)**2)/2.2);
 m.ledgeH[k]+=fade*(3.5*high+1.34*rim+.74*Math.exp(-((x-209)**2/100+(z-251)**2/73))-.47*Math.exp(-distance(x,z,tracks[0])/3));
 if(t===TILE.FOREST&&((x>=231&&x<=242&&z>=240&&z<=243)||(x>=225&&x<=228&&z>=237&&z<=238))){m.tiles[k]=TILE.MOUNTAIN;m.ledgeH[k]+=.6;}}}
export function rotaryWear(x,z,prior){if(x<199||x>243||z<227||z>261)return prior;const d=Math.min(...tracks.map(t=>distance(x+.5,z+.5,t)));return Math.max(prior,.78*Math.exp(-d/4.8));}
export function syncRotary(a,T,vision){
 const sitePlots=landmarkPlots(a.game,a.map,'P15');
 const game=a.game;if(!game.rotaryYard||!a.terrain)return;const show=landmarkInSight(a.map,'P15',vision);let root=a.terrain.userData.rotaryYard;if(!show&&!root)return;
 if(!root){root=new T.Group();a.terrain.userData.rotaryYard=root;a.terrain.add(root);
 const M=c=>new T.MeshStandardMaterial({color:c,roughness:.79,side:T.DoubleSide}),iron=M(0x475456),brick=M(0xaf583b),bone=M(0xdcc5a0),coal=M(0x333b39),wood=M(0x987455),moss=M(0x869082);
 const H=(x,z)=>a.map.groundY(x,z),G=(x,z,name)=>{const g=new T.Group();g.position.set(x,H(x,z),z);root.add(g);g.userData.xy=[x,z];g.userData.name=name;return g;};
 function mesh(g,geo,x,y,z,m){const v=new T.Mesh(geo,m);v.position.set(x,y,z);g.add(v);v.castShadow=true;return v;}
 const box=(g,x,y,z,w,h,d,m)=>mesh(g,new T.BoxGeometry(w,h,d),x,y,z,m);
 const rod=(g,A,B,r,m)=>{const a=new T.Vector3(...A),b=new T.Vector3(...B),d=b.clone().sub(a),pos=a.lerp(b,.5),v=mesh(g,new T.CylinderGeometry(r,r,d.length(),8),pos.x,pos.y,pos.z,m);v.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return v;};
 for(const p of pieces){const q=G(p.x+.5,p.z+.5,p.name);for(const [j,[x,z]]of p.tiles.entries()){if(!a.map.isWalkable(x,z))continue;
 const A=x+.5-q.position.x,B=z+.5-q.position.z,Y=H(x+.5,z+.5)-q.position.y,h=p.gate?.34:.56+(x*7+z)%4*.13;box(q,A,Y+h/2,B,.91,h,.75,iron);box(q,A,Y+h+.055,B,.88,.11,.73,moss);if(!j){const v=box(q,A-.21,Y+h+.33,B,.25,.66,.37,brick);v.rotation.z=.13;}}
 }
 // Roofless rotary shed: curved ribs wrap the red plow drum, whose spiral
 // blades face the approach instead of disappearing behind the rock shoulder.
 const g=G(...depot);g.rotation.y=-.68;const bed=box(g,.35,.35,0,5.7,.74,3.28,coal);
 box(g,.35,1.02,0,5.26,.63,2.68,iron);box(g,.86,2.35,-.16,2.88,2.21,2.4,brick);
 box(g,1.15,3.49,-.22,2.75,.34,2.88,bone);for(const x of [.12,1.45])box(g,x,2.65,1.055,.75,.78,.07,coal);
 rod(g,[1.8,3.58,-.33],[1.8,4.91,-.33],.30,iron);box(g,1.8,4.98,-.33,.88,.23,.88,bone);
 const drum=new T.Group();g.add(drum);drum.position.set(-1.64,2.40,1.36);
 const rim=mesh(drum,new T.TorusGeometry(1.92,.20,7,24),0,0,0,brick);
 for(let j=0;j<9;j++){const t=j*Math.PI*2/9,v=new T.Group();drum.add(v);v.rotation.z=t;const blade=box(v,1.02,.20,.08,1.5,.40,.49,bone);blade.rotation.z=.35;box(v,1.52,.52,.12,.54,.35,.52,iron).rotation.z=.59;}
 rod(drum,[0,0,-.20],[0,0,.44],.41,brick);
 for(let j=0;j<4;j++){const u=j*1.65-1.45;rod(g,[u,.4,-1.7],[u,3.8,-1.7],.14,iron);rod(g,[u,3.8,-1.7],[u,4.85,-.18],.15,wood);
 if(j>1)rod(g,[u,4.85,-.18],[u,4.3,.64],.12,wood);}
 // Two surviving rail lines, not paint: flush-set sleepers, crushed cinder
 // shoulder and tapered rails follow the live terrain and exact gate tiles.
 for(const line of tracks)for(let j=1;j<line.length;j++){const [x,z]=line[j-1],[X,Z]=line[j],dx=X-x,dz=Z-z,L=Math.hypot(dx,dz),nx=dz/L,nz=-dx/L;
 const q=G((x+X)/2,(z+Z)/2),local=(x,z,lift)=>[x-q.position.x,H(x,z)-q.position.y+lift,z-q.position.z],num=Math.ceil(L/.72);
 for(let i=0;i<num;i++){const t=(i+.5)/num,A=x+t*dx,B=z+t*dz,sl=box(q,...local(A,B,.05),1.34,.10,.26,(i+j)%4===0?moss:wood);sl.rotation.y=Math.atan2(dx,dz);}
 for(const s of [-1,1])for(let i=0;i<num;i++){let p=i/num,v=(i+1)/num;rod(q,local(x+nx*s*.46+dx*p,z+nz*s*.46+dz*p,.132),local(x+nx*s*.46+dx*v,z+nz*s*.46+dz*v,.132),.066,iron);}
 }
 // Rotary inspection pit: sunken masonry ring and a through-running bridge.
 // This stays flush with the track and outside the four-tile founding pad.
 const pit=G(215.8,245.4);for(let j=0;j<32;j++){const t=j*Math.PI/16,X=215.8+2.25*Math.cos(t),Z=245.4+2.25*Math.sin(t),Y=H(X,Z)-pit.position.y;
 const b=box(pit,X-215.8,Y+.12,Z-245.4,.45,.24,.35,j%5===0?bone:iron);b.rotation.y=-t-Math.PI/2;
 if(j%3===0){const A=2.30,B=2.95,co=Math.cos(t),si=Math.sin(t);
 rod(pit,[A*co,Y+.06,A*si],[B*co,H(215.8+B*co,245.4+B*si)-pit.position.y+.05,B*si],.09,wood);}}
 const poly=[],colors=[];for(let j=0;j<32;j++){const t=j*Math.PI/16,u=t+Math.PI/16;for(const [dx,dz,c]of [[0,0,.19],[2.17*Math.cos(t),2.17*Math.sin(t),.31],[2.17*Math.cos(u),2.17*Math.sin(u),.31]]){poly.push(dx,H(215.8+dx,245.4+dz)-pit.position.y+.031,dz);colors.push(c,c*.89,c*.78);}}
 const pg=new T.BufferGeometry();pg.setAttribute('position',new T.Float32BufferAttribute(poly,3));pg.setAttribute('color',new T.Float32BufferAttribute(colors,3));pit.add(new T.Mesh(pg,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true})));
 // Rail ballast: charcoal cinders feather into the banks; neither rails nor
 // soil overlay can become a new crossing or occupy a construction tile.
 for(const route of tracks)for(let j=1;j<route.length;j++){const [a,b]=route[j-1],[A,B]=route[j],dx=A-a,dz=B-b,L=Math.hypot(dx,dz),nx=dz/L,nz=-dx/L,q=G((a+A)/2,(b+B)/2),vs=[],cs=[],ix=[],n=Math.ceil(L/.6);
 for(let k=0;k<=n;k++)for(let v=-3;v<=3;v++){const t=k/n,w=v/3*(1.25+.08*Math.sin(k+j)),x=a+t*dx+nx*w,z=b+t*dz+nz*w;vs.push(x-q.position.x,H(x,z)-q.position.y+.038,z-q.position.z);cs.push(.22,.22,.21,(1-(Math.abs(v)/3)**2)*.78);const h=7*k+v+3;if(k&&v>-3)ix.push(h-8,h-7,h,h-8,h,h-1);}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vs,3));geo.setAttribute('color',new T.Float32BufferAttribute(cs,4));geo.setIndex(ix);q.add(new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide}))); }
 // The cut behind the wreck consists of old exposed sleepers and broken
 // lintels. The exit beyond the south spur is the mineral sorting terrace.
 for(const [x,z]of [[232,240.7],[234,240.9],[236,241.25],[238,241.6],[239.7,242.4],[241,243.2],[226.8,237.8],[228.1,238.3]]){const q=G(x,z);box(q,0,.36,0,1.58,.72,.98,iron);box(q,0,.80,.06,1.73,.18,1.07,bone);}
 }
 root.visible=show;if(!show)return;for(const q of root.children){const [x,z]=q.userData.xy,p=q.userData.name&&sitePlots.find(p=>p.name===q.userData.name);q.userData.plotId=p?.id;q.visible=(!p?.tier||p.ruined)&&vision.some(v=>Math.hypot(x-v.x,z-v.z)<v.radius);}
}
