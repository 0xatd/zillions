import { joint, shade, TAU, sides } from './sculpt.js';
import { lock } from './faces.js';

// Hair is woven in a long, tapering figure eight. Alternating locks cross
// at the front and rejoin a gathered tassel behind the ferrule.
export function plait(rig, anchor, { hue, shadeColor, trim, span=.58, width=.059,
  bend=.062, count=4, tassel=true }={}) {
  anchor.userData.drape = true;
  const { cloth, metal } = rig.paint(anchor);
  const center=t=>[bend*Math.cos(t*Math.PI), -span*t, -bend*Math.sin(t*4.12)];
  for (let j=0;j<3;j++) {
    const knots=[];
    for(let i=0;i<=count*4;i++) {
      const t=i/(count*4);
      const a=TAU*(t*count*.5+j/3);
      const [x,y,z]=center(t);
      const r=width*(1.269-.604*t);
      knots.push([x+Math.sin(a)*r*.72,y,z+Math.sin(a*2)*r*.427,
        r*.691, r*.652, i<2?shadeColor:hue]);
    }
    lock(cloth, hue, knots);
  }
  const [x,y,z]=center(1);
  metal.stack(trim,[
    [y-.048,width*.877,width*.851,z,x,trim],[y-.023,width*.955,width*.932,z,x,shade(trim,.63)],
    [y+.017,width*1.067,width*1.111,z,x,trim],
  ],7);
  if (tassel) for(const s of sides) {
    lock(cloth,hue,[
      [x,y-.031,z,.033],[x+s*.021,y-.081,z+.024,.04],
      [x+s*.028,y-.129,z+.033,.033],[x+s*.049,y-.177,z+.021,.005],
    ]);
  }
  return anchor;
}

// A mantle bunches at the neck, then fans out over the upper arms. The
// valleys under the tufts keep their contrast from the high field camera.
export function pelt({ paint, body, build }, {
  hue, shadeColor=shade(hue,.55), width=.514, depth=.312, rise=.102, pieces=16,
}={}) {
  const anchor=joint(body,'fur_mantle',0,build.shoulder+.036,-.037);
  const {cloth}=paint(anchor);
  const drop=a=>rise*Math.max(0,Math.cos(a))**2-Math.max(0,-Math.cos(a))*.072;
  cloth.stack(hue,[
    [-.132,width*.792,depth*.738,0,0,shadeColor],[-.033,width,depth,0,0,shade(hue,.83)],
    [.071,width*.826,depth*.881],[.1,width*.564,depth*.683,0,0,shadeColor],
    [.082,width*.358,depth*.431,0,0,shadeColor],
  ],12,{warp(p,a,i,j){
    p[1]-=drop(a);
    if(j%3===0)p[3]=shade(p[3],.8);
  }});
  for(let i=0;i<pieces;i++) {
    const a=(i+.5)*TAU/pieces;
    const x=width*Math.sin(a),z=depth*Math.cos(a);
    const wave=Math.sin(a*5)*.031;
    const y=drop(a)-wave*.5;
    const c=shade(hue,i%3===0?.809:1.053);
    const w=width*3.427/pieces;
    lock(cloth,c,[
      [x*.578,.096-y,z*.583,w*.631,w*.449,shadeColor],
      [x*.842,.074-y,z*.926,w,w*.761],
      [x*.997,-.014-y,z,w*.718,w*.426],
      [x*1.136,-.16-y+wave,z*1.038,w*.045,w*.046,shade(hue,.863)],
    ]);
  }
  return anchor;
}
