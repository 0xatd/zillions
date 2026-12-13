import * as THREE from 'three';

// Ground setts and joinery are low contrast. Spells, ownership, waves and
// the real capture edge keep their own colors and sit on top of the paving.
// All three courts and both approaches share one opaque draw.
const TAU = 2 * Math.PI;
const sandstone = [0xb49171,0xaa886e,0xb99672,0xb39176,0xac8871,0xbd9a7b];
const basalt = [0x87868a,0x87847d,0x928b82,0x8f887e,0x978878,0x7c7a77];
const oak = [0xa2704a,0x9b7154,0xaa7651,0xa57552,0xab7953,0x946a4b];

export function bannerCourts(map, sites) {
  const xyz = [], colors = [];
  const tone = new THREE.Color();
  let origin;
  function face(hex, lift, p, q, r, s) {
    tone.setHex(hex);
    const point = pair => {
      const x = origin.x + pair[0], z = origin.z + pair[1];
      xyz.push(x, map.groundY(x,z) + lift, z);
      colors.push(tone.r, tone.g, tone.b);
    };
    // Face the sky consistently even on the mirrored approach.
    const diagonal = r;
    if ((q[0]-p[0])*(r[1]-p[1]) > (q[1]-p[1])*(r[0]-p[0])) [q,r] = [r,q];
    point(p); point(q); point(r);
    if (s) face(hex,lift,p,diagonal,s);
  }
  function stone(hex, lift, points, shade = 0x87684d) {
    const [a,b,c,d] = points;
    face(shade, lift, a,b,c,d);
    const mx = (a[0]+b[0]+c[0]+d[0]) * .25, mz = (a[1]+b[1]+c[1]+d[1]) * .25;
    const inset = ([x,z]) => [mx + .952*(x-mx), mz + .928*(z-mz)];
    face(hex, lift+.007, ...points.map(inset));
  }
  const polar = (r,a) => [Math.sin(a)*r,Math.cos(a)*r];
  function band(inner, outer, count, offset, palette, lift, mortar, gap = .009) {
    for (let i=0; i<count; i++) {
      const a = TAU*(i+offset)/count + gap/2, b = a+TAU/count-gap;
      const c = palette[(i*7+(i>>2)+count)%palette.length];
      const corners = [polar(inner,a),polar(outer,a),polar(outer,b),polar(inner,b)];
      if (mortar) stone(c,lift,corners,mortar);
      else face(c,lift,...corners);
    }
  }
  function badge(radius, n, light, dark, angle) {
    for (let i=0; i<n; i++) {
      const a = TAU*i/n+angle;
      const len = i%2 ? radius*.69 : radius;
      face(light,.047,polar(radius*.13,a-.4),polar(len,a),polar(radius*.31,a-Math.PI/n));
      face(dark,.047,polar(radius*.13,a-.4),polar(len,a),polar(radius*.31,a+Math.PI/n));
    }
    band(.03,.31,12,0,[dark],.051,0,0);
    band(.16,.265,12,0,[light],.053,0,0);
  }
  function ridge(r) {
    const dark = 0x666367;
    band(.01, r-.1, 36, 0, [dark], .009, 0, 0);
    for (let row=0; row<6; row++) {
      const inner = .015 + row * .594;
      band(inner,inner+.58,8+4*row,row*.52,basalt,.018,dark);
    }
    band(2.28,2.34,36,.5,[0xb3aba0],.035,0);
    band(3.5,3.67,36,0,[dark],.034,0,0);
    band(3.53,3.59,36,0,[0xc5b397],.04,0);
    badge(2.16,8,0xb5afa3,0x6d727b,0);
  }
  function crossing(r) {
    const dark = 0x886954;
    band(.01,r-.1,36,0,[0x99745a],.008,0,0);
    // A carved compass rose picks out the four roads.
    for (let row=0; row<5; row++) {
      const inner = .012+row*.722;
      band(inner,inner+.71,7+5*row,row*.41,sandstone,.017,dark);
    }
    band(2.8,3.04,36,0,[0x956f52],.031,0,0);
    band(2.87,2.97,36,0,[0xc6a174],.037,0);
    for (let i=0; i<4; i++) {
      const a = i*TAU/4;
      face(0xd0aa7c,.039,polar(2.72,a),polar(2.91,a-.075),polar(3.22,a),polar(2.91,a+.075));
    }
    badge(2.64,8,0xcfad83,0x956f55,0);
  }
  function ford() {
    // Stagger the ends of each broad plank where the circular walkway
    // meets the water. Iron braces sit at both ends of the landing.
    const dark = 0x694935;
    band(.01,3.89,40,0,[dark],.009,0,0);
    for (let j=-7; j<=7; j++) {
      const z=j*.49;
      const span = Math.sqrt(3.86**2-z*z);
      const split = Math.sin(j*91.139)*1.29;
      for (const s of [-1,1]) {
        const start = split+.008*s;
        const pt = (x,y) => [x,z+y];
        const w = span*s;
        stone(oak[(j+12+s*2)%6],.017,[pt(start,-.237),pt(w,-.237),pt(w,.237),pt(start,.237)],dark);
        const grain = .127*Math.sin(61*j+s);
        face(0x8a6244,.028,pt(start+s*.22,grain),pt(w*.92,grain+.022),pt(start+s*.52,grain+.03));
      }
    }
    for (const s of [-1,1]) {
      const x=2.57*s;
      face(dark,.034,[x-.1,-2.8],[x+.1,-2.8],[x+.1,2.8],[x-.1,2.8]);
      for (let i=-5;i<=5;i+=2) {
        const z=i*.49;
        face(0xbd9965,.039,[x-.06,z],[x,z-.078],[x+.06,z],[x,z+.078]);
      }
    }
    for (let j=-1; j<=1; j++) {
      const crest = t => [t*1.86,j*.48+.21*Math.sin(t*4.83)];
      for (let i=-12; i<12; i++) {
        const [x,z]=crest(i/12), [u,v]=crest((i+1)/12);
        face(0xd3a467,.038,[x,z],[u,v],[u,v+.11],[x,z+.11]);
      }
    }
  }
  for (const site of sites) {
    origin = site;
    const north = site.id === 1, south = site.id === 2;
    const r = site.radius;
    if (north) ridge(r);
    else if (south) ford();
    else crossing(r);
    const ring = north ? [0x696266,0x857b72,0x817d78] : south
      ? [0x7e5339,0x95653d,0x704d39] : [0x9c7b5d,0xa98765,0xa58364];
    band(3.69,r-.13,40,.5,ring,.031,north ? 0x524f4e : 0x654734);
    band(3.68,3.755,40,.5,[north ? 0xc0b59e : 0xd0ac74],.043,0);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry,new THREE.MeshLambertMaterial({ vertexColors:true }));
  mesh.receiveShadow = true;
  mesh.name = 'briarford-courts';
  return mesh;
}
