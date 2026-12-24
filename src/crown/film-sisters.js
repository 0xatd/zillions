import { dress, collar, mantle } from '../captains/highmere-robes.js';
import { swoop } from '../captains/highmere-faces.js';
import { gold, light } from '../captains/highmere-regalia.js';
import { sides, joint, TAU } from '../captains/sculpt.js';
import { features, gesture } from './film-acting.js';
import { guide } from '../captains/rig.js';

const wine=0x640e38,peach=0xff7444,copper=0x311435,deep=0x171436,teal=0x048289;

function hat(m) {
  // Fold the two long sides of a broad felt brim up over the crown.
  const rim=(r,h,c)=>Array.from({length:42},(_,i)=>{
    const a=TAU*i/42,v=(1-Math.cos(a*3))*.5;
    return [r*Math.sin(a)*(.99-.18*v),h+r*v*.42,r*Math.cos(a)*(.89-.21*v),c];
  });
  m.stack(deep,[[.22,.356,.291,-.06],[.54,.289,.258,-.059],[.592,.231,.223,-.06]],12);
  m.patch(deep,[rim(.303,.195,wine),rim(.706,.139,deep),rim(.725,.173,gold),rim(.723,.197,light),
    rim(.67,.194,gold),rim(.625,.193,deep),rim(.29,.25,0x351e53)],{closed:true,flat:true});
  swoop(m,0xe6234b,peach,[[.244,.359,-.21,.039],[.511,.707,-.319,.128],
    [.78,.822,-.41,.107],[.995,.872,-.451,.004]]);
}

// Bess wears a yellow headscarf, Rill a single lock of white over
// her left eye. The family resemblance is in the brows and cheek line.
function sistersFace(r,driver) {
  const skin=driver?0xb44d32:0xd36a44,light=driver?0xe97a44:0xff945d,shade=driver?0x672136:0xa84439;
  const {cloth:m}=r.paint(r.head);
  r.head.position.set(0,1.006,.091);
  m.stack(skin,[[-.297,.066,.113,.109,0,shade],[-.26,.121,.163,.068],[-.166,.208,.204,.033],
    [-.064,.267,.226,.007,0,light],[.07,.272,.241,-.006],[.221,.255,.207,-.008],[.302,.157,.113]],12);
  m.stack(shade,[[-.555,.172,.142,-.087],[-.21,.126,.144,-.068]],9);
  for(const s of sides) {
    m.oval(skin,s*.269,-.045,.013,.058,.091,.044,7,5);
  }
  m.facet(skin,[[-.03,.036,.237],[.031,.036,.237],[.054,-.069,.243],[.003,-.102,.249],
    [-.056,-.069,.243]],[0,-.059,.295,light]);
  features(r);
}

export function sister(role,solemn=false) {
  const driver=role==='bess',captain=role==='captain';
  const base=driver?teal:captain?wine:0xd36214;
  const r=dress('rill',{shirt:base,hem:deep,trim:gold,scale:1.225});
  collar(r,base,gold,1.02,true);
  if(captain)mantle(r,{fabric:wine,shadow:deep,edge:gold,width:.59});
  sistersFace(r,driver);
  r.head.userData.speaker=driver?'Bess':'Rill';
  r.head.scale.set(driver?1.036:1.133,driver?1.08:1.204,1.1);
  const {cloth:m}=r.paint(r.head);
  const hair=driver?copper:0x351438;
  const highlight=driver?0x813651:0x88244a;
  m.oval(hair,0,.079,-.127,.339,.369,.284,12,7);
  for(const s of sides) {
    swoop(m,hair,highlight,[[s*.139,.295,.092,.116],[s*.29,.159,.093,.102],
      [s*.282,.011,.139,.067],[s*.195,-.097,.23,.002]],[1,0,0]);
    swoop(m,hair,highlight,[[s*.196,.073,-.12,.151],[s*.287,-.13,-.16,.154],
      [s*.37,-.247,-.169,.106],[s*.426,-.239,-.192,.002]],[1,0,0]);
    const pendant=joint(r.head,'pendant',s*.293,-.084,.137);
    const {metal}=r.paint(pendant);
    metal.oval(gold,0,0,0,.026,.03,.025,9,5);
    metal.oval(gold,0,-.092,0,.049,.087,.027,7,4);
    metal.oval(driver?teal:0x9b1241,0,-.104,.021,.029,.043,.014,6,4);
    r.after.push(q=>{
      pendant.rotation.z=.1*Math.sin(4.37*q.time+s*.34)-.49*r.head.rotation.z;
      pendant.rotation.x=.11*Math.cos(4.78*q.time)-.48*r.head.rotation.x;
    });
  }
  swoop(m,hair,highlight,[[.199,.225,.097,.083],[.092,.312,.165,.157],
    [-.083,.293,.232,.12],[-.257,.162,.248,.1],[-.38,.031,.31,.001]]);
  if(!driver) {
    swoop(m,0xbfc3e9,0xfff7db,[[.128,.33,.215,.043],[-.037,.3,.315,.059],
      [-.18,.21,.329,.052],[-.26,.125,.319,.038],[-.418,.086,.317,.002]]);
    for(let i=0;i<6;i++)
      m.oval(i%2?0x641536:0x831c42,-.368-.031*Math.sin(4*i),-.114-i*.122,-.222,.141-i*.012,.144,.157,8,6);
    if(captain)hat(m);
  } else {
    m.stack(0xf1970e,[[.172,.315,.312,-.042],[.262,.348,.346,-.033],[.389,.268,.323,-.106],
      [.373,.217,.236,-.246],[.235,.104,.136,-.471]],12);
    for(let i=0;i<7;i++)m.oval(i%2?0x351731:0x551c33,.201*Math.cos(i),.33+.177*Math.sin(i),-.338,.165,.17,.222,9,5);
    m.stack(gold,[[.21,.356,.341,-.036],[.244,.356,.349,-.036]],12);
  }
  r.before.push(q=>{
    r.head.rotation.x+=(solemn?.021:.036)*Math.sin(q.time*2.1);
    guide(r.left.hand,.37+.24*Math.sin(q.time*1.82),.53,1.68,.63,-1.38,.13,-.52);
    guide(r.right.hand,.57,-.492,1.215,.22,-.7,.19,.073);
  });
  r.before.push(()=>gesture(r));
  return r.finish();
}
