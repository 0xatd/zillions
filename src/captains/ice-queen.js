import { figure, reach } from './rig.js';
import { fabricJoint, joint, shade, sides, TAU } from './sculpt.js';
import { gloves, gem, steel, silver } from './tailor.js';
import { lock, face } from './faces.js';
import { pelt, plait } from './mantles.js';
import { star, crystal } from './inlays.js';

const woad=0x172052, cobalt=0x3358aa, lake=0x298acc;
const snow=0xd8eaff, dusk=0x737ea8, hair=0xc9cbde, deep=0x666580;
const glacier=[0x46c6ff,0x2954ba,0xe9fcff];
const skin=0x7f4534, claret=0x7c3341;
const frost=0x93eeff;

// The crown silhouette has one tall central peak and smaller, alternating
// ice fins that carry around the back of the head.
function diadem(rig) {
  const {paint,head,before}=rig;
  const arch=joint(head,'winter_crown',0,.134,0);
  const {metal}=paint(arch);
  metal.stack(steel,[[-.011,.318,.298,0,0,woad],[.018,.325,.31,0,0,silver],
    [.042,.319,.303],[.079,.295,.287,0,0,dusk]],14,{
    warp(p,a){ p[1]+=.068*Math.sin(a)**2-.042*Math.max(0,Math.cos(a))**6; },
  });
  for(let i=0;i<12;i++) {
    const a=TAU*i/12, x=Math.sin(a),z=Math.cos(a);
    const h=i===0?.224:i%2?.137:.167;
    const pivot=joint(arch,'rime_fin',x*.311,h*.797+.057*x*x,z*(z<0?.391:.297),.36,a,-.041*Math.sin(4*a));
    crystal(paint(pivot).light,glacier,0,0,0,h*.423,h);
    if(z>=0)gem(paint(pivot).metal,silver,0,-h*.479,.049,h*.253,h*.576,.04,4);
  }
  before.push(({spell,surge,wind,breath})=>{
    arch.scale.y=1+.104*spell+.026*breath+.233*surge+.092*wind;
  });
}

function coiffure(rig) {
  const {paint,head,before}=rig;
  face(rig,{skin,brow:deep,iris:frost,mouth:claret,arch:.214,square:.516,
    age:.852,nose:1.153,smile:-.014,lash:.933});
  const {cloth,light}=paint(head);
  // A swept high bun, the swept-back sides of the part and escaping wisps.
  cloth.stack(hair,[
    [-.144,.215,.167,-.131,0,deep],[-.056,.285,.187,-.144,0,dusk],
    [.093,.301,.224,-.067],[.198,.291,.236,-.041],
    [.271,.241,.202,-.042],[.338,.152,.168,-.081],
  ],12,{warp(p,a,i,j){if(j%2===1&&i>1)p[3]=shade(hair,.811);}});
  cloth.oval(deep,.014,.288,-.224,.237,.202,.219,8,5);
  for(let i=0;i<6;i++){
    const a=i*TAU/6,x=Math.sin(a),z=Math.cos(a);
    lock(cloth,i%2?snow:hair,[
      [x*.211,.174,z*.128-.208,.091],[x*.221,.29,z*.183-.219,.088],
      [x*.156,.401,z*.149-.217,.083],[x*.008,.468,z*.024-.186,.052],
    ]);
  }
  for(const s of sides) {
    for(let i=0;i<4;i++) {
      const x=(.022+i*.025)*s;
      lock(cloth,i%2?hair:snow,[
        [x,.074+i*.044,.181,.031],[s*(.108+.021*i),.161+i*.043,.194-.024*i,.069],
        [s*(.223+.014*i),.108+i*.069,.097-.052*i,.078],
        [s*.269,.012+i*.074,-.007-.059*i,.079],[s*.196,-.031+i*.077,-.206,.052],
      ]);
    }
    lock(cloth,snow,[[s*.148,.186,.189,.038],[s*.225,.091,.157,.036],
      [s*.206,.027,.204,.021],[s*.194,-.061,.183,.016],
      [s*.231,-.122,.157,.012],[s*.207,-.23,.135,.002]]);
    const drop=joint(head,s>0?'pendant_l':'pendant_r',s*.257,-.039,.071);
    const pendant=paint(drop);
    gem(pendant.metal,silver,0,-.021,0,.028,.057,.024,5);
    crystal(pendant.light,glacier,0,-.118,0,.032,.098);
    before.push(({time,step,walk,motion,spell})=>{
      drop.rotation.x=.126+.398*step+.171*Math.sin(time*4.957)*motion;
      drop.rotation.z=s*(.112+.163*spell)+.216*walk;
    });
    cloth.tube(shade(skin,.54),[[s*.136,-.061,.196,.002],[s*.171,-.038,.179,.004],
      [s*.196,-.036,.158,.001]],4);
    cloth.tube(shade(skin,1.528),[[s*.122,-.08,.211,.001],[s*.156,-.059,.19,.003],
      [s*.168,-.057,.182,.001]],4);
    light.tube(frost,[[s*.065,-.042,.226,.003],[s*.098,-.061,.221,.004],
      [s*.131,-.038,.201,.003]],4);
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
  before.push(({time,step,walk,spell,motion,wind,down})=>{
    side.rotation.set(-.751+.242*step-.083*spell+.084*down,
      .119+.106*spell,-.161+.095*walk+.061*Math.cos(time*2.69)*motion);
    train.rotation.set(.529+.388*step+.181*spell-.453*down,
      -.152*step,.081+.207*wind+.079*Math.sin(time*2.272)*motion);
  });
  diadem(rig);
}

function gown(rig) {
  const {body,paint,pelvis,before,livery,build,pair}=rig;
  const chest=paint(body);
  chest.cloth.stack(cobalt,[
    [-.061,.245,.21],[.08,.208,.173],[.196,.191,.167,0,0,woad],
    [.31,.247,.229,.021],[.413,.29,.21,.008],[.498,.284,.168],
    [.561,.171,.121,0,0,woad],[.686,.131,.117,.006,0,dusk],
  ],12,{warp(p,a,i,j){
    if(i>1&&i<6&&j%3===1)p[3]=shade(p[3],.701);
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
    for(let i=0;i<4;i++) {
      const a=s*(.04+i*.147);
      gem(chest.metal,steel,Math.sin(a)*.277,.305+.089*Math.abs(a),
        Math.cos(a)*.271,.042,.061,.024,5);
    }
  }
  star(chest.metal,silver,0,.368,.312,.152,.184);
  gem(chest.light,frost,0,.368,.339,.043,.068,.024,5);
  const hem=fabricJoint(pelvis,'frozen_gown',0,.012,0);
  const train=paint(hem);
  const section=[
    [-.863,.536,.427,-.149,0,woad],[-.833,.556,.444,-.149,0,silver],
    [-.782,.527,.436,-.148,0,lake],[-.604,.412,.361,-.1],
    [-.256,.287,.268,-.04],[-.108,.278,.213],[-.006,.24,.19],
  ];
  const fold=(p,a,i,j)=>{
    const t=1-i/6;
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
  before.push(({time,spell,step,breath,surge,motion,down})=>{
    hem.rotation.set(.02+.249*step-.008*breath-.186*down,
      .064*Math.cos(time*2.187)*motion+.407*spell,.036*breath);
    hem.scale.x=1+.172*surge+.142*step;
    hem.scale.z=1+.279*spell;
  });
  pelt(rig,{hue:snow,shadeColor:dusk,pieces:16,width:.531,depth:.311,rise:.089});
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
      crystal(paint(shard).light,glacier,0,0,0,.043,i?.099:.141);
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
  before.push(({time,step,motion,spell,surge,down})=>{
    raft.rotation.y=time*.623*motion+1.07*spell;
    raft.rotation.x=.082*step;
    raft.position.y=.195+.029*Math.sin(time*3.112)*motion+.059*spell;
    raft.scale.setScalar((1+.181*surge+.14*spell)*(1-down*.999));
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
  before.push(({time,spell,wind,strike,motion,down,surge,skill})=>{
    const flicker=.047*Math.cos(time*4.316)*motion;
    const aim=strike+(skill==='rime_lance'?spell:0);
    lance.rotation.x=aim*.969;
    lance.position.y=.364+.048*wind+.101*spell+flicker-.268*aim;
    lance.position.z=.146+.166*aim;
    spindle.rotation.y=time*1.972*motion+1.86*spell;
    spindle.scale.setScalar((1+.241*wind+.19*spell-.33*strike)*(1-down));
    hail.rotation.z=-time*1.667*motion-2.162*spell;
    hail.position.y=.214+.081*spell+flicker;
    hail.scale.setScalar((.794+.418*spell+.361*surge)*(1-down));
  });
}

function hover({body,head,left,right,before,build,pelvis}) {
  before.push(q=>{
    const {step,phase,time,motion,wind,strike,spell,surge,skill,hurt,breath,loose}=q;
    const lance=skill==='rime_lance'?spell:0;
    const shatter=skill==='ice_break'?spell:0;
    const storm=spell-lance-shatter;
    const elevation=.048*Math.sin(time*3.04)*motion+.057*step+.082*storm+.091*wind-.12*shatter;
    const pitch=.074*Math.cos(time*2.4)*motion;
    const reachOut=strike+.97*lance;
    body.position.y=pelvis.position.y=build.hip+elevation;
    body.position.x=pelvis.position.x=.027*Math.cos(TAU*phase)*step;
    body.rotation.y=.213-.741*wind+.44*reachOut-.457*shatter+.12*breath;
    body.rotation.x=.16*step-.168*wind+.126*reachOut-.174*storm-.222*hurt;
    body.rotation.z*=.51;
    pelvis.rotation.x=.127*step;
    head.rotation.y=-.841*body.rotation.y;
    head.rotation.x-=.057+.081*storm;
    reach(right.hand,-.62-.03*breath+.14*wind+.339*reachOut-.116*storm,
      1.233+pitch+elevation+.127*wind+.146*reachOut+.517*storm+.116*shatter-.114*loose,
      .279+.054*step-.177*wind+.421*reachOut+.177*storm,
      .236+.297*reachOut-.136*wind+.034*pitch,.164-.074*wind,.103+.16*storm);
    reach(left.hand,.481-.044*breath+.268*storm-.145*shatter+.061*reachOut,
      1.277-pitch+elevation+.173*wind+.593*storm+.313*shatter-.393*surge*shatter+.113*lance,
      .396-.096*step-.324*strike-.095*storm+.111*lance+.364*shatter,
      -.282+.46*shatter+.147*step+.19*surge,-.247,.048-.19*wind-.401*storm);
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
