import { fabricJoint, joint, shade, sides, TAU } from './sculpt.js';
import { figure, reach } from './rig.js';
import { face } from './faces.js';
import { boots, gloves, tunic, gem, gold, sun, ink } from './tailor.js';
import { collar, coatTails, tabard } from './regalia.js';
import { star, crystal, loop } from './inlays.js';

const twilight=0x343172, plum=0x522895, violet=0x8555dc, piping=0xd9aa62;
const sky=0x9ec3ff, umber=0x90503b, velvet=0x211d46;
const amethyst=[0xab61ff,0x6a24c8,0xffd5ff];
const lilac=[0xcb85ff,0x923cef,0xffebfe];

function curls({head,paint}) {
  const {cloth,metal} = paint(head);
  const raven=0x211528;
  cloth.stack(raven,[[-.168,.186,.119,-.082],[-.06,.257,.218,-.069],
    [.103,.272,.22,-.067],[.247,.186,.167,-.067]],10);
  for(let i=0;i<15;i++) {
    const a=(i+2.56)*TAU/19;
    const y=.018 + Math.cos(a)*.102 + Math.sin(a*4)*.023;
    const r=.063+.027*(1-Math.cos(a*.76));
    cloth.tube(i%2?raven:0x302039,[
      [.237*Math.sin(a),y-.064,.223*Math.cos(a)-.052,r*.48],
      [.251*Math.sin(a-.09),y,.243*Math.cos(a-.09)-.049,r],
      [.241*Math.sin(a+.044),y+.084,.227*Math.cos(a+.044)-.036,r*.89],
      [.196*Math.sin(a),y+.137,.191*Math.cos(a)-.03,r*.54],
    ],6);
  }
  for (const s of sides) {
    cloth.tube(0x2a172c,[
      [s*.099,.161,.111,.038],[s*.159,.121,.169,.059],
      [s*.201,.062,.164,.037],[s*.174,.031,.198,.021],[s*.156,.042,.21,.004],
    ],6);
    cloth.tube(raven,[
      [s*.224,.112,.082,.046],[s*.248,.054,.133,.059],
      [s*.243,-.012,.115,.042],[s*.214,-.032,.118,.013],
    ],6);
    loop(metal,piping,s*.248,-.104,.108,.026,.051,.008,8,s*.354);
    if(s<0) star(metal,sun,s*.255,-.155,.115,.026,.05);
  }
}

function observatoryHat({head,paint,before}) {
  const hat=fabricJoint(head,'hat',0,.171,-.035);
  const {cloth,metal,light}=paint(hat);
  hat.scale.y=.844;
  const brim = [
    [-.026,.249,.232,0,0,ink],[-.067,.468,.404,0,0,velvet],
    [-.088,.633,.522,0,0,plum],[-.075,.661,.551,0,0,piping],
    [-.038,.653,.548,0,0,gold],[-.031,.616,.519,0,0,twilight],
    [-.014,.438,.397,0,0,twilight],[.019,.291,.267,0,0,velvet],
  ];
  cloth.stack(twilight,brim,20,{caps:false,warp(p,a,i){
    const edge=1-Math.abs(i-3.5)/4.5;
    p[1]+=edge*(.076*Math.sin(2*a-.52)+.061*Math.cos(a)+.029*Math.sin(3*a+.8))
      +.087*edge*Math.max(0,Math.cos(a));
    p[2]*=1-.177*Math.max(0,Math.cos(a));
    if(i===5) p[3]=shade(p[3],1+.222*Math.sin(a*5));
  }});
  cloth.stack(twilight,[
    [-.019,.342,.299,0,0,velvet],[.037,.37,.319,0,0,gold],
    [.081,.359,.314,0,0,plum],[.132,.344,.296,-.003,.012,plum],
    [.158,.347,.293,-.014,.017,piping],[.179,.321,.288,-.028,.016,twilight],
    [.228,.276,.247,-.064,.019,shade(twilight,.72)],
    [.35,.249,.204,-.1,-.021],[.464,.19,.146,-.14,-.119,0x453876],
    [.549,.126,.115,-.159,-.251,0x4e387e],
    [.575,.077,.064,-.137,-.368,0x7061a3],[.553,.03,.028,-.108,-.478,piping],
    [.48,.011,.016,-.057,-.536,sun],
  ],12,{warp(p,a,i){
    p[1]+=(i<6?.026:.023)*Math.sin(a*2-.67);
    if(i>5) p[3]=shade(p[3],.96+.196*Math.cos(3*a+.27*i));
    if(i>8) p[1]-=.043*Math.sin(a);
  }});
  // A raised filigree and stone mark the front even in silhouette.
  for(const s of sides){
    metal.tube(gold,[
      [s*.03,.119,.339,.017],[s*.139,.145,.317,.015],
      [s*.202,.198,.257,.015],[s*.172,.237,.21,.012],[s*.132,.211,.228,.006],
    ],4);
    star(metal,piping,s*.246,.131,.237,.04,.056);
  }
  gem(metal,gold,0,.171,.361,.098,.147,.044);
  crystal(light,amethyst,0,.179,.409,.05,.093);
  const thread = [
    [.139,.182,.263,.009],[.193,.222,.186,.012],[.196,.271,.131,.009],
    [.161,.305,.108,.01],[.093,.329,.126,.008],[.021,.348,.125,.007],
    [-.084,.39,.108,.004],
  ];
  metal.tube(piping,thread,4);
  for (const [x,y,z,w] of thread.filter((_,i)=>i%2)) star(metal,sun,x,y,z,.027,.037);
  for (const [x,z,size] of [[-.439,.007,.067],[-.391,.141,.044],[-.513,.099,.03]]) {
    const ornament=joint(hat,'constellation',x,.038,z,-1.238,.111,.148);
    star(paint(ornament).metal,piping,0,0,0,size,size*1.3);
  }
  const pendent=joint(hat,'pendant',-.527,.486,-.061);
  const pendant=paint(pendent);
  pendant.metal.tube(gold,[[0,.022,0,.009],[0,-.111,0,.008]],4);
  crystal(pendant.light,lilac,0,-.147,0,.039,.078);
  before.push(({walk,step,breath,spell,motion,time})=>{
    hat.rotation.set(-.148-.079*step+.029*breath+.058*spell,.069,-.103+.058*walk);
    pendent.rotation.z=.2*Math.sin(time*4.53)*motion-.35*walk;
    pendent.rotation.x=.27*step+.18*spell;
  });
}

function robes(rig) {
  const {paint,body,pair,build,livery}=rig;
  boots(rig,{trousers:velvet,toe:velvet,upper:twilight,cuff:piping,shin:plum,width:.89});
  gloves(rig,{palm:umber,fingers:0xa66247,open:[-1]});
  tunic(rig,{shirt:twilight,hem:plum,sash:livery.flag,edge:piping,width:1.01,length:.223});
  coatTails(rig,{hue:twilight,trim:piping,width:.512,length:.804,lining:plum,gap:.518});
  tabard(rig,{panel:livery.lining,edge:piping,width:.163,length:.698,
    emblem:({metal})=>{
      star(metal,sun,0,-.297,.118,.081,.121);
      gem(metal,gold,0,-.468,.137,.022,.045,.015);
    }});
  collar(rig,{low:.321,center:plum,edge:piping,height:.613,inlay:violet});
  const chest=paint(body);
  chest.cloth.stack(umber,[[.432,.122],[.673,.111]],8);
  chest.cloth.stack(twilight,[
    [.474,.307,.216,-.014,0,velvet],[.558,.331,.231,-.027],
    [.702,.39,.277,-.055,0,plum],[.731,.39,.278,-.053,0,piping],
  ],14,{start:1.013,arc:TAU-2.026,caps:false,warp(p,a,i){
    p[1]-=.086*Math.cos(a);p[2]+=.052*Math.sin(a)**2;
  }});
  for(const s of sides) {
    chest.metal.tube(piping,[
      [s*.029,.042,.225,.014],[s*.184,.183,.148,.012],
      [s*.23,.354,.201,.015],[s*.297,.546,.173,.023],
    ],4);
  }
  gem(chest.metal,gold,0,.401,.275,.112,.131,.036);
  crystal(chest.light,amethyst,0,.401,.299,.061,.079);
  for(const {arm,fore,s} of pair){
    const upper=paint(arm),cuff=paint(fore);
    const t=build.upper,l=build.fore;
    upper.cloth.stack(twilight,[
      [-t-.055,.077],[-t+.031,.118],[-t*.5,.128],[-.148,.168,undefined,0,0,livery.flag],
      [-.112,.188,undefined,0,0,livery.flag],[-.096,.193,undefined,0,0,piping],
      [-.068,.195,undefined,0,0,piping],[-.042,.195],[.043,.169],[.094,.107],
    ],10,{warp(p,a){p[1]+=s*.046*Math.sin(a);p[3]=shade(p[3],1+.193*Math.cos(a*5));}});
    star(upper.metal,piping,s*.06,-.046,.181,.049,.066);
    cuff.cloth.stack(twilight,[
      [-l+.021,.083,undefined,0,0,velvet],[-l+.034,.181,undefined,0,0,piping],
      [-l+.067,.185,undefined,0,0,piping],[-l+.093,.169,undefined,0,0,plum],
      [-l*.45,.128],[-.049,.113],[.061,.086],
    ],9,{warp(p,a,i){
      p[2]+=Math.sin(3*a)*.018;
      if(i>0&&i<4) p[1]+=.038*Math.cos(a-.4);
    }});
    cuff.metal.stack(gold,[[-l+.025,.093],[-l+.04,.104],[-l+.093,.091]],7);
  }
}

function stole({body,paint,before,livery}) {
  const stole=fabricJoint(body,'star_chart',0,.526,-.201);
  const {cloth,metal}=paint(stole);
  const row=(t,w,z,c)=>[-1,-.84,-.45,0,.45,.84,1].map(x=>[
    w*x,-t+Math.abs(x)*t*.163,z+.052*x*x,
    Math.abs(x)>.87?piping:c,
  ]);
  cloth.patch(twilight,[
    row(.827,.159,-.347,gold),row(.773,.231,-.316,livery.flag),
    row(.655,.241,-.273,plum),row(.322,.247,-.155,twilight),
    row(.163,.286,-.106,twilight),row(0,.273,-.049,plum),
  ]);
  const site=(x,t)=>[x,-t,-.069-.4*t];
  for(const [x,t,r] of [[0,.41,.061],[-.101,.339,.027],[.096,.271,.021],
    [-.117,.527,.021],[.119,.566,.027],[.032,.624,.018]]){
    star(metal,sun,...site(x,t),r,r*1.321);
  }
  metal.tube(piping,[[-.1,.338],[0,.41],[.096,.272],[.119,.566],[.031,.624],[-.119,.527],[0,.41]]
    .map(([x,t])=>[...site(x,t),.006]),4);
  before.push(({step,walk,spell,breath})=>{
    stole.rotation.set(.381*step+.101*spell+.063*breath,.058*walk,.087*walk);
  });
}

function astrolabe({left,paint,before}) {
  const wand=joint(left.hand,'weapon');
  const {cloth,metal}=paint(wand);
  cloth.stack(0x4e2947,[[-.927,.033],[-.86,.052],[-.216,.043],
    [.126,.041],[.519,.049],[.609,.073]],7);
  for(const y of [-.892,-.156,.141,.581]) {
    metal.stack(gold,[[y-.049,.039],[y-.027,.059],[y+.013,.072],[y+.044,.054]],6);
  }
  const frame=joint(wand,'orbit',0,.796,0);
  const mount=paint(frame);
  loop(mount.metal,gold,0,0,0,.191,.223,.027,17);
  const wheel=joint(frame,'epicycle');
  loop(paint(wheel).metal,sky,0,0,0,.197,.165,.013,16);
  const spark=joint(frame,'lode');
  crystal(paint(spark).light,lilac,0,0,0,.098,.159,6);
  for(const s of sides) star(mount.metal,sun,s*.191,0,.022,.061,.078);
  star(mount.light,sky,0,.227,.025,.051,.08);
  joint(spark,'socket_ability');
  before.push(({time,spell,walk,motion,wind,strike})=>{
    frame.rotation.y=-.209+.38*walk;
    wheel.rotation.set(.95 + .11*walk,.458+.47*Math.sin(time*2.97)*motion,
      .27*Math.sin(3.41*time)*motion+2.118*spell);
    spark.rotation.y=time*1.328*motion + 2.2*spell + wind + 1.3*strike;
    spark.scale.setScalar(.94+.069*Math.sin(time*4)*motion+.36*spell+.166*wind);
  });
}

function constellation({right,paint,node,before}) {
  const stone=joint(right.hand,'lance',0,.197,.124);
  crystal(paint(stone).light,amethyst,0,0,0,.112,.197,6);
  joint(stone,'socket_muzzle',0,0,.029);
  const lights=sides.map(s=>{
    const light=joint(node,s<0?'spark_r':'spark_l');
    crystal(paint(light).light,amethyst,0,0,0,.085,.157);
    return light;
  });
  before.push(({time,step,walk,wind,strike,spell,surge,skill,motion,down})=>{
    const power=.94 + .077*Math.sin(time*3.56)*motion+.3*wind-.63*strike;
    stone.rotation.set(.071+strike*.88+surge,time*1.413*motion+2.322*spell,.132*walk);
    stone.position.y=.197+.029*Math.sin(time*4.4)*motion+.16*wind;
    stone.scale.setScalar(power*(1-.997*down));
    for(let i=0;i<2;i++) {
      const s=sides[i],gem=lights[i];
      const orbit=motion*time*1.77+i*3.03;
      const collapse=skill==='dread_well'?surge:0;
      gem.position.set(s*(.719+.169*spell-.16*wind-.176*collapse)+.033*Math.sin(orbit),
        1.518+.129*Math.sin(orbit)+s*.138+.184*wind+.274*spell-.529*collapse-.87*down,
        -.147+.31*Math.cos(orbit)-.21*step+.279*strike);
      gem.rotation.set(.105*Math.cos(orbit),orbit*1.517,.175*s+.126*walk);
      gem.scale.setScalar((.91+.158*spell-.411*strike)*(1-.997*down));
    }
  });
}

function gesture({body,head,left,right,before}) {
  before.push(({step,walk,breath,wind,strike,loose,skill,spell,surge})=>{
    const pin=skill==='stillpoint'?spell:0;
    const pull=skill==='dread_well'?spell:0;
    const rupture=skill==='unmake'?spell:0;
    const line=spell-pull-pin-rupture;
    const gather=wind+pull*.6;
    const push=strike+line*.85;
    body.rotation.y-=.156+.427*gather-.514*push;
    body.rotation.x+=.034-.144*gather+.134*push-.244*rupture;
    body.position.y+=.069*gather+.058*pin-.1*pull+.063*rupture;
    head.rotation.y-=.734*body.rotation.y;
    head.rotation.x-=.097-.094*gather+.126*rupture;
    body.position.x-=.042*push;
    right.elbow.set(-.93,-.77,-.38);
    left.elbow.set(.879,-.69,-.41);
    reach(left.hand,.557+.09*walk-.119*pin+.268*rupture,.998+.054*walk+.029*breath+.198*pin+.297*rupture,
      .3-.108*walk+.173*pin+.162*pull,.12+.139*walk+.624*pin+.241*pull,
      .219-.124*push,-.231-.19*gather+.232*pin-.337*rupture);
    reach(right.hand,-.456-.104*walk+.293*push-.085*gather+.139*pin-.294*rupture,
      1.141-.106*walk+.044*breath+.199*gather+.184*push+.203*pin+.423*rupture+.069*surge,
      .421+.087*walk+.049*step-.104*gather+.321*push+.03*loose+.103*pin,
      -.174-.071*walk-.53*push-.314*pin+.712*pull-.843*rupture,
      -.138+.46*push-.51*gather,.053-.45*push-.217*rupture);
  });
}

export function astromancer(foe) {
  const rig=figure('tiger',foe,{neck:.803,shoulder:.486,span:.301,scale:1.039});
  face(rig,{skin:umber,iris:0xf2a138,brow:0x23152a,arch:.096,square:.62,mouth:0x733e42,nose:.93});
  curls(rig);
  observatoryHat(rig);
  robes(rig);
  stole(rig);
  astrolabe(rig);
  constellation(rig);
  gesture(rig);
  return rig.finish();
}
