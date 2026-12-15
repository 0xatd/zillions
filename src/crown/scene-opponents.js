import { captains } from '../captains/roster.js';
import { sides, TAU, shade } from '../captains/sculpt.js';
import { Stonework, facing, brass, gold, iron, sun, granite } from '../briarford-heraldry.js';
import { bronzeBell } from './scene-landmarks.js';

// These adornments live on the same animated head and arm joints as the
// underlying rig. A turn, flinch or cast carries the whole costume with it.
const black=0x151528, jade=0x19b299, brassLight=shade(gold,1.52);

function owl(rig) {
  const a=new Stonework();
  a.drum(0,0,[[-.139,.284,brass],[.078,.362,brass],[.235,.362,gold],[.397,.243,brass],[.443,.084,sun]],12);
  for(const s of sides) {
    const x=s*.184;
    a.tube(brass,[[x,.059,.176,.191],[x,.07,.328,.209],[x,.074,.403,.157,.157,gold],
      [x,.076,.419,.143,.143,black],[x,.074,.428,.088,.088,black],[x,.077,.437,.051,.067,brassLight]],10);
    a.facet(gold,[[s*.03,.193,.372],[s*.286,.088,.32],[s*.563,.443,.136],[s*.29,.347,.141]],
      [s*.359,.269,.317,brass]);
    a.tube(brass,[[s*.244,-.044,.251,.123],[s*.232,-.219,.204,.09],[s*.203,-.278,.141,.01]],5);
  }
  a.facet(brassLight,[[-.085,.09,.362],[.085,.09,.362],[0,-.222,.407]],[0,-.066,.548,gold]);
  rig.node.getObjectByName('head').add(a.finish('owl-visor'));

  const shield=new Stonework();
  shield.tube(iron,[[0,0,-.062,.423],[0,0,.02,.446,.446,gold],[0,0,.046,.382,.382,0x11576e],
    [0,0,.133,.236,.236,0x164e5b],[0,0,.137,.01]],12);
  // The old turtle mark and a scrap of green ribbon under its strap.
  for(let i=0;i<5;i++) {
    const t=i===0 ? 0 : Math.PI*(i*.5+.25);
    const x=.174*Math.sin(t),y=.226*Math.cos(t);
    shield.tube(sun,[[x,y,.071,.048],[x,y,.131,.071,.066]],6);
  }
  shield.tube(gold,[[0,0,.136,.163,.202],[0,0,.18,.104,.128],[0,0,.192,.032]],6);
  shield.patch(jade,[[.021,-.222],[.126,-.379],[.084,-.601],[.238,-.781]].map(([x,y])=>
    [[x-.053,y,-.051],[x+.03,y,-.011]]));
  const disc=shield.finish('turtle-shield');
  disc.position.set(.102,.11,.182);
  disc.rotation.set(-.254,.395,.21);
  rig.node.getObjectByName('hand_l').add(disc);
}

function bailiff(rig) {
  const a=new Stonework();
  const relief=facing(0,.34);
  for(let i=0;i<16;i++) {
    const t=i*TAU/16;
    const point=(r,u,c)=>relief(Math.sin(u)*r,Math.cos(u)*r+.047,.01,c);
    a.triangle(gold,point(.281,t-.182,brass),point(i%2?.443:.594,t,brassLight),point(.286,t+.182,sun));
  }
  a.tube(brass,[[0,.047,.212,.353],[0,.047,.342,.376,.376,gold],
    [0,.047,.371,.314,.314,brass],[0,.047,.48,.305,.305,gold],[0,.047,.526,.11]],12);
  for(const s of sides) {
    a.triangle(black,[s*.046,.017,.518],[s*.249,.126,.508],[s*.137,-.011,.521]);
  }
  a.facet(brassLight,[[0,.131,.528],[-.065,-.057,.521],[.065,-.057,.522]],[0,-.036,.643,sun]);
  rig.node.getObjectByName('head').add(a.finish('sun-mask'));
}

function bell(rig) {
  const a=new Stonework();
  a.drum(0,0,[[-.427,.237,black],[-.391,.656,brass],[-.319,.678,gold],
    [-.247,.627,brass],[-.157,.532,iron],[-.086,.522,brass],[.147,.454,brass],
    [.272,.427,gold],[.347,.428,brass],[.496,.373,brass],[.586,.265,gold],
    [.628,.138,granite],[.782,.085,iron]],14);
  for(let i=0;i<12;i++) {
    const t=i*TAU/12;
    const point=facing(0,0,t,.522);
    a.triangle(brassLight,point(-.057,-.098,0),point(.057,-.098,0),point(0,.187,-.076));
  }
  a.tube(brass,Array.from({length:9},(_,i)=>[.139*Math.cos(i*TAU/8),.782+.139*Math.sin(i*TAU/8),0,.036]));
  rig.node.getObjectByName('head').add(a.finish('keeper-bell'));
}

function drowned(rig) {
  const a=new Stonework();
  const pearl=shade(0x82e6ff,2.218);
  a.drum(0,0,[[.068,.338,iron],[.136,.391,black],[.175,.398,pearl],
    [.201,.403,black],[.317,.381,black],[.353,.389,iron]],12);
  for(let i=0;i<12;i++) {
    const t=i*TAU/12,x=Math.sin(t),z=Math.cos(t);
    const h=i%2?.581:.967;
    a.tube(black,[[x*.313,.258,z*.313,.126],[x*.359,.499,z*.359,.078,.087,iron],
      [x*.487,h,z*.487,.006,.012,pearl]],5);
  }
  a.tube(pearl,[[0,.236,.379,.048],[0,.237,.471,.071]]);
  rig.node.getObjectByName('head').add(a.finish('crown-of-spray'));
  for(const mesh of rig.node.children) {
    if(!mesh.isMesh)continue;
    const paint=mesh.geometry.attributes.color;
    for(let i=0;i<paint.count;i++) {
      const l=.43*paint.getX(i)+.37*paint.getY(i)+.2*paint.getZ(i);
      paint.setXYZ(i,l*.362,l*1.117+.047,l*1.262+.085);
    }
  }
}

function gaoler(rig) {
  const a=new Stonework(), steel=0x525363, glow=shade(0xff6a22,2.8);
  a.drum(0,0,[[-.329,.434,black],[-.257,.481,steel],[-.239,.489,brass],
    [.208,.479,iron],[.258,.513,brass],[.338,.498,steel],[.588,.264,iron],
    [.622,.116,brass],[.684,.114,gold]],10);
  for(let j=-3;j<=3;j++) {
    const x=j*.123,z=.514-.649*x*x;
    a.tube(brass,[[x,-.341,z,.037],[x,.151,z,.053],[x*.79,.347,z*.776,.028]],5);
  }
  for(const s of sides) {
    a.tube(glow,[[.047*s,.071,.53,.053],[.285*s,.136,.495,.045],[.388*s,.176,.339,.018]]);
    a.tube(steel,[[.083*s,.122,.529,.079],[.38*s,.198,.41,.067],[.487*s,.261,.109,.062]],5);
    a.tube(brass,[[.414*s,.238,.043,.154],[.597*s,.451,-.052,.169,.148,gold],
      [.64*s,.752,-.214,.019,.018,steel]],7);
  }
  const mask=a.finish('gaoler-mask');
  rig.node.getObjectByName('head').add(mask);
  const bell=new Stonework();
  bronzeBell(bell,-.752,.783);
  bell.tube(iron,[[0,-.096,0,.093],[0,.292,0,.074]]);
  const weight=bell.finish('gaoler-bell');
  weight.rotation.set(-.294,0,.127);
  weight.position.set(.234,.264,.42);
  rig.node.getObjectByName('hand_l').add(weight);
  // Hang the chains from the shoulders, rather than the root, so they
  // turn into each windup and drop with the jailer when he falls.
  const chains=new Stonework();
  for(const s of sides) {
    for(let i=0;i<8;i++) {
      const x=.484*s*(1-i/7), y=.593-.361*Math.sin(Math.PI*i/14);
      const points=Array.from({length:9},(_,j)=>{
        const t=j*TAU/8;
        return [x+.082*Math.cos(t),y+.055*Math.sin(t),.351+(i%2?.087:.012)*Math.sin(t),.024];
      });
      chains.tube(i%2?brass:steel,points,5);
    }
  }
  rig.node.getObjectByName('body').add(chains.finish('gaoler-chain'));
}

const costumes={
  10:['corvin',owl],
  19:['sven',bailiff],
  24:['scott',bell],
  29:['sniper',drowned],
};

export function rival(u,mission) {
  const captain=u.kind==='champion';
  const dungeon=mission?.kind==='delve';
  const guards=dungeon?['torren','axe','draco']:['torren','lina','axe'];
  const [key,dress]=captain ? [guards[(u.lane||0)%3]]
    : dungeon ? ['scott',gaoler] : costumes[mission?.id] || ['axe',drowned];
  const actor=captains[key](true);
  if(dress)dress(actor);
  const factor=captain?1.188:dungeon?1.827:1.536;
  actor.node.scale.multiplyScalar(factor);
  return {...actor,height:factor*(captain?2.7:3.12)};
}
