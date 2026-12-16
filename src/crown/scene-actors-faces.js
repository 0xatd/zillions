import { joint, sides, shade, TAU } from '../captains/sculpt.js';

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
function face(rig,{eye,flare,brow,point=false,smile=false,elder=false}) {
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
    const lid=joint(head,s>0?'eye_l':'eye_r',s*.116,.014,.235);
    const {cloth,light}=rig.paint(lid);
    const edge=(x,y,z)=>[s*x,y,z];
    cloth.facet(ink,[edge(-.105,-.033,.01),edge(.005,.067,.013),edge(.116,.064,-.023),
      edge(.048,-.011,.007),edge(-.048,-.036,.011)],edge(0,.016,.024));
    light.facet(eye,[edge(-.081,-.019,.017),edge(-.009,.029,.031),edge(.075,.031,.006),
      edge(.035,-.003,.019),edge(-.028,-.022,.027)],edge(-.019,.006,.037).concat(flare));
    light.oval(flare,-s*.024,.001,.033,.019,.016,.009,6,3);
    rig.before.push(({time,down,hurt,reduced})=>{
      const blink=reduced?0:Math.max(0,1-Math.abs((time+1.74)%4.33-.091)/.091);
      lid.scale.y=Math.max(.033,1-blink-.93*down-.56*hurt);
    });
    shape(brow,[[.009,.077,.26],[.047,.025,.279],[.173,.093,.249],
      [.24,.095,.153],[.196,.169,.195],[.067,.074,.273]],[.118,.089,.286,shade(brow,1.8)]);
  }
  m.facet(tan,[[-.035,.069,.249],[.035,.069,.249],[.069,-.076,.241],
    [.002,-.113,.259],[-.075,-.078,.238]],[0,-.056,elder?.368:.339,fire]);
  for(const s of sides) m.triangle(0x712029,[s*.021,-.092,.295],[s*.061,-.076,.266],[s*.047,-.093,.269]);
  if(elder)return;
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
    [-.104,.391,.259,.076],[-.264,.397,.253,.05],[-.359,.492,.29,.002]]);
  swoop(m,dusk,shine,[[.014,.321,.181,.053],[.093,.271,.249,.049],
    [.099,.196,.257,.035],[.067,.135,.283,.002]],[1,0,0]);
}

export function fenFace(rig,covered) {
  face(rig,{eye:0x66ff08,flare:0xf0ff32,brow:dark,point:true});
  const {cloth:m}=rig.paint(rig.head);
  forelock(m);
  m.facet(dark,[[-.076,-.208,.261],[0,-.247,.27],[.079,-.197,.262],
    [.064,-.299,.295],[-.009,-.413,.379],[-.069,-.303,.278]],[.002,-.288,.347,shine]);
  for(const s of sides) {
    swoop(m,dusk,shine,[[s*.173,.082,-.041,.113],[s*.242,-.122,-.027,.116],
      [s*.286,-.211,.091,.075],[s*.28,-.293,.197,.006]],[1,0,0]);
  }
  if(!covered){
    m.oval(dark,0,.125,-.084,.302,.258,.306,11,6);
    for(let i=0;i<9;i++) {
      const a=-1.52+i*.388,x=Math.sin(a),z=-Math.cos(a);
      swoop(m,dusk,shine,[[.139*x,.31,-.02,.098],[.246*x,.251+.076*Math.sin(i),.241*z,.128],
        [.301*x,.112,.306*z,.113],[.349*x,-.02,.398*z,.074],
        [.396*x,.025*Math.sin(i),.49*z,.002]],[x,0,z]);
    }
  }
}
