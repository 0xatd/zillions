import { shade, sides } from '../captains/sculpt.js';

const hollow=0x080e26, spray=shade(0x46efff,2.87), teeth=0xafffff;
const river={iron:0x152344,steel:0x3e5490,edge:0x82e4fc,cloth:0x044460,hem:0x07839b,
  trim:0x76d8ff,skin:0x0b90a1,light:0x54eee8};
const prison={iron:0x231441,steel:0x533690,edge:0xa1a5ff,cloth:0x211c55,hem:0x843ddb,
  trim:0x9f8cec,skin:0x577fc8,light:0x72edff};
const kiln={...prison,cloth:0x661437,hem:0xdc2e36,trim:0xf49935};

export function drownedColors(mission,kind) {
  if(mission?.kind!=='delve')return river;
  return mission.room==='kiln'&&kind==='mage'?kiln:prison;
}

// The Drowned wear the same dark iron in the water and in the prison.
// A cold light under the jaw picks out the open cry, even in a crowd.
export function drownedFace(m,p,kind) {
  const scout=kind==='scout',brute=kind==='brute',mage=kind==='mage';
  const leader=kind==='champion';
  m.stack(p.skin,[[-.302,.138,.161,.078],[-.237,.163,.167,.084,0,p.light],
    [-.117,.172,.178,.073],[-.052,.231,.204,.052],
    [.103,.229,.211,.047,0,p.cloth],[.204,.17,.17]],8);
  const gap=scout?-.234:brute?-.18:-.212;
  m.facet(hollow,[[-.139,gap,.262],[-.121,-.098,.273],[0,-.081,.283],
    [.121,-.098,.273],[.14,gap,.261],[0,gap-.013,.28]],[0,-.132,.29]);
  for(let i=-2;i<=2;i++) {
    const x=.045*i,y=-.089-.01*Math.abs(i),z=.296-.011*Math.abs(i);
    m.triangle(teeth,[x-.02,y,z],[x+.019,y,z],[x,y-(i%2?.042:.023),z+.003]);
    m.triangle(teeth,[x-.019,gap,z],[x+.018,gap,z],[x,gap+(i%2?.022:.037),z]);
  }
  for(const s of sides) {
    const at=(x,y,z,c)=>[s*x,y,z,c];
    m.facet(p.skin,[at(.047,-.026,.266),at(.218,.035,.191),at(.226,-.049,.168),
      at(.127,-.135,.243)],at(.156,-.041,.258,p.light));
    m.facet(hollow,[at(.012,.055,.262),at(.189,.116,.202),at(.192,.038,.188),
      at(.064,-.013,.261)],at(.102,.047,.278));
    m.facet(spray,[at(.024,.048,.28),at(.182,.089,.236),at(.149,.041,.271),
      at(.069,.016,.281)],at(.087,.052,.297,0xffffff));
    m.triangle(hollow,at(.009,.007,.278),at(.044,-.056,.269),at(.012,-.041,.276));
    // A long trailing lock, broad at the temple and swept into mist.
    m.tube(p.cloth,[[s*.143,.074,-.061,.139],[s*.234,-.082,-.141,.103,.132,p.hem],
      [s*.273,-.123,-.309,.081,.057,p.cloth],[s*.36,.024,-.492,.006,.009,p.skin]],5);
  }
  if(mage) {
    m.stack(p.cloth,[[-.253,.301,.24,-.118],[-.108,.307,.301,-.109],
      [.128,.34,.363,-.014,0,p.trim],[.253,.269,.291,0,0,p.hem],
      [.427,.151,.16,-.129],[.513,.027,.047,-.226]],8,
      {flat:true,warp(pt,a,j){if(j<=1)pt[2]-=.112*Math.max(0,Math.cos(a));
        if(j===2)pt[1]-=.244*Math.abs(Math.sin(a));}});
    for(const s of sides)for(let i=0;i<2;i++) {
      const x=.274+.083*i;
      m.tube(p.steel,[[s*.213,.031,-.067,.094],[s*x,.276,-.149,.082,.056,p.trim],
        [s*(x+.126),.689-.174*i,-.221,.007,.004,spray]],4);
    }
    return;
  }
  const crest=scout?.124:brute?.213:.314;
  m.stack(p.steel,[[.041,.312,.263,.013,0,p.iron],[.092,.353,.292,.014,0,p.trim],
    [.153,.316,.278,0,0,p.iron],[.238,.223,.207,-.029],[.304,.092,.084,-.069,0,p.edge]],8,
    {flat:true,warp(pt,a,j){if(j<3)pt[1]+=.094*Math.sin(2*a)**2;}});
  m.facet(p.steel,[[0,.038,.313],[-.071,.17,.298],[0,.203+crest,.194],[.081,.176,.294]],
    [0,.18,.363,p.edge]);
  for (const s of sides) {
    if (scout) {
      m.facet(p.iron,[[s*.223,.121,.167],[s*.194,.223,-.09],[s*.419,.272,-.27],
        [s*.313,.091,-.146]],[s*.347,.181,-.038,p.trim]);
      continue;
    }
    m.tube(p.iron,[[s*.196,.061,-.028,.136],[s*.331,.153,-.093,.092,.121,p.steel],
      [s*(brute?.463:.396),.309,-.074,.062,.083,p.trim],
      [s*(brute?.544:.356),leader?.523:.461,-.103,.007,.011,p.edge]],5);
    m.facet(p.steel,[[s*.178,-.248,.172],[s*.156,.035,.221],[s*.288,.139,.155],
      [s*.283,-.076,.093]],[s*.231,-.053,.226,p.iron]);
    if(leader) m.facet(p.steel,[[s*.051,.132,.304],[s*.141,.231,.237],
      [s*.224,.46,.126],[s*.252,.181,.119]],[s*.181,.243,.217,p.edge]);
  }
}
