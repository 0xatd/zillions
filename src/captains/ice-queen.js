import { ease, figure, reach } from './rig.js';
import { fabricJoint, joint, shade, sides, TAU } from './sculpt.js';
import { gloves, gem, steel, silver } from './tailor.js';
import { lock, face } from './faces.js';
import { pelt, plait } from './mantles.js';
import { star, crystal } from './inlays.js';

const woad=0x172052, cobalt=0x3358aa, lake=0x298acc;
const snow=0xd8eaff, dusk=0x737ea8, hair=0xc9cbde, deep=0x666580;
const glacier=[0x46c6ff,0x2954ba,0xe9fcff];
const skin=0x7e4331, claret=0x743537;
const frost=0x93eeff;

// The crown silhouette has one tall central peak and smaller, alternating
// ice fins that carry around the back of the head.
function diadem(rig) {
  const {paint,head,before}=rig;
  const arch=joint(head,'winter_crown',0,.176,0);
  const fins=[];
  const {metal,light}=paint(arch);
  metal.stack(steel,[[-.009,.311,.293,0,0,dusk],[.013,.318,.301,0,0,silver],
    [.032,.315,.297],[.051,.296,.279,0,0,dusk]],14,{
    warp(p,a){ p[1]+=.068*Math.sin(a)**2-.042*Math.max(0,Math.cos(a))**6; },
  });
  // The longest point hangs down between her brows, cradled by silver.
  for(const s of sides) {
    metal.tube(silver,[[s*.212,.048,.223,.017],[s*.117,.015,.292,.019],
      [s*.044,-.015,.321,.014],[0,-.069,.314,.003]],4,{caps:false});
  }
  crystal(light,glacier,0,-.034,.332,.029,.068,4);
  for(let i=0;i<12;i++) {
    const a=TAU*i/12, x=Math.sin(a),z=Math.cos(a);
    const h=i===0?.196:i%2?.103:.164;
    const pivot=joint(arch,'rime_fin',x*.311,h*.783+.051*x*x,z*(z<0?.407:.291),.304,a,-.073*Math.sin(4*a));
    crystal(paint(pivot).light,glacier,0,0,0,h*.364,h);
    if(z>=0)gem(paint(pivot).metal,silver,0,-h*.485,.048,h*.172,h*.373,.028,4);
    fins.push(pivot);
  }
  before.push(({spell,surge,wind,breath,skill,time,motion})=>{
    const flare=skill==='whiteout'?spell:.285*spell;
    for(let i=0;i<fins.length;i++) {
      const pivot=fins[i];
      pivot.rotation.x=.304+.221*flare+.062*wind+.078*surge;
      pivot.scale.y=1+.087*wind+.213*flare+.086*surge+.013*breath+.037*motion*Math.cos(time*2.84+i*2.3);
    }
  });
}

function coiffure(rig) {
  const {paint,head,before}=rig;
  face(rig,{skin,brow:0x827476,iris:0x73d9ff,mouth:claret,arch:.138,square:.423,
    age:1.073,nose:1.197,bridge:1.173,smile:-.004,lash:.947,lipWidth:1.11,fullness:1.39,gentle:.311});
  const {cloth,light}=paint(head);
  // Shallow folds flank the nose and chin. Attach to the faceted cheek,
  // keeping the raised, warmer edge just above the creased shadow.
  const crease=path=>cloth.patch(skin,path.map(([x,y,w])=>[
    [x,y-w,cloth.depthAt(x,y-w)+.003,shade(skin,.813)],
    [x,y,cloth.depthAt(x,y)+.005,shade(skin,1.36)],
    [x,y+w*.78,cloth.depthAt(x,y+w*.78)+.002,skin],
  ]));
  for(const s of sides){
    crease([[s*.068,-.088,.002],[s*.082,-.098,.004],[s*.099,-.125,.005],
      [s*.113,-.159,.006],[s*.111,-.164,.001]]);
    crease([[s*.108,-.049,.002],[s*.141,-.044,.004],[s*.162,-.035,.004],[s*.193,-.028,.001]]);
    crease([[s*.15,-.048,.002],[s*.184,-.043,.004],[s*.203,-.035,.002]]);
    crease([[s*.062,-.177,.002],[s*.084,-.169,.005],[s*.113,-.167,.001]]);
    crease([[s*.006,.079,.001],[s*.029,.095,.004],[s*.03,.118,.002]]);
  }
  crease([[-.137,.1,.002],[-.083,.109,.004],[0,.114,.003],[.074,.111,.004],[.134,.101,.001]]);
  crease([[-.098,.12,.002],[-.035,.133,.004],[.047,.129,.003],[.119,.117,.002]]);
  // A swept high bun, the swept-back sides of the part and escaping wisps.
  cloth.stack(hair,[
    [-.144,.215,.167,-.131,0,deep],[-.056,.285,.187,-.144,0,dusk],
    [.093,.301,.224,-.067],[.198,.291,.236,-.041],
    [.271,.241,.202,-.042],[.338,.152,.168,-.081],
  ],12,{warp(p,a,i,j){if(j%2===1&&i>1)p[3]=shade(hair,.811);}});
  cloth.oval(deep,.014,.288,-.224,.237,.202,.219,6,3);
  for(let i=0;i<6;i++){
    const a=i*TAU/6,x=Math.sin(a),z=Math.cos(a);
    lock(cloth,i%2?snow:hair,[
      [x*.211,.174,z*.128-.208,.091],[x*.221,.29,z*.183-.219,.088],
      [x*.156,.401,z*.149-.217,.083],[x*.008,.468,z*.024-.186,.052],
    ],{caps:false});
  }
  for(const s of sides) {
    for(let i=0;i<4;i++) {
      const x=(.022+i*.025)*s;
      lock(cloth,i%2?hair:snow,[
        [x,.128+i*.047,.184,.031],[s*(.108+.021*i),.161+i*.043,.194-.024*i,.069],
        [s*(.223+.014*i),.108+i*.069,.097-.052*i,.078],
        [s*.269,.012+i*.074,-.007-.059*i,.079],[s*.196,-.031+i*.077,-.206,.052],
      ],{caps:false});
    }
    lock(cloth,snow,[[s*.148,.186,.189,.038],[s*.225,.091,.157,.036],
      [s*.206,.027,.204,.021],[s*.194,-.061,.183,.016],
      [s*.231,-.122,.157,.012],[s*.207,-.23,.135,.002]]);
    const drop=joint(head,s>0?'pendant_l':'pendant_r',s*.257,-.039,.071);
    const pendant=paint(drop);
    gem(pendant.metal,silver,0,-.021,0,.028,.057,.024,5);
    crystal(pendant.light,glacier,0,-.118,0,.032,.098);
    before.push(({time,step,bank,motion,spell})=>{
      drop.rotation.x=.126+.398*step+.171*Math.sin(time*4.957)*motion;
      drop.rotation.z=s*(.112+.163*spell)+.123*bank;
    });
    light.tube(frost,[[s*.067,-.043,.228,.002],[s*.084,-.053,.226,.003],
      [s*.127,-.041,.207,.001]],4,{caps:false});
    // A loose spiral hangs below the ear on the open side.
    if(s>0) {
      const spiral=fabricJoint(head,'frost_curl',.206,.013,.137);
      lock(paint(spiral).cloth,0x9ea5be,[[0,.042,.023,.011],[.011,-.056,.041,.019],
        [.034,-.107,.007,.013],[.011,-.154,-.014,.011],[-.014,-.19,-.003,.008],
        [-.043,-.223,.021,.006],[-.023,-.254,.042,.002]]);
      before.push(({time,motion,step,surge,hurt})=>{
        spiral.rotation.set(.263*step-.141*surge+.39*hurt,
          .096*Math.sin(time*3.82)*motion,.116*motion*Math.cos(time*3.81));
      });
    }
    lock(cloth,hair,[[s*.024,.154,.209,.017],[s*.102,.163,.226,.025],
      [s*.173,.121,.201,.017],[s*.209,.109,.163,.023],
      [s*.231,.036,.151,.016],[s*.208,-.003,.15,.001]],{caps:false});
    lock(cloth,snow,[[s*.163,.128,.183,.012],[s*.196,.072,.201,.015],
      [s*.176,.006,.2,.011],[s*.184,-.037,.186,.006],[s*.215,-.054,.158,.002]],{caps:false});
  }
  const pin=joint(head,'glacier_pin',0,.331,-.451,-.317,Math.PI);
  star(paint(pin).metal,steel,0,0,.041,.136);
  star(paint(pin).light,frost,0,0,.047,.084);
  crystal(paint(pin).light,glacier,0,0,.062,.051,.102);
  const side=plait(rig,joint(head,'silver_plait',-.248,.04,-.061),{
    hue:hair,shadeColor:dusk,trim:steel,span:.716,width:.084,bend:-.081,
  });
  const train=plait(rig,joint(head,'rear_plait',.083,.144,-.209),{
    hue:hair,shadeColor:deep,trim:silver,span:.936,width:.113,bend:-.056,count:5,
  });
  const fringe=fabricJoint(side,'silver_tassel',0,-.45,0);
  const tip=fabricJoint(train,'rear_tassel',0,-.448,0);
  paint(side).bend={child:fringe,weight:(_,y)=>ease(.288,.696,-y)};
  paint(train).bend={child:tip,weight:(_,y)=>ease(.243,.789,-y)};
  before.push(({time,step,spell,surge,motion,wind,down,bank})=>{
    const windward=Math.sin(time*2.272)*motion;
    side.rotation.set(-.823+.081*step-.084*spell+.104*down,
      .119+.106*spell,-.139+.058*Math.cos(time*2.69)*motion);
    train.rotation.set(.529+.388*step+.181*spell-.453*down,
      -.128*step,.081+.173*wind+.079*windward);
    fringe.rotation.set(.517+.121*windward-.284*surge+.121*step,
      -.146*spell,.081*windward-.169*wind+.141*bank);
    tip.rotation.set(-.217+.173*step+.286*surge+.116*motion*Math.sin(time*3.77),
      .257*spell,.138*Math.sin(time*2.272-1.26)*motion+.38*bank);
  });
  diadem(rig);
}

function gown(rig) {
  const {body,paint,pelvis,before,livery,build,pair}=rig;
  const chest=paint(body);
  chest.cloth.stack(cobalt,[
    [-.114,.182,.16],[.011,.233,.201],[.08,.208,.173],[.196,.191,.167,0,0,woad],
    [.31,.247,.229,.021],[.413,.29,.21,.008],[.498,.284,.168],
    [.561,.171,.121,0,0,woad],[.686,.131,.117,.006,0,dusk],
  ],12,{warp(p,a,i,j){
    if(i>2&&i<7&&j%3===1)p[3]=shade(p[3],.701);
  }});
  chest.cloth.stack(livery.flag,[[-.024,.25,.228],[.005,.251,.215],[.088,.231,.204],
    [.112,.221,.207,0,0,livery.lining]],12,{
    warp(p,a){p[1]-=.069*Math.sin(a+.322);},
  });
  gem(chest.metal,silver,0,.012,.221,.069,.089,.043);
  gem(chest.light,frost,0,.014,.254,.046,.061,.019);
  for(const s of sides) {
    chest.metal.tube(silver,[
      [0,.082,.206,.018],[s*.126,.23,.177,.027],[s*.207,.364,.145,.024],
      [s*.239,.431,.14,.011],
    ],5);
    // Folded silver ridges beneath the larger collar star.
    for(let i=0;i<3;i++) {
      const u=i*.049;
      chest.metal.facet(steel,[[s*.022,.312,.291],[s*(.053+u),.389-u*.271,.286-u*.184],
        [s*(.129+u),.393-u*.286,.236-u*.411],[s*(.122+u),.335-u*.283,.221-u*.361]],
        [s*(.083+u),.35-u*.311,.286-u*.106,silver]);
    }
  }
  star(chest.metal,silver,0,.368,.312,.152,.184);
  gem(chest.light,frost,0,.368,.339,.043,.068,.024,5);
  const hem=fabricJoint(pelvis,'frozen_gown',0,.012,0);
  const train=paint(hem);
  const section=[
    [-.863,.536,.427,-.149,0,woad],[-.833,.556,.444,-.149,0,silver],
    [-.782,.527,.436,-.148,0,lake],[-.604,.412,.361,-.1],
    [-.256,.287,.268,-.04],[-.108,.278,.213],[-.034,.24,.207],[.061,.199,.16],
  ];
  const fold=(p,a,i,j)=>{
    const t=Math.max(0,1-i/6);
    const peak=j%2?-.023:.018;
    p[0]+=t*Math.sin(a)*peak;
    p[2]+=t*Math.cos(a)*peak;
    p[1]+=(.089*Math.cos(a)+peak*1.99)*t;
    p[3]=shade(p[3],j%2?.517:1.167);
  };
  train.cloth.stack(cobalt,section,18,{warp:fold});
  for(let i=0;i<9;i++) {
    const a=i*TAU/9;
    const place=(t,w,d,c)=>{
      const radius=.275+t*t*.296;
      const deep=.229+t*t*.217;
      return [-1,0,1].map(u=>[
        Math.sin(a+w*u)*radius, -.088-.748*t+(.137*Math.abs(u)+.09*Math.cos(a))*t,
        Math.cos(a+w*u)*(deep+d)-.149*t, u?shade(c,.66):c,
      ]);
    };
    train.cloth.patch(woad,[
      place(1,.23,.013,glacier[0]),place(.95,.226,.02,silver),
      place(.894,.213,.026,lake),place(.59,.182,.039,woad),place(0,.099,.01,woad),
    ]);
    gem(train.light,glacier[0],Math.sin(a)*.597,-.833+.093*Math.cos(a),
      Math.cos(a)*.491-.148,.027,.087,.024,4);
  }
  // A bias binding tucks under the bodice as she folds at the waist.
  train.cloth.stack(woad,[[-.074,.281,.225],[-.045,.269,.223],[-.019,.263,.221,0,0,livery.lining],
    [.011,.252,.217,0,0,livery.flag],[.037,.24,.204,0,0,livery.flag]],10,{caps:false});
  const fringe=fabricJoint(hem,'ice_lace',0,-.244,-.051);
  train.bend={child:fringe,weight:(_,y)=>ease(.107,.791,-y)};
  before.push(({time,spell,step,breath,surge,motion,down,bank})=>{
    const drag=motion*Math.cos(time*2.187);
    hem.rotation.set(.018+.092*step-.016*breath-.186*down,
      .053*drag+.123*spell,.021*breath);
    fringe.rotation.set(.229*step+.033*drag,.261*spell+.187*surge-.063*drag,.247*bank);
    fringe.scale.set(1+.156*surge+.117*step,1-.138*surge,1+.242*spell);
  });
  pelt(rig,{hue:snow,shadeColor:dusk,pieces:14,width:.531,depth:.311,rise:.089});
  for(const {arm,fore,s} of pair){
    const a=paint(arm),b=paint(fore);
    a.cloth.stack(woad,[[-build.upper-.061,.084],[-.312,.12],
      [-.168,.147,undefined,0,0,cobalt],[-.093,.184,undefined,0,0,livery.flag],
      [-.038,.171],[.061,.139]],8);
    b.cloth.stack(cobalt,[
      [-build.fore,.123],[-.301,.167,undefined,0,0,silver],[-.261,.184,undefined,0,0,steel],
      [-.241,.166],[-.109,.111],[.023,.123],[.062,.077],
    ],8,{warp(p,a,i){
      if(i<4)p[1]+=.082*Math.cos(a);
      p[0]*=1+.103*Math.sin(a*4);
    }});
    for(let i=-1;i<2;i++){
      const shard=joint(fore,'sleeve_crystal',s*.109,-.239,i*.086,0,0,-s*(.571-i*.349));
      crystal(paint(shard).light,glacier,0,0,0,.043,i?.099:.141,4);
    }
  }
  gloves(rig,{palm:skin,fingers:skin,width:.897,open:[1,-1]});
}

function floe(rig) {
  const {node,paint,before}=rig;
  const raft=joint(node,'ice_floe',0,.128,-.041);
  const {metal,light}=paint(raft);
  metal.stack(lake,[[-.118,.121],[-.028,.431],[.062,.511,undefined,0,0,glacier[0]],
    [.091,.396,undefined,0,0,frost],[.082,.141]],8,{
    flat:true,warp(p,a,i,j){p[1]+=Math.cos(a*3)*.044;p[3]=j%2?p[3]:shade(p[3],.52);},
  });
  for(let i=0;i<8;i++) {
    const a=i/8*TAU;
    const shard=joint(raft,'ice_fragment',Math.sin(a)*.452,.042,Math.cos(a)*.452,.327,a);
    crystal(paint(shard).light,glacier,0,.029,0,i%2?.081:.059,i%2?.157:.098);
  }
  star(light,frost,0,.041,.45,.031);
  // A few chips peel from the underside as the floe slides ahead.
  // They shrink back into the ice at rest and on a knockout.
  const wakes=[];
  for(let i=0;i<5;i++){
    const chip=joint(node,'ice_wake');
    crystal(paint(chip).light,glacier,0,0,0,.041,.124,4);
    wakes.push(chip);
  }
  before.push(({time,step,motion,spell,surge,down,bank,hurt})=>{
    raft.rotation.set(.081*step+.064*hurt,time*.623*motion+1.07*spell,-.212*bank);
    raft.position.y=.194+.036*Math.sin(time*3.04-.41)*motion+.053*spell;
    raft.scale.setScalar((1+.168*surge+.13*spell)*(1-down*.999));
    for(let i=0;i<wakes.length;i++){
      const chip=wakes[i], t=(time*1.744*motion+i*.4+i*.039)%1;
      const side=(i%2?1:-1);
      chip.position.set(side*(.19+.081*i+.144*t*step),.116+.136*t*t,-.297-.747*t*step);
      chip.rotation.set(.62+1.77*t,i*4.29,side*(.322+.671*t));
      chip.scale.setScalar(.001+step*Math.sin(Math.PI*t));
    }
  });
}

function spindle(rig) {
  const {paint,left,right,before}=rig;
  const lance=joint(right.hand,'weapon',0,.323,.123);
  const spindle=joint(lance,'ice_spindle');
  crystal(paint(spindle).light,glacier,0,0,0,.123,.347,6);
  for(let i=0;i<3;i++){
    const a=i*TAU/3;
    const shard=joint(spindle,'floating_spire',Math.sin(a)*.172,.013,Math.cos(a)*.172,.376,a);
    crystal(paint(shard).light,glacier,0,0,0,.047,.167);
    gem(paint(shard).metal,silver,0,0,0,.061,.051,.061,5);
  }
  joint(lance,'socket_muzzle',0,.317,.002);
  const hail=joint(left.hand,'hail',0,.21,.097);
  for(let i=0;i<6;i++) {
    const edge=joint(hail,'snowflake',0,0,0,0,0,i*TAU/6);
    crystal(paint(edge).light,glacier,0,.101,0,.047,.121,4);
  }
  star(paint(hail).light,frost,0,0,.01,.109);
  joint(hail,'socket_ability',0,0,.002);
  before.push(q=>{
    const {time,spell,motion,down,surge,skill}=q;
    const {wind,release}=castIce(q);
    const flicker=.044*Math.cos(time*4.316)*motion;
    const aim=release+(skill==='rime_lance'?spell:0);
    const frost=skill==='rime_lance'?spell:.131*spell;
    const hailstorm=skill==='rime_lance'?.207*spell:spell;
    lance.rotation.x=aim*.981;
    lance.position.y=.364+.052*wind+.062*frost+flicker-.242*aim;
    lance.position.z=.146+.193*aim;
    spindle.rotation.y=time*1.972*motion+1.86*spell+1.34*(wind+release);
    spindle.scale.setScalar((1+.237*wind+.191*frost-.488*q.hold*ease(1,.744,q.recovery))*(1-down));
    hail.rotation.z=-time*1.667*motion-2.162*spell;
    hail.position.y=.228+.117*hailstorm+flicker;
    hail.scale.setScalar((.794+.418*hailstorm+.31*surge)*(1-down));
  });
}

// Rotate the dart through the windup rather than turning it at release.
function castIce(q) {
  const flick=ease(.38,.97,q.charge);
  return {wind:q.wind*(1-flick),release:Math.max(q.draw*flick,q.hold)};
}

function hover({body,head,left,right,before,build,pelvis}) {
  before.push(q=>{
    const {step,time,motion,spell,surge,skill,hurt,breath,loose,bank}=q;
    const {wind,release}=castIce(q);
    const lance=skill==='rime_lance'?spell:0;
    const shatter=skill==='ice_break'?spell:0;
    const storm=spell-lance-shatter;
    const drift=.048*Math.sin(time*3.04)*motion;
    const elevation=drift+.031*step+.108*storm+.068*wind-.137*shatter*surge;
    const pitch=.072*Math.cos(time*2.4)*motion;
    const reachOut=release+.988*lance;
    const lean=.043*motion*Math.sin(time*2.187)*step-.657*bank;
    // Glide on the ice's long pulse, free of the walking hip rhythm.
    body.position.y=pelvis.position.y=build.hip+elevation;
    body.position.x=pelvis.position.x=-.096*lean;
    body.rotation.y=.183-.588*wind+.402*reachOut-.447*shatter+.109*breath;
    body.rotation.x=.121*step-.137*wind+.126*reachOut-.131*storm-.213*hurt+.124*shatter*surge;
    body.rotation.z=lean+.072*hurt;
    pelvis.rotation.set(.111*step,-.063*reachOut,.553*lean);
    head.rotation.y=-.841*body.rotation.y;
    head.rotation.x-=.057+.081*storm;
    head.rotation.z=-.731*lean;
    reach(right.hand,-.62-.03*breath+.118*wind+.296*reachOut-.121*storm,
      1.233+pitch+elevation+.131*wind+.134*reachOut+.513*storm+.124*shatter-.087*loose,
      .279+.054*step-.129*wind+.418*reachOut+.156*storm,
      .236+.32*reachOut-.136*wind+.034*pitch,.114-.074*wind-.086*reachOut,.103+.219*storm);
    // Ice Break lifts the six-point crystal first, then turns its face
    // toward the ground. Whiteout opens both palms in a sustained arc.
    reach(left.hand,.508-.044*breath+.259*storm+.122*shatter+.056*reachOut,
      1.264-pitch+elevation+.112*wind+.589*storm+.361*shatter-.398*surge*shatter+.058*lance,
      .388-.078*step-.292*release-.111*storm-.119*lance+.21*shatter+.029*surge*shatter,
      -.241+.183*shatter+.134*step+.427*surge*shatter,-.207,.037-.183*wind-.452*storm-.197*shatter);
  });
}

export function frostQueen(foe) {
  const rig=figure('iska',foe,{hip:1.129,span:.294,neck:.804,shoulder:.465,
    upper:.392,fore:.398,scale:1.004});
  coiffure(rig);
  gown(rig);
  floe(rig);
  spindle(rig);
  hover(rig);
  return rig.finish();
}
