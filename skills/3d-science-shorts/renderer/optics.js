/* One depth-aware lens for both local builds. Linear scene depth is read
   from the original render for both axes. The blur never resamples itself
   across time, so seeking through a fast move needs no history buffer. */
window.createParkLens=(T,renderer,w,h,type)=>{
 const scratch=new T.WebGLRenderTarget(w,h,{
   minFilter:T.LinearFilter,magFilter:T.LinearFilter,type,
   depthBuffer:false,stencilBuffer:false
 });
 const scene=new T.Scene(),eye=new T.OrthographicCamera(-1,1,1,-1,0,1);
 const uniforms={
   colorMap:{value:null},depthMap:{value:null},axis:{value:new T.Vector2()},
   clipRange:{value:new T.Vector2()},focusDepth:{value:1},focusBand:{value:1},falloff:{value:new T.Vector2()}
 };
 const material=new T.ShaderMaterial({
   depthWrite:false,depthTest:false,toneMapped:false,blending:T.NoBlending,uniforms,
   vertexShader:`
    varying vec2 uv0;
    void main(){uv0=uv; gl_Position=vec4(position.xy,0.0,1.0);}`,
   fragmentShader:`
    varying vec2 uv0;
    uniform highp sampler2D colorMap,depthMap;
    uniform vec2 axis,clipRange,falloff;
    uniform float focusDepth,focusBand;

    // Negative on the near side. The clear depth of sky maps to the
    // far plane and blends with distant leaves, never with the animal.
    float circle(vec2 p){
      float d=texture2D(depthMap,p).r;
      float z=clipRange.x*clipRange.y/mix(clipRange.y,clipRange.x,d);
      float gap=z-focusDepth;
      float outside=max(0.0,abs(gap)-focusBand);
      return sign(gap)*smoothstep(0.0,gap<0.0?falloff.x:falloff.y,outside/max(z,0.001));
    }
    void main(){
      vec4 source=texture2D(colorMap,uv0);
      float coc=circle(uv0);
      float radius=abs(coc)*(coc<0.0?23.0:27.0);
      if(radius<0.45){gl_FragColor=source;return;}
      vec4 sum=source;
      float weight=1.0;
      vec2 stride=axis*(radius/10.0);
      float edge=min(0.23,abs(coc)*0.55);
      for(int i=-10;i<=10;i++){
        if(i==0)continue;
        float j=float(i);
        vec2 p=uv0+stride*j;
        float other=circle(p);
        // Reject light from a sharp or nearer silhouette in the far
        // gather. A small amount of the ground can show through an
        // out-of-focus foreground blade on the near side.
        float coverage=smoothstep(0.0,edge,other*sign(coc));
        if(coc<0.0)coverage=mix(0.19,1.0,coverage);
        float k=coverage*exp(-0.022*j*j);
        sum+=texture2D(colorMap,p)*k;
        weight+=k;
      }
      gl_FragColor=sum/weight;
    }`
 });
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),material);
 quad.frustumCulled=false;scene.add(quad);
 const scale=w/1080;
 return function gather(camera,distance,color,depth,output,park=true){
   const width=2*distance*Math.tan(camera.fov*Math.PI/360)*camera.aspect;
   // Large setups hold both the kneeling keeper and the near side of
   // the shell. Tighten this band in proportion to the framed width.
   // Hold the tool and both eyelets in focus. The clinic background
   // softens faster than an approaching wrist or the near wheel.
   uniforms.focusBand.value=park?.16+.16*width+.016*width*width:.18+.16*width+.02*width*width;
   uniforms.falloff.value.set(park?.34:.46,park?.34:.255);
   uniforms.focusDepth.value=distance;
   uniforms.clipRange.value.set(camera.near,camera.far);
   uniforms.depthMap.value=depth;
   uniforms.colorMap.value=color;
   uniforms.axis.value.set(scale/w,0);
   renderer.setRenderTarget(scratch);renderer.render(scene,eye);
   uniforms.colorMap.value=scratch.texture;
   uniforms.axis.value.set(0,scale/h);
   renderer.setRenderTarget(output);renderer.render(scene,eye);
 };
};

/* Compact depth-aware lens for the bundled Three.js build. No external textures. */
window.createLens=function(T,renderer,w,h,linear){
  const direct=(scene,camera)=>renderer.render(scene,camera);
  if(!renderer.getContext||!(renderer.capabilities.isWebGL2||renderer.extensions.get('WEBGL_depth_texture')))return direct;
  const target=new T.WebGLRenderTarget(w,h,{minFilter:T.LinearFilter,magFilter:T.LinearFilter,format:T.RGBAFormat,depthBuffer:true});
  target.depthTexture=new T.DepthTexture(w,h,T.UnsignedShortType);
  const scene=new T.Scene(),eye=new T.OrthographicCamera(-1,1,1,-1,0,1);
  const u={rgbTex:{value:target.texture},depthTex:{value:target.depthTexture},invSize:{value:new T.Vector2(1/w,1/h)},
    nearFar:{value:new T.Vector2()},focusDistance:{value:1},aperture:{value:1},linearInput:{value:linear?1:0}};
  const mat=new T.ShaderMaterial({uniforms:u,depthWrite:false,depthTest:false,
    vertexShader:`varying vec2 coords;
      void main(){coords=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`uniform sampler2D rgbTex,depthTex;
      varying vec2 coords;
      uniform vec2 invSize,nearFar;
      uniform float focusDistance,aperture,linearInput;
      float metres(vec2 p){
        float z=texture2D(depthTex,p).r;
        return nearFar.x*nearFar.y/(nearFar.y-z*(nearFar.y-nearFar.x));
      }
      void main(){
        float z=metres(coords);
        float blur=smoothstep(.15,.87,abs(z-focusDistance)/max(z,.04))*aperture;
        vec4 centre=texture2D(rgbTex,coords);
        vec4 c=centre*2.0;
        vec3 glow=vec3(0.);
        float ao=0.,weight=2.;
        vec2 ray=vec2(1.,0.);
        for(int i=0;i<12;i++){
          float r=sqrt((float(i)+.5)/12.);
          ray=mat2(-.73737,.67549,-.67549,-.73737)*ray;
          vec2 offset=invSize*ray*r;
          vec2 tap=coords+offset*(.82+blur);
          float delta=(z-metres(tap))/max(.01,z);
          float f=1.-.94*smoothstep(.07,.22,delta);
          c+=texture2D(rgbTex,tap)*f;weight+=f;
          float d=(z-metres(coords+offset*11.))/max(.01,z);
          ao+=smoothstep(.004,.023,d)*(1.-smoothstep(.047,.14,d));
          vec3 halo=texture2D(rgbTex,coords+offset*14.).rgb;
          glow+=max(halo-vec3(.69),vec3(0.));
        }
        c/=weight;
        c.rgb=c.rgb*(1.-ao*.025)+glow*.022;
        if(linearInput>.5)c.rgb=pow(max(vec3(0.),c.rgb),vec3(.455));
        float Y=dot(c.rgb,vec3(.21,.72,.07));
        c.rgb=mix(vec3(Y),c.rgb,linearInput>.5?.83:.92);
        gl_FragColor=vec4(c.rgb,c.a);
      }`
  });
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),mat);quad.frustumCulled=false;scene.add(quad);
  let gather,parkColor;
  return function(stage,camera,distance,aperture,park=false){
    u.nearFar.value.set(camera.near,camera.far);u.focusDistance.value=distance;u.aperture.value=aperture;
    renderer.setRenderTarget(target);renderer.render(stage,camera);
    u.rgbTex.value=target.texture;
    if(park||window.STORY?.subject==='turtle'){
      if(!gather){
        gather=window.createParkLens(T,renderer,w,h,T.UnsignedByteType);
        parkColor=new T.WebGLRenderTarget(w,h,{depthBuffer:false,stencilBuffer:false});
      }
      gather(camera,distance,target.texture,target.depthTexture,parkColor,park);
      // Preserve the classic output pass, including ambient occlusion,
      // highlights and gamma, without applying a second defocus radius.
      u.rgbTex.value=parkColor.texture;u.aperture.value=0;
    }
    renderer.setRenderTarget(null);renderer.render(scene,eye);
  };
};
