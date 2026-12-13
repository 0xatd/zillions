import { fabricJoint, joint, sides } from './sculpt.js';
import { ease, figure, reach } from './rig.js';
import { face, hood, lock } from './faces.js';
import { boots, gem, gloves, gold, ink, silver, sleeves, tunic } from './tailor.js';
import { spaulders } from './regalia.js';
import { loop, star } from './inlays.js';

const hair=0x221629, pewter=0x463856, lilac=0xc25eff, spark=0xffd6ff, lead=0x2d253d;
const amethyst=0x412363, dusk=0x261638, velvet=0x663e82, glint=0xc88cf3, edge=0xd09d61;

function cut(folds) {
  // Draw the front edge into a steep point. Keep the back full at
  // the nape so the two streamers can turn under the same collar.
  for(let i=0;i<folds.length;i++) {
    const front=ease(1.93,5.78,i)*ease(9.47,8.04,i);
    for(let j=0;j<folds[i].length;j++){
      const v=folds[i][j], t=Math.abs(j-6)/6;
      v[0]*=1+.137*front*t*t;
      v[1]-=front*(.103*Math.sin(Math.PI*t)+.026*(1-t));
      v[2]+=front*(.017+.022*Math.cos(Math.PI*t));
    }
  }
}

function embroidery({metal},folds) {
  // Continue each side of the crescent over the back seam. Project
  // the gold thread onto the nearest fold through the crown.
  const p=(i,j,w)=>{
    const a=Math.floor(i),b=Math.floor(j);
    const u=i-a,v=j-b;
    return [0,1,2].map(k=>{
      const lo=folds[a],hi=folds[a+1];
      const z=u+v<=1
        ? lo[b][k]*(1-u-v)+lo[b+1][k]*v+hi[b][k]*u
        : hi[b+1][k]*(u+v-1)+lo[b+1][k]*(1-u)+hi[b][k]*(1-v);
      return z+[(j-6)*.001,.002,i<4?-.004:.003][k];
    }).concat(w);
  };
  for(const s of sides){
    metal.tube(edge,[p(1.02,6,.016),p(1.31,6+s*.74,.026),p(1.68,6+s*1.08,.022),
      p(2,6+s*1.17,.014),p(2.58,6+s*.897,.003)],5);
    metal.tube(edge,[p(1.72,6,.014),p(1.99,6+s*.46,.014),
      p(2.54,6+s*.22,.009),p(3.11,6,.003)],4);
    metal.tube(edge,[p(2.56,6+s*2.036,.01),p(2.68,6+s*1.719,.009),p(2.75,6+s*1.483,.003)],4);
    const goldwork=path=>metal.tube(edge,path.map(([x,y,w])=>p(x,6+s*y,w)),4,{caps:false});
    goldwork([[6.976,.03,.008],[6.539,.359,.012],[6.43,.843,.008],[6.68,1.341,.007],
      [6.57,1.836,.011],[6.692,2.307,.007],[6.469,2.628,.004],[6.809,3.781,.002]]);
    goldwork([[6.673,.037,.005],[5.938,.208,.008],[5.616,.571,.013],[5.849,.864,.009],
      [6.116,.767,.006],[6.109,.536,.004],[5.977,.528,.002]]);
    goldwork([[6.711,1.303,.006],[6.048,1.616,.011],[5.521,1.861,.008],[5.464,2.151,.011],
      [5.961,2.236,.005],[6.107,2.012,.005],[5.963,1.977,.002]]);
    goldwork([[6.711,1.297,.006],[5.716,1.267,.009],[5.319,1.377,.003]]);
  }
  const [x,y,z]=p(2,6,0);
  gem(metal,lilac,x,y,z,.029,.022,.034,5);
}

function guise(rig) {
  const {head,paint,before}=rig;
  const {cloth,metal}=paint(head);
  face(rig,{skin:0xaa6957,iris:lilac,arch:.264,ears:false,brow:hair,lash:1.29,nose:.819,
    masked:true,glow:true,sclera:0x673344,pupil:0x5e2b86});
  cloth.stack(hair,[
    [.116,.201,.207,-.004],[.169,.237,.231,-.011],[.23,.203,.208,.001],[.291,.109,.121,-.003],
  ],10);
  const hem=hood(rig,{fabric:amethyst,lining:0x1e1328,rim:edge,height:1.004,width:1.146,
    point:.016,embroidery,cut});
  for(const s of sides) {
    const eye=head.getObjectByName(s>0?'eye_l':'eye_r');
    before.push(({shroud,wind,ambush})=>{
      eye.scale.set(.938,eye.scale.y*(.691-.136*wind-.156*shroud+(ambush?.174:0)),1);
    });
    lock(cloth,hair,[[s*.082,.183,.106,.12,.089],[s*.162,.124,.107,.112,.093],
      [s*.221,.004,.074,.077,.071],[s*.266,-.165,.062,.023,.047],
      [s*.22,-.211,.082,.003,.006]]);
    lock(cloth,hair,[[s*.04,.212,.058,.099,.066],[s*.089,.169,.17,.093,.067],
      [s*.162,.101,.179,.062,.058],[s*.223,.072,.196,.005,.009]]);
    // Two cheek plates meet in a sharp seam under the eyes.
    const path=[ [0,.005,.273],[.058,-.031,.24],[.142,-.053,.213],[.213,-.009,.158],[.261,.021,.079] ];
    const line=path.map(([x,y,z])=>[s*x,y,z]);
    const chin=[
      [0,-.286,.25],[s*.066,-.249,.224],[s*.148,-.19,.196],
      [s*.207,-.129,.144],[s*.235,-.104,.056],
    ];
    metal.patch(lead,[line,[
      [0,-.109,.324,pewter],[s*.076,-.112,.256],[s*.147,-.122,.229],[s*.219,-.089,.157],
      [s*.256,-.067,.064],
    ],chin]);
    metal.tube(edge,line.map(([x,y,z])=>[x,y,z,.008]),4);
    const scroll=path=>path.map(([x,y,w])=>[s*x,y,metal.depthAt(s*x,y)+.004,w]);
    const tracery=[
      scroll([[.022,-.241,.003],[.031,-.176,.007],[.052,-.101,.007],[.084,-.074,.009],
        [.122,-.073,.005],[.142,-.101,.006],[.13,-.119,.007],[.111,-.117,.006],[.109,-.103,.002]]),
      scroll([[.026,-.244,.003],[.052,-.181,.007],[.069,-.156,.006],[.091,-.147,.005],
        [.111,-.159,.004],[.094,-.181,.006],[.08,-.173,.002]]),
      scroll([[.126,-.178,.002],[.169,-.121,.009],[.18,-.074,.006],[.174,-.053,.003]]),
      scroll([[.13,-.171,.003],[.191,-.12,.009],[.207,-.067,.006],[.226,-.015,.002]]),
    ];
    for(const line of tracery)metal.tube(edge,line,4,{caps:false});
    metal.tube(pewter,chin.map(([x,y,z])=>[x,y,z,.011]),4);
  }
  lock(cloth,hair,[[.101,.191,.132,.072,.081],[.046,.156,.211,.07,.056],
    [-.023,.087,.251,.028,.039],[-.096,.044,.246,.005,.005]]);
  metal.tube(edge,[[0,.004,.273,.008],[0,-.109,.324,.012],[0,-.286,.25,.007]],4);
  for(const s of sides) {
    lock(cloth,0x3b2133,[[s*.117,.213,.166,.046],[s*.089,.156,.229,.031],
      [s*.031,.121,.251,.026],[s*.026,.074,.267,.014],[s*.011,.041,.274,.002]],{caps:false});
    lock(cloth,0x2d1722,[[s*.086,.172,.196,.051],[s*.148,.108,.212,.033],
      [s*.19,.047,.188,.026],[s*.177,-.016,.196,.012],[s*.156,-.041,.204,.003]],{caps:false});
    const curl=fabricJoint(head,s<0?'temple_r':'temple_l',s*.207,.052,.127);
    lock(paint(curl).cloth,0x321d2a,[[0,.066,.039,.029],[s*.031,.016,.021,.043],
      [s*.044,-.041,.053,.022],[s*.024,-.104,.058,.019],[s*.041,-.166,.032,.008],
      [s*.013,-.213,.049,.002]],{caps:false});
    before.push(({time,motion,walk,step,shroud})=>{
      curl.rotation.set(.216*step+.117*shroud,0,.103*Math.sin(time*2.84+s)*motion+.142*walk);
    });
  }
  lock(cloth,hair,[[.095,.176,.169,.074],[.036,.125,.209,.068],
    [-.074,.115,.212,.067],[-.149,.069,.181,.014]],{caps:false});
  const [,y,z]=hem[6];
  star(metal,gold,0,y-.021,z+.011,.062,.052);
  gem(metal,lead,0,y-.021,z+.016,.027,.027,.019,5);
  gem(metal,glint,0,y-.019,z+.032,.016,.021,.009,4);
}

function scarf({body,paint,before,livery}) {
  const {cloth,metal,light}=paint(body);
  for(let i=0;i<3;i++) {
    const y=.322+i*.084, w=.426-i*.043;
    cloth.stack(velvet,[
      [y,w-.008,.262,0,0,dusk],[y+.037,w,.277,0,0,amethyst],[y+.094,w-.021,.267],
      [y+.138,w-.131,.158,0,0,dusk],
    ],14,{warp(p,a){
      p[1]+=.121*Math.sin(a)**2+.044*Math.cos(a+.79*i);
      p[2]+=.045*Math.cos(3*a);
    }});
  }
  loop(metal,edge,-.096,.408,.311,.079,.081,.012,10);
  star(metal,gold,-.096,.408,.324,.108,.134);
  gem(light,livery.gem,-.096,.408,.346,.035,.058,.014,4);
  for(const s of sides) {
    const ribbon=fabricJoint(body,s>0?'scarf_l':'scarf_r',s*.173,.511,-.173);
    const tail=paint(ribbon);
    const hem=fabricJoint(ribbon,'fringe',s*.176,-.337,-.194);
    tail.bend={child:hem,weight:(_,y)=>ease(.164,.954,-y)};
    const row=(x,y,z,w,c,lit)=>[
      [s*(x-w),y+.101,z+.052,c],[s*(x-w*.52),y+.029,z-.039,lit],[s*x,y,z,c],
      [s*(x+w*.38),y+.018,z-.053,lit],[s*(x+w),y+.045,z+.054,c],
    ];
    const folds=[
      row(0,0,0,.168,dusk,velvet),row(.164,-.159,-.136,.175,dusk,amethyst),
      row(.216,-.431,-.274,.212,amethyst,velvet),row(.185,-.639,-.323,.2,dusk,velvet),
      row(.263,-.946,-.38,.177,amethyst,velvet),row(.271,-.998,-.404,.145,edge,edge),
      row(.309,-1.037,-.418,.112,velvet,velvet),row(.449,-1.174,-.396,.011,dusk,amethyst),
    ];
    tail.cloth.patch(velvet,folds);
    tail.metal.tube(edge,folds.slice(0,-1).map(r=>[...r[0].slice(0,3),.011]),4);
    const pin=tail.light;
    pin.facet(livery.flag,[[s*.25,-.22,-.299],[s*.341,-.463,-.364],
      [s*.209,-.661,-.414],[s*.142,-.435,-.362]],[s*.237,-.43,-.408,livery.gem]);
    before.push(q=>{
      const {time,step,walk,breath,wind,strike,spell,surge,motion,shroud}=q;
      const sweep=Math.max(shroud,spell);
      hem.rotation.set(.148*Math.sin(time*3.48+1.3*s)*motion+.468*step+.206*sweep-.187*wind,
        .232*s*surge+.273*walk-.283*strike+.6*q.bank,
        s*(-.128*breath+.14*walk+.155*strike));
      ribbon.rotation.set(.178+.11*s+.091*breath+.457*step+.32*sweep+.179*strike,
        s*(-.194-.251*sweep)+.117*Math.sin(time*2.71+s)*motion+.211*walk-.2*wind,
        s*(.057+.24*surge+.054*breath)+.122*walk);
    });
  }
}

function release(q,s) {
  return s>0 ? (q.skill==='nightthorn'?ease(.59,.48,q.cast)*ease(.08,.372,q.cast):0) : ease(.09,.72,q.recovery);
}

function moons({pair,paint,before}) {
  for(const {s,hand} of pair){
    const blade=joint(hand,s>0?'sister_moon':'weapon');
    const {cloth,metal,light}=paint(blade);
    cloth.stack(lead,[[-.187,.04],[0,.048],[.187,.04]],6);
    for(const t of sides) {
      gem(metal,gold,0,t*.148,.026,.068,.055,.059);
      metal.tube(gold,[[0,t*.131,.019,.033],[0,t*.166,.106,.043],
        [0,t*.115,.164,.044],[0,0,.191,.075]],5);
    }
    const bevel=(u,y,z,x,c)=>[x,u*y,z,c];
    for(const u of sides) {
      // The crescents have a double bevel and two swept-back points.
      const profile=(sign)=>[
        [bevel(u,0,.168,0,lead),bevel(u,0,.251,sign*.059,amethyst),bevel(u,0,.344,0,silver)],
        [bevel(u,.169,.139,0,lead),bevel(u,.169,.222,sign*.049,velvet),bevel(u,.184,.305,0,silver)],
        [bevel(u,.284,.062,0,pewter),bevel(u,.319,.119,sign*.041,glint),bevel(u,.337,.186,0,silver)],
        [bevel(u,.351,-.073,0,pewter),bevel(u,.384,-.047,sign*.024,glint),bevel(u,.411,-.036,0,silver)],
        [bevel(u,.393,-.242,0,silver),bevel(u,.393,-.244,sign*.001,glint),bevel(u,.396,-.248,0,silver)],
      ];
      for(const sign of sides) metal.patch(pewter,profile(sign));
      light.tube(lilac,profile(1).map(r=>[...r[2].slice(0,3),.011]),4);
    }
    gem(metal,edge,0,0,.251,.081,.094,.069);
    gem(light,spark,s*.056,0,.251,.043,.061,.046);
    joint(hand,s>0?'socket_ability':'socket_muzzle',0,0,.328);
    const halo=joint(blade,s>0?'mark_l':'mark_r',0,0,.265);
    loop(paint(halo).light,lilac,0,0,0,.137,.128,.021,10,Math.PI/2);
    before.push(q=>{
      const {down,ambush}=q;
      const vanish=release(q,s);
      blade.scale.setScalar(1-.999*vanish);
      halo.scale.setScalar(ambush ? 1-down+.001 : .001);
    });
  }
}

function harness(rig) {
  const {body,pair,paint}=rig;
  const {cloth,metal}=paint(body);
  spaulders(rig,{plate:pewter,border:edge,liner:dusk,width:.856,point:.038,
    badge:({metal},s)=>{
      metal.tube(edge,[[s*.189,-.038,.111,.01],[s*.214,.013,.026,.011],
        [s*.198,.061,-.023,.006]],4);
      gem(metal,velvet,s*.224,.016,.029,.016,.046,.038,4);
    },
  });
  const rows=[
    [[-.288,.384,.106],[-.217,.383,.216]],
    [[-.217,.236,.134],[-.112,.248,.209]],
    [[-.103,.079,.192],[.033,.113,.181]],
    [[.117,.016,.212],[.186,.058,.152]],
  ];
  cloth.patch(pewter,rows);
  for(const j of [0,1])metal.tube(edge,rows.map(r=>[...r[j],.008]),4);
  for(const {s,shin,fore,thigh} of pair) {
    // Two reserve crescents hang at the waist in embossed loops.
    const pouch=joint(body,s>0?'sheath_l':'sheath_r',s*.242,.055,.119,.178,s*1.034,.217*s);
    const band=paint(pouch);
    band.cloth.stack(dusk,[[-.203,.072,.063,.067],[-.17,.117,.067,.067],
      [-.041,.116,.062,.043],[.03,.106,.043,.028]],7);
    band.metal.stack(edge,[[-.081,.118,.068,.058],[-.058,.124,.069,.058]],7);
    band.metal.tube(edge,[[-.082,.047,.03,.014],[0,.082,.047,.021],[.083,.047,.043,.012]],5);
    band.metal.tube(pewter,[[-.123,-.14,.096,.003],[-.074,-.166,.123,.029],
      [0,-.179,.128,.031],[.074,-.157,.124,.029],[.123,-.126,.092,.003]],5);
    gem(band.metal,gold,0,-.079,.126,.029,.044,.014);
    const knee=paint(shin).metal;
    gem(knee,lead,0,-.014,.124,.101,.123,.061);
    knee.tube(edge,[[-.078,-.022,.152,.009],[0,-.067,.174,.01],[.079,-.02,.144,.01]],4);
    paint(thigh).cloth.stack(velvet,[[-.297,.099,.118],[-.252,.113,.123]],8,{
      warp(p,a){p[1]+=.048*Math.sin(a)*s;}
    });
    paint(fore).metal.tube(gold,[[0,-.307,.091,.008],[0,-.194,.117,.017],
      [s*.04,-.113,.112,.009]],5);
  }
}

function fling({body,head,pelvis,right,left,before}) {
  before.push(q=>{
    const {wind,strike,loose,step,breath,surge,spell,skill,shroud}=q;
    const steady=Math.max(spell,wind+strike);
    const sneak=Math.max(skill==='weave'?spell:0,shroud*(1-steady));
    const curse=skill==='nightthorn'?spell:0, send=curse*surge;
    const snare=skill==='briar_snare'?spell:0, plant=snare*surge;
    const run=step*(1-steady), walk=q.walk*(1-steady);
    body.rotation.x+=.185+.133*run+.209*sneak+.109*strike-.142*wind+.159*plant;
    body.rotation.y+=.351-.799*wind+.49*strike+.167*sneak-.566*curse-.294*send;
    body.rotation.z*=.7-.39*Math.max(steady,sneak);
    body.position.y-=.084+.041*strike+.054*sneak+.052*plant;
    pelvis.position.y=body.position.y;
    head.rotation.x-=.153+.109*run+.154*sneak;
    head.rotation.y-=.831*body.rotation.y;
    right.elbow.set(-.86,.009,-1.332);
    left.elbow.set(.791,-.661,-.581);
    reach(right.hand,
      -.537+.054*walk-.06*run*(1-sneak)-.143*wind+.41*strike+.14*loose-.137*sneak-.148*snare,
      .976+.675*wind+.317*strike-.096*loose+.045*walk+.14*run+.182*snare,
      .604-.473*wind+.282*strike-.127*loose-.197*walk-.244*sneak-.116*run-.193*curse,
      -.271-1.039*wind+.571*strike+.351*loose-.154*walk-.573*sneak,
      -.874+.133*wind+.924*strike+.294*loose+.05*run,
      .354-.112*walk+.866*strike-.294*wind+.278*spell);
    reach(left.hand,
      .677+.026*breath-.069*curse-.46*send-.121*snare+.029*walk+.071*sneak,
      .914+.246*wind+.471*curse-.151*send+.396*snare-.336*plant-.066*walk+.094*sneak,
      .309+.256*wind-.169*strike+.061*curse+.41*send+.16*snare+.141*plant+.169*walk-.254*sneak,
      -.471-.717*curse+1.427*send+.357*snare+.512*plant-.227*run+.278*walk,
      1.228-.575*wind-.246*curse-.835*send-.359*snare-.671*plant+.106*run,
      .894+.23*strike+.721*curse+.222*send+.652*sneak+.458*plant+.67*snare);
  });
  right.rest={height:.263,x:.113,y:0,z:1.466};
  left.rest={height:.263,x:.113,y:0,z:-1.466};
}

export function weaver(foe) {
  const rig=figure('danny',foe,{hip:.913,shoulder:.492,span:.291,stance:.148,upper:.364,fore:.365,
    ankle:.123,thigh:.428,shin:.426,scale:1.101});
  rig.before.push(q=>{
    const flick=ease(.291,.989,q.charge);
    q.wind=ease(0,.381,q.charge)*(1-flick)*q.weight;
    q.strike=Math.max(q.hold,flick*q.weight);
  });
  boots(rig,{upper:lead,toe:ink,trousers:lead,shin:pewter,cuff:edge,width:.862});
  tunic(rig,{shirt:lead,hem:dusk,edge,sash:rig.livery.flag,width:.91});
  sleeves(rig,{shirt:dusk,bracer:pewter,trim:edge,armor:true,width:.89});
  gloves(rig,{palm:ink,fingers:lead,cuff:edge,width:.92,release});
  harness(rig);
  guise(rig);
  scarf(rig);
  moons(rig);
  fling(rig);
  return rig.finish();
}
