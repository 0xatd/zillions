import { shade, blend, TAU, sides } from '../captains/sculpt.js';

// A few solid bands of colour carry the skyline at battle distance.
export const ink=0x232049, dusk=0x544572, rock=0x9681a4, chalk=0xffdbad;
export const copper=0xad4916, gold=0xffaa19, flash=shade(0xffed6b,1.24);
export const deep=0x092858, wave=0x008898, sea=0x05cdcf;
export const ember=shade(0xff8419,2.3);

export function lancet(a,at,y,w,h) {
  const pane=(s,d,c)=>{
    const r=w*s, b=y+h*(.5-s), t=y+h*(.5+s);
    a.facet(c,[at(-r,b,d),at(r,b,d),at(r,t-(t-b)*.3,d),at(r*.68,t-(t-b)*.136,d),
      at(0,t,d),at(-r*.68,t-(t-b)*.136,d),at(-r,t-(t-b)*.3,d)],at(0,y+h*.45,d+.024));
  };
  pane(.57,.01,copper);
  pane(.5,.055,ink);
  pane(.341,.09,ember);
  pane(.21,.12,shade(0xffdb47,2.4));
}

// Four swooping faces gather into a horn. The corners climb as the
// middle of each eave dips. Lean tilts the paired towers into the bell.
export function swept(a,x,y,z,w,d,h,lean=0,paint=sea) {
  const unit=Math.min(w,d,h);
  const lift=Math.min(h*.396,unit*.411);
  const ends=[-1,-.79,-.38,0,.38,.79,1];
  const point=(side,u,r,t,c)=>{
    const [dx,dz]=[[u,1],[1,-u],[-u,-1],[-1,u]][side];
    const turn=lift*u**4*r*r;
    return [x+dx*w*r+t*lean,y+h*t+turn,z+dz*d*r-t*.175,c];
  };
  const courses=[
    [.701,-.094,ink],[.987,-.061,copper],[1,.04,gold],[.996,.086,flash],
    [.946,.084,deep],[.672,.205,paint],[.658,.218,wave],[.546,.292,paint],
    [.377,.443,paint],[.369,.455,wave],[.268,.612,sea],[.127,.833,deep],[.044,1,gold],
  ];
  for(let s=0;s<4;s++) {
    const rows=courses.map(([r,t,c])=>ends.map((u,j)=>{
      const taper=.67+.47*Math.cos((j-2)*.59)+.095*Math.cos(1.33*j+t);
      return point(s,u,r,t,shade(c,taper));
    }));
    a.patch(deep,rows,{flat:true});
    const rib=courses.filter((_,i)=>[3,5,8,10,11,12].includes(i)).map(([r,t],j)=>
      [...point(s,1,r,t).slice(0,3),unit*(.061-.004*j)]);
    a.tube(gold,rib,4,{flat:true});
    const at=point(s,1,1,.055);
    const dir=(k)=>[x+(at[0]-x)*k,z+(at[2]-z)*k];
    const [u,v]=dir(1.04),[p,q]=dir(1.092);
    a.tube(gold,[[at[0],at[1]-.084,at[2],unit*.081],[u,at[1]+unit*.063,v,unit*.059],
      [p,at[1]+unit*.243,q,.009]],5,{flat:true});
  }
  const turn=lean===0?.123:Math.sign(lean)*.141;
  a.tube(gold,[[x+lean*.818,y+h*.804,z-.143,.113*unit],[x+lean,y+h,z-.175,.136*unit],
    [x+lean+turn*unit,y+h+.118*unit,z-.214,.035*unit]],5,{flat:true});
}

// A folded eight-ray sun wraps an emerald. The local face supplied by
// the caller lets it sit on a wall, a roof ridge or the tilted bell.
export function sunstone(a,at,r) {
  const p=(t,w,d,c)=>at(Math.sin(t)*w*r,Math.cos(t)*w*r,d*r,c);
  for(let i=0;i<8;i++) {
    const t=i*TAU/8;
    const end=p(t+.195,i%2?.84:1,.056,gold),base=p(t,.365,.174,flash);
    a.triangle(gold,p(t-.41,.403,.001,copper),base,end);
    a.triangle(gold,base,p(t+.41,.402,.001,gold),end);
  }
  const ring=(w,d,c)=>Array.from({length:8},(_,j)=>p(j*TAU/8,w,d,Array.isArray(c)?c[j%4]:c));
  a.patch(gold,[ring(.557,0,copper),ring(.536,.171,gold),ring(.408,.224,flash),
    ring(.372,.154,0x0f573e),ring(.296,.281,[0x00a85c,shade(0x00ff77,1.85),shade(0x9dff14,1.73),0x37ff47]),
    ring(.071,.341,shade(0x54ec47,1.7))],{closed:true,flat:true,caps:true});
}

export function sash(a,x,y,z,s,size) {
  const green=0x63dd23;
  a.patch(green,[[0,0,0,.104],[.05,-.317,.124,.137],[-.14,-.605,.294,.137],
    [-.084,-.941,.367,.172],[.263,-1.181,.39,.151],[.483,-1.295,.467,.092],
    [.644,-1.541,.564,.011]].map(([u,h,v,w])=>{
      const l=x+u*s*size,b=y+h*size,f=z+v*size;
      return [[l-w*size,b,f,0x1a8243],[l,b+.022,f+.072,blend(green,flash,.14)],
        [l+w*size,b+.066,f,shade(0xb9fe21,1.28)]];
    }));
  for(const edge of sides)a.oval(green,x+.122*edge*size,y,z,.161*size,.109*size,.109*size,5,3);
}
