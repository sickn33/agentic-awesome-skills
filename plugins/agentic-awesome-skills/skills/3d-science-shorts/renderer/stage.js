import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Sky } from 'three/addons/objects/Sky.js';

import './optics.js';

window.THREE=THREE;
window.OPTICS_REVISION=THREE.REVISION;
window.createLens=(T,renderer,w,h,science)=>{
 if(!renderer.getContext)return (stage,cam)=>renderer.render(stage,cam);
 renderer.outputColorSpace=T.SRGBColorSpace;
 renderer.toneMapping=T.ACESFilmicToneMapping;
 renderer.toneMappingExposure=science?1.09:1;
 let composer,bokeh,backdrop,field;
 function build(stage,camera){
  stage.children.forEach(o=>{if(o.isDirectionalLight||o.isHemisphereLight)o.intensity*=science?2.54:2.9});
  if(science){
    const pm=new T.PMREMGenerator(renderer),space=new RoomEnvironment();
    stage.environment=pm.fromScene(space,.045).texture;
    space.dispose();pm.dispose();
    backdrop=new T.CanvasTexture(document.getElementById('bg'));
    backdrop.colorSpace=T.SRGBColorSpace;backdrop.generateMipmaps=false;backdrop.minFilter=T.LinearFilter;
    stage.background=backdrop;
  }else{
    const sky=new Sky();sky.scale.setScalar(510);sky.name="Atmosphere";sky.renderOrder=-2;sky.material.depthWrite=false;
    const u=sky.material.uniforms;
    u.turbidity.value=3.4;u.rayleigh.value=1.6;u.mieCoefficient.value=.0032;u.mieDirectionalG.value=.77;
    u.sunPosition.value.set(-.86,.365,-.52).normalize();
    stage.add(sky);
  }
  composer=new EffectComposer(renderer);
  const base=new RenderPass(stage,camera);composer.addPass(base);
  bokeh=new BokehPass(stage,camera,{focus:5,aperture:.0011,maxblur:.004});
  composer.addPass(bokeh);
  if(science&&(renderer.capabilities.isWebGL2||renderer.extensions.get('WEBGL_depth_texture'))){
   // The composer swaps the two targets on every pass. Give each its
   // own depth attachment so sampling never reads from the draw target.
   for(const target of [composer.renderTarget1,composer.renderTarget2]){
    target.depthTexture=new T.DepthTexture(w,h,T.UnsignedIntType);
   }
   const gather=window.createParkLens(T,renderer,w,h,T.HalfFloatType);
   field={
    enabled:false,park:false,needsSwap:true,
    setSize(){}, // The portrait canvas has a fixed resolution.
    render(gl,write,read){
     gather(camera,bokeh.uniforms.focus.value,read.texture,read.depthTexture,write,field.park);
    }
   };
   composer.addPass(field);
  }
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(w,h),science?.135:.105,.34,.82));
  composer.addPass(new OutputPass());
  composer.setSize(w,h);
 }
 return (stage,camera,focus,amount,park=false)=>{
  if(!composer)build(stage,camera);
  if(backdrop)backdrop.needsUpdate=true;
  if(field){
   // Re-select the lens for every exposure, including reverse seeks.
   field.park=!!park;
   field.enabled=field.park||window.STORY?.subject==='turtle';
  }
  bokeh.enabled=!field?.enabled;
  bokeh.uniforms.focus.value=focus;
  bokeh.uniforms.aperture.value=science?.00165:.00015;
  bokeh.uniforms.maxblur.value=Math.min(.006,amount*.00056);
  composer.render(0);
 };
};
await import('./engine.js');
await import('./boot.js');
