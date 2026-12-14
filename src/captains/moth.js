import { ease, figure, guide, reach } from './rig.js';
import { fabricJoint, joint, shade, blend, mix, sides, TAU } from './sculpt.js';
import { face, lock } from './faces.js';
import { gem, gloves, gold, sun } from './tailor.js';
import { star, crystal } from './inlays.js';
import { flower, jasmine, leaf } from './botany.js';
import { filament } from './silk.js';

const wisteria=0x9a77bd, lavender=0xb99cda, cream=0xffe3b4, shell=0xfff1de;
const wine=0x542e6f, night=0x332051, mauve=0xb460a3, peach=0xe89e83;
const moon=0xffdfa3, white=0xf8e9f1, skin=0xc89eda, hair=0xe1d5ee;

const forewing=[
  [.013,.026],[.062,.192],[.236,.413],[.501,.627],[.812,.747],[1.052,.792],
  [1.217,.788],[1.218,.691],[1.178,.533],[1.164,.374],[1.112,.216],[1.071,.089],
  [.956,-.031],[.823,-.084],[.665,-.126],[.421,-.114],[.202,-.077],
];
const hindwing=[
  [.021,.014],[.167,.089],[.408,.116],[.669,.081],[.819,-.038],[.936,-.17],
  [1.007,-.284],[.946,-.489],[.862,-.617],[.703,-.703],[.691,-.869],
  [.749,-1.089],[.639,-1.011],[.543,-.754],[.321,-.647],[.209,-.601],[.096,-.436],[.037,-.241],
];

// A crescent in the XY plane. Both edges terminate at the same horns,
// with the interior scooped out toward the lit side of the crescent.
function moonMark(layer,center,r,place,shadeA,shadeB) {
  const rim=[];
  for(let i=0;i<=8;i++) {
    const t=i/8;
    const x=center[0]+r*Math.sin(t*Math.PI);
    const y=center[1]+r*Math.cos(t*Math.PI);
    rim.push([
      place(x,y,shadeA),
      place(center[0]+r*Math.sin(t*Math.PI)*.36,y,shadeB),
    ]);
  }
  layer.patch(shadeA,rim);
}

function vane({paint},s,pivot,high) {
  const {cloth,metal,light}=paint(pivot);
  const rim=high?forewing:hindwing;
  const cx=high?.766:.562,cy=high?.353:-.339;
  const place=(x,y,c,offset=0)=>{
    const curl=.094*Math.sin(x*3.126)-.082*y+.061*Math.sin(y*4.06)-.071*x*x;
    return [x*s,y,curl+offset,c];
  };
  const ring=(t,c,k=0)=>rim.map(([x,y],i)=>{
    const vein=i%2?1.126:.837;
    const light=high&&i<6?blend(c,wine,.36):c;
    return place(mix(cx,x,t),mix(cy,y,t),shade(light,vein),k);
  });
  cloth.patch(wisteria,[
    ring(.002,night),ring(.391,wisteria),ring(.593,high?cream:lavender),
    ring(.717,high?shell:cream),ring(.811,high?peach:cream),ring(.846,mauve),ring(.93,wine),
    ring(.956,high?cream:wisteria),ring(1,night),
  ],{closed:true,flip:s<0});
  const border=rim.slice(0,high?7:5).map(([x,y],i)=>{
    const [u,v,z]=place(x,y,night);
    return [u,v,z,.047-.006*i,.038-.004*i,i%2?wine:night];
  });
  cloth.tube(night,border,5,{axis:[0,0,1]});
  // Curved gold veins fan out from the leading edge. Irises and veins
  // are inlaid on both sides of the flapping wings.
  for(const front of sides){
    const placeMark=(x,y,c)=>place(x,y,c,front*.038);
    const dots=(r,c,z)=>Array.from({length:10},(_,j)=>{
      const a=TAU*j/10;
      return place(cx+Math.sin(a)*r,cy+Math.cos(a)*r*.951,c,front*z);
    });
    cloth.patch(night,[dots(.004,night,.016),dots(.127,wine,.021),dots(.164,moon,.021),
      dots(.194,peach,.021)],{closed:true,flip:s*front<0});
    moonMark(light,[cx,cy],.117,placeMark,gold,sun);
    for(let j=0;j<6;j++){
      const a=(j+.5)*TAU/6;
      const x=cx+Math.sin(a)*.242,y=cy+Math.cos(a)*.224;
      const w=j%3?.013:.019;
      cloth.patch(moon,[
        [placeMark(x-w,y,moon),placeMark(x,y-w*1.43,peach)],
        [placeMark(x,y+w*1.43,white),placeMark(x+w,y,moon)],
      ]);
    }
    for(const i of (high?[3,5,7,9,11,13,15]:[4,6,8,11,14,16])) {
      const [x,y]=rim[i];
      const point=(t,w,c)=>{
        const ux=mix(cx,x,t),uy=mix(cy,y,t);
        const angle=Math.atan2(y-cy,x-cx);
        return place(ux-w*Math.sin(angle),uy+w*Math.cos(angle),c,front*.024);
      };
      const begin=high?.493:.514;
      cloth.triangle(peach,point(begin,.002,wine),point(.838,.009,mauve),point(.828,-.008,peach));
      metal.triangle(gold,point(.913,.017,moon),point(.883,-.019,moon),point(.856,.008,white));
      cloth.triangle(cream,point(.846,.017,moon),point(.861,-.018,cream),point(.961,0,shell));
    }
  }
}

function sweep(q) {
  if(q.down) {
    // The captured pose blends into one last beat. Use its own clock
    // here so damping the oscillation cannot rewind the spinning spool.
    q.time=q.down*.76;
    q.motion*=1-ease(.018,.81,q.down);
  }
  const arc=ease(.229,.987,q.charge);
  // The grip, wing roots and loose thread share a single stroke.
  q.wind=ease(0,.362,q.charge)*(1-arc)*q.weight;
  q.strike=Math.max(q.hold,arc*q.weight);
  q.rebound=ease(.866,.48,q.recovery)*ease(.042,.48,q.recovery)*q.weight;
  q.tuck=q.hurt*(1-Math.min(1,q.strike+q.wind+q.spell))+lastBeat(q.down);
  q.stitch=q.skill==='moon_stitch'?q.spell:0;
  q.ribbon=q.skill==='silk_stream'?q.spell:0;
  q.call=q.spell-q.ribbon-q.stitch;
  // Gather both ends of the silver thread, then spread it like a sail.
  const t=q.triumph;
  q.gather=ease(0,.258,t)*ease(.581,.259,t);
  q.fan=ease(.28,.657,t);
  q.float=ease(.33,.69,t)-.352*ease(.691,1,t);
}

function wings(rig) {
  const {body,before}=rig;
  for(const s of sides){
    const upper=fabricJoint(body,s>0?'upper_wing_l':'upper_wing_r',s*.073,.488,-.19);
    const lower=fabricJoint(body,s>0?'lower_wing_l':'lower_wing_r',s*.059,.412,-.26);
    vane(rig,s,upper,true);
    vane(rig,s,lower,false);
    const primary=fabricJoint(upper,'forewing_tip',s*.34,.139,.038);
    const tail=fabricJoint(lower,'hindwing_tip',s*.293,-.139,.031);
    rig.paint(upper).bend={child:primary,weight:x=>ease(.243,1.067,s*x)};
    rig.paint(lower).bend={child:tail,weight:(x,y)=>ease(.221,1.063,s*x-.323*y)};
    before.push(q=>{
      const {time,step,spell,surge,down,motion,bank,wind,strike,tuck,rebound,call,ribbon}=q;
      const stroke=time*6.161+.42*step;
      const lift=Math.sin(stroke)*motion;
      const lag=Math.sin(stroke-.631)*motion;
      const wake=Math.sin(stroke-1.34)*motion;
      // Close into a narrow sail on the load. Attenuate the idle beat
      // here so the silhouette opens on release at any point in flight.
      const close=.432+.324*lift+.169*step+(.685-.216*lift)*wind-(.24+.196*lift)*strike
        -.113*rebound+.531*tuck-.257*surge+.346*ribbon+.234*q.stitch
        +.461*q.gather-(.204+.17*lift)*q.fan;
      upper.rotation.set(.031-.193*step+.052*lag+.126*strike-.117*down,
        s*mix(close,.068,down),
        s*(.019+.084*lag+.179*call+.041*spell-.116*step-.184*strike-.223*down+.245*q.fan
          +.183*wind-.116*rebound-.179*tuck)-.311*bank);
      lower.rotation.set(.061+.119*lag+.186*step-.139*down,
        upper.rotation.y+s*mix(.158+.126*(lag-lift)+.051*step+.026*ribbon
          -.142*wind+.105*strike-.187*rebound,.081,down),
        s*(.044+.097*lift+.143*call-.199*step-.146*strike-.166*down-.093*q.float
          -.229*wind+.223*rebound+.146*tuck)-.29*bank);
      // The torsion travels out from the shoulder. At reversal the silk
      // tips and trailing tails still follow the previous stroke.
      primary.rotation.set(.081*lag,s*(.212*(lag-lift)+.143*step-.087*surge+.143*wind-.166*strike+.209*rebound),
        s*(.069*wake+.071*surge));
      tail.rotation.set(-.111*wake,s*(.173*(wake-lag)+.13*step-.094*wind+.223*strike),
        s*(.086*lag-.081*ribbon+.17*tuck));
    });
  }
}

function curls(rig) {
  const {head,paint,before}=rig;
  face(rig,{skin,iris:0x7181ec,brow:0x60376d,mouth:0x9d4e79,square:-.361,
    lash:1.119,nose:.951,bridge:.893,arch:.127,smile:.008,lipWidth:.9,
    fullness:1.184,gentle:.839,ears:false});
  const {cloth,light}=paint(head);
  // The flecks follow the cheekbone around each temple. Keep these
  // flush with the actual planes so that they do not float in profile.
  for(const s of sides){
    const eye=head.getObjectByName(s>0?'eye_l':'eye_r');
    paint(eye).light.facet(0xf5c7ff,[[-.021,-.017,.036],[-.014,-.022,.036],[-.011,-.012,.036]],
      [-.016,-.016,.038]);
    before.push(({surge,wind})=>eye.scale.y*=.892+.108*surge-.087*wind);
    const dust=[[.067,-.054,.004],[.091,-.043,.006],[.098,-.067,.004],
      [.124,-.052,.009],[.151,-.024,.004],[.161,-.046,.005],[.171,-.033,.003],
      [.139,-.074,.003],[.187,-.013,.004]];
    for(let i=0;i<dust.length;i++){
      const [x,y,r]=dust[i],z=cloth.depthAt(s*x,y)+.006;
      const point=(u,v)=>[x*s+r*u,y+r*v,z-r*u*s*.57];
      light.facet(i%2?moon:white,[point(-.71,0),point(0,1.34),point(.71,0),point(0,-1.43)],
        [x*s,y,z+.003]);
    }
  }
  cloth.stack(wisteria,[
    [-.183,.241,.137,-.128],[-.091,.303,.183,-.096],[.081,.301,.241,-.086],
    [.174,.289,.239,-.028,0,hair],[.257,.233,.221,-.021,0,hair],[.314,.102,.139],
  ],12,{caps:false});
  for(const s of sides) {
    cloth.tube(wine,[[s*.104,.048,.242,.005],[s*.142,.049,.226,.013],
      [s*.18,.067,.208,.007],[s*.191,.084,.203,.002]],4);
    for(let i=0;i<3;i++) {
      lock(cloth,i===1?hair:white,[
        [s*(.013+i*.043),.228,.176-i*.036,.054],[s*.062,.28,.161-i*.071,.071],
        [s*.137,.247,.171-i*.062,.085],[s*(.208+i*.023),.171+i*.047,.149-i*.079,.079],
        [s*(.267+i*.013),.094,.097-i*.101,.073],[s*.276,.021,.094-i*.106,.058],
        [s*.248,-.032,.144-i*.113,.052],[s*.244,-.111,.129-i*.103,.048],
        [s*.292,-.159,.117-i*.083,.043],[s*.307,-.211,.144-i*.071,.021],
        [s*.283,-.241,.161-i*.063,.004],
      ],{caps:false});
    }
    lock(cloth,shell,[
      [s*.092,.212,.191,.043],[s*.178,.151,.171,.055],[s*.216,.072,.181,.031],
      [s*.254,.006,.132,.032],[s*.219,-.058,.167,.021],[s*.196,-.114,.153,.002],
    ]);
    lock(cloth,0xc7acd9,[
      [s*.041,.235,.193,.023],[s*.112,.203,.207,.027],[s*.174,.153,.17,.031],
      [s*.19,.088,.191,.017],[s*.21,.047,.167,.011],[s*.187,.013,.161,.001],
    ],{caps:false});
    lock(cloth,white,[[s*.157,.206,.161,.019],[s*.223,.12,.159,.031],
      [s*.201,.041,.191,.012],[s*.179,-.041,.187,.011],[s*.197,-.089,.187,.006],
      [s*.24,-.087,.164,.001]],{caps:false});
    const plumes=fabricJoint(head,s>0?'ear_l':'ear_r',s*.204,-.064,.026);
    const tuft=paint(plumes).cloth;
    for(let i=0;i<4;i++) {
      const rim=[0xad88c8,0xffdfad,shell];
      leaf(tuft,rim[Math.min(2,i)],[0,0,0],[s*(.184+i*.034),-.22+i*.069,-.016*i],
        .066,[s*.161,.461,1],.33);
    }
    flower(rig,head,s*.237,.182,.179,.117,{palette:jasmine,pitch:-.452,yaw:s*.659});
    const antenna=joint(head,s>0?'feeler_l':'feeler_r',s*.114,.228,.087);
    const branch=paint(antenna);
    const bow=(t,u=0)=>[s*(.184*t+.134*t*t+u),.456*t-.116*t*t-u*.64,.063*t];
    branch.metal.tube(gold,Array.from({length:7},(_,i)=>[...bow(i/6),.022-i*.003]),5);
    for(let i=1;i<11;i++) {
      const t=i/11;
      const fork=.018+.061*Math.sin(t*Math.PI);
      for(const side of sides) {
        const u=side*fork;
        branch.light.triangle(moon,[...bow(t-.034),gold],[...bow(t+.088,u),white],[...bow(t+.024),moon]);
      }
    }
    const tip=joint(antenna,'feeler_tip',...bow(.38));
    branch.bend={child:tip,weight:(_,y)=>ease(.083,.36,y)};
    before.push(({step,bank,time,motion,wind,spell,down,surge})=>{
      plumes.rotation.z=s*(.078+.113*spell-.214*step)+.113*bank;
      antenna.rotation.set(-.417*step+.046*Math.sin(time*4.111)*motion-.163*wind+.123*spell,
        s*.136*step,s*(.194+.077*Math.cos(time*3.244+s)*motion-.186*spell-.469*down)+.167*bank);
      tip.rotation.set(-.183*step+.083*motion*Math.sin(time*5.13+s),0,
        s*(.119*surge+.093*Math.cos(time*3.244+s-.94)*motion));
    });
  }
  for(const s of sides) {
    const tendril=fabricJoint(head,'tendril',s*.219,-.107,-.046);
    const strand=paint(tendril).cloth;
    lock(strand,hair,[[0,.021,.086,.064],[s*.046,-.081,.184,.061],
      [s*.025,-.189,.244,.049],[s*.048,-.264,.269,.043],[s*.063,-.334,.258,.041],
      [s*.016,-.421,.176,.029],[s*.038,-.461,.153,.017],[s*.089,-.427,.161,.002]]);
    before.push(({step,bank,wind,spell,breath})=>{
      tendril.rotation.set(.021+.26*step-.117*spell,-s*.041,s*.137+.19*bank+.061*breath+.131*wind);
    });
  }
  const mane=fabricJoint(head,'silk_curls',0,.097,-.143);
  const locks=paint(mane).cloth;
  for(let i=-3;i<=3;i++){
    const x=i*.071,t=Math.abs(i)/3;
    lock(locks,i%2?wisteria:hair,[
      [x,.164,-.091,.063],[x*1.11,.049,-.139,.099],[x*1.37,-.112,-.097,.09],
      [x*1.278,-.264,-.183,.104],[x*1.47,-.37,-.231,.07],
      [x*1.183,-.574+t*.098,-.168,.059],[x*1.419,-.648+t*.157,-.244,.021],
      [x*1.264,-.57+t*.123,-.301,.002],
    ],{caps:false});
  }
  for(const s of sides) {
    lock(locks,hair,[[s*.176,.113,-.081,.061],[s*.212,.016,-.188,.076],
      [s*.126,-.076,-.219,.066],[s*.051,-.08,-.206,.051],[0,-.094,-.224,.023]]);
    lock(locks,shell,[[s*.051,.14,-.077,.061],[s*.028,.023,-.161,.077],
      [s*.064,-.073,-.234,.054],[s*.118,-.19,-.226,.051],[s*.164,-.264,-.207,.023]]);
  }
  for(let i=0;i<3;i++){
    flower(rig,mane,(i-1)*.183,-.119-.076*Math.abs(i-1),-.258,.081,{palette:jasmine,yaw:Math.PI});
  }
  star(light,moon,.012,.144,.233,.021,.044);
  lock(cloth,shell,[[.116,.231,.157,.064],[.074,.267,.199,.07],[.027,.293,.204,.057],
    [-.036,.284,.231,.046],[-.066,.258,.241,.039],[-.077,.207,.251,.028],
    [-.071,.163,.244,.018],[-.102,.13,.211,.001]]);
  const ends=fabricJoint(mane,'curls_end',0,-.23,-.14);
  paint(mane).bend={child:ends,weight:(_,y)=>ease(.107,.609,-y)};
  before.push(({bank,step,time,motion,spell,surge})=>{
    mane.rotation.x=.121+.177*step+.143*spell;
    mane.rotation.z=.097*Math.cos(time*2.781)*motion+.223*bank;
    ends.rotation.set(.233*step+.143*surge,.188*spell,.142*Math.cos(time*2.781-.91)*motion);
  });
}

function silk(rig) {
  const {paint,pair,build,before,body,pelvis,livery}=rig;
  const {cloth,metal,light}=paint(body);
  cloth.stack(wine,[
    [-.036,.241,.19],[.051,.213,.179],[.188,.179,.137],[.349,.257,.197,.021],
    [.439,.253,.178,.011,0,wisteria],[.497,.246,.169],[.568,.133,.1],
    [.691,.096,.096,0,0,skin],
  ],10);
  for(const s of sides) {
    metal.tube(gold,[
      [s*.136,.521,.124,.027],[s*.147,.442,.211,.021],
      [s*.059,.321,.234,.033],[s*.09,.218,.146,.019],[0,.086,.178,.012],
    ],4);
  }
  gem(metal,gold,0,.354,.244,.111,.131,.038);
  gem(metal,night,0,.354,.266,.088,.111,.031);
  moonMark(light,[0,.364],.083,(x,y,c)=>[x,y,.304,c],moon,white);
  cloth.stack(livery.flag,[[.001,.231,.193],[.036,.243,.211],[.107,.221,.184],
    [.12,.211,.172,0,0,gold]],10,{warp(p,a){p[1]+=.033*Math.sin(a+.319);}});
  gem(light,livery.gem,0,.073,.219,.042,.06,.021,4);
  const skirt=fabricJoint(pelvis,'petal_skirt',0,.049,0);
  const fabric=paint(skirt).cloth;
  fabric.stack(wisteria,[
    [-.613,.391,.371,-.119,0,wine],[-.563,.406,.381,-.103,0,peach],
    [-.514,.384,.336,-.086,0,cream],[-.283,.323,.306,-.031],[-.046,.219,.191],
  ],14,{warp(p,a,i,j){
    p[1]+=(.229*Math.cos(a)+.061*(j%2))*(1-i*.25);
    p[3]=shade(p[3],j%2?.677:1.094);
  }});
  for(let i=0;i<10;i++){
    const a=TAU*i/10,x=Math.sin(a),z=Math.cos(a);
    leaf(fabric,i%2?shell:lavender,[x*.224,0,z*.183],
      [x*.416,-.429+.147*z,z*.442-.039],.16,[x,.161,z],.471);
  }
  const petals=fabricJoint(skirt,'silk_petals',0,-.201,0);
  paint(skirt).bend={child:petals,weight:(_,y)=>ease(.054,.433,-y)};
  before.push(({step,bank,spell,time,motion,wind,surge})=>{
    skirt.rotation.set(.038+.183*step+.073*spell,.048*Math.sin(time*2.72)*motion,.173*bank);
    petals.rotation.set(.217*step+.058*Math.cos(time*6.161)*motion,
      .186*surge+.097*Math.sin(time*2.72-.84)*motion,.311*bank);
    petals.scale.set(1+.231*spell+.129*wind,1-.124*surge,1+.28*spell);
  });
  const {upper:u,fore:l,shin:k,thigh:t}=build;
  for(const {arm,fore,thigh,shin,foot,s} of pair) {
    const a=paint(arm),b=paint(fore);
    a.cloth.stack(cream,[[-u-.044,.061],[-u,.08,undefined,0,0,mauve],
      [-.164,.118],[-.099,.123,undefined,0,0,livery.flag],[.078,.119]],7);
    for(let i=0;i<5;i++){
      const angle=TAU*i/5,x=Math.sin(angle),z=Math.cos(angle);
      leaf(a.cloth,i%2?cream:shell,[0,.074,0],[s*.101+x*.178,-.164+s*.073*x,z*.181],.1,[x,.75,z]);
    }
    for(let i=0;i<3;i++) {
      const x=s*.047*i;
      leaf(a.metal,i===1?moon:gold,[x*.46,.039,.091],[s*.082+x,-.107+i*.024,.148-i*.015],
        .033,[s*.407,.461,1],.253);
    }
    b.cloth.stack(lavender,[[-l,.081,undefined,0,0,gold],[-l+.073,.089],
      [-.122,.097,undefined,0,0,shell],[-.067,.124],[.026,.076]],7);
    paint(thigh).cloth.stack(wine,[[-t-.029,.066],[-t+.051,.096],[-.166,.13],[.036,.106]],6);
    paint(shin).cloth.stack(wisteria,[[-k-.034,.061],[-k+.046,.066],[-.161,.099],
      [-.091,.11,undefined,0,0,cream],[.033,.083]],6);
    paint(foot).cloth.stack(wine,[[-.117,.063,.121,.119,0,gold],[-.07,.087,.159,.097],
      [.005,.083,.121,.013],[.062,.068,.077,-.009]],6);
    gem(paint(foot).metal,gold,0,.013,.148,.034,.066,.047,4);
  }
  gloves(rig,{palm:skin,fingers:skin,cuff:gold,open:[1],width:.797});
}

function spindle(rig) {
  const {paint,before,right,left}=rig;
  const staff=joint(right.hand,'weapon');
  const {metal}=paint(staff);
  metal.stack(gold,[[-.317,.007],[-.241,.076],[-.132,.046],[.108,.041],[.27,.028]],7);
  const spool=joint(staff,'spindle',0,.292,0);
  const core=paint(spool);
  core.cloth.stack(lavender,[[-.147,.084],[-.129,.127],[-.059,.134,undefined,0,0,shell],
    [.109,.121,undefined,0,0,hair],[.161,.047,undefined,0,0,peach]],8,{
    warp(p,a,i){if(i>1&&i<4)p[1]+=.038*Math.sin(a*2);},
  });
  for(const s of sides)core.metal.stack(gold,[
    [s*.119,.157],[s*.147,.154,undefined,0,0,moon],[s*.187,.069],
  ],8);
  crystal(core.light,[lavender,wine,white],0,.294,0,.079,.149);
  // Silver Thread is wound onto the spindle as up to three gold bands.
  for(let i=0;i<3;i++) {
    const band=joint(spool,'silk_band_'+(i+1),0,(i-1)*.071,0);
    paint(band).light.stack(moon,[[-.021,.133,undefined,0,0,mauve],[.004,.146],[.027,.136,undefined,0,0,sun]],
      8,{caps:false});
    before.push(({threads,wind,down})=>{
      band.scale.setScalar((threads>i ? 1+.06*wind:.001)*(1-down));
    });
  }
  joint(staff,'socket_muzzle',0,.641,0);
  const bobbin=joint(left.hand,'stitch',0,.163,.096);
  star(paint(bobbin).light,moon,0,0,0,.118,.166);
  joint(bobbin,'socket_ability',0,0,0);
  const tip=(point,hand,y,z)=>point.set(0,y,z).applyQuaternion(hand.quaternion).add(hand.position);
  filament(rig,p=>tip(p,right.hand,.279,.126),p=>tip(p,left.hand,.163,.096),{color:moon,sag:.146,width:.014});
  before.push(q=>{
    const {time,motion,spell,surge,down,wind,strike}=q;
    spool.rotation.y=time*2.782*motion-wind*1.637+strike*1.33+spell*3.34+q.fan*TAU;
    bobbin.scale.setScalar((.813+.192*Math.sin(time*3.24)*motion+.517*spell+.351*surge+.655*q.float)*(1-down));
  });
}

function dance({body,pelvis,head,pair,left,right,build,before}) {
  before.push(q=>{
    const {time,motion,step,spell,surge,loose,down,bank,hurt,wind,strike,tuck,rebound,stitch,ribbon,call}=q;
    const glide=step*(1-Math.min(1,wind+strike+spell+tuck));
    const needle=stitch*ease(.548,.22,1-q.cast);
    const pull=stitch*surge;
    const wing=Math.sin(time*6.161-1.21)*motion;
    const lift=wing*.057+.103*call+.115*wind-.063*strike-.088*q.gather+.164*q.float
      +.049*glide+.083*rebound-.105*tuck+.093*pull+.067*call*surge;
    const turn=Math.sin(time*2.78)*motion;
    const lean=(.059*turn-.893*bank)*(1-.863*spell)+.119*wind-.091*strike+.109*rebound+.175*tuck-.081*stitch;
    body.position.y=pelvis.position.y=build.hip+lift;
    body.position.x=pelvis.position.x=.023*turn;
    body.position.z=pelvis.position.z=-.036*wind-.053*tuck+.063*strike-.067*rebound;
    body.rotation.set(-.028+.107*step+.088*glide-.151*wind+.192*strike-.129*call+.128*ribbon
      -.137*hurt*(1-.786*spell)+.117*tuck,
      .134-.53*wind+.462*strike-.289*stitch-.389*ribbon,lean);
    pelvis.rotation.set(.118*step,-.123*turn,.516*lean);
    head.rotation.y=-.834*body.rotation.y;
    head.rotation.x-=.047+.112*call-.144*needle+.048*glide;
    head.rotation.z=-.7*lean;
    for(const {foot,s} of pair){
      const fly=1-down;
      const trail=Math.sin(time*2.781-.79+s*.648)*motion;
      foot.position.set(s*(.099+.022*turn)+.211*bank,build.ankle+fly*(.239+lift*.477+.041*s+.097*step),
        s*.117+(.084*trail-.252*step-.049+.078*wind-.116*strike*(1-step)+.117*rebound)*fly);
      foot.rotation.set((.612+.124*trail+.174*step)*fly,.174*s,.117*s*trail);
    }
    // A low looping stitch, a forward stream from the free palm and
    // a two-handed lift keep the bright strand clear of the face.
    reach(right.hand,-.458-.159*wind+.231*strike-.217*call-.066*ribbon+.177*stitch
        -.136*rebound+.115*tuck-.052*glide+.107*needle-.154*pull,
      1.145+lift+.033*turn+.263*wind+.156*strike+.197*call+.227*ribbon-.047*stitch
        -.067*rebound+.136*tuck-.037*glide,
      .347+.038*step-.126*wind+.371*strike+.033*ribbon+.112*stitch-.073*call-.067*rebound+.069*glide,
      .236+.044*turn-.517*wind+1.072*strike+.219*ribbon+.513*stitch+.19*pull,
      .217-.319*wind-.128*strike+.073*stitch-.461*ribbon,
      .318+.092*turn-.319*strike-.516*stitch+.296*call+.317*rebound);
    reach(left.hand,.459-.228*wind+.066*strike+.257*call-.05*ribbon+.078*stitch
        -.143*rebound-.214*tuck+.079*glide-.167*needle+.107*pull,
      1.11+lift-.056*turn+.267*wind+.267*call+.139*surge+.118*stitch+.067*ribbon
        +.173*rebound+.226*tuck+.143*pull-.115*surge*ribbon,
      .411-.069*step+.069*wind-.199*strike+.261*ribbon+.14*stitch+.051*loose-.124*call
        +.173*rebound-.074*glide-.072*needle+.046*surge*ribbon,
      -.173-.071*turn-.213*wind-.254*call+.508*ribbon+.163*stitch,-.414+.359*call,.171*wind-.121*surge);
    if(q.triumph) {
      const {gather,fan}=q, reachOut=ease(0,.25,q.triumph);
      body.rotation.x+=.149*gather-.096*fan;
      head.rotation.x+=.161*gather+.055*fan;
      guide(right.hand,reachOut,-.185-.518*fan,1.027+lift+.292*fan,.521-.184*fan,
        .39-.57*fan,.21,-.06+.721*fan);
      guide(left.hand,reachOut,.19+.542*fan,1.151+lift+.372*fan,.54-.17*fan,
        -.164-.282*fan,-.284,-.115*fan);
    }
  });
}

const lastBeat=down=>ease(.028,.273,down)*ease(.748,.342,down);

function alight({body,pelvis,head,left,right},down) {
  const beat=lastBeat(down);
  pelvis.position.y+=.142*beat;
  body.position.y=pelvis.position.y;
  body.rotation.y+=.487*beat;
  body.rotation.z-=.193*beat;
  head.rotation.x+=.216*beat;
  guide(left.hand,beat,.212,1.041,.454,-.185,-.515,-.071);
  guide(right.hand,beat,-.31,1.18,.352,.312,.197,.377);
}

export function moth(foe) {
  const rig=figure('vesper',foe,{hip:.993,span:.266,shoulder:.478,neck:.824,
    upper:.359,fore:.362,thigh:.408,shin:.419,ankle:.112,stance:.137,scale:1.026});
  rig.collapse=alight;
  rig.before.push(sweep);
  wings(rig);
  curls(rig);
  silk(rig);
  spindle(rig);
  dance(rig);
  return rig.finish();
}
