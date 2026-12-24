import { joint, sides, shade, TAU } from './sculpt.js';
import { gold, light } from './highmere-regalia.js';

const ink=0x1b1027, dusk=0x351d3f, dark=0x21112e, shine=0x69435f;
const skin=0xef8654, tan=0xbc4c36, fire=0xffad69;

// One sweep of hair or beard. Broad ridges have a single warm plane and
// a blue-violet underside. The tapered end turns away from the cheek.
export function swoop(m,base,highlight,path,axis=[0,1,0]) {
  m.tube(base,path,6,{axis,warp(p,a,i,j) {
    p[3]=j===1?highlight:j===4?shade(base,.36):j===0?shade(base,1.21):base;
  }});
}

// The front of the skull has wide, angular planes for the temples and
// chin. The features sit in front of it, under the swept brow.
function face(rig,{eye,flare,brow,exposure=3,acting,point=false,smile=false,elder=false}) {
  const {head}=rig;
  head.position.set(0,1.002,.093);
  head.scale.set(1.126,1.18,1.105);
  const {cloth:m}=rig.paint(head);
  const plane=(y,w,z,c)=>[
    [-w,y,.016,c],[-w*.81,y,z*.778,c],[-w*.51,y,z*.978,c],
    [0,y,z,c],[w*.51,y,z*.978,c],[w*.81,y,z*.778,c],[w,y,.016,c],
    [w*.712,y,-.136,c],[0,y,-.203,c],[-w*.712,y,-.136,c],
  ];
  m.patch(skin,[plane(-.299,.147,.228,tan),plane(-.264,.217,.253,skin),
    plane(-.186,.216,.227,skin),plane(-.129,.237,.224,skin),
    plane(-.047,.261,.221,fire),plane(.032,.262,.213,tan),
    plane(.126,.253,.246,skin),plane(.254,.229,.174,skin),plane(.317,.117,.079,tan)],
    {closed:true,caps:true});
  m.stack(tan,[[-.483,.177,.164,-.074],[-.238,.176,.155,-.045,0,skin],[-.061,.143,.16]],8);
  for(const s of sides) {
    const at=(x,y,z,c)=>[s*x,y,z,c];
    const shape=(c,path,center)=>m.facet(c,path.map(v=>at(...v)),at(...center));
    shape(skin,[[.139,-.012,.222],[.251,.016,.12],[.256,-.087,.125],
      [.205,-.173,.159],[.144,-.103,.216]],[.206,-.047,.216,0xff9953]);
    const ear=point?[.493,.164,.231]:[.337,.047,.028];
    shape(tan,[[.227,.029,.058],ear,[.312,-.104,.05],[.23,-.14,.064]],
      [.267,-.016,.126,skin]);
    shape(skin,[[.224,.018,.099],ear,[.329,.014,.144],[.268,-.087,.123]],
      [.294,.003,.137,fire]);
    shape(0x892e2a,[[.272,-.008,.138],point?[.416,.093,.217]:[.324,.02,.109],
      [.301,-.077,.121]],[.298,-.024,.134,tan]);
    if(acting)continue;
    const lid=joint(head,s>0?'eye_l':'eye_r',s*.116,.014,.235);
    const {cloth,light}=rig.paint(lid);
    const edge=(x,y,z)=>[s*x,y,z];
    cloth.facet(ink,[edge(-.105,-.033,.01),edge(.005,.067,.013),edge(.116,.064,-.023),
      edge(.048,-.011,.007),edge(-.048,-.036,.011)],edge(0,.016,.024));
    const hue=[0xefe0ca,0xffedc9,0xc1f78c,eye][exposure];
    light.facet(hue,[edge(-.081,-.019,.017),edge(-.009,.029,.031),edge(.075,.031,.006),
      edge(.035,-.003,.019),edge(-.028,-.022,.027)],edge(-.019,.006,.037).concat(exposure===3?flare:hue));
    if(exposure===3) light.oval(flare,-s*.024,.001,.033,.019,.016,.009,6,3);
    else {
      const x=-s*.018;
      light.oval(ink,x,.004,.038,.031,.025,.006,10,4);
      light.oval([0x864323,0x8bcd39,0x4efe32][exposure],x,.004,.042,.026,.022,.005,10,4);
      light.oval(exposure===1?0x854220:ink,x,.006,.046,.016,.018,.004,8,4);
      if(exposure===1)light.oval(ink,x,.006,.049,.009,.011,.003,8,4);
      light.oval(0xfff8d8,x-.01,.015,.05,.007,.006,.003,6,3);
    }
    rig.before.push(({time,down,hurt,reduced})=>{
      const blink=reduced||down?0:Math.max(0,1-Math.abs((time+1.74)%4.33-.091)/.091);
      lid.scale.y=Math.max(.033,1-blink-.93*down-.56*hurt);
    });
    shape(brow,[[.009,.077,.26],[.047,.025,.279],[.173,.093,.249],
      [.24,.095,.153],[.196,.169,.195],[.067,.074,.273]],[.118,.089,.286,shade(brow,1.8)]);
  }
  m.facet(tan,[[-.035,.069,.249],[.035,.069,.249],[.069,-.076,.241],
    [.002,-.113,.259],[-.075,-.078,.238]],[0,-.056,elder?.368:.339,fire]);
  for(const s of sides) m.triangle(0x712029,[s*.021,-.092,.295],[s*.061,-.076,.266],[s*.047,-.093,.269]);
  if(elder||acting)return;
  const arc=smile?1:-1;
  const line=(rise,width,z)=>[-1,-.5,0,.5,1].map(t=>[width*t,
    -.154+rise+arc*.029*t*t+(smile?.016*t:0),z-.028*t*t]);
  m.patch(ink,[line(-.028,.132,.243),line(.018,.117,.248),line(.031,.088,.244)]);
  m.patch(0xffefc6,[line(-.014,.11,.247),line(.011,.099,.252)]);
}

function forelock(m) {
  for(const s of sides) {
    swoop(m,dark,shine,[[s*.166,.239,.13,.07],[s*.232,.148,.157,.091],
      [s*.239,.038,.148,.048],[s*.18,-.043,.19,.003]],[1,0,0]);
  }
  swoop(m,dark,shine,[[.117,.233,.145,.064],[.037,.328,.229,.114],
    [-.113,.331,.316,.096],[-.288,.265,.336,.117],
    [-.409,.204,.31,.084],[-.48,.11,.277,.027],[-.471,.061,.254,.002]]);
  swoop(m,dark,0x583250,[[.095,.214,.23,.021],[-.013,.272,.297,.073],
    [-.133,.236,.344,.071],[-.239,.185,.325,.054],[-.31,.099,.294,.037],
    [-.338,-.01,.23,.004]]);
  swoop(m,dark,shine,[[.141,.232,.143,.041],[.053,.352,.214,.069],
    [-.104,.391,.259,.076],[-.236,.358,.321,.051],[-.324,.399,.364,.002]]);
  swoop(m,dusk,shine,[[.014,.321,.181,.053],[.093,.271,.249,.049],
    [.099,.196,.257,.035],[.067,.135,.283,.002]],[1,0,0]);
}

export function fenFace(rig,exposure=0,acting) {
  face(rig,{exposure,acting,eye:0x66ff08,flare:0xf0ff32,brow:dark,point:true});
  const {cloth:m}=rig.paint(rig.head);
  forelock(m);
  const beard=(p,y,z)=>{
    const pt=(x,h,d,c)=>[x,h-y,d-z,c];
    p.facet(dark,[pt(-.076,-.208,.261),pt(0,-.247,.27),pt(.079,-.197,.262),
      pt(.064,-.299,.295),pt(-.009,-.413,.379),pt(-.069,-.303,.278)],pt(.002,-.288,.347,shine));
  };
  if(acting)acting(rig,exposure,beard);
  else beard(m,0,0);
  for(const s of sides) {
    swoop(m,dusk,shine,[[s*.173,.082,-.041,.113],[s*.242,-.122,-.027,.116],
      [s*.286,-.211,.091,.075],[s*.28,-.293,.197,.006]],[1,0,0]);
  }
}

export function pellFace(rig) {
  const ivory=0xffeff2, wine=0x783751, pearl=0xeacedd;
  face(rig,{eye:0xffcfd8,flare:ivory,brow:pearl,elder:true});
  const head=rig.head;
  head.scale.set(1.272,1.111,1.169);
  head.position.y=.992;
  const m=rig.paint(head).cloth;
  m.oval(pearl,0,.113,-.129,.334,.263,.273,11,6);
  // A broad swept-back shock of white, read from behind during play.
  for(let i=-2;i<=2;i++){
    const x=.067*i,h=.137-.012*Math.abs(i);
    swoop(m,pearl,ivory,[[x,.195,.12,h*.56],[x,.298,.136,h*.84],
      [x*1.11,.39,.003,h],[x*1.26,.337,-.226,h*.911],
      [x*1.15,.229,-.367,h*.611],[x,.246,-.44,.004]],[1,0,0]);
  }
  const jaw=joint(head,'jaw',0,-.127,.216);
  const mouth=rig.paint(jaw).cloth;
  mouth.oval(0x260e28,0,-.086,.028,.192,.115,.062,10,5);
  mouth.oval(wine,0,-.13,.09,.12,.052,.022,8,4);
  for(const s of sides) {
    for(let i=0;i<3;i++){
      const y=.153-.121*i;
      swoop(m,pearl,ivory,[[s*.159,y+.059,.007,.101],[s*.278,y,-.023,.087],
        [s*.364,y+.031,-.164,.124],[s*.386,y+.096,-.28,.086],
        [s*.398,y+.183,-.363,.004]]);
    }
    m.tube(ivory,[[s*.026,.019,.273,.024],[s*.093,.065,.283,.044],
      [s*.204,.113,.236,.042],[s*.253,.108,.197,.007]],5,{axis:[0,1,0]});
    // Hooked moustache tips curl back above the pauldrons.
    swoop(m,pearl,ivory,[[s*.028,-.089,.289,.046],[s*.098,-.061,.322,.057],
      [s*.204,-.11,.333,.077],[s*.341,-.126,.319,.087],
      [s*.456,-.079,.27,.057],[s*.531,.016,.204,.037],[s*.523,.139,.187,.003]]);
    m.tube(ivory,[[0,-.121,.317,.023],[s*.078,-.134,.312,.025],
      [s*.139,-.162,.253,.021]],5,{axis:[0,1,0]});
  }
  for(let i=-1;i<=1;i++) {
    const braid=joint(jaw,'beard-braid',i*.14,-.132+.023*Math.abs(i),.057);
    const {cloth,metal}=rig.paint(braid);
    const r=i?.116:.153;
    const at=(y,w,z,c)=>[y,r*w,r*w*.818,z,-i*y*.131,c];
    cloth.stack(pearl,[at(-.563,.011,.189,ivory),at(-.432,.81,.143,pearl),
      at(-.325,.524,.167,0xc58eab),at(-.186,1,.112,ivory),at(-.076,1,.064),
      at(.036,.475,.017)],7,{flat:true});
    metal.stack(gold,[at(-.406,.741,.165),at(-.367,.778,.166,light),at(-.321,.726,.163)],8);
    rig.before.push(q=>braid.rotation.x=.16*Math.sin(3*q.time+1.18*i)*q.motion*(1-q.down)-.216*q.step-.332*q.hurt);
  }
  rig.before.push(q=>jaw.rotation.x=-.094-.39*q.spell-.11*q.wind+.078*q.breath);
}

export function nixFace(rig,acting) {
  const indigo=0x2c124f, plum=0x5930a5;
  face(rig,{eye:0xff859d,flare:0xffebd9,brow:indigo,smile:true,acting});
  if(acting)acting(rig);
  const {cloth:m,metal}=rig.paint(rig.head);
  m.oval(indigo,0,.128,-.096,.297,.259,.294,11,6);
  // The nicked eyebrow sits directly above the gold hoop.
  m.tube(0x8d1d42,[[-.061,.226,.257,.003],[-.091,.126,.256,.013],[-.128,.065,.273,.009]],4);
  m.tube(0xa8284a,[[-.12,-.008,.255,.016],[-.183,-.079,.228,.019],
    [-.169,-.092,.226,.012],[-.197,-.187,.191,.002]],5);
  metal.tube(gold,Array.from({length:16},(_,i)=>{
    const a=i*TAU/15;
    return [-.325-.061*Math.cos(a),-.104+.094*Math.sin(a),.146+.03*Math.cos(a),.025];
  }),6);
  for(let i=0;i<9;i++){
    const a=-1.74+i*.434,x=Math.sin(a),z=-Math.cos(a);
    const y=.258+.161*Math.sin(i*2.73);
    swoop(m,indigo,plum,[[.047*x,.216,.136,.133],[.172*x,.238,.222*z,.156],
      [.324*x,.242,.32*z,.14],[.434*x,y,.476*z,.093],
      [.532*x,y+.126,.598*z,.002]],[x,0,z]);
  }
  swoop(m,indigo,plum,[[-.147,.216,.189,.042],[.012,.367,.211,.142],
    [.261,.384,.214,.166],[.387,.295,.226,.113],
    [.427,.176,.226,.064],[.402,-.014,.287,.004]]);
  swoop(m,indigo,plum,[[-.038,.276,.143,.121],[.128,.428,.162,.16],
    [.287,.529,.027,.081],[.392,.663,-.142,.002]]);
  swoop(m,indigo,plum,[[-.114,.308,.187,.089],[-.226,.42,.226,.076],
    [-.341,.413,.211,.065],[-.441,.422,.137,.004]]);
  swoop(m,indigo,plum,[[-.092,.29,.177,.043],[-.168,.288,.252,.077],
    [-.239,.173,.258,.039],[-.213,.047,.251,.003]],[1,0,0]);
}
