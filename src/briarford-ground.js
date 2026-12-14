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
    // Inlaid bronze marks the cardinal stones and the four diagonals.
    for(let i=0;i<8;i++) {
      const t=i*Math.PI/4;
      const spoke=(u,v)=>polar(u,t+v);
      quad(0x875b42,.032,spoke(3.81,0),spoke(4.16,-.053),spoke(4.48,0),spoke(4.16,.053));
      quad(0xe1b977,.039,spoke(3.86,0),spoke(4.16,-.042),spoke(4.44,0),spoke(4.16,.042));
    }
    const yard=(u,v)=>[x+dir*u,z+v];
    const paver=(u,v,w,d,c,lift=.021,angle=0)=>{
      const ca=Math.cos(angle),sa=Math.sin(angle);
      const point=(a,b)=>yard(u+a*ca-b*sa,v+b*ca+a*sa);
      const face=(inset,tone,h)=>{
        const a=w*.5-inset,b=d*.5-inset;
        quad(tone,h,point(-a,-b),point(a,-b*.954),point(a*.959,b),point(-a*.933,b*.978));
      };
      face(0,0x765c47,lift);
      face(.017,c,lift+.009);
    };
    for(let side of [-1,1]) {
      // Each ward has its own eight-sided stone plinth and paved path
      // back to the lodge. Keep the foreground open from either team.
      const apron=(i,r)=>yard(6.5+Math.cos(Math.PI*i/4)*r,side*3.5+Math.sin(Math.PI*i/4)*r);
      for(let i=0;i<8;i++) {
        const a=i-.48,b=i+.48;
        quad(slate[(i+1)%5],.019,apron(a,.94),apron(a,1.432),apron(b,1.432),apron(b,.94));
        quad(sand[i%4],.021,apron(a,1.46),apron(a,1.62),apron(b,1.62),apron(b,1.46));
        quad(0xd1ac70,.033,apron(i,1.33),apron(i-.138,1.5),apron(i,1.59),apron(i+.138,1.5));
      }
      for(let row=0;row<5;row++) {
        const u=3.02+.492*row,v=(6.4-.323*row)*side;
        const turn=-.58*side;
        paver(u,v,.568,.386,row%2 ? slate[2] : 0xb49676,.024,turn);
        paver(u+.016,v-.493*side,.541,.346,slate[(row+1)%5],.024,turn+.056*Math.cos(row));
      }
      // A broken stone step and two short parallel curbs replace the
      // old fence over the walkable tiles behind each barracks.
      for(let i=0;i<6;i++) for(const sign of [-1,1]) {
        paver(1.5+sign*1.182,side*(5.27+.481*i),.24,.423,slate[(i+1)%5]);
      }
      for(let i=0;i<4;i++) paver(1.51,side*(4.37+.409*i),1.149,.379,slate[i],.036);
      for(let i=0;i<6;i++) paver(.47+.421*i,side*7.684,.394,.271,sand[i%4]);
      for(let i=0;i<6;i++) paver(4.583+i*.432,side*.926,.414,.198,sand[i%4],.032);
    }
    // The main approach broadens to a sun mosaic between the towers.
    for(let i=0;i<3;i++) for(let j=0;j<3;j++) {
      paver(4.695+i*.47,(j-1)*.573,.46,.535,slate[(i+j*3)%5]);
    }
    for(let i=0;i<8;i++) {
      const t=i*Math.PI/4;
      const at=(angle,r)=>yard(6.47+r*Math.cos(angle),r*Math.sin(angle));
      quad(slate[i%5],.043,at(t,.97),at(t+.784,.97),at(t+.784,.028),at(t,.028));
      quad(0xb6834d,.047,at(t,.865),at(t+.784,.865),at(t+.784,.81),at(t,.81));
      quad(i%2 ? 0xc89e65 : 0xe3bb73,.057,at(t,i%2 ? .514 : .769),at(t+.393,.274),at(t,0),at(t-.393,.274));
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
