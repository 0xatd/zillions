import * as THREE from 'three';

// Swallowtail flags pinned at the hoist. Outline, embroidery and cloth all
// follow the same folds. One mesh per flag, no textures or per-frame objects.
const neutral = 0xb9782f, ally = 0x07958e, enemy = 0xe24550;
const hem = 0xffce67, silver = 0xffefbe;

export function pennant(id) {
  const verts = [], dyes = [], depths = [], weight = [], uv = [], indices = [];
  const column = (x, y, tint, layer) => {
    const i = dyes.length;
    verts.push(x,y,0);
    dyes.push(tint);
    depths.push(layer);
    weight.push(.82+.18*Math.sin(10*x+1.25*y));
    uv.push(x,y);
    return i;
  };
  // The inner field and edging share topology at each seam, including
  // the notch on the fly. Small shaded folds gather along the hoist.
  const rows = [-1,-.89,-.63,-.31,0,.31,.63,.89,1];
  const cols = 16;
  const fly = (x,y) => .075 + x * (1.95 - .365 * (1-Math.abs(y)));
  for (let j=0; j<rows.length-1; j++) {
    const a=rows[j], b=rows[j+1];
    for (let i=0; i<cols; i++) {
      const tint = j === 0 || j === rows.length-2 || i === cols-1 ? hem : 0;
      const p = (u,v) => column(fly(u/cols,v),v*.69,tint,0);
      const k=p(i,a);
      p(i+1,a); p(i+1,b); p(i,b);
      indices.push(k,k+1,k+2,k,k+2,k+3);
    }
  }
  // From the fixed camera, these read as a compass, a mountain or waves.
  const triangle = (a,b,c) => indices.push(...[a,b,c].map(([x,y]) => column(.82+x,y,silver,.036)));
  if (id === 0) {
    const polar = (r,a) => [Math.sin(a)*r,Math.cos(a)*r];
    for (let i=0; i<8; i++) {
      const a = i*Math.PI/4;
      triangle(polar(.125,a-.65),polar(i%2?.29:.48,a),polar(.125,a+.65));
      triangle([0,0],polar(.125,a-.65),polar(.125,a+.65));
    }
  } else if (id === 1) {
    for (const [dx,h] of [[-.25,.16],[.22,.18],[0,.46]])
      triangle([dx-.24,-.28],[dx,h],[dx+.24,-.28]);
  } else {
    for (let j=-1; j<=1; j++) {
      const pt = (n,w) => [n*.1125,j*.271+.066*Math.sin(n*1.28)+w];
      for (let i=-4;i<4;i++) {
        triangle(pt(i,0),pt(i+1,0),pt(i,.115));
        triangle(pt(i+1,0),pt(i+1,.115),pt(i,.115));
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  const pos = new THREE.Float32BufferAttribute(verts,3).setUsage(THREE.DynamicDrawUsage);
  const colors = new THREE.BufferAttribute(new Float32Array(verts.length),3);
  geo.setAttribute('position',pos);
  geo.setAttribute('color',colors);
  geo.setIndex(indices);
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(1,0,0),1.72);
  const mesh = new THREE.Mesh(geo,new THREE.MeshLambertMaterial({ vertexColors:true, side:THREE.DoubleSide }));
  mesh.name = 'post-flag';
  mesh.castShadow = true;
  const pigment = new THREE.Color();
  let dye, tick;
  function update(side, t, reduced) {
    const now = reduced ? 0 : Math.floor(t*28);
    const next = side == null ? neutral : side ? enemy : ally;
    if (next !== dye) {
      dye = next;
      for (let i=0; i<dyes.length; i++) {
        pigment.setHex(dyes[i] || dye).multiplyScalar(weight[i]);
        colors.setXYZ(i,pigment.r,pigment.g,pigment.b);
      }
      colors.needsUpdate = true;
    }
    if (now === tick) return;
    tick = now;
    const phase = now*.132 + 4.8*id;
    for (let i=0; i<dyes.length; i++) {
      const u = uv[i*2], v = uv[i*2+1];
      const fold = Math.sin(u*5.2+v*.46-phase);
      const billow = Math.sin(2.74*u+v*.6-phase*.59);
      pos.setXYZ(i,u-.019*u*fold,v+u*(.045*billow-.045),depths[i]+u*(.093*fold+.046*billow));
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
  }
  update(null,0,true);
  return { mesh, update };
}
