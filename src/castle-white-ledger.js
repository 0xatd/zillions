import {landmarkInSight,landmarkPlots} from './castle-landmark-sight.js';
// The White Ledger — original Iron Rain story; not recovered source triggers.
import {TILE} from './config.js';
export const ledgerStory='The registrars pressed each refugee’s name into fired ceramic, then sealed their last book in the cliff archive. Reopen the west paper mill to power its binding press.';
export function gradeLedger(m){
 m.whiteLedger=true;
 for(let z=174;z<210;z++)for(let x=184;x<224;x++){
 const k=m.idx(x,z),d=((x-215)/12)**2+((z-198)/10)**2;
 m.ledgeH[k]+=2.05*Math.exp(-d)+1.45*Math.exp(-((x-191)**2/82+(z-192)**2/44));
 // Cut the headrace into the shoulder, never across either payment apron.
 const cut=nearest(x+.5,z+.5,headrace);m.ledgeH[k]-=.72*Math.exp(-cut/1.35);
 // Two benches and a graded haul ramp form a shallow amphitheatre below the press.
 const bank=Math.exp(-((x-209.4)**2/45+(z-198.1)**2/23)),step=1/(1+Math.exp(-(z-196.2)*3.4))+1/(1+Math.exp(-(z-198.9)*3.4));
 m.ledgeH[k]+=.66*bank*step;
 if(m.tiles[k]===TILE.FOREST&&x>=184&&x<=188&&z>=192&&z<=197){m.tiles[k]=TILE.MOUNTAIN;m.ledgeW[k]=1;}
 if(m.tiles[k]===TILE.FOREST&&((x-215)/5.2)**2+((z-198)/5.2)**2<1){m.tiles[k]=TILE.MOUNTAIN;m.ledgeW[k]=1;m.ledgeH[k]+=.72;}
 }}
export function ledgerPlots(ps){
 let id=Math.max(0,...ps.map(p=>p.id))+1;
 for(const [name,x,z0,length,c,inside] of [['West pulp lock',187,187,7,3,1],['Archive dispatch',213,187,7,3,-1]]){
 const tiles=Array.from({length},(_,i)=>[x,z0+i]),gate=tiles[c];
 for(const [i,at] of tiles.entries()){const [x,z]=at;ps.push({id:id++,kind:'wall',role:'rampart',ruinSection:true,clickRebuild:true,name:name+' · '+(i===c?'gate':'leaf '+(i+1)),x,z,size:1,cx:x+.5,cz:z+.5,anchor:at,tiles:[at],arch:i===c?[at]:[],gate:i===c?at:null,wardGate:gate,wardTiles:tiles,wallWalk:i===c?[]:[[x,z,inside,0]],tier:0,paid:0,branch:null});}
 }return ps;
}
const headrace=[[189.8,204.1],[188.1,202.4],[187.8,199.6],[186.0,197.1],[185.5,195.0]];
const road=[[185,190.5],[187.5,190.5],[190,190],[192.6,190],[195.5,191.4],[198.9,193.5],[201,196.2],[204,197.3],[206.7,196.6],[209.5,194.4],[211.5,191.4],[213.5,190.5],[216,190.7],[218.5,191.8]];
const spur=[[190,190],[189.7,191.5],[190.5,193.2]],pressTrail=[[207,196.4],[209,196.5],[211.3,196.7],[212.6,197.35]];
const nearest=(x,z,line)=>{let best=1e4;for(let i=1;i<line.length;i++){const [a,b]=line[i-1],[c,d]=line[i],u=c-a,v=d-b,t=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v)));best=Math.min(best,(x-a-u*t)**2+(z-b-v*t)**2);}return best;};
export function ledgerWear(x,z,prior){
 if(x<181||x>225||z<172||z>209)return prior;
 const edge=Math.min(1,(x-181)/5,(225-x)/5,(z-172)/5,(209-z)/5),D=Math.min(nearest(x+.5,z+.5,road),nearest(x+.5,z+.5,spur),nearest(x+.5,z+.5,pressTrail));
 const offcut=Math.exp(-((x-211)**2/46+(z-196)**2/14));
 return prior+(Math.min(.85,.12+.52*Math.exp(-D/2.6)+.17*offcut+.05*Math.sin(x*.66+z*.83))-prior)*edge;
}
export function syncLedger(a,T,vision){
 const sitePlots=landmarkPlots(a.game,a.map,'P11');
 const game=a.game,show=landmarkInSight(a.map,'P11',vision);if(!a.terrain)return;
 let g=a.terrain.userData.ledger;if(!g&&!show)return;
 if(!g){g=new T.Group();a.terrain.add(g);a.terrain.userData.ledger=g;
 const mat=c=>new T.MeshStandardMaterial({color:c,roughness:.87,side:T.DoubleSide}),ceramic=mat(0xd3ceb2),slate=mat(0x526571),bronze=mat(0x9f7048),red=mat(0x913f35),ink=mat(0x354853),linen=mat(0xab936e);
 const group=(x,z,name)=>{const u=new T.Group();u.userData.xy=[x,z];if(name)u.userData.name=name;g.add(u);u.position.set(x,a.map.groundY(x,z),z);return u;};
 const box=(q,x,y,z,w,h,d,m)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);q.add(o);o.castShadow=true;return o;};
 const rod=(q,A,B,r,m)=>{const v=new T.Vector3(...A),u=new T.Vector3(...B),D=u.clone().sub(v),o=new T.Mesh(new T.CylinderGeometry(r,r,D.length(),8),m);o.position.copy(v.lerp(u,.5));o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),D.normalize());q.add(o);o.castShadow=true;return o;};
 for(const p of ledgerPlots([])){const u=group(p.cx,p.cz,p.name);
 const gateLeaf=p.wardGate[1],end=Math.abs(p.z-gateLeaf);
 for(let i=0;i<3;i++){const H=(p.gate?[.54,.11,.33]:[.43,.81,.67])[i]*(p.z%3===0?1.32:.90);box(u,0,H/2,(i-1)*.31,.70,H,.30,i===1?slate:ceramic);}
 if(!p.gate && (end===1||end===3)){
  const H=end===1?1.95:1.38;box(u,0,H*.50,0,.63,H,.63,slate);box(u,0,H+.09,0,.85,.18,.75,ceramic);
  box(u,p.x===187?-.35:.35,H*.65,0,.07,.50,.39,bronze);
 }
 }
 // A massive tilted ceramic volume on its original screw press. Alternating
 // edges are inset, not stripes on a generic warehouse; the void under the
 // press head is visible beyond the last opened tablet leaves.
 const u=group(215.1,197.8);u.rotation.y=-.27;
 box(u,0,.31,0,5.05,.72,3.75,slate);box(u,0,.85,-.05,4.52,.37,3.35,ceramic);
 for(const x of [-1.92,1.92]){
  box(u,x,2.84,-.67,.54,3.95,.69,ink);box(u,x,1.33,-.67,.86,.54,1.14,bronze);
  rod(u,[x,1.12,.9],[x,3.4,-.65],.15,bronze);
 }
 box(u,0,4.83,-.67,4.58,.72,.98,slate);box(u,0,5.18,-.67,4.82,.19,1.1,ceramic);
 rod(u,[.15,3.02,-.68],[.15,6.0,-.68],.24,bronze);
 for(let i=0;i<8;i++){const ring=new T.Mesh(new T.TorusGeometry(.26,.052,5,10),ink);ring.rotation.x=1.22;ring.position.set(.15,3.6+i*.29,-.68);u.add(ring);}
 rod(u,[-1.42,5.94,-.66],[1.68,5.94,-.66],.093,bronze);
 box(u,0,3.08,-.64,2.98,.35,1.97,ink);
 for(let j=0;j<5;j++){const leaf=box(u,-.08+j*.035,1.14+j*.132,.31,3.25-j*.11,.111,1.84,ceramic);leaf.rotation.y=-.05+j*.02;}
 // The last spread is a sculpted white V, spine toward the courtyard.
 for(const sign of [-1,1]){const sheet=new T.Group();u.add(sheet);sheet.position.set(0,1.83,.47);sheet.rotation.z=sign*.53;
 box(sheet,sign*.83,0,0,1.67,.17,2.02,ceramic);for(let j=0;j<4;j++)box(sheet,sign*.89,.098,-.57+j*.34,.97,.018,.052,ink);}
 box(u,0,1.82,1.6,.26,.12,1.03,red).rotation.x=.32;
 const powered=new T.Group();u.add(powered);u.userData.powered=powered;
 for(const x of [-1.78,1.78])box(powered,x,4.81,-.15,.28,.24,.09,new T.MeshBasicMaterial({color:0xffd886}));
 // Stepped stacks of rejected tablets follow the cliff to the dispatch gate.
 for(const [x,z,N]of [[213.5,196.5,3],[214.2,194.6,5],[216.8,196.6,3],[210.9,201,4],[208.3,202.7,2]]){
 if(a.map.isWalkable(x|0,z|0))continue;const q=group(x,z);for(let i=0;i<N;i++)box(q,0,.15+i*.24,0,1.64-i*.08,.22,1.03,ceramic).rotation.y=.12*Math.sin(i+x);}
 // The loading bench is on the exact mill footprint and leaves on purchase;
 // paper rolls indicate the exposed westward economic opening while scouting.
 const rolls=group(191,193);rolls.userData.rolls=true;
 box(rolls,0,.22,0,1.65,.30,1.42,slate);for(let j=0;j<3;j++){const y=j===2?.97:.60,z=j===2?0:(j-.5)*.63;
 rod(rolls,[-.60,y,z],[.60,y,z],.32,linen);rod(rolls,[-.67,y,z],[.67,y,z],.093,bronze);}
 // A broken rag mill: the dry overshot wheel rests in the cliff shoulder,
 // beside the west loading lock. Lost buckets and the broken flume point
 // toward the exposed paper-roll apron. All high works stand on blocked rock.
 const rag=group(185.45,194.82);if(!a.map.isWalkable(185,194)){
 for(const z of [-.59,.59]){box(rag,0,.88,z,.45,1.76,.42,slate);rod(rag,[-.83,.19,z],[0,1.67,z],.13,bronze);}
 for(const z of [-.30,.30]){const rim=new T.Mesh(new T.TorusGeometry(1.51,.14,7,16,Math.PI*1.78),bronze);rim.position.set(0,1.71,z);rag.add(rim);}
 for(let i=0;i<13;i++){const th=.34+i*.44,dx=Math.cos(th),dy=Math.sin(th);rod(rag,[0,1.71,.32],[1.39*dx,1.71+1.39*dy,.32],.069,slate);
 if(i%4!==1)box(rag,1.4*dx,1.71+1.4*dy,0,.20,.55,.94,linen).rotation.z=th;}
 rod(rag,[0,1.71,-.72],[0,1.71,.72],.20,slate);
 }
 // A spring gallery on the high shoulder feeds the wheel. The millrace,
 // breast and tail spill are continuous; the banks sit on existing blocked
 // land. Narrow mesh strips follow the water level, not a blue painted road.
 const water=new T.MeshStandardMaterial({color:0x429d9f,roughness:.32,metalness:.13,side:T.DoubleSide});
 const aerated=mat(0xb3d6be),bankstone=mat(0x747b6a);
 const tail=[[185.5,195.0],[184.55,194.88],[183.8,195.25],[183.16,195.3]];
 const wheelY=rag.position.y;
 const ribbon=(line,heights,w,high)=>{
  for(let i=1;i<line.length;i++){const [x,z]=line[i-1],[X,Z]=line[i],u=X-x,v=Z-z,L=Math.hypot(u,v),nx=v/L,nz=-u/L,q=group((x+X)/2,(z+Z)/2),rel=(a,y,b)=>[a-q.position.x,y-q.position.y,b-q.position.z],A=heights[i-1],B=heights[i];
   const pts=[];for(const [a,y,b] of [[x,A,z],[X,B,Z]])for(const s of [-1,1])pts.push(...rel(a+s*nx*w,y,b+s*nz*w));
   const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.setIndex([0,1,2,1,3,2]);geo.computeVertexNormals();q.add(new T.Mesh(geo,water));
   for(const s of [-1,1])rod(q,rel(x+nx*w*s,A+.08,z+nz*w*s),rel(X+nx*w*s,B+.08,Z+nz*w*s),.135,bankstone);
   for(const t of [.17,.64]){const a=x+t*u,b=z+t*v,y=A+t*(B-A);rod(q,rel(a-nx*w*.51,y+.035,b-nz*w*.51),rel(a+nx*w*.20,y+.035,b+nz*w*.20),.029,aerated);}
   if(high&&i>1){const t=.42,a=x+u*t,b=z+v*t,y=A+(B-A)*t;for(const s of [-1,1]){
    const e=a+nx*w*s,f=b+nz*w*s;rod(q,rel(e,aGround(e,f)-.09,f),rel(e,y-.06,f),.14,bronze);}}
  }
 };
 const aGround=(x,z)=>a.map.groundY(x,z);
 const depths=headrace.map(([x,z],i)=>Math.max(aGround(x,z)+.25,wheelY+3.04+.26*(4-i)));
 for(let i=depths.length-2;i>=0;i--)depths[i]=Math.max(depths[i],depths[i+1]+.15);
 ribbon(headrace,depths,.55,true);
 const lip=group(185.5,195);for(let j=0;j<5;j++){const x=(j-2)*.16;rod(lip,[x,3.03,.05],[x-.43,1.14,-.12],.09,j%2?water:aerated);}
 ribbon(tail,tail.map(([x,z],i)=>Math.max(aGround(x,z)+.17,wheelY+.95-i*.35)),.42,false);
 const [sx,sz]=headrace[0],spring=group(sx,sz),sourceY=depths[0]-spring.position.y;for(const x of [-.77,.77])box(spring,x,sourceY+.26,0,.42,1.19,.94,slate);box(spring,0,sourceY+.95,0,2.08,.37,1.05,ceramic);
 // Low retaining courses and a broad limestone threshing floor flank the
 // active ramp. Leave an actual break in each lip where the road ascends.
 for(let tier=0;tier<2;tier++)for(let j=0;j<15;j++){const x=202.4+j*.75,z=198.18+tier*1.31+.033*(x-208)**2;if(nearest(x,z,road)<1.75||nearest(x,z,pressTrail)<1.22)continue;
 const q=group(x,z);box(q,0,.14,0,.72,.28,.40,bankstone);box(q,0,.31,.015,.73,.08,.46,ceramic);}
 for(let j=0;j<13;j++)for(let i=0;i<5;i++){const x=204.5+j*.64+.12*(i%2),z=195.7+i*.54+.060*(x-209)**2;
 if(((x-209)/4.7)**2+((z-197)/2.1)**2>1||(i+j*3)%7===0)continue;
 const q=group(x,z);box(q,0,.055,0,.58,.078,.46,(i+j)%4?bankstone:linen).rotation.y=.06*Math.sin(j);}
 // Old drying court: a fan of narrow stone scuppers/drains outlines the
 // western working terrace. Nothing tall stands on the mill's building pad.
 for(const [x,z,w]of [[185.7,194.5,1.35],[186.7,195.1,1.35],[187.7,195.2,1.25],[187.6,196.5,1.55],[186.3,196.6,1.42]]){
 if(a.map.isWalkable(x|0,z|0))continue;const q=group(x,z);box(q,0,.22,0,w,.44,.87,slate);box(q,0,.51,0,w+.02,.12,.88,ceramic);}
 // Bent brass tram guides around the central dispatch crescent. Flush-set
 // guides and contrasting limestone fragments describe the working court
 // without turning the build floor into a giant square slab.
 for(let i=2;i<road.length-1;i++){const [x,z]=road[i-1],[X,Z]=road[i],L=Math.hypot(X-x,Z-z),N=Math.ceil(L/1.15),nx=(Z-z)/L,nz=(x-X)/L;
 for(let j=0;j<N;j++){if((i+j)%5===0)continue;const t=(j+.5)/N,A=x+(X-x)*t+nx*1.12,B=z+(Z-z)*t+nz*1.12;if(!a.map.isWalkable(A|0,B|0))continue;
 const q=group(A,B);box(q,0,.045,0,.16,.085,L/N*.87,(j+i)%3===0?bronze:ceramic).rotation.y=Math.atan2(X-x,Z-z);}}
  // Paired wheel ruts with frayed edges cross the exact gate cells.
 for(const line of [road,spur,pressTrail])for(let i=1;i<line.length;i++){
 const [x,z]=line[i-1],[X,Z]=line[i],L=Math.hypot(X-x,Z-z),nx=(Z-z)/L,nz=(x-X)/L;
 const q=group((x+X)/2,(z+Z)/2),vs=[],cs=[],ix=[],N=Math.ceil(L/.45);
 for(let j=0;j<=N;j++)for(let n=-4;n<=4;n++){
 const d=n/4,t=j/N,w=d*(line===road?1.13:.78),A=x+(X-x)*t+nx*w,B=z+(Z-z)*t+nz*w;
 vs.push(A-q.position.x,a.map.groundY(A,B)-q.position.y+.056,B-q.position.z);cs.push(.29,.235,.16,(1-Math.abs(d)**2)*(.28+.31*Math.exp(-((Math.abs(d)-.52)**2)/.038)));
 const h=j*9+n+4;if(j&&n>-4)ix.push(h-10,h-9,h,h-10,h,h-1);
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vs,3));geo.setAttribute('color',new T.Float32BufferAttribute(cs,4));geo.setIndex(ix);
 q.add(new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide})));}
 }
 g.visible=show;if(!show)return;
 const printing=game.phase==='live'&&sitePlots.some(p=>p.kind==='mill'&&p.x===190&&p.tier&&!p.ruined);
 for(const q of g.children){const p=q.userData.name&&sitePlots.find(p=>p.name===q.userData.name),[x,z]=q.userData.xy;q.userData.plotId=p?.id;q.visible=(!p?.tier||p.ruined)&&vision.some(s=>Math.hypot(s.x-x,s.z-z)<s.radius);if(q.userData.rolls&&printing)q.visible=false;if(q.userData.powered)q.userData.powered.visible=printing;}
}
