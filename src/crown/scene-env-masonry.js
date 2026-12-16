import { facing, stone } from '../briarford-heraldry.js';
import { shade, sides } from '../captains/sculpt.js';
import { chalk, copper, dusk, ember, flash, gold, ink, rock, sea, lancet, sash, swept } from './scene-env-spires.js';

// Segmented stone arch. Each voussoir is cut around the same ellipse,
// with a deeper keystone and a worn front lip that catches the fire.
export function vault(a,x,z,y,w,rise,band,depth,dark,light,count=11) {
  for(let i=0;i<count;i++) {
    const key=2*i===count-1;
    const offset=band*(key?1.23:1);
    const warm=shade(light,.77+.29*Math.sin(i*4.18+z)**2);
    const front=depth*(key?1.34:1);
    const cutAt=t=>[
      [0,-depth,dark],[0,front*.93,dark],[offset*.17,front,warm],
      [offset*.88,front,warm],[offset,front*.82,shade(warm,1.32)],[offset,-depth,light],
    ].map(([b,d,c])=>[x+(w+b)*Math.cos(t),y+(rise+b)*Math.sin(t),z+d,c]);
    const step=Math.PI/count;
    a.patch(stone,[cutAt(step*(i+.014)),cutAt(step*(i+.986))],{closed:true,caps:true,flat:true});
  }
}

export function lanternTower(a,paint,light) {
  a.course(0,0,1.211,1.198,.343,[[-.15,.291,ink],[.219,.32,dusk],[.423,.267,chalk],
    [.669,.091,rock],[.746,.136,copper],[.882,.162,gold],[1.027,.041,ink],[2.473,-.126,rock],
    [2.59,-.038,chalk],[2.672,.166,dusk],[2.908,.243,gold],[2.978,.162,flash]]);
  a.banner(facing(0,1.231),2.67,1.221,2.103,paint);
  a.course(0,0,1.024,1.001,.204,[[2.95,.094,copper],[3.146,0,ink],
    [4.106,-.134,rock],[4.18,.117,copper],[4.351,.19,gold]]);
  for(const side of sides) {
    lancet(a,facing(side*.466,1),3.014,.427,1.055);
    lancet(a,facing(0,0,side*Math.PI/2,1.027),3.044,.626,1.003);
    const x=1.184*side;
    a.drum(x,1.342,[[1.398,.166,ink],[2.048,.17,dusk],[2.353,.314,copper],
      [2.426,.351,gold],[2.519,.298,ember]],6);
    light(x,1.342,2.503,.788);
  }
  swept(a,0,4.193,0,1.641,1.566,2.193,-.351,sea);
  sash(a,.81,4.384,1.486,1,.677);
}
