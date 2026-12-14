import { ease, figure, guide, reach } from './rig.js';
import { fabricJoint, joint, mix, shade, sides } from './sculpt.js';
import { boots, cloak, gem, gloves, sleeves, tunic, gold, brass, sun, silver, slate, ink } from './tailor.js';
import { spaulders, collar, tabard } from './regalia.js';
import { courtBlade, leafShield, greaves, tassets } from './armory.js';

const pearl=0xa6bed7, metalBlue=0x55708e, iron=0x283e60;
const teal=0x048595, sea=0x13bcbc, tide=0x123456;

function plumage({ head,paint,before }) {
  const plume=fabricJoint(head,'plume',0,.277,-.034);
  plume.scale.set(1.079,.93,.89);
  const {metal}=paint(head);
  metal.stack(gold,[
    [.226,.061,.09,-.048],[.293,.081,.117,-.046],[.329,.069,.096,-.042,0,sun],
  ],7);
  const crest=paint(plume).cloth;
  const curl=fabricJoint(plume,'plume_tip',0,.147,-.276);
  paint(plume).bend={child:curl,weight:(_,y,z)=>ease(.117,.654,-z+.031*y)};
  const spine=[
    [0,.04,0,.067,.064,tide],[0,.146,-.021,.114,.097,teal],
    [0,.233,-.116,.139,.128,teal],[0,.256,-.296,.153,.154,teal],
    [0,.159,-.451,.151,.144,tide],[0,.008,-.522,.129,.111,tide],
    [0,-.147,-.51,.095,.085,tide],[0,-.261,-.543,.058,.041,teal],
    [0,-.331,-.664,.004,.006,tide],
  ];
  crest.tube(teal,spine,8,{warp(p,a){p[3]=shade(p[3],1+.44*Math.cos(4*a));}});
  for(const s of sides) {
    crest.tube(teal,[
      [s*.033,.053,.02,.018,.033],[s*.078,.162,.041,.042,.059,sea],
      [s*.104,.296,-.059,.063,.058,teal],[s*.112,.348,-.244,.073,.067,teal],
      [s*.144,.293,-.418,.062,.056,teal],[s*.139,.129,-.566,.056,.065,teal],
      [s*.137,-.038,-.617,.039,.033,teal],[s*.056,-.121,-.697,.006,.004,tide],
    ],5);
    crest.tube(sea,[
      [s*.042,.082,.07,.014],[s*.091,.193,.088,.019],
      [s*.122,.316,-.029,.017],[s*.142,.384,-.189,.014],
      [s*.16,.369,-.352,.002],
    ],4);
    crest.tube(teal,[
      [s*.04,.072,.003,.017],[s*.144,.173,-.131,.036],
      [s*.167,.188,-.271,.044],[s*.16,.101,-.419,.039],
      [s*.144,-.131,-.491,.023],[s*.182,-.244,-.592,.004],
    ],5);
    // Short down lifts above the crest. The longer pinions trail past
    // the helmet, with a paler turquoise stripe on the outer curl.
    crest.tube(teal,[
      [s*.057,.113,.021,.034],[s*.089,.245,.039,.031,.039,sea],
      [s*.078,.346,-.066,.041],[s*.064,.397,-.213,.052],
      [s*.087,.369,-.354,.047],[s*.031,.288,-.484,.024,.036,teal],
      [s*.009,.13,-.597,.003],
    ],5,{caps:false});
    crest.tube(tide,[
      [s*.094,.082,.037,.017],[s*.136,.174,-.037,.036,.039,teal],
      [s*.193,.273,-.161,.039],[s*.226,.218,-.36,.023,.026,teal],
      [s*.219,.096,-.537,.012],[s*.193,.072,-.592,.002],
    ],5,{caps:false});
    crest.tube(teal,[
      [s*.106,.173,-.339,.028],[s*.181,.101,-.423,.044,.051,tide],
      [s*.159,-.029,-.538,.038],[s*.193,-.183,-.571,.032,.053,tide],
      [s*.148,-.273,-.619,.016],[s*.076,-.297,-.749,.003],
    ],5,{caps:false});
    crest.tube(sea,[
      [s*.118,.271,-.31,.009],[s*.171,.18,-.486,.021],[s*.176,.002,-.574,.016],
      [s*.173,-.106,-.579,.004],
    ],4,{caps:false});
  }
  before.push(({walk,step,wind,strike,breath,motion,time,down,phase,follow,spell,surge,hurt})=>{
    motion*=1-ease(.05,.853,down);
    plume.rotation.set(-.024*breath-.166*step+.119*wind-.168*strike+.066*walk+.59*down,
      .117*Math.sin(time*2.59)*motion+.237*walk-.18*strike+.202*hurt,.025*breath-.089*walk);
    curl.rotation.set(-.078*breath-.253*step+.158*strike-.41*follow+.176*spell-.22*surge+.209*hurt,
      .093*Math.sin(time*2.59-1.219)*motion+.364*step*Math.sin(phase*Math.PI*2-.94)+.171*wind-.398*follow,
      .198*walk+.182*wind-.09*strike);
  });
}

function greatHelm(rig) {
  const { paint,head,livery,before }=rig;
  const {cloth,metal}=paint(head);
  cloth.stack(ink,[
    [-.28,.157,.188,.012],[-.177,.233,.217,.017],
    [.062,.263,.278,.008],[.124,.254,.241,.009],
  ],10);
  const warp=(p,a,i)=>{
    const bridge=Math.max(0,Math.cos(a))**9;
    p[1]+=.011-.068*bridge*(i<4?1:.48);
    p[2]+=.028*bridge;
  };
  metal.stack(metalBlue,[
    [.054,.302,.324,0,0,iron],[.071,.307,.332,0,0,brass],
    [.095,.313,.334,0,0,sun],[.116,.303,.33,0,0,gold],
    [.149,.29,.304,0,0,pearl],[.218,.247,.249,-.019,0,metalBlue],
    [.261,.163,.183,-.047,0,pearl],[.274,.085,.094,-.068,0,iron],
  ],12,{flat:true,warp});
  metal.stack(iron,[
    [-.263,.231,.208,-.021,0,brass],[-.237,.272,.234,-.012,0,gold],
    [-.169,.287,.261,-.012,0,iron],[.014,.297,.281,-.01,0,metalBlue],
    [.117,.291,.283,0,0,pearl],
  ],10,{start:1.209,arc:Math.PI*2-2.418,caps:false,flat:true});
  // Paired folded faceplates taper into a low central keel. Leave an
  // open V at the eye line between the brow plate and the cheek guards.
  for(const s of sides) {
    const face=(x,y,z,c)=>[s*x,y,z,c];
    const course=(a,b,c,d,tint)=>[face(...a,tint),face(...b,tint),face(...c,tint),face(...d,tint)];
    metal.patch(pearl,[
      course([0,-.318,.289],[.129,-.259,.236],[.244,-.227,.148],[.281,-.218,.02],brass),
      course([0,-.291,.312],[.129,-.231,.264],[.242,-.202,.162],[.292,-.199,.023],gold),
      course([0,-.242,.315],[.123,-.208,.272],[.236,-.176,.176],[.293,-.162,.027],metalBlue),
      course([0,-.077,.336],[.128,-.021,.296],[.252,.011,.184],[.301,.015,.029],pearl),
      course([0,-.068,.331],[.134,-.013,.291],[.246,.022,.189],[.297,.026,.03],0xd5b074),
    ],{flat:true});
    cloth.patch(ink,[
      [face(0,-.089,.305),face(.135,-.031,.278),face(.256,.006,.175),face(.286,.004,.022)],
      [face(0,.018,.323),face(.134,.079,.284),face(.252,.113,.167),face(.288,.116,.027)],
    ]);
    const glint=joint(head,s>0?'visor_l':'visor_r');
    paint(glint).light.tube(livery.gem,[
      [s*.04,-.017,.319,.008],[s*.096,.011,.306,.013],
      [s*.168,.033,.264,.009],[s*.207,.04,.227,.002],
    ],4);
    before.push(q=>{
      const lit=.73+.073*q.breath+.25*q.wind+.496*q.spell+.394*q.surge;
      glint.scale.y=lit*(1-.999*q.down);
      glint.position.z=-.051*ease(.23,.71,q.down);
    });
    metal.tube(gold,[
      [s*.04,-.272,.299,.012],[s*.139,-.219,.264,.016],
      [s*.194,-.179,.227,.009],[s*.2,-.138,.218,.005],
    ],4);
    metal.tube(gold,[
      [s*.251,.1,.144,.022],[s*.218,.191,.159,.018],
      [s*.166,.258,.176,.013],[s*.158,.284,.18,.026,.029,brass],
      [s*.155,.323,.184,.036,.041,sun],[s*.149,.408,.177,.002,.004,gold],
    ],5);
    // A rolled lower edge turns into foliage at the visor hinge.
    metal.tube(gold,[
      [s*.278,-.206,.059,.012],[s*.294,-.165,.012,.017],
      [s*.297,-.119,-.019,.012],[s*.31,-.081,.006,.014],
      [s*.297,-.073,.058,.006],
    ],4);
    metal.tube(gold,[
      [s*.299,-.149,.028,.004],[s*.308,-.124,.069,.023],
      [s*.291,-.068,.088,.005],
    ],4);
    metal.tube(gold,[
      [s*.266,.017,.157,.013],[s*.286,-.031,.108,.012],
      [s*.294,-.082,.081,.018],[s*.272,-.122,.128,.006],
    ],4);
    metal.tube(gold,[
      [s*.078,.064,.349,.009],[s*.154,.089,.298,.012],
      [s*.244,.117,.208,.008],[s*.279,.142,.121,.003],
    ],4);
    gem(metal,gold,s*.301,-.006,.012,.029,.103,.067);
    for(let i=0;i<3;i++) {
      const x=.059+i*.032,z=.33-i*.012;
      cloth.tube(iron,[
        [s*x,-.116+i*.011,z,.004],[s*(x+.006),-.15+i*.013,z-.004,.008],
        [s*(x+.011),-.199+i*.022,z-.014,.005],
      ],4);
    }
  }
  metal.tube(gold,[
    [0,-.312,.293,.026,.017,brass],[0,-.243,.318,.021,.018],
    [0,-.072,.341,.025,.021],[0,-.013,.36,.029,.023,sun],[0,.051,.361,.032,.026],
    [0,.129,.316,.021,.019],[0,.202,.258,.018,.016],
    [0,.242,.181,.022,.021],[0,.284,.035,.035,.025],
  ],5);
  gem(metal,gold,0,.132,.319,.043,.073,.032);
  plumage(rig);
}

function mantle(rig) {
  const {paint,body,livery}=rig;
  const {cloth,metal}=paint(body);
  const embroidery=({metal},p)=>{
    for(const s of sides) {
      const at=(u,t,w)=>[...p(u*s,t,.009),w];
      metal.tube(gold,[at(.421,.406,.012),at(.527,.514,.023),at(.449,.651,.021),
        at(.292,.726,.022),at(0,.827,.014)],5);
      for(let i=0;i<3;i++){
        const t=.68-.091*i;
        metal.tube(gold,[at(.01,t,.008),at(.166,t-.082,.045),at(.31,t-.093,.004)],4);
      }
    }
    metal.tube(sun,[[...p(0,.83,.029),.011],[...p(0,.637,.043),.024],[...p(0,.32,.033),.005]],4);
  };
  const cape=cloak(rig,{fabric:livery.flag,border:gold,width:.59,length:1.171,split:.018,ornament:embroidery});
  cloth.stack(livery.flag,[
    [.392,.339,.232,.01,0,livery.lining],[.471,.406,.302,.01,0,gold],
    [.509,.433,.299,.008],[.556,.428,.286,-.023],
    [.605,.356,.264,-.021,0,livery.lining],
  ],12,{warp(p,a,i){p[1]-=.077*Math.cos(a)+.031*Math.sin(a*2);}});
  for(const s of sides) {
    metal.tube(gold,[
      [s*.019,.097,.213,.011],[s*.091,.149,.221,.014],
      [s*.169,.201,.194,.018],[s*.25,.296,.169,.023],[s*.241,.398,.199,.039],
    ],5);
  }
  gem(metal,gold,-.083,.402,.307,.087,.122,.053);
  gem(paint(body).light,livery.gem,-.083,.401,.346,.042,.064,.037);
  return cape;
}

// A brief kneel behind the painted shield, then an open salute. Let the
// edge settle a beat after the shoulders come up.
function guardSalute({body,head,pelvis,left,right}, {triumph:t,breath}) {
  const bow=ease(0,.291,t)*ease(.621,.29,t);
  const rise=ease(.312,.691,t);
  const settle=ease(.669,.964,t);
  pelvis.position.y-=.131*bow;
  body.position.y=pelvis.position.y;
  body.rotation.x+=.21*bow-.096*rise;
  body.rotation.y+=.39*bow+.132*rise;
  head.rotation.x+=.274*bow+.043*settle;
  head.rotation.y-=.221*bow;
  guide(left.hand,ease(0,.29,t),.171+.446*rise,1.214+.022*breath-.113*rise,
    .678-.195*rise,-.144-.093*rise,-.189+.567*rise,-.097);
  guide(right.hand,ease(.032,.282,t),-.636-.077*rise,1.017+.651*rise-.102*settle+.014*breath,
    .459-.22*rise,.996-1.104*rise+.254*settle,-.317+.258*rise,.61-.142*rise-.17*settle);
}

function brace(rig,cape) {
  const {body,head,pelvis,left,right,before}=rig;
  before.push(q=>{
    const {step,walk,spell,skill,breath,hurt,surge,follow}=q;
    const rush=skill==='bastion'?spell:0;
    const circle=skill==='iron_circle'?spell:0;
    const stand=spell-rush-circle;
    const plant=circle*ease(.065,.345,1-q.cast);
    const call=stand*surge;
    // Load over the rear foot before turning. The point crosses the
    // mark on release, then follows through low while the shield opens.
    const turn=ease(.413,.982,q.charge);
    const draw=ease(0,.49,q.charge)*(1-turn)*q.weight;
    const impact=Math.max(q.hold,turn*q.weight);
    const carry=ease(.862,.534,q.recovery)*ease(.059,.463,q.recovery)*q.weight;
    const intent=Math.min(1,draw+Math.max(impact,carry)+spell);
    const block=hurt*(1-intent);
    const run=step*(1-intent);
    const stride=.32*walk*(1-intent)+.68*Math.cos(q.phase*Math.PI*2-.17)*run;
    cape.rotation.x+=(.104*draw+.126*carry)*(1-step)-.126*step*spell;
    cape.rotation.y+=.143*draw-.173*carry;
    pelvis.position.y-=.094*draw+.112*plant+.127*rush-.023*stand+.081*follow+.03*impact+.081*block;
    pelvis.position.x+=(-.068*draw+.071*impact+.044*follow)*(1-step);
    pelvis.rotation.y+=(-.31*draw+.326*impact+.104*follow)*(1-step);
    body.position.copy(pelvis.position);
    body.position.z+=.093*impact-.052*draw+.036*follow+.059*rush+.034*plant+.031*rush*surge;
    body.rotation.y*=1-.83*intent;
    body.rotation.y+=-.236-.579*draw+.864*impact+.186*carry-.188*rush+.116*stand-.084*plant+.167*block;
    body.rotation.z*=(1-.633*hurt)*(1-.627*intent);
    body.rotation.x+=.049+.104*hurt+.13*step-.182*draw+.205*impact+.258*rush-.123*stand+.087*plant
      -.267*step*intent+.084*follow+.112*block+.105*hurt*draw;
    body.rotation.z+=.119*draw-.151*impact-.056*step+.072*plant-.078*follow;
    head.rotation.y-=.779*body.rotation.y;
    head.rotation.x-=.128+.048*hurt+.186*rush+.127*stand+.106*step-.193*step*intent-.039*plant;

    // Open both arms to call Last Stand. Bastion leads with the shield.
    // For Iron Circle its lower point meets the floor as his knees bend.
    left.elbow.set(.87,-.74,-.31);
    const guard=1.067-.074*stride+.023*breath+.122*draw-.043*impact-.118*rush
      +.136*stand+.121*(circle-plant)+.107*call+.188*block+.079*run;
    reach(left.hand,
      .497+.081*stride+.206*impact-.348*rush+.24*stand-.256*circle-.17*draw-.241*block-.057*run,
      mix(guard,.717,plant),
      .49-.061*stride+.141*draw-.223*impact+.233*rush+.126*rush*surge-.104*stand+.067*circle
        +.105*block+.046*run-.084*carry,
      -.103+.122*stride+.299*rush-.157*stand+.238*impact+.274*circle-.103*block,
      .323+.559*impact-.411*rush+.427*stand-.429*circle-.283*draw-.359*block,
      .079*stride-.191*stand);
    right.elbow.set(-.84,-.739+.547*draw,-.706);
    reach(right.hand,
      -.566-.087*stride-.056*draw+.36*impact+.127*follow-.166*stand-.054*rush+.063*circle+.108*carry,
      1.013+.068*stride+.022*breath+.483*draw+.107*impact+.237*stand-.048*rush
        +.481*circle-.081*follow-.037*hurt+.154*call-.032*carry,
      .427+.064*stride-.384*draw+.388*impact-.097*stand-.133*rush-.033*circle-.113*block+.067*carry,
      .217+.194*stride-.377*draw+1.247*impact+.277*follow+.621*rush-.363*stand-.262*circle
        +.187*run+.245*carry-.157*call,
      -.223+.291*draw+.271*impact+.231*stand+.467*carry,
      .454+.364*draw-.74*impact+.389*stand+.301*rush-.352*circle-.106*follow-.306*carry-.281*call);
    if(q.triumph) guardSalute(rig,q);
  });
}

// Try to stay up on the rim for one beat before it falls aside.
function kneel({body,head,pelvis,left,right},down) {
  const brace=ease(.048,.299,down)*ease(.678,.414,down);
  pelvis.position.x+=.092*brace;
  body.position.x=pelvis.position.x;
  body.rotation.y-=.283*brace;
  body.rotation.x+=.116*brace;
  head.rotation.x+=.225*brace;
  right.foot.position.z-=.217*brace;
  guide(left.hand,brace,.271,.717,.582,.171,-.106,0);
  guide(right.hand,brace,-.68,.833,.431,.334,-.096,.693);
}

export function sentinel(foe) {
  const rig=figure('turtle',foe,{hip:.844,shoulder:.502,span:.352,neck:.797,stance:.184,
    upper:.382,fore:.376,thigh:.381,shin:.391,ankle:.132,scale:1.073,step:.423});
  rig.collapse=kneel;
  boots(rig,{trousers:iron,upper:slate,toe:metalBlue,cuff:gold,shin:metalBlue,width:1.17,armor:true});
  greaves(rig,pearl,gold,iron);
  sleeves(rig,{shirt:iron,bracer:metalBlue,trim:gold,width:1.104,armor:true});
  gloves(rig,{palm:iron,fingers:pearl,width:1.09,armored:true});
  tunic(rig,{shirt:metalBlue,hem:iron,sash:0x513446,edge:gold,plate:true,width:1.108,length:.16});
  tassets(rig,metalBlue,gold);
  tabard(rig,{panel:rig.livery.lining,edge:gold,width:.132,length:.449});
  collar(rig,{edge:gold,center:pearl,inlay:slate,width:.388});
  spaulders(rig,{plate:metalBlue,border:gold,point:.046,layers:2,width:1.157,
    badge:({metal},s)=>{
      const seam=(x,y,w)=>[s*x,y,metal.depthAt(s*x,y)+.009,w];
      const stem=[seam(-.109,-.042,.006),seam(0,-.016,.013),seam(.117,.038,.011),seam(.164,.079,.004)];
      const sprigs=[seam(.007,-.009,.007),seam(.029,.043,.028),seam(.023,.089,.004),
        seam(.103,.027,.007),seam(.144,.002,.026),seam(.176,-.014,.004)];
      metal.tube(sun,stem,4);
      metal.tube(gold,sprigs.slice(0,3),4);
      metal.tube(gold,sprigs.slice(3),4);
    }});
  const cape=mantle(rig);
  greatHelm(rig);
  courtBlade(rig,{length:.814,edge:silver,steel:metalBlue});
  leafShield(rig);
  brace(rig,cape);
  return rig.finish();
}
