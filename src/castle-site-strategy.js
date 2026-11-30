// Local scenario analysis. Real four-neighbour travel from the HQ apron,
// never the minimap color or a claim about the original WC3 invasion AI.
const steps=[[1,0],[0,1],[-1,0],[0,-1]];
const cache=new WeakMap();
const gap=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)));
const compass=['east','southeast','south','southwest','west','northwest','north','northeast'];
function direction(x,z){return compass[(Math.round(Math.atan2(z,x)*4/Math.PI)+8)%8];}
function rimPoints(cx,cz,r){
 const p=[];for(let i=-r;i<r;i++)p.push([cx+i,cz-r]);
 for(let i=-r;i<r;i++)p.push([cx+r,cz+i]);
 for(let i=r;i>-r;i--)p.push([cx+i,cz+r]);
 for(let i=r;i>-r;i--)p.push([cx-r,cz+i]);return p;
}
export function castleSiteStrategy(map,site){
 let bySite=cache.get(map);if(!bySite)cache.set(map,bySite=new Map());
 if(bySite.has(site))return bySite.get(site);
 const cx=site.x,cz=site.z,N=map.size,radius=32;
 const key=(x,z)=>z*N+x,dis=new Map([[key(cx,cz+3),0]]),q=[[cx,cz+3]];
 let room=0,nearby=0;
 for(let i=0;i<q.length;i++){
  const [x,z]=q[i],d=dis.get(key(x,z));
  if(Math.hypot(x-cx,z-cz)<=18){nearby++;if(map.isBuildable(x,z))room++;}
  for(const [dx,dz]of steps){
   const X=x+dx,Z=z+dz,k=key(X,Z);
   if(Math.abs(X-cx)>radius||Math.abs(Z-cz)>radius||!map.inBounds(X,Z)
     ||(X>=cx-2&&X<cx+2&&Z>=cz-2&&Z<cz+2)||dis.has(k)||!map.isWalkable(X,Z))continue;
   dis.set(k,d+1);q.push([X,Z]);
  }
 }
 function rim(r){
  const p=rimPoints(cx,cz,r),open=p.map(([x,z])=>dis.has(key(x,z)));
  if(!open.some(Boolean))return [];
  const first=open.indexOf(false),n=p.length,result=[];
  let run=[];
  function flush(){
   if(run.length<2){run=[];return;}
   const [x,z]=run[Math.floor(run.length/2)],angle=Math.atan2(z-cz,x-cx);
   result.push({x,z,angle,width:run.length,walk:dis.get(key(x,z)),wings:[run[Math.floor((run.length-1)*.22)],run[Math.floor((run.length-1)*.78)]],direction:direction(x-cx,z-cz)});run=[];
  }
  for(let i=1;i<=n;i++){const idx=(first+i)%n;if(open[idx])run.push(p[idx]);else flush();}
  flush();return result;
 }
 const inner=rim(12),outer=rim(20),far=rim(28);
 // Width is an arc of connected *boundary* cells, not corridor width. A
 // broad wraparound opening can expose two approach bearings on one front.
 const sorted=outer.slice().sort((a,b)=>b.width-a.width||a.walk-b.walk);
 const direct=sorted[0]||inner[0];
 if(!direct)throw Error('No outer approach to playable site '+site.referenceId);
 let primary=direct,secondary=sorted.find(a=>a.width>=3&&gap(a.angle,primary.angle)>=Math.PI*.42);
 let type='screen';
 if(site.referenceId==='P01'){
  // North island shore is the one documented mainland link, not a generic
  // annulus: open beach on its *inside* would incorrectly look exposed.
  const H=N-4,W=H*190/238,X=Math.floor((N-W)/2+.329*W),Z=Math.floor(2+.094*H);
  if(dis.has(key(X,Z))){primary={x:X,z:Z,angle:Math.atan2(Z-cz,X-cx),direction:direction(X-cx,Z-cz),walk:dis.get(key(X,Z))};secondary=null;type='ford';}
 }
 if(type!=='ford'){
  const open=outer.reduce((a,b)=>a+b.width,0);
  const directWalk=Math.abs(primary.x-cx)+Math.abs(primary.z-cz-3);
  if(primary.walk>directWalk*1.65+4)type='switchback';
  else if(room>=770&&open>=78)type='expansion';
  else if(primary.width>=57)type='fan';
  else if(secondary)type='split';
 }
 const approachWalk=new Map(),queue=[[primary.x,primary.z]];
 approachWalk.set(key(primary.x,primary.z),0);
 for(let i=0;i<queue.length;i++){const[x,z]=queue[i],d=approachWalk.get(key(x,z));for(const[dx,dz]of steps){const X=x+dx,Z=z+dz,k=key(X,Z);
  if(!dis.has(k)||approachWalk.has(k))continue;approachWalk.set(k,d+1);queue.push([X,Z]);}}
 const result={type,room,nearby,inner,outer,far,primary,secondary,walkTo:(x,z)=>dis.get(key(x,z)),fromFront:(x,z)=>approachWalk.get(key(x,z))};
 bySite.set(site,result);return result;
}

const titles={ford:'Island redoubt',split:'Split watch',fan:'Broad front',expansion:'Outer works',switchback:'Switchback post',screen:'Gate watch'};
export function castleChoiceCue(map,site){
 if(site.referenceId==='played-south-central')return {title:'Candlekeepers’ Hollow',text:'Hold the north notch or guard the wick beds. Two mills shelter behind the firs.'};
 if(site.referenceId==='defended-east-shelf')return {title:'Prism Break',text:'Hold the ridge bridge or escort the cutters to the exposed lens yard.'};
 if(site.referenceId==='defended-river-fortress')return {title:'Heron Ferry Fortress',text:'Hold the falls shelf or escort a squad down the ferry stair to the landing mills.'};
 if(site.referenceId==='P25')return {title:'The Blue Lung',text:'Hold three airlocks under the canopy or guard the Spore Garden beyond the east gate.'};
 if(site.referenceId==='P19')return {title:'The Lantern Whale',text:'Rebuild beneath the ribs or push out through the Amber Gate to relight the quarry lamps.'};
 if(site.referenceId==='P17')return {title:'The Mourning Loom',text:'Hold the cliff loom’s bolt gate or follow the dyed track to the madder yard.'};
 if(site.referenceId==='P14')return {title:'Siphon Crown',text:'Hold the aqueduct wall or pass the tail gate to restore the filter beds.'};
 if(site.referenceId==='P10')return {title:'Starling Fold',text:'Hold the crashed seed glider or push past its wing to defend the nursery.'};
 if(site.referenceId==='P07')return {title:'Ember Vault',text:'The archivists fired their names into clay. Restore the charcoal yard to light the kilns.'};
 const {type,primary:a,secondary:b}=castleSiteStrategy(map,site),f=a.direction;
 const text=type==='ford'?'Cover the south ford. Keep your mills inland.':
   type==='expansion'?'Outer mills take longer to reach. Keep a patrol near them.':
   type==='split'?`Split your watch ${f} and ${b.direction}. Keep a reserve between them.`:
   type==='switchback'?`The ${f} route winds. Muster forward before committing your hero.`:
   type==='fan'?`The ${f} approach is broad. Spread guns along its frontage.`:
   `Concentrate guns on the ${f} approach; keep your economy behind them.`;
 return {title:titles[type],text};
}

// Match tactical *roles* to equal-size already-fitted footprints. No free
// buildings, stat boosts, starting resources, terrain changes or extra plots.
// Preserve the exact kind counts available in this pocket; split score ties by ID.
export function assignCastleRoles(map,site,plots){
 const s=castleSiteStrategy(map,site),a=s.primary,b=s.secondary||a,cx=site.x,cz=site.z;
 const coords=(p)=>[p.cx,p.cz],point=t=>[t.x+.5,t.z+.5],A=point(a),B=point(b),apron=[cx+.5,cz+3.5];
 const d=(p,v)=>Math.hypot(p.cx-v[0],p.cz-v[1]);
 function walk(p,measure=s.walkTo){
   let v=Infinity;for(let t=0;t<p.size;t++)for(const[x,z]of[[p.x+t,p.z-1],[p.x+t,p.z+p.size],[p.x-1,p.z+t],[p.x+p.size,p.z+t]])
    v=Math.min(v,measure(x,z)??Infinity);
   return Number.isFinite(v)?v:45;
 }
 const wing=(sign)=>a.wings?.[sign<0?0:1]||A;
 const X=s.type==='fan'||s.type==='expansion'?wing(-1):A,Y=s.type==='fan'||s.type==='expansion'?wing(1):B;
 const blend=(u,v,t)=>[u[0]*(1-t)+v[0]*t,u[1]*(1-t)+v[1]*t];
 const small=plots.filter(p=>p.size===2),counts={};for(const p of small)counts[p.kind]=(counts[p.kind]||0)+1;
 const pool=small.slice();function take(kind,score){
  if(!counts[kind]||!pool.length)return;
  const p=pool.map(p=>({p,s:score(p)})).sort((a,b)=>a.s-b.s||a.p.id-b.p.id)[0].p;
  p.kind=kind;counts[kind]--;pool.splice(pool.indexOf(p),1);return p;
 }
 // Make expansion tangible: the mills occupy two separated forward parcels.
 // This sacrifices quick repair coverage rather than granting a yield bonus.
 const mills=counts.mill||0;
 if(s.type==='expansion'){
   const first=take('mill',p=>-walk(p));
   if(first)take('mill',p=>-walk(p)*2.4-d(p,coords(first))*.55);
 }
 const guns=counts.tower||0;
 for(let n=0;n<guns;n++){
  let target=A;
  if(['split','expansion','fan'].includes(s.type))target=n%2?Y:X;
  if(s.type==='switchback')target=n<2?A:blend(apron,B,.45);
  // Vary depth along the same front rather than stacking all four on one spot.
  if(n>1&&s.type!=='switchback')target=blend(apron,target,.72);
  take('tower',p=>d(p,target));
 }
 if(s.type!=='expansion')for(let i=0;i<mills;i++)take('mill',p=>walk(p)*.70-d(p,A)*.38);
 // Fill ordinary huts/farms/mines deterministically in the remaining cells.
 for(const kind of ['farm','house','mine'])while(counts[kind]>0)take(kind,p=>p.id);
 const camps=plots.filter(p=>p.kind.startsWith('camp_'));if(camps.length===3){
   const mid=blend(X,Y,.5),forward=s.type==='switchback'?A:s.type==='split'?mid:blend(apron,A,.62);
   const sorted=camps.slice().sort((p,q)=>(s.type==='switchback'?walk(p,s.fromFront)-walk(q,s.fromFront):d(p,forward)-d(q,forward))||p.id-q.id);
   sorted[0].kind='camp_militia';sorted[1].kind='camp_ranger';sorted[2].kind='camp_sniper';
 }
 const cue=castleChoiceCue(map,site);plots[0].plan.label=cue.title;plots[0].plan.blurb=cue.text;
 return plots;
}
