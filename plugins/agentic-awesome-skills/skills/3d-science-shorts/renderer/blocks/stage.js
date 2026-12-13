import {draw,moveCamera} from './camera.js';
import {createClock} from './timing.js';
// One camera and light rig for every story, including overlapping shots.
import * as T from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import * as coast from './coast.js';
import * as crew from './crew.js';
import * as machines from './machines.js';
import {registry,makeStage} from './registry.js';
import '../optics.js';
import * as clinic from './clinic.js';
const W=1080,H=1920,film=window.STORY;
const gl=new T.WebGLRenderer({canvas:document.getElementById('gl'),antialias:true,preserveDrawingBuffer:true});
gl.setSize(W,H,false);
gl.toneMapping=T.ACESFilmicToneMapping;
gl.toneMappingExposure=1.04;
gl.shadowMap.enabled=true;
gl.shadowMap.type=T.PCFSoftShadowMap;
const pm=new T.PMREMGenerator(gl),room=new RoomEnvironment();
const env=pm.fromScene(room,.05).texture;
room.dispose();pm.dispose();
const fx=document.getElementById('fx').getContext('2d');
const sky=document.getElementById('bg').getContext('2d'),dawn=sky.createLinearGradient(0,0,0,H);
for(const [stop,col] of [[0,'#42749c'],[.28,'#84b4cd'],[.47,'#f2d4b8'],[.58,'#b4cbd3'],[1,'#47677e']])dawn.addColorStop(stop,col);
sky.fillStyle=dawn;sky.fillRect(0,0,W,H);
const horizon=new T.CanvasTexture(sky.canvas);
horizon.colorSpace=T.SRGBColorSpace;
const owners=registry([coast,crew,machines,clinic]);
function make(){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(52,W/H,.035,550);
 scene.background=horizon;scene.environment=env;
 const mist=new T.FogExp2(0xadbfcc,.003);
 scene.fog=mist;
 const key=new T.DirectionalLight(0xfff1de,2.32);
 key.castShadow=true;key.shadow.mapSize.set(2048,2048);
 scene.add(new T.HemisphereLight(0xcfe8ff,0x95705a,1.10),key,key.target);
 const set=makeStage(T,scene,film,owners,moveCamera);
 return {scene,camera,key,mist,set};
}
const composer=new EffectComposer(gl);
const base=new RenderPass(new T.Scene(),new T.PerspectiveCamera());
composer.addPass(base);
for(const target of [composer.renderTarget1,composer.renderTarget2])target.depthTexture=new T.DepthTexture(W,H,T.UnsignedIntType);
const lens=window.createParkLens(T,gl,W,H,T.HalfFloatType);
// Estimate ambient visibility from the original full-resolution depth buffer.
// Only sample nearby surfaces. Reconstruct the local tangent using the nearer
// neighbour on each axis so an edge cannot cast a dark halo across the sky.
const shaded=new T.WebGLRenderTarget(W,H,{type:T.HalfFloatType,depthBuffer:false});
const occlusion=new T.ShaderMaterial({
 depthTest:false,depthWrite:false,toneMapped:false,blending:T.NoBlending,
 uniforms:{beauty:{value:null},zBuffer:{value:null},nearFar:{value:new T.Vector2()},
   pixel:{value:new T.Vector2(1/W,1/H)},frustum:{value:new T.Vector2()}},
 vertexShader:`varying vec2 coord;
 void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:`varying vec2 coord;
 uniform highp sampler2D beauty,zBuffer;
 uniform vec2 nearFar,pixel,frustum;
 vec3 viewPoint(vec2 p){
   float d=texture2D(zBuffer,p).x;
   float z=nearFar.x*nearFar.y/mix(nearFar.y,nearFar.x,d);
   return vec3((p*2.-1.)*frustum*z,-z);
 }
 vec3 tangentAt(vec3 p,vec2 stepUV){
   vec3 a=viewPoint(coord+stepUV)-p,b=p-viewPoint(coord-stepUV);
   return abs(a.z)<abs(b.z)?a:b;
 }
 void main(){
   vec4 lit=texture2D(beauty,coord);
   vec3 p=viewPoint(coord);
   if(-p.z>.99*nearFar.y){gl_FragColor=lit;return;}
   vec3 dx=tangentAt(p,vec2(pixel.x,0.)),dy=tangentAt(p,vec2(0.,pixel.y));
   vec3 n=cross(dx,dy); n*=inversesqrt(max(1.e-24,dot(n,n)));
   float theta=6.2831853*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
   vec2 ray=vec2(cos(theta),sin(theta));
   float occ=0.;
   float reach=max(.0001,-p.z*frustum.y*pixel.y*78.);
   for(int i=0;i<16;++i){
     float f=(float(i)+.5)/16.;
     vec2 q=coord+pixel*ray*(2.+30.*f*f);
     vec3 v=viewPoint(q)-p;
     float d=max(length(v),.000001);
     float edge=step(0.,min(min(q.x,q.y),min(1.-q.x,1.-q.y)));
     occ+=edge*max(dot(v,n)/d-.115,0.)*(1.-smoothstep(.15,1.,d/reach));
     ray=mat2(-.737369,.67549,-.67549,-.737369)*ray;
   }
   float glow=smoothstep(.72,2.,max(lit.r,max(lit.g,lit.b)));
   lit.rgb*=1.-min(.36,occ*(.091-.063*glow));
   gl_FragColor=lit;
 }`
});
const visibilityQuad=new FullScreenQuad(occlusion);
function ambient(renderer,read,cam){
 const u=occlusion.uniforms,r=Math.tan(cam.fov*Math.PI/360);
 u.nearFar.value.set(cam.near,cam.far);u.frustum.value.set(r*cam.aspect,r);
 u.beauty.value=read.texture;u.zBuffer.value=read.depthTexture;
 renderer.setRenderTarget(shaded);visibilityQuad.render(renderer);
 return shaded.texture;
}
let focus,depthMix;
composer.addPass({enabled:true,needsSwap:true,setSize(){},render(renderer,write,read){
 const cam=base.camera;
 // Measure depth in subject-relative units so the same lens works on streets and pipe sections.
 // Outdoor shots need both the near observer and the distant crest to read.
 const depth=z=>3.5*z/(focus*(1-depthMix)+z*depthMix);
 lens({near:depth(cam.near),far:depth(cam.far),aspect:cam.aspect,fov:cam.fov},3.5,ambient(renderer,read,cam),read.depthTexture,write,true);
}});
composer.addPass(new UnrealBloomPass(new T.Vector2(W,H),.165,.42,.90));
const display=new OutputPass();
// Very fine luminance grain after the ACES transform. This pass never touches text.
const outputSource=display.material.fragmentShader;
display.material.fragmentShader=outputSource.slice(0,outputSource.lastIndexOf('}'))+`
 float speck=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
 float value=dot(gl_FragColor.rgb,vec3(.2126,.7152,.0722));
 gl_FragColor.rgb=clamp(gl_FragColor.rgb+speck*(.004+.028*value*(1.-value)),0.,1.);
}`;
composer.addPass(display);
composer.setSize(W,H);
const {scene,camera,key,mist,set}=make();
export function frame(s,u,t,turn=0,push=0){

 const shot=set(s,u,t,camera);
 focus=shot.focus;
 const span=shot.span;
 if(!(span>0&&focus>0&&Number.isFinite(span+focus)))throw Error('Missing focus or key span '+s.id);
 key.target.position.fromArray(shot.keyTarget);
 key.position.set(-.45,.78,.44).normalize().multiplyScalar(span*1.35).add(key.target.position);
 const shadow=key.shadow.camera;
 Object.assign(shadow,{left:-span/2,right:span/2,bottom:-span/2,top:span/2,near:.01,far:span*3.1});
 shadow.updateProjectionMatrix();key.shadow.normalBias=.00048*span;key.shadow.bias=-.00009;
 depthMix=Math.max(0,Math.min(.95,s.depthMix??.56));
 mist.density=(s.mist??.14)/focus;
 if(turn)camera.rotateY(turn);
 if(push)camera.translateZ(-push*focus);
 focus*=1-push;
 camera.updateProjectionMatrix();camera.updateMatrixWorld();
 base.camera=camera;base.scene=scene;
 composer.render(0);

}


const clock=createClock(film,window.CLOCK);
window.TOTAL=clock.duration;
window.setT=seconds=>draw(clock.sample(seconds),fx,gl.domElement,frame);
window.setT(0);window.READY=true;
