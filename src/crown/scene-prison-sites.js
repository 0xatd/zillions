import { shade, TAU, sides } from '../captains/sculpt.js';
import { iron, brass, gold, oak, stone, granite, cut } from '../briarford-heraldry.js';
import { bronzeBell } from './scene-landmarks.js';

const soot=0x211b2a, copper=0xa3572a, steel=0x58546b, water=0x29808f;
const magma=shade(0xff5411,2.7), spirit=shade(0x57fdeb,2.4);

function studs(a,x,z,y,r,n,c) {
  for(let i=0;i<n;i++) {
    const t=i*TAU/n;
    a.block(c,x+Math.sin(t)*r,y,z+Math.cos(t)*r,.242,.157,.377,-t);
  }
}

function furnace(a,y,r,light) {
  a.drum(0,0,[[y,r*1.34,iron],[y+.227,r*1.325,brass],[y+.303,r*1.376,iron],
    [y+.572,r*1.146,steel],[y+.711,r*.927,soot],[y+1.611,r*.934,copper],
    [y+1.822,r*1.027,iron],[y+2.018,r*1.042,brass],[y+2.125,r*.907,soot],
    [y+2.141,r*.814,magma]],14);
  studs(a,0,0,y+2.132,r*.934,14,steel);
  for(let j=0;j<10;j++) {
    const t=j*TAU/10;
    a.block(magma,Math.sin(t)*r*.943,y+.678,Math.cos(t)*r*.943,.149,.984,.088,-t);
  }
  if(r<2) {
    light(0,0,y+2.2,1.066);
    return;
  }
  for(const s of sides)for(const v of sides) {
    const x=s*r*1.213,z=v*r*1.213;
    a.drum(x,z,[[y,.828,iron],[y+.642,.741,steel],[y+.822,.791,brass],
      [y+1.004,.601,soot],[y+2.71,.441,copper],[y+2.836,.546,steel],
      [y+3.21,.532,iron],[y+3.27,.383,magma]]);
    light(x,z,y+3.31,.717);
    a.tube(copper,[[x,y+1.756,z,.178],[x*.642,y+1.78,z,.158],[x*.41,y+1.271,z*.586,.212]]);
  }
  for(let j=0;j<6;j++) {
    const t=j*TAU/6;
    light(Math.sin(t)*r*.525,Math.cos(t)*r*.525,y+2.169,.887+j*.1);
  }
}

function reliquary(a,x,z,y) {
  a.course(x,z,1.547,.804,.27,[[y,.139,iron],[y+.213,.113,granite],[y+.38,.032,cut],
    [y+.937,0,0x528492],[y+1.012,.042,spirit],[y+1.098,.114,iron],[y+1.22,.14,stone],
    [y+1.38,.034,granite],[y+1.47,-.101,0x34626d]]);
  a.block(spirit,x,y+1.47,z,2.303,.057,.112);
  a.block(brass,x-.62,y+1.447,z,.158,.1,1.042);
  for(const s of sides) {
    a.block(gold,x+s*1.114,y+1.442,z,.157,.062,1.17);
    a.block(brass,x+s*1.114,y+.224,z+.849,.143,.883,.121);
  }
}

function pipes(a,x,y,z,height) {
  a.drum(x,z,[[y,.274,iron],[y+.144,.292,gold],[y+.265,.192,brass],
    [y+height-.216,.173,copper],[y+height-.174,.227,brass],
    [y+height,.214,gold],[y+height+.013,.146,soot]]);
  a.block(soot,x,y+.467,z+.184,.178,.259,.033);
}

// Only the grounded silhouette may block orders. The furnace gallery,
// carved sarcophagi and high choir all occupy existing solid wall plots.
export function roof(a,width,depth,h,p,light) {
  const y=h+.066, r=Math.min(width,depth)*.5;
  if(r<1.063)return;
  if(p.room==='kiln') {
    furnace(a,y,r*.586,light);
  } else if(p.room==='crypt') {
    const count=Math.max(1,Math.floor(width/3.976));
    const columns=Math.max(1,Math.floor(depth/2.612));
    for(let i=0;i<count;i++)for(let j=0;j<columns;j++) {
      reliquary(a,((i+.5)/count-.5)*width,((j+.5)/columns-.5)*depth,y);
    }
  } else if(p.room==='choir') {
    const count=Math.floor(width/.448);
    for(let j=0;j<count;j++) {
      const x=width*((j+.5)/count-.5);
      pipes(a,x,y,-.528,1.269+2.186*Math.abs(Math.cos(j*.668))+.42*Math.cos(j*2.23));
    }
    a.block(brass,0,y+.283,-.426,width-.183,.478,.641);
    a.block(iron,0,y+.823,-.397,width-.184,.13,.607);
  } else if(p.room==='sluice') {
    a.course(0,0,width*.5-.49,r-.323,.063,[[y,.122,iron],[y+.241,.156,granite],[y+.37,-.081,brass],[y+.393,-.17,water]]);
    const m=Math.floor(width/.87);
    for(let i=0;i<m;i++)a.block(steel,width*.893*((i+.5)/m-.5),y+.397,0,.139,.175,depth-.52);
    a.drum(0,0,[[y+.42,.871,brass],[y+.56,.838,iron],[y+.64,.62,copper],[y+.751,.386,steel]]);
    studs(a,0,0,y+.54,.964,12,brass);
  } else if(p.room==='warden') {
    const scale=r*.604;
    a.drum(0,0,[[y,r*.943,iron],[y+.253,r*.872,brass],[y+.33,r*.716,granite],
      [y+.646,r*.731,steel],[y+.711,r*.331,gold]],10);
    bronzeBell(a,y+.806,scale);
    for(const s of sides) {
      const x=s*r*.701;
      pipes(a,x,y,0,scale*1.163);
      a.tube(brass,[[x,y+.753,0,.119],[x,y+scale*1.438,0,.104],[x*.41,y+scale*1.664,0,.079],[0,y+scale*1.665,0,.098]]);
    }
  } else {
    const count=Math.ceil(width/1.14);
    for(let i=0;i<count;i++) {
      const x=width*((i+.5)/count-.5);
      a.block(oak,x,y,0,width/count-.054,.117,depth-.286);
      a.block(iron,x,y+.124,0,.145,.147,depth-.173);
    }
  }
}
