import * as THREE from 'three';
import { joint, mix, shade, sides } from './sculpt.js';
import { figure, ease, guide, reach } from './rig.js';
import { face, hood, lock, bark } from './faces.js';
import { cloak, boots, gloves, sleeves, tunic, gem, boot, ink, ivory, leather, brass, gold, sun } from './tailor.js';

const spruce = 0x0a4334, fern = 0x145936, pine = 0x102f2f, chartreuse = 0xbcdd58;

export function quiver({ body, paint, before }, wood, trim, fletch) {
  const holder = joint(body,'quiver',-.386,.244,-.361,.17,0,.422);
  before.push(({down})=>{
    const slip=ease(.39,.81,down);
    holder.position.x=-.386-.181*slip;
    holder.position.z=-.361+.202*slip;
    holder.rotation.x=.17-.139*slip;
  });
  const {cloth,metal}=paint(holder);
  cloth.stack(wood,[
    [-.445,.098],[-.386,.122],[-.31,.127],[.283,.148],[.321,.17],[.403,.173],
    [.414,.149,undefined,0,0,trim],[.38,.131,undefined,0,0,ink],
    [.355,.129,undefined,0,0,ink],
  ],9);
  for(const y of [-.369,.236,.391]) {
    const w=y<0?.127:y<.38?.154:.178;
    metal.stack(trim,[[y-.026,w],[y,w+.008],[y+.024,w,undefined,0,0,shade(trim,1.28)]],9,{caps:false});
  }
  for(let i=0;i<4;i++) {
    const x=(i%2-.5)*.113, z=i>1?.053:-.073;
    const y=.864-(i%3)*.087;
    const arrow=joint(holder,'fletching_'+i,x,.4,z,z*1.3,0,-x*1.6);
    const {cloth}=paint(arrow);
    before.push(q=>{
      const sway=.062*q.step*Math.sin(2*Math.PI*q.phase+.23*i)+.053*q.hurt;
      arrow.rotation.x=z*1.3+sway;
      arrow.rotation.z=-x*1.6+.231*sway-.034*q.loose;
    });
    const a=y-.4;
    cloth.stack(ivory,[[0,.018],[a,.018]],5);
    for(const s of sides) {
      cloth.patch(fletch,[
        [[0,a-.211,0],[s*.058,a-.125,0]],
        [[0,a-.04,0],[s*.061,a,0,ivory]],
      ]);
      cloth.patch(fletch,[
        [[0,a-.211,0],[0,a-.125,.056*s]],
        [[0,a-.04,0],[0,a,.059*s,ivory]],
      ]);
    }
  }
  return holder;
}

export function longbow(rig, stave, trim, edge, jewel, { branch, draw, string=0xffdc86 }={}) {
  const {paint, left, right, after}=rig;
  left.rest={x:0,y:1.381,z:-1.571,width:.846,height:.148};
  const bow=joint(left.hand,'weapon');
  paint(bow).cloth.stack(boot,[[-.142,.052],[.142,.052]],7);
  const limbs=sides.map(s=>{
    const name=s>0?'top':'base';
    const limb=joint(bow,'bow_'+name);
    const tip=joint(limb,'tip_'+name,0,s*.828,-.284);
    const {cloth,metal,light}=paint(limb);
    metal.stack(trim,[[s*.087,.054],[s*.123,.077],[s*.174,.055]],7);
    const curve=[
      [0,s*.138,0,.054,.052,trim],
      [0,s*.222,.066,.065,.08],
      [0,s*.381,.061,.044,.062],
      [0,s*.564,-.012,.042,.056],
      [0,s*.736,-.206,.029,.044],
      [0,s*.828,-.284,.026,.032,trim],
      [0,s*.921,-.258,.011,.01,edge],
    ];
    cloth.tube(stave,curve,7);
    metal.tube(edge,curve.map(([x,y,z,,d],i)=>[x,y,z+d*.96,i<3?.028:.015]),5);
    if (branch) branch({cloth,metal,light},s);
    else for(const flank of sides) {
      metal.tube(trim,[
        [flank*.032,s*.156,.038,.018],
        [flank*.058,s*.24,.087,.046,.03],
        [flank*.084,s*.353,.124,.027,.019],
        [flank*.068,s*.461,.099,.004,.004,edge],
      ],5);
    }
    light.tube(jewel,[[0,s*.141,.057,.019],[0,s*.236,.153,.029],
      [0,s*.294,.147,.008]],5);
    return {s,limb,tip};
  });
  joint(bow,'socket_muzzle',0,.082,.137);
  joint(right.hand,'socket_ability',0,.053,.108);

  // Two independently tensioned halves meet at the drawing fingers.
  // These pivots use the same space as the solved grips.
  const strings = sides.map(s=>{
    const line = joint(rig.node,'bowstring_'+(s>0?'top':'base'));
    paint(line).light.stack(string,[[0,.009],[1,.009]],4);
    return line;
  });
  const bolt=joint(rig.node,'nocked_arrow');
  const shaft=paint(bolt);
  shaft.cloth.tube(ivory,[[0,0,0,.018],[0,0,.802,.013]],5);
  shaft.light.tube(jewel,[[0,0,.702,.034],[0,0,.77,.061],[0,0,.914,.003]],4);
  for(const s of sides){
    shaft.cloth.facet(edge,[[0,0,.043],[s*.048,0,.021],[s*.042,0,.129],[0,0,.183]],[s*.024,.012,.113,ivory]);
    shaft.cloth.facet(jewel,[[0,0,.043],[0,s*.048,.021],[0,s*.042,.129],[0,0,.183]],[.012,s*.024,.113,ivory]);
  }
  const nock = new THREE.Vector3(), stop = new THREE.Vector3(), v = new THREE.Vector3();
  const axis = new THREE.Vector3(0,1,0), forward = new THREE.Vector3(0,0,1);
  function slackPoint(hand) {
    return nock.set(0,.073,-.284).applyQuaternion(hand.quaternion).add(hand.position);
  }
  const loading=q=>q.cast ? ease(.482,.662,q.cast) : 1;
  rig.before.push(q=>{
    const tension=draw(q);
    // A dropping spell charge means the fingers have already let go.
    // A second catch here would yank the wrist forward during release.
    const catchString=q.cast ? ease(.681,.76,q.cast) : 1;
    const capture=ease(.012,.411,tension)*ease(.872,.411,tension)*(1-q.down)*catchString;
    right.hand.position.lerp(slackPoint(left.hand),capture);
  });
  after.push(q=>{
    const {hand} = left;
    const tension=draw(q);
    const hold=loading(q)*(1-q.down);
    const caught=ease(.186,.318,tension)*hold;
    const pulse=ease(.52,.99,q.recovery)*Math.sin(22.7*(1-q.recovery));
    const flex=.068*ease(.328,.91,tension)*hold-.019*pulse;
    slackPoint(hand).lerp(right.hand.position,caught);
    nock.z+=.027*pulse;
    for(const {limb,s} of limbs)limb.rotation.x=-s*flex;
    const size=Math.max(.0001,ease(.347,.589,tension)*hold);
    bolt.scale.set(size,size,Math.min(1,3*size));
    attach(hand);
  });
  rig.afterBlend.push(()=>{
    // During a fall, use the retained draw and the blended limb tips.
    // Interpolating each half separately would leave gaps at both tips.
    nock.copy(strings[0].position);
    attach(left.hand);
  });
  function attach(hand){
    for (let i=0;i<2;i++) {
      const {limb,tip}=limbs[i];
      const wire=strings[i];
      stop.copy(tip.position).applyQuaternion(limb.quaternion).applyQuaternion(hand.quaternion).add(hand.position);
      wire.position.copy(nock);
      v.subVectors(stop,nock);
      wire.scale.y=v.length();
      wire.quaternion.setFromUnitVectors(axis,v.normalize());
    }
    stop.set(0,.079,.095).applyQuaternion(hand.quaternion).add(hand.position);
    bolt.position.copy(nock);
    bolt.quaternion.setFromUnitVectors(forward,v.subVectors(stop,nock).normalize());
  }
  return bow;
}

function laurel({ metal, light },point) {
  for(const s of sides) {
    const branch = (u,t,w)=>[...point(u*s,t,.02),w];
    metal.tube(gold,[branch(0,.74,.013),branch(.24,.65,.017),branch(.411,.465,.017),branch(.36,.239,.005)],5);
    for(let i=0;i<4;i++) {
      const t=.65-.102*i, u=.214+.171*Math.sin(i*.72);
      metal.tube(gold,[branch(u,t,.007),branch(u+.13,t-.047,.042),branch(u+.23,t-.128,.002)],4);
      metal.tube(sun,[branch(u,t,.006),branch(u-.096,t-.038,.038),branch(u-.137,t-.114,.003)],4);
    }
  }
  const [x,y,z]=point(0,.521,.039);
  gem(metal,gold,x,y,z,.111,.182,.035);
  gem(light,0xffe886,x,y,z-.031,.067,.119,.028);
}

// Sew the gilt branches to the triangular hood, including its crest
// and the back visible from the field. Interpolate on the existing
// triangle, so a stitch doesn't float between a pair of angled panels.
function briarStitch({metal},folds) {
  function sewn(u,v,height=.009) {
    const i=Math.floor(v),j=Math.floor(u+6);
    const x=u+6-j, t=v-i;
    const a=folds[i][j], b=folds[i][j+1], c=folds[i+1][j], d=folds[i+1][j+1];
    const local=p=>new THREE.Vector3().fromArray(p);
    const top=x+t>1;
    const start=local(top?d:a);
    const dx=local(top?c:b).sub(start);
    const dz=local(top?b:c).sub(start);
    const out=dz.clone().cross(dx).normalize();
    return start.addScaledVector(dx,top?1-x:x).addScaledVector(dz,top?1-t:t)
      .addScaledVector(out,height).toArray();
  }
  for(const s of sides) {
    const at=(u,v,w,h=.009)=>[...sewn(s*u,v,h),w];
    const sprig=(x,y,dx,dy,w)=>{
      const p=(t,side,h,c=gold)=>[
        ...sewn(s*(x+t*dx-side*w*dy*6),y+t*dy+side*w*dx*7,h),c,
      ];
      metal.facet(gold,[p(0,0,.007),p(.36,-1,.009),p(.72,-.78,.007),p(1,0,.009),
        p(.66,.71,.007),p(.34,1,.009,brass)],p(.481,0,.028,sun));
    };
    metal.tube(gold,[0,.5,1,1.5,2,2.5,3,3.5,4].map(u=>at(u,5.91+.19*Math.sin(5*u),.008)),4);
    for(let i=0;i<6;i++){
      const u=.123+i*.546;
      const v=5.93+.19*Math.sin(5*u);
      sprig(u,v,.42,i%2 ? .617 : -.71,.027);
      sprig(u,v,.36,i%2 ? -.63 : .57,.018);
    }
    metal.tube(gold,[at(0,1,.006),at(.57,1.57,.013),at(.87,2.16,.016),
      at(.71,2.72,.013),at(.247,3.2,.003)],4);
    for(let i=0;i<4;i++){
      const v=1.29+i*.416;
      const u=.81*Math.sin((v-.97)*1.273);
      sprig(u,v,.74,.47,.039);
      sprig(u,v,-.329,.38,.025);
    }
    metal.tube(gold,[at(0,1.268,.005),at(.287,1.921,.016),at(0,2.576,.007)],4);
  }
}

function scoutHood(rig) {
  const {head,paint,before}=rig;
  face(rig,{skin:0xd58c5e,iris:0x86b843,square:.72,brow:0x321e21,
    arch:.156,ears:false,age:.57,lash:.912,masked:true});
  const hair=paint(head).cloth;
  for(const s of sides) {
    // Tapered ears fit inside the lining of the cowl.
    hair.tube(0xcf8252,[[s*.214,-.031,.078,.042,.039],
      [s*.257,.003,.117,.052,.024],[s*.314,.062,.154,.006,.009]],5,{axis:[0,1,0]});
    hair.tube(0x9c513b,[[s*.233,-.018,.128,.024,.016],
      [s*.258,.003,.144,.023,.01],[s*.297,.051,.16,.006,.004]],4,{axis:[0,1,0]});
    lock(hair,0x3b211e,[[s*.071,.209,.113,.062],[s*.123,.159,.164,.065],
      [s*.19,.127,.172,.047],[s*.221,.067,.122,.063],
      [s*.222,-.052,.09,.051],[s*.207,-.149,.044,.017]]);
    lock(hair,0x251c24,[[s*.133,.203,.139,.081],[s*.179,.16,.194,.057],
      [s*.202,.11,.196,.041],[s*.247,.054,.175,.023],[s*.291,.079,.088,.003]]);
    const strand=joint(head,'temple_'+(s>0?'l':'r'),s*.167,.129,.145);
    const locks=paint(strand).cloth;
    lock(locks,0x44251d,[[0,0,.002,.041],[s*.029,-.056,.03,.031],[s*.035,-.118,.04,.019],
      [s*.011,-.17,.057,.009],[s*.022,-.23,.063,.002]]);
    lock(locks,0x321e21,[[s*.037,-.021,.021,.052],[s*.067,-.089,-.013,.032],
      [s*.04,-.142,.026,.019],[s*.054,-.205,.034,.003]]);
    before.push(q=>{
      strand.rotation.x=.076*q.breath+.134*q.step-.16*q.loose;
      strand.rotation.z=s*(.073*q.breath+.143*q.hurt);
    });
  }
  lock(hair,0x36201b,[[.135,.206,.105,.057],[.097,.213,.201,.067],
    [.004,.212,.225,.056],[-.076,.173,.247,.048],[-.136,.097,.222,.031],
    [-.191,.079,.196,.016],[-.241,.08,.145,.003]]);
  lock(hair,0x211a1a,[[.123,.203,.023,.061],[.106,.218,.11,.051],
    [.009,.193,.216,.049],[-.041,.137,.243,.039],[-.031,.078,.247,.023],
    [-.058,.007,.254,.009],[-.091,-.026,.251,.002]]);
  lock(hair,0x4d3027,[[.073,.204,.188,.043],[.123,.158,.227,.033],
    [.166,.11,.221,.019],[.204,.079,.193,.009],[.222,.052,.151,.002]]);
  hood(rig,{fabric:fern,lining:pine,rim:gold,point:.034,width:1.037,embroidery:briarStitch});
  // Staggered folds gather around the nose, leaving the eyes clear.
  hair.stack(spruce,[
    [-.331,.21,.19,.049,0,shade(spruce,.58)],[-.239,.272,.246,.047],
    [-.202,.263,.238,.063,0,fern],[-.185,.261,.217,.053],
    [-.138,.26,.234,.057,0,shade(fern,1.31)],[-.117,.251,.211,.051],
    [-.089,.256,.237,.056],[-.071,.246,.246,.051,0,shade(fern,1.15)],
    [-.067,.231,.22,.044],
  ],14,{warp(p,a,i){
    const front=Math.max(0,Math.cos(a));
    p[1]+=(i<4?-.028:-.011)*front+.014*Math.sin(a)+.036*front**9;
    if(i===4||i===5)p[1]+=.047*Math.sin(a);
    p[2]+=.018*front**9;
  }});
}

// The scout greets the last wagon with an open hand. The bow clears
// the face first, then the salute travels out from the edge of the hood.
function scoutSalute({body,head,pelvis,left,right}, {triumph:t,breath}) {
  const nod=ease(0,.21,t)*ease(.53,.21,t);
  const lift=ease(.081,.497,t);
  const wave=ease(.493,.836,t);
  const rest=ease(.721,1,t);
  pelvis.position.y-=.049*nod;
  body.position.y=pelvis.position.y;
  body.rotation.x+=.121*nod-.064*wave;
  body.rotation.y+=.187*lift-.141*wave;
  head.rotation.x+=.181*nod-.036*wave;
  head.rotation.y-=.231*lift-.18*rest;
  guide(left.hand,ease(0,.493,t),.548,.996+.322*lift-.114*rest+.018*breath,.381,
    .104-.223*lift,.379,-.631+.416*lift);
  guide(right.hand,lift,-.327-.371*wave,1.832+.107*wave-.068*rest+.014*breath,
    .29-.102*wave,-.256-1.096*wave,1.018-1.496*wave,-.778-.597*wave);
}

function stagger({body,head,pelvis,left,right},down) {
  const catchStep=ease(.035,.277,down)*ease(.653,.297,down);
  pelvis.position.x-=.106*catchStep;
  body.position.x=pelvis.position.x;
  body.rotation.z+=.183*catchStep;
  body.rotation.y-=.473*catchStep;
  body.rotation.x+=.219*catchStep;
  head.rotation.x+=.168*catchStep;
  head.rotation.y+=.231*catchStep;
  left.foot.position.z+=.148*catchStep;
  guide(right.hand,catchStep,-.18,.955,.368,-.295,.291,.211);
  guide(left.hand,catchStep,.657,.786,.485,-.286,.971,-1.139);
}

export function ranger(foe) {
  const rig=figure('sniper',foe,{ upper:.401, fore:.394 });
  rig.collapse=stagger;
  const {paint,body,head,pelvis,left,right,livery,before}=rig;
  boots(rig,{trousers:0x293448,upper:leather,toe:0x603834,cuff:0xd4963a,shin:bark});
  sleeves(rig,{shirt:pine,bracer:0x98532f,trim:gold});
  gloves(rig,{palm:boot,fingers:0x955439,release:(q,s)=> {
    if (s>0) return 0;
    const loose=ease(.99,.762,q.recovery)*ease(.13,.703,q.recovery)*(1-q.draw);
    return Math.max(loose,ease(.185,.461,q.triumph),q.spell*(q.skill==='windstep'?1:ease(.59,.398,q.cast)));
  }});
  tunic(rig,{shirt:0x754228,hem:spruce,sash:0x472734,edge:gold});
  const mantle=cloak(rig,{fabric:fern,border:gold,ornament:laurel,length:1.086});
  scoutHood(rig);
  const coat=paint(body);
  coat.cloth.stack(fern,[
    [.374,.286,.238,.011,0,livery.lining],[.429,.348,.268,.008],
    [.506,.407,.284,0,0,shade(fern,1.27)],[.55,.403,.275,0,0,brass],
    [.581,.374,.251,0,0,shade(fern,1.11)],[.665,.31,.204,0,0,spruce],
  ],12,{warp(p,a,i) {p[1]-=(i<4?.102:.027)*Math.cos(a)**4;}});
  for(const s of sides) {
    coat.metal.tube(gold,[[s*.126,.405,.266,.008],[s*.212,.47,.243,.013],
      [s*.301,.516,.189,.015],[s*.371,.548,.105,.008]],4);
    for(let i=0; i<3; i++){
      const x=.125+i*.077, y=.401+i*.05, z=.267-i*.041;
      coat.metal.tube(gold,[[s*x,y,z,.004],[s*(x+.016),y+.048,z,.027],
        [s*(x+.026),y+.093,z-.017,.002]],4);
      coat.metal.tube(gold,[[s*x,y,z,.004],[s*(x+.067),y+.002,z-.014,.024],
        [s*(x+.111),y+.021,z-.043,.002]],4);
    }
  }
  coat.cloth.tube(boot,[[-.302,.478,.132,.058,.029],[-.158,.343,.239,.061,.024],
    [.063,.181,.221,.066,.025],[.236,.02,.139,.071,.03]],6,{axis:[1,1,0]});
  gem(coat.metal,gold,-.063,.283,.285,.086,.121,.038);
  gem(coat.light,livery.gem,-.063,.283,.318,.048,.071,.02);
  for(const {arm,s} of rig.pair) {
    const pad=paint(arm);
    pad.cloth.stack(spruce,[
      [-.203,.129],[-.169,.167,undefined,0,0,gold],[-.141,.173],
      [-.039,.197,undefined,0,0,livery.flag],[.056,.166],[.122,.105],
    ],8,{warp(p,a) {p[1]+=s*.042*Math.sin(a);}});
    pad.metal.tube(gold,[[s*.14,.021,.083,.014],[s*.203,-.005,.023,.023],
      [s*.166,-.102,.044,.012]],5);
  }
  const casework=paint(quiver(rig,0x8d472c,gold,chartreuse));
  for(const s of sides) {
    const at=(u,y,w)=>[s*.139*Math.sin(u),y,-.139*Math.cos(u),w];
    casework.metal.tube(brass,[at(0,-.286,.009),at(.511,-.117,.018),
      at(.91,.044,.017),at(1.39,.152,.009)],4);
    casework.metal.tube(gold,[at(0,-.213,.004),at(.348,-.086,.012),
      at(.821,.097,.014),at(1.24,.212,.007)],4);
  }
  gem(casework.metal,gold,0,.047,-.148,.063,.126,.024,5);
  gem(casework.cloth,fern,0,.047,-.16,.037,.074,.021,4);
  // Join the diagonal baldric over the shoulder and through the rear
  // collar, then loop the quiver heel to the belt.
  const strap=[[-.28,.46,.146,.062,.03],[-.29,.543,.047,.072,.034],
    [-.336,.567,-.063,.062,.031],[-.391,.487,-.198,.068,.033],
    [-.462,.442,-.291,.062,.027]];
  coat.cloth.tube(boot,strap,6);
  coat.metal.tube(brass,strap.map(([x,y,z])=>[x-.051,y+.011,z,.011]),4);
  const loop=joint(body,'case_loop',-.14,.03,-.132);
  paint(loop).cloth.tube(boot,[[0,0,0,.057],[-.068,-.011,-.151,.069],
    [-.12,-.026,-.272,.071]],6);
  before.push(q=>loop.rotation.y=.926*ease(.39,.81,q.down));
  for(const {fore,s} of rig.pair) {
    const {metal}=paint(fore);
    metal.facet(brass,[[s*.123,-.097,.002],[s*.097,-.187,.068],
      [s*.096,-.343,.01],[s*.102,-.19,-.073]],[s*.144,-.196,0,gold]);
    for(const side of sides){
      metal.tube(gold,[[s*.131,-.126,.011*side,.009],
        [s*.139,-.172,.033*side,.019],[s*.123,-.226,.017*side,.008]],4);
    }
  }
  const drawArrow=q=>Math.max(q.draw,q.channel,
    q.skill==='windstep' ? 0 : q.spell*ease(.443,.705,q.cast));
  before.push(q=>{
    const {draw,hold,spell,breath,step,walk,skill,channel}=q;
    const leap=skill==='windstep'?spell:0;
    const spring=leap?q.surge:0;
    const rain=spell-leap;
    const aim=Math.min(1,draw+hold+channel+rain);
    const rise=Math.sin(Math.PI*aim);
    const plant=q.weight*ease(0,.443,q.charge)*ease(.961,.443,q.charge);
    const flinch=q.hurt*(1-aim)*(1-leap);
    const stride=step*Math.cos(2*Math.PI*q.phase-.17)*(1-leap);
    // Keep the string hand moving back past the cheek after release.
    // An interrupted draw never plays either part of this gesture.
    const snap=q.weight*ease(.989,.73,q.recovery)*ease(.289,.731,q.recovery);
    const trail=q.weight*ease(.774,.432,q.recovery)*ease(.045,.432,q.recovery);
    const kick=Math.max(snap,rain*ease(.604,.332,q.cast));
    // Let the feet keep running while the shoulders settle around
    // a steady sight line. The eye follows the same line as the nock.
    body.position.x*=1-.78*aim;
    body.position.x-=.076*plant+.052*flinch-.045*kick;
    body.rotation.x+=.221*q.hurt*(aim+leap+.39*rise)-.188*step*aim+.131*flinch;
    body.rotation.y*=1-.81*aim;
    body.rotation.z*=1-.86*aim-.691*leap-.366*rise;
    head.rotation.x+=.128*step*aim-.139*q.hurt*(aim+leap)+.101*flinch;
    head.rotation.y*=1-.92*aim;
    head.rotation.z*=1-.78*aim;
    body.rotation.y-=.317+.544*aim+.451*leap+.184*kick+.135*trail;
    body.rotation.x+=.034-.046*aim-.073*kick+.225*leap-.063*rain;
    body.rotation.z+=.063*kick-.152*plant+(.084-.037*step)*flinch;
    body.position.y-=.047*aim+.103*plant+.086*flinch+.124*leap-.221*spring-.029*rain;
    body.position.z-=.053*aim+.046*plant-.036*rain;
    pelvis.position.lerp(body.position,1-step);
    pelvis.position.y=body.position.y;
    pelvis.rotation.y-=(.201*aim+.112*plant)*(1-step);
    head.rotation.y-=body.rotation.y*.839;
    head.rotation.x-=.112-.131*aim+.273*rain+.106*leap;
    head.rotation.y+=.126*aim;
    mantle.rotation.y+=.17*plant-.257*kick;
    mantle.rotation.x+=(.22*plant+.316*trail)*(1-step)-step*(.153*aim+.082*flinch);
    mantle.rotation.z-=.125*plant+.191*trail;
    // Windstep tucks the trailing heel and lifts the hem. Bring both
    // soles back to their contact curves before the stride resumes.
    if(spring) {
      right.foot.position.y+=.187*spring;
      right.foot.position.z-=.136*spring;
      right.foot.rotation.x+=.227*spring;
      left.foot.position.y+=.147*spring;
      left.foot.position.z+=.082*spring;
      mantle.rotation.x+=.231*spring;
    }
    left.elbow.set(.514+.19*leap,-.941+.21*leap,-.327-.454*leap);
    right.elbow.set(-1.062,-.526+.481*aim,-.159);
    reach(left.hand,
      mix(.417+.036*step,-.168,aim)-.137*rise+.151*leap+.047*flinch,
      mix(1.087+.028*breath-.083*walk-.053*stride,1.47,aim)+(.276-.039*step)*rain+.061*kick-.184*leap+.23*spring-.073*flinch,
      mix(.46+.03*step-.076*stride,.784,aim)+.044*rise-.037*kick-.149*rain-.187*leap-.074*flinch,
      .074-.145*walk*(1-aim)-.153*aim-.208*rain-.322*leap-.143*kick+.118*trail,
      .662-.636*aim+.294*leap+.137*trail,
      -.633+.251*aim+(.117*walk-.212*step)*(1-aim)-.624*leap-.291*flinch-.107*kick-.211*trail);
    reach(right.hand,
      mix(-.198+.024*walk,-.138,aim)+.108*rise-.143*kick-.176*trail-.212*leap+.055*flinch,
      mix(1.051+.129*stride+.051*walk,1.551,aim)+.057*rain+.034*kick+.051*trail+.048*leap+.168*spring+.179*flinch,
      mix(.416-.099*step+.147*stride,.327,aim)-.202*kick-.251*trail+.074*rise+.044*leap-.083*flinch,
      -.271-.128*walk*(1-aim)+.208*kick,.35+.173*aim-.278*kick-.284*trail,
      .034+.221*aim-.176*leap-.224*trail);
    if(q.triumph) scoutSalute(rig,q);
  });
  longbow(rig,0xa66326,gold,0xffdc70,chartreuse,{draw:drawArrow});
  return rig.finish();
}
