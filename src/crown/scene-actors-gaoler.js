import {joint, sides, TAU} from '../captains/sculpt.js';
import {gold, amber, light} from '../captains/highmere-regalia.js';

const pit=0x120929, purple=0x561690, lavender=0xa357ed;
const pitch=0x2f204c, plum=0x56336c, bronze=0xbd5b1d;

function cowl(rig) {
  const {cloth}=rig.paint(rig.head);
  const section=[[0,-.488],[-.341,-.323],[-.583,-.183],[-.396,.239],[0,.59],
    [.396,.239],[.583,-.183],[.341,-.323]];
  const ring=(r,z,c)=>section.map(([x,y])=>[x*r,y*r,z-.144*Math.abs(x),c]);
  cloth.patch(purple,[ring(.099,-.511,pit),ring(.711,-.404,purple),ring(1.032,.028,purple),
    ring(1,.314,lavender),ring(.901,.339,purple),ring(.852,.306,0x290a42),ring(.52,.034,pit)],
    {closed:true,caps:true,flat:true});
  cloth.oval(pit,0,.013,.061,.392,.411,.143,11,5);
  for(const s of sides) {
    cloth.facet(purple,[[s*.522,-.196,.218],[s*.376,.187,.208],[s*.548,.136,-.126],
      [s*.519,-.251,-.172]],[s*.58,-.053,.033,lavender]);
  }
}

// The empty eye sockets are cuts between the raised brow, cheek and
// jaw pieces. Four bronze teeth stop short of the violet throat.
function mask(rig) {
  const visor=joint(rig.head,'gaoler-mask',0,.009,.198);
  const {metal:m,light:eyes}=rig.paint(visor);
  for(const s of sides) {
    const p=(x,y,z,c)=>[s*x,y,z,c];
    const plane=(c,rim,peak)=>m.facet(c,rim.map(v=>p(...v)),p(...peak));
    plane(pitch,[[0,.137,.098],[.172,.217,.012],[.32,.097,-.033],[.266,-.142,.017],
      [.099,-.249,.044],[0,-.193,.091]],[.141,-.031,.083,pit]);
    plane(gold,[[0,.33,.089],[.103,.214,.095],[.186,.277,.031],[.311,.149,.032],
      [.254,.117,.083],[.024,.052,.193],[0,.073,.204]],[.104,.167,.147,light]);
    plane(amber,[[.041,.051,.187],[.158,.153,.161],[.236,.176,.113],
      [.333,.095,.058],[.216,.101,.104]],[.121,.108,.177,gold]);
    plane(bronze,[[.04,.041,.17],[.188,-.052,.119],[.256,-.021,.079],
      [.316,-.102,.041],[.211,-.161,.069],[.129,-.149,.116]],[.179,-.096,.169,light]);
    plane(gold,[[.096,.003,.181],[.219,-.105,.142],[.17,-.184,.084],[.142,-.303,.088],
      [.112,-.264,.108],[.116,-.164,.113],[.076,-.124,.136]],[.144,-.138,.187,amber]);
    plane(amber,[[.078,-.102,.137],[.119,-.194,.139],[.097,-.328,.116],
      [.02,-.377,.107],[.014,-.198,.161]],[.061,-.21,.188,gold]);
    eyes.facet(0xc955ff,[p(.058,.033,.143),p(.166,.052,.112),
      p(.226,.052,.085),p(.161,.003,.13),p(.105,.001,.141)],p(.139,.021,.164,0xffffff));
    eyes.oval(0xffedff,s*.136,.022,.161,.018,.024,.014,6,4);
  }
  m.facet(gold,[[0,.358,.073],[-.106,.207,.147],[0,.056,.196],[.106,.207,.147]],
    [0,.204,.209,light]);
  m.facet(amber,[[0,.083,.184],[-.061,.016,.177],[0,-.099,.223],[.061,.016,.177]],
    [0,.022,.263,gold]);
}

function armor(rig,s) {
  const pad=joint(rig.body,'gaoler-pauldron',s*.636,.632,0,0,0,-s*.277);
  const {metal:m}=rig.paint(pad);
  m.stack(pitch,[[-.246,.477,.381],[-.19,.578,.471,0,0,bronze],
    [-.113,.619,.507,0,0,gold],[-.081,.582,.495,0,0,pitch],
    [.144,.521,.428,0,0,plum],[.243,.416,.361,0,0,pitch],
    [.279,.173,.231,0,0,plum]],9,{flat:true,warp(pt,a){pt[1]+=.047*Math.sin(a*4);}});
  for(const [x,y,z,h,r] of [[.099,.2,0,.455,.168],[.395,.114,.139,.376,.153],
    [.358,.124,-.216,.314,.116],[-.062,.177,.274,.267,.109]]) {
    m.tube(amber,[[s*x,y-.04,z,r*1.23],[s*(x+.027),y+.078,z,r,r,gold],
      [s*(x+h*.49),y+h,z*1.55,.009,.011,light]],5,{flat:true});
  }
}

function gauntlet(rig,hand,fore) {
  const glove=rig.paint(hand).cloth;
  glove.stack(pitch,[[-.191,.139,.129],[-.116,.223,.213],[.066,.214,.234,0,0,plum],
    [.172,.14,.203]],7,{flat:true});
  for(let i=0;i<4;i++) {
    const x=(i-1.5)*.097;
    glove.tube(pitch,[[x,.116,.068,.046],[x,.11,.209,.062,.083,plum],
      [x,-.078,.204,.059,.074],[x,-.177,.111,.056,.059]],5,{flat:true});
  }
  const metal=rig.paint(fore).metal;
  metal.stack(plum,[[-.435,.189],[-.417,.256,undefined,0,0,bronze],
    [-.372,.273,undefined,0,0,gold],[-.33,.201],[-.086,.291,undefined,0,0,pitch],
    [-.069,.318,undefined,0,0,bronze],[-.018,.313,undefined,0,0,gold],[.036,.247]],7,
    {flat:true});
}

function links(rig) {
  const chain=rig.paint(rig.body).metal;
  for(let i=-5;i<=5;i++) {
    const t=i*.2,x=t*.736,y=.329+.362*t*t,z=.478-.044*t*t;
    const a=Math.atan(.94*t);
    const ring=[[-.089,-.065],[.089,-.065],[.133,-.037],[.133,.037],
      [.089,.065],[-.089,.065],[-.133,.037],[-.133,-.037],[-.089,-.065]];
    chain.tube(gold,ring.map(([u,v])=>{
      const k=i%2?v*.182:v;
      return [x+u*Math.cos(a)-k*Math.sin(a),y+k*Math.cos(a)+u*Math.sin(a),
        z+(i%2?v:0),.038,.036,v<0?bronze:gold];
    }),5,{axis:[0,0,1],caps:false});
  }
}

function key(holder,rig) {
  const f=rig.paint(holder).metal;
  f.stack(gold,[[-.414,.061],[-.363,.077],[-.278,.047,undefined,0,0,amber],
    [.097,.051],[.202,.074],[.271,.053,undefined,0,0,light]],8);
  for(const y of [-.334,-.238])f.stack(gold,[[y,.05,.083,0,.072],[y+.063,.06,.12,0,.088]],4);
  // The central opening of the four-lobed key stays visible against
  // the hand while he lifts it clear of his dark armor.
  const hoop=(r,z,c)=>Array.from({length:32},(_,i)=>{
    const a=TAU*i/32,d=r*(1+.205*Math.cos(4*a));
    return [Math.sin(a)*d,.438+Math.cos(a)*d,z,c];
  });
  f.patch(amber,[hoop(.124,-.044),hoop(.212,-.044,gold),hoop(.211,.043,amber),
    hoop(.189,.078,light),hoop(.115,.063,gold),hoop(.124,-.044,bronze)],{closed:true});
}

export function gaolerRegalia(rig) {
  cowl(rig);
  mask(rig);
  links(rig);
  key(joint(rig.right.hand,'gaoler-key',0,0,.044),rig);
  for(const {s,hand,fore} of rig.pair) {
    armor(rig,s);
    gauntlet(rig,hand,fore);
  }
}
