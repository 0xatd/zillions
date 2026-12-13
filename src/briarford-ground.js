import * as THREE from 'three';

// Flat, broken rings of paving around the two Keeps. Each stone follows
// the terrain and belongs to the same draw, including the road inlays.
export function courtyards(map) {
  const xyz = [], colors = [];
  const slate = [0x716d6e,0x85807b,0x938679,0x877d74,0x9e9386];
  const sand = [0xb38e64,0xc1a177,0xb39a78,0xd1b38a];
  const pigment = new THREE.Color();
  function quad(color, lift, a,b,c,d) {
    pigment.setHex(color);
    for (const [x,z] of [a,b,c,c,d,a]) {
      xyz.push(x,map.groundY(x,z)+lift,z);
      colors.push(pigment.r,pigment.g,pigment.b);
    }
  }
  for (const {x,z} of map.sites) {
    const dir = x < map.size/2 ? 1 : -1;
    const polar = (r,t) => [x+dir*r*Math.cos(t),z+r*Math.sin(t)];
    // Narrow inset seams reveal the packed-earth approach underneath.
    for (let row=0;row<5;row++) {
      const count = 24+4*row, size = 2*Math.PI/count, r = 2.33+.43*row;
      for (let i=0;i<count;i++) {
        const a = size*(i+row*.5), b = a+size-.013;
        const color = row===4 ? sand[i%4] : slate[(17*i+row)%5];
        quad(color,.026,polar(r,a),polar(r+.396,a),polar(r+.396,b),polar(r,b));
      }
    }
    for (let side of [-1,1]) {
      for (let i=0;i<9;i++) {
        const dx=dir*(i*.59+4.35), zz=side*(.83+.064*Math.cos(i*4));
        const pt=(u,v)=>[x+dx+dir*u,z+zz+side*v];
        quad(i%3 ? 0x9a8770 : 0xc1955c,.042,pt(0,0),pt(.56,0),pt(.54,.23),pt(.05,.21));
      }
      // A low stone stair to each barracks, broken up toward the threshold.
      for (let i=0;i<4;i++) {
        const pt=(u,v)=>[x+dir*(1.5+u),z+side*(4.16+i*.4+v)];
        quad(slate[i],.04,pt(-.62,0),pt(.62,0),pt(.56,.32),pt(-.56,.32));
      }
    }
    for (let i=0;i<4;i++) {
      const a=i*Math.PI/2;
      const rosette=(angle,r)=>[x+dir*(6.52+r*Math.cos(angle)),z+r*Math.sin(angle)];
      quad(0xe9bf77,.05,rosette(a,.82),rosette(a+.78,.28),rosette(a,0),rosette(a-.78,.28));
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  const mesh = new THREE.Mesh(geo,new THREE.MeshLambertMaterial({side:THREE.DoubleSide,vertexColors:true}));
  geo.computeVertexNormals();
  mesh.receiveShadow = true;
  mesh.name = 'briarford-courtyards';
  return mesh;
}

// Soft contact on Low as well as High. One instanced shape for actors
// and structures. Never write a hidden unit's position to the shadow pass.
function shadowBatch() {
  const verts = [], rgba = [];
  const bands = [[0,.48],[.54,.31],[1,0]];
  function point(i, band) {
    const [size, opacity] = bands[band], a = i*Math.PI/7;
    verts.push(Math.cos(a)*size,0,Math.sin(a)*size*.74);
    rgba.push(.028,.031,.044,opacity);
  }
  for (let i=0;i<14;i++) {
    point(i,0); point(i+1,1); point(i,1);
    point(i,1); point(i+1,1); point(i+1,2);
    point(i,1); point(i+1,2); point(i,2);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(rgba,4));
  const mat = new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false});
  const mesh = new THREE.InstancedMesh(geo,mat,192);
  mesh.name = 'briarford-contact';
  mesh.frustumCulled = false;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.renderOrder = -1;
  mesh.raycast = () => {};
  return {mesh, matrix:new THREE.Matrix4()};
}

export function groundContact(app,canSee) {
  const {game,fieldArt:field,map} = app;
  if (!field.contact) {
    field.contact = shadowBatch();
    field.root.add(field.contact.mesh);
  }
  const {mesh,matrix} = field.contact;
  mesh.count = 0;
  const place = (x,z,r) => {
    if (mesh.count >= mesh.instanceMatrix.count) return;
    matrix.makeScale(r,1,r);
    matrix.setPosition(x-r*.19,map.groundY(x,z)+.066,z-r*.11);
    mesh.setMatrixAt(mesh.count++,matrix);
  };
  for (const b of game.buildings) if (b.alive && (b.kind === 'hq' || canSee({x:b.cx,z:b.cz})))
    place(b.cx,b.cz,b.size*1.09);
  for (const actors of [game.units,game.zombies]) for (const u of actors) {
    if (u.dead || !canSee(u)) continue;
    place(u.x,u.z,u.hero ? 1.17 : .67);
  }
  mesh.instanceMatrix.needsUpdate = true;
}
