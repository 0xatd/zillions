import * as T from 'three';

// Keep the speaker and their near hand in focus. Use the real depth
// buffer to feather distant lights and battlements without blurring
// silhouettes or rendering another copy of the scene.
export function lens(renderer,camera) {
  const depth=new T.DepthTexture(2,1);
  const target=new T.WebGLRenderTarget(2,1,{depthTexture:depth,samples:2,colorSpace:T.SRGBColorSpace});
  const focus={value:1};
  const shader=new T.ShaderMaterial({
    uniforms:{focus,color:{value:target.texture},depth:{value:depth},clip:{value:new T.Vector2(camera.near,camera.far)}},
    depthTest:false,depthWrite:false,
    vertexShader:`
      varying vec2 frame;
      void main(){
        frame=uv;
        gl_Position=vec4(position.xy,0.,1.);
      }`,
    fragmentShader:`
      varying vec2 frame;
      uniform sampler2D color;
      uniform sampler2D depth;
      uniform vec2 clip;
      uniform float focus;
      void main() {
        float z=texture2D(depth,frame).x;
        float distanceToLens=clip.x*clip.y/mix(clip.y,clip.x,z);
        float radius=smoothstep(.04,.21,1./focus-1./distanceToLens);
        vec3 light=texture2D(color,frame).rgb;
        if(radius>.02){
          vec2 tap=vec2(0.,.0032)*radius;
          for(int i=1;i<=12;i++){
            tap=mat2(-.737,.676,-.676,-.737)*tap;
            vec2 p=frame+tap*vec2(.5,1.)*sqrt(float(i));
            light+=texture2D(color,p).rgb;
          }
          light/=13.;
          float value=dot(light,vec3(.23,.69,.08));
          light=mix(light,mix(vec3(value),light,.87)*.67,radius);
        }
        vec2 corner=(frame-.5)*vec2(1.1,1.);
        float vignette=1.-smoothstep(.04,.59,dot(corner,corner))*.53;
        gl_FragColor=vec4(light*vignette,1.);
        #include <colorspace_fragment>
      }`
  });
  const screen=new T.Mesh(new T.PlaneGeometry(2,2),shader);
  screen.frustumCulled=false;
  return {
    draw(world,w,h,distance){
      target.setSize(w,h);
      focus.value=distance;
      renderer.setRenderTarget(target);
      renderer.render(world,camera);
      renderer.setRenderTarget(null);
      renderer.render(screen,camera);
    },
    dispose(){
      target.dispose();
      screen.geometry.dispose();
      shader.dispose();
    }
  };
}
