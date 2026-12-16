// Keep the live shadow, torch and spell lighting. Group the planes around
// a broad key light from the top left of the screen. A narrow gold or violet
// edge helps the fighters stand out against both stone and foliage.
function coat(material) {
  const actor=material.name.startsWith('captain_');
  const metal=material.name==='captain_metal';
  // Retain the heraldry and sight-mask shader hooks. The carved towers
  // already have their own courses of stone, trim and overlapping roofs.
  material.userData.carved=true;
  const previous=material.onBeforeCompile;
  const key=material.customProgramCacheKey();
  material.customProgramCacheKey=()=>`highmere-${actor?material.name:'wall'}-${key}`;
  material.onBeforeCompile=function(shader,renderer) {
    previous.call(this,shader,renderer);
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 planeNormal=normalize(normal);
      float incidence=dot(planeNormal,vec3(-.58,.71,.40));
      float lit=smoothstep(-.06,.18,incidence);
      float edge=1.-clamp(planeNormal.z,0.,1.);
      vec3 fill=mix(vec3(.72,.75,1.14),vec3(1.10,1.045,.96),lit);
      outgoingLight*=fill;
      outgoingLight+=diffuseColor.rgb*vec3(.074,.048,.146)*(1.-lit);
      vec3 edgeLight=mix(vec3(.14,.22,.62),vec3(1.,.62,.21),lit);
      outgoingLight+=edgeLight*smoothstep(.52,.96,edge)*${actor?'.50':'.087'};
      ${metal?'outgoingLight+=vec3(.72,.48,.21)*smoothstep(.86,.94,incidence);':''}
      #include <opaque_fragment>`);
  };
}

// Actors and broken gates are pooled as top-level groups. Process new
// arrivals once without rescanning joints on every animation frame.
export function finishes(world) {
  const seen=new WeakSet();
  function apply(part) {
    const m=part.material;
    if(!m?.isMeshLambertMaterial||!m.vertexColors||m.userData.noPaint||seen.has(m))return;
    coat(m);
    seen.add(m);
  }
  return {
    update(){
      for(const root of world.children)if(!seen.has(root)){
        root.traverse(apply);
        seen.add(root);
      }
    }
  };
}
