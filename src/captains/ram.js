import { figure, reach, ease } from './rig.js';
import { joint, fabricJoint, shade, TAU, sides } from './sculpt.js';
import { cloak, gem, gold, brass, sun, ink, gloves, sleeves, tunic } from './tailor.js';
import { lock } from './faces.js';
import { spaulders, sunburst } from './regalia.js';

const navy=0x21215d, robe=0x3444a1, steel=0x6e758f, iron=0x363653;
const parchment=0xffdfa5, fleece=0xdfb680, ivory=0xffefcf, shadow=0x90613c;
const bronze=0xb97234, umber=0x5e3226, amber=0xf8ac31;

// A continuous forward curl from the temple. Paired rings pick out the
// growth ridges. The final turn coils toward the viewer above the cheek.
function horns({head,paint}) {
  for(const s of sides) {
    const root=joint(head,s<0?'horn_r':'horn_l');
    const {metal}=paint(root);
    const coil=[];
    for(let i=0;i<=36;i++) {
      const t=i/36, a=Math.PI-t*TAU*1.382;
      const radius=.37-.251*t;
      const x=s*(.463+.126*t+Math.cos(a)*radius);
      const y=.077-.149*t+Math.sin(a)*radius;
      const z=-.146+.089*Math.sin(a*.52)+.553*ease(.053,.916,t);
      const w=(.191-.047*t-.136*t*t)*(i%2?.899:1.036);
      const color = i===36?gold:t>.813?(i%2?bronze:gold):(i%2?0x452625:0x935026);
      coil.push([x,y,z,w,w*.972,color]);
    }
    metal.tube(bronze,coil,7,{axis:[0,0,1],warp(p,a,i,j){
      p[3]=shade(p[3],(j%3===1?.692:1.173)+.161*Math.sin(a)+.118*Math.cos(3.41*i+.467*j));
    }});
  }
}

function face(rig) {
  const {head,paint,before}=rig;
  const {cloth}=paint(head);
  const pink=0x885848;
  cloth.stack(fleece,[
    [-.279,.12,.151,.026,0,shadow],[-.205,.23,.211,.014],
    [-.101,.303,.24,-.002],[.028,.317,.257],[.109,.297,.265,.011,0,parchment],
    [.239,.261,.234,-.02],[.311,.187,.19,-.024,0,ivory],
  ],12,{caps:false});
  // The long bridge and overlapping lower jaw are shaped independently so
  // the mouth can open when the horns lower and the charge begins.
  cloth.stack(parchment,[
    [-.14,.116,.079,.351,0,shadow],[-.112,.164,.113,.331],
    [-.039,.153,.136,.326],[.061,.121,.151,.286,0,fleece],
    [.146,.106,.123,.231],[.198,.085,.096,.191,0,ivory],
  ],10,{caps:false});
  cloth.stack(pink,[
    [-.059,.044,.03,.458,0,umber],[-.031,.106,.058,.437],
    [.016,.124,.049,.426],[.042,.076,.031,.406,0,shadow],
  ],9);
  const jaw=fabricJoint(head,'wool_beard',0,-.121,.231);
  const lower=paint(jaw);
  lower.cloth.stack(parchment,[[-.147,.096,.081,.059,0,shadow],[-.079,.167,.134,.086],
    [-.023,.174,.146,.091],[.008,.129,.137,.085,0,umber]],9);
  for(const s of sides){
    cloth.oval(ink,s*.063,-.002,.466,.038,.023,.024,6,3);
    cloth.tube(shadow,[[0,-.032,.49,.007],[0,-.084,.476,.007],
      [s*.061,-.121,.441,.011],[s*.131,-.131,.392,.004]],4);
    const eye=joint(head,s<0?'eye_r':'eye_l',s*.168,.061,.265,0,s*.623,s*.149);
    const iris=paint(eye);
    iris.cloth.oval(umber,0,0,0,.089,.061,.036,7,3);
    iris.cloth.oval(amber,0,-.002,.027,.059,.041,.032,7,3);
    iris.cloth.oval(ink,-s*.003,.002,.056,.041,.014,.012,6,3);
    iris.light.oval(ivory,-.008,.013,.069,.009,.009,.005,5,3);
    iris.cloth.tube(shadow,[[-s*.073,.009,.027,.006],[-s*.021,.029,.059,.012],
      [s*.034,.038,.052,.011],[s*.085,.014,.023,.003]],4,{caps:false});
    const ear=joint(head,s<0?'ear_r':'ear_l',s*.219,-.082,-.049);
    const shell=paint(ear).cloth;
    shell.tube(parchment,[[0,.043,0,.069,.033,fleece],[s*.112,.014,-.044,.091,.039],
      [s*.213,-.031,-.037,.077,.026,ivory],[s*.263,-.075,.046,.007,.01,fleece]],4,
      {axis:[0,1,0],caps:false});
    shell.facet(pink,[[s*.05,.043,.019],[s*.143,.076,.002],[s*.229,-.042,.006],[s*.13,-.037,.001]],
      [s*.127,.011,.009,fleece]);
    before.push(({time,hurt,down,wind,spell,reduced,motion,walk})=>{
      const blink=Math.max(0,1-Math.abs((time+1.07)%3.72-.124)/.112);
      eye.scale.y=Math.max(.047,.971-(reduced?0:blink)-.47*hurt-.961*down-.161*wind-.093*spell);
      ear.rotation.z=s*(.116*walk+.112*motion*Math.sin(time*3.1+s)-.34*hurt-.21*down);
      ear.rotation.y=-s*(.143*wind+.213*spell);
    });
    cloth.tube(fleece,[[s*.081,.047,.348,.012],[s*.143,.003,.293,.019],
      [s*.196,.011,.256,.014],[s*.231,.039,.218,.007]],4,{caps:false});
    lock(cloth,ivory,[[s*.071,.103,.332,.026],[s*.126,.123,.311,.048],
      [s*.204,.158,.267,.062],[s*.284,.161,.178,.046],[s*.347,.137,.074,.019]]);
    for(let i=0;i<4;i++) {
      const w=.037*i;
      lock(cloth,i%2?ivory:parchment,[
        [s*(.134+w),.031,.233-w*.713,.041],[s*(.167+w),-.099+.011*i,.264-w*.924,.083],
        [s*(.171+w),-.144,.24-w*.94,.061],[s*(.201+w),-.211-.047*Math.sin(i*2.4),.255-w*.847,.011],
      ],{caps:false});
    }
    for(let i=0;i<3;i++) {
      const x=.046*i, q=i*.031;
      lock(lower.cloth,i===1?parchment:ivory,[
        [s*x,-.034,.143,.061],[s*(x+.041),-.108,.169-q,.061],
        [s*(x+.013),-.187+.016*i,.137-q,.041],[s*(x+.052),-.246+.015*i,.16-q,.004],
      ],{caps:false});
    }
  }
  for(let i=-3;i<=3;i++){
    const x=i*.074,t=Math.abs(i)/3, z=.035*Math.sin(i*2.17);
    lock(cloth,i%2?parchment:ivory,[
      [x+.018,.161,.247-t*.109+z,.072],[x-.027,.268-t*.066,.184-t*.074,.094],
      [x+.017,.318+z-t*.031,.047,.112],[x*.886,.254+z,-.156,.098],
      [x*.913+.028,.092,-.239+z,.116],[x-.017,-.087,-.289,.095],
      [x*1.22,-.193+z,-.315,.009],
    ],{caps:false});
  }
  for(let i=-2;i<=2;i++) {
    const x=i*.076;
    lock(cloth,i%2?parchment:ivory,[
      [x,.224,.159,.062],[x-.061,.293,.179,.069],
      [x-.04,.349+.027*Math.sin(i*3.761),.092,.064],
      [x+.043,.34,.119,.042],[x+.069,.304,.153,.009],
    ],{caps:false});
  }
  for(const s of sides) {
    lock(cloth,fleece,[[s*.139,-.042,.229,.039],[s*.192,-.093,.257,.042],
      [s*.193,-.166,.26,.037],[s*.139,-.208,.267,.024],[s*.156,-.247,.256,.007]],{caps:false});
    lock(cloth,parchment,[[s*.159,.014,-.236,.071],[s*.244,-.132,-.244,.068],
      [s*.221,-.206,-.247,.054],[s*.303,-.234,-.229,.008]],{caps:false});
  }
  const tufts=fabricJoint(jaw,'fleece_tip',0,-.104,.084);
  lower.bend={child:tufts,weight:(_,y)=>ease(.066,.239,-y)};
  before.push(({spell,skill,wind,hurt,surge,time,motion,walk,step})=>{
    const shout=(skill==='horn_rush'?1:.38)*spell;
    tufts.rotation.set(.201*step-.229*surge+.102*Math.cos(time*3.01)*motion,.069*wind,.193*walk);
    jaw.rotation.x=.057+.042*Math.sin(time*2.66)*motion+.276*shout+.091*wind+.14*hurt+.066*surge;
  });
  horns(rig);
}

function hooves({pair,paint,build}) {
  for(const {s,thigh,shin,foot} of pair) {
    const upper=paint(thigh), lower=paint(shin), hoof=paint(foot);
    upper.cloth.stack(iron,[[-build.thigh-.029,.117],[-build.thigh+.067,.148],
      [-.13,.176],[.064,.139]],8);
    lower.metal.stack(steel,[[-build.shin-.019,.104],[-.268,.121],
      [-.19,.161],[-.094,.168],[-.052,.181,undefined,0,0,gold],
      [.024,.173,undefined,0,0,bronze],[.061,.12,undefined,0,0,iron]],8,{
      warp(p,a,i){if(i>3)p[1]+=.078*Math.cos(a);},
    });
    lower.metal.stack(bronze,[[-.268,.141],[-.247,.146,undefined,0,0,gold],[-.217,.145]],8);
    gem(lower.metal,gold,0,-.111,.164,.059,.133,.028,5);
    lower.metal.stack(umber,[[-build.shin-.038,.124,undefined,0,0,bronze],[-build.shin-.014,.13],
      [-build.shin+.012,.133]],8);
    lower.cloth.stack(fleece,[[-build.shin-.024,.129],[-.296,.142],[-.233,.119,undefined,0,0,shadow]],9,{
      warp(p,a,i,j){if(i===0&&j%2===0)p[1]-=.016;},
    });
    hoof.cloth.stack(umber,[[-build.ankle,.116,.114,-.043],[-.041,.137,.119,-.021],[.04,.098,.093,-.013]],8);
    for(const k of sides) {
      hoof.metal.stack(iron,[[-build.ankle,.081,.143,.114,k*.087,ink],
        [-.084,.086,.153,.107,k*.086],[-.018,.071,.113,.062,k*.062],
        [.009,.054,.097,.027,k*.06,0x231b2c]],7);
    }
  }
}

function armor(rig) {
  const {paint,body,pair,livery}=rig;
  tunic(rig,{shirt:steel,hem:navy,sash:livery.flag,edge:gold,width:1.228,length:.231,plate:true});
  const {cloth,metal}=paint(body);
  cloth.stack(fleece,[[.457,.169], [.597,.202], [.731,.185,undefined,0,0,parchment],
    [.813,.137]],9,{warp(p,a,i,j){if(i===1&&j%2)p[1]-=.091;}});
  for(const s of sides) {
    cloth.tube(robe,[
      [s*.377,.521,.026,.132],[s*.29,.483,.231,.111],[s*.116,.372,.318,.084],
      [s*-.13,.274,.313,.091],[s*-.281,.149,.187,.044],
    ],6);
    metal.tube(gold,[[s*.314,.419,.237,.015],[s*.132,.308,.38,.017],[-s*.091,.223,.341,.014],
      [-s*.249,.117,.238,.01]],5);
  }
  metal.oval(bronze,0,.316,.387,.131,.131,.041,10,4);
  sunburst(metal,0,.316,.421,.127,{count:9,edge:gold,core:sun});
  for(const {s,arm} of pair) {
    const plate=paint(arm);
    plate.cloth.stack(livery.flag,[[-.326,.144],[-.236,.151],[-.137,.158]],8);
    plate.metal.tube(gold,[[0,.084,.164,.016],[s*.154,.061,.203,.026],
      [s*.223,.02,.136,.031],[s*.252,.021,.094,.013]],5);
  }
  spaulders(rig,{plate:steel,border:gold,liner:bronze,width:1.234,layers:1,point:.058});
  const mantle=cloak(rig,{fabric:robe,border:gold,width:.681,length:.996,split:.035,
    ornament({metal},point) {
      for(const s of sides){
        const at=(u,t,z,c)=>[...point(u*s,t,z),c];
        // Repeat the horns of the shield on the moving folds. The light
        // strand follows the ridge of each embroidered turn.
        const curl=[];
        for(let i=0;i<=12;i++){
          const t=i/12, a=3.31-TAU*1.014*t, r=.268-.185*t, w=.068-.053*t;
          curl.push([-1,0,1].map(u=>at(.29+(r+w*u)*Math.cos(a),
            .463-.817*(r+w*u)*Math.sin(a),u?.041:.063,u>0?bronze:u<0?gold:sun)));
        }
        metal.patch(gold,curl,{flip:s<0});
        metal.facet(gold,[at(0,.432,.044,gold),at(.147,.469,.039,bronze),
          at(.119,.638,.048,gold),at(0,.744,.043,sun)],at(.046,.569,.071,gold));
      }
    }});
  mantle.position.z-=.053;
}

function shield({left,paint,livery}) {
  const helm=joint(left.hand,'sun_buckler',0,.028,.141);
  helm.scale.setScalar(.929);
  const {metal,cloth,light}=paint(helm);
  const row=(r,z,c)=>Array.from({length:16},(_,i)=>{
    const a=TAU*i/16;
    return [r*Math.cos(a),r*Math.sin(a),z,i%2?shade(c,.856):c];
  });
  // A backing and bent handle bridge the gap between rim and fist.
  cloth.patch(umber,[row(.004,-.013,iron),row(.175,-.041,umber),row(.315,-.066,bronze)],{closed:true});
  const grip=paint(left.hand);
  grip.cloth.stack(umber,[[-.175,.049],[.178,.049]],6,{caps:false});
  for(const s of sides) {
    grip.metal.tube(bronze,[[0,s*.163,0,.051],[0,s*.188,.029,.054],
      [0,s*.167,.124,.052]],4,{caps:false});
  }
  metal.patch(bronze,[
    row(.314,-.066,umber),row(.472,-.036,bronze),row(.508,0,gold),
    row(.504,.068,gold),row(.462,.086,bronze),row(.412,.084,gold),
    row(.389,.053,umber),
  ],{closed:true});
  cloth.patch(navy,[
    row(.419,.042,navy),row(.337,.066,robe),row(.228,.104,livery.lining),row(.126,.128,navy),
  ],{closed:true});
  for(let i=0;i<8;i++) {
    const a=TAU*i/8;
    const x=Math.cos(a)*.457,y=Math.sin(a)*.457;
    metal.facet(gold,[[x-.033,y,.085],[x,y-.034,.085],[x+.033,y,.085],[x,y+.034,.085]],
      [x,y,.123,sun]);
  }
  metal.oval(bronze,0,0,.107,.184,.184,.119,8,4);
  sunburst(metal,0,0,.196,.192,{count:10,edge:gold,core:sun});
  gem(light,livery.gem,0,0,.233,.058,.079,.048,5);
  for(const s of sides) {
    const spiral=[];
    for(let i=0;i<10;i++) {
      const t=i/9,a=2.683-t*TAU;
      spiral.push([s*(.194+(.163-.104*t)*Math.cos(a)),.112+(.176-.127*t)*Math.sin(a),
        .141,.043-.032*t,.034-.019*t,i%2?bronze:gold]);
    }
    metal.tube(gold,spiral,5,{axis:[0,0,1]});
    metal.facet(gold,[[0,-.391,.081,sun],[s*.192,-.176,.124,gold],
      [s*.143,-.074,.147,bronze],[0,-.126,.173,gold]],[s*.059,-.181,.177,sun]);
  }
  joint(helm,'socket_ability',0,0,.276);
  left.rest={x:-1.498,y:-.236,z:0,width:.854};
}

function bell({right,paint,before}) {
  const maul=joint(right.hand,'weapon');
  right.rest={x:-1.496,y:.406,z:0,height:.245,width:.838};
  const {metal,cloth}=paint(maul);
  cloth.stack(umber,[[-.276,.049],[-.149,.061],[.134,.059],[.461,.073]],7);
  metal.stack(bronze,[[-.269,.032],[-.228,.093],[-.178,.087,undefined,0,0,gold],
    [-.142,.061,undefined,0,0,iron]],7);
  metal.stack(gold,[[.135,.069],[.166,.102],[.22,.077,undefined,0,0,bronze]],8);
  const bell=joint(maul,'bell',0,.543,0,Math.PI/2);
  const cast=paint(bell);
  cast.metal.stack(bronze,[[-.259,.118],[-.207,.193],[-.141,.209,undefined,0,0,gold],
    [.023,.22],[.118,.26,undefined,0,0,gold],[.147,.291,undefined,0,0,brass],
    [.273,.309,undefined,0,0,gold],[.305,.249,undefined,0,0,bronze],
    [.059,.181,undefined,0,0,umber],[-.203,.073,undefined,0,0,ink]],10,{caps:false});
  for(let i=0;i<6;i++) {
    const a=i*TAU/6;
    const mark=joint(bell,'engraving',Math.sin(a)*.217,-.02,Math.cos(a)*.217,0,a);
    paint(mark).metal.facet(steel,[[0,-.124,.004,iron],[-.068,-.033,.013,steel],
      [-.054,.038,.021,steel],[0,.099,.032,gold],[.054,.038,.021,steel],[.068,-.033,.013,iron]],
      [0,-.018,.049,0x8997c6]);
  }
  const clapper=joint(bell,'clapper');
  const inset=paint(clapper);
  inset.metal.stack(iron,[[-.219,.061],[-.091,.043],[.136,.043],[.174,.074]],6);
  inset.metal.oval(sun,0,.201,0,.091,.091,.091,7,4);
  joint(bell,'socket_muzzle',0,.26,0);
  before.push(({step,walk,strike,wind,spell,time,motion,recovery,cast,skill})=>{
    // The clapper trails the arc, then rebounds against the inside lip.
    const contact=skill==='bell_quake_impact'?spell:0;
    const recoil=ease(1,.916,recovery)*ease(0,.685,recovery);
    const rattle=contact?Math.sin((.614-cast)*14.6)*ease(.681,.543,cast):0;
    clapper.rotation.x=.046*Math.cos(3.18*time)*motion+.154*walk+.319*wind-.41*strike+
      .228*(spell-contact)+.459*recoil*Math.cos((1-recovery)*10.12)+contact*(.268+.241*rattle);
    clapper.rotation.z=.194*step+.148*walk+.173*wind-.139*strike;
  });
}

function posture({body,pelvis,head,left,right,before}) {
  before.push(q=>{
    const {step,breath,skill,cast,spell,loose}=q;
    const rush=skill==='horn_rush'?spell:0;
    const wall=skill==='iron_fleece'?spell:0;
    const slam=skill==='bell_quake_impact'?spell:0;
    const toll=spell-rush-wall-slam;
    // Keep the bell outside the curl of the horn. On the delayed slam
    // there is a short catch at the shoulder before its rim drops.
    const arc=ease(.393,.984,q.charge);
    const swing=ease(0,.437,q.charge)*(1-arc)*q.weight;
    const strike=Math.max(q.hold,arc*q.weight);
    const catchBell=slam*ease(.37,.109,1-cast);
    const impact=slam*ease(.096,.407,1-cast);
    const lift=swing+.834*toll+.561*catchBell;
    const drop=strike+impact;
    const steady=Math.max(lift,drop,spell);
    const run=step*(1-steady);
    const stride=q.walk*(1-steady);
    const guard=wall+.283*rush;
    const weight=.117*rush+.092*wall+.063*lift+.108*strike+.183*impact;
    body.position.y-=weight;
    pelvis.position.y=body.position.y;
    body.position.y-=.037*impact;
    body.position.x*=1-.618*steady;
    body.position.z+=.033*strike+.138*impact;
    body.rotation.x=body.rotation.x*(1-.84*steady)+.066+.081*run+.317*rush-.147*lift+
      .241*drop+.196*impact;
    body.rotation.y=body.rotation.y*(1-steady)-.177-.513*lift+.643*drop-.203*wall+.212*loose;
    body.rotation.z=body.rotation.z*(1-.82*steady)+.093*lift-.109*drop;
    head.rotation.y-=.815*body.rotation.y;
    head.position.y=.795+.043*run+.029*drop+.077*impact;
    head.rotation.x-=.122+.028*run-.312*rush+.059*lift-.056*drop-.096*step*steady;
    // The knees turn outward to make room for a deep crouch.
    const stance=.383+rush*.294+drop*.461;
    right.knee.x=-stance;
    left.knee.x=stance;
    left.elbow.set(.786,-.481,-.79);
    right.elbow.set(-.916,-.604,-.537);
    reach(left.hand,.576+.048*stride-.178*lift+.199*drop-.396*guard,
      .93+.054*stride+.068*wall-.124*rush+.064*lift-.188*drop,
      .54+.038*stride+.121*lift-.423*drop+.241*guard+.134*rush,
      .221+.087*stride-.164*guard+.513*drop,.445-.54*guard+.391*drop-.303*lift,-.114*stride-.09*wall);
    reach(right.hand,-.644-.051*stride-.187*lift+.374*strike+.247*impact+.063*loose-.014*wall,
      .849-.066*stride+.027*breath*(1-impact)+.363*lift+.125*strike-.539*impact-.101*rush-.126*loose,
      .434-.059*stride-.383*lift+.374*strike+.191*impact+.113*rush-.038*guard+.044*run,
      .881+.084*stride-1.252*lift+.228*strike+.69*impact+.118*rush+.179*loose,
      -.343+.258*lift+.381*drop+.248*loose-.051*rush,.416+.815*lift-.416*drop-.08*wall-.139*loose);
  });
}

export function ramKnight(foe) {
  const rig=figure('torren',foe,{hip:.778,span:.399,stance:.205,shoulder:.46,neck:.792,
    upper:.391,fore:.376,thigh:.332,shin:.347,ankle:.139,step:.391,scale:1.148,seat:.419});
  face(rig);
  hooves(rig);
  armor(rig);
  sleeves(rig,{shirt:iron,bracer:steel,trim:gold,armor:true,width:1.186});
  gloves(rig,{palm:umber,fingers:steel,cuff:gold,width:1.178,armored:true});
  bell(rig);
  shield(rig);
  posture(rig);
  return rig.finish();
}
