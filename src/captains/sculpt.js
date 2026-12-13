// Briarford's figure workshop. Profiles are measured in local Y-up space.
// Keep each fold, inset and carved edge in the same indexed surface as the
// rest of its finish. All pivots share three draw calls, including the gear.
import * as THREE from 'three';
import { paintGrain } from './finish.js';

export const TAU = Math.PI * 2;
export const sides = [-1, 1];
export const mix = (a, b, u) => a + (b - a) * u;
export const shade = (c, f) => new THREE.Color(c).multiplyScalar(f);
export const blend = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), t);

export function joint(parent, name, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const part = new THREE.Group();
  part.name = name;
  part.position.set(x, y, z);
  part.rotation.set(rx, ry, rz, 'YXZ');
  if (parent.userData.drape) part.userData.drape = true;
  parent.add(part);
  return part;
}

export function fabricJoint(...args) {
  const part = joint(...args);
  part.userData.drape = true;
  return part;
}

const rgb = new THREE.Color();
export class Surface {
  constructor() {
    this.points = [];
    this.colors = [];
    this.indices = [];
  }

  vertex(p, c) {
    const i = this.points.length / 3;
    this.points.push(p[0], p[1], p[2]);
    rgb.set(p[3] ?? c);
    this.colors.push(rgb.r, rgb.g, rgb.b);
    return i;
  }

  // Project fine embroidery onto the triangle directly beneath it. This
  // keeps the thread attached to the moving fold even in a profile view.
  depthAt(x,y,front=true) {
    const p=this.points, faces=this.indices;
    let best=front ? -Infinity : Infinity;
    for(let i=0;i<faces.length;i+=3) {
      const a=faces[i]*3, b=faces[i+1]*3, d=faces[i+2]*3;
      const ux=p[b]-p[a], uy=p[b+1]-p[a+1];
      const vx=p[d]-p[a], vy=p[d+1]-p[a+1];
      const det=ux*vy-uy*vx;
      if(Math.abs(det)<1e-10) continue;
      const dx=x-p[a], dy=y-p[a+1];
      const u=(dx*vy-dy*vx)/det, v=(dy*ux-dx*uy)/det;
      if(u<-.0001||v<-.0001||u+v>1.0001)continue;
      const z=p[a+2]*(1-u-v)+p[b+2]*u+p[d+2]*v;
      best=front ? Math.max(best,z) : Math.min(best,z);
    }
    if(!Number.isFinite(best)) throw new RangeError('Embroidery outside garment');
    return best;
  }

  // A row of points starts on the forward meridian and wraps clockwise
  // from above. Open patches also serve for hand-painted hems and faces.
  patch(c, rows, { closed = false, caps = false, flat = false, flip = false } = {}) {
    const n = rows[0].length;
    const grid = flat ? rows : rows.map(row => row.map(p => this.vertex(p, c)));
    const triangle = (a, b, d) => {
      if (flat) {
        a = this.vertex(a, c);
        b = this.vertex(b, c);
        d = this.vertex(d, c);
      }
      this.indices.push(a, flip ? d : b, flip ? b : d);
    };
    for (let i = 1; i < grid.length; i++) {
      const lo = grid[i - 1], hi = grid[i];
      for (let j = 0; j < (closed ? n : n - 1); j++) {
        const k = (j + 1) % n;
        triangle(lo[j], lo[k], hi[j]);
        triangle(hi[j], lo[k], hi[k]);
      }
    }
    if (caps) {
      const lo = grid[0], hi = grid[grid.length - 1];
      for (let i = 2; i < n; i++) {
        triangle(lo[0], lo[i], lo[i - 1]);
        triangle(hi[0], hi[i - 1], hi[i]);
      }
    }
  }

  triangle(c, a, b, d) {
    this.indices.push(this.vertex(a, c), this.vertex(b, c), this.vertex(d, c));
  }

  facet(c, perimeter, peak) {
    const edge = perimeter.map(p => this.vertex(p, c));
    const center = this.vertex(peak, c);
    for (let i = 0; i < edge.length; i++) {
      this.indices.push(edge[i], edge[(i + 1) % edge.length], center);
    }
  }

  // Rows: elevation, half width, half depth, forward shift, side shift, tint.
  stack(c, rings, n = 8, options = {}) {
    const { arc = TAU, start = 0, warp } = options;
    const closed = arc === TAU;
    const rows = rings.map(([y, w, d = w, z = 0, x = 0, tint = c], i) => {
      const row = [];
      for (let j = 0; j < (closed ? n : n + 1); j++) {
        const a = start + j / n * arc;
        const p = [x + w * Math.sin(a), y, z + d * Math.cos(a), tint];
        if (warp) warp(p, a, i, j);
        row.push(p);
      }
      return row;
    });
    this.patch(c, rows, { closed, caps: closed, ...options });
  }

  oval(c, x, y, z, w, h = w, d = w, n = 8, rings = 5, options) {
    const rows = [];
    for (let i = 0; i < rings; i++) {
      const a = ((i + .5) / rings - .5) * Math.PI;
      rows.push([y + h * Math.sin(a), w * Math.cos(a), d * Math.cos(a), z, x]);
    }
    this.stack(c, rows, n, options);
  }

  // Cross sections follow a 3D spine. Keep the wide axis parallel to
  // its previous direction for a smooth turn around a horn or hair lock.
  // Rows: x, y, z, half width, half depth, tint.
  tube(c, spine, n = 6, options = {}) {
    const wide = new THREE.Vector3(...(options.axis || [1, 0, 0]));
    const out = new THREE.Vector3(), tangent = new THREE.Vector3();
    const rows = spine.map(([x, y, z, w, d = w, tint = c], i) => {
      const prev = spine[Math.max(0, i - 1)];
      const next = spine[Math.min(spine.length - 1, i + 1)];
      tangent.set(next[0] - prev[0], next[1] - prev[1], next[2] - prev[2]).normalize();
      out.crossVectors(wide, tangent);
      if (out.lengthSq() < .00001) {
        wide.set(0, 1, 0);
        if (Math.abs(tangent.y) > .9) wide.set(1, 0, 0);
        out.crossVectors(wide, tangent);
      }
      out.normalize();
      wide.crossVectors(tangent, out).normalize();
      const row = [];
      for (let j = 0; j < n; j++) {
        const a = (options.start || 0) + j / n * TAU;
        const u = Math.sin(a) * w, v = Math.cos(a) * d;
        const p = [x + wide.x * u + out.x * v, y + wide.y * u + out.y * v, z + wide.z * u + out.z * v, tint];
        if (options.warp) options.warp(p, a, i, j);
        row.push(p);
      }
      return row;
    });
    this.patch(c, rows, { closed: true, caps: true, ...options });
  }
}

// Warm reflected light in the shadow planes, a pale edge on grazing angles.
// Vertex paint controls local contrast. Both material tiers use the same
// finish, including the less expensive Lambert version on Low.
function reflectedLight(shader) {
  shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
    float fold = 1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0);
    outgoingLight += diffuseColor.rgb * (vec3(.25, .24, .27) + fold * fold * .39);
    #include <opaque_fragment>
  `);
}

function finish(kind) {
  const params = { vertexColors: true, side: THREE.DoubleSide, name: 'captain_' + kind };
  if (kind === 'light') return new THREE.MeshBasicMaterial(params);
  const material = new THREE.MeshLambertMaterial(params);
  const metal = kind === 'metal';
  material.userData = { tiered: true, pbrRoughness: metal ? .38 : .82,
    pbrMetalness: metal ? .36 : .01, pbrEnv: metal ? .88 : .32 };
  paintGrain(material, metal);
  material.onBeforeCompile = reflectedLight;
  return material;
}

// Transforms are baked once per pose into a few compact buffers. This
// keeps the exact same deforming surface for shadows, the player outline
// and the terrain-occlusion cue, without a draw call for every joint.
function assemble(root, kind, parts) {
  const coords = [], colors = [], indices = [], runs = [];
  for (const [pivot, layers] of parts) {
    const surface = layers[kind];
    if (!surface.points.length) continue;
    const start = coords.length;
    for (const i of surface.indices) indices.push(start / 3 + i);
    coords.push(...surface.points);
    colors.push(...surface.colors);
    let bend = null;
    if (layers.bend) {
      // Blend one additional joint into long panels. Derive all vertex
      // weights at bind time so the trim and the cloth share the curve.
      const { child, weight } = layers.bend;
      child.updateMatrix();
      const weights = new Float32Array(surface.points.length / 3);
      for (let j=0, i=0; j<weights.length; j++, i+=3) {
        weights[j] = weight(surface.points[i],surface.points[i+1],surface.points[i+2]);
      }
      bend = { child, weights, bind:child.matrix.clone().invert() };
    }
    runs.push({ pivot, start, end: coords.length, bend });
  }
  if (!indices.length) return null;
  const geometry = new THREE.BufferGeometry();
  const position = new THREE.Float32BufferAttribute(coords, 3);
  geometry.setAttribute('position', position);
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const uv = [];
  for(let i=0;i<coords.length;i+=3) {
    uv.push(1.47*coords[i]+.94*coords[i+2],1.38*coords[i+1]+.61*coords[i+2]);
  }
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0,1,0),0);
  const normal = geometry.getAttribute('normal');
  const xyz = position.array, nrm = normal.array;
  const orig = xyz.slice(), dirs = nrm.slice();
  position.setUsage(THREE.DynamicDrawUsage);
  normal.setUsage(THREE.DynamicDrawUsage);
  const mesh = new THREE.Mesh(geometry, finish(kind));
  mesh.name = 'surface_' + kind;
  mesh.castShadow = mesh.receiveShadow = kind !== 'light';
  root.add(mesh);
  const matrix = new THREE.Matrix4(), norm = new THREE.Matrix3();
  return function update(inverse) {
    for (const { pivot, start, end, bend } of runs) {
      const m = matrix.multiplyMatrices(inverse, pivot.matrixWorld).elements;
      const n = norm.getNormalMatrix(matrix).elements;
      for (let i = start; i < end; i += 3) {
        const x = orig[i], y = orig[i + 1], z = orig[i + 2];
        xyz[i]     = m[0]*x + m[4]*y + m[8]*z + m[12];
        xyz[i + 1] = m[1]*x + m[5]*y + m[9]*z + m[13];
        xyz[i + 2] = m[2]*x + m[6]*y + m[10]*z + m[14];
        const u = dirs[i], v = dirs[i + 1], w = dirs[i + 2];
        nrm[i]     = n[0]*u + n[3]*v + n[6]*w;
        nrm[i + 1] = n[1]*u + n[4]*v + n[7]*w;
        nrm[i + 2] = n[2]*u + n[5]*v + n[8]*w;
      }
      const baseX = m[12], baseZ = m[14];
      if (bend) {
        matrix.multiplyMatrices(inverse, bend.child.matrixWorld).multiply(bend.bind);
        norm.getNormalMatrix(matrix);
        for (let i=start, j=0; i<end; i+=3, j++) {
          const k = bend.weights[j];
          if (!k) continue;
          const x = orig[i], y = orig[i+1], z = orig[i+2];
          const u = dirs[i], v = dirs[i+1], w = dirs[i+2];
          xyz[i]   = mix(xyz[i],   m[0]*x + m[4]*y + m[8]*z + m[12], k);
          xyz[i+1] = mix(xyz[i+1], m[1]*x + m[5]*y + m[9]*z + m[13], k);
          xyz[i+2] = mix(xyz[i+2], m[2]*x + m[6]*y + m[10]*z + m[14], k);
          nrm[i]   = mix(nrm[i],   n[0]*u + n[3]*v + n[6]*w, k);
          nrm[i+1] = mix(nrm[i+1], n[1]*u + n[4]*v + n[7]*w, k);
          nrm[i+2] = mix(nrm[i+2], n[2]*u + n[5]*v + n[8]*w, k);
        }
      }
      if (!pivot.userData.drape) continue;
      // Let a hem gather and spread over the floor as the knees give.
      // Apply the same contact to stitching, trim and attached ornaments.
      for (let i=start; i<end; i+=3) {
        if (xyz[i+1] >= .0625) continue;
        const depth = .0625 - xyz[i+1];
        const dx = xyz[i] - baseX, dz = xyz[i+2] - baseZ;
        const slip = Math.min(.651, depth * .71 / Math.sqrt(.045 + dx*dx + dz*dz));
        xyz[i] += dx * slip;
        xyz[i+1] = .0625 / (1 + 16 * depth);
        xyz[i+2] += dz * slip;
      }
    }
    position.needsUpdate = normal.needsUpdate = true;
    // A moving surface is tested against the camera and shadow frusta.
    // Measure one sphere about chest height from the already packed data,
    // avoiding a second scan for a temporary box on every render pass.
    let radiusSq = 0;
    for (let i=0; i<xyz.length; i+=3) {
      const x=xyz[i], y=xyz[i+1]-1, z=xyz[i+2];
      radiusSq = Math.max(radiusSq, x*x+y*y+z*z);
    }
    geometry.boundingSphere.center.set(0,1,0);
    geometry.boundingSphere.radius = Math.sqrt(radiusSq)+.001;
    geometry.boundingBox = null;
  };
}

export function workshop(root) {
  const layers = new Map();
  function paint(part) {
    if (!layers.has(part)) layers.set(part, {
      cloth: new Surface(), metal: new Surface(), light: new Surface(),
    });
    return layers.get(part);
  }
  function bind() {
    const update = ['cloth', 'metal', 'light'].map(kind => assemble(root, kind, layers)).filter(Boolean);
    const inverse = new THREE.Matrix4();
    layers.clear();
    return () => {
      root.updateMatrixWorld(true);
      inverse.copy(root.matrixWorld).invert();
      for (const draw of update) draw(inverse);
    };
  }
  return { paint, bind };
}
