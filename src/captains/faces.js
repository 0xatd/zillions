import { joint, shade, sides, mix, blend } from './sculpt.js';
import { gold, ivory, ink } from './tailor.js';

export const bark = 0x5a3025, auburn = 0x9f4224, raven = 0x24172a;
export const chestnut = 0xc8774f, copper = 0x975337, pale = 0xf5b283;

// The front planes of the temples and cheeks are flattened for readable
// eye sockets. Skull proportions, lids, jaw, skin and lips vary by actor.
export function face(rig, {
  skin = chestnut, iris = 0x7b9940, brow = raven, mouth = 0x873c36, square = .5,
  lash = 1, arch = .13, point = 0, ears = true, mouthOpen = 0, nose = 1, age = 0, smile = .007,
  lipWidth = 1, gentle = 0, glow = false, masked = false, bridge = 1, fullness = 1,
  sclera = ivory, pupil = ink,
} = {}) {
  const { head, paint, before } = rig;
  const { cloth } = paint(head);
  const shadow = shade(skin,.68), under = shade(skin,.45);
  const lip = blend(skin,mouth,.61);
  cloth.stack(skin,[
    [-.279,.066,.079,.081,0,shadow],
    [-.244,.117+square*.037,.146,.047,0,shade(skin,.85)],
    [-.172,.157+square*.046,.188,.018],
    [-.101,.204+square*.018,.214,.004],
    [-.053,.239,.223,.002,0,shade(skin,1.06)],
    [.019,.233,.222,0,0,shade(skin,.82)],
    [.083,.241,.232,.002],
    [.158,.232,.215,-.008],
    [.235,.193,.169,-.014],
    [.282,.109,.113,-.021,0,shadow],
  ],16,{warp(p,a) {if(Math.cos(a)>0)p[2]+=.038*Math.sin(a)**2;}});
  // Compact bridge, tip and alae, with warm creases below the nostrils.
  cloth.patch(skin,[
    [[-.049*bridge,-.096,.222,under],[0,-.104,.24,shadow],[.049*bridge,-.096,.222,under]],
    [[-.056*bridge,-.081,.225,shadow],[0,-.078,.226+.064*nose,skin],[.056*bridge,-.081,.225,shadow]],
    [[-.033*bridge,-.051,.227],[0,-.055,.23+.057*nose,shade(skin,1.19)],[.033*bridge,-.051,.227]],
    [[-.029,.044,.224],[0,.062,.243],[.029,.044,.224]],
  ]);
  for (const s of sides) {
    cloth.tube(shadow,[[s*.014*bridge,-.098,.244,.006],[s*.033*bridge,-.091,.245,.009],[s*.047*bridge,-.093,.229,.004]],4);
    // The lid groups close over the irises on a short blink. One
    // glint per iris remains visible in the selection turntable.
    const lid = joint(head,s>0?'eye_l':'eye_r',.106*s,.011,.212,0,.354*s,arch*s);
    const eye = paint(lid);
    const eyeWing = (u,v,z) => [u*s,v,z-.004*Math.abs(u/.079)];
    const lidRow = (x,y,z,c) => [...eyeWing(x,y,z),c];
    eye.cloth.patch(ink,[
      [lidRow(-.073,-.004,.002,shadow),lidRow(-.017,-.036,.003,shadow),lidRow(.031,-.032,.003,shadow),lidRow(.083,.013,.001,under)],
      [lidRow(-.071,.006,.009,ink),lidRow(-.014,.04,.016,ink),lidRow(.041,.043,.015,ink),lidRow(.089,.027,.004,ink)],
    ]);
    eye.cloth.patch(sclera,[
      [eyeWing(-.061,-.001,.017),eyeWing(-.023,-.023,.018),eyeWing(.014,-.025,.018),eyeWing(.062,-.008,.013)],
      [eyeWing(-.052,.006,.018),eyeWing(-.021,.021,.018),eyeWing(.019,.026,.018),eyeWing(.063,.014,.014)],
    ]);
    (glow ? eye.light : eye.cloth).oval(iris,-s*.005,.001,.022,.033*lash,.031*lash,.011,8,4);
    eye.cloth.oval(pupil,-s*.007,.004,.032,.017*lash,.021*lash,.007,7,3);
    eye.light.oval(0xfffdcf,-s*.007-.009,.012,.04,.0078,.008,.005,5,3);
    eye.cloth.tube(ink,[
      [...eyeWing(-.061,.006,.018),.005],[...eyeWing(-.021,.025,.025),.008],
      [...eyeWing(.025,.029,.023),.0085],[...eyeWing(.087,.022,.009),.002],
    ],4);
    before.push(({time,down,hurt,reduced})=>{
      const blink = Math.max(0,1-Math.abs((time+1.74)%4.33-.091)/.091);
      lid.scale.y=(1-age*.26)*Math.max(.031,1-(reduced?0:blink)-down*.93-hurt*.47);
    });
    cloth.tube(brow,[
      [s*(.021+.013*gentle),.055-arch*.054+.02*gentle,.241,.009-.003*gentle,.014],
      [s*.065,.063-arch*.041+.022*gentle,.239,.021-.009*gentle,.015],
      [s*.138,.074+arch*.049+.018*gentle,.209,.018-.006*gentle,.013],
      [s*.195,.066+arch*.038-.011*gentle,.159,.005-.002*gentle,.005],
    ],5,{axis:[0,1,0]});
    if (age) {
      cloth.tube(shadow, [[s*.047,-.015,.227,.002],[s*.122,-.037,.209,age*.007],
        [s*.189,-.014,.164,.001]],4);
      cloth.tube(shade(brow,.63),[[s*.026,.056,.239,.014],[s*.073,.068,.235,.029*age],
        [s*.138,.078,.207,.025*age],[s*.211,.091,.144,.005]],5,{axis:[0,1,0]});
      cloth.tube(shadow, [[s*.064,-.083,.218,.003],[s*.103,-.13,.198,age*.006],
        [s*.093,-.151,.195,.001]],4);
    }
    if (ears) {
      cloth.tube(skin,[
        [s*.205,-.058,.006,.072,.059,shadow],
        [s*.247,-.022,.017,.075,.047],
        [s*(.275+point*.067),.039+point*.061,.011,.022,.015,shade(skin,1.15)],
      ],6,{axis:[0,1,0]});
      cloth.tube(lip,[[s*.242,-.048,.055,.027,.016],[s*.247,.006,.067,.026,.008],
        [s*(.265+point*.057),.031+point*.055,.029,.006,.004]],4,{axis:[0,1,0]});
    }
  }
  if (masked) return;
  const outer = .086*lipWidth, inner = .036*lipWidth;
  const lips = (y,z,h) => [[-outer,y+smile,z-.023*lipWidth,.004],[-inner,y,z-.002,h],
    [0,y-.002,z+.006,h*.84],[inner,y,z-.002,h],[outer,y+smile,z-.023*lipWidth,.003]];
  cloth.tube(mouth,lips(-.135,.222,.012*fullness),5,{axis:[0,1,0]});
  cloth.tube(shade(mouth,.31),lips(-.144,.223,.006+mouthOpen),4,{axis:[0,1,0]});
  cloth.tube(lip,lips(-.156-mouthOpen,.217,.012*fullness),5,{axis:[0,1,0]});
}

export function lock(layer, color, spine, options = {}) {
  layer.tube(color,spine,5,{
    warp(p,a,i,j){
      p[3]=shade(p[3],j===0 ? 1.35 : j===4 ? .64 : 1);
    }, ...options,
  });
}

// An open, lined hood. Successive arches run from the nape over the
// crown into a pointed brow. Its front hem casts a deep shadow line.
export function hood({ head, paint }, {
  fabric, rim=gold, lining=ink, height=1, width=1, point=0, leaves=false, embroidery, cut,
}) {
  const { cloth, metal } = paint(head);
  const section = [
    [-.31,-.268],[-.345,-.092],[-.329,.05],[-.271,.17],[-.195,.255],
    [-.107,.314],[0,.378],[.107,.314],[.195,.255],[.271,.17],
    [.329,.05],[.345,-.092],[.31,-.268],
  ];
  const arch = (z,w,h,y,tint,hem=false) => section.map(([x,v],i)=>{
    const crown = 1-Math.abs(i-6)/6;
    const edge = .11*crown + .039*Math.sin(4.2*crown);
    return [
      x*width*w, v*height*h+y + (i===6?point:0), z+(hem?edge:0),
      shade(tint,[.64,.91,1.17,.91,1.08,.92][i%6]),
    ];
  });
  const edge=arch(.226,.982,.96,-.004,rim,true);
  const folds=[
    arch(-.402,.07,.165,-.139,shade(fabric,.59)),
    arch(-.348,.651,.77,-.022,shade(fabric,.79)),
    arch(-.202,.94,.94,.006,fabric),
    arch(-.034,1.03,.963,.011,shade(fabric,.95)),
    arch(.082,1.057,1.014,.006,shade(fabric,1.24),true),
    arch(.156,1.032,.993,.002,fabric,true),
    arch(.209,1,1,.002,shade(fabric,1.08),true),
    edge,
    arch(.191,.912,.894,-.008,lining,true),
    arch(.008,.817,.779,-.014,lining),
  ];
  if (cut) cut(folds);
  cloth.patch(fabric,folds);
  if (embroidery) embroidery(paint(head),folds);
  cloth.stack(fabric,[[-.334,.248,.158,-.124],[-.17,.285,.199,-.15],[-.026,.297,.182,-.174],
    [.154,.222,.156,-.14],[.24,.154,.124,-.094]],10);
  metal.tube(rim,edge.map(([x,y,z])=>[x,y,z,.013]),5);
  if (leaves) {
    for(const s of sides) {
      for(let i=0;i<5;i++) {
        const a = edge[6+s*i], b=edge[6+s*(i+1)];
        const leaf = (t,dx,dy,dz,r) => [mix(a[0],b[0],t)+s*dx,mix(a[1],b[1],t)+dy,
          mix(a[2],b[2],t)+dz,r,r*.57];
        metal.tube(rim,[leaf(.86,0,0,.006,.006),leaf(.57,.026,.025,-.018,.024),
          leaf(.26,.048,.049,-.062,.003)],4);
      }
    }
  }
  return edge;
}

// Open the mouth from the upper lip on a rally or roar.
export function shout({paint,head,before},skill,{width=.092,pitch=0,depth=.228}={}) {
  const call=joint(head,'shout',0,-.132,depth,pitch);
  const {cloth}=paint(call);
  const row=(y,z,r,c)=>[-1,-.53,0,.53,1].map(u=>[
    width*u*r, y+.009*u*u, z-.024*u*u, c,
  ]);
  cloth.patch(ink,[row(-.089,-.004,.561,0x742e23),row(-.068,.002,.92,0x652121),
    row(-.042,.013,1,0x391319),row(-.019,.019,.973,0x3e161c),row(.007,.016,.807,0x6e302a)]);
  cloth.patch(ivory,[row(-.026,.024,.877,ivory),row(-.006,.022,.811,0xffce9e)]);
  before.push(q=>{
    const v=q.skill===skill?q.spell*(1-q.down):0;
    call.scale.set(Math.max(.001,Math.min(1,v*2)),Math.max(.001,v),Math.max(.001,v));
    call.position.z=depth-.041*(1-v);
  });
}
