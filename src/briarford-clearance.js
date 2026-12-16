// A local cutaway in front of the player's hero. Work in view space so
// distance, zoom, aspect ratio and resolution all preserve the opening.
// The mask is shared by all parts of one building and both quality tiers.
import * as THREE from 'three';

function revealThrough(material,target) {
  const paint=material.onBeforeCompile, key=material.customProgramCacheKey();
  material.onBeforeCompile=shader=>{
    paint.call(material,shader);
    shader.uniforms.keepViewer={value:target};
    shader.vertexShader='uniform vec4 keepViewer;\nvarying vec4 keepSight;\n'+
      shader.vertexShader.replace('#include <project_vertex>',`
        #include <project_vertex>
        vec3 viewHero=(viewMatrix*vec4(keepViewer.xyz,1.)).xyz;
        keepSight=vec4(0.,0.,-1.,1.);
        if(keepViewer.w>0. && viewHero.z<-.1) {
          // Orthographic gates and the captain share a projection scale.
          // Perspective castles retain the original depth correction.
          float k=isOrthographic?1.:mvPosition.z/viewHero.z;
          // Widen only the shoulders. The same vertical extent keeps
          // low props and arches visible as the captain approaches.
          vec2 offset=(mvPosition.xy-viewHero.xy*k)/vec2(keepViewer.w,1.);
          keepSight=vec4(offset,mvPosition.z-viewHero.z+.94,k);
        }
      `);
    // An opaque screen-door edge avoids sorting the many overlapping
    // tiers and windows. The same pixel passes every layer or none.
    shader.fragmentShader='varying vec4 keepSight;\n'+shader.fragmentShader.replace(
      '#include <clipping_planes_fragment>',`
      #include <clipping_planes_fragment>
      if(keepSight.z>0.) {
        vec2 offset=keepSight.xy/(keepSight.w*vec2(1.24,1.59));
        float r2=dot(offset,offset);
        if(r2<1.75) {
          float stipple=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
          if(stipple>=smoothstep(.96,1.75,r2)) discard;
        }
      }`);
  };
  material.customProgramCacheKey=()=>key+'|briarford-sight';
}

export function protectSight(mesh) {
  const target=new THREE.Vector4(0,0,0,0);
  mesh.userData.keepViewer=target;
  mesh.traverse(o=>{if(o.isMesh) revealThrough(o.material,target);});
  return mesh;
}

// The south standard hangs directly across the way onto the bridge.
// Project the hero's torso onto the cloth's plane, following both camera
// pitch and the lowering of the banner during a capture. The pole, ring
// and ownership colours remain visible even at the closest crossing.
function clothOpacity(origin,cloth,camera,point) {
  if(!point || camera.z<=point.z) return 1;
  const ahead=origin.z+cloth.z-point.z;
  if(ahead<-.25 || ahead>5) return 1;
  const k=ahead/(camera.z-point.z);
  const x=point.x+(camera.x-point.x)*k-(origin.x+cloth.x+.98);
  const y=point.y+1.47+(camera.y-point.y-1.47)*k-(origin.y+cloth.y);
  const gap=Math.max(Math.abs(x)/1.8,Math.abs(y)/2.03);
  const {smoothstep}=THREE.MathUtils;
  return 1-.81*smoothstep(ahead,-.25,.39)*(1-smoothstep(gap,.51,1));
}

export function syncStructureSight(app) {
  if(!app.buildingMeshes) return;
  const hero=app.game.heroes?.[app.myPlayer];
  // Use the presented position after _syncUnits, including a guest’s
  // local movement lead. Never expose a second player's location.
  const model=hero && app.unitMeshes.get(hero.id)?.mesh;
  const point=model?.visible && !hero.dead && !app.game.over &&
    app.mpRole!=='spectator' ? model.position : null;
  if(app.fieldArt?.posts) for(const {group,flag} of app.fieldArt.posts) {
    flag.mesh.material.opacity=clothOpacity(group.position,flag.mesh.position,app.camera.position,point);
  }
  for(const {b,mesh,healthHeight} of app.buildingMeshes.values()) {
    const viewer=mesh.userData.keepViewer;
    if(!viewer) continue;
    if(!point || !mesh.visible || Math.abs(point.x-b.cx)>b.size*.5+4 ||
        point.z>b.cz+b.size*.5 || b.cz-point.z>healthHeight*1.37+b.size) {
      viewer.w=0;
      continue;
    }
    viewer.set(point.x,point.y+1.17,point.z,1);
  }
}
