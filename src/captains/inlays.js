import { shade, blend, TAU } from './sculpt.js';

// Cut a luminous crystal with an asymmetric crown and alternating
// light planes. Even the small orbiting stones catch a pale edge.
export function crystal(layer, palette, x, y, z, width, height, n=5) {
  const [base,deep,bright] = palette;
  const peak=[x,y+height,z],basePoint=[x,y-height,z];
  const pale = blend(bright,base,.46), shadow = blend(base,deep,.61);
  const point=(i,lo,c)=>{
    const a=TAU*i/n;
    const w=width*(lo?1:.817);
    const h=height*((lo?-.21:.382)+Math.sin(2*a+.27)*.179);
    return [x+Math.sin(a)*w,y+h,z+Math.cos(a)*w,c];
  };
  for(let i=0;i<n;i++) {
    const j=(i+1)%n;
    // A narrow bright face next to a darker one catches the rim. Keep
    // shading discontinuous along the diagonal between the two girdles.
    const light=i===n-1?bright:i%2?base:pale;
    const low=i===n-1?pale:i%2?deep:shadow;
    layer.triangle(low,basePoint,point(j,true,low),point(i,true,deep));
    layer.triangle(low,point(i,true,shadow),point(j,true,low),point(i,false,light));
    layer.triangle(light,point(i,false,light),point(j,true,light),point(j,false,low));
    layer.triangle(light,point(i,false,light),point(j,false,light),
      [...peak,i%2?pale:bright]);
  }
}

// Round gold wire or chain with an arbitrary orientation. The links
// and bezels remain on the same merged finish as the larger plate.
export function loop(layer,c,x,y,z,w,h,t,n=12,angle=0) {
  const nodes=[];
  for(let i=0;i<=n;i++){
    const a=i/n*TAU;
    nodes.push([x+Math.cos(angle)*w*Math.cos(a),y+h*Math.sin(a),z+Math.sin(angle)*w*Math.cos(a),
      t,t,i%3 ? c : shade(c,1.38)]);
  }
  layer.tube(c,nodes,4,{axis:[0,0,1],caps:false});
}

// Small eight-pointed stellar glyph. The changing chord lengths give
// the vertical and horizontal points priority at the gameplay scale.
export function star(layer,c,x,y,z,w,h=w) {
  const edge=[];
  for(let i=0;i<16;i++){
    const a=i*TAU/16;
    const r=i%2 ? .25 : i%4 ? .55 : 1;
    edge.push([x+r*w*Math.sin(a),y+r*h*Math.cos(a),z, i%2?c:shade(c,1.3)]);
  }
  layer.facet(c,edge,[x,y,z+.015,shade(c,1.61)]);
}
