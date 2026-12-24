import { Stonework } from '../briarford-heraldry.js';
import { joint, sides, shade } from '../captains/sculpt.js';
import { guide, ease } from '../captains/rig.js';

const ink=0x1e0d21, plum=0x462035;
const pulse=(a,b,c,t)=>ease(a,b,t)*ease(c,b,t);

export function knock(time) {
  // Match the three intervals in command-audio.signal.
  return [0,.30,.65].reduce((v,t)=>v+pulse(t-.137,t,t+.152,time),0);
}

// Each expression is a function of the clock and cue. Rewinding, skipping,
// or arriving mid-vowel will land on exactly the same pose.
export function direction(role,{shot,u,speech},{look=0,bow=0,reach=0,grip=0,tap=0},time) {
  const fen=role==='Fen',driver=role==='Bess';
  const speaking=(shot.who||'').replace(/^Captain /,'').split(' · ')[0]===role;
  const open=speaking?speech?.open||0:0;
  const wide=speaking?speech?.wide||0:0;
  const id=shot.id;
  const apprehensive=['wait','confess','ink','lie','know','memory','fare','truth','home','holdfast','vow','reckon','sorry','shoal'].includes(id);
  const shock=['listen','order','fall','rescue','echo','hear','knocks'].includes(id);
  const soft=id==='reunion'||id==='return';
  const side=fen?-1:1;
  const beat=pulse(.06,.28,.59,u),late=pulse(.43,.64,.89,u);
  const startle=shock?pulse(.08,.24,.87,u):0;
  const accent=speaking?beat+.76*late:0;
  const glance=ease(.34,.39,u)-ease(.54,.59,u);
  const tilt=apprehensive?.7*(1-ease(.38,.69,u)):0;
  // Eyes lead the head. Bess searches the road, Rill studies Fen and
  // Fen can't meet her gaze until the second half of his confession.
  const dart=driver&&id==='order'?-1:tilt?-1:1;
  const glanceX=side*(.011*dart+.009*glance)+.002*Math.sin(time*5);
  const glanceY=.004*startle-.012*tilt-.006*Math.min(1,bow*2);
  const blinkAt=(driver?.72:fen?.34:.19)+.072*Math.sin(id.length*4.873);
  const blink=Math.max(pulse(blinkAt-.018,blinkAt,blinkAt+.032,u),
    pulse(.836,.854,.883,u)*(apprehensive||driver?1:0));
  const brow=(driver?.36:.14)+(soft?.43:0)+.25*accent+.74*startle+.69*tilt;
  return {open,wide,tap,grip,glanceX,glanceY,blink,brow,tilt,startle,accent,reach,
    look:look+side*(.085*accent-.13*tilt+.047*Math.sin(time*2.31)),
    bow:bow+.07*accent-.13*startle-.052*late+.05*tilt,
    roll:side*(.106*tilt-.09*startle+.065*late),finger:beat-late};
}

export function gesture(r) {
  const d=r.head.userData.direction;
  if(!d)return;
  const {look,bow,roll,reach,accent,startle,tilt,finger}=d;
  r.head.rotation.y+=look;
  r.head.rotation.x+=bow;
  r.head.rotation.z+=roll;
  r.body.rotation.x+=.055*accent-.085*startle+.063*tilt;
  r.body.rotation.y+=.13*look;
  const arm=.57*accent+.2*startle;
  if(r.key==='sniper') {
    guide(r.right.hand,arm,-.44+.13*finger,1.53,.69,-.85,.22,.6);
    guide(r.right.hand,reach,-.48,1.65,.81,-.34,-.31,.26);
    if(d.handle)r.right.hand.position.lerp(d.handle,d.take??1);
    openHand(r.right.hand,-1,d.handle?0:Math.min(1,arm+.88*reach));
  } else if(r.key==='rill') {
    guide(r.left.hand,arm,.69,1.54+.14*finger,.7,-.73,.45,-.68);
    guide(r.left.hand,reach,.42,1.62,.88,-.72,.22,-.39);
    guide(r.right.hand,.22+.5*tilt+.35*startle,-.091,1.405,.455,-.68,.68,.19);
    guide(r.left.hand,d.grip,.42,1.86-.287*d.tap,.88,-.63,.29,-.38);
    if(d.handle)r.left.hand.position.lerp(d.handle,d.take??1);
    openHand(r.left.hand,1,d.handle?0:(1-d.grip)*Math.min(1,.22+arm+.64*reach));
    openHand(r.right.hand,-1,.12+.45*tilt+.48*startle);
  } else if(r.key==='turtle'){
    r.head.getObjectByName('jaw').rotation.x-=.38*d.open;
    r.right.hand.position.y+=.21*accent;
  } else if(r.key==='danny'){
    r.right.hand.position.x+=.21*accent;
    r.left.hand.position.z+=.17*accent;
  }
}

function openHand(hand,side,weight) {
  hand.children.forEach(part=>{
    if(part.name.startsWith('finger')){
      const index=Number(part.name.at(-1));
      part.rotation.y=side*.68*weight;
      part.rotation.x=(1.5-index)*.143*weight;
      part.children[0].rotation.y=side*(.91+.091*index)*weight;
    }else if(part.name.startsWith('thumb'))part.rotation.x=-.91*weight;
  });
}

// Vesper's field model already has sculpted lips, luminous eyes and
// separate lashes. Fit a speaking aperture into that existing lip line.
export function vesperSpeech(head) {
  const a=new Stonework();
  const row=(width,height,z)=>[-1,-.72,-.31,0,.31,.72,1].map(k=>[
    k*width,height*(1-.63*k*k)+.004*k*k,z-.022*k*k]);
  a.patch(0x32102d,[row(.047,-.064,.001),row(.07,-.051,.004),row(.078,-.024,.007),row(.072,.002,.008)]);
  a.patch(0x9c4572,[row(.039,-.063,.004),row(.055,-.045,.009)]);
  a.patch(0xffe8da,[row(.064,-.014,.011),row(.061,-.001,.012)]);
  const voice=a.finish('Vesper speech');
  voice.position.set(0,-.137,.233);
  head.add(voice);
  return ({open,wide})=>{
    voice.visible=open>.036;
    voice.scale.set(1-.29*open+.23*wide,.09+.91*open,1);
  };
}

// Sculpt a tapered mouth instead of rotating a flat strip. The dark
// interior, enamel and tongue share one aperture. The lip, chin and
// beard descend on a separate hinge so the lip keeps its thickness.
function mouth(r,fen,chin) {
  const y=fen?-.147:-.158,z=fen?.25:.248;
  const hinge=joint(r.head,'jaw',0,y,z);
  const slit=joint(r.head,'lips',0,y,z);
  const surface=r.paint(slit).cloth;
  const lip=fen?0xad4432:0x871e3a;
  const row=(height,width=1,depth=0,c)=>[-1,-.8,-.48,-.21,0,.21,.48,.8,1].map(k=>[
    k*(fen?.113:.093)*width,height*(1-.7*k*k*k*k)-.012*k*k,depth-(fen?.017:.022)*k*k,c]);
  surface.patch(ink,[row(-.079,.83),row(-.053,.89,.006),row(-.009,.96,.006),row(.012,.94)]);
  surface.patch(0xfce1ca,[row(-.016,.74,.008),row(.006,.79,.009)]);
  surface.patch(0xab3647,[row(-.073,.72,.007),row(-.052,.59,.008)]);
  const bottom=r.paint(hinge).cloth;
  bottom.patch(lip,[row(-.028,.55,-.009),row(-.016,.82,.007,fen?0xe57853:0xea6261),
    row(-.008,.8,.006),row(.004,.74,.006,plum)]);
  const top=r.paint(r.head).cloth;
  const line=(h,w,d,c)=>row(h,w,d,c).map(([x,h,z1,tint])=>[x,h+y,z+z1,tint]);
  top.patch(lip,[line(-.008,.96,.009,ink),line(.004,.95,.008,plum),line(.016,.62,-.002)]);
  if(chin)chin(bottom,y,z);
  r.before.push(()=>{
    const {open=0,wide=0}=r.head.userData.direction||{};
    slit.scale.y=.067+.933*open;
    slit.scale.x=1-.43*open+.27*wide;
    hinge.scale.x=1-.12*open;
    slit.position.z=hinge.position.z=z+.006*open;
    hinge.position.y=y-.062*open;
  });
}

export function features(r,exposure=0,chin) {
  const fen=r.key!=='rill';
  mouth(r,fen,chin);
  for(const s of sides) {
    const lid=joint(r.head,s===1?'eye_l':'eye_r',s*.115,.012,fen?.228:.216,0,s*(fen?.16:.37));
    const {cloth:m,light}=r.paint(lid);
    const lash=joint(r.head,'lash',lid.position.x,.004,lid.position.z+.033,0,lid.rotation.y);
    r.paint(lash).cloth.tube(ink,[[-.081,.009,-.012,.004],[0,-.005,.004,.008],
      [.081,.009,-.012,.004]],5);
    const pt=(x,y,z,c)=>[s*x,y,z,c];
    // A dark upper lash and a sliver of warm bounce under the iris.
    m.facet(plum,[pt(-.093,-.016,.011),pt(.002,.058,.027),pt(.1,.041,.009),
      pt(.045,-.025,.017),pt(-.02,-.039,.024)],pt(0,0,.028));
    const white=exposure===3?light:m;
    white.facet(exposure===3?0x62ff14:0xffe9cd,[pt(-.078,-.014,.02),pt(-.029,.028,.033),
      pt(.024,.036,.03),pt(.076,.026,.018),pt(.044,-.011,.026),pt(-.011,-.03,.032)],pt(-.01,0,.039));
    const iris=joint(lid,'iris',0,0,.04);
    const bright=r.paint(iris).light;
    if(exposure===3) {
      bright.oval(0xf0ff64,0,0,0,.027,.023,.004,12,5);
    } else {
      bright.oval(ink,0,0,0,.034,.031,.004,14,6);
      bright.oval([fen?0x89431e:0x963a1b,0x8bdc39,0x4efe32][exposure],0,0,.003,.029,.027,.004,14,6);
      if(exposure===1)bright.oval(0x87421e,0,0,.006,.022,.022,.004,12,6);
      bright.oval(ink,0,.002,.009,.017,.021,.004,12,5);
      bright.oval(0xfff8dd,-.011,.012,.014,.007,.007,.003,8,4);
      bright.oval(0xffc281,.013,-.014,.012,.003,.003,.002,6,3);
    }
    const arch=joint(r.head,'brow',s*.119,.077,fen?.244:.228,0,s*(fen?.16:.37));
    r.paint(arch).cloth.facet(ink,[pt(-.103,.004,.019),pt(-.07,-.035,.031),
      pt(.046,.005,.008),pt(.118,.009,-.04),pt(.063,.058,-.008),pt(-.047,.021,.023)],
      pt(-.005,.012,.043,shade(plum,1.2)));
    r.before.push(q=>{
      const {blink=0,brow=0,glanceX=0,glanceY=0,tilt=0,startle=0}=r.head.userData.direction||{};
      lid.scale.y=Math.max(.05,(1-blink)*(1-q.down)*(1-.22*tilt+.26*startle));
      lash.scale.y=Math.max(.001,1-2*lid.scale.y);
      lash.position.z=lid.position.z+(lid.scale.y<.48?.036:-.061);
      iris.position.x=glanceX-s*.007;
      iris.position.y=glanceY;
      arch.position.y=.077+.024*brow+.006*s*brow;
      arch.rotation.z=-s*.41*brow;
    });
  }
}
