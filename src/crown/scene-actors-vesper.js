import {joint, sides, TAU, workshop} from '../captains/sculpt.js';
import {ease} from '../captains/rig.js';
import {moth} from '../captains/moth.js';
import {gold, light, jewel, amethyst} from './scene-actors-regalia.js';
import {swoop} from './scene-actors-faces.js';

const pink=0xf277fa, lilac=0xc478ff, ivory=0xfff5fc, grape=0x41144f;

// Apply the new plum skin and luminous primaries only to this companion.
// Her existing animated feet, curls, eyelids, silk thread and spindle all
// remain on the moth rig, including both spell and projectile sockets.
function plum(node) {
  for (const part of node.children) {
    if (!part.isMesh||part.material.name!=='captain_cloth') continue;
    const c=part.geometry.attributes.color;
    for(let i=0;i<c.count;i++) {
      const r=c.getX(i),g=c.getY(i),b=c.getZ(i);
      if(b>r&&b>g*1.32) c.setXYZ(i,r*.86,g*.288,b*1.57);
      else if(r>b*1.65)c.setXYZ(i,r*1.41,g*.884,b*.273);
    }
  }
}

function hair(paint,head) {
  head.scale.set(1.162,1.208,1.166);
  const {cloth}=paint(head);
  for(const s of sides) {
    const tag=s<0?'_r':'_l';
    const eye=paint(head.getObjectByName('eye'+tag));
    eye.cloth.facet(0x33053a,[[-s*.087,-.019,.046],[-s*.047,.04,.057],[s*.117,.089,.031],
      [s*.063,-.011,.042],[0,-.043,.055]],[0,.011,.072]);
    eye.light.facet(0xf18eff,[[-s*.069,-.014,.057],[-s*.011,.022,.075],[s*.061,.028,.063],
      [s*.031,-.01,.073],[0,-.022,.071]],[0,.002,.085,ivory]);
    const ear=joint(head,'amethyst-drop',s*.321,-.198,.211,-.059,s*.287);
    ear.scale.y=1.61;
    jewel(paint(ear),amethyst,.076,.011,4);
    // Curl the new pink-gold antenna around the moving golden comb.
    const base=head.getObjectByName('feeler'+tag);
    const plume=paint(base);
    plume.bend={child:base.getObjectByName('feeler_tip'),weight:(_,y)=>ease(.098,.397,y)};
    plume.light.tube(pink,[[0,0,.042,.022],[s*.107,.217,.042,.037,.036,lilac],
      [s*.243,.353,.066,.073],[s*.386,.426,.089,.064,.047,pink],
      [s*.512,.396,.104,.038,.031,light],[s*.576,.316,.114,.023,.019,light],
      [s*.561,.241,.12,.019,.018,gold],[s*.517,.211,.13,.017,.014,light],
      [s*.47,.237,.141,.011,.009,light],[s*.483,.283,.148,.005]],6,{axis:[0,1,0]});
    for(let i=0;i<3;i++) {
      const x=.156+.066*i,y=.289+.062*i;
      plume.cloth.facet(pink,[[s*(x-.059),y-.087,.067],[s*(x-.09),y+.101,.071],
        [s*(x+.045),y,.073]],[s*x,y+.026,.109,0xffbdcf]);
    }
    for(let i=0;i<3;i++){
      const z=.131-.143*i;
      swoop(cloth,0xf1bffa,ivory,[[s*.013,.306,z,.097],[s*.149,.356,z,.105],
        [s*.297,.273,z+.023,.127],[s*.334,.171,z+.059,.093],
        [s*.31,.109,z+.093,.066],[s*.341,.07,z+.149,.029],
        [s*.439,.026,z+.206,.007]],[1,0,0]);
      swoop(cloth,0xe597f4,ivory,[[s*.153,.082,z-.134,.072],[s*.298,-.064,z-.194,.131],
        [s*.443,-.124,z-.239,.089],[s*.592,-.012,z-.313,.004]]);
    }
  }
}

function wings(paint,body) {
  for(const s of sides)for(const high of [true,false]) {
    const jointName=(high?'upper_wing':'lower_wing')+(s>0?'_l':'_r');
    const span=body.getObjectByName(jointName);
    span.scale.set(high?1.079:1.046,1.093,1);
    const glow=paint(span);
    const child=span.getObjectByName(high?'forewing_tip':'hindwing_tip');
    glow.bend={child,weight:(x,y)=>ease(.243,1.067,s*x-(high?0:.323*y))};
    const place=(x,y,c,front)=>[s*x,y,
      .094*Math.sin(x*3.126)-.082*y+.061*Math.sin(y*4.06)-.071*x*x+.07*front,c];
    const fan=high?
      [[1.205,.767,.173],[1.162,.564,.143],[1.087,.28,.141],[.911,.039,.118]]:
      [[.826,-.061,.138],[.98,-.259,.14],[.849,-.517,.116],[.698,-.795,.082]];
    for(const front of sides)for(const [x,y,w] of fan){
      const at=(k,d,c)=>place(x*k-y*d,y*k+x*d,c,front);
      const g=glow.light;
      const tone=front<0?0xfab5ff:0xf182ee;
      g.facet(pink,[at(.183,0,grape),at(.61,-w*.614,lilac),at(.986,0,tone),
        at(.748,w*.488,tone)],at(.654,0,light));
      g.facet(gold,[at(.245,0,0xff74cd),at(.594,-w*.365,0xffcc4f),at(.901,-.017,light),
        at(.646,w*.244,light)],at(.621,-.009,0xfff589));
    }
  }
}

function lantern(paint,handle) {
  const {metal,light:glow}=paint(handle);
  metal.stack(gold,[[-.61,.049],[-.526,.224],[-.469,.201,undefined,0,0,light],[-.442,.148]],8);
  metal.stack(gold,[[-.186,.16],[-.138,.231],[-.083,.077,undefined,0,0,light]],8);
  glow.oval(0xffbd47,0,-.326,0,.136,.17,.136,9,5);
  glow.tube(0xffefb6,[[0,-.4,0,.075],[.032,-.238,.053,.086],[-.038,-.131,0,.005]],6);
  for(let i=0;i<6;i++) {
    const a=i*TAU/6,x=Math.cos(a),z=Math.sin(a);
    metal.tube(gold,[[x*.164,-.471,z*.164,.022],[x*.212,-.324,z*.212,.019],[x*.178,-.135,z*.178,.021]],5);
  }
}

export function vesper() {
  const actor=moth(false);
  const {node,pose}=actor;
  plum(node);
  node.scale.multiplyScalar(1.141);
  const body=node.getObjectByName('body');
  const handle=joint(node.getObjectByName('hand_l'),'moth-lantern',.007,-.075,.075);
  const {paint,bind}=workshop(node);
  lantern(paint,handle);
  hair(paint,node.getObjectByName('head'));
  wings(paint,body);
  const pendant=joint(body,'moth-jewel',0,.347,.312,-.199);
  jewel(paint(pendant),amethyst,.137,.011,4);
  const update=bind();
  return {...actor,height:3.311,pose(q={}){
    pose(q);
    handle.quaternion.copy(handle.parent.quaternion).invert();
    handle.rotateX((q.reduced?0:.19)*Math.sin((q.time||0)*4.1));
    handle.rotateZ(-1.35*(q.down||0));
    update();
  }};
}
