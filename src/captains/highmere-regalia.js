import { fabricJoint, joint, shade, sides, TAU } from './sculpt.js';
import { ease } from './rig.js';

export const gold=0xffa70e, amber=0xbe4c14, light=0xffed6a;
export const forest=0x075a41, clover=0x58c00c, citron=0xbeee19;
const root=0x102538, bark=0x57253a;

export const emerald=[0x00583b,0x00a14a,0x27fa06,0xd0ff53];
export const ruby=[0x610942,0xb10439,0xff2852,0xffb4d9];
export const amethyst=[0x2d1b86,0x740cd8,0xe942ff,0xffdeff];

// The facets graduate from the dark upper bevel to light trapped at
// the lower point, independent of how the wearer turns under a torch.
export function jewel({metal,light:cut},colors,radius,z=0,points=8) {
  const ring=(r,h,c)=>Array.from({length:points},(_,i)=>{
    const a=i*TAU/points;
    const k=typeof c==='function'?c(i,Math.cos(a)):c;
    return [Math.sin(a)*r*radius,Math.cos(a)*r*radius*1.108,z+h*radius,k];
  });
  metal.patch(amber,[ring(1.363,-.19,amber),ring(1.246,.16,gold),ring(1.161,.24,light),
    ring(.961,.214,amber)],{closed:true});
  const [dark,body,lime,sun]=colors;
  const edge=ring(1,.222,(_,y)=>y<0?body:dark);
  const face=ring(.731,.594,(i,y)=>y<0?i===points/2?sun:lime:i>points/2?body:dark);
  cut.patch(body,[edge,face],{closed:true,flat:true});
  const peak=[-radius*.157,radius*.137,z+.733*radius];
  for(let i=0;i<points;i++) {
    const c=i<points/3?dark:i>=points/2&&i<points*.8?lime:body;
    cut.triangle(body,face[i],face[(i+1)%points],peak.concat(c));
  }
  cut.triangle(sun,edge[points-1],face[points-1],[0,.636*radius,z+.671*radius,sun]);
  cut.triangle(0xfffee5,face[points-1],[0,.636*radius,z+.678*radius],
    [-.24*radius,.263*radius,z+.712*radius]);
}

// The sun is a curved, flared plate, one enamel field with an eight-
// pointed gold star. Its rays twist against the silhouette of the rim.
function sunrise(rig,pin,scale) {
  pin.scale.setScalar(scale);
  const finish=rig.paint(pin), {metal,cloth}=finish;
  const rim=[[-.327,.298],[-.136,.409],[.142,.425],[.354,.311],[.44,.061],
    [.468,-.158],[.306,-.216],[.148,-.33],[0,-.463],[-.211,-.276],[-.452,-.19],[-.419,.102]];
  const band=(r,z,c)=>rim.map(([x,y])=>[r*x,r*y,z-.486*(x*x+y*y)*r,c]);
  metal.patch(amber,[band(.885,-.19,0x612127),band(1,-.076,amber),band(1,.027,gold),
    band(.971,.051,light),band(.855,.056,gold),band(.824,.027,amber)],{closed:true,flat:true});
  cloth.patch(0x804040,[band(.841,.026,0x503041),band(.613,.064,0x9b5851),
    band(.166,.113,0x623241)],{closed:true,flat:true});
  for(let i=0;i<8;i++) {
    const a=i*TAU/8;
    const at=(r,u,z,c)=>[r*Math.sin(a+u),r*Math.cos(a+u),z,c];
    const left=at(.236,-.392,.076,amber),right=at(.236,.392,.089,gold);
    const tip=at(i%2?.367:.411,-.165,.059,light);
    const middle=at(.274,.015,.157,gold);
    const base=at(.134,0,.146,gold);
    metal.triangle(gold,left,base,middle);
    metal.triangle(gold,left,middle,tip);
    metal.triangle(gold,middle,base,right);
    metal.triangle(gold,middle,right,tip);
    metal.triangle(gold,middle,tip,at(.208,.068,.154,light));
  }
  jewel(finish,emerald,.16,.104,10);
}

export function sunArmor(rig,field=false) {
  const {body}=rig;
  const {cloth,metal}=rig.paint(fabricJoint(body,'leather-strap'));
  const strap=[[.51,.573,-.327,.084,.036],[.251,.442,-.492,.082,.036],
    [.015,.309,-.554,.082,.041],[-.271,.131,-.586,.077,.032],[-.415,.084,-.474,.074,.034]];
  cloth.tube(bark,strap,6,{axis:[-.5,1,0]});
  metal.tube(gold,[[.062,.339,-.556,.104,.061],[-.007,.292,-.567,.104,.061]],6,{axis:[-.5,1,0]});
  const base=joint(body,'sun-pauldron',.479,.517,-.027,0,0,-.13);
  const cap=rig.paint(base).metal;
  cap.stack(gold,[[-.264,.291,.322,0,0,0x551c2b],[-.214,.428,.427,0,0,amber],
    [-.178,.441,.442],[-.111,.416,.438,0,0,0x714036],[.161,.402,.381,0,0,0x945340],
    [.237,.382,.361],[.27,.321,.323,0,0,light],[.336,.216,.184,0,0,amber]],10,
    {warp(pt,a){pt[1]-=.123*Math.sin(a);}});
  // The same sun wraps both sides of the shoulder, so the emerald
  // remains a landmark when Fen turns away to face the next wave.
  const rear=joint(body,'sun-brooch',.625,.652,-.323,-.761,Math.PI-.343);
  const front=joint(body,'sun-crest',.565,.589,.357,-.354,.43);
  // Leave room for the lower bow grip in the Hall and field stance.
  if(field) {
    base.position.y+=.071;
    base.scale.setScalar(.882);
    front.position.set(.558,.68,.303);
  }
  sunrise(rig,rear,field?.991:1.121);
  sunrise(rig,front,field?.84:.995);
  // The pauldron rolls around the shoulder as his weight comes down.
  rig.before.push(({down})=>{
    const roll=ease(.44,.81,down);
    rear.position.z=-.323+.251*roll;
    rear.rotation.x=-.761+.399*roll;
    base.position.z=-.027+.069*roll;
  });
  const clasp=joint(body,'emerald-clasp',.026,.408,.374,-.354);
  jewel(rig.paint(clasp),emerald,.106,.014,4);
  const side=rig.paint(rig.right.arm).cloth;
  side.stack(forest,[[-.237,.166],[-.213,.212,.207,0,0,gold],[-.124,.237,.215],
    [.034,.226,.202,0,0,clover],[.136,.139,.169,0,0,forest]],8,
    {warp(p,a){p[1]+=.094*Math.sin(a);}});
  for(const {fore,s} of rig.pair) {
    const cuff=rig.paint(fore).metal;
    cuff.stack(gold,[[-.417,.112],[-.366,.147,undefined,0,0,light],
      [-.324,.154,undefined,0,0,amber],[-.306,.13]],8);
    cuff.facet(amber,[[s*.131,-.363,.124],[s*.152,-.117,.112],[s*.047,-.348,.114]],
      [s*.151,-.264,.16,light]);
  }
}

// Wide toe boxes, sharply cut welts and swept knee guards. Keep the
// stamped sole at build.ankle so the existing contact solver can roll
// each foot off its actual heel and toe vertices during a stride.
export function greaves(rig,leather=bark,trim=gold,width=1) {
  const {ankle,thigh:t,shin:l}=rig.build;
  for(const {thigh,shin,foot,s} of rig.pair) {
    const trouser=rig.paint(thigh).cloth;
    trouser.stack(0x282238,[[-t-.039,.113],[-t+.053,.157,.161,0,0,0x33234b],
      [-t+.203,.189,.176,.019,0,0x241b37],[.03,.177]],8);
    const {cloth,metal}=rig.paint(shin);
    cloth.stack(leather,[[-l-.025,.131,.132],[-l+.093,.148,.204,.019],
      [-.253,.193,.198,0,0,shade(leather,1.32)],[-.075,.208,.219],
      [.025,.159,.178,.009,0,shade(leather,.61)]],8,
      {warp(p,a){p[0]*=width;p[2]+=.024*Math.cos(a);},flat:true});
    metal.stack(trim,[[-.137,.212,.229,0,0,amber],[-.11,.237,.241],
      [-.053,.246,.258,0,0,trim],[-.026,.239,.246,0,0,light],[.013,.176,.182,0,0,amber]],8,
      {warp(p,a){p[0]*=width;p[1]+=.098*Math.cos(a)+.029*s*Math.sin(a);},flat:true});
    metal.facet(amber,[[0,.093,.244],[-.117,-.027,.221],[0,-.207,.237],
      [.131,-.05,.221]],[.012,-.042,.306,trim]);
    const shoe=rig.paint(foot).cloth;
    const sole=[[-.148,.327],[.107,.355],[.196,.221],[.192,-.037],
      [.112,-.174],[-.132,-.17],[-.194,-.06],[-.187,.209]];
    const row=(y,k,c,lift=0)=>sole.map(([x,z])=>[x*k*width,y+lift*(.34-z),z*k,c]);
    shoe.patch(leather,[row(-ankle,.96,root),row(-.066,1.078,0x26182e),
      row(-.043,1.08,trim),row(-.022,1.061,amber),row(.032,1.029,leather,.048),
      row(.061,.856,shade(leather,1.51),.114),row(.121,.676,leather)],
      {caps:true,flat:true,closed:true});
  }
}

export function rangerHood(rig) {
  const {cloth:m}=rig.paint(rig.head);
  // Broad side panels surround the face. The hood peak points back
  // and curls over the crown before meeting the rear shoulder folds.
  const section=[[-.46,-.238],[-.387,.031],[-.301,.241],[-.182,.384],
    [0,.499],[.152,.407],[.286,.277],[.384,.028],[.46,-.238]];
  const arc=(z,w,h,dx,dy,color,front=0)=>section.map(([x,y],i)=>
    [x*w+dx,y*h+dy,z+front*(y+.22),shade(color,i%2?.84:1.13)]);
  const rows=[
    arc(-.713,.036,.018,.207,.202,root),
    arc(-.59,.467,.41,.044,.235,0x0d8246),
    arc(-.426,.883,.876,.003,.068,0x1b9347),
    arc(-.217,1.061,1,0,.006,0x158443),
    arc(.084,1.12,1.051,0,.009,forest,.204),
    arc(.13,1.16,1.064,0,.009,clover,.204),
    arc(.192,1.149,1.067,0,.014,citron,.212),
    arc(.19,1.081,.976,0,.012,0x688c0a,.218),
    arc(-.033,.852,.866,0,0,0x101632),
  ];
  m.patch(forest,rows,{flat:true});
  const loose=rig.head.scale.z;
  rig.before.push(({down})=>rig.head.scale.z=loose*(1-.264*ease(.484,.749,down)));
  m.stack(forest,[[-.347,.321,.273,-.128,0,root],[-.121,.396,.307,-.134],
    [.182,.294,.24,-.178],[.281,.208,.178,-.153]],10);
  for(const s of sides) {
    const at=(x,y,z,c)=>[s*x,y,z,c];
    m.facet(clover,[at(.106,.47,.14),at(.152,.456,.028),at(.161,.47,-.196),
      at(.242,.391,-.342),at(.192,.426,-.071)],at(.176,.458,-.061,citron));
    m.facet(citron,[at(.265,.333,.216),at(.272,.336,-.016),at(.317,.266,.171)],at(.295,.312,.116,clover));
    m.facet(forest,[at(.007,.414,-.44),at(.116,.289,-.521),at(.264,.133,-.493)],
      at(.148,.26,-.486,clover));
  }
}

// Long, clearly separated leaf tips are weighted to the second joint.
// They stream clear of the planted boot without losing the broad green
// color block that helps pick out the player in a crowd.
export function greenMantle(rig,field=false) {
  const yoke=fabricJoint(rig.body,field?'mantle':'cloak-yoke',0,.549,-.236);
  const tail=fabricJoint(yoke,field?'cloak_hem':'cloak-hem',0,-.617,-.293);
  if(field)yoke.scale.set(.688,.754,.677);
  const layer=rig.paint(yoke);
  layer.bend={child:tail,weight:(_,y)=>ease(-.291,-1.144,y)};
  const profile=[[-1,.26,forest],[-.854,.037,0x128c40],[-.666,.209,forest],
    [-.522,.398,0x073245],[-.358,.147,0x135945],[-.127,.008,0x28b635],
    [.055,.104,0x139634],[.201,.366,forest],[.376,.174,0x077844],
    [.629,-.039,0x34ad28],[.744,.097,0x0a6237],[.866,.24,forest],[1,.12,clover]];
  const row=(t,c)=>profile.map(([x,tear,tint],i)=>{
    const k=t*t;
    const fold=[.029,.01,.102,-.072][i%4];
    return [x*(.438+.422*t)+.49*k,-1.476*t+tear*k*k,
      -.064-.292*t-.212*k+.21*x*x+fold,c||tint];
  });
  layer.cloth.patch(forest,[row(0),row(.312),row(.644),row(.842),row(.874,clover),
    row(.97,citron),row(1,forest)],{flat:true});
  rig.before.push(q=>{
    const breeze=Math.sin(q.time*3.78+.857*q.walk)*q.motion*(1-q.down);
    yoke.rotation.set(.186+.26*q.step+.151*q.spell+.054*breeze,-.088+.131*q.walk,
      .073*breeze+.066*q.hurt);
    const swing=field?.137*q.step*Math.cos(TAU*q.phase):0;
    tail.rotation.set(.087+.355*q.step+.201*q.surge+.117*breeze,
      .211*q.walk+.146*breeze+swing,.101*q.walk+.151*breeze);
  });
  return yoke;
}

const sprig=0xa2e212;
// The broken green ribbon is the piece of Fen's uniform that makes
// it through the grate. Two strips attached to his left wrist flutter
// at different frequencies as the bow is drawn and released.
export function ribbon(rig,dungeon,field=false) {
  rig.paint(rig.left.fore).cloth.stack(sprig,[[-.4,.106],[-.363,.119],[-.334,.108]],10,
    {warp(p,a,i){p[1]+=.018*Math.cos(a+i*2);p[3]=shade(sprig,1+.27*Math.sin(4*a));}});
  for (const s of sides) {
    const root=fabricJoint(rig.left.hand,'green-ribbon',.089,.027,-.046);
    const tip=fabricJoint(root,'ribbon-tip',.52,-.139,-.26);
    const cloth=rig.paint(root);
    cloth.bend={child:tip,weight:x=>ease(.29,.91,x)};
    cloth.cloth.patch(clover,Array.from({length:14},(_,i)=>{
      const k=i/13,f=.069*Math.sin(10*k+s);
      const x=k*(1.271+s*.193), z=-k*(.779-.25*s)+.774*f;
      const y=f-.26*k+.201*s*k;
      return [[x,y,z,.51<k?0x5bac00:0x71b719],[x,y+.069,z+.121,sprig],
        [x+(i===13?.168:0),y+.159,z+.154,0xe9ff39]];
    }));
    // Stay fixed to the wrist, but let the wind carry both strips past
    // the left edge of the mantle even when the bow grip turns.
    rig.after.push(q=>{
      const beat=q.motion*(1-q.down)*Math.cos(q.time*5.9+2*s);
      root.quaternion.copy(root.parent.quaternion).invert();
      // In the press of the siege the ribbon streams closer to his
      // shoulder. It unfurls to its full width in the prison draught.
      root.rotateY((dungeon?.028:.304)+.461*q.step-.243*q.draw);
      if(field)root.scale.set(.578,.818,.732);
      else root.scale.x=dungeon?1:.857+.116*q.step;
      root.rotateZ(.197*beat+.055*q.walk-.32*q.draw);
      tip.rotation.set(.34*beat,.19*q.walk,.377*beat+.197*q.loose);
    });
  }
}

export function fletching(rig,field=false) {
  const bag=joint(rig.body,'quiver',-.523,.286,-.529,.17,0,.431);
  if(field)bag.scale.setScalar(.843);
  const {cloth,metal}=rig.paint(bag);
  cloth.stack(0x63233b,[[-.63,.123],[-.557,.181],[.297,.196],[.471,.216],
    [.568,.249],[.577,.196],[.448,.179,undefined,0,0,0x101625]],9);
  for(const [y,r] of [[-.557,.19],[.329,.219],[.503,.263]]) {
    metal.stack(gold,[[y-.033,r*.947,undefined,0,0,amber],[y-.013,r],[y+.061,r],
      [y+.074,r*.923,undefined,0,0,light]],9,{caps:false});
  }
  for(const s of sides)metal.tube(gold,[[s*.13,.275,-.14,.018],[s*.051,.114,-.198,.024],
    [s*.116,-.016,-.159,.019],[0,-.229,-.186,.011]],5);
  rig.before.push(q=>{
    const slip=ease(.39,.81,q.down);
    bag.position.x=-.523-.184*slip;
    bag.position.z=-.529+.468*slip;
    bag.rotation.x=.17-.139*slip;
    bag.rotation.z=.419+.051*q.walk+.057*q.loose;
  });
  for(let i=0;i<4;i++) {
    const x=i%2?.091:-.091,z=i<2?-.083:.073;
    const pivot=joint(bag,'fletching_'+i,x,.441,z);
    const feather=rig.paint(pivot).cloth;
    const y=.726-(i%3)*.097;
    feather.stack(0x4d2032,[[0,.026],[y,.022,undefined,0,0,amber]],5);
    for (const s of sides) {
      const at=(x,h,z,c)=>[s*x,y+h,z,c];
      for(const k of [0,1,2]) {
        const t=-.109*k;
        feather.facet(gold,[k?at(0,t,0,amber):at(.007,.076,0,light),at(.103,t-.036,-.021,light),
          at(.097,t-.118,-.017,gold),at(.002,t-.196,.019,amber)],
          at(.033,t-.088,-.054,0xffcb14));
      }
    }
    rig.before.push(q=>{
      const sway=.067*q.step*Math.sin(TAU*q.phase+.22*i)+.053*q.hurt;
      pivot.rotation.set(1.286*z+sway,.22*(i-2),-x*1.31+.238*sway-.046*q.loose);
    });
  }
}
