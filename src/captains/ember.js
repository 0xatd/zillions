import { fabricJoint, joint, shade, sides } from './sculpt.js';
import { ease, figure, reach } from './rig.js';
import { face, lock } from './faces.js';
import { boots, gem, gloves, gold, brass, sun } from './tailor.js';
import { coatTails, tabard } from './regalia.js';
import { fire, spark, sunfire } from './basalt.js';

const blackCherry=0x451625, wine=0x701325, ruby=0xc91c34, scarlet=0xea3422;
const chestnut=0x861b12, copper=0xe03c16, amber=0xff8f26, skin=0xf0a077;

function diadem(rig) {
  const {head,paint,before}=rig;
  face(rig,{skin,iris:0x8f461d,brow:0x5e1914,mouth:0xba2941,lash:1.049,square:.133,
    arch:.061,ears:false,nose:.97,gentle:.969,smile:-.006,lipWidth:1.022,fullness:1.395,bridge:.876,mouthOpen:.003});
  const {metal,cloth,light}=paint(head);
  for(const s of sides){
    const eye=head.getObjectByName(s>0?'eye_l':'eye_r');
    before.push(({step,spell,wind,soul})=>{
      eye.scale.y*=.799+.064*step-.124*wind+.089*spell+.014*soul;
    });
    for(let i=0;i<6;i++){
      const x=.079+i*.018;
      const y=-.039-.011*Math.sin(i*2.621+s*.514);
      const p=(u,v)=>[s*x+u,y+v,.243-.237*x-(x-.131)*.53*i*.071];
      cloth.facet(0xba4b2a,[p(-.005,-.004),p(.003,-.005),p(.005,.004),p(-.003,.005)],p(0,.001));
    }
    cloth.tube(wine,[[s*.097,.052,.237,.006],[s*.152,.049,.209,.012],
      [s*.197,.071,.174,.007],[s*.203,.093,.178,.002]],4);
    metal.tube(gold,[[0,.135,.236,.017],[s*.054,.193,.237,.025],
      [s*.149,.162,.207,.02],[s*.222,.172,.154,.015],[s*.281,.112,.109,.007]],6);
    metal.tube(gold,[[s*.069,.184,.241,.006],[s*.087,.203,.244,.008],
      [s*.103,.206,.236,.007],[s*.113,.187,.224,.006],[s*.088,.171,.239,.005],
      [s*.087,.19,.247,.003]],4,{caps:false});
    metal.tube(gold,[[s*.123,.161,.223,.008],[s*.129,.195,.227,.022],
      [s*.14,.24,.196,.003]],4);
    const bob=joint(head,s>0?'earring_l':'earring_r',s*.243,-.052,.137);
    const jewel=paint(bob);
    gem(jewel.metal,gold,0,0,0,.022,.025,.023,5);
    jewel.metal.tube(gold,[[0,-.01,0,.008],[s*.021,-.094,.015,.009]],4);
    gem(jewel.metal,gold,s*.021,-.134,.016,.035,.067,.024);
    gem(jewel.metal,scarlet,s*.021,-.134,.032,.021,.045,.015);
    before.push(({time,motion,walk,step,spell,hurt})=>{
      bob.rotation.z=s*(.082+.062*Math.sin(time*3.97+s)*motion+.18*spell)+.217*walk;
      bob.rotation.x=.469*step+.27*hurt+.17*walk*s;
    });
  }
  gem(metal,gold,0,.192,.241,.067,.091,.041);
  gem(metal,ruby,0,.192,.265,.049,.069,.026);
  light.triangle(spark,[-.024,.216,.283],[.007,.235,.277],[-.016,.196,.291]);
}

function wildfire(rig) {
  const {head,paint,before}=rig;
  const {cloth}=paint(head);
  cloth.stack(chestnut,[
    [-.197,.177,.126,-.096],[-.064,.266,.195,-.117],[.104,.3,.212,-.084],
    [.202,.284,.236,-.022],[.283,.2,.216,-.035],[.324,.096,.14,-.069],
  ],13);
  for(const s of sides) {
    lock(cloth,chestnut,[[s*.037,.228,.172,.056,.057],[s*.083,.293,.128,.091,.071],
      [s*.218,.264,.047,.119,.097],[s*.274,.142,.032,.062,.087],
      [s*.322,.081,.103,.071,.053],[s*.331,-.073,.032,.056,.081],
      [s*.267,-.157,.063,.049,.046],[s*.306,-.214,.096,.017,.029],
      [s*.343,-.219,.12,.005,.006]]);
    lock(cloth,copper,[[s*.098,.245,.165,.036],[s*.18,.226,.174,.057],
      [s*.232,.14,.177,.046],[s*.214,.063,.171,.036],[s*.256,.019,.186,.025],
      [s*.31,.034,.205,.005]]);
    lock(cloth,fire,[[s*.237,.271,.08,.017],[s*.295,.16,.124,.019],
      [s*.371,.047,.109,.015],[s*.361,-.081,.089,.006]]);
    lock(cloth,0x9f2415,[[s*.166,.278,.117,.021],[s*.247,.214,.131,.043],
      [s*.271,.097,.173,.031],[s*.323,.044,.151,.028],[s*.414,.037,.107,.017],
      [s*.474,.056,.076,.002]],{caps:false});
  }
  // Seven long ringlets take the heat of successive spell hits. Each
  // glowing outer strand follows its own curl through turns and recoil.
  const order=[6,4,2,1,3,5,7];
  for(let i=0;i<7;i++) {
    const n=order[i],s=i<3?-1:1;
    const a=(i-3)*.53;
    const dx=Math.sin(a),dz=-Math.cos(a),dy=(i%3)*.059;
    const tail=fabricJoint(head,'ringlet_'+n,.236*dx,.127,.24*dz-.026);
    const thread=fabricJoint(tail,'kindled_'+n);
    const wave=(r,y,w,c)=>[dx*r+s*.042*Math.sin((y+dy*.61)*10.49+.108*i),
      y,dz*r-.116*r,w,w*.839,c];
    const strand=[
      wave(-.181,.189,.094,copper),wave(-.066,.18,.117,chestnut),wave(.024,.119,.113,copper),
      wave(.114,-.032,.133,chestnut),wave(.127,-.141,.114,copper),wave(.144,-.212,.099,copper),
      wave(.206,-.294-dy,.109,chestnut),wave(.292,-.354-dy,.116,copper),
      wave(.354,-.41-dy,.091,scarlet),wave(.336,-.504-dy,.059,fire),
      wave(.28,-.611-dy,.046,copper),wave(.336,-.691-dy,.021,amber),wave(.409,-.672-dy,.003,sunfire),
    ];
    const pivot=strand[6];
    const bend=joint(tail,'curl_'+n,...pivot.slice(0,3));
    const litBend=joint(thread,'warm_curl_'+n,...pivot.slice(0,3));
    const weight=(_,y)=>ease(.163,.642,-y-dy);
    paint(tail).bend={child:bend,weight};
    paint(thread).bend={child:litBend,weight};
    lock(paint(tail).cloth,copper,strand,{caps:false});
    const trim=strand.slice(2).map(([x,y,z,w],j)=>[x+dx*w*.896,y,z+dz*w*.801,
      w*.193,w*.166,j<4?scarlet:amber]);
    paint(tail).cloth.tube(amber,trim,4,{caps:false});
    paint(thread).light.tube(fire,trim.map(([x,y,z,w,d],j)=>[x,y,z,w*1.86,d*1.87,
      j<3?fire:j<8?sunfire:spark]),4,{caps:false});
    before.push(q=>{
      const {time,motion,step,walk,breath,spell,surge,wind,strike,hurt,soul,down}=q;
      const curve=Math.sin(time*2.13+a)*motion;
      const alive=1-down;
      thread.scale.setScalar(soul>=n?1-.999*ease(.032,.43,down):.001);
      const ember=soul>=n?.145:0;
      bend.rotation.set((.212*step+.208*surge+.093*breath+ember)*alive,
        (.148*curve+.116*walk+.173*wind-.285*strike)*alive,
        (s*(.141*curve-.182*surge)+.26*q.bank)*alive);
      litBend.quaternion.copy(bend.quaternion);
      tail.rotation.set((.19+.652*step+.436*spell+.164*wind+.383*strike+.09*curve)*alive,
        (.081*s*curve+.037*breath+.184*walk+.292*strike-.26*wind)*alive,
        (.073*walk+s*(.059*(1+curve)+.168*spell+.238*surge+.17*hurt))*alive);
    });
  }
  lock(cloth,copper,[[-.094,.217,.18,.043],[-.121,.297,.186,.068],[0,.362,.149,.093],
    [.128,.343,.131,.079],[.211,.31,.042,.061],[.227,.19,-.036,.007]]);
  lock(cloth,0xa02d15,[[-.145,.201,.147,.013],[-.082,.296,.216,.032],
    [.021,.348,.22,.027],[.147,.335,.169,.016],[.216,.283,.107,.004]],{caps:false});
  cloth.tube(amber,[[-.146,.221,.178,.003],[-.079,.331,.218,.009],
    [.012,.381,.21,.008],[.096,.366,.178,.004]],4,{caps:false});
}

function silk(rig) {
  const {paint,body,pair,livery,build}=rig;
  const {cloth,metal}=paint(body);
  boots(rig,{upper:blackCherry,trousers:wine,shin:wine,cuff:gold,toe:blackCherry,width:.825});
  cloth.stack(ruby,[
    [-.133,.273,.227],[-.029,.246,.198],[.102,.204,.158],[.188,.213,.168,0,0,wine],
    [.297,.264,.212,.021],[.392,.297,.221,.013],[.475,.27,.203],[.56,.184,.126],
    [.667,.119,.107,.017,0,skin],
  ],14,{warp(p,a,i,j){if(i<7)p[3]=shade(p[3],j%2?.713:1.113);}});
  cloth.stack(wine,[
    [.341,.24,.241,.01,0,blackCherry],[.391,.306,.243,.012,0,gold],[.429,.302,.231],
    [.5,.28,.213,-.012],[.586,.212,.162,-.043],[.703,.23,.196,-.051,0,gold],
    [.737,.221,.187,-.048,0,wine],
  ],14,{warp(p,a,i){p[1]-=Math.max(0,Math.cos(a))**3*(i<3?.037:.208);}});
  cloth.stack(livery.flag,[[-.033,.258,.227],[-.006,.266,.231],[.057,.25,.211],[.092,.218,.192]],12,
    {warp(p,a){p[1]+=.059*Math.sin(a);}});
  for(const s of sides) {
    metal.tube(gold,[[s*.024,.012,.231,.019],[s*.076,.202,.178,.024],
      [s*.152,.297,.193,.012],[s*.131,.363,.229,.009]],5);
    metal.tube(gold,[[0,.339,.258,.021],[s*.117,.441,.207,.014],
      [s*.18,.531,.171,.017],[s*.192,.607,.09,.009]],5);
    const scroll=(x,y,w)=>[s*x,y,cloth.depthAt(s*x,y)+.006,w];
    metal.tube(gold,[scroll(.084,.419,.005),scroll(.143,.454,.014),
      scroll(.198,.471,.01),scroll(.222,.434,.011),scroll(.191,.407,.009),
      scroll(.165,.426,.007),scroll(.177,.444,.004)],4,{caps:false});
  }
  gem(metal,gold,0,.354,.263,.078,.093,.047);
  gem(metal,ruby,0,.354,.291,.049,.062,.037);
  gem(metal,gold,0,.017,.239,.092,.103,.041,5);
  const train=coatTails(rig,{hue:ruby,trim:gold,lining:blackCherry,width:.554,length:.813,gap:.88,folds:7});
  const plume=paint(train);
  for(const s of sides){
    const feather=(x,y,w)=>[s*x,y,plume.cloth.depthAt(s*x,y,false)-.008,w,w*.52];
    plume.metal.tube(gold,[feather(0,-.694,.023),feather(.091,-.583,.027),
      feather(.132,-.452,.019),feather(.109,-.32,.008)],4);
    for(let i=0;i<4;i++){
      const v=.044*i;
      plume.metal.tube(i%2?sun:gold,[feather(.05+v*.55,-.632+v,.008),
        feather(.137+v*.579,-.599+v,.031),
        feather(.224+v*.519,-.492+v,.004)],4);
    }
  }
  plume.metal.facet(gold,[[0,-.566],[.042,-.435],[0,-.313],[-.042,-.435]]
    .map(([x,y])=>[x,y,plume.cloth.depthAt(x,y,false)-.009]),
    [0,-.434,plume.cloth.depthAt(0,-.434,false)-.038,sun]);
  tabard(rig,{panel:wine,edge:gold,width:.158,length:.638,emblem:({cloth,metal})=>{
    for(const s of sides) {
      const stitch=(x,y,w)=>[s*x,y,cloth.depthAt(s*x,y)+.007,w,w*.438];
      metal.tube(gold,[stitch(0,-.476,.009),stitch(.064,-.321,.017),stitch(.052,-.19,.005)],4);
      metal.tube(gold,[stitch(.016,-.391,.007),stitch(.017,-.269,.019),stitch(0,-.155,.003)],4);
    }
  }});
  for(const {arm,fore,shin} of pair) {
    const boot=paint(shin);
    boot.metal.tube(gold,[[-.066,-.1,.107,.008],[0,-.149,.138,.016],[.077,-.1,.104,.009]],4);
    const upper=paint(arm);
    upper.cloth.stack(ruby,[
      [-build.upper-.063,.068],[-build.upper,.086],[-.193,.089],[-.157,.119,undefined,0,0,gold],
      [-.117,.148],[-.034,.177],[.058,.145],[.124,.067,undefined,0,0,wine],
    ],9,{warp(p,a,i){if(i>3)p[0]+=.021*Math.sin(a*4);}});
    const sleeve=paint(fore);
    sleeve.cloth.stack(wine,[
      [-build.fore-.02,.068],[-build.fore+.041,.094,undefined,0,0,gold],
      [-.212,.093],[-.138,.104],[-.051,.132,undefined,0,0,ruby],[-.023,.11],[.04,.064],
    ],8);
    sleeve.metal.stack(gold,[[-.222,.098],[-.189,.106],[-.174,.096,undefined,0,0,brass]],8,{
      warp(p,a){p[1]+=.046*Math.sin(a);}
    });
  }
  gloves(rig,{palm:skin,fingers:skin,open:sides,width:.865});
}

function flame(rig) {
  const {right,left,before,paint}=rig;
  const hand=right.hand;
  const fireball=joint(hand,'weapon',-.031,.094,.179);
  const torch=joint(fireball,'heartfire');
  const {light}=paint(torch);
  light.stack(spark,[[0,.043],[.073,.116],[.159,.096],[.271,.043],[.348,.007]],7,{
    warp(p,a,i){p[0]+=.034*Math.sin(i*2.64);}
  });
  const tongues=[];
  for(let i=0;i<5;i++){
    const a=i*1.257;
    const x=Math.sin(a),z=Math.cos(a);
    const lick=joint(torch,'wisp_'+i,x*.06,.031,z*.06,0,a);
    paint(lick).light.tube(fire,[
      [0,-.018,-.021,.049,.033,scarlet],[.052,.061,.033,.076,.031,fire],
      [.028,.152,.082,.048,.038,sunfire],[-.024,.223,.033,.033,.017,fire],
      [.027,.323-.047*(i%3),.099,.003,.003,spark],
    ],5);
    tongues.push(lick);
  }
  joint(fireball,'socket_muzzle',0,.114,0);
  joint(left.hand,'socket_ability',.04,.106,.167);
  before.push(q=>{
    const {wind,strike,loose,step,surge,spell,time,motion,draw,soul,down}=q;
    const scale=(.919+.251*wind-.444*strike+.149*spell+.34*surge+.049*soul)*(1-down);
    fireball.position.y=.094+.116*(strike+(q.skill==='dragon_slave'?surge:0))+.044*loose;
    fireball.quaternion.copy(hand.quaternion).invert();
    torch.scale.setScalar(Math.max(.001,scale));
    torch.rotation.set(-.267*step-.413*wind-.672*loose,.87*time*motion,.153*draw);
    tongues.forEach((wick,i)=>{
      const shake=Math.sin(time*(7.931-.287*i)+i*1.43)*motion;
      wick.rotation.x=.167*shake+.24*surge+.16*wind;
      wick.scale.y=1+.297*shake+.193*wind;
    });
  });
}

function dance({body,head,pelvis,right,left,before}) {
  before.push(q=>{
    const {wind,strike,loose,spell,surge,skill,breath,bank}=q;
    const flash=skill==='laguna_blade'?spell:0;
    const wave=skill==='dragon_slave'?spell:0;
    const blow=spell-wave-flash;
    const rise=wave+flash;
    const hit=strike+wave*surge;
    const steady=Math.max(spell,wind+strike);
    const walk=q.walk*(1-steady), step=q.step*(1-steady);
    body.rotation.y+=.392-.731*wind+.194*strike+.231*wave-.502*blow-.322*flash;
    body.rotation.x+=.014-.109*wind+.147*strike-.119*flash+.199*blow;
    body.rotation.z*=.769-.536*steady;
    body.position.y+=.028*wind-.067*strike-.097*blow+.041*flash;
    pelvis.position.y=body.position.y;
    head.rotation.y-=.828*body.rotation.y;
    head.rotation.x-=.092-.061*wind+.141*blow+.059*flash;
    right.elbow.set(-.62,-.731,-.976);
    left.elbow.set(.758,-.866,-.518);
    reach(right.hand,
      -.586-.124*wind+.387*hit-.047*blow-.086*flash+.08*loose+.041*walk,
      1.123+.029*breath+.363*wind+.234*strike+.232*flash+.134*wave-.096*blow+.073*walk,
      .478-.356*wind+.351*hit-.111*loose-.121*step-.154*flash+.023*blow-.106*walk,
      -.292-.684*hit-.151*wind-.211*flash+.078*step,
      -.296-.228*wind+.467*hit-.186*flash,
      -.261+.113*walk+2.86*hit+.604*wind+.75*wave*(1-surge));
    reach(left.hand,
      .639+.028*breath-.218*wind+.069*strike-.204*wave-.245*blow+.04*walk-.073*flash,
      .996+.316*wind-.07*strike+.278*wave+.222*blow+.646*flash-.38*surge*blow-.106*walk,
      .157+.38*wind-.172*strike+.347*blow+.166*rise+.111*surge*rise+.126*walk,
      -.122-.539*wind-.647*wave+1.278*blow-.82*flash-.311*surge,
      1.039-.66*wind-.593*rise+.146*step-.923*blow,
      .131+.13*bank-.294*flash);
  });
}

export function ember(foe){
  const rig=figure('lina',foe,{hip:.941,neck:.811,span:.272,shoulder:.484,ankle:.122,
    stance:.139,upper:.368,fore:.354,thigh:.439,shin:.437,scale:1.086});
  // Open the casting hand over most of the windup. Her seventh
  // ringlet can reduce the throw to eleven frames.
  rig.before.push(q=>{
    const arc=ease(.262,.988,q.charge);
    q.wind=ease(0,.385,q.charge)*(1-arc)*q.weight;
    q.strike=Math.max(q.hold,arc*q.weight);
  });
  diadem(rig);
  wildfire(rig);
  silk(rig);
  dance(rig);
  flame(rig);
  return rig.finish();
}
