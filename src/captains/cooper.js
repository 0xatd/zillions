import { ease, figure, reach } from './rig.js';
import { fabricJoint, joint, mix, shade, sides, TAU } from './sculpt.js';
import { boots, gloves, sleeves, gem, gold, brass, sun, ivory } from './tailor.js';
import { face, lock } from './faces.js';
import { sunburst } from './regalia.js';
import { loop, star } from './inlays.js';

const skin=0xe79461, ginger=0xc45517, malt=0x862c14, tawny=0x933d19;
const wood=0x995127, oak=0xc17737, hoops=0x543a37, rye=0xe69025;
const bark=0x643028, leather=0x552323, burgundy=0x832839, spruce=0x16563d, green=0x31724c;

function publican(rig) {
  const {head,paint,before}=rig;
  head.scale.set(1.281,1.159,1.198);
  face(rig,{skin,iris:0x5d8639,brow:malt,arch:-.033,nose:1.298,bridge:1.428,
    mouth:0x941c17,square:.97,age:.584,gentle:.997,lipWidth:1.306,smile:.021,mouthOpen:.023});
  const {cloth}=paint(head);
  cloth.oval(0xdf6d44,0,-.072,.266,.089,.056,.061,8,4);
  cloth.patch(ivory,[
    [[-.089,-.144,.218],[0,-.151,.259],[.089,-.144,.218]],
    [[-.085,-.133,.227],[0,-.133,.268],[.085,-.133,.227]],
  ]);
  for(const s of sides) {
    cloth.oval(0xe47c55,s*.141,-.064,.159,.092,.069,.058,7,4);
    lock(cloth,malt,[[s*.166,.061,.096,.056],[s*.212,.031,.097,.054],
      [s*.234,-.084,.103,.05],[s*.223,-.136,.146,.078],[s*.196,-.237,.189,.054],
      [s*.121,-.339,.222,.006]]);
    lock(cloth,ginger,[[s*.024,-.102,.247,.019],[s*.076,-.095,.253,.031,.034],
      [s*.124,-.093,.235,.027],[s*.165,-.089,.231,.026],
      [s*.176,-.059,.232,.015],[s*.163,-.043,.236,.004]]);
    lock(cloth,malt,[[s*.059,.014,-.129,.122],[s*.188,.012,-.119,.115],
      [s*.249,-.046,-.101,.087],[s*.243,-.094,-.1,.081],
      [s*.308,-.134,-.098,.062],[s*.347,-.107,-.126,.006]]);
  }
  cloth.stack(leather,[[.093,.258,.242],[.119,.277,.253],[.146,.283,.268],
    [.211,.287,.269],[.258,.216,.23,0,0,bark]],13,{warp(p,a){p[1]+=.021*Math.sin(a);}});
  cloth.stack(burgundy,[
    [.099,.277,.251,0,0,bark],[.13,.369,.32,0,0,leather],[.187,.409,.347],
    [.249,.386,.349,-.015,.026],[.354,.322,.293,-.032,.061],
    [.367,.216,.208,-.038,.095],[.376,.051,.053,-.033,.068,leather],
  ],15,{warp(p,a,i,j){
    p[1]+=.029+.066*Math.sin(a)+.019*Math.sin(a*3);
    if(i>1)p[3]=shade(p[3],j%2?.786:1.239);
  }});
  const knot=joint(head,'cap_button',.057,.404,-.029,-Math.PI/2,0,.3);
  const button=paint(knot);
  loop(button.metal,brass,0,0,0,.081,.083,.011,10);
  gem(button.cloth,tawny,0,0,0,.079,.086,.039);
  star(button.metal,gold,0,0,.032,.067,.082);
  const badge=joint(head,'guild_badge',-.226,.141,.279,-.12,-.55,.115);
  const pin=paint(badge);
  loop(pin.metal,gold,0,0,0,.071,.07,.013,10);
  gem(pin.metal,bark,0,0,0,.061,.062,.006,7);
  star(pin.metal,gold,0,0,.017,.054,.067);
  for(const s of sides) {
    lock(cloth,malt,[[0,.035,-.175,.087],[s*.072,.019,-.201,.103],
      [s*.107,-.084,-.189,.081],[s*.163,-.129,-.156,.064],[s*.207,-.154,-.157,.006]]);
  }
  const beard=fabricJoint(head,'ginger_beard',0,-.165,.092);
  const mane=paint(beard);
  mane.cloth.stack(malt,[
    [-.331,.089,.069,.207],[-.289,.178,.118,.148],[-.184,.255,.156,.101],
    [-.101,.23,.147,.08],[-.046,.161,.082,.05],
  ],10);
  for(const s of sides) {
    for(let i=0;i<4;i++){
      const x=.032+i*.051;
      lock(mane.cloth,i%2?tawny:ginger,[[s*x,-.044,.057,.051],[s*x*1.13,-.089,.161,.056],
        [s*(x-.019),-.153,.196,.063],[s*(x+.043),-.222,.207,.066],
        [s*x,-.266,.234,.059],[s*(x-.031),-.321,.216,.032],
        [s*(x-.044),-.367,.207,.004]]);
    }
    lock(mane.cloth,ginger,[[s*.116,-.167,.188,.081],[s*.073,-.274,.274,.073],
      [s*.086,-.366,.271,.057],[s*.129,-.431,.283,.061],
      [s*.107,-.492,.284,.041],[s*.065,-.512,.31,.005]]);
    mane.metal.stack(gold,[[-.382,.051,.056,.276,s*.092],[-.352,.069,.064,.276,s*.087],
      [-.318,.058,.061,.276,s*.083]],7);
  }
  before.push(q=>{
    const {walk,wind,strike,breath,spell}=q;
    beard.rotation.set(-.149-.204*strike+.129*wind-.196*spell+.064*breath,
      .129*walk+.173*wind-.23*strike,-.085*walk+.081*spell);
  });
}

function waistcoat(rig){
  const {body,paint,livery,pair}=rig;
  boots(rig,{upper:hoops,trousers:leather,shin:bark,toe:leather,cuff:brass,width:1.244});
  sleeves(rig,{shirt:ivory,bracer:bark,trim:brass,width:1.183});
  gloves(rig,{palm:skin,fingers:skin,cuff:gold,width:1.119});
  const {cloth,metal}=paint(body);
  cloth.stack(ivory,[
    [-.18,.336,.289],[-.121,.398,.318],[-.076,.431,.352,.02],
    [.062,.476,.394,.04],[.226,.483,.396,.037],[.349,.477,.368,.019],
    [.481,.408,.283],[.554,.309,.24],[.638,.219,.151,0,0,skin],
  ],13);
  const jacket=[
    [-.171,.445,.361,.02,0,bark],[-.151,.449,.369,.022,0,gold],[-.107,.471,.371,.024],
    [.037,.497,.421,.041],[.198,.498,.436,.021],[.361,.483,.398,.024],[.502,.43,.296],
    [.58,.327,.246,0,0,spruce],[.677,.218,.167,0,0,bark],
  ];
  cloth.stack(spruce,jacket,12,{arc:TAU-.796,start:.398,
    warp(p,a,i,j){if(j===0||j===12)p[3]=gold;else if(i%2)p[3]=shade(green,j%2?1:.821);}
  });
  for(const s of sides) {
    metal.tube(gold,jacket.map(([y,w,d,z=0])=>[s*w*.388,y,d*.927+z,.021]),5);
    for(const y of [.18,.273,.36]){
      const z=cloth.depthAt(s*.236,y)+.016;
      gem(metal,brass,s*.236,y,z,.034,.045,.019,4);
    }
  }
  cloth.stack(livery.flag,[[-.117,.487,.416,.023],[-.086,.503,.437,.023],
    [-.029,.524,.436,.041],[.011,.539,.451,.042,0,leather],[.069,.538,.45,.041,0,bark]],13,
    {warp(p,a){p[1]-=.049*Math.sin(a);}});
  gem(metal,gold,0,-.003,.485,.131,.101,.029);
  gem(metal,leather,0,-.003,.516,.078,.062,.024,5);
  // A patterned brace runs across the broad back of the vest.
  const straps=sides.map(s=>[-.77,-.651,-.41,-.191,0,.211,.46,.69,.91,1.08].map(t=>
    [-1,0,1].map(u=>{
      const x=s*(.311*t+.028*u),y=.223+.198*t-.032*u;
      return [x,y,cloth.depthAt(x,y,false)-.011-(u===0?.014:0)-.004*s,u===0?bark:leather];
    })));
  for(const strap of straps){
    cloth.patch(leather,strap);
    for(const i of [6,7])gem(metal,brass,...strap[i][1].slice(0,3),.029,.034,.021,4);
  }
  gem(metal,gold,0,.223,cloth.depthAt(0,.223,false)-.003,.099,.097,.029,5);
  for(const {arm,s} of pair){
    paint(arm).cloth.stack(ivory,[[-.156,.168],[-.098,.187],[.016,.183],[.112,.126]],8,
      {warp(p,a){p[1]+=.066*Math.sin(a)*s;}});
  }
}

// A round of wooden staves, with broad curved shoulders and recessed head.
function cask({cloth,metal},rad,h) {
  const section=[[-h,.721],[-h*.921,.824],[-h*.651,.946],[0,1],
    [h*.651,.946],[h*.921,.824],[h,.721]];
  cloth.stack(wood,section.map(([y,w])=>[y,w*rad]),12,{
    warp(p,a,i,j){p[3]=shade(j%2?oak:wood,.78+.21*(i%3));},flat:true,
  });
  for(const s of sides) {
    metal.stack(0x373444,[[.505*h*s,rad*1.012],[.56*h*s,rad*1.015,undefined,0,0,0x685763],
      [.78*h*s,rad*.966],[.809*h*s,rad*.924]],12);
    metal.stack(brass,[[.911*h*s,rad*.848],[h*s,rad*.841],[h*s,rad*.731]],10);
  }
}

function keg(rig){
  const {left,paint,before}=rig;
  const handle=joint(left.hand,'barrel_grip');
  const barrel=joint(handle,'barrel',.445,0,.086);
  cask(paint(barrel),.363,.352);
  const {metal}=paint(handle);
  metal.tube(hoops,[[.207,-.189,.058,.038],[0,-.154,0,.037],
    [0,.154,0,.037],[.207,.189,.058,.038]],6);
  const top=joint(barrel,'brew_badge',0,.365,0,-Math.PI/2);
  sunburst(paint(top).metal,0,0,0,.166,{rays:.36});
  const band=paint(barrel).metal;
  for(const s of sides) {
    for(let i=0;i<9;i++) {
      const a=i*TAU/9;
      const x=Math.sin(a)*.358,z=Math.cos(a)*.358;
      band.facet(gold,[[x+.017,s*.227,z],[x,s*.249,z+.019],[x-.017,s*.227,z],[x,s*.201,z-.02]],
        [x*1.059,s*.225,z*1.059]);
    }
  }
  joint(barrel,'barrel_floor',.364,0,0);
  const pips=[];
  for(let i=0;i<2;i++){
    const pip=joint(top,'brew_hit_'+(i+1),i?.144:-.144,.122,.023);
    gem(paint(pip).light,sun,0,0,0,.046,.053,.031,4);
    pips.push(pip);
  }
  joint(handle,'socket_ability',.205,0,.137);
  before.push(q=>{
    const {skill,cast,step,walk,wind,spell,surge,brewHits}=q;
    const rolling=skill==='barrel_roll';
    const tossed=rolling?ease(.658,.539,cast)*ease(.023,.22,cast):0;
    handle.scale.setScalar(1-.999*tossed);
    handle.rotation.y=(-.04+.191*walk+.21*wind-.187*step+.053*spell)*(1-surge);
    barrel.rotation.y=-.197*step-.036*walk+(rolling?1.446*surge:0);
    pips.forEach((p,i)=>p.scale.setScalar(i<brewHits?1:.001));
  });
  left.rest={width:1.082,height:.826,depth:-.374,x:0,y:0,z:-Math.PI/2};
}

function tankard({paint,right,before}) {
  const cup=joint(right.hand,'weapon',0,.042,.293);
  const {metal,cloth}=paint(cup);
  metal.tube(brass,[[0,-.161,-.169,.042],[0,-.119,-.289,.046],
    [0,.094,-.298,.043],[0,.141,-.166,.042]],6);
  cask({cloth,metal},.197,.256);
  const froth=joint(cup,'foam',0,.26,0);
  const cap=paint(froth);
  cap.light.oval(rye,0,-.006,0,.162,.029,.153,8,3);
  for(let i=0;i<8;i++) {
    const a=i*2.399963,r=.053+.086*(i%3)/2;
    cap.cloth.oval(ivory,r*Math.sin(a),.018+.024*(i%2),r*Math.cos(a),.074,.049,.078,6,3);
  }
  const foam=paint(froth).cloth;
  foam.tube(ivory,[[-.053,.001,.133,.033],[-.087,-.073,.149,.031],
    [-.084,-.144,.163,.024],[-.082,-.188,.179,.008]],6);
  gem(metal,brass,0,0,.19,.127,.132,.036,6);
  star(metal,gold,0,0,.225,.083,.109);
  joint(cup,'socket_muzzle',0,.066,.211);
  before.push(q=>{
    const {time,motion,walk,step,strike,wind,surge,skill}=q;
    const pour=skill==='hearthmist'?surge:0;
    froth.rotation.set(.007*step-.133*strike+.171*wind+.197*pour,0,.068*walk);
    froth.scale.y=1+.205*Math.sin(time*6.81)*motion+.592*strike+.461*pour;
  });
  right.rest={width:1.076,height:.278,depth:-.367,x:0,y:-1.012,z:.046};
}

function swagger({body,pelvis,head,left,right,before}) {
  before.push(q=>{
    const {walk,step,wind,strike,loose,spell,surge,skill,breath}=q;
    const toss=skill==='barrel_roll'?spell:0;
    const slam=skill==='brew'?spell:0;
    const pour=skill==='hearthmist'?spell:0;
    const drop=(slam+toss)*surge;
    body.rotation.y+=.136-.776*wind+.511*strike-.355*drop;
    body.rotation.x+=-.088-.118*wind+.276*strike+.248*drop+.117*pour;
    body.rotation.z+=.027+.067*walk+.111*strike-.098*wind+.083*drop;
    body.position.y+=.063*wind-.084*strike+.114*(slam+toss)-.277*drop;
    pelvis.position.y=body.position.y+.148*drop+.065*strike;
    head.rotation.x+=.046-.174*wind+.117*strike;
    head.rotation.y-=.753*body.rotation.y;
    right.elbow.set(-.923,-.726+.38*wind,-.283);
    left.elbow.set(.781,-.846,-.277);
    reach(right.hand,
      -.626-.278*wind+.46*strike+.187*loose-.098*toss+.088*pour+.048*walk,
      1.001+.018*breath+.31*wind+.145*strike+.129*toss+.038*walk+.139*pour,
      .397-.518*wind+.517*strike-.128*loose+.237*pour-.134*walk,
      -.038+.526*strike+.372*wind+.146*walk+1.316*pour,
      -.304-.592*wind+.703*strike+.218*pour-.191*walk,
      .063+.173*walk+.144*loose-.19*strike-.258*wind);
    reach(left.hand,
      .791-.074*wind+.026*strike-.129*drop+.049*walk,
      mix(1.034+.071*step+.019*breath+.344*(slam+toss)+.052*walk,.821,drop),
      .146+.228*wind-.291*strike+.39*drop+.172*walk-.065*step,
      (-.217*step+.234*walk+.111*wind-.063*strike)*(1-drop),
      .173+.19*walk-.238*drop,
      -Math.PI/2+(-.069*walk+.058*breath)*(1-drop));
  });
}

export function cooper(foe) {
  const rig=figure('john',foe,{hip:.699,shoulder:.474,span:.386,neck:.779,ankle:.119,
    stance:.201,thigh:.328,shin:.313,step:.337,upper:.356,fore:.356,seat:.453,scale:1.134});
  publican(rig);
  waistcoat(rig);
  keg(rig);
  tankard(rig);
  swagger(rig);
  return rig.finish();
}
