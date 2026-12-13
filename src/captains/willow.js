import { ease, figure, reach } from './rig.js';
import { fabricJoint, joint, mix, shade, sides } from './sculpt.js';
import { boots, cloak, gem, gloves, gold, sun, ink } from './tailor.js';
import { face, hood, lock } from './faces.js';
import { flower, jasmine, leaf } from './botany.js';
import { crystal } from './inlays.js';
import { coatTails, tabard } from './regalia.js';

const peach=0xe6a076, hair=0x271a21, gloss=0x5d3533, spruce=0x0c5347, velvet=0x087664, shadow=0x0d3139;
const ivy=0x699236, spring=0xd6e480, ash=0x693527, oak=0x9f582c, gilt=0xdca951;
const jade=[0x3cffac,0x167759,0xc2ffdc], mint=0x70f6ae;

function embroidery({metal,cloth},folds) {
  for(const s of sides) {
    const edge=(i,j,w)=> {
      const p=folds[i][6+s*j];
      return [p[0]+s*.004*j/6,p[1]+.005*(1-j/6),p[2],w];
    };
    metal.tube(gilt,[edge(3,0,.006),edge(3,1,.009),edge(3,2,.009),edge(3,3,.009),
      edge(3,4,.011),edge(3,5,.013),edge(3,6,.009)],4);
    for(let j=1;j<=5;j++){
      leaf(cloth,j%2?ivy:spring,edge(3,j).slice(0,3),edge(2,j-1).slice(0,3),.042,[s*.71,.61,0]);
    }
    const sprig=(i,j)=>edge(i,j).slice(0,3);
    metal.tube(gilt,[edge(3,4,.012),edge(2,4,.013),edge(1,3,.01),edge(1,2,.009),edge(1,1,.007),edge(1,0,.008)],4,{caps:false});
    leaf(metal,gold,sprig(1,3),sprig(2,2),.031,[s*.301,0,-1]);
    leaf(metal,gold,sprig(1,2),sprig(2,1),.029,[s*.11,.21,-1]);
    leaf(cloth,ivy,sprig(1,1),sprig(2,0),.053,[s*.117,.25,-1]);
  }
}

function circlet(rig) {
  const {head,paint,before}=rig;
  const {metal,cloth}=paint(head);
  face(rig,{skin:peach,iris:0x58e29c,glow:true,brow:hair,arch:.028,gentle:1.114,smile:-.004,
    mouth:0x95483e,lipWidth:1.031,ears:false,nose:.971,lash:1.107,square:.129,
    fullness:1.213,bridge:.931,mouthOpen:.003,sclera:0xeed2aa});
  hood(rig,{fabric:spruce,rim:gilt,lining:shadow,width:1.212,height:1.071,point:.008,leaves:true,embroidery});
  cloth.stack(hair,[[.126,.236,.213],[.183,.22,.19],[.219,.201,.192],[.258,.17,.16],[.292,.098,.099]],9);
  for(const s of sides) {
    const eye=head.getObjectByName(s>0?'eye_l':'eye_r');
    before.push(({wind,spell,essence})=>eye.scale.y*=.706+.167*spell-.113*wind+.012*essence);
    cloth.tube(ink,[[s*.079,.029,.248,.006],[s*.157,.038,.218,.011],
      [s*.196,.062,.193,.004]],4);
    lock(cloth,hair,[[s*.011,.189,.111,.091],[s*.074,.168,.174,.061],
      [s*.14,.143,.196,.051],[s*.181,.087,.186,.049],[s*.211,.021,.171,.027],
      [s*.167,-.054,.177,.003]],{caps:false});
    lock(cloth,hair,[[s*.044,.194,.117,.076],[s*.121,.219,.111,.087],
      [s*.185,.133,.146,.094,.059],[s*.239,.041,.131,.052,.059],
      [s*.243,-.047,.15,.039],[s*.203,-.153,.182,.008]]);
    lock(cloth,gloss,[[s*.132,.216,.174,.039],[s*.193,.118,.196,.037],
      [s*.252,.087,.177,.021],[s*.221,.019,.187,.004]]);
    const curls=fabricJoint(head,s>0?'wave_l':'wave_r',s*.212,.064,.09);
    for(let j=0;j<2;j++){
      const d=j*.038;
      lock(paint(curls).cloth,hair,[
        [s*.015,.108,-.092,.044,.051],[s*.01,.036,.037-d,.087,.061],
        [s*(.041+d),-.049,.067,.056,.068],[s*(.073+d),-.142,.097-d,.056,.055],
        [s*(.031+d),-.211,.193-d,.051,.049],[s*(.017+d),-.294,.215-d,.059,.041],
        [s*(.027+d),-.381,.249-d,.059,.051],[s*(.076+d),-.442,.242-d,.057,.041],
        [s*(.044+d),-.517,.265-d,.04,.038],[s*(-.014+d),-.545,.257-d,.02,.029],
        [s*(-.032+d),-.592,.231-d,.004,.004],
      ],{caps:false});
    }
    const gleam=paint(curls);
    lock(gleam.cloth,gloss,[
      [s*.018,-.055,.104,.006],[s*.047,-.123,.143,.018],[s*.051,-.212,.227,.024],
      [s*.009,-.288,.257,.017],[s*.021,-.368,.291,.017],[s*.059,-.442,.282,.023],
      [s*.021,-.523,.293,.014],[s*-.014,-.552,.262,.004],
    ],{caps:false});
    const end=fabricJoint(curls,'willow_curl',s*.021,-.28,.256);
    gleam.bend={child:end,weight:(_,y)=>ease(.217,.563,-y)};
    const drop=joint(head,s>0?'willow_jewel_l':'willow_jewel_r',s*.194,-.057,.198);
    const pendant=paint(drop);
    pendant.metal.tube(gilt,[[0,0,0,.012],[s*.004,-.088,.073,.011],[s*.003,-.129,.092,.009]],5);
    gem(pendant.metal,gold,0,0,0,.027,.027,.024,4);
    crystal(pendant.light,jade,s*.003,-.147,.119,.034,.078);
    metal.tube(gold,[[0,.15,.247,.014],[s*.104,.201,.204,.021],[s*.196,.175,.177,.017],
      [s*.274,.133,.133,.006]],5);
    leaf(metal,spring,[0,.143,.243],[s*.137,.255,.217],.039);
    const blossom=flower(rig,head,s*.236,.183,.319,.112,{palette:jasmine,yaw:.28*s,pitch:-.47});
    flower(rig,head,s*.304,.104,.306,.084,{palette:jasmine,yaw:.63*s,pitch:-.29});
    leaf(cloth,ivy,[s*.209,.141,.301],[s*.172,.342,.315],.044);
    leaf(cloth,spring,[s*.24,.159,.293],[s*.374,.209,.314],.042);
    leaf(cloth,ivy,[s*.298,.087,.29],[s*.442,.019,.33],.052);
    before.push(({time,motion,step,walk,breath,wind,strike,surge,bank,essence,skill})=>{
      blossom.scale.setScalar(.96+.027*essence+.311*(skill==='soulbloom'?surge:0)+.047*breath);
      end.rotation.set(.166*step-.133*wind+.074*walk,-.179*surge*s+.18*bank,
        .181*walk+.103*breath*s+.192*strike);
      curls.rotation.x=.113*step-.042*wind-.091*breath+.072*walk;
      curls.rotation.y=s*.101*breath+.126*walk-.188*strike;
      drop.rotation.set(.23*step+.081*walk,.111*walk,.216*walk+.029*Math.sin(time*3.318+s)*motion);
    });
  }
  leaf(metal,gold,[0,.097,.25],[0,.287,.213],.052);
  gem(metal,sun,0,.17,.258,.031,.062,.027,5);
}

function vines({metal,cloth,light},point) {
  const pt=(u,t)=>point(u,t,.017);
  for(const s of sides){
    const stem=(u,t,w)=>[...pt(s*u,t),w];
    metal.tube(gilt,[
      stem(0,.856,.014),stem(.261,.713,.014),stem(.52,.557,.013),
      stem(.607,.364,.011),stem(.854,.193,.004),
    ],5);
    for(let i=0;i<5;i++){
      const t=.743-.089*i,x=.197+.119*i;
      leaf(metal,gold,pt(s*x,t),pt(s*(x+.171),t-.109),.056,[0,0,-1]);
      leaf(cloth,spring,pt(s*x,t),pt(s*(x-.184),t-.076),.048,[0,0,-1]);
    }
  }
  for(const s of sides) {
    metal.tube(gold,[0,.103,.126,.059,0].map((u,i)=>{
      const p=pt(s*u,[.05,.16,.222,.309,.351][i]);
      return [...p,[.013,.011,.009,.008,.004][i]];
    }),4,{caps:false});
  }
  const [x,y,z]=pt(0,.553);
  for(let i=0;i<7;i++){
    const a=i*.898;
    const pip=(u,t,d=0)=>[x+Math.cos(a)*u-Math.sin(a)*t,
      y+Math.sin(a)*u+Math.cos(a)*t,z-d];
    cloth.facet(jasmine[i%2],[pip(0,0),pip(.088,-.054,.027),pip(.153,0,.018),pip(.087,.051,.027)],
      pip(.094,0,.044));
  }
  gem(light,gold,x,y,z-.037,.069,.079,.052);
}

function robe(rig) {
  const {paint,body,livery,pair,build}=rig;
  const {cloth,metal}=paint(body);
  boots(rig,{trousers:ink,upper:spruce,toe:ash,shin:shadow,cuff:gilt,width:.81});
  cloth.stack(shadow,[
    [-.155,.274,.251],[-.016,.238,.199],[.162,.213,.166],[.281,.257,.207,.018],
    [.396,.297,.214,.011,0,spruce],[.491,.297,.17,.001],[.57,.173,.12],[.671,.122,.112,.013,0,peach],
  ],12);
  coatTails(rig,{hue:spruce,trim:gilt,lining:shadow,width:.446,length:.823,folds:5,gap:.883});
  tabard(rig,{panel:velvet,edge:gilt,width:.172,length:.762,emblem:({metal,cloth})=>{
    const knot=(x,y)=>[x,y,cloth.depthAt(x,y)+.011];
    for(const s of sides) {
      metal.tube(gilt,[[...knot(0,-.607),.008],[...knot(s*.063,-.514),.011],
        [...knot(s*.087,-.393),.012],[...knot(s*.041,-.213),.005]],4);
      leaf(metal,sun,knot(s*.063,-.314),knot(s*.118,-.238),.022);
      leaf(metal,sun,knot(s*.081,-.392),knot(s*.017,-.307),.025);
    }
    leaf(metal,spring,knot(0,-.502),knot(0,-.174),.036);
    gem(metal,gilt,...knot(0,-.309),.043,.063,.023,4);
  }});
  cloak(rig,{fabric:shadow,border:gilt,ornament:vines,width:.62,length:1.197,split:.076,lift:.042});
  cloth.stack(velvet,[[.271,.271,.259],[.316,.331,.267,0,0,gold],
    [.367,.406,.286],[.437,.429,.279],[.514,.402,.21],[.567,.339,.178,0,0,shadow]],14,{
    warp(p,a){p[1]+=.142*Math.sin(a)**2;p[2]+=Math.max(0,-Math.cos(a))**4*.083;}
  });
  cloth.stack(livery.flag,[[-.024,.267,.224],[.012,.269,.222],[.111,.237,.183]],12,{
    warp(p,a){p[1]-=.047*Math.sin(a);}
  });
  cloth.stack(shadow,[[.399,.183,.141,.071],[.518,.192,.154,.06],[.623,.181,.137,.043]],11);
  for(const s of sides){
    metal.tube(gold,[[0,.098,.194,.011],[s*.123,.202,.156,.024],[s*.244,.308,.103,.008]],4);
    leaf(metal,spring,[s*.112,.188,.184],[s*.191,.257,.163],.029);
  }
  gem(metal,gold,0,.043,.212,.09,.075,.041);
  crystal(paint(body).light,jade,0,.339,.29,.051,.099);
  for(const s of sides) {
    leaf(metal,gold,[0,.32,.268],[s*.121,.483,.266],.039);
    flower(rig,body,s*.161,.394,.271,.078,{palette:jasmine});
  }
  for(const {arm,fore} of pair){
    paint(arm).cloth.stack(velvet,[
      [-build.upper-.073,.086],[-.253,.129],[-.173,.139],[-.132,.151,undefined,0,0,gilt],
      [-.099,.156],[-.057,.168],[.093,.109],
    ],8);
    const cuff=paint(fore);
    cuff.cloth.stack(spruce,[
      [-build.fore-.039,.139,undefined,0,0,shadow],[-build.fore-.01,.151,undefined,0,0,gold],
      [-.259,.141],[-.149,.122],[-.031,.093],[.044,.078],
    ],8,{warp(p,a,i){if(i<4)p[2]-=.031;}});
    for(const s of sides){
      leaf(cuff.metal,spring,[s*.052,-.318,.108],[s*.017,-.177,.082],.034);
      leaf(cuff.metal,ivy,[s*.092,-.298,.087],[s*.059,-.193,.077],.028);
    }
  }
  gloves(rig,{palm:peach,fingers:peach,cuff:gold,width:.863,open:[1]});
}

function crook(rig) {
  const {paint,right,left,before}=rig;
  const wand=joint(right.hand,'weapon');
  const {cloth,metal,light}=paint(wand);
  // The willow bends round a lantern. A second branch curls back through
  // the first and ends in the small serpent which guards the seed.
  cloth.tube(ash,[
    [0,-.967,0,.024,.026,gold],[-.032,-.83,-.01,.061],
    [.01,-.603,.034,.059,.054,oak],[.042,-.383,.018,.043],
    [0,-.123,0,.05],[0,.094,0,.052],[-.041,.318,.028,.054,.052,oak],
    [.008,.553,.054,.076],[-.137,.619,.048,.078],
    [-.244,.812,.047,.066],[-.241,1.018,.022,.049,.049,gilt],
    [-.149,1.096,.039,.027,.035,oak],[-.041,1.091,.061,.007,.007,gilt],
  ],7);
  metal.tube(gilt,[[0,.401,.051,.024],[-.012,.544,.124,.028],
    [-.154,.643,.104,.027],[-.241,.816,.107,.024],[-.238,.969,.081,.021],
    [-.174,1.074,.062,.004]],5);
  metal.tube(ivy,[[.012,.409,.034,.051],[.107,.619,.011,.066],
    [.182,.763,.024,.07,.053,gilt],[.171,.935,.078,.063],
    [.107,1.086,.152,.053],[.033,1.107,.187,.081,.057,ivy],
    [-.056,1.081,.191,.048,.043,spring]],6);
  gem(light,sun,.026,1.133,.231,.021,.019,.011,4);
  for(const y of [-.836,-.166,.128,.391,.557]) {
    const x=y<-.7?-.034:y>.3?-.021:0;
    const z=y>.3?.039:0;
    const r=y>.3?.084:.069;
    metal.stack(gilt,[[y-.029,r,r,z,x],[y,r+.007,r+.013,z,x],[y+.029,r,r,z,x]],6);
  }
  for(const s of sides){
    for(let i=0;i<3;i++) {
      leaf(metal,i%2?ivy:spring,[s*.081,.559,.077],[s*(.198+.094*i),.806-.131*i,-.029*i],.072);
    }
    leaf(cloth,ivy,[s*.166,.982,.032],[s*.29,1.228,.046],.061);
    leaf(cloth,spring,[s*.163,.973,.036],[s*.378,1.104,.039],.064);
    flower(rig,wand,s*.142,.573,.103,.095,{palette:jasmine});
  }
  for(const s of sides){
    metal.tube(gilt,[[-.007,.147,.047,.008],[s*.032,.224,.071,.017],
      [s*.033,.343,.079,.009],[-.006,.389,.082,.011]],4);
    metal.tube(ivy,[[.031,-.209,.056,.011],[s*.047,-.384,.042,.021],
      [.035,-.524,.083,.009],[s*.037,-.622,.062,.011]],4);
  }
  const stone=joint(wand,'willow_seed',-.034,.86,.079);
  crystal(paint(stone).light,jade,0,0,0,.112,.187,7);
  const motes=[];
  for(let i=0;i<6;i++){
    const socket=joint(wand,'essence_'+(i+1));
    gem(paint(socket).light,0xc7ff6c,0,0,0,.034,.051,.034,4);
    motes.push(socket);
  }
  joint(wand,'root_tip',0,-.967,0);
  joint(stone,'socket_muzzle',0,0,.079);
  joint(left.hand,'socket_ability',.029,.063,.19);
  before.push(q=>{
    const {time,breath,draw,hold,spell,surge,motion,essence,down}=q;
    stone.position.y=.853+.027*breath+.062*surge;
    stone.rotation.y=time*1.023*motion+draw+spell;
    stone.scale.setScalar(1+.172*draw+.341*spell-.144*hold-.614*down);
    motes.forEach((orb,i)=>{
      const a=(i+.5)*Math.PI/3-.19*Math.sin(time*2.66)*motion;
      orb.position.set(-.036+.207*Math.sin(a),.847+.224*Math.cos(a),.157);
      orb.scale.setScalar(i<essence?1:.001);
    });
  });
  right.rest={x:-1.57,y:.681,z:.034,width:.833,height:.203,depth:-.323};
}

function trance({body,pelvis,head,right,left,before}){
  before.push(q=>{
    const {wind,strike,loose,skill,spell,surge,breath}=q;
    const bloom=skill==='soulbloom'?spell:0;
    const wave=skill==='faultline'?spell:0;
    const tide=spell-bloom-wave;
    const thrust=strike+surge*wave;
    const still=1-Math.max(spell,wind+strike);
    const walk=still*q.walk, step=still*q.step;
    const turn=tide*surge;
    // Keep the willow grounded briefly while the free palm unfurls.
    const plant=bloom*ease(.755,.583,q.cast)*ease(.224,.425,q.cast);
    body.rotation.y+=.214-.571*wind+.301*thrust-.514*tide-.127*turn;
    body.rotation.x+=.035-.193*wind+.127*thrust-.079*spell+.278*plant;
    body.rotation.z*=.267+.441*still;
    body.position.y+=.052*wind+.061*spell-.162*plant-.046*turn;
    pelvis.position.y=body.position.y;
    head.rotation.x-=.101-.096*wind+.126*plant;
    head.rotation.y-=.823*body.rotation.y;
    right.elbow.set(-.57,-.64,-.821);
    left.elbow.set(.621,-.881,-.395);
    reach(right.hand,
      -.647-.051*wind+.305*thrust+.063*walk-.061*plant+.018*tide,
      mix(1.081+.037*breath+.377*wind+.196*thrust+.134*spell-.049*walk+.084*step,.984,plant),
      .351-.206*wind+.356*thrust-.051*loose+.111*plant-.129*walk-.127*tide,
      mix(.073-.531*wind+1.061*thrust-.127*step+.121*walk-.217*bloom,.05,plant),
      -.179+.29*thrust-.146*wind+.059*walk,
      mix(.326+.116*wind-.233*thrust-.177*bloom-.123*walk,.083,plant));
    reach(left.hand,
      .548+.103*strike-.217*wind+.134*tide-.415*turn+.186*bloom+.042*walk,
      1.139+.161*wind-.098*strike+.267*bloom+.239*tide-.124*turn+.172*plant-.087*walk+.104*wave,
      .277+.251*wind+.092*tide+.376*turn-.017*wave-.119*bloom+.126*walk,
      -.159-.424*tide+.391*turn+.159*strike-.501*bloom+.282*step,
      .759-.608*wind+.048*bloom-.351*tide-.494*turn+.141*walk,
      .157+.141*strike-.484*tide+1.296*turn-.219*wave);
  });
}

export function willow(foe) {
  const rig=figure('nightshed',foe,{hip:.918,shoulder:.486,span:.281,neck:.812,stance:.13,
    thigh:.426,shin:.415,upper:.363,fore:.352,ankle:.123,scale:1.078});
  rig.before.push(q=>{
    const flick=ease(.357,.996,q.charge);
    q.wind=ease(0,.427,q.charge)*(1-flick)*q.weight;
    q.strike=Math.max(q.hold,flick*q.weight);
  });
  circlet(rig);
  robe(rig);
  crook(rig);
  trance(rig);
  return rig.finish();
}
