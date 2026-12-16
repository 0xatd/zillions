import { fabricJoint, joint, sides } from './sculpt.js';
import { ease, figure, reach } from './rig.js';
import { gem, gloves, gold, ink, silver, sleeves, tunic } from './tailor.js';
import { nixFace } from './highmere-faces.js';
import { greaves } from './highmere-regalia.js';
import { orchidPlate } from './highmere-robes.js';
import { loop, star } from './inlays.js';

const pewter=0x674692, lilac=0xc25eff, spark=0xffd6ff, lead=0x2d253d;
const amethyst=0x5429bc, dusk=0x261638, velvet=0x8a39e3, glint=0xc88cf3, edge=0xb6a0dc;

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
  for (const s of sides)orchidPlate(rig,s);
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
  greaves(rig,0x331b50,edge,.911);
  tunic(rig,{shirt:lead,hem:dusk,edge,sash:rig.livery.flag,width:.91});
  sleeves(rig,{shirt:dusk,bracer:pewter,trim:edge,armor:true,width:.89});
  gloves(rig,{palm:ink,fingers:lead,cuff:edge,width:.92,release});
  harness(rig);
  nixFace(rig);
  rig.head.position.set(0,.867,.028);
  rig.head.scale.multiplyScalar(.92);
  scarf(rig);
  moons(rig);
  fling(rig);
  return rig.finish();
}
