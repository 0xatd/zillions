import * as THREE from 'three';
import { joint, sides, workshop } from './captains/sculpt.js';

// One moving surface per companion. Use the same articulated profiles as
// the captains but keep details large enough to read at half their height.
const gold=0xebaf55, bright=0xffecaf, iron=0x5c7892, silver=0xc8dede;
const leather=0x603621, ink=0x14172b, bone=0xfff2d5;
const flat={flat:true};

function boot(m){
  m.stack(ink,[[-.594,.144,.215,.058],[-.45,.143,.173,.059,0,leather],
    [-.226,.109,.103,0,0,leather],[-.214,.144,.145,0,0,iron],[.044,.126,.129]],6,flat);
}

function mantle(m,base,edge){
  const hem=(p,a,i)=>{ if(!i) p[1]-=.166*Math.cos(a*3); };
  m.stack(edge,[[.471,.466,.217,-.431],[.632,.45,.219,-.408,0,base],[1.118,.371,.126,-.21,0,base],
    [1.24,.237,.166,-.126,0,edge]],10,{warp:hem});
  m.facet(gold,[[0,.694,-.641],[.136,.946,-.476],[0,1.015,-.442],[-.136,.946,-.476]],[0,.89,-.562,bright]);
}

function face(m,glow){
  m.stack(ink,[[1.17,.197,.237,.045],[1.319,.293,.292,.065],[1.575,.264,.263,.026]],8);
  for(const s of sides) m.oval(glow,s*.115,1.385,.326,.069,.051,.049,5,3);
}

function guard(ctx,scout){
  const {body,base,edge,glow}=ctx;
  body.stack(edge,[[.356,.367,.273],[.599,.269,.224,0,0,base],[.752,.27,.238,0,0,edge],
    [1.07,.403,.277,0,0,iron],[1.24,.285,.219,0,0,silver]],7,flat);
  body.stack(leather,[[.686,.297,.268],[.759,.301,.259,0,0,gold]],7);
  mantle(body,base,scout?bone:edge);
  face(body,glow);
  if(scout){
    body.stack(base,[[1.106,.381,.315,-.066],[1.383,.372,.343,-.041,0,edge],
      [1.586,.394,.344,.022,0,bone],[1.724,.265,.291,-.04,0,bone],[1.841,.058,.092,-.356,0,gold]],8,flat);
    body.stack(base,[[1.123,.318,.34,.038],[1.312,.297,.355,.042,0,glow]],8);
  } else {
    body.stack(iron,[[1.455,.357,.383,.027],[1.503,.379,.381,.023,0,silver],
      [1.644,.282,.297,.009,0,silver],[1.741,.091,.114,0,0,gold]],8,flat);
    body.tube(base,[[0,1.617,.11,.081],[0,1.839,-.039,.119,.112,glow],
      [0,1.83,-.256,.086,.104,base],[0,1.62,-.463,.053,.04,edge]],6,flat);
  }
  for(const side of sides){
    const right=side>0;
    const hand=right?ctx.right:ctx.left;
    const z=right ? .345:.246;
    hand.tube(ink,[[0,0,0,.101],[side*.056,-.251,.034,.123],[0,-.287,z,.121,.123,leather]],6);
    hand.stack(gold,[[-.138,.189,.183],[-.018,.209,.20,0,0,base],[.109,.128,.135,0,0,scout?bone:silver]],6,flat);
    if(!right){
      hand.stack(gold,[[-.593,.049,.059,z+.04],[-.313,.255,.127,z+.087,0,base],[-.111,.261,.128,z+.083,0,edge],
        [-.079,.267,.133,z+.08,0,bright]],6,flat);
      hand.stack(gold,[[-.468,.009,.047,z+.191],[-.226,.073,.053,z+.196],[-.115,.009,.047,z+.19]],4);
    } else {
      hand.tube(leather,[[0,-.627,z-.169,.054],[0,.087,z+.203,.062,.062,gold]],5);
      hand.tube(gold,[[0,.045,z+.175,.059],[0,.178,z+.232,.147,.137,glow],
        [0,.515,z+.373,.012,.01,bright]],5,flat);
      if(scout)for(const s of sides)hand.tube(gold,[[s*.029,.05,z+.198,.041],
        [s*.167,.216,z+.251,.053],[s*.137,.418,z+.322,.004,.004,bone]],4);
    }
  }
}

// Tiger's echo is hollow beneath a bent hat. Aaron's sentinel carries his
// wing motif and a bright central eye. Both keep team cuffs and a long hem.
function spirit(ctx,echo) {
  const {body,base,edge,glow}=ctx;
  const shell=echo?0x7048b6:bone, mist=echo?0xc299ff:0xbefaff;
  body.stack(base,[[.117,.016,.019,-.173,0,glow],[.536,.269,.222,-.052,0,edge],
    [.998,.356,.239,.012,0,base],[1.192,.282,.183,.003,0,shell]],8,flat);
  body.stack(gold,[[.784,.296,.256],[.844,.328,.281,.003,0,bright]],8);
  body.stack(edge,[[.895,.016,.036,.257],[1.098,.192,.061,.24,0,glow],[1.307,.018,.034,.251,0,bright]],6);
  if(echo) {
    face(body,mist);
    // Lift the front of the brim, keeping the echo's eyes visible from
    // the overhead field camera while preserving the silhouette at rear.
    body.stack(0x3f2567,[[1.468,.644,.569,.034],[1.538,.648,.562,.043,0,bright],
      [1.572,.448,.417,.017,0,shell],[1.658,.334,.332,0,0,gold],
      [1.777,.289,.301,0,0,shell],[1.961,.226,.201,-.059,-.207,shell],
      [2.01,.096,.113,-.062,-.533,0x51317e],[1.846,.017,.027,-.083,-.689,mist]],9,{
      warp(p,angle,i){
        const front=Math.max(0,Math.cos(angle));
        if(i<3){p[1]+=.143*front; p[2]-=.185*front;}
      }
    });
    for(const s of sides)body.stack(shell,[[.466,.02,.038,-.193,s*.428,mist],[.949,.209,.195,-.129,s*.271],
      [1.24,.178,.21,-.059,s*.195,0xae8de5]],6,flat);
  } else {
    body.stack(gold,[[1.244,.153,.156],[1.414,.324,.302,0,0,iron],[1.654,.329,.323,0,0,silver],
      [1.864,.146,.144,0,0,bone],[1.926,.022,.026,0,0,gold]],7,flat);
    body.oval(iron,0,1.546,.278,.179,.167,.112,7,4);
    body.oval(mist,0,1.559,.349,.106,.119,.097,7,4);
    body.stack(gold,[[1.892,.391,.313],[1.951,.443,.345,0,0,bright],
      [1.977,.401,.327,0,0,bone]],12,{caps:false});
  }
  for(const s of sides) {
    const m=s>0?ctx.right:ctx.left;
    if(echo) {
      m.tube(shell,[[0,0,0,.161],[s*.133,-.217,.069,.191,.167,edge],
        [s*.167,-.169,.298,.214,.182,gold]],6,flat);
      m.oval(mist,s*.167,-.119,.367,.11,.12,.117,6,3);
    } else {
      for(let i=0;i<4;i++) {
        const d=.72-.072*i;
        const h=.962-.251*i;
        m.tube(iron,[[0,.05,-.092,.135],[s*.379,h*.344,-.151,.128,.142,silver],
          [s*d*.84,h*.664,-.269,.123,.116,bone],[s*d,h,-.427,.005,.005,bright]],6,flat);
      }
      m.stack(base,[[-.238,.062,.061,.074],[0,.171,.164],[.089,.143,.134,0,0,gold]],6);
    }
  }
}

export function companyUnit(key,foe){
  const node=new THREE.Group();
  const scout=key==='ranger', echo=key==='tiger_clone', angel=key==='aaron_spirit';
  const floats=angel||echo;
  const {paint,bind}=workshop(node);
  const limbs={};
  const add=(name,x,y)=>{
    const part=limbs[name]=joint(node,name,x,y,0);
    return paint(part).cloth;
  };
  const base=foe?0xd33047:0x008887, edge=foe?0x641b3e:0x11375a, glow=foe?0xff9276:0x62fadd;
  const ctx={body:paint(node).cloth,base,edge,glow,left:add('armL',-.36,1.109),right:add('armR',.36,1.109)};
  if(floats)spirit(ctx,echo);
  else{
    guard(ctx,scout);
    boot(add('legL',-.161,.593));
    boot(add('legR',.161,.593));
  }
  node.scale.setScalar(floats ? .789:scout ? .678:.653);
  const update=bind();
  function animate(t,stride,attack,reduced){
    const {armL,armR,legL,legR}=limbs;
    const motion=reduced ? .24:1;
    if(floats){
      const lift=Math.sin(t*3.4)*motion;
      node.position.y=.096+lift*.076;
      armL.rotation.z=-(armR.rotation.z=angel?-.22+lift*.239+attack*.45:.152*lift);
      armL.rotation.x=armR.rotation.x=angel ? .377*lift-attack*.31:-.151*lift-attack*.918;
    } else {
      legL.rotation.x=stride*motion;
      legR.rotation.x=-legL.rotation.x;
      armL.rotation.x=-stride*.48*motion-attack*.252;
      armR.rotation.x=stride*.559*motion+attack*.681;
      armR.rotation.y=-attack*.145;
    }
    update();
  }
  animate(0,0,0,false);
  return {node,limbs,kind:'briarford',animate};
}
