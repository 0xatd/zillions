import { fabricJoint, joint, mix, sides } from './sculpt.js';
import { ease, figure, reach } from './rig.js';
import { face, hood, lock } from './faces.js';
import { boots, gem, gloves, gold, ink, silver, sleeves, tunic } from './tailor.js';
import { spaulders } from './regalia.js';
import { loop, star } from './inlays.js';

const hair=0x211428, pewter=0x4c425c, lilac=0xd37aff, spark=0xffd6ff, lead=0x393050;
const amethyst=0x56318a, dusk=0x372052, velvet=0x80459a, glint=0xc88cf3, edge=0xeab980;

function embroidery({metal},folds) {
  // Continue each side of the crescent over the back seam. Project
  // the gold thread onto the nearest fold through the crown.
  const p=(i,j,w)=>{
    const a=Math.floor(i),b=Math.floor(j);
    return [0,1,2].map(k=>{
      const u=row=>mix(row[b][k],row[b+1][k],j-b);
      return mix(u(folds[a]),u(folds[a+1]),i-a)+[0,.009,-.009][k];
    }).concat(w);
  };
  for(const s of sides){
    metal.tube(edge,[p(1.02,6,.016),p(1.31,6+s*.74,.026),p(1.68,6+s*1.08,.022),
      p(2,6+s*1.17,.014),p(2.58,6+s*.897,.003)],5);
    metal.tube(edge,[p(1.72,6,.014),p(1.99,6+s*.46,.014),
      p(2.54,6+s*.22,.009),p(3.11,6,.003)],4);
    metal.tube(edge,[p(2.56,6+s*2.036,.01),p(2.68,6+s*1.719,.009),p(2.75,6+s*1.483,.003)],4);
  }
  const [x,y,z]=p(2,6,0);
  gem(metal,lilac,x,y,z,.029,.022,.034,5);
}

function guise(rig) {
  const {head,paint}=rig;
  const {cloth,metal}=paint(head);
  face(rig,{skin:0xb77a67,iris:lilac,arch:.241,ears:false,brow:hair,lash:1.36,nose:.74,masked:true,glow:true});
  cloth.stack(hair,[
    [.116,.201,.207,-.004],[.169,.237,.231,-.011],[.23,.203,.208,.001],[.291,.109,.121,-.003],
  ],10);
  const hem=hood(rig,{fabric:amethyst,lining:0x26182e,rim:edge,height:.93,width:1.13,point:.043,embroidery});
  for(const s of sides) {
    const a=hem[6+s], b=hem[6+s*2], c=hem[6+s*3];
    metal.tube(gold,[[a[0],a[1],a[2],.009],[a[0],a[1]+.041,a[2]-.052,.012],
      [b[0],b[1]+.074,b[2]-.081,.019],[c[0],c[1]+.054,c[2]-.092,.006]],4);
    metal.tube(edge,[[b[0],b[1],b[2],.014],[b[0]+s*.041,b[1]+.054,b[2]-.052,.009],
      [b[0]+s*.043,b[1]+.035,b[2]-.021,.003]],4);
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
    metal.tube(edge,[[s*.021,-.216,.283,.002],[s*.04,-.109,.295,.009],
      [s*.081,-.082,.263,.008],[s*.129,-.097,.245,.009],[s*.111,-.124,.251,.003]],4);
    metal.tube(pewter,chin.map(([x,y,z])=>[x,y,z,.011]),4);
  }
  lock(cloth,hair,[[.101,.191,.132,.072,.081],[.046,.156,.211,.07,.056],
    [-.023,.087,.251,.028,.039],[-.096,.044,.246,.005,.005]]);
  metal.tube(edge,[[0,.004,.273,.008],[0,-.109,.324,.012],[0,-.286,.25,.007]],4);
  star(metal,gold,0,hem[6][1],hem[6][2],.064,.094);
  gem(metal,dusk,0,hem[6][1],hem[6][2]+.012,.035,.047,.024);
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
    const {wind,strike,loose,step,walk,breath,surge,spell,skill,shroud}=q;
    const sneak=Math.max(skill==='weave'?spell:0,shroud);
    const curse=skill==='nightthorn'?spell:0;
    const snare=skill==='briar_snare'?spell:0;
    body.rotation.x+=.185+.133*step+.209*sneak+.109*strike-.142*wind;
    body.rotation.y+=.351-.799*wind+.49*strike+.167*sneak-.566*curse;
    body.position.y-=.084+.041*strike+.054*sneak;
    pelvis.position.y=body.position.y;
    head.rotation.x-=.153+.109*step+.154*sneak;
    head.rotation.y-=.831*body.rotation.y;
    right.elbow.set(-1,-.432+.539*wind,-.737);
    left.elbow.set(.791,-.661,-.581);
    const ready=-.537+.054*walk;
    reach(right.hand,
      ready-.277*wind+.411*strike+.14*loose-.157*sneak-.185*snare,
      .976+.712*wind+.378*strike-.096*loose+.045*walk+.14*step-.235*wind*step+.182*snare,
      .619-.612*wind+.36*strike-.127*loose-.197*walk*(1-wind)-.274*sneak-.116*step+.182*step*wind,
      -.271-1.121*wind+.87*strike+.351*loose-.154*walk-.573*sneak,
      -.874-.642*wind+1.172*strike+.294*loose-.343*step,
      -.246-.112*walk+1.401*strike+.696*wind);
    reach(left.hand,
      .739+.033*breath-.386*curse-.151*snare+.029*walk,
      .897+.246*wind+.358*curse+.251*snare-.161*surge*snare-.066*walk+.094*sneak,
      .23+.359*wind-.234*strike+.541*curse+.206*snare+.201*walk-.244*sneak,
      -.471+.294*curse+.923*snare-.227*step+.278*walk,
      1.228-.575*wind-1.121*curse-.359*snare+.106*step,
      .481+.23*strike+.756*curse);
  });
  right.rest={height:.263,x:.113,y:0,z:1.466};
  left.rest={height:.263,x:.113,y:0,z:-1.466};
}

export function weaver(foe) {
  const rig=figure('danny',foe,{hip:.913,shoulder:.492,span:.291,stance:.148,upper:.364,fore:.365,
    ankle:.123,thigh:.428,shin:.426,scale:1.101});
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
