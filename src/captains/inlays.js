import { shade, blend, TAU } from './sculpt.js';

// Cut a luminous crystal with an asymmetric crown and alternating
// light planes. Even the small orbiting stones catch a pale edge.
export function crystal(layer, palette, x, y, z, width, height, n=5) {
  const [base,deep,bright] = palette;
  layer.stack(base,[
    [y-height,.03*width,.03*width,z,x,deep],
    [y-.17*height,width,width,z,x,base],
    [y+.368*height,.836*width,.831*width,z,x,bright],
    [y+height,.026*width,.028*width,z,x,bright],
  ],n,{flat:true,warp(p,a,i,j){
    if (i===1) p[3] = j===n-1 ? bright : j%2 ? base : deep;
    if (i===2) p[3] = j===0 ? bright : j%2 ? blend(bright,base,.44) : base;
    if (i===1||i===2) p[1]+=Math.sin(a*2+.27)*height*.174;
  }});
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
