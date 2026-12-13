import { ease, figure, reach } from './rig.js';
import { fabricJoint, joint, mix, shade, sides, TAU } from './sculpt.js';
import { boots, gloves, sleeves, gem, gold, brass, sun, ivory } from './tailor.js';
import { face, lock } from './faces.js';
import { sunburst } from './regalia.js';
import { loop, star } from './inlays.js';

const skin=0xe79861, ginger=0xbf561b, malt=0x843516, tawny=0x953719;
const wood=0x995127, oak=0xc17737, hoops=0x543a37, rye=0xe69025;
const bark=0x643028, leather=0x552323, burgundy=0x742936, spruce=0x16563d, green=0x31724c;

function publican(rig) {
  const {head,paint,before}=rig;
  head.scale.set(1.281,1.159,1.198);
  face(rig,{skin,iris:0x5d8639,brow:tawny,arch:-.023,nose:1.298,bridge:1.428,
    square:1.05,gentle:1.248,masked:true,
    sclera:0xffdfba,lash:.946});
  const {cloth}=paint(head);
  cloth.oval(0xdf6d44,0,-.072,.266,.089,.056,.061,8,4);
  // The split in his moustache shows the bright crescent of his grin.
  const smile=(h,z)=>Array.from({length:7},(_,i)=>{
    const u=(i-3)/3;
    return [u*.113,h-(.108+h)*u*u,z-(z-.196)*u*u];
  });
  cloth.patch(0x4a181a,[smile(-.171,.237),smile(-.127,.239)]);
  cloth.patch(ivory,[smile(-.144,.241),smile(-.126,.246)]);
  cloth.tube(0xbb553b,smile(-.17,.239).map((p,i)=>[...p,.002+.011*Math.sin(i*Math.PI/6)]),5);
  for(const s of sides) {
    const eye=head.getObjectByName(s>0?'eye_l':'eye_r');
    before.push(({spell,wind,breath,strike})=>{
      eye.scale.y*=.659-.276*spell-.297*wind+.12*strike+.061*breath;
    });
    cloth.oval(0xe5724e,s*.141,-.058,.163,.092,.077,.058,7,4);
    const crease=(x,y,w)=>[s*x,y,cloth.depthAt(s*x,y)+.003,w];
    cloth.tube(0xa65f38,[crease(.087,-.013,.002),crease(.132,-.014,.005),
      crease(.179,.007,.003),crease(.198,.009,.002)],4,{caps:false});
    cloth.tube(0x9f4e32,[crease(.146,-.029,.002),crease(.171,-.024,.004),
      crease(.196,-.009,.002)],4,{caps:false});
    lock(cloth,ginger,[
      [s*.029,.077,.243,.005],[s*.068,.085,.244,.021],[s*.113,.089,.225,.024],
      [s*.158,.077,.201,.019],[s*.198,.052,.153,.006],
    ],{caps:false});
    lock(cloth,malt,[[s*.166,.061,.096,.056],[s*.212,.031,.097,.054],
      [s*.234,-.084,.103,.05],[s*.223,-.136,.146,.078],[s*.196,-.237,.189,.054],
      [s*.121,-.339,.222,.006]]);
    const whisker=joint(head,s<0?'whisker_r':'whisker_l',s*.032,-.095,.237);
    const lip=paint(whisker).cloth;
    lock(lip,tawny,[[-s*.025,-.012,.023,.027],[s*.039,.005,.031,.036],
      [s*.084,-.001,.015,.031],[s*.121,-.006,.006,.031],
      [s*.154,.009,-.004,.028],[s*.158,.039,-.012,.006]],{caps:false});
    lock(lip,ginger,[[-s*.011,.002,.032,.022],[s*.037,.01,.047,.029],
      [s*.085,.007,.039,.027],[s*.122,.001,.026,.023],
      [s*.152,.022,.018,.014],[s*.139,.044,.025,.004]],{caps:false});
    before.push(({time,motion,spell,surge,wind,walk,down})=>{
      whisker.rotation.z=s*(.054+.116*spell+.164*surge+.119*wind+
        .051*Math.sin(time*5.672+s)*motion+.038*walk)*(1-down);
    });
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
    p[1]+=.018+.057*Math.sin(a)+.024*Math.sin(a*3)+.008*Math.sin(a*7);
    if(i>1)p[3]=shade(p[3],j%2?.786:1.239);
  }});
  const knot=joint(head,'cap_button',.075,.393,-.034,-Math.PI/2,0,.3);
  const button=paint(knot);
  loop(button.metal,brass,0,0,0,.081,.083,.011,10);
  gem(button.cloth,tawny,0,0,0,.079,.086,.039);
  star(button.metal,gold,0,0,.032,.067,.082);
  const badge=joint(head,'guild_badge',-.225,.14,.266,-.12,-.55,.115);
  const pin=paint(badge);
  loop(pin.metal,gold,0,0,0,.071,.07,.013,10);
  gem(pin.metal,bark,0,0,0,.061,.062,.006,7);
  star(pin.metal,gold,0,0,.017,.054,.067);
  loop(pin.metal,brass,0,0,.016,.049,.047,.005,8);
  for(const s of sides){
    lock(cloth,tawny,[[s*.161,.122,.127,.021],[s*.219,.099,.089,.036],
      [s*.244,.068,.079,.021],[s*.229,.032,.112,.011],[s*.197,.009,.133,.003]],{caps:false});
  }
  for(const s of sides) {
    lock(cloth,malt,[[0,.035,-.175,.087],[s*.072,.019,-.201,.103],
      [s*.107,-.084,-.189,.081],[s*.163,-.129,-.156,.064],[s*.207,-.154,-.157,.006]]);
  }
  const beard=fabricJoint(head,'ginger_beard',0,-.165,.092);
  const mane=paint(beard);
  const plaits=joint(beard,'plaits',0,-.218,.215);
  mane.bend={child:plaits,weight:(_,y)=>ease(.139,.44,-y)};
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
    lock(mane.cloth,tawny,[[s*.021,-.084,.133,.031],[s*.038,-.102,.201,.046],
      [s*.028,-.164,.241,.045],[s*.074,-.226,.266,.021],[s*.042,-.266,.276,.005]],{caps:false});
    mane.cloth.tube(0xdf7326,[[s*.163,-.126,.218,.006],[s*.123,-.172,.263,.013],
      [s*.133,-.227,.287,.016],[s*.117,-.287,.316,.007]],4,{caps:false});
    lock(mane.cloth,ginger,[[s*.116,-.167,.188,.081],[s*.073,-.274,.274,.073],
      [s*.086,-.366,.271,.057],[s*.129,-.431,.283,.061],
      [s*.107,-.492,.284,.041],[s*.065,-.512,.31,.005]]);
    mane.metal.stack(gold,[[-.382,.051,.056,.276,s*.092],[-.352,.069,.064,.276,s*.087],
      [-.318,.058,.061,.276,s*.083]],7,{caps:false});
    gem(mane.metal,brass,s*.088,-.351,.342,.029,.032,.018,4);
  }
  before.push(q=>{
    const {walk,wind,strike,breath,spell}=q;
    plaits.rotation.set(.166*walk-.171*strike+.119*wind+.112*q.surge,
      -.214*spell+.18*q.bank,.192*walk+.117*q.follow);
    beard.rotation.set(-.149-.204*strike+.129*wind-.196*spell+.064*breath,
      .129*walk+.173*wind-.23*strike,-.085*walk+.081*spell);
  });
}

function waistcoat(rig){
  const {body,paint,livery,pair}=rig;
  boots(rig,{upper:hoops,trousers:leather,shin:bark,toe:leather,cuff:brass,width:1.244});
  sleeves(rig,{shirt:ivory,bracer:bark,trim:brass,width:1.183});
  gloves(rig,{palm:skin,fingers:skin,cuff:gold,width:1.119,release:(q,s)=>s>0?rolling(q):0});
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
      [.78*h*s,rad*.966],[.809*h*s,rad*.924]],12,{caps:false});
    metal.stack(brass,[[.911*h*s,rad*.848],[h*s,rad*.841],[h*s,rad*.715]],10,{caps:false});
  }
}

// The field effect takes over the rolling barrel at the handle
// almost immediately. Keep his fingers wide until the hand returns.
function rolling({skill,cast}) {
  return skill==='barrel_roll'?ease(.991,.897,cast)*ease(.026,.268,cast):0;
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
    const {step,walk,wind,spell,surge,brewHits}=q;
    const tossed=rolling(q);
    handle.scale.setScalar(1-.999*tossed);
    handle.rotation.y=(-.04+.191*walk+.21*wind-.187*step+.053*spell)*(1-surge);
    barrel.rotation.y=-.197*step-.036*walk+1.446*tossed;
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
    const {wind,strike,loose,spell,surge,skill,breath,follow}=q;
    const toss=skill==='barrel_roll'?spell:0;
    const slam=skill==='brew'?spell:0;
    const pour=skill==='hearthmist'?spell:0;
    const drop=slam*ease(.782,.593,q.cast)*ease(.194,.46,q.cast);
    const steady=1-Math.max(spell,wind+strike);
    const walk=q.walk*steady, step=q.step*steady;
    const fling=toss*(1-.58*surge);
    body.rotation.y+=.136-.587*wind+.419*strike-.355*drop-.612*fling;
    body.rotation.x+=-.088-.118*wind+.263*strike+.248*drop+.117*pour+.183*toss;
    body.rotation.z=(body.rotation.z+.067*q.walk)*(.311+.397*steady)+.027+.071*strike-.078*wind+.083*drop;
    body.position.y+=.057*wind-.071*strike+.109*slam-.273*drop-.083*toss-.041*follow;
    pelvis.position.y=body.position.y+.148*drop+.061*strike;
    head.rotation.x+=.018-.139*wind+.034*strike+.063*drop;
    head.rotation.y-=.753*body.rotation.y;
    right.elbow.set(-.923,-.516,-.876);
    left.elbow.set(.781,-.546,-.897);
    reach(right.hand,
      -.626-.139*wind+.363*strike+.11*loose-.038*toss+.047*pour+.048*walk,
      1.001+.018*breath+.271*wind+.139*strike+.086*toss+.038*walk+.139*pour-.168*follow,
      .397-.356*wind+.478*strike-.097*loose+.187*pour-.134*walk-.166*toss-.068*slam,
      -.038+.506*strike+.261*wind+.146*walk+1.365*pour+.206*follow,
      -.304-.438*wind+.513*strike+.218*pour-.191*walk+.386*follow,
      .063+.173*walk+.144*loose-.19*strike-.258*wind);
    reach(left.hand,
      .791-.074*wind+.014*strike-.118*drop+.049*walk-.439*fling,
      mix(1.034+.071*step+.019*breath+.304*slam+.052*walk-.151*toss,.821,drop),
      .146+.228*wind-.227*strike+.39*drop+.136*walk-.065*step+.559*fling,
      (-.217*step+.234*walk+.111*wind-.063*strike+.712*fling)*(1-drop),
      .173+.19*walk-.238*drop-.297*fling,
      -Math.PI/2+(-.069*walk+.058*breath+.282*fling)*(1-drop));
  });
}

export function cooper(foe) {
  const rig=figure('john',foe,{hip:.699,shoulder:.474,span:.386,neck:.779,ankle:.119,
    stance:.201,thigh:.328,shin:.313,step:.337,upper:.356,fore:.356,seat:.453,scale:1.134});
  rig.before.push(q=>{
    const swing=ease(.341,.997,q.charge);
    q.wind=ease(0,.394,q.charge)*(1-swing)*q.weight;
    q.strike=Math.max(q.hold,swing*q.weight);
  });
  publican(rig);
  waistcoat(rig);
  keg(rig);
  tankard(rig);
  swagger(rig);
  return rig.finish();
}
