import { facing, stone, granite, cut, iron, brass, gold, sun } from '../briarford-heraldry.js';
import { shade, blend, TAU } from '../captains/sculpt.js';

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

// The river city's gold roofs have fluted panels, dark patina in the
// seams and a band of reflected sunset running diagonally over the dome.
export function cupola(a,x,z,y,r) {
  const profile=[[0,1.06,0x643c2c],[.065,1.046,0xeaaf47],[.12,.99,0x975524],
    [.283,.938,0xbe6d26],[.454,.835,0xe9a944],[.644,.664,0xd38e31],
    [.767,.47,0x9e5c26],[.842,.211,0xf4be57],[.88,.123,0x774021]];
  const n=12;
  for(let i=0;i<n;i++) {
    const yaw=TAU*i/n;
    const point=(h,w,k,c)=>[x+r*w*Math.sin(yaw+k*TAU/n),y+r*h,z+r*w*Math.cos(yaw+k*TAU/n),c];
    const glint=Math.max(0,Math.cos(yaw-4.62))**5;
    const brightness=.78+.46*Math.sin(i*1.833)**2;
    const rows=profile.map(([h,w,c])=>{
      const t=shade(blend(c,sun,glint*.56),brightness);
      return [point(h,w,0,shade(t,.63)),point(h,w*1.015,.38,shade(t,1.182)),
        point(h,w,.951,shade(t,.69))];
    });
    a.patch(brass,rows);
    const rib=profile.slice(1).map(([h,w])=>[...point(h,w,0).slice(0,3),r*.023]);
    a.tube(i%2?gold:cut,rib,4);
  }
  a.drum(x,z,[[y+.798*r,.185*r,brass],[y+.95*r,.15*r,gold],[y+1.042*r,.084*r,iron],
    [y+1.107*r,.13*r,gold],[y+1.174*r,.106*r,sun],[y+1.448*r,.009*r,brass]]);
}

export function lanternTower(a,paint,light) {
  a.drum(0,0,[[-.12,1.528,iron],[.164,1.508,granite],[.394,1.487,cut],
    [.751,1.317,stone],[.836,1.361,cut],[.937,1.208,granite],[2.465,1.121,stone],
    [2.589,1.31,granite],[2.738,1.446,cut],[2.881,1.47,brass],[2.952,1.337,iron]],12);
  a.drum(0,0,[[2.891,.987,0x1c2232],[4.004,.987,iron]]);
  for(let i=0;i<8;i++) {
    const t=i*TAU/8;
    const u=Math.sin(t),v=Math.cos(t);
    const at=facing(0,0,t,1.202);
    if(i%2===0)a.banner(at,2.531,.879,1.467,paint);
    else a.window(at,1.26,.329,.947);
    const x=1.235*u,z=1.235*v;
    a.drum(x,z,[[2.949,.198,cut],[3.084,.166,stone],[3.164,.117,granite],
      [3.692,.116,stone],[3.813,.196,cut],[3.97,.228,stone]],6);
    a.window(facing(0,0,t+TAU/16,1.043),3.022,.483,.89);
    a.block(cut,x,.392,z,.224,1.99,.146,-t);
  }
  a.drum(0,0,[[3.875,1.234,stone],[4.023,1.423,cut],[4.153,1.41,iron]],12);
  cupola(a,0,0,4.121,1.43);
  for(const side of [-1,1]) {
    const x=1.144*side;
    a.drum(x,.982,[[2.042,.09,iron],[2.58,.203,brass],[2.615,.239,iron],[2.733,.225,gold]],6);
    light(x,.982,2.755,.684);
  }
}
