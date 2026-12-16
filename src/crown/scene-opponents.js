import { captains } from '../captains/roster.js';
import { sides, TAU, shade, joint } from '../captains/sculpt.js';
import { Stonework, facing, brass, gold, iron, sun, granite } from '../briarford-heraldry.js';
import { hood } from '../captains/faces.js';
import { reach } from '../captains/rig.js';
import { dress, plates, collar, mantle, pewter, gild as bronze, gilt } from './scene-actors-robes.js';

// These adornments live on the same animated head and arm joints as the
// underlying rig. A turn, flinch or cast carries the whole costume with it.
const black=0x151528, jade=0x19b299, brassLight=shade(gold,1.52);

function owl(rig) {
  const a=new Stonework();
  a.drum(0,0,[[-.139,.284,brass],[.078,.362,brass],[.235,.362,gold],[.397,.243,brass],[.443,.084,sun]],12);
  for(const s of sides) {
    const x=s*.184;
    a.tube(brass,[[x,.059,.176,.191],[x,.07,.328,.209],[x,.074,.403,.157,.157,gold],
      [x,.076,.419,.143,.143,black],[x,.074,.428,.088,.088,black],[x,.077,.437,.051,.067,brassLight]],10);
    a.facet(gold,[[s*.03,.193,.372],[s*.286,.088,.32],[s*.563,.443,.136],[s*.29,.347,.141]],
      [s*.359,.269,.317,brass]);
    a.tube(brass,[[s*.244,-.044,.251,.123],[s*.232,-.219,.204,.09],[s*.203,-.278,.141,.01]],5);
  }
  a.facet(brassLight,[[-.085,.09,.362],[.085,.09,.362],[0,-.222,.407]],[0,-.066,.548,gold]);
  rig.node.getObjectByName('head').add(a.finish('owl-visor'));

  const shield=new Stonework();
  shield.tube(iron,[[0,0,-.062,.423],[0,0,.02,.446,.446,gold],[0,0,.046,.382,.382,0x11576e],
    [0,0,.133,.236,.236,0x164e5b],[0,0,.137,.01]],12);
  // The old turtle mark and a scrap of green ribbon under its strap.
  for(let i=0;i<5;i++) {
    const t=i===0 ? 0 : Math.PI*(i*.5+.25);
    const x=.174*Math.sin(t),y=.226*Math.cos(t);
    shield.tube(sun,[[x,y,.071,.048],[x,y,.131,.071,.066]],6);
  }
  shield.tube(gold,[[0,0,.136,.163,.202],[0,0,.18,.104,.128],[0,0,.192,.032]],6);
  shield.patch(jade,[[.021,-.222],[.126,-.379],[.084,-.601],[.238,-.781]].map(([x,y])=>
    [[x-.053,y,-.051],[x+.03,y,-.011]]));
  const disc=shield.finish('turtle-shield');
  disc.position.set(.102,.11,.182);
  disc.rotation.set(-.254,.395,.21);
  rig.node.getObjectByName('hand_l').add(disc);
}

function bailiff(rig) {
  const a=new Stonework();
  const relief=facing(0,.34);
  for(let i=0;i<16;i++) {
    const t=i*TAU/16;
    const point=(r,u,c)=>relief(Math.sin(u)*r,Math.cos(u)*r+.047,.01,c);
    a.triangle(gold,point(.281,t-.182,brass),point(i%2?.443:.594,t,brassLight),point(.286,t+.182,sun));
  }
  a.tube(brass,[[0,.047,.212,.353],[0,.047,.342,.376,.376,gold],
    [0,.047,.371,.314,.314,brass],[0,.047,.48,.305,.305,gold],[0,.047,.526,.11]],12);
  for(const s of sides) {
    a.triangle(black,[s*.046,.017,.518],[s*.249,.126,.508],[s*.137,-.011,.521]);
  }
  a.facet(brassLight,[[0,.131,.528],[-.065,-.057,.521],[.065,-.057,.522]],[0,-.036,.643,sun]);
  rig.node.getObjectByName('head').add(a.finish('sun-mask'));
}

function bell(rig) {
  const a=new Stonework();
  a.drum(0,0,[[-.427,.237,black],[-.391,.656,brass],[-.319,.678,gold],
    [-.247,.627,brass],[-.157,.532,iron],[-.086,.522,brass],[.147,.454,brass],
    [.272,.427,gold],[.347,.428,brass],[.496,.373,brass],[.586,.265,gold],
    [.628,.138,granite],[.782,.085,iron]],14);
  for(let i=0;i<12;i++) {
    const t=i*TAU/12;
    const point=facing(0,0,t,.522);
    a.triangle(brassLight,point(-.057,-.098,0),point(.057,-.098,0),point(0,.187,-.076));
  }
  a.tube(brass,Array.from({length:9},(_,i)=>[.139*Math.cos(i*TAU/8),.782+.139*Math.sin(i*TAU/8),0,.036]));
  rig.node.getObjectByName('head').add(a.finish('keeper-bell'));
}

function drowned(rig) {
  const a=new Stonework();
  const pearl=shade(0x82e6ff,2.218);
  a.drum(0,0,[[.068,.338,iron],[.136,.391,black],[.175,.398,pearl],
    [.201,.403,black],[.317,.381,black],[.353,.389,iron]],12);
  for(let i=0;i<12;i++) {
    const t=i*TAU/12,x=Math.sin(t),z=Math.cos(t);
    const h=i%2?.581:.967;
    a.tube(black,[[x*.313,.258,z*.313,.126],[x*.359,.499,z*.359,.078,.087,iron],
      [x*.487,h,z*.487,.006,.012,pearl]],5);
  }
  a.tube(pearl,[[0,.236,.379,.048],[0,.237,.471,.071]]);
  rig.node.getObjectByName('head').add(a.finish('crown-of-spray'));
  for(const mesh of rig.node.children) {
    if(!mesh.isMesh)continue;
    const paint=mesh.geometry.attributes.color;
    for(let i=0;i<paint.count;i++) {
      const l=.43*paint.getX(i)+.37*paint.getY(i)+.2*paint.getZ(i);
      paint.setXYZ(i,l*.362,l*1.117+.047,l*1.262+.085);
    }
  }
}

function mask(rig) {
  const gold=0xc98d3d, polish=0xffdc7c, patina=0x8f5423, voidColor=0x080c19;
  const visor=joint(rig.head,'gaoler-mask',0,-.01,.037);
  const {metal:m,cloth}=rig.paint(visor);
  cloth.oval(voidColor,0,.019,-.082,.283,.349,.222,16,8);
  // Two cheeks, a compressed brow and a narrow flat chin. Paint the
  // specular planes in the casting. The eye slits have no visible irises.
  m.stack(gold,[
    [-.354,.079,.093,.116,0,patina],[-.321,.138,.121,.083],
    [-.252,.191,.157,.052,0,gold],[-.164,.224,.177,.037,0,patina],
    [-.098,.243,.206,.026,0,polish],[-.044,.263,.207,.022],
    [.034,.27,.211,.021,0,patina],[.114,.279,.227,.018,0,polish],
    [.216,.254,.197,.008],[.298,.189,.144,-.007,0,patina],
    [.331,.124,.086,-.004,0,gold]],20,
    {warp(pt,a,j){pt[3]=shade(pt[3],.93+.242*Math.sin(a*3+j*.53)+.12*Math.sin(11*a));}});
  for(const s of sides) {
    const hollow=[[.031,.033,.257],[.089,.069,.253],[.161,.081,.223],
      [.209,.063,.183],[.162,.004,.216],[.095,-.011,.25],[.038,.006,.258]];
    const points=hollow.map(([x,y,z])=>[s*x,y,z]);
    m.facet(voidColor,points,[s*.117,.031,.257]);
    m.tube(polish,[[s*.021,.073,.259,.012],[s*.108,.116,.253,.023],
      [s*.194,.126,.2,.023,.037,gold],[s*.242,.107,.128,.006]],6);
    m.facet(patina,[[s*.051,-.113,.24],[s*.083,-.026,.252],[s*.207,-.012,.179],
      [s*.139,-.116,.211]],[s*.124,-.063,.248,gold]);
  }
  m.facet(gold,[[-.028,.103,.242],[.028,.103,.242],[.072,-.116,.237],
    [0,-.152,.253],[-.072,-.116,.237]],[0,-.107,.319,polish]);
  m.tube(voidColor,[[-.11,-.219,.188,.006],[-.047,-.213,.226,.014],
    [0,-.222,.227,.015],[.05,-.213,.226,.012],[.11,-.219,.188,.005]],6);
  m.tube(gold,[[-.074,-.24,.204,.006],[0,-.241,.226,.017,.015,polish],[.074,-.24,.204,.007]],5);
  m.tube(patina,[[-.093,.293,.151,.009],[-.052,.214,.209,.011],[-.109,.129,.23,.009],
    [-.096,.06,.252,.007]],4);
}

function chains(rig,weight) {
  const links=rig.paint(weight).metal;
  for(const s of sides) {
    for(let i=0;i<6;i++) {
      const y=-.057-.088*i;
      const points=Array.from({length:10},(_,j)=>{
        const t=j*TAU/9;
        const n=i%2?.02:.053;
        return [s*(.04+.021*i)+n*Math.cos(t),y+.079*Math.sin(t),(i%2?.044:.011)*Math.cos(t),.017];
      });
      links.tube(i%2?bronze:gilt,points,5);
    }
  }
  const collar=rig.paint(rig.body).metal;
  for(let i=0;i<=16;i++){
    const t=i/16;
    const x=(t-.5)*.904, y=.584-.321*Math.sin(t*Math.PI);
    const z=.251+.135*Math.sin(t*Math.PI);
    collar.tube(i%2?bronze:gilt,Array.from({length:9},(_,k)=>{
      const a=k*TAU/8;
      return [x+.059*Math.cos(a),y+.043*Math.sin(a),z+(i%2?.033:.008)*Math.sin(a),.012];
    }),4);
  }
}

function gaoler() {
  const night=0x242345, blue=0x474979;
  const rig=dress('gaoler',{foe:true,heavy:true,shirt:0x2d374b,hem:night,bracer:iron,scale:2.316});
  const {left,right,head,body}=rig;
  body.scale.set(1.16,1.065,1.094);
  head.scale.setScalar(.935);
  head.position.z=.124;
  plates(rig,0x40516a,0x8d7952,.35);
  mantle(rig,{fabric:blue,shadow:0x13152f,width:1.012,wind:.456,length:1.506,split:.093});
  collar(rig,night,0x7476a5,1.19);
  mask(rig);
  hood(rig,{fabric:night,rim:0x7f794a,lining:0x0a0d1b,width:1.139,height:1.24,point:-.066});
  const weight=joint(left.hand,'gaoler-bell',0,-.042,.033);
  const m=rig.paint(weight);
  chains(rig,weight);
  m.metal.stack(gilt,[[-1.223,.354,undefined,0,0,0x66341e],[-1.199,.402],
    [-1.157,.409,undefined,0,0,sun],[-1.116,.38,undefined,0,0,bronze],
    [-1.092,.356],[-.991,.297,undefined,0,0,bronze],[-.799,.267,undefined,0,0,bronze],
    [-.748,.287],[-.701,.271,undefined,0,0,bronze],[-.607,.237],[-.566,.217,undefined,0,0,sun],
    [-.541,.142],[-.506,.082,undefined,0,0,bronze]],22,{caps:false});
  for(let i=0;i<18;i++){
    const a=i*TAU/18;
    const at=(r,y,turn=0)=>[r*Math.sin(a+turn),y,r*Math.cos(a+turn)];
    m.metal.facet(i%2?bronze:gilt,[at(.278,-.808),at(.298,-.891,.106),at(.303,-.972),
      at(.298,-.891,-.106)],at(.322,-.892).concat(i%2?0x804620:sun));
    m.metal.oval(sun,...at(.291,-.74),.017,.017,.017,5,3);
  }
  m.metal.stack(iron,[[-1.245,.039],[-.738,.042]],7);
  m.metal.oval(gilt,0,-1.235,0,.11,.125,.11);
  const f=rig.paint(right.hand).metal;
  f.stack(iron,[[-.247,.068],[.214,.072],[.274,.142,undefined,0,0,bronze],[.356,.064]],8);
  for(const s of sides) {
    f.tube(gilt,[[0,.204,0,.064],[s*.171,.264,0,.074],[s*.154,.472,.019,.031,.047,pewter],
      [s*.049,.514,.066,.008]],6);
    f.tube(pewter,[[s*.089,.031,0,.037],[s*.133,.148,.044,.052],[s*.082,.241,.024,.032]],5);
  }
  rig.before.push(q=>{
    const hoist=q.spell,fall=q.strike,shift=.142*q.step;
    body.rotation.y+=.173-.22*hoist+.141*q.wind-.396*fall;
    body.rotation.x+=.163*fall-.167*hoist;
    head.rotation.y=-.76*body.rotation.y;
    head.rotation.x-=.176+.044*hoist;
    reach(left.hand,.694+.103*hoist,1.416+.679*hoist+.095*q.walk,.535+.104*hoist,
      -.122,.027,-.186*hoist);
    reach(right.hand,-.68-.164*q.wind+.377*fall,1.083+.611*q.wind+.22*fall-shift,
      .381-.141*q.wind+.496*fall,-.403-1.013*q.wind+1.447*fall,.16,.267*q.wind);
    weight.rotation.set(.111+.277*q.walk-.337*hoist+.119*Math.sin(q.time*2.2)*q.motion,
      -.341*hoist,.11*q.breath+.138*hoist+.084*fall);
  });
  return {...rig.finish(),height:6.338};
}

function revenant(king) {
  const salt=0x45999f, pale=0xb1e5de, rust=0x7d422e;
  const rig=dress('drowned',{foe:true,heavy:true,shirt:0x3b5264,hem:0x701c2c,bracer:iron,
    scale:king?1.782:1.328});
  const {body,head,right,left}=rig;
  mantle(rig,{fabric:king?0x185967:0x9f2932,shadow:0x24162a,edge:rust,width:.788,length:1.486,split:.449});
  collar(rig,king?0x125367:0x722537,rust,1.109);
  plates(rig,0x465b72,0xc69e64,.306);
  const {metal:m,light}=rig.paint(head);
  m.stack(iron,[[-.279,.198,.17,0,0,black],[-.238,.268,.231],[-.056,.315,.28,.015,0,black],
    [.136,.34,.299,0,0,black],[.149,.37,.321,0,0,bronze],[.19,.371,.34,0,0,pale],
    [.241,.332,.282],[.375,.231,.186,-.058,0,pewter],[.439,.042,.044,-.116]],14,
    {warp(p,a){p[1]+=.051*Math.cos(2*a);}});
  for(const s of sides) {
    light.tube(shade(salt,3.1),[[s*.015,.033,.312,.027],[s*.115,.051,.292,.038],
      [s*.209,.097,.246,.012]],6);
    m.facet(pewter,[[s*.123,-.191,.292],[s*.246,.194,.248],[s*.323,.221,-.059],
      [s*.31,-.236,.127]],[s*.313,-.045,.243,iron]);
    m.tube(iron,[[s*.173,.074,-.101,.163],[s*.384,.268,-.213,.122,.092,bronze],
      [s*.541,.59,-.414,.009,.018,pale]],6);
    for(let i=0;i<3;i++) {
      const x=s*(.02+.063*i);
      m.tube(rust,[[x,-.207,.222,.027],[x,-.107,.291,.021,.023,bronze],[x,-.021,.306,.019]],5);
    }
  }
  if(king)for(let i=0;i<13;i++){
    const a=i*TAU/13;
    m.tube(gilt,[[.283*Math.sin(a),.22,.287*Math.cos(a),.069],
      [.371*Math.sin(a),.417,.346*Math.cos(a),.089,.074,bronze],
      [.481*Math.sin(a),i%2?.637:.878,.445*Math.cos(a),.012,.011,pale]],5);
  }
  const hook=rig.paint(right.hand).metal;
  hook.stack(rust,[[-.566,.053],[-.491,.068,undefined,0,0,gilt],[.656,.053],[.723,.064]],7);
  for(const s of sides) hook.tube(iron,[[0,.558,0,.115,.112,bronze],[s*.19,.668,0,.162,.084],
    [s*.309,.753,.03,.116,.068,pewter],[s*.399,.969,.059,.009,.012,pale]],6);
  rig.before.push(q=>{
    const rear=q.wind+.46*q.spell;
    body.rotation.y-=.348+.49*rear-.711*q.strike;
    head.rotation.y=-.59*body.rotation.y;
    body.rotation.x+=.171*q.strike+.086*q.step;
    reach(right.hand,-.542-.217*rear+.398*q.strike,1.108+.086*q.walk+.762*rear,
      .429-.331*rear+.41*q.strike,-.125-.95*rear+1.341*q.strike,-.134,.354*rear);
    reach(left.hand,.517+.146*q.spell,1.065-.091*q.walk+.391*q.spell,.499+.103*q.strike,.39,-.235,0);
  });
  return {...rig.finish(),height:king?4.54:3.25};
}

const costumes={
  10:['corvin',owl],
  19:['sven',bailiff],
  24:['scott',bell],
  29:['sniper',drowned],
};

export function rival(u,mission) {
  if (u.kind==='champion') return revenant(false);
  if (mission?.kind==='delve') return gaoler();
  if (!costumes[mission?.id]) return revenant(true);
  const [key,dress]=costumes[mission.id];
  const actor=captains[key](true);
  dress(actor);
  actor.node.scale.multiplyScalar(1.536);
  return {...actor,height:4.792};
}
