import { fabricJoint, joint, mix, shade, sides, TAU } from './sculpt.js';
import { ease, figure, reach } from './rig.js';
import { face, lock } from './faces.js';
import { boots, gloves, tunic, gem, gold, sun, ink } from './tailor.js';
import { collar, coatTails, tabard } from './regalia.js';
import { star, crystal, loop } from './inlays.js';

const twilight=0x343172, plum=0x522895, violet=0x8555dc, piping=0xd9aa62;
const sky=0x9ec3ff, umber=0x804734, velvet=0x211d46;
const amethyst=[0xab61ff,0x6a24c8,0xffd5ff];
const lilac=[0xcb85ff,0x923cef,0xffebfe];

function curls({head,paint,before}) {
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
    const side=joint(head,s<0?'curls_r':'curls_l',s*.161,.123,.091);
    const hair=paint(side).cloth;
    for(let i=0;i<3;i++) {
      const x=i*.048, drop=i*.049;
      const tuft=(u,v,z,w)=>[s*(u+x),v-drop,z-.101*i,w,w*.844];
      lock(hair,i%2?0x25172b:0x352139,[
        tuft(.023,.042,.064,.04),tuft(.071,.003,.074,.059),tuft(.113,-.043,.063,.043),
        tuft(.099,-.097,.085,.029),tuft(.066,-.094,.099,.016),tuft(.058,-.071,.089,.003),
      ],{caps:false});
    }
    lock(hair,raven,[
      [s*-.032,.051,.019,.059],[s*.009,.004,.067,.061],[s*.029,-.006,.127,.048],
      [s*.012,-.047,.134,.028],[s*.037,-.074,.111,.015],[s*.052,-.062,.093,.003],
    ],{caps:false});
    before.push(q=>{
      side.rotation.x=.083*q.step+.041*q.breath+.117*q.strike-.133*q.wind;
      side.rotation.z=s*(.047*q.breath+.096*q.surge)+.123*q.walk;
    });
    loop(metal,piping,s*.248,-.104,.108,.026,.051,.008,8,s*.354);
    if(s<0) star(metal,sun,s*.255,-.155,.115,.026,.05);
  }
  lock(cloth,raven,[[.021,.218,.127,.067],[-.055,.164,.198,.06],[-.051,.115,.232,.047],
    [-.012,.097,.249,.032],[.017,.133,.236,.014],[.004,.154,.228,.003]],{caps:false});
}

function observatoryHat({head,paint,before}) {
  const hat=fabricJoint(head,'hat',0,.171,-.035);
  const {cloth,metal}=paint(hat);
  hat.scale.y=.951;
  const brim = [
    [-.026,.249,.232,0,0,ink],[-.067,.468,.404,0,0,velvet],
    [-.088,.633,.522,0,0,plum],[-.075,.661,.551,0,0,piping],
    [-.038,.653,.548,0,0,gold],[-.031,.616,.519,0,0,twilight],
    [-.014,.438,.397,0,0,twilight],[.019,.291,.267,0,0,velvet],
  ];
  const seam=[];
  cloth.stack(twilight,brim,20,{caps:false,warp(p,a,i,j){
    const edge=1-Math.abs(i-3.5)/4.5;
    p[1]+=edge*(.076*Math.sin(2*a-.52)+.061*Math.cos(a)+.029*Math.sin(3*a+.8))
      +.087*edge*Math.max(0,Math.cos(a));
    p[2]*=1-.177*Math.max(0,Math.cos(a));
    if(i===5) p[3]=shade(p[3],1+.222*Math.sin(a*5));
    if(i===5||i===6) (seam[i-5]??=[])[j]=p;
  }});
  const folds=[];
  const cap=paint(joint(hat,'crown')).cloth;
  cap.stack(twilight,[
    [-.019,.342,.299,0,0,velvet],[.037,.37,.319,0,0,gold],
    [.081,.359,.314,0,0,plum],[.132,.344,.296,-.003,.012,plum],
    [.158,.347,.293,-.014,.017,piping],[.179,.321,.288,-.028,.016,twilight],
    [.228,.276,.247,-.064,.019,shade(twilight,.72)],
    [.35,.249,.204,-.1,-.021],[.464,.19,.146,-.14,-.119,0x453876],
    [.549,.126,.115,-.159,-.251,0x4e387e],
    [.575,.077,.064,-.137,-.368,0x7061a3],[.553,.03,.028,-.108,-.478,piping],
    [.48,.011,.016,-.057,-.536,sun],
  ],12,{warp(p,a,i,j){
    p[1]+=(i<6?.026:.023)*Math.sin(a*2-.67);
    if(i>5) p[3]=shade(p[3],.96+.196*Math.cos(3*a+.27*i));
    if(i>8) p[1]-=.043*Math.sin(a);
    (folds[i]??=[])[j]=p;
  }});
  // Carry the chart up the rear seam. Every segment follows an edge
  // of the hat, keeping its tiny stars attached in the elevated view.
  const route=[[5,7],[6,7],[7,6],[7,5],[8,5],[9,5],[9,6],[10,6]];
  const sites=route.map(([i,j],index)=>{
    const [x,y,z]=folds[i][j], a=j*TAU/12;
    const p=[x+.007*Math.sin(a),y+.009,z+.008*Math.cos(a)];
    if(index===1||index===3||index===5||index===7) {
      const stitch=joint(hat,'seam_star',...p,-.749,a);
      const r=index===3?.053:.029;
      star(paint(stitch).metal,sun,0,0,0,r,r*1.237);
    }
    return [...p,.006];
  });
  metal.tube(piping,sites,4,{caps:false});
  // Raise the court filigree directly from the crown, independently
  // of the brim where its front edge curls up in front of the band.
  const wire=(x,y,w)=>[x,y,cap.depthAt(x,y)+.011,w];
  for(const s of sides){
    metal.tube(gold,[wire(s*.03,.119,.017),wire(s*.139,.145,.015),
      wire(s*.202,.198,.015),wire(s*.172,.237,.012),wire(s*.132,.211,.006)],4);
    star(metal,piping,...wire(s*.246,.131,.04),.056);
  }
  const crest=joint(hat,'crest',0,.166,cap.depthAt(0,.166)+.018,-.351);
  gem(paint(crest).metal,gold,0,0,0,.098,.139,.059);
  crystal(paint(crest).light,lilac,0,.003,.057,.05,.092);
  const thread = [
    wire(.139,.182,.009),wire(.193,.222,.012),wire(.196,.271,.009),
    wire(.161,.305,.01),wire(.093,.329,.008),wire(.021,.348,.007),
    wire(-.084,.39,.004),
  ];
  metal.tube(piping,thread,4);
  for (const [x,y,z,w] of thread.filter((_,i)=>i%2)) star(metal,sun,x,y,z,.027,.037);
  // A ring of eight stars is stitched into the upper surface. The
  // embroidery follows the brim’s folds even when it turns edge-on.
  function point(u,v,h=.009) {
    const j=Math.floor(u), x=u-j, a=j%20, b=(j+1)%20;
    const w=Math.max(0,x+v-1);
    return [0,1,2].map(i=>seam[0][a][i]*(1-x-v+w)+seam[0][b][i]*(x-w)
      +seam[1][a][i]*(v-w)+seam[1][b][i]*w+(i===1?h:0));
  }
  metal.tube(piping,Array.from({length:21},(_,j)=>[...point(j,.387),.0085]),4,
    {axis:[0,1,0],caps:false});
  for(const j of [2,4,6,9,11,14,16,18]){
    const size=j%3===0 ? 1 : .81;
    const edge=Array.from({length:8},(_,i)=>{
      const a=TAU*i/8,r=i%2?.34:1;
      return [...point(j+.276*size*r*Math.sin(a),.388+.361*size*r*Math.cos(a),.014),i%2?piping:sun];
    });
    metal.facet(sun,edge,point(j,.388,.036));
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
  const site=(x,t)=>[x,-t,cloth.depthAt(x,-t,false)-.013];
  for(const [x,t,r] of [[0,.41,.061],[-.101,.339,.027],[.096,.271,.021],
    [-.117,.527,.021],[.119,.566,.027],[.032,.624,.018]]){
    star(metal,sun,...site(x,t),r,r*1.321);
  }
  metal.tube(piping,[[-.1,.338],[0,.41],[.096,.272],[.119,.566],[.031,.624],[-.119,.527],[0,.41]]
    .map(([x,t])=>[...site(x,t),.006]),4);
  const tail=fabricJoint(stole,'chart_hem',0,-.291,-.148);
  paint(stole).bend={child:tail,weight:(_,y)=>ease(.21,.766,-y)};
  before.push(({step,walk,spell,surge,breath,phase,follow})=>{
    stole.rotation.set(.268*step+.101*spell+.039*breath,.058*walk,.087*walk);
    tail.rotation.set(.236*step+.173*surge-.071*breath,
      .164*step*Math.sin(phase*TAU-.98)-.091*follow,.057*walk);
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

function constellation({right,paint,node,after}) {
  const stone=joint(right.hand,'lance',0,.197,.124);
  crystal(paint(stone).light,amethyst,0,0,0,.112,.197,6);
  joint(stone,'socket_muzzle',0,0,.029);
  const lights=sides.map(s=>{
    const light=joint(node,s<0?'spark_r':'spark_l');
    crystal(paint(light).light,amethyst,0,0,0,.085,.157);
    return light;
  });
  const local=stone.quaternion.clone();
  after.push(q=>{
    const {time,step,walk,wind,strike,spell,surge,skill,motion,down}=q;
    const lance=skill==='rift_lance'?spell:0;
    const push=Math.max(strike,lance);
    const shed=Math.max(q.hold,lance*ease(.792,.555,q.cast));
    const power=.94+.077*Math.sin(time*3.56)*motion+.197*wind+.122*q.draw;
    // Keep a floating shard upright through the curl of the wrist. It
    // tips towards the target as his hand turns over, then leaves.
    stone.rotation.set(.071+1.479*push+.112*surge,
      time*1.413*motion+2.322*spell,.104*walk*(1-push),'ZXY');
    local.copy(right.hand.quaternion).invert();
    stone.quaternion.premultiply(local);
    stone.position.set(0,.263+.021*Math.sin(time*4.4)*motion+.031*wind-.061*push,
      .082+.209*push+.073*surge).applyQuaternion(local);
    stone.scale.setScalar(Math.max(.001,power*(1-down)*(1-shed)));
    for(let i=0;i<2;i++) {
      const s=sides[i],gem=lights[i];
      const orbit=motion*time*1.77+i*3.03;
      const collapse=skill==='dread_well'?surge:0;
      const lift=skill==='unmake'?spell:0;
      const still=skill==='stillpoint'?spell:0;
      // Keep the high satellite above his casting arm and the low one
      // below the dial. Unmake lifts the pair over the brim, Dread Well
      // draws them down to either side and Stillpoint arrests their spin.
      const cycle=Math.sin(orbit)*(1-still);
      const h=mix(s<0?1.982:1.322,2.316,lift);
      gem.position.set(s*(.957+.067*spell-.157*collapse)+.053*cycle,
        mix(h,1.717,still)+.119*cycle+.06*wind-.571*collapse-.887*down,
        -.124+.15*Math.cos(orbit)*(1-still)-.212*step+.077*strike);
      gem.rotation.set(.105*Math.cos(orbit)*(1-still),Math.sin(orbit)*1.731*(1-still),
        (.175*s+.126*walk)*(1-still));
      gem.scale.setScalar((.91+.158*spell-.411*strike)*(1-.997*down));
    }
  });
}

function gesture({body,pelvis,head,left,right,before}) {
  before.push(q=>{
    const {step,walk,breath,loose,skill,spell,surge}=q;
    const pin=skill==='stillpoint'?spell:0;
    const pull=skill==='dread_well'?spell:0;
    const rupture=skill==='unmake'?spell:0;
    const line=spell-pull-pin-rupture;
    const castOut=ease(.384,.981,q.charge);
    const gather=q.wind*(1-castOut)+pull*.6;
    const push=Math.max(castOut*q.draw,q.hold)+line*.898;
    const steady=Math.max(gather,push,spell);
    const stride=walk*(1-steady);
    body.rotation.y-=.156+.411*gather-.517*push+.197*pin;
    body.rotation.z*=1-.683*q.hurt;
    body.rotation.x+=.034+.129*q.hurt-.112*gather+.107*push-.177*rupture-.138*step*steady;
    body.position.y+=.048*gather+.035*pin-.1*pull+.058*rupture;
    pelvis.position.y=body.position.y;
    head.rotation.y-=.734*body.rotation.y;
    head.rotation.x-=.083+.061*q.hurt-.094*gather+.089*rupture-.106*step*steady;
    body.position.x-=.042*push;
    right.elbow.set(-.93,-.77,-.38);
    left.elbow.set(.879,-.69,-.41);
    reach(left.hand,.557+.09*stride+.087*pin+.198*rupture,
      .998+.054*stride+.029*breath+.134*pin+.267*rupture,
      .3-.108*stride+.213*pin+.162*pull,.12+.139*stride+.702*pin+.241*pull,
      .219-.124*push,-.231-.19*gather+.034*pin-.304*rupture);
    reach(right.hand,-.456-.104*stride+.227*push-.109*gather+.073*pin-.239*rupture,
      1.141-.106*stride+.044*breath+.187*gather+.179*push+.169*pin+.391*rupture+.056*surge,
      .421+.087*stride+.049*step*(1-steady)-.104*gather+.281*push+.03*loose+.068*pin-.086*rupture,
      -.174-.071*stride+.454*push-.314*pin+.741*pull-.314*rupture,
      -.138+.34*push-.51*gather,.053-.122*push-.217*rupture);
  });
}

export function astromancer(foe) {
  const rig=figure('tiger',foe,{neck:.803,shoulder:.486,span:.313,upper:.371,fore:.369,scale:1.039});
  face(rig,{skin:umber,iris:0xf2a138,brow:0x23152a,arch:.077,square:.826,mouth:0x914e46,
    nose:1.111,bridge:1.273,age:.367,lipWidth:1.093,fullness:1.393,smile:.001});
  curls(rig);
  observatoryHat(rig);
  robes(rig);
  stole(rig);
  astrolabe(rig);
  constellation(rig);
  gesture(rig);
  return rig.finish();
}
