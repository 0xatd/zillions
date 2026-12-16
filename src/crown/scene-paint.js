import * as THREE from 'three';

// One repeatable swatch shared by all the physical surfaces of a room.
// Red controls value, green the warm/cool shift, blue the edge of a daub.
// Wrap the stroke itself so the texture can repeat over a long parapet.
function bristles() {
  const canvas=document.createElement('canvas');
  const n=canvas.width=canvas.height=256;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#808080';
  ctx.fillRect(0,0,n,n);
  let seed=622;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  for(let i=0;i<1950;i++) {
    const x=n*rand(),y=n*rand(),len=(i<410?26:8)*(1+rand());
    const angle=.74+.66*Math.sin(4*Math.PI*x/n)+.53*rand();
    const dx=len*Math.cos(angle),dy=-len*Math.sin(angle);
    const col=`rgb(${Math.floor(255*rand())},${Math.floor(255*rand())},${Math.floor(255*rand())})`;
    const push=.07+.23*rand();
    ctx.globalAlpha=i<410?.68:.37;
    ctx.fillStyle=col;
    for(const u of [x,x>n/2?x-n:x+n])for(const v of [y,y>n/2?y-n:y+n]) {
      if(u<-len||v<-len||u>n+len||v>n+len)continue;
      ctx.beginPath();
      ctx.moveTo(u,v);
      ctx.lineTo(u+dx*.39-dy*push,v+dy*.39+dx*push);
      ctx.lineTo(u+dx,v+dy);
      ctx.lineTo(u+dx*.32+dy*.06,v+dy*.32-dx*.06);
      ctx.lineTo(u+dx*.58+dy*.08,v+dy*.58-dx*.08);
      ctx.lineTo(u+dy*.09,v-dx*.09);
      ctx.fill();
    }
  }
  const texture=new THREE.CanvasTexture(canvas);
  texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
  return texture;
}

function coat(material,texture) {
  const captain=material.name.startsWith('captain_');
  const metal=material.name==='captain_metal';
  // The actors bake poses into their position buffer. Their bind-pose
  // UVs keep brush marks attached to the same fold as a sleeve moves.
  const coords=captain?'uv*.73':'vec2(position.x+.54*position.z,position.y+.68*position.z)*.41';
  const previous=material.onBeforeCompile;
  const key=material.customProgramCacheKey();
  material.customProgramCacheKey=()=>`door-${captain?material.name:'wall'}-${key}`;
  material.onBeforeCompile=function(shader,renderer) {
    previous.call(this,shader,renderer);
    shader.uniforms.brush={value:texture};
    shader.vertexShader='varying vec2 brushUV;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>',`#include <begin_vertex>
      brushUV=${coords};`);
    shader.fragmentShader='varying vec2 brushUV;\nuniform sampler2D brush;\n'+shader.fragmentShader.replace(
      '#include <opaque_fragment>',`
      vec3 daub=texture2D(brush,brushUV).rgb-.5;
      vec3 facingPaint=normalize(normal);
      float lean=dot(facingPaint,vec3(-.62,.68,.39));
      float edgePaint=1.0-clamp(facingPaint.z,0.,1.);
      float lit=smoothstep(-.13,.24,lean+.47*daub.b);
      vec3 cool=vec3(.68,.852,1.08);
      vec3 warm=vec3(1.12,1.035,.918);
      outgoingLight*=mix(cool,warm,lit)*vec3(1.+.45*daub.g,1.,1.-.37*daub.g);
      outgoingLight*=.954+daub.r*.99;
      // Glancing skylight on the shadow side, gilded edges toward the fire.
      vec3 rimPaint=mix(vec3(.07,.23,.27),vec3(.97,.60,.21),lit);
      outgoingLight+=rimPaint*(.85+daub.g)*edgePaint*edgePaint*${captain?'.57':'.135'};
      ${metal?'outgoingLight+=vec3(.63,.47,.24)*smoothstep(.78,.955,lean+.14*daub.r);':''}
      #include <opaque_fragment>`);
  };
}

// Battle actors and broken gates are pooled as top-level groups. Paint
// each new arrival once, without rescanning its joints every frame.
export function finishes(world) {
  const texture=bristles(),seen=new WeakSet();
  function apply(part) {
    const m=part.material;
    if(!m?.isMeshLambertMaterial||!m.vertexColors||m.userData.noPaint||seen.has(m))return;
    coat(m,texture);
    seen.add(m);
  }
  return {
    update(){
      for(const root of world.children)if(!seen.has(root)){
        root.traverse(apply);
        seen.add(root);
      }
    },
    dispose(){texture.dispose();}
  };
}
