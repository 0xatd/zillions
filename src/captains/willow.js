import { figure, reach } from './rig.js';
import { fabricJoint, joint, mix, shade, sides } from './sculpt.js';
import { boots, cloak, gem, gloves, gold, sun, ink } from './tailor.js';
import { face, hood, lock } from './faces.js';
import { flower, jasmine, leaf } from './botany.js';
import { crystal } from './inlays.js';
import { coatTails, tabard } from './regalia.js';

const peach=0xe9a574, hair=0x2b1c21, gloss=0x603633, spruce=0x0c5347, velvet=0x087664, shadow=0x0d3139;
const ivy=0x699236, spring=0xd6e480, ash=0x693527, oak=0x9f582c, gilt=0xdca951;
const jade=[0x3cffac,0x167759,0xc2ffdc], mint=0x70f6ae;

function embroidery({metal,cloth},folds) {
  for(const s of sides) {
    const edge=(i,j,w)=> {
      const p=folds[i][6+s*j];
      return [p[0]+s*.009,p[1]+.011,p[2],w];
    };
    metal.tube(gilt,[edge(3,0,.006),edge(3,1,.009),edge(3,2,.009),edge(3,3,.009),
      edge(3,4,.011),edge(3,5,.013),edge(3,6,.009)],4);
    for(let j=1;j<=5;j++){
      leaf(cloth,j%2?ivy:spring,edge(3,j).slice(0,3),edge(2,j-1).slice(0,3),.042,[s*.71,.61,0]);
    }
  }
}

function circlet(rig) {
  const {head,paint,before}=rig;
  const {metal,cloth}=paint(head);
  face(rig,{skin:peach,iris:mint,glow:true,brow:hair,arch:.044,gentle:1.031,smile:.004,
    mouth:0xb74b3f,lipWidth:1.087,ears:false,nose:.962,lash:1.186,square:.067});
  hood(rig,{fabric:spruce,rim:gilt,lining:shadow,width:1.212,height:1.071,point:.008,leaves:true,embroidery});
  cloth.stack(hair,[[.183,.22,.19],[.219,.201,.192],[.258,.17,.16],[.292,.098,.099]],9);
  for(const s of sides) {
    cloth.tube(ink,[[s*.079,.034,.248,.006],[s*.157,.046,.218,.011],
      [s*.196,.067,.193,.004]],4);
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
        [s*(.031+d),-.211,.193-d,.051,.049],[s*(-.029+d),-.294,.241-d,.059,.041],
        [s*(.027+d),-.364,.249-d,.032,.037],[s*(-.008+d),-.421,.236-d,.005,.009],
      ]);
    }
    const drop=joint(head,s>0?'willow_jewel_l':'willow_jewel_r',s*.219,-.053,.238);
    const pendant=paint(drop);
    pendant.metal.tube(gilt,[[0,0,0,.012],[s*.01,-.108,.083,.011]],5);
    gem(pendant.metal,gold,0,0,0,.027,.027,.024,4);
    crystal(pendant.light,jade,s*.009,-.155,.129,.031,.072);
    metal.tube(gold,[[0,.15,.247,.014],[s*.104,.201,.204,.021],[s*.196,.175,.177,.017],
      [s*.274,.133,.133,.006]],5);
    leaf(metal,spring,[0,.143,.243],[s*.137,.255,.217],.039);
    flower(rig,head,s*.218,.184,.319,.122,{palette:jasmine,yaw:.28*s,pitch:-.47});
    flower(rig,head,s*.304,.104,.306,.084,{palette:jasmine,yaw:.63*s,pitch:-.29});
    leaf(cloth,ivy,[s*.19,.141,.301],[s*.166,.342,.315],.044);
    leaf(cloth,spring,[s*.24,.159,.293],[s*.374,.209,.314],.042);
    leaf(cloth,ivy,[s*.298,.087,.29],[s*.442,.019,.33],.052);
    before.push(({time,motion,step,walk,breath,wind,strike})=>{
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
    warp(p,a){p[1]+=.142*Math.sin(a)**2;}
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
    const {wind,strike,loose,skill,spell,surge,walk,step,breath}=q;
    const bloom=skill==='soulbloom'?spell:0;
    const wave=skill==='faultline'?spell:0;
    const halt=spell-bloom-wave;
    const thrust=strike+surge*wave;
    const plant=surge*bloom;
    body.rotation.y+=.214-.571*wind+.301*strike-.47*halt;
    body.rotation.x+=.035-.239*wind+.137*strike-.112*spell+.291*plant;
    body.position.y+=.057*wind+.088*spell-.176*plant;
    pelvis.position.y=body.position.y;
    head.rotation.x-=.026-.114*wind+.143*plant;
    head.rotation.y-=.823*body.rotation.y;
    right.elbow.set(-.57,-.81+.46*wind,-.521);
    left.elbow.set(.621,-.881,-.395);
    reach(right.hand,
      -.661-.058*wind+.423*thrust+.063*walk+.18*plant,
      mix(1.081+.047*breath+.377*wind+.192*thrust+.237*spell-.049*walk+.084*step,.987,plant),
      .341-.291*wind+.392*thrust-.078*loose+.113*plant-.129*walk,
      mix(.073-.543*wind+1.198*thrust-.127*step+.121*walk-.217*bloom,.05,plant),
      -.179+.272*thrust-.146*wind+.059*walk,
      mix(.326+.116*wind-.305*thrust-.177*bloom-.123*walk,.083,plant));
    reach(left.hand,
      .548+.103*strike-.384*wind-.192*halt+.212*bloom+.042*walk,
      1.139+.161*wind-.098*strike+.267*bloom+.222*halt+.154*surge-.087*walk,
      .277+.272*wind+.278*halt+.088*wave-.119*bloom+.126*walk,
      -.159-.379*halt+.159*strike-.207*bloom+.282*step,
      .759-.608*wind+.067*bloom-.719*halt+.141*walk,
      .157+.141*strike-.488*halt-.219*wave);
  });
}

export function willow(foe) {
  const rig=figure('nightshed',foe,{hip:.918,shoulder:.486,span:.281,neck:.812,stance:.13,
    thigh:.426,shin:.415,upper:.363,fore:.352,ankle:.123,scale:1.078});
  circlet(rig);
  robe(rig);
  crook(rig);
  trance(rig);
  return rig.finish();
}
