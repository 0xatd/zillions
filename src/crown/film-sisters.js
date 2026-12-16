import { dress, collar, mantle } from '../captains/highmere-robes.js';
import { swoop } from '../captains/highmere-faces.js';
import { gold, light } from '../captains/highmere-regalia.js';
import { sides, TAU, joint } from '../captains/sculpt.js';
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
function sistersFace(r,driver,smile) {
  const skin=driver?0xb44d32:0xff9960,light=driver?0xe97a44:0xffbd83,shade=driver?0x672136:0xa84439;
  const {cloth:m}=r.paint(r.head);
  r.head.position.set(0,1.006,.091);
  m.stack(skin,[[-.297,.066,.113,.109,0,shade],[-.26,.121,.163,.068],[-.166,.208,.204,.033],
    [-.064,.267,.226,.007,0,light],[.07,.272,.241,-.006],[.221,.255,.207,-.008],[.302,.157,.113]],12);
  m.stack(shade,[[-.555,.172,.142,-.087],[-.21,.126,.144,-.068]],9);
  for(const s of sides) {
    m.oval(skin,s*.269,-.045,.013,.058,.091,.044,7,5);
    const at=(x,y,z)=>[x*s,y,z];
    m.facet(copper,[at(.038,.114,.247),at(.051,.077,.249),at(.119,.105,.235),
      at(.226,.074,.148),at(.147,.145,.203)],at(.133,.127,.237));
    const lid=joint(r.head,'lid',s*.116,.013,.215);
    lid.rotation.y=s*.34;
    const {cloth:eye,light:gleam}=r.paint(lid);
    eye.oval(copper,0,.006,.002,.093,.061,.044,9,5);
    eye.oval(0xffebd6,0,-.004,.009,.08,.053,.044,10,6);
    eye.oval(0x8e3313,.013,-.001,.048,.042,.051,.021,10,5);
    eye.oval(copper,.013,.006,.061,.033,.042,.014,10,5);
    gleam.oval(0xffffe3,0,.016,.074,.013,.013,.008,6,4);
    r.before.push(q=>{
      lid.scale.y=Math.min(1,.05+Math.abs((q.time+1.23)%3.79-.107)*10);
    });
  }
  m.facet(skin,[[-.03,.036,.237],[.031,.036,.237],[.054,-.069,.243],[.003,-.102,.249],
    [-.056,-.069,.243]],[0,-.059,.295,light]);
  const line=(rise,w,z)=>[-1,-.5,0,.5,1].map(k=>[w*k,-.165+rise+(smile?.036:-.013)*k*k,z-.034*k*k]);
  m.patch(0x9c1a3a,[line(-.038,.043,.242),line(-.013,.088,.258),line(.014,.105,.254),line(.03,.045,.243)]);
  m.patch(0x430c2a,[line(-.012,.098,.261),line(.014,.099,.258)]);
  if(smile)m.patch(0xffead4,[line(.001,.085,.265),line(.016,.09,.262)]);
}

export function sister(role,solemn=false) {
  const driver=role==='bess',captain=role==='captain';
  const base=driver?teal:captain?wine:0xd36214;
  const r=dress('rill',{shirt:base,hem:deep,trim:gold,scale:1.225});
  collar(r,base,gold,1.02,true);
  if(captain)mantle(r,{fabric:wine,shadow:deep,edge:gold,width:.59});
  sistersFace(r,driver,captain&&!solemn);
  r.head.scale.set(driver?1.036:1.133,driver?1.08:1.204,1.1);
  const {cloth:m,metal}=r.paint(r.head);
  const hair=driver?copper:0x351438;
  const highlight=driver?0x813651:0x88244a;
  m.oval(hair,0,.079,-.127,.339,.369,.284,12,7);
  for(const s of sides) {
    swoop(m,hair,highlight,[[s*.139,.295,.092,.116],[s*.29,.159,.093,.102],
      [s*.282,.011,.139,.067],[s*.195,-.097,.23,.002]],[1,0,0]);
    swoop(m,hair,highlight,[[s*.196,.073,-.12,.151],[s*.287,-.13,-.16,.154],
      [s*.37,-.247,-.169,.106],[s*.426,-.239,-.192,.002]],[1,0,0]);
    metal.oval(gold,s*.293,-.152,.137,.054,.093,.027,6,4);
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
    r.head.rotation.x+=.084*Math.sin(q.time*2.1);
    guide(r.left.hand,.37+.24*Math.sin(q.time*1.82),.53,1.68,.63,-1.38,.13,-.52);
    guide(r.right.hand,.57,-.492,1.215,.22,-.7,.19,.073);
  });
  return r.finish();
}
