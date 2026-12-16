import { Stonework, facing } from '../briarford-heraldry.js';
import { shade, sides } from '../captains/sculpt.js';
import { vault } from './scene-env-masonry.js';
import { chalk, copper, deep, dusk, ember, flash, gold, ink, rock, sea, lancet, sash, swept } from './scene-env-spires.js';

const timber=0x793542;

function portico(a,z,width,y,cloth) {
  for(const s of sides) {
    const x=s*width;
    a.drum(x,z+.226,[[-.067,.149,dusk],[.26,.159,rock],[.39,.09,timber],
      [y-.233,.097,timber],[y,.156,gold]],6);
  }
  for(let i=-2;i<=2;i++) {
    const c=i%2?chalk:cloth;
    const row=(v,h,f)=>[[width*(i-.5)/2.347,y+h,z+v,shade(c,f)],
      [width*(i+.5)/2.347,y+h,z+v,shade(c,f)]];
    a.patch(c,[row(-.068,.459,1.3),row(.138,.107,1.04),row(.349,-.032,.962),row(.528,-.032,.72)]);
    a.triangle(c,[width*(i-.5)/2.347,y-.029,z+.528],[width*(i+.5)/2.347,y-.029,z+.528],
      [width*i/2.347,y-.334,z+.487]);
  }
}

function stair(a,x,z,y,lean) {
  a.drum(x,z,[[.021,.744,ink],[.395,.739,rock],[.581,.593,chalk],[1.71,.523,0xb38377],
    [y-.714,.579,rock],[y-.62,.617,copper],[y-.533,.598,gold],[y+.365,.519,chalk],
    [y+.537,.733,copper],[y+.64,.723,flash]],8);
  for(let i=-1;i<=1;i++)lancet(a,facing(x,z,i*Math.PI/4,.571),y-.411,.37,.749);
  swept(a,x,y+.609,z,.934,.891,1.476,lean);
}

function stack(a,x,y,z) {
  a.course(x,z,.309,.326,.059,[[y-1.513,0,dusk],[y-.514,-.024,rock],[y-.436,.054,ink],
    [y-.287,.041,gold],[y-.183,0,copper],[y-.149,.073,rock],[y,.056,chalk],[y+.012,-.099,ink]]);
}

function gable(a,x,y,z,w) {
  a.block(chalk,x,y-.556,z-.29,w*1.435,1.211,.571);
  a.triangle(chalk,[x-w,y+.449,z],[x+w,y+.449,z],[x,y+1.226,z]);
  lancet(a,facing(x,z),y-.32,w*.822,1.174);
  for(const s of sides) {
    const course=(v,c)=>[[x+s*w*1.203,y+.493,z+v,c],[x+s*w*.735,y+.504,z+v,c],
      [x+s*w*.418,y+.904,z+v,c],[x,y+1.464,z+v,c]];
    a.patch(sea,[course(-.968,deep),course(.143,sea),course(.249,gold),course(.317,flash)],{flat:true});
    a.tube(timber,[[x+s*w*.636,y-.509,z+.081,.081],[x+s*w*.656,y+.531,z+.081,.114],
      [x,y+1.306,z+.143,.094]],4);
  }
}

function breach(a,x,y,z,light,s) {
  // A lip of hot shingles and broad, splintered timbers roots the plume
  // in the roof. Their pitch points back into the torn section.
  const ash=0x8f281f;
  for(let j=-3;j<=3;j++) {
    const dx=j*.207;
    const height=.323+.201*Math.cos(j*1.73);
    const c=j%2?copper:ash;
    a.triangle(c,[x+dx-.151,y-.031,z-.091,ash],[x+dx+.168,y+.02,z-.11,ember],
      [x+dx+s*.17,y+height,z-.361,c]);
  }
  for(let j=-1;j<=1;j++) {
    const u=x+j*.496;
    const tilt=(j*.3+.136)*s;
    a.tube(ash,[[u,y-.341,z+.116,.113,.112,ember],[u+tilt,y+.111,z-.154,.101,.092,copper],
      [u+tilt*1.4,y+(j===0?.57:.43),z-.341,.046,.037,timber]],4,{flat:true});
  }
  light(x,z+.051,y+.034,1.425,true);
  light(x-s*.527,z-.275,y+.267,.744,true);
}

// The streets alternate fire-damaged guildhalls, shuttered market stalls
// and stair towers, all on the battle's blocked four by three lots.
export function tenement(b,light,burning) {
  const a=new Stonework();
  const w=b.w/2-.186,d=b.d/2-.166;
  const s=b.x<40?1:-1;
  const style=(Math.floor(b.z/2)+(s>0?3:0))%4;
  const tall=style===1||style===3;
  const h=tall?3.043:2.628;
  const side=style===2||style===3;
  const hit=burning&&(b.z===44||style===1||style===2);
  const silk=style%2?0xb63d52:0x128692;
  const tiles=[0x129ba8,0x00728d,sea,0x009bb4][style];
  a.course(0,0,w,d,.159,[[-.136,.116,ink],[.221,.091,dusk],[.429,.03,rock],
    [1.336,-.088,0xe0ac94],[1.497,.041,timber],[1.612,.08,gold],[h-.17,-.039,chalk],
    [h-.093,.116,copper],[h,.188,gold]]);
  a.block(ink,0,.061,d+.05,.968,1.337,.176);
  vault(a,0,d+.059,1.011,.477,.387,.137,.132,dusk,rock,7);
  for(let j=0;j<2;j++)a.block(rock,0,.11*j,d+.228-j*.104,1.262-j*.148,.134,.483);
  for(const sign of sides) {
    const x=sign*(w-.091);
    for(let j=-1;j<=1;j++) {
      lancet(a,facing(x,j*d*.593,sign*Math.PI/2,.137),1.757,.385,h-1.913);
    }
    lancet(a,facing(sign*.795,d+.087),1.733,.714,h-1.858);
    lancet(a,facing(.668*sign*w,d+.046),.481,.476,.801);
    a.block(timber,x,.233,d+.038,.207,h-.219,.203);
  }
  if(tall)portico(a,d,.976,1.424,silk);
  swept(a,0,h-.098,0,w+.367,d+.319,style===3?2.346:1.997,-s*.497,tiles);
  if(style===0||style===3)gable(a,-s*.691,h-.202,d+.061,.738);
  if(side)stair(a,s*(w-.407),d-.376,h+.383,s*.25);
  if(style!==3)stack(a,-s*1.173,h+1.274,-.722);
  if(hit) {
    breach(a,s*(side?-.54:.682),h+.543,.816,light,s);
    if(style===1)light(-s*1.173,-.722,h+1.33,.887,true);
  } else if(tall) {
    sash(a,-s*1.474,h+.539,d+.155,s,.654);
  }
  return a.finish('tenement');
}
