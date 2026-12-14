// Portable anatomy and examination props. No renderer or DOM initialization.
export const blocks={
  clinic:{views:['room','table','monitor','lamp','cart'],defaults:{
    table:true,floor:true,monitor:true,lamp:true,trolley:true,charts:true,
    tiles:'#367383',surface:'#8097a0',towels:'#80b5b9'}},
  vet:{views:['exam','hands','shoulder','wire'],defaults:{
    patient:false,role:'vet',action:'auto',coat:'#d0d8d6',scrubs:'#286073',mask:'#7fa8ae',
    glove:'#5482b8',cuff:'#4377b0',trousers:'#334458',polo:'#24585b',look:0,
    complexion:null,hair:null,damage:1}},
  turtle:{views:['profile','face','walk','fracture','clasp','wheels','tracker'],defaults:{
    shell:'#452816',mark:'#f9a52d',skin:'#695633',damage:1,action:'auto',interior:true,
    tracker:false,wheels:false,distance:.64,gaze:0}},
  organCutaway:{views:['section','heart','gut','rim'],defaults:{
    withShell:false,heart:'#dd3027',lung:'#ea8a93',liver:null,intestine:'#f7b997',damage:1,
    action:'inspect',breath:1,pulse:1,highlight:null}}
};

export function createBlock(T,root,config){
const {type,id=type,options={}}=config;
if(!Object.hasOwn(blocks,type))throw Error('Unknown clinic type '+type);
const spec=blocks[type],o={...spec.defaults,...options};
const isClinic=type==='clinic',isVet=type==='vet',anatomy=type==='organCutaway';
const patient=type==='turtle'||(isVet&&o.patient)||(anatomy&&o.withShell);
const world=new T.Group();world.name=String(id);world.userData.blockType=type;
const metre=.21;world.scale.setScalar(metre);root.add(world);
const modern=true;

const W=1080,H=1920, PI=Math.PI, TAU=2*PI;
const {sin,cos,sqrt,abs,pow,exp,max,min}=Math;
const V=(...v)=>new T.Vector3(...v), clamp=x=>max(0,min(1,x)), mix=(a,b,t)=>a+(b-a)*t;
const ease=t=>(t=clamp(t),t*t*(3-2*t)), step=(a,b,x)=>ease((x-a)/(b-a));
const sq=x=>x*x, bell=x=>exp(-x*x), seed=i=>{const x=sin(i*21.764+5.312)*428.319;return x-Math.floor(x)};

const C=c=>modern?new T.Color(c):new T.Color(c).convertSRGBToLinear();
const lit=(c,s=18,k=0x343434,opt={})=>new T.MeshPhongMaterial({color:C(c),shininess:s,specular:C(k),...opt});
const flat=(c,opacity=1)=>new T.MeshBasicMaterial({color:C(c),opacity,transparent:opacity<1,depthWrite:opacity===1});
const glass=(c,o,s=64,k=0xffffff)=>lit(c,s,k,{transparent:true,opacity:o,depthWrite:false,side:T.DoubleSide});
function place(p,o,x=0,y=0,z=0){p.add(o);o.position.set(x,y,z);return o}
const group=(p,...v)=>place(p,new T.Group(),...v);
const mesh=(p,g,m,...v)=>place(p,new T.Mesh(g,m),...v);
const sphere=new T.SphereGeometry(1,28,18), bead=new T.SphereGeometry(1,12,8), boxShape=new T.BoxGeometry();
function oval(p,m,x,y,z,w,h=w,d=w,g=sphere){let o=mesh(p,g,m,x,y,z);o.scale.set(w,h,d);return o}
function box(p,m,x,y,z,w,h,d){return oval(p,m,x,y,z,w,h,d,boxShape)}
function cyl(p,m,x,y,z,r,h,bot=r,open=false){return mesh(p,new T.CylinderGeometry(r,bot,h,72,1,open),m,x,y,z)}
function ring(p,m,x,y,z,r,b){return mesh(p,new T.TorusGeometry(r,b,9,84),m,x,y,z)}
function pipe(p,m,r,path,n=20,k=9){
  const pts=path.map(a=>V(...a));
  return mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(pts),n,r,k,false),m);
}
// Indexed grid, u across and v along a surface, counterclockwise winding.
function sheet(p,m,n,h,sample,colored=false){
  const g=new T.BufferGeometry(), N=(n+1)*(h+1);
  const pos=new T.BufferAttribute(new Float32Array(N*3),3), ind=[];
  const rgb=colored?new T.BufferAttribute(new Float32Array(N*3),3):null;
  g.setAttribute('position',pos);
  if(rgb){g.setAttribute('color',rgb);m.vertexColors=true}
  for(let j=0;j<h;j++)for(let i=0;i<n;i++){
    let a=j*(n+1)+i,b=a+n+1;
    ind.push(a,a+1,b,b,a+1,b+1);
  }
  const uv=[];for(let j=0;j<=h;j++)for(let i=0;i<=n;i++)uv.push(i/n,j/h);
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setIndex(ind);
  let o=mesh(p,g,m);
  o.redraw=(t=0)=>{
    let a=0;
    for(let j=0;j<=h;j++)for(let i=0;i<=n;i++,a++){
      const v=sample(i/n,j/h,t,i,j);
      pos.setXYZ(a,v[0],v[1],v[2]);
      if(rgb)rgb.setXYZ(a,v[3],v[4],v[5]);
    }
    pos.needsUpdate=true;
    if(rgb)rgb.needsUpdate=true;
    g.computeVertexNormals();g.computeBoundingSphere();
  };
  o.redraw();return o;
}
// Smoothly interpolate arrays of sampled sections. Each section gives [x,y,z,rx,rz].
function spline(P,v){
  let t=clamp(v)*(P.length-1),i=min(P.length-2,Math.floor(t)),u=t-i;
  let A=P[max(0,i-1)],B=P[i],D=P[i+1],E=P[min(P.length-1,i+2)];
  return B.map((b,k)=>b+.5*u*(D[k]-A[k]+u*(2*A[k]-5*b+4*D[k]-E[k]+u*(3*b-A[k]-3*D[k]+E[k]))));
}
function loft(p,m,P,n=40,h=P.length*4,shape=null){
  return sheet(p,m,n,h,(u,v)=>{
    let [x,y,z,r,d]=spline(P,v),a=TAU*(u-.5),f=shape?shape(a,v):1;
    return [x+r*sin(a)*f,y,z+d*cos(a)*f];
  });
}
const site=group(world),room=group(world);
site.visible=isVet&&o.role==='keeper';
const focus=group(world),rig=group(focus);

const tau=TAU,S=step,hue=(name,base)=>o[name]??base;
const motion={};
const A={lift:[2.41,3.91,11.06,12.41],repair:[6.05,9.97],wheels:[15.81,18.96,24.6]};
function localMatrix(o,ancestor=world){
  const m=new T.Matrix4();
  for(let n=o;n&&n!==ancestor;n=n.parent){
    n.updateMatrix();m.premultiply(n.matrix);
  }
  return m;
}
function toStage(o,v){return v.applyMatrix4(localMatrix(o))}
function toRig(o,v){return v.applyMatrix4(localMatrix(o,rig))}

const white=lit(0xe4f0ff),steel=lit(0x7394a9,78,0xb7e6ff),black=lit(0x14182a),shadowInk=0x291e17;
// Local environment probe and woven surface. All textile detail is procedural.
function weave(){
 const data=new Uint8Array(128*128*4);
 for(let j=0;j<128;j++)for(let i=0;i<128;i++){
  const p=(j*128+i)*4,f=.5+.5*sin(i*1.57+j*.39);
  data[p]=115+29*f;data[p+1]=128+14*sin(j*1.57)+8*sin(i*.27);data[p+2]=253;data[p+3]=255;
 }
 const tex=new T.DataTexture(data,128,128,T.RGBAFormat);
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(8,9);tex.magFilter=T.LinearFilter;
 tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;tex.needsUpdate=true;return tex;
}
const textile=weave();
const pbr=(c,rough=.52,metal=.01,cloth=false)=>new T.MeshPhysicalMaterial({
 color:C(c),roughness:rough,metalness:metal,envMapIntensity:.46,
 ...(cloth?{normalMap:textile,normalScale:new T.Vector2(.29,.29)}:{})
});
const unit=V(0,1,0);
function link(o,a,b,r){
  const v=b.clone().sub(a);o.position.copy(a).lerp(b,.5);
  o.scale.set(r,v.length()/2+r*.72,r);
  o.quaternion.setFromUnitVectors(unit,v.normalize());
}
function bean(p,m,x,y,z,w,h=w,d=w){return oval(p,m,x,y,z,w,h,d,bead)}
function shade(p,x,z,w,d){
  const root=group(p,x,.008,z);
  for(let i=0;i<12;i++)bean(root,flat(shadowInk,.019+i*.011),0,i*.001,0,w*(1-.066*i),.001,d*(1-.066*i));
  return root;
}
const footShadow=patient?shade(world,0,0,1.68,1.89):null;

function examinationRoom(monitor,led,line){
 const wing=group(room),fixtures=group(wing),glass=lit(0x405e68,51,0x586473);
 const acier=pbr(0x9cadb1,.34,.58),ice=pbr(0x849ca4,.39),gasket=lit(0x23485a);
 const cotton=pbr(hue("towels",0x80b5b9),.84,0,true),slate=lit(0x405c6a),porcelain=pbr(0xb3c2c6,.31);
 const strip=flat(0xb3ffff);strip.color.multiplyScalar(1.47);
 const soft=lit(0x61838d,22,0x273b47);
 // Tiled treatment bay. A recessed grout line and a narrow highlight follow
 // the tile edge. Close shots use the separate curved sweep.
 const roomBlue=lit(0x326071,21,0x26373e),metal=pbr(0xc2cbca,.243,.74);
 const seam=lit(0x213a44,15,0x13181a);
 const tiles=lit(hue("tiles",0x367383),36,0x37484e);
 tiles.onBeforeCompile=shader=>{
   shader.vertexShader='varying vec3 tilePosition;\n'+shader.vertexShader.replace(
    '#include <begin_vertex>','#include <begin_vertex>\ntilePosition=transformed;');
   shader.fragmentShader='varying vec3 tilePosition;\n'+shader.fragmentShader.replace(
    '#include <color_fragment>',`#include <color_fragment>
     vec2 grid=(tilePosition.xy+vec2(.5,.53))*vec2(18.,12.);
     vec2 edge=abs(fract(grid+.5)-.5);
     float d=min(edge.x,edge.y);
     float a=clamp(.00085*length(vViewPosition),.002,.019);
     float grout=1.-smoothstep(.007-a,.01+a,d);
     float bevel=1.-smoothstep(.013-a,.019+a,d);
     float tint=fract(44.2*sin(dot(floor(grid),vec2(7.43,12.36))));
     diffuseColor.rgb*=.884+.064*tint+.159*bevel-.58*grout;`);
 };
 tiles.customProgramCacheKey=()=> 'ceramic-wall';
 box(fixtures,tiles,0,4.52,-8.33,26,15,.16);
 box(fixtures,roomBlue,0,-.48,-8.235,26,3.98,.06);
 box(fixtures,seam,0,1.51,-8.168,26,.093,.076);
 box(fixtures,slate,0,.106,-8.168,26,.21,.068);
 box(fixtures,strip,0,2.38,-8.149,23,.041,.086);
 const side=group(fixtures,-8.31,0,1);side.rotation.y=PI/2;
 box(side,tiles,0,4.52,0,24,15,.16);
 box(side,roomBlue,0,-.48,.093,24,3.98,.06);
 box(side,seam,0,1.47,.164,24,.135,.068);
 box(side,slate,0,.105,.164,24,.21,.068);
 const ceiling=lit(0x446374,9,0x171f23);
 box(fixtures,ceiling,0,9.82,0,22,.135,22);
 for(const x of [-4.16,1.38,6.91]){
   box(fixtures,seam,x,9.691,-2.86,3.72,.13,1.54);
   box(fixtures,strip,x,9.617,-2.86,3.54,.043,1.38);
 }
 // The frosted window gets a darker lower pane and a deep sill. Thin
 // mullions and blind shadows carry past the passing wheel.
 for(let i=0;i<4;i++){
   const x=-1.52+2.86*i;
   box(side,seam,x,3.61,.12,2.87,3.87,.13);
   box(side,flat(i%2?0x83aebd:0x96bbc8),x,3.61,.2,2.68,3.66,.04);
   box(side,flat(0x527b8b),x,2.17,.23,2.68,.801,.031);
   box(side,slate,x,2.565,.25,2.74,.073,.064);
   box(side,ice,x,1.655,.245,2.86,.078,.28);
   for(let j=0;j<3;j++)box(side,slate,x,5.24-j*.211,.266,2.69,.056,.117).rotation.x=.293;
 }
 const pane=group(fixtures,7.416,5.59,-8.078);pane.scale.x=.64;
 box(pane,seam,0,0,0,6.2,2.94,.18);
 for(const k of [-1,1]){
   box(pane,flat(k>0?0x71a1b5:0x83adbe),k*1.508,0,.115,2.893,2.643,.055);
   for(let j=0;j<4;j++)box(pane,roomBlue,1.51*k,1.182-j*.206,.174,2.936,.054,.096).rotation.x=.38;
 }
 box(pane,metal,0,-1.46,.092,6.394,.082,.364);

 const doorway=group(side,-5.012,0,.199);
 box(doorway,seam,0,1.72,0,3.429,8.64,.177);
 box(doorway,slate,0,1.69,.094,3.124,8.54,.055);
 box(doorway,gasket,0,3.148,.14,2.361,1.786,.097);
 box(doorway,glass,0,3.148,.205,2.146,1.588,.073);
 box(doorway,metal,1.161,1.421,.275,.081,.838,.158);

 const sink=group(fixtures,-.22,0,-7.55);
 box(sink,ice,0,-.583,0,3.28,4.055,1.17);
 box(sink,gasket,0,.114,.589,3.19,.176,.052);
 box(sink,porcelain,0,1.48,0,3.42,.133,1.39);
 oval(sink,acier,-.53,1.551,0,.78,.042,.46);
 oval(sink,gasket,-.53,1.575,0,.71,.023,.404);
 pipe(sink,acier,.058,[[-.48,1.576,-.466],[-.48,2.16,-.466],[-.48,2.22,-.084],[-.48,2.061,.014]]);
 const lineMat=lit(0x284750),drawerCarts=[];
 for(const k of [-1,1]){
   const unit=group(fixtures,3.35*k,0,-7.41);
   box(unit,ice,0,.673,0,2.72,6.48,1.47);
   box(unit,slate,0,1.86,.75,2.59,3.52,.045);
   for(let j=0;j<2;j++){
    const x=(j-.5)*1.28;
    box(unit,soft,x,1.86,.792,1.249,3.49,.067);
    box(unit,acier,x*.31,1.96,.882,.055,.595,.099);
    box(unit,glass,x,2.98,.83,.974,.59,.041);
    box(unit,slate,x,2.615,.858,1.01,.038,.06);
    for(let n=0;n<3;n++)box(unit,acier,x,.47+.355*n,.831,1.181,.021,.022);
   }
   box(unit,lineMat,0,.115,.761,2.63,.18,.059);
   // The edge of a tray, folded towel, bottles and a pair of swabs share
   // the trolley. Wheels and recessed drawer pulls read as separate planes.
   const cart=group(fixtures,k*3.94,0,-3.96+.38*k);drawerCarts.push(cart);
   cart.rotation.y=-.21*k;
   cart.scale.setScalar(k<0?1.18:1.074);
   box(cart,ice,0,.867,0,1.67,1.178,.994);
   for(let j=0;j<3;j++){
    box(cart,soft,0,.501+j*.35,.508,1.56,.312,.063);
    box(cart,acier,0,.58+j*.35,.587,.65,.043,.07);
   }
   for(const s of [-1,1]){
    for(const f of [-1,1]){
     const z=.382*f;
     ring(cart,gasket,.623*s,.129,z,.091,.037);
     box(cart,acier,.623*s,.236,z,.11,.21,.074);
    }
    box(cart,acier,s*.781,1.558,0,.055,.234,1.05);
   }
   box(cart,acier,0,1.478,0,1.686,.069,1.06);
   box(cart,cotton,.312,1.581,.043,.74,.132,.737);
   box(cart,porcelain,.32,1.691,.043,.772,.095,.716);
   for(let j=0;j<2;j++){
    const h=.334+seed(16+j+k*4)*.231;
    cyl(cart,j===0?glass:porcelain,-.586+j*.34,1.5+h/2,-.164,.137,h);
    cyl(cart,j===0?gasket:slate,-.586+j*.34,1.51+h,-.164,.098,.092);
    box(cart,porcelain,-.575+j*.24,1.542,.184,.023,.024,.342).rotation.y=.24;
   }
   const shadow=shade(cart,0,0,1.46,.81);
   shadow.scale.y=.25;
 }
 for(let j=0;j<4;j++){
   const x=.46+j*.286;
   cyl(sink,j%2?glass:porcelain,x,1.727,-.12,.112,.371);
   cyl(sink,slate,x,1.945,-.12,.063,.071);
 }
 // A counterbalanced work lamp has a lit underside aimed into the bay.
 // Its two hinges, cable, lens cells and grip are visible in the wide.
 const support=group(fixtures,.22,5.51,-2.76);support.name="articulated lamp";support.visible=o.lamp;
 const light=group(support);light.rotation.set(-.868,.111,-.096);
 const cold=flat(0xbde9ed),warm=flat(0xffdfaf);
 cold.color.multiplyScalar(1.48);warm.color.multiplyScalar(1.14);
 cyl(light,ice,0,.086,0,.664,.332,.875);
 cyl(light,seam,0,-.074,0,.89,.093,.88);
 cyl(light,metal,0,-.152,0,.851,.079,.829);
 cyl(light,gasket,0,-.205,0,.813,.035);
 for(let j=0;j<9;j++){
   const a=tau*j/9,x=.57*cos(a),z=.57*sin(a);
   cyl(light,metal,x,-.243,z,.166,.07,.173);
   cyl(light,j%3?cold:warm,x,-.282,z,.134,.025,.146);
 }
 cyl(light,strip,0,-.213,0,.339,.026);
 cyl(light,gasket,0,-.346,0,.099,.302,.068);
 cyl(light,metal,0,-.501,0,.085,.044);
 const joints=[V(0,.176,0),V(-.45,1.467,-.11),V(1.34,2.426,-.751),V(1.34,4.24,-.751)];
 for(let j=0;j<joints.length;j++){
   const q=joints[j];
   cyl(support,seam,q.x,q.y,q.z,.182,.266).rotation.x=PI/2;
   cyl(support,metal,q.x,q.y,q.z+.143,.091,.028).rotation.x=PI/2;
   if(j===0)continue;
   const a=joints[j-1],axis=q.clone().sub(a),center=q.clone().lerp(a,.5);
   const rod=box(support,ice,center.x,center.y,center.z,.164,axis.length(),.201);
   rod.quaternion.setFromUnitVectors(unit,axis.normalize());
 }
 pipe(support,gasket,.031,[[.27,.11,0],[.15,.815,.18],[-.272,1.355,.13],[.61,1.741,-.1],[1.281,2.324,-.53]],18,7);
 // The appointment monitor is animated by the camera module. A second
 // instrument displays a smaller running trace above the drawer unit.
 const terminal=group(fixtures,-3.18,3.54,-4.58);
 terminal.rotation.y=.372;
 box(terminal,acier,0,0,0,1.994,1.278,.206);
 box(terminal,gasket,0,0,.098,1.921,1.215,.096);
 box(terminal,black,0,.04,.162,1.731,.928,.047);
 box(terminal,acier,-.362,-.825,0,.154,.543,.124);
 pipe(terminal,metal,.063,[[-.362,-1.06,0],[-.362,-1.06,-.916],[-.54,-.577,-2.62]]);
 const trace=[],pulse=flat(0x71ead9);
 for(let i=0;i<36;i++)trace.push(box(terminal,pulse,-.736+i*.042,0,.198,.048,.036,.012));
 for(let j=0;j<3;j++)bean(terminal,j===0?strip:slate,.75-j*.163,-.51,.166,.044,.044,.018);
 const details=group(fixtures,.995,3.413,-6.315);details.rotation.y=-.117;
 box(details,seam,0,0,-.081,2.607,1.62,.24);
 box(details,metal,0,-.996,-.121,.159,.59,.131);
 box(details,slate,0,-1.254,-.766,.164,.148,1.519);
 pipe(details,gasket,.035,[[.08,-.57,-.186],[.258,-1.016,-.307],[.211,-1.383,-.804],[-.368,-1.573,-1.386]]);
 // Separate a steel instrument cart from the drawer cabinet. The oval
 // dish and the loop handles remain identifiable over the shoulder.
 const trolley=group(fixtures,-3.66,0,-1.795);trolley.rotation.y=.173;
 trolley.name='instrument cart';trolley.visible=o.trolley;
 for(const k of [-1,1])for(const j of [-1,1]){
   const x=.737*k,z=.492*j;
   cyl(trolley,metal,x,.969,z,.039,1.596);
   ring(trolley,seam,x,.126,z,.087,.033);
   box(trolley,acier,x,.226,z,.064,.175,.064);
 }
 for(const h of [.516,1.603]){
   box(trolley,metal,0,h,0,1.536,.062,1.05);
   for(const k of [-1,1]){
    box(trolley,acier,.746*k,h+.061,0,.052,.086,1.072);
    box(trolley,acier,0,h+.061,.501*k,1.534,.086,.036);
   }
 }
 box(trolley,cotton,.312,.653,-.02,.746,.201,.824);
 box(trolley,porcelain,.315,.803,-.01,.714,.116,.769);
 box(trolley,gasket,-.171,1.633,.006,1.031,.02,.878);
 const tray=group(trolley,-.118,1.65,.018);
 for(let j=0;j<3;j++){
   const tool=group(tray,-.379+j*.276,.015+.004*j,.044*j);tool.rotation.y=-.192+.135*j;
   for(const k of [-1,1]){
    const hoop=ring(tool,metal,.064*k,.007,.223,.053,.011);hoop.rotation.x=PI/2;hoop.scale.y=1.36;
    pipe(tool,metal,.011,[[k*.067,.013,.162],[0,.013,-.012],[-k*.034,.017,-.169],[-k*.011,.024,-.327]],9,6);
   }
 }
 oval(trolley,metal,.477,1.673,0,.208,.088,.412);
 oval(trolley,gasket,.477,1.703,0,.17,.061,.377);
 const dish=ring(trolley,metal,.477,1.734,0,.196,.015);
 dish.scale.y=2.026;dish.rotation.x=PI/2;
 const cartShadow=shade(trolley,0,0,1.117,.823);cartShadow.scale.y=.25;
 // The curved lip of the raised worktop remains outside the wheel path.
 const table=group(fixtures,0,0,0);
 table.name='exam table';
 box(table,glass,0,-.152,0,6.41,.257,4.84);
 box(table,acier,0,-.036,0,6.46,.047,4.88);
 box(table,gasket,0,-.089,0,6.47,.038,4.87);
 for(const k of [-1,1])for(const j of [-1,1])cyl(table,acier,2.52*k,-1.45,1.89*j,.166,2.44);
 // Break up the back wall with storage at three depths. Keep the
 // turtle against a quiet patch of wall between the cabinet and sink.
 const teal=lit(0x287789,24,0x356475),inkBlue=lit(0x234656,23,0x436075);
 const amberBottle=pbr(0x97502b,.252,.093),milk=lit(0xede7cd,12,0x2d2725);
 const labelWhite=lit(0xe5e8df,15,0x36393e);
 const pump=group(fixtures,6.83,0,-7.41);
 pump.name='wash station';
 box(pump,ice,0,.142,0,3.54,5.468,1.494);
 box(pump,inkBlue,0,.123,.78,3.464,5.245,.082);
 for(let j=0;j<3;j++){
   const x=(j-1)*1.13;
   box(pump,soft,x,.137,.845,1.089,5.185,.071);
   box(pump,metal,x,2.426,.932,.678,.061,.092);
   box(pump,teal,x,1.725,.894,.864,.267,.04);
   box(pump,labelWhite,x,1.717,.918,.491,.049,.008);
 }
 box(pump,porcelain,0,2.923,.023,3.71,.172,1.771);
 oval(pump,acier,-.323,3.021,.18,.96,.04,.606);
 oval(pump,gasket,-.323,3.043,.18,.893,.026,.519);
 pipe(pump,metal,.064,[[-.323,3.036,-.474],[-.323,3.494,-.474],[-.323,3.617,-.353],[-.323,3.617,.018],[-.323,3.424,.079]],16,9);
 for(const k of [-1,1]){
   cyl(pump,metal,-.323+.43*k,3.097,-.431,.094,.163);
   box(pump,k>0?teal:amberBottle,-.323+.43*k,3.172,-.417,.123,.047,.177);
 }
 function bottle(root,x,y,z,h,r,ink,cap){
   cyl(root,ink,x,y+h*.364,z,r,h*.728,r*.957);
   cyl(root,ink,x,y+h*.798,z,r*.481,.15*h,r);
   cyl(root,cap,x,y+h*.926,z,r*.553,.133*h);
   cyl(root,labelWhite,x,y+h*.417,z,r*1.014,.271*h);
   cyl(root,teal,x,y+h*.491,z,r*1.018,.037*h);
 }
 bottle(pump,1.062,3.014,-.184,.801,.19,amberBottle,porcelain);
 bottle(pump,1.468,3.014,-.05,.617,.158,porcelain,teal);
 box(pump,porcelain,1.012,3.87,-.184,.327,.055,.092);
 const towels=group(fixtures,5.152,3.499,-7.89);
 towels.name='folded towels';
 box(towels,inkBlue,0,0,0,.892,.957,.386);
 box(towels,porcelain,0,.063,.133,.859,.713,.201);
 box(towels,slate,0,-.361,.161,.761,.096,.183);
 box(towels,cotton,.014,-.549,.213,.591,.352,.014).rotation.x=-.19;
 box(towels,slate,0,.027,.24,.093,.282,.024);
 // A small wall chart shows a shell study and two detail sections.
 // Its lines are local vector paths on a mounted sheet, with no brand.
 function chart(parent,x,y,z,scale,angle){
   const board=group(parent,x,y,z);board.name='shell chart';
   board.scale.setScalar(scale);board.rotation.y=angle;
   // A paper chart of the scutes, with two small cross sections and
   // dimension leaders. Pixels are generated locally without canvas fonts.
   const w=256,h=360,pixels=new Uint8Array(w*h*4);
   for(let j=0;j<h;j++)for(let i=0;i<w;i++){
     const x=i/w,y=1-j/h;
     const ellipse=(X,Y,U,V)=>sq((x-X)/U)+sq((y-Y)/V)<1;
     let c=y<.113?0x234951:0xd9e1d1;
     if(ellipse(.444,.397,.262,.241))c=0x345863;
     if(ellipse(.444,.397,.243,.224))c=0x789987;
     for(let q=0;q<5;q++){
       const z=.236+.081*q,r=.119-.011*sq(q-2);
       if(ellipse(.444,z,r,.038))c=0xd6c18b;
       for(const k of [-1,1])if(ellipse(.444+k*r*1.52,z,r*.481,.037))c=0x486f6e;
       if(abs(z-y)<.003&&(q%2?x>.621&&x<.95:x<.259&&x>.054))c=0x234951;
     }
     for(const side of [.264,.733]){
       if(abs(x-side)<.191&&abs(y-.78)<.102)c=0x8cad98;
       if(ellipse(side,.78,.139,.073))c=side<.5?0x355963:0xb98460;
       if(ellipse(side,.797,.123,.046))c=0xe6d7b4;
       if(abs(x-side)<.139&&abs(y-.921)<.008)c=0x305766;
     }
     const k=4*(i+w*j);pixels[k]=c>>16;pixels[k+1]=c>>8;pixels[k+2]=c;pixels[k+3]=255;
   }
   const tex=new T.DataTexture(pixels,w,h);tex.colorSpace=T.SRGBColorSpace;
   tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;tex.needsUpdate=true;
   const paper=lit(0xffffff,9,0x242627);paper.map=tex;
   box(board,gasket,0,0,0,1.793,2.489,.083);
   mesh(board,new T.PlaneGeometry(1.687,2.389),paper,0,0,.045);
   box(board,metal,0,1.243,.032,1.791,.051,.056);
 }
 if(o.charts)chart(fixtures,4.319,5.788,-7.732,1.023,-.079);
 if(o.charts)chart(side,8.225,3.717,.298,1.11,.021);
 // A narrow equipment rail and coiled leads occupy the empty return wall.
 for(const x of [1.587,2.878]){
   box(fixtures,inkBlue,x,5.592,-8.054,1.218,1.972,.261);
   box(fixtures,soft,x,5.591,-7.902,1.135,1.894,.076);
   box(fixtures,metal,x+(x<2?.443:-.443),5.381,-7.833,.044,.579,.071);
 }
 box(fixtures,steel,2.137,4.536,-7.779,2.646,.089,.641);
 box(fixtures,strip,2.137,4.479,-7.62,2.524,.036,.142);
 for(let j=0;j<3;j++){
   const x=1.286+j*.611;
   box(fixtures,porcelain,x,5.994,-7.847,.423,.271,.041);
   box(fixtures,teal,x,6.062,-7.815,.374,.054,.021);
   box(fixtures,inkBlue,x,5.962,-7.817,.199,.027,.018);
 }
 pipe(details,gasket,.027,[[.943,-.736,-.124],[1.016,-1.432,-.012],[1.371,-1.846,.25],[1.631,-1.272,.32],[1.542,-.171,-.49],[1.436,.061,-1.82]],28,7);
 pipe(details,teal,.021,[[.833,-.708,-.083],[.972,-1.621,-.002],[1.347,-2.122,.204],[1.776,-1.583,.326],[1.678,.164,-1.782]],23,7);
 // A shallow second instrument tray remains on the rear edge of the
 // actual exam table. Its edges, steel loops and gauze are visible from
 // above, while every item remains clear of the supporting hands.
 const kitTray=group(table,1.981,.008,-1.581);kitTray.rotation.y=-.146;
 kitTray.name='exam instruments';
 box(kitTray,gasket,0,.014,0,1.571,.041,.938);
 box(kitTray,metal,0,.049,0,1.632,.062,.969);
 box(kitTray,teal,0,.084,0,1.492,.014,.877);
 for(const k of [-1,1]){
   box(kitTray,metal,.792*k,.106,0,.051,.094,.98);
   box(kitTray,metal,0,.106,.461*k,1.53,.094,.051);
 }
 for(let j=0;j<2;j++){
   const tool=group(kitTray,-.531+.311*j,.114,.036);tool.rotation.y=-.101+.127*j;
   for(const k of [-1,1]){
     const hoop=ring(tool,acier,.061*k,0,.207,.057,.013);hoop.rotation.x=PI/2;hoop.scale.y=1.35;
     pipe(tool,metal,.014,[[k*.06,0,.156],[0,.008,-.022],[-.053*k,.008,-.152],[-.021*k,.013,-.367]],12,6);
   }
 }
 box(kitTray,cotton,.424,.151,.113,.504,.112,.491);
 box(kitTray,milk,.419,.233,.107,.479,.054,.482).rotation.y=.036;
 bottle(kitTray,.051,.096,-.193,.388,.096,amberBottle,ice);
 const boxPad=group(table,-1.867,-.009,-1.836);boxPad.rotation.y=.27;
 box(boxPad,gasket,0,.044,0,1.006,.095,.571);
 box(boxPad,cotton,.032,.162,.012,1.014,.182,.592);
 box(boxPad,porcelain,-.021,.287,0,.951,.085,.581).rotation.y=-.064;


 const distance={value:0},glaze=lit(hue('surface',0x8097a0),17,0x354752);
 // Grout, worn tile lips, imperfect tone and the soft-edged pattern
 // cast by a row of high windows. All four use the moving floor coordinates.
 glaze.onBeforeCompile=shader=>{
   shader.uniforms.uTravel=distance;

   shader.vertexShader='varying vec3 floorP;\n'+shader.vertexShader.replace(
    '#include <begin_vertex>','#include <begin_vertex>\nfloorP=vec3(transformed.x,0.,-transformed.y);');
   shader.fragmentShader=`varying vec3 floorP;
    uniform float uTravel;

   `+shader.fragmentShader.replace(
    '#include <color_fragment>',`#include <color_fragment>
     vec2 local=floorP.xz+vec2(.176,uTravel-.381);
     vec2 p=local/1.49;
     vec2 edge=abs(fract(p+.5)-.5);
     float d=min(edge.x,edge.y);
     float w=clamp(length(vViewPosition)*.00072,.0004,.018);
     float line=1.-smoothstep(.004-w,.005+w,d);
     float lip=1.-smoothstep(.006-w,.010+w,d);
     vec2 cell=floor(p);
     float tint=fract(sin(dot(cell,vec2(4.197,1.234)))*724.02);
     float shaft=local.y-.58*local.x+.25;
     float lightBand=smoothstep(.15,.43,abs(sin(1.54*shaft)));
     float reach=1.-smoothstep(2.8,5.1,abs(shaft));
     vec3 sun=vec3(1.,.945,.84)*reach*lightBand;
     diffuseColor.rgb*=vec3(.694,.748,.764)+sun*.404+tint*.06;
     diffuseColor.rgb*=1.+.41*lip-1.11*line;
     // Fine rubbed streaks and a few soft curved caster scuffs travel
     // with each tile. Wear changes roughness as well as pigment.
     vec2 st=fract(p)-.5;
     float rub=sin(local.x*16.6+local.y*2.7+sin(local.y*9.39));
     float wear=clamp(.48+.31*rub+.21*sin(local.y*38.1-local.x*2.17),0.,1.);
     float arc=length((st-vec2(.13,-.39))*vec2(.86,1.19));
     float scratch=(1.-smoothstep(.002,.006+w,abs(arc-.65-.087*tint)))*
       (1.-smoothstep(.03,.24,abs(st.x+.131-tint*.16)))*smoothstep(.35,.76,tint);
     diffuseColor.rgb*=1.+.022*(wear-.5)-.103*scratch;
`);
 };
 glaze.customProgramCacheKey=()=> 'clinic-ceramic-standalone';
 const back=mesh(wing,new T.PlaneGeometry(42,42),glaze,0,-2.62,0);
 back.rotation.x=-PI/2;back.receiveShadow=true;back.renderOrder=-2;
 const deck=mesh(wing,new T.PlaneGeometry(42,42),glaze,0,-.004,0);
 deck.rotation.x=-PI/2;deck.receiveShadow=true;deck.renderOrder=-20;
 deck.name='ceramic contact surface';back.name='floor beneath table';
 for(const prop of [trolley,table,monitor,terminal,support,...drawerCarts]){
   prop.traverse(n=>{if(n.isMesh&&!n.material.transparent)n.castShadow=n.receiveShadow=true});
 }
 return (t,walk,active,onTable)=>{
   wing.visible=active;monitor.visible=active&&o.monitor;
   table.visible=onTable;
   back.visible=onTable&&o.floor;
   deck.visible=onTable||o.floor;
   if(!active)return;
   fixtures.position.z=-walk;
   monitor.position.set(.995,3.413,-6.315-walk);
   monitor.rotation.y=-.117;
   const datum=onTable?-2.62:0;
   for(const cart of drawerCarts)cart.position.y=datum;
   trolley.position.y=datum;
   trolley.scale.setScalar(onTable?1.59:1.204);
   trace.forEach((v,j)=>{
     const x=(j/35+t*.72)%1;
     v.position.y=.044+.032*sin(1.25*j+5.33*t)+.265*bell((x-.51)/.037)-.157*bell((x-.574)/.048);
     v.scale.y=.035+.116*bell((x-.545)/.078);
   });
   deck.scale.set(onTable?.153:1,onTable?.116:1,1);
   distance.value=walk;
   light.rotation.x=-.868+.041*sin(t*1.21);light.rotation.z=-.096+.037*cos(t*1.68);
   led.scale.setScalar(.039+.013*cos(t*9));
   line.forEach((v,j)=>{const x=(j/55+t*1.17)%1;v.position.y=.044*cos(j*1.1+t*5)+.46*bell((x-.59)/.031)-.24*bell((x-.64)/.045);v.scale.y=.047+.124*bell((x-.62)/.074)});
   strip.color.setRGB(.37,.95+.064*sin(2.2*t),1.01+.07*cos(2.2*t));
 };
}

function anatomyLayer(p){
  const rx=.65,rz=.50,cz=-.049,section=group(p,0,-.325,cz);
  section.name='section';
  const seamZ=x=>1.37*faultLine(x/1.062)-.07-cz;
  function junction(side){
    let lo=0,hi=rx;
    for(let i=0;i<18;i++){
      const mid=(lo+hi)*.5;
      if(sq(mid/rx)+sq(seamZ(side*mid)/rz)<1)lo=mid;else hi=mid;
    }
    return side*lo;
  }
  const left=junction(-1),right=junction(1);
  const cuts=[left,right].map(x=>Math.atan2(seamZ(x)/rz,x/rx));
  function nickShift(v){return .017*sin(7.5*v)-.006*sin(19*v)}
  function nick(a,v){
    const shift=nickShift(v);
    const d=min(...cuts.map(q=>1-cos(a-q-shift)));
    return 1-step(.000162,.001152,d);
  }
  // The cut crosses tan horn, a chipped ivory lip and two courses of
  // exposed bone. Stop at the inner shell. The diagram below is intact.
  function rim(material,profile,inner=false){
    return sheet(section,material,320,profile.length-1,(u,v,t,i,j)=>{
      const [r,h]=profile[j],angle=u*tau;
      const cut=inner?0:nick(angle,0),change=inner?0:nick(angle-.026,0);
      const s=r+.022*cut,c=1-.91*cut+.18*change;
      return [rx*s*cos(angle),h+.013*cut-.002*change,rz*s*sin(angle),c,c*.994,c*.984];
    },true);
  }
  rim(finish(0x52361e,.36,.33),[[1.085,.125],[1.078,.034],[1.053,.009],[1.028,.002],[.991,.005],[.959,.034],[.928,.058]]);
  const lip=finish(0xbb772e,.32,.3);
  rim(lip,[[1.024,.009],[1.014,.001],[1,-.005],[.987,.001],[.974,.012],[.966,.023]]);
  rim(finish(0xebc584,.41,.13),[[.97,.031],[.954,.026],[.942,.034],[.943,.046]]);
  const boneWall=finish(0xffffff,.445,.11);
  function pores(a,v){
    const w=v+.047*sin(11*a)+.014*cos(27*a);
    let well=0;
    for(let row=0;row<2;row++){
      const n=row?32:25,x=n*a/tau+.48*row+.112*sin(13*a);
      const ix=Math.floor(x+.5),id=(ix+n)%n+row*79;
      const du=(x-ix+.053*cos(12*v+id))/(.241+.202*seed(id+6));
      const dv=(w-.268-.451*row+.114*(seed(id+19)-.5))/(.111+.116*seed(id+60));
      const d=Math.hypot(du,dv+.21*du*sin(id))+.082*sin(4*du+id)*cos(3*dv);
      well=max(well,1-step(.54,1.08,d));
    }
    return well;
  }
  // Visible points and the accent on the broken bank share this profile.
  function wallPoint(a,v,well=pores(a,v)){
    const relief=.003*sin(24*a+4*v)+.002*cos(14*a-11*v);
    const gap=nick(a,v),near=nick(a-.029,v);
    const radius=.949-.201*v+.062*well+relief+.046*gap-.005*near;
    return [rx*radius*cos(a),.035+.14*v,rz*radius*sin(a)];
  }
  const wall=sheet(section,boneWall,416,42,(u,v)=>{
    const a=u*tau,well=pores(a,v),gap=nick(a,v),near=nick(a-.03,v);
    const c=C(0xeee1c5).lerp(C(0x4c291e),step(.08,.84,well));
    c.multiplyScalar((1-.947*gap+.113*near)*(.96+.037*cos(13*a+v*3))*(1-.59*well)*(1-.52*step(.82,1,v)));
    return [...wallPoint(a,v,well),c.r,c.g,c.b];
  },true);
  wall.name='porous bone';
  rim(finish(0x6e3025,.39,.2),[[.766,.17],[.75,.181],[.743,.196],[.742,.225]],true);
  // Ventral teaching model. Local +Z points toward the head, +Y toward
  // the carapace. Only the two edges of the shell carry the fracture cue.
  const signal=finish(0xbc491d,.36,.19);
  signal.emissive=C(0xff7029);
  signal.polygonOffset=true;signal.polygonOffsetFactor=-1;signal.polygonOffsetUnits=-1;
  for(const q of cuts){
    const edge=sheet(section,signal,3,45,(u,v,t,i,j)=>{
      const w=max(0,(j-3)/42);
      const shift=typeof nickShift==='function'?nickShift(w):.009*sin(w*9)+.005*sin(w*19);
      const a=q+shift+.037+.018*(u-.5)*(.6+.4*sin(PI*v));
      if(j<3){
        const [r,h]=[[.994,-.005],[.975,.01],[.956,.023]][j];
        const chip=.022*nick(a,0),dy=.013*nick(a,0)-.002*nick(a-.026,0);
        return [(r+chip)*rx*cos(a),h+dy-.002,(r+chip)*rz*sin(a)];
      }
      const r=.949-.201*w;
      const [x,y,z]=typeof wallPoint==='function'?wallPoint(a,w):[r*rx*cos(a),.035+.14*w,r*rz*sin(a)];
      return [x*.996,y-.0017,z*.996];
    });
    edge.name='fracture';
  }
  const organs=(()=>{
    const model=group(section);model.name='cavity';
    const lungs=group(model),liver=group(model),gut=group(model);
    const heart=group(model,-.006,.151,.17);
    function glaze(hue,rough=.297,coat=.36,light=.138){
      const m=finish(hue,rough,coat);
      m.clearcoatRoughness=.19;
      m.emissive=C(hue);m.emissiveIntensity=light;return m;
    }
    // Curve the lining back from the inner lip. Its darker outer fold
    // separates the silhouettes and catches the shadow of each strut.
    sheet(section,glaze(0x592439,.52,.06,.12),100,12,(u,v)=>{
      const r=.769*cos(PI*v/2),a=u*tau;
      const c=.53+.41*sin(PI*v);
      return [rx*r*cos(a),.205+.158*sin(PI*v/2),rz*r*sin(a),c,c*.9,c];
    },true).name='lining';
    // Sample one closed surface per lobe. The relief and shaded border
    // share coordinates so highlights move across the moulded contours.
    function lobe(root,name,mat,center,sculpt,n=48,m=26){
      const o=sheet(root,mat,n,m,(u,v)=>{
        const a=tau*(u-.5),b=PI*(v-.5);
        const X=sin(a)*cos(b),Y=-cos(a)*cos(b),Z=sin(b);
        const [x,y,z,tone=1]=sculpt(X,Y,Z);
        const c=tone*(.68+.37*step(.14,-.96,Y));
        return [x,y,z,c,c*(.936+.067*c),c];
      },true);
      o.name=name;o.position.fromArray(center);return o;
    }
    // Continuous, variable-radius folds, including the curvature at each
    // return of the bowel. Ends disappear into the neighbouring parts.
    function sweep(root,name,mat,sectionPts,n=44,d=16,flute=0){
      const path=new T.CatmullRomCurve3(sectionPts.map(q=>V(q[0],q[1],q[2])));
      const frames=path.computeFrenetFrames(n,false);
      const p=Array.from({length:n+1},(_,j)=>{
        const v=j/n,t=path.getUtoTmapping(v);
        return [path.getPointAt(v),frames.normals[j],frames.binormals[j],spline(sectionPts,t)[3]];
      });
      const tube=sheet(root,mat,d,n,(u,v,t,i,j)=>{
        const [point,a,b,r]=p[j],q=tau*u;
        const ripple=flute*sin(v*179+1.4*cos(2*q+v*15)+.37*sin(v*116));
        const normal=a.clone().multiplyScalar(cos(q)).addScaledVector(b,sin(q));
        const pos=point.clone().addScaledVector(normal,r*(1+ripple));
        const c=(.76-.28*normal.y)*(1+1.68*ripple);
        return [pos.x,pos.y,pos.z,c,c*.98,c];
      },true);
      tube.name=name;return tube;
    }
    // Dorsal lungs spread laterally behind the liver. A shallow,
    // irregular cellular relief breaks the broad pink specular.
    const lungMat=glaze(hue('lung',0xea8a93),.39,.2,.151);
    for(const k of [-1,1]){
      const lung=lobe(lungs,'lung',lungMat,[k*.233,.235,.125+.009*k],(x,y,z)=>{
        const a=5.2*x+.26*sin(z*9+k)+.12*sin(7*x+5*z),b=5.8*z+.25*cos(x*11-k);
        let d=4;
        for(let j=Math.round(b)-1;j<=Math.round(b)+1;j++){
          const i=Math.round(a-.48*(j&1)),s=57*j+7*i+k;
          d=min(d,sq(a-i-.48*(j&1)+.24*(seed(s)-.5))+sq(b-j+.22*(seed(s+27)-.5)));
        }
        const pore=bell(d/.13)*step(-.06,-.66,y);
        const r=1-.081*pore+.023*cos(12*z+2*x+k);
        return [.193*r*x-.067*k*z,.091*r*y+.004*pore,.19*z-.019*x*k,.99-.53*pore];
      },84,52);
      lung.rotation.y=-k*.078;
    }
    // Two unequal liver lobes meet at a soft central cleft below the heart.
    for(const k of [-1,1]){
      lobe(liver,'liver',glaze(hue('liver',k<0?0x82251f:0x943124),.276,.47,.165),
        [k*.174,.161,.039+.006*k],(x,y,z)=>{
          const u=x*k,indent=bell((u+.73)/.28);
          const fold=bell((u-.48*k+.26*z+.28)/.16);
          const edge=1-.092*indent-.053*fold-.042*sin(5*u+z-.5*k);
          const w=(k<0?.226:.199)*x*(1+.132*z)+.011*z;
          const taper=1-(k<0?-.218:.228)*u;
          const back=z*(k<0?.14:.099)*edge*taper-.029*u-.017*indent
            +.026*bell((u+.35)/.48)*step(.03,-.87,z)-.014*cos(3*u+k);
          const tone=.95+.047*sin(8*u-2*z+k)-.17*indent-.13*fold;
          return [w,.083*y*edge+.026*u-.011*z+.019*indent+.009*fold,back,tone];
        },64,32);
    }
    const red=glaze(hue('heart',0xdd3027),.244,.49,.21),rose=glaze(0xb22625,.282,.38,.175);
    // A broad single ventricle tapers below two smaller atrial lobes.
    lobe(heart,'heart',red,[0,-.025,-.012],(x,y,z)=>
      [.081*x*(1+.34*z)+.011*z,.065*y*(1+.16*z),.091*z,.975+.06*cos(x*5+.69*z)]);
    for(const k of [-1,1])lobe(heart,'heart',rose,[k*.041,-.015,.043+.007*k],
      (x,y,z)=>[x*(.048+.004*k),.042*y,.039*z+.006*x*k],30,18);
    sweep(heart,'heart',glaze(0xe35647,.3,.34),[
      [-.012,-.056,.012,.019],[.006,-.047,.055,.017],[.038,-.014,.089,.015],
      [.069,.024,.094,.014],[.092,.077,.068,.011]],28,12);
    // The J-shaped stomach lies on the animal's left, at viewer right
    // in this ventral view. One continuous coil tucks behind its bend.
    sweep(gut,'stomach',glaze(0xe6886e,.31,.39,.148),[
      [.152,.26,.061,.031],[.255,.193,.018,.052],[.308,.178,-.068,.081],
      [.294,.166,-.141,.07],[.225,.17,-.176,.045],[.185,.18,-.135,.029],
      [.181,.205,-.082,.031]],66,22,.012);
    sweep(gut,'intestine',glaze(hue('intestine',0xf7b997),.314,.385,.117),[
      [.183,.211,-.074,.033],[.138,.19,-.098,.037],[.15,.151,-.175,.035],
      [.128,.145,-.209,.033],[.07,.154,-.201,.034],[.057,.154,-.157,.038],
      [.084,.158,-.099,.04],[.053,.169,-.056,.038],[-.02,.16,-.056,.035],
      [-.059,.153,-.118,.038],[-.025,.131,-.19,.036],[-.065,.132,-.228,.035],
      [-.147,.156,-.187,.037],[-.188,.179,-.101,.039],[-.236,.185,-.11,.037],
      [-.254,.166,-.154,.035],[-.204,.151,-.162,.035],[-.143,.127,-.119,.035],
      [-.129,.149,-.068,.036],[-.115,.21,-.073,.038],[-.112,.236,-.188,.038],
      [.023,.249,-.264,.03]],198,18,.018);
    lobe(gut,'bladder',glaze(0xf3daaa,.245,.47,.12),[.012,.188,-.272],(x,y,z)=>{
      const r=1-.145*bell(x/.24)*step(.28,.99,z);
      return [.108*x*r*(1+.34*z),.061*y*r,.074*z-.007*x,.984-.11*bell(x/.17)];
    });
    const boneMat=glaze(0xf5ddb1,.435,.145,.116);
    for(const k of [-1,1]){
      // The girdles pass into the wall and broaden at the articulations.
      const bend=k*.009;
      sweep(model,'shoulder',boneMat,[
        [k*.382,.182,.258,.033],[k*.328,.151,.239+bend,.031],
        [k*.273,.14,.245+bend,.018],[k*.187,.142,.27,.016],
        [k*.095,.199,.279+bend,.026],[k*.076,.263,.236,.024]],40);
      sweep(model,'shoulder',boneMat,[
        [k*.338,.159,.246,.024],[k*.315,.157,.211,.024],
        [k*.259,.143,.169+bend,.017],[k*.192,.206,.116,.032]],26);
      sweep(model,'hip',boneMat,[
        [k*.389,.196,-.236,.034],[k*.327,.154,-.216+bend,.033],
        [k*.261,.14,-.249+bend,.022],[k*.193,.163,-.293,.022],
        [k*.123,.195,-.313,.031],[k*.081,.233,-.319,.023]],36);
      sweep(model,'hip',boneMat,[
        [k*.325,.154,-.228+bend,.024],[k*.281,.188,-.18,.018],
        [k*.227,.221,-.173,.026]],20);
    }
    return (t,open)=>{
    const time=motion.vitals;
      const reveal=motion.reveal*open;
      const breath=sin(time*3.94*motion.breath+.23),beat=(time*1.07*motion.pulse%1+1)%1;
      const pulse=bell((beat-.26)/.095)+.47*bell((beat-.443)/.084);
      heart.scale.set(1+.077*pulse,1+.11*pulse,1+.061*pulse);
      heart.position.y=.158-.021*reveal-.006*pulse;
      heart.position.z=.161+.019*reveal;
      lungs.scale.set(1+.016*breath,1+.029*breath,1+.017*breath);
      lungs.position.z=.013*reveal;
      liver.position.y=.008-.025*reveal+.003*breath;
      liver.scale.x=.971+.061*reveal;
      gut.position.z=.016-.023*reveal+.002*sin(3.43*t);
      gut.position.y=.008-.016*reveal+.002*cos(3.43*t);
    };
  })();
  const highlights=[];
  section.traverse(n=>{
    if(!n.isMesh||!n.material.emissive)return;
    if(!['heart','lung','liver','bladder','intestine','stomach','hip','shoulder','fracture','porous bone'].includes(n.name))return;
    if(n.name==='porous bone')n.material.emissive.set(0xd89354);
    highlights.push({node:n,base:n.material.emissiveIntensity});
  });
  return (t,opening)=>{
    section.visible=opening>.005;
    section.scale.set(max(.001,opening),1,max(.001,opening));
    signal.emissiveIntensity=.093+.018*cos(7*t);organs(t,opening);
    for(const {node,base} of highlights){
      if(node.name==='fracture')node.visible=motion.damage>.01;
      const weight=node.name===motion.highlight?.387+.097*sin(6.31*t):0;
      node.material.emissiveIntensity=(node.name==='fracture'?.093+.018*cos(7*t):base)+weight;
    }
  };
}
function fixings(p,rubber){
  const fixMetal=pbr(0xaaa79a,.297,.724),wireMetal=pbr(0xe4ddcd,.202,.77);
  const plate=group(p,0,-.329,-.034),clips=[];
  for(let k of [-1,1]){
    let fix=group(plate,.288*k,.011,.197*k);
    fix.name='plate';
    fix.rotation.y=.56;
    box(fix,fixMetal,0,0,0,.132,.029,.44);
    // A slim, tapered bedding layer follows the crown of the plastron.
    // The outer end bridges the shallow relief beneath each clasp.
    const seat=box(fix,rubber,0,.024,k*.083,.119,.041,.266);
    seat.rotation.x=-k*.076;
    for(let j of [-1,1]){
      const ringlet=ring(fix,wireMetal,0,-.045,.155*j,.048,.009);
      ringlet.rotation.x=PI*.5;ringlet.scale.y=1.28;
      // Raise the eyelet on two short lugs. The wire passes between the
      // lugs under one side of the loop and over the opposite lip.
      for(const d of [-1,1])box(fix,fixMetal,d*.047,-.028,.155*j,.017,.032,.029);
      box(fix,fixMetal,0,-.02,j*.202,.115,.013,.028);
    }
    clips.push(fix);
  }
  const cords=[];
  for(const k of [-1,1]){
    // The metal plates have two separate raised eyes. A lead runs over
    // the outer rim, under the near rim of the second eye and back out
    // through its centre before crossing the split to the opposite eye.
    const strand=pipe(plate,wireMetal,.009,[
      [.382*k,-.013,.346*k],[.371*k,-.041,.328*k],[.356*k,-.058,.301*k],
      [.331*k,-.058,.267*k],[.313*k,-.023,.246*k],[.262*k,-.017,.177*k],
      [.218*k,-.015,.104*k],[.201*k,-.031,.083*k],[.191*k,-.056,.08*k],
      [.158*k,-.053,.104*k],[.114*k,-.009,.12*k],[.019*k,-.008,.066*k],
      [-.109*k,-.009,-.01*k],[-.14*k,-.048,-.016*k],[-.176*k,-.061,-.035*k],
      [-.208*k,-.056,-.059*k],[-.218*k,-.035,-.065*k],[-.219*k,-.012,-.072*k]
    ],150,9);
    strand.name='wire';strand.userData.drawFraction=0;
    cords.push(strand);
  }
  return {plate,clips,cords};
}

  const path=[
    [-.752,-.348],[-.685,-.329],[-.658,-.287],[-.619,-.298],
    [-.596,-.264],[-.538,-.257],[-.485,-.204],[-.433,-.211],
    [-.406,-.176],[-.391,-.113],[-.363,-.079],[-.315,-.068],
    [-.253,-.091],[-.212,-.116],[-.186,-.094],[-.175,-.051],
    [-.139,-.047],[-.095,.023],[-.055,.011],[-.019,.051],
    [.03,.037],[.062,.083],[.129,.066],[.152,.102],
    [.164,.161],[.216,.168],[.253,.144],[.295,.132],
    [.361,.154],[.385,.201],[.426,.217],[.456,.262],
    [.491,.249],[.528,.29],[.57,.289],[.604,.349],
    [.647,.337],[.711,.406]
  ];
  function faultLine(x){
    let j=1;while(j<path.length-1&&path[j][0]<x)j++;
    const [a,b]=path[j-1],[c,d]=path[j];
    return mix(b,d,(x-a)/(c-a));
  }
  function finish(color,rough,coat){
    const m=pbr(color,rough,0);m.side=T.DoubleSide;
    m.clearcoat=coat;m.clearcoatRoughness=.24;return m;
  }
function setFixings(clips,cords,healed){
    clips.forEach((v,i)=>{const a=step(.018+.154*i,.259+.154*i,healed);
      v.visible=a>.001;v.position.y=.011-(1-a)*.49;v.rotation.x=(1-a)*.82;
      v.scale.setScalar(.68+.32*a)});
    cords.forEach((c,i)=>{const f=step(.613+i*.096,.889+i*.09,healed);
      const {tubularSegments,radialSegments}=c.geometry.parameters;
      const rings=Math.floor(tubularSegments*f);
      c.userData.drawFraction=rings/tubularSegments;
      c.visible=rings>0;
      c.geometry.setDrawRange(0,rings*radialSegments*6);
      c.updateWorldMatrix(true,false);
    });
}

function animal(){

  const p=group(rig),skin=lit(hue('skin',0x604d31),14,0x665234),gold=lit(hue('mark',0xe4a24f),20,0x553315);
  p.name="turtle";
  const keratin=pbr(0xffffff,.39,.016),bronze=C(hue('shell',0x472111)),amber=C(hue('mark',0xfabb2e));
  keratin.clearcoat=.34;keratin.clearcoatRoughness=.36;
  const plates=[];
  for(let n=-2;n<=2;n++)plates.push([0,n*.352,.325,.206]);
  for(let d of [-1,1])for(let n=0;n<4;n++){
    const z=(n-1.5)*.417;
    plates.push([d*(.603-.346*z*z),z,.362,.258]);
  }
  for(let i=0;i<24;i++)plates.push([.977*sin(i*tau/24),.977*cos(i*tau/24),.19,.176]);
  // Raised vertebral and costal scutes with interrupted amber rays.
  const crown=sheet(p,keratin,300,116,(u,v)=>{
    const a=tau*u,b=v*PI/2,r=cos(b),x=r*sin(a),z=r*cos(a);
    let id=0,dx=0,dz=0,d=90,d2=91;
    for(let i=0;i<plates.length;i++){
      const [px,pz,w,h]=plates[i],j=(x-px)/w,k=(z-pz)/h;
      const q=j*j+k*k;
      if(q<d){d2=d;d=q;dx=j;dz=k;id=i}else d2=min(q,d2);
    }
    const ridge=step(.006,.236,d2-d),rad=sqrt(d),phi=Math.atan2(dx,dz),offset=seed(57+id)*6.28;
    const rings=sin(74*rad+offset+sin(7*phi)+1.4*sin(11*rad));
    const streak=sin(6*phi+offset+.52*sin(rad*7+phi))+.37*sin(11*phi+offset)+.24*cos(12*rad-3*phi);
    const pigment=.11+.72*step(.14,1.19,streak)*step(.15,.55,rad)*(1-step(.49,1.2,rad)*.79)+.27*bell(rad/.26);
    const bright=.785+.13*seed(id+732)+.041*rings+.052*sin(16*x+19*z)+.039*seed(x+31*z);
    const c=bronze.clone().lerp(amber,pigment*(.47+.458*seed(id*3))).multiplyScalar(bright*(.35+.65*ridge));
    const f=1-.015*(1-ridge)+.0012*rings+.014*cos(24*a)*bell(v/.071);
    return [1.124*f*x,.041+1.013*sin(b)*f+.015*ridge-.045*z,1.456*f*z-.092,c.r,c.g,c.b];
  },true);
  crown.name="carapace";
  const bone=lit(0x9b713a,21,0x563e26);
  const horn=pbr(0xffffff,.526);
  horn.side=T.DoubleSide;horn.clearcoat=.254;horn.clearcoatRoughness=.329;
  // Coordinates use the plastron's own elliptical chart. The two forks
  // pass under the clasps between the eyelets. Their tips run out on
  // separate scutes. The same main break locates both wall notches.

  const forks=[
    [[-.363,-.079],[-.341,-.109],[-.353,-.129],[-.301,-.155],
      [-.256,-.167],[-.243,-.204],[-.194,-.23],[-.198,-.268],[-.129,-.309]],
    [[.361,.154],[.327,.18],[.336,.194],[.301,.208],
      [.249,.223],[.242,.251],[.188,.264],[.174,.302],[.113,.337]]
  ];
  const tips=[
    [[-.596,-.264],[-.593,-.217],[-.564,-.202],[-.547,-.145]],
    [[-.433,-.211],[-.385,-.254],[-.389,-.293],[-.356,-.341]],
    [[-.095,.023],[-.104,.068],[-.082,.088],[-.112,.153],[-.093,.184]],
    [[.062,.083],[.091,.028],[.077,-.021],[.129,-.07]],
    [[.456,.262],[.445,.315],[.482,.347],[.469,.407],[.508,.465]],
    [[.604,.349],[.656,.29],[.695,.283]],
    [[-.243,-.204],[-.272,-.254],[-.253,-.296],[-.296,-.334]],
    [[-.194,-.23],[-.146,-.21],[-.097,-.245]],
    [[.242,.251],[.269,.278],[.252,.303],[.28,.327]],
    [[.188,.264],[.146,.233],[.101,.225],[.072,.192]]
  ];
  // Index the short segments by x once. Local tangent distance gives
  // the depth profile a consistent physical width even on steep teeth.
  const pieces=Array.from({length:128},()=>[]);
  function score(points,kind){
    for(let i=1;i<points.length;i++){
      const [x,z]=points[i-1],[b,d]=points[i],dx=b-x,dz=(d-z)*1.29;
      const len=Math.hypot(dx,dz),pad=kind===0?.139:kind===1?.078:.024;
      const seg={x,z,dx:dx/len,dz:dz/len,len,i,n:points.length-1,kind};
      for(let j=max(0,Math.floor((1+min(x,b)-pad)*64));j<=min(127,Math.floor((1+max(x,b)+pad)*64));j++)pieces[j].push(seg);
    }
  }
  score(path,0);
  for(const branch of forks)score(branch,1);
  for(const tip of tips)score(tip,2);
  const flakeBone=C(0xffe6b3),earth=C(0x71421b),cleft=C(0x2d1d15);
  function fractureSurface(x,z,y,c){
    if(abs(x)>.86||abs(z)>.52)return y;
    const edgeNoise=.0015*sin(191*x+69*z)+.0012*sin(283*z-107*x);
    let winner=10,side=0,fade=0,kind=0,hair=0;
    for(const s of pieces[min(127,Math.floor((1+x)*64))]){
      const a=x-s.x,b=(z-s.z)*1.29;
      const u=max(0,min(s.len,a*s.dx+b*s.dz)),j=u/s.len+s.i-1;
      const dist=sq(a-u*s.dx)+sq(b-u*s.dz);
      if(s.kind===2){
        if(dist<.00028){
          const q=1-j/s.n;
          hair=max(hair,(.24+.76*sqrt(q))*(1-step(.0017,.0053+.0049*q,sqrt(dist))));
        }
        continue;
      }
      const d=dist*(s.kind===1?2.16:1);
      if(d>=winner)continue;
      winner=d;side=b*s.dx-a*s.dz<0?-1:1;
      kind=s.kind;
      fade=step(0,kind?1.54:1.9,s.n-j)*(kind?1:step(0,1.96,j));
    }
    const dist=sqrt(winner),amplitude=kind?.69:1;
    const grit=.5+.5*sin(106*x+44*z+.9*cos(91*z));
    const gap=(.009+.0047*grit+.0019*cos(73*z-29*x))*(.5+.5*fade);
    const d=max(0,dist+edgeNoise);
    const slot=(1-step(.49*gap,1.56*gap,d))*fade;
    const bevel=(1-step(1.09*gap,2.1*gap,d))*fade;
    const bank=fade*(1-step(.028,.114,d));
    // Broken surfaces are broad, angular flakes with intermittent chips
    // of exposed ivory. Keep the shadowed bank slightly below its mate.
    const facet=max(0,1-abs(1.34*sin(37*x-17*z+.42*side)+.47*cos(83*z+13*x)));
    const chipWidth=.007+.032*facet+.004*sin(123*x+143*z);
    const flake=fade*(1-step(gap+chipWidth*.58,gap+chipWidth,d))*step(.64*gap,1.56*gap,d);
    const lip=(1-step(.001,.009,abs(d-gap-chipWidth*.71)))*fade*(side>0?1:.31);
    const dust=bank*step(.43,.88,grit)*(.42+.58*seed(7*Math.floor(x*231)+Math.floor(z*199)));
    const ao=fade*(1-step(gap,.056,d))*(side>0?.14:.41);
    c.multiplyScalar(1-ao).lerp(earth,.21*dust).lerp(flakeBone,min(1,.97*flake+.6*lip));
    c.lerp(cleft,min(.99,.31*bevel+.89*slot+.83*hair));
    c.multiplyScalar(1+.22*lip-.29*slot+.045*dust);
    const base=amplitude*(bank*(side>0?-.0038:.0092)+.012*flake-.003*lip);
    let h=y+base+amplitude*(.037*slot+.011*bevel)+.009*hair;
    // Keep a full bearing surface at each end of the metal bridge. The
    // two breaks cross its free span without disturbing the wire seats.
    if(abs(x)>.117&&abs(x)<.491&&abs(z)<.382){
      const k=x<0?-1:1,dx=1.062*x-.288*k,dz=1.37*z-.036-.197*k;
      const across=dx*cos(.56)-dz*sin(.56),along=dx*sin(.56)+dz*cos(.56);
      const seat=(1-step(.048,.094,abs(across)))*(1-step(.031,.075,abs(abs(along)-.155)));
      h=mix(h,max(-.316,min(-.307,h)),seat);
    }
    return h;
  }
  // A sparse set of brush marks from ground contact. Store direction
  // and width once so the groove and its bright shoulder sample together.
  const wear=[];
  for(let n=0;n<21;n++){
    const a=seed(372+n)*tau,r=.27+.598*seed(616+n);
    const x=r*sin(a),z=r*cos(a),turn=seed(552+n)*2.22-.61;
    for(let i=0;i<1+(n%4===0);i++){
      wear.push([x+.013*i,z-.017*i,sin(turn+.094*i),cos(turn+.094*i),
        .035+.089*seed(n+435+139*i),.0046+.0031*seed(n+21)]);
    }
  }
  // The geometry and satin roughness share an irregular growth field.
  // Local growth centres drift across each pair of abdominal scutes.
  const satin=new Uint8Array(321*247*4);
  const healthy=new Float32Array(321*247*4);
  const belly=sheet(p,horn,320,246,(u,v,t,i,j)=>{
    const a=u*2-1,b=v*2-1;
    const x=a*(.826+.174*a*a),z=b*(.672+.328*b*b)*sqrt(max(.00001,1-x*x));
    const r=sqrt(x*x+z*z),ax=abs(x);
    const seam=2.86*z+.41+.284*ax+.068*sin(5.3*x+z*7)+.031*sin(9*x+2*z)
               +.017*cos(21*x-z*12)+.006*sin(45*x+23*z);
    const panel=Math.floor(seam),local=seam-panel;
    const center=x+.014*sin(z*12)+.008*sin(z*18)+.0027*sin(54*z);
    const joint=max(0,min(abs(center),.35*min(local,1-local),1-r));
    const rid=step(.001,.021,joint);
    const key=46+panel+(x>0?32:0),region=seed(key);
    const warp=.091*sin(18*z+8*x)+.047*cos(28*x-18*z)+.016*sin(53*z+41*x);
    const fleck=.47*sin(17*x+12*z)+.32*sin(37*z-17*x)+.21*sin(32*x+45*z);
    const cx=.184+.262*region,cz=.327+.302*seed(96+key);
    const dx=(abs(center)-cx+.064*warp)/(.438+.107*region),dz=(local-cz+.156*warp+.054*sin(7*ax+key))/.545;
    const radius=pow(pow(abs(dx),2.65)+pow(abs(dz),2.65),1/2.65);
    const phase=radius*(29+9*region)+.53*sin(12*radius+key)+.9*fleck+.32*sin(30*ax+9*local);
    const shoulder=step(.25,.89,cos(phase-.73)),line=step(.5,.996,cos(phase));
    const mask=rid*step(.088,.37,radius)*(1-.67*step(.71,1.3,radius))*(.46+.47*step(-.57,.8,fleck+.18*sin(phase*.26)));
    const band=(shoulder*.54-line+.23*sin(phase*1.93+warp))*mask;
    // Rubbed amber at the centre, darker iron-brown mottling toward
    // individual margins and a trace of earth in protected corners.
    const ox=(ax-.56-.136*seed(key+8)+.53*warp)/(.144+.133*region);
    const oz=(local-.43-.19*region+.76*warp)/(.21+.19*seed(37+panel));
    const patch=(1-step(.22,1.41,Math.hypot(ox,oz)+.17*fleck))*
        (.147+.437*step(.39,.91,region))*step(.02,.076,joint);
    const width=.018+.006*sin(12*x-13*z)+.005*seed(111+key);
    const dirt=(1-step(.004,.071,joint))*(.34+.52*step(-.41,.63,fleck))+
        .51*step(.739,.988,r)*(.7+.24*sin(19*x-14*z));
    let score=0,highlight=0;
    for(const [px,pz,s,d,len,w] of wear){
      if(abs(x-px)>len+.018||abs(z-pz)>len+.018)continue;
      const along=((x-px)*d+(z-pz)*s)/len;
      if(abs(along)>1)continue;
      const depth=((z-pz)*d-(x-px)*s)/w+.39*along*along;
      const amount=(1-sq(along))*(.74+.26*sin(22*along))*rid;
      score=max(score,bell(depth)*amount);
      highlight=max(highlight,bell(depth-1.11)*amount);
    }
    const c=C(0xc5a666).lerp(C(0x865329),.086+.204*region+.23*step(.608,.973,r));
    c.lerp(C(0x5b351b),patch).lerp(C(0x694122),.321*dirt);
    c.lerp(C(0x55331b),.73*(1-step(.001,width,joint)));
    c.multiplyScalar((.686+.314*rid)*(.94+.092*band+.105*region+.067*fleck-.397*score+.318*highlight));
    const texel=4*(j*321+i);
    satin[texel+1]=255*clamp(.721+.078*fleck+.184*dirt+.105*line+.091*score);satin[texel+3]=255;
    // Preserve the wire bearing surface and outer glove contact region.
    const fixed=max(1-step(.423,.563,r),step(.817,.942,r));
    const oldWarp=Math.hypot((ax-.317-.072*region)*1.47,(local-.47)*.546);
    const oldBand=(.69*sin(oldWarp*124+warp*3.1+region*6)+.31*cos(65*ax+8*local+sin(11*z)+4*sin(7*x)))*rid;
    const texture=mix(.00142*band-.0024*score+.00063*highlight,.00047*oldBand,fixed);
    const curve=.012*bell(r/.264)+.0034*rid*sin(PI*local)*sin(3.2*ax);
    const height=-.078-.225*sqrt(max(0,1-r*r))-.017*rid-texture-curve;
    const cleanIndex=(j*321+i)*4;
    healthy[cleanIndex]=height;healthy[cleanIndex+1]=c.r;healthy[cleanIndex+2]=c.g;healthy[cleanIndex+3]=c.b;
    return [1.062*x,fractureSurface(x,z,height,c),-.07+1.37*z,c.r,c.g,c.b];
  },true);
  horn.roughnessMap=new T.DataTexture(satin,321,247,T.RGBAFormat);
  horn.roughnessMap.magFilter=horn.roughnessMap.minFilter=T.LinearFilter;
  horn.roughnessMap.needsUpdate=true;
  belly.name='plastron';
  const cured=oval(p,bone,0,-.061,-.07,1.055,.186,1.36);
  // A continuous marginal flange rolls over into the domed shell.
  // Broader plates form the lateral bridges. The arc recedes at the legs.
  const bridgeHorn=pbr(0xffffff,.468,.011);bridgeHorn.side=T.DoubleSide;
  bridgeHorn.clearcoat=.21;bridgeHorn.clearcoatRoughness=.36;
  const flange=[[1.006,-.144,1.308],[1.041,-.131,1.362],[1.062,-.105,1.393],
    [1.076,-.083,1.412],[1.098,-.04,1.433],[1.114,.012,1.45],
    [1.118,.041,1.456],[1.088,.105,1.405],[1.033,.132,1.36]];
  const bridge=sheet(p,bridgeHorn,400,32,(u,v)=>{
    const a=tau*u,[w,y,h]=spline(flange,v),lateral=pow(abs(sin(a)),8);
    const retreat=bell((abs(cos(a))-.675)/.14);
    const f=24*u+.22*sin(4*a)+.102*sin(9*a)+.06*sin(11*v+cos(3*a));
    const id=Math.floor(f),p=f-id,cut=1-step(.008,.066,min(p,1-p));
    const tone=seed((id+24)%24+611);
    const stepLine=bell((v-.366+.026*sin(7*a))/.061);
    const mark=.28+.38*tone+.15*cos(13*p+4*v+sin(a*23));
    const c=C(0x734522).lerp(C(0xc18745),mark)
      .lerp(C(0x4b2d16),.67*step(.628,.933,v));
    c.multiplyScalar((.83+.18*lateral+.093*sin(27*v+3*p))*(1-.64*cut)*(1-.47*stepLine));
    const r=1-.009*cut-.044*retreat+.007*lateral-.0035*stepLine+.0022*cos(16*p+2*v);
    return [r*w*sin(a),y-.034*cos(a)*v+.0047*cut-.019*lateral*sin(v*PI),
      r*h*cos(a)-.071-.023*v,c.r,c.g,c.b];
  },true);
  bridge.name='marginal scutes';
  // Back the curved bridge with a return to the exact lower edge of the
  // dome. Twelve hundred intervals include every knot of both edge profiles.
  function rimPoint(o,cols,row,u){
    const p=o.geometry.attributes.position,f=cols*u;
    const i=min(cols-1,Math.floor(f)),a=row*(cols+1)+i;
    return V().fromBufferAttribute(p,a).lerp(V().fromBufferAttribute(p,a+1),f-i);
  }
  const join=sheet(p,bridgeHorn,1200,2,(u,v)=>{
    const a=rimPoint(bridge,400,20,u),b=rimPoint(crown,300,0,u);
    const q=a.lerp(b,v),tone=.86+.11*cos(tau*24*u)-.19*sin(PI*v);
    const c=C(0x8c5729).lerp(C(0x533219),v*.57).multiplyScalar(tone);
    return [q.x,q.y,q.z,c.r,c.g,c.b];
  },true);
  join.name='bridge return';
  // A real aperture through both shell meshes. Sort triangles once by their
  // distance from the mouth, then seek the cut with a draw range. The same
  // opening is present in the colour, shadow and depth-of-field passes.
  const rx=.65,rz=.50,cz=-.049,sectionLayer=anatomyLayer(p);
  function aperture(geometry,sx,sz,offset,inner){
    const pos=geometry.attributes.position,idx=geometry.index.array;
    const dist=new Float32Array(pos.count),radii=new Float32Array(idx.length/3);
    const order=new Uint32Array(radii.length);
    for(let i=0;i<pos.count;i++){
      const radius=Math.hypot(pos.getX(i)*sx/rx,(pos.getZ(i)*sz+offset-cz)/rz);
      dist[i]=inner&&pos.getY(i)>0?10:radius;
    }
    for(let j=0;j<order.length;j++){
      const k=j*3;order[j]=j;
      radii[j]=min(dist[idx[k]],dist[idx[k+1]],dist[idx[k+2]]);
    }
    order.sort((a,b)=>radii[a]-radii[b]);
    const sorted=new idx.constructor(idx.length);
    for(let j=0;j<order.length;j++){
      const k=3*order[j];
      sorted[j*3]=idx[k];sorted[j*3+1]=idx[k+1];sorted[j*3+2]=idx[k+2];
    }
    geometry.setIndex(new T.BufferAttribute(sorted,1));
    return scale=>{
      // Leave one grid cell beneath the bevel while the opening is small.
      const radius=scale>0?max(0,scale+(inner?.089:-.025)):0;
      let a=0,b=order.length;
      while(a<b){
        const i=(a+b)>>>1;
        if(radii[order[i]]<radius)a=i+1;else b=i;
      }
      geometry.setDrawRange(a*3,idx.length-a*3);
    };
  }
  // The supporting oval originally shared the stock sphere with other parts.
  cured.geometry=cured.geometry.clone();
  const cutSkin=aperture(belly.geometry,1,1,0,false);
  const cutBase=aperture(cured.geometry,1.055,1.36,-.07,true);


  const radio=group(p,.028,1.078,-.27);
  radio.name='receiver';
  // A cured fillet spreads tangent to the scutes. The underside runs
  // into the shell and the shoulder curls up around the mounting shoe.
  const resin=pbr(0x9c6632,.354),housing=pbr(0x25332f,.48,.18),rubber=pbr(0x192529,.54,.028);
  resin.side=T.DoubleSide;resin.clearcoat=.56;resin.clearcoatRoughness=.245;
  const seal=[[.003,-.087],[.67,-.089],[.966,-.052],[1,-.027],[.969,-.011],
    [.907,-.004],[.82,-.006],[.76,.013],[.704,.033],[.591,.041],[.001,.041]];
  const bedding=sheet(radio,resin,112,22,(u,v)=>{
    const a=tau*u,[r,h]=spline(seal,v);
    const ripple=.032*cos(7*a+.7)+.018*sin(13*a+.93)+.013*sin(5*a);
    const edge=r*(1+r*r*ripple);
    const x=edge*.248*sin(a),z=edge*.313*cos(a);
    const y=h-.165*x*x-.126*z*z+.005*r*sin(4*a+5*v);
    const c=.79+.146*cos(7*a+4*v)+.065*sin(17*a)+.11*step(.61,.8,v);
    return [x,y,z,c,c*.941,c*.908];
  },true);
  bedding.name='epoxy';
  box(radio,rubber,0,.056,0,.244,.056,.346);
  box(radio,housing,0,.089,0,.236,.048,.333);
  box(radio,steel,0,.114,-.013,.181,.009,.222);
  for(let i=0;i<3;i++)box(radio,black,-.015,.12,-.056+.041*i,.112,.006,.009);
  for(const k of [-1,1])bean(radio,steel,k*.09,.114,-.137,.009,.004,.009);
  const indicator=finish(0x47d4bf,.22,.33);
  indicator.emissive=C(0x26d7b4);indicator.emissiveIntensity=.23;
  bean(radio,indicator,-.083,.116,.129,.019,.011,.018).name='tracker';
  pipe(radio,rubber,.026,[[.068,.068,-.139],[.071,.092,-.198],[.081,.116,-.248]],8);
  pipe(radio,rubber,.014,[[.079,.113,-.239],[.122,.245,-.702],[.173,.397,-1.222]],16);
  bean(radio,rubber,.173,.397,-1.222,.016);
  const {plate,clips,cords}=fixings(p,rubber);
  // Score a shallow seat under each curved strand. Sample the curve used by
  // the tool so that the glint, its contact line and the glove stay together.
  const contour=belly.geometry.attributes.position,pigment=belly.geometry.attributes.color;
  const grooves=cords.map(o=>o.geometry.parameters.path.getSpacedPoints(90));
  for(let i=0;i<contour.count;i++){
    const x=contour.getX(i),z=contour.getZ(i)+.034;
    if(abs(x)>.271||abs(z)>.17)continue;
    let d2=1;
    for(const strand of grooves)for(const pt of strand){
      d2=min(d2,sq(x-pt.x)+sq(z-pt.z));
    }
    const trough=exp(-d2/.000147)*(1-step(.14,.248,abs(x)));
    if(trough<.001)continue;
    contour.setY(i,contour.getY(i)+.0034*trough);
    const tone=1-.12*trough;
    pigment.setXYZ(i,tone*pigment.getX(i),tone*pigment.getY(i),tone*pigment.getZ(i));
  }
  belly.geometry.computeVertexNormals();
  // Evaluate the engraved and intact surfaces at the same vertices so
  // changing damage never changes an aperture index or a wire socket.
  const engraving=new Float32Array(contour.count*4);
  for(let i=0;i<contour.count;i++){
    const j=i*4;
    engraving[j]=contour.getY(i);engraving[j+1]=pigment.getX(i);
    engraving[j+2]=pigment.getY(i);engraving[j+3]=pigment.getZ(i);
  }
  let previousDamage=1;
  function setDamage(value){
    if(previousDamage===value)return;
    for(let i=0;i<contour.count;i++){
      const j=4*i;
      contour.setY(i,mix(healthy[j],engraving[j],value));
      pigment.setXYZ(i,mix(healthy[j+1],engraving[j+1],value),
        mix(healthy[j+2],engraving[j+2],value),mix(healthy[j+3],engraving[j+3],value));
    }
    previousDamage=value;
    pigment.needsUpdate=contour.needsUpdate=true;belly.geometry.computeVertexNormals();
  }
  const head=group(p,0,.17,1.02);head.name="turtle head";
  const eyes=[],legs=[];
  // Longitudinal sections run from the throat to the turned-down end of the beak.
  const profile=[[0,-.074,-.25,.214,.184],[0,-.067,.12,.212,.176],[0,-.025,.34,.237,.217],[0,.034,.51,.306,.23],[0,.059,.67,.324,.24],[0,.062,.808,.292,.217],[0,.041,.938,.203,.157],[0,.021,1.031,.126,.118],[0,-.038,1.089,.055,.062],[0,-.095,1.107,.002,.003]];
  const shellSkin=lit(0xffffff,16,0x443626,{side:T.DoubleSide});
  function scalePattern(u,v){
   let a=tau*u,[,cy,z,w,h]=spline(profile,v);
   const i=u*35+.34*sin(z*9),j=z*22+.12*sin(5*a+11*z);
   let first=99,second=99,id=0;
   for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
    let iy=Math.round(j)+dy,ix=Math.round(i)+dx,num=(ix+35)%35+39*iy;
    let d=sq(ix+.4*(seed(num)-.5)-i)+sq(iy+.59*(seed(num+331)-.5)-j);
    if(d<first){second=first;first=d;id=num}else second=min(second,d);
   }
   const ridge=step(.02,.22,second-first),m=seed(id+76),snout=step(.84,1.069,z);
   const f=1+(.016*ridge+.011*sin(13*a+9*z)+.009*m)*(1-snout);
   const y=cy+h*cos(a)*f-.034*bell((z-.83)/.11)*bell((abs(sin(a))-.88)/.17);
   const x=w*sin(a)*f;
   const fleck=step(.48,.91,m+.22*sin(14*a+z*13))*(1-snout);
   const c=C(0x352e20).lerp(C(hue('skin',0x695633)).multiplyScalar(1.34),.23+.72*fleck).lerp(C(hue('mark',0xdaa951)),.79*step(.89,.99,m));
   c.lerp(C(0x89613a),.76*step(-.05,-.13,y)).lerp(C(0xba8d54),snout*(.83+.076*cos(29*a+5*z))).multiplyScalar(.57+.36*ridge+.15*m);
   return [x,y,z,c.r,c.g,c.b];
  }
  sheet(head,shellSkin,208,158,scalePattern,true);
  // Divide each limb into staggered, irregular scutes. The gap between the
  // two nearest cells drives the recess, and its own tint sits on each face.
  function scales(u,v,cols,rows,origin){
    const j=v*rows+.094*sin(5*tau*u+4*v);
    let a=9,b=9,tone=0;
    for(let n=Math.round(j)-1;n<=Math.round(j)+1;n++){
      const i=u*cols+(n&1)*.52+.134*cos(v*5+u*tau*2);
      for(let m=Math.round(i)-1;m<=Math.round(i)+1;m++){
        const key=origin+((m+cols)%cols)+n*43;
        const d=sq(m-i+.36*(seed(key)-.5))+sq(n-j+.29*(seed(207+key)-.5));
        if(d<a){b=a;a=d;tone=seed(key+77)}else b=min(b,d);
      }
    }
    const ridge=step(.016,.271,b-a);
    const c=C(0x483620).lerp(C(hue('skin',0x695633)).multiplyScalar(1.52),.39*tone+.46*step(.69,.94,tone));
    c.multiplyScalar((.57+.43*ridge)*(1.12-.33*a));
    return [c,ridge*(1-.5*a)];
  }
  // Join the angular seam and both poles. A single shared vertex at
  // either end gives the bend and the shadow pass the same closed surface.
  function closeLimb(o,n,m){
    const g=o.geometry,idx=g.index.array,faces=[];
    const weld=i=>{
      const a=i%(n+1),b=i-a;
      return b===0||b===m*(n+1)||a===n?b:i;
    };
    for(let i=0;i<idx.length;i+=3){
      const a=weld(idx[i]),b=weld(idx[i+1]),c=weld(idx[i+2]);
      if(a!==b&&b!==c&&a!==c)faces.push(a,b,c);
    }
    g.setIndex(faces);g.computeVertexNormals();g.computeBoundingSphere();
    return o;
  }
  // The pads are mapped in the sole plane. Angular strips pinching at
  // the centre used to leave a dark radial mark in the lifted foot.
  function soleScale(x,z,id){
    const i=x/.049+.16*sin(z*31),j=z/.054+.09*cos(x*28);
    let d=99,next=99,shade=0;
    for(let r=Math.round(j)-1;r<=Math.round(j)+1;r++){
      const u=i-.46*(r&1);
      for(let s=Math.round(u)-1;s<=Math.round(u)+1;s++){
        const key=id+r*71+s;
        const h=sq(s-u+.39*(seed(key)-.5))+sq(r-j+.4*(seed(key+22)-.5));
        if(h<d){next=d;d=h;shade=seed(key+4)}else next=min(next,h);
      }
    }
    const ridge=step(.024,.238,next-d);
    const c=C(0x875934).lerp(C(0xdfad66),.21+.69*shade);
    c.multiplyScalar((.57+.42*ridge)*(1.08-.26*d));
    return [c,ridge];
  }
  const claw=finish(0xffffff,.391,.185);
  const chin=lit(0x926f48,16,0x51412e);
  loft(head,chin,[[0,-.181,.667,.126,.154],[0,-.151,.714,.22,.209],[0,-.093,.808,.212,.206],[0,-.048,.839,.157,.183]],32,14);
  const shadow=lit(0x261a14,4,0x0d0b09),iris=finish(0xae6d27,.31,.25);
  const cornea=finish(0x120f0e,.17,.81),catchLight=flat(0xfff2d8);
  const lipHorn=lit(0xb0854c,25,0x654228),eyelid=lit(0xffffff,15,0x55422e,{side:T.DoubleSide});
  for(let k of [-1,1]){
    const eye=group(head,k*.279,.118,.792);eye.rotation.y=k*1.155;
    oval(eye,shadow,0,0,.002,.078,.062,.032);
    oval(eye,iris,0,0,.012,.059,.046,.023);
    oval(eye,cornea,0,0,.022,.042,.04,.021);
    // Keep the eye full and round during blinks. Lids slide over the
    // convex cornea. Their leading edges meet just below the pupil.
    const spark=bean(eye,catchLight,-.013,.014,.041,.009,.006,.003);
    spark.rotation.z=.34;
    const lids=[-1,1].map(side=>sheet(eye,eyelid,32,8,(u,v,blink)=>{
      const s=sin(PI*(u-.5)),edge=cos(PI*(u-.5)),x=.082*s;
      const opening=side>0?.042:.036;
      const margin=mix(-.003,side*opening+.004*s,1-blink);
      const y=edge*mix(margin,side*.074,v);
      const z=-.009+.059*sqrt(max(0,1-sq(x/.085)-sq(y/.074)))+.003*bell(v/.26);
      const c=C(side>0?0x624629:0x916537).lerp(C(0x352718),.6*bell(v/.1))
        .multiplyScalar(.92+.055*cos(29*s)+.06*sin(17*s+v*3));
      return [x,y,z,c.r,c.g,c.b];
    },true));
    eyes.push({lids,spark});
    const nostril=group(head,k*.072,.066,1.044);
    nostril.rotation.set(-.56,k*.45,k*.27);
    oval(nostril,chin,0,0,0,.022,.015,.009);
    oval(nostril,shadow,0,0,.006,.015,.008,.007);
    // Sample the actual turned-down beak, so the mouth line stays flush
    // with the side of the cheek and curls around the hooked tip.
    const seam=[],lip=[];
    for(let i=0;i<=30;i++){
      const u=i/30,v=.594+.406*u;
      const angle=1.999+.144*sin(PI*u)+.336*step(.81,1,u);
      const [x,y,z]=scalePattern(k*angle/tau,v);
      seam.push([x*1.012,y,z+.004*u]);
      lip.push([x*1.008,y-.01,z+.002*u]);
    }
    pipe(head,shadow,.0069,seam,43,7);
    pipe(head,lipHorn,.0059,lip,43,7);
    for(let j=0;j<4;j++)pipe(head,skin,.008,[[k*.156,.069,.156+j*.049],[k*(.221+j*.009),-.017,.19+j*.056],[k*.137,-.174,.182+j*.041]],10,5);
    for(let f of [-1,1]){
      const thigh=group(p,.672*k,-.079,.8*f);
      const limb=lit(0xffffff,12,0x443928,{side:T.DoubleSide});
      const offset=f>0?.36:.313,origin=212+61*k+190*f;
      const armPath=[[.243,-.291,offset,.107,.099],[.244,-.208,offset-.036,.117,.127],
        [.222,-.145,.233,.148,.158],[.131,-.073,.107,.164,.195],[-.046,.009,.014,.144,.139],[-.115,.038,-.049,.066,.044]];
      const arm=sheet(thigh,limb,84,54,(u,v)=>{
        const a=tau*u,[cx,y,z,w,h]=spline(armPath,v);
        const [c,relief]=scales(u,v,14,9,origin);
        const cap=sqrt(max(0,1-sq(max(0,1-min(v,1-v)*17))));
        const r=(1+.082*relief+.021*sin(11*a+4*v)+.012*cos(61*v))*cap;
        c.multiplyScalar(1-.39*step(.42,.91,v));
        return [k*cx+w*sin(a)*r,y,f*z+h*cos(a)*r,c.r,c.g,c.b];
      },true);
      closeLimb(arm,84,54).name='forearm';
      // The wrist follows the foot, the shoulder remains rooted and the
      // elbow swings through half the arc. Cache bind vertices for seeks.
      const geo=arm.geometry,rest=geo.attributes.position.array.slice();
      const weights=Array.from({length:55},(_,j)=>1-step(.055,.798,j/54));
      function bend(ankle){
        const dx=ankle.x-.244*k,dy=ankle.y+.247,dz=ankle.z-offset*f;
        const xyz=geo.attributes.position;
        for(let j=0,i=0;j<=54;j++){
          const w=weights[j],curve=.073*k*w*(1-w);
          for(let n=0;n<=84;n++,i+=3){
            xyz.array[i]=rest[i]+dx*w+curve;
            xyz.array[i+1]=rest[i+1]+dy*w;
            xyz.array[i+2]=rest[i+2]+dz*w;
          }
        }
        xyz.needsUpdate=true;
        geo.computeVertexNormals();geo.computeBoundingSphere();
      }
      const paw=group(thigh,.244*k,-.247,offset*f);
      if(f>0)paw.name='foot';
      const footPath=[[0,-.18,.042,0,0],[0,-.18,.042,.049,.048],[0,-.18,.046,.09,.092],
        [0,-.175,.04,.127,.134],[0,-.157,.034,.151,.152],[0,-.114,.024,.154,.156],
        [0,-.013,0,.129,.124],[0,.058,-.017,.115,.118],[0,.113,-.038,.072,.076],[0,.127,-.034,0,0]];
      const foot=sheet(paw,limb,90,64,(u,v)=>{
        const a=tau*u,[x,y,z,w,h]=spline(footPath,v);
        const [c,relief]=scales(u,v,13,9,67+origin);
        const plane=1-step(.309,.492,v);
        const r=1+(1-plane)*(.082*relief+.014*sin(9*a+3*v))+.028*cos(5*a+.41*origin);
        const X=x+w*r*sin(a)*(.961+.084*cos(a)),Z=z+h*r*cos(a)*(1+.073*plane);
        c.lerp(C(0xa9723f),.08+.27*relief);
        let Y=max(-.18,y);
        if(plane>0){
          const [pad,ridge]=soleScale(X,Z,origin);
          c.lerp(pad,plane);Y+=.0052*plane*(1-ridge);
        }
        return [X,Y,Z,c.r,c.g,c.b];
      },true);
      closeLimb(foot,90,64).name='sole';
      // Splayed horn claws. Their thick, shaded roots grow out of the
      // toe, and each pale tip turns down just above the supporting pad.
      for(let j=0;j<(f>0?5:4);j++){
        const ix=j-(f>0?2:1.5),bend=.133*ix+.057*(seed(origin+j)-.5);
        const reach=.139+.019*seed(j+21+origin)-.007*abs(ix);
        const base=.122-.012*ix*ix,scale=1-.075*abs(ix);
        const profile=[[0,0],[.14,.021],[.34,.026],[.55,.022],[.81,.012],[1,0]];
        const nail=sheet(paw,claw,18,16,(u,v)=>{
          const a=tau*u,[s,w]=spline(profile,v);
          const x=w*scale*cos(a),y=.81*w*scale*sin(a);
          const c=C(0x6a4622).lerp(C(0xe4c287),step(.23,.93,s));
          c.multiplyScalar(.94+.05*sin(6*a+.61*ix)+.04*seed(j+origin));
          return [ix*.051+x*cos(bend)+reach*s*sin(bend),-.132+.017*sin(PI*s)-.036*s*s+y,
            base+reach*s*cos(bend)-x*sin(bend),c.r,c.g,c.b];
        },true);
        closeLimb(nail,18,16).name='claw';
      }
      const contact=shade(world,0,0,.208,.247);contact.position.y=.0005;contact.scale.y=.25;
      legs.push({thigh,bend,paw,contact,k,f,offset});
    }
  }
  return (t,flip,healed,walking,up)=>{
    setDamage(motion.damage);belly.visible=true;cured.scale.y=.163;
    const windowScale=motion.open;
    cutSkin(windowScale);cutBase(windowScale);
    sectionLayer(t,o.interior===false?0:windowScale);
    radio.visible=motion.tracker;radio.rotation.set(-.14,.13,.014);
    plate.visible=healed>.001&&windowScale<.009;
    setFixings(clips,cords,healed);
    head.rotation.set(.087*sin(t*4.4)-.051,.24*sin(t*3.1)+.117*cos(t*5)+motion.gaze,.09*cos(t*4));
    head.position.z=1.04-.59*flip+.073*cos(5*t);
    const blink=motion.blink??bell(((t+.3)%2.39-1.1)/.068);
    for(const {lids,spark} of eyes){
      for(const lid of lids)lid.redraw(blink);
      spark.visible=blink<.59;
    }
    const cadence=1.21,seconds=motion.travel/1.15,supported=up;
    const balance=walking*cos(tau*seconds*cadence);
    const rocking=1-.78*supported;
    p.position.x=.046*balance*rocking;
    p.position.y=.013*walking*rocking*cos(2*tau*seconds*cadence-.33);
    p.rotation.z=-.048*balance*rocking;
    head.rotation.z+=.043*balance;
    head.position.y=.17+.017*walking*sin(tau*seconds*cadence-.5);
    p.updateWorldMatrix(true,false);
    for(const {thigh,bend,paw,contact,k,f,offset} of legs){
      // During stance the floor advances by 1.15 units per second.
      // Swing recovers exactly one stride. The first step lifts in place
      // before the wheels roll, so the opposite foot can already bear load.
      const plant=1-step(.001,.205,flip),carried=f>0?0:supported;
      const phase=(seconds*cadence+.28+(k*f>0?0:.5))%1;
      const swing=clamp((phase-.56)/.44);
      const power=walking*(1-carried);
      const reach=(.28-phase+ease(swing))*1.15/cadence*power;
      const arc=sq(sin(PI*swing))*power;
      const lift=.147*arc+.142*carried;
      const soleY=(site.visible?-.006:-.004)+lift;
      const turn=.181*k+.117*k*arc;
      const pitch=.218*sin(tau*swing)*sin(PI*swing)*power-.09*carried;
      thigh.rotation.x=f*.026+.043*cos(t*3+k)*(1-plant);
      thigh.rotation.y=.09*k*flip;
      thigh.updateWorldMatrix(true,false);
      const rot=new T.Quaternion().setFromEuler(new T.Euler(pitch,turn,.118*k*arc));
      const local=new T.Quaternion().setFromRotationMatrix(localMatrix(thigh)).invert().multiply(rot);
      // A horizontal sole and fixed yaw lock the entire footprint. Raise
      // the rear feet clear of the tile while supported by the frame.
      const target=V(k*(.907+.062*arc-.107*carried),.18+soleY,.8*f+offset*f+reach+.046*carried);
      paw.position.set(.244*k,-.255,offset*f).lerp(target.applyMatrix4(localMatrix(thigh).invert()),plant);
      paw.rotation.set(.072,k*(.24+(f>0?.104:.762)*flip),.071*sin(t*3+k));
      paw.quaternion.slerp(local,plant);
      bend(paw.position);
      paw.updateWorldMatrix(true,false);
      const sole=toStage(paw,V(0,-.18,.047));
      contact.position.x=sole.x;contact.position.z=sole.z;
      contact.visible=plant>.11;
      const patch=max(.04,plant*(1-4.2*lift));contact.scale.set(patch,.25,patch);
    }
  };
}
function clinician(k){
 // One pair of hands. Work in the moving shell's axes: +z towards its head,
 // -y out of the plastron. Mirroring the whole hand preserves thumb opposition.

 const cast=clinician.cast||(clinician.cast=rescueCast());
 const plus=k>0, hand=group(rig); hand.name='glove'; hand.scale.x=k;
 const nitrile=pbr(hue('glove',0x5482b8),.432,0),coat=cast.coat;
 nitrile.normalMap=cast.normal;nitrile.normalScale=new T.Vector2(.41,.387);
 nitrile.clearcoat=.229;nitrile.clearcoatRoughness=.397;
 nitrile.sheen=.21;nitrile.sheenColor=C(0x8ac3f9);
 coat.sheen=.28;coat.sheenColor=C(0xe4f6fd);
 const cuff=pbr(hue('cuff',o.glove??0x4377b0),.391), sleeve=group(world);sleeve.name='sleeve';
 // Continuous tapered skin across both joints. Parallel transport keeps the
 // transverse folds on the same side of each turning finger.
 let restWeight=0,pressPitch=0;
 function skinTube(parent,material,n,h,detail){
   const geo=new T.BufferGeometry(),indices=[],uv=[];
   const pos=new T.BufferAttribute(new Float32Array((h+1)*(n+1)*3),3);
   for(let j=0;j<=h;j++)for(let i=0;i<=n;i++){
     uv.push(i/n,j/h);
     if(i===n||j===h)continue;
     const a=j*(n+1)+i,b=a+n+1;
     indices.push(a,a+1,b,b,a+1,b+1);
   }
   geo.setAttribute('position',pos);geo.setIndex(indices);
   geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
   const o=mesh(parent,geo,material),rings=Array.from({length:h+1},()=>V());
   o.frustumCulled=false;o.castShadow=o.receiveShadow=true;
   const tangent=V(),across=V(),side=V(),p=V();
   const draw=data=>{
     const rows=rings.map((pt,j)=>{
       const row=spline(data,j/h);pt.fromArray(row);return row;
     });
     if(pressPitch&&parent===hand&&(o===palm.mesh||o===hem.mesh||o===welting.mesh)){
       across.set(-sin(pressPitch)*0.5337255691051794,cos(pressPitch)*0.5337255691051794,0.8456577421648502);
     }else if(parent===hand)across.set(sin(restWeight*1.41),0,cos(restWeight*1.41));else across.set(0,0,1);
     for(let j=0;j<=h;j++){
       tangent.subVectors(rings[min(h,j+1)],rings[max(0,j-1)]).normalize();
       if(abs(across.dot(tangent))>.998)across.set(0,abs(tangent.y)>.9?0:1,abs(tangent.y)>.9?1:0);
       side.crossVectors(tangent,across).normalize();
       across.crossVectors(side,tangent).normalize();
       const [, , ,w,d]=rows[j];
       for(let i=0;i<=n;i++){
         const a=i*tau/n,rad=detail?detail(a,j/h):1;
         p.copy(rings[j]).addScaledVector(across,max(.0002,w)*cos(a)*rad)
           .addScaledVector(side,max(.0002,d)*sin(a)*rad);
         pos.setXYZ(j*(n+1)+i,p.x,p.y,p.z);
       }
     }
     pos.needsUpdate=true;geo.computeVertexNormals();
     const normals=geo.attributes.normal;
     for(let j=0;j<=h;j++){
       const first=j*(n+1),last=first+n;
       p.fromBufferAttribute(normals,first).add(side.fromBufferAttribute(normals,last)).normalize();
       for(let i of [first,last])normals.setXYZ(i,p.x,p.y,p.z);
     }
     geo.computeBoundingSphere();
   };
   draw.mesh=o;return draw;
 }
 const folds=(a,v)=>1+.036*cos(6*a+4*v)+.026*sin(19*v+3.16*sin(2*a+v*4))*bell((v-.46)/.283)+(.014+.048*bell((v-.14)/.17))*sin(41*v+1.83*cos(3*a+5*v))
   +.028*bell((v-.73)/.28)*sin(51*v+3.1*cos(2*a-3*v))+.011*sin(13*a+9*v);
 const fore=skinTube(sleeve,coat,32,55,(a,v)=>fore.mesh.material===coat?
   1+(folds(a,v)-1)*(.18+.82*step(.22,.37,v))+.017*sin(5*a+2.03*v)*step(.26,.65,v):
   1+.013*cos(4*a+v*3)+.038*sin(2*a)*bell((v-.614)/.19));
 const upper=skinTube(sleeve,coat,30,39,folds),band=skinTube(sleeve,cast.trim,30,10,folds);
 const hem=skinTube(hand,cuff,36,23,(a,v)=>1+.011*cos(11*a+3*v)+.009*sin(3*a+5*v));
 const welting=skinTube(hand,nitrile,36,9,(a,v)=>1+.01*cos(11*a+4*v));
 hem.mesh.name='rolled cuff';fore.mesh.name='forearm';upper.mesh.name='upper sleeve';
 const palm=skinTube(hand,nitrile,36,45,(a,v)=>1+.016*sin(7*a+6*v)+
   .049*bell((v-.234)/.14)*sin(108*v+3*sin(3*a))+.024*bell((v-.81)/.14)*cos(8*a));
 // Four bevels on the distal pad keep the nail side flatter than the
 // palm. A broader knuckle ridge precedes each flexion crease.
 const crease=(a,v)=>{
   const tip=step(.49,.86,v),b=sin(a),c=cos(a);
   const bevel=pow(pow(abs(b),3.12)+pow(abs(c),3.12),-1/3.12);
   const joints=.122*bell((v-.341)/.058)+.093*bell((v-.638)/.042)+.075*bell((v-.143)/.067);
   const folds=.097*bell((v-.423+.018*sin(a))/.022)+.076*bell((v-.703+.017*cos(2*a))/.019);
   return (.97-.081*step(.228,.587,v)+.059*bell((v-.786)/.143)+.011*cos(5*a+4*v)+joints-folds)*mix(1,bevel,tip*.85)
      *(1-.097*tip*bell((b-.97)/.33));
 };
 const thumb=skinTube(hand,nitrile,24,42,crease);
 const fingers=Array.from({length:4},(_,j)=>{
   const digit=skinTube(hand,nitrile,20,49,crease);
   digit.mesh.name=['index pad','middle pad','ring pad','little pad'][j];return digit;
 });
 thumb.mesh.name='thumb pad';
 function connect(t,actor,wrist,roll,press){
   const lab=actor===cast.clinic;
   // The classic renderer reads the cached matrix on localToWorld.
   // Resolve the wrist after moving the hand, before drawing the sleeve.
   hand.updateWorldMatrix(true,false);
   const shoulder=toStage(actor.body,V(k*1.207,2.846,.093+(plus?.019:.115)));
   const a=toStage(hand,V(...wrist.slice(0,3))),end=toStage(hand,V(...roll.slice(0,3)));
   const elbow=shoulder.clone().lerp(end,.534);
   if(lab){
     elbow.x+=plus?.516:-.283;elbow.y-=plus?.685:.587;elbow.z+=plus?.763:-.729;
     const pull=step(6.11,7.23,t)*(1-step(10.03,10.964,t));
     if(plus){elbow.z+=.251*pull;elbow.y+=.148*pull}
     if(!plus){elbow.z=min(-1.61,elbow.z);elbow.x=min(.16,elbow.x)}
     if(press>0){elbow.set(3.258,2.306,-.681);shoulder.set(3.58,5.19,-1.26)}
   }else{
     elbow.x+=k*(.441+.147*sin(2.12*t+k));elbow.y-=.16+.121*sin(1.744*t+k);elbow.z+=plus?-.424:.615;
     if(!plus){
       elbow.x+=.203-.137*restWeight;
       elbow.z-=.574*restWeight;
     }
   }
   const middle=elbow.clone().lerp(shoulder,.366);
   const p=(a,b,u,w,d=w)=>[...a.clone().lerp(b,u).toArray(),w,d];
   fore.mesh.material=lab?coat:actor.skin;upper.mesh.material=actor.shirt;
   // Cuff and sleeve share their tangent past the edge of the glove.
   // Narrow the inner end before the fabric fans into the coat sleeve.
   const r=lab?.307:.248,coatEnd=p(a,end,1.219,lab?.264:.193,lab?.233:.182);
   const bridge=V(...coatEnd.slice(0,3)),join=bridge.clone().lerp(elbow,.131);
   const rollDir=end.clone().sub(a).normalize(),armDir=elbow.clone().sub(bridge).normalize();
   const bendAway=1-max(-.1,min(1,rollDir.dot(armDir)));
   const cuffPoint=(d,f,w,h)=>[...bridge.clone().addScaledVector(rollDir,d)
     .addScaledVector(armDir,f).toArray(),w,h];
   fore([p(a,end,.49,.108,.094),p(a,end,.811,.16,.148),p(a,end,1.027,.192,.172),
     p(a,end,1.099,lab?.224:.185,lab?.204:.171),p(a,end,1.151,lab?.249:.192,lab?.222:.18),
     coatEnd,cuffPoint(.039,.001,lab?.269:.197,lab?.239:.181),
     cuffPoint(.084,.011,lab?.272:.202,lab?.239:.187),cuffPoint(.122,.046,lab?.269:.204,lab?.236:.189),
     cuffPoint(.144+.019*bendAway,.117,r*.87,r*.815),
     p(bridge,elbow,.318,r*.948,r*.861),p(bridge,elbow,.538,r*1.054,r*.968),
     p(bridge,elbow,.719,r*1.079,r*1.025),p(bridge,elbow,.879,r*1.076,r*1.013),
     p(bridge,elbow,.966,r*1.035),p(elbow,middle,.127,r*1.083),p(elbow,middle,.671,r*1.064),
     p(elbow,middle,.956,r*1.052),p(elbow,middle,1.328,r*.749)]);
   upper([p(elbow,middle,.666,.277),p(elbow,middle,.687,.363),p(elbow,middle,.739,.385),
     p(elbow,middle,.865,.373),p(elbow,middle,.973,.391),p(middle,shoulder,.173,.387,.396),
     p(middle,shoulder,.434,.412,.398),p(middle,shoulder,.712,.449,.442),
     p(middle,shoulder,.951,.448,.437),p(middle,shoulder,1.106,.371,.36),
     p(middle,shoulder,1.206,.236,.227),p(middle,shoulder,1.269,.032)]);
   band.mesh.visible=!lab;
   if(!lab)band([p(elbow,middle,.702,.352),p(elbow,middle,.731,.395),p(elbow,middle,.796,.395),p(elbow,middle,.826,.373)]);
 }
 // Short spring forceps. The broad end stays between the two finger
 // pads. Only one narrow, angled jaw is seen across the working surface.
 const instrument=group(hand),jaw=pbr(0x677985,.257,.6),grip=pbr(0x364d56,.437,.22);
 instrument.name='forceps';
 instrument.name='clasp guide';
 const leaves=[-1,1].map(s=>{
   const go=group(instrument);
   pipe(go,jaw,.0086,[[0,0,.005*s],[.064,.017,.007*s],[.141,.019,.016*s],
     [.31,.009,.023*s],[.44,.006,.026*s]],13,7);
   const taper=box(go,jaw,.395,.006,.026*s,.177,.034,.014);
   taper.rotation.z=-.048;
   oval(go,grip,.432,.007,.031*s,.093,.027,.014,bead);
   return go;
 });
 const join=oval(instrument,jaw,.54,.007,0,.097,.015,.029,bead);
 const axis=V(1,0,0);
 const find=(name)=>{const a=[];rig.traverse(o=>{if(o.name===name)a.push(o)});return a};
 let plates,wires,putty;
 function tool(t){
   plates??=find('plate');wires??=find('wire');
   // r128 does not update world matrices during coordinate conversions.
   // Sample only the current pose, even before this frame's first draw.
   for(const anchor of plates)anchor.updateWorldMatrix(true,false);
   for(const anchor of wires)anchor.updateWorldMatrix(true,false);
   const [start,end]=A.repair,v=motion.repair;
   // Use actual plate transforms. Opposite pads catch the upper edge
   // while the lower clasp stays visible to the camera.
   const land=(index,cross)=>{
     const p=plates[index];
     return toRig(p,V(cross,-.046,.082));
   };
   const stitch=j=>{
     const mesh=wires[j],u=mesh.userData.drawFraction??step(.613+.096*j,.889+.09*j,v);
     const curve=mesh.geometry.parameters.path;
     return toRig(mesh,curve.getPointAt(u));
   };
   const exchange=step(.141,.212,v),lace=step(.459,.602,v),cross=step(.695,.753,v);
   const wire=stitch(0).lerp(stitch(1),cross);
   const grasp=wire.clone().add(V(0,-.01,.003));
   const pick=step(start-.57,start+.288,t),away=step(end-.26,end+.414,t);
   const spread=.032*sin(PI*exchange)+.029*sin(PI*lace)+.033*away;
   const target=land(0,0).lerp(land(1,0),exchange).lerp(grasp,lace);
   target.y-=.103*sin(PI*exchange)+.178*sin(PI*lace)+.091*sin(PI*cross);
   target.x+=(1-pick)*.688+away*.74;
   target.z+=.296*(1-pick)+.228*away;
   target.y-=.11*(1-pick)+.283*away;
   const slope=mix(plates[0].rotation.x,plates[1].rotation.x,exchange)*(1-lace);
   // Present the tool sideways to the camera during the hand-off. The
   // moving jaw stays on its mark while the wrist clears the second eye.
   const sight=step(7.86,8.126,t)*(1-step(8.539,8.964,t));
   const direction=V(.798+.094*sight,-.373-.126*slope-.12*lace-.142*sight,
     .35-.778*lace+.079*sin(5*t)-.347*sight).normalize();
   instrument.position.copy(target);
   instrument.quaternion.setFromUnitVectors(axis,direction);
   instrument.rotateX(.013+.182*lace+.085*sin(t*4.3));
   for(let j=0;j<leaves.length;j++){
     const side=j?1:-1;
     leaves[j].rotation.y=side*spread*.637;
     leaves[j].position.z=side*spread*.309;
   }
   target.addScaledVector(direction,.437+.046*sight);
   const pin=V(-.009,0,.009);
   return {target,spread,pin,lace,slope:0};
 }
 return (t,flip)=>{

   const [start,,lower,back]=A.lift,park=site.visible;
   const off=false;
   const actor=park?cast.field:cast.clinic;
   actor.pose(t,flip,off);
   const reach=step(start-2.539+(plus?-.252:0),start-(plus?.568:.074),t);
   // The keeper faces +Z. Her right hand is the mirrored (-X) hand.
   // First palm down, then roll clear of the rim before scooping below.
   restWeight=park&&!plus?1-step(start-1.383,start-.378,t):0;
   const release=step(back-.025,back+.69+(plus?.11:0),t);
   const support=reach*(1-release);
   const press=0;
   sleeve.visible=hand.visible=!off||press>.0001;
   if(!hand.visible)return;
   const fix=plus&&!park&&A.repair?step(A.repair[0]-.911,A.repair[0]-.524,t)*(1-step(A.repair[1]+.281,lower-.018,t)):0;
   const work=press>0?1:fix;
   const loose=press>0?1-press:1-support,transition=sin(PI*work);
   instrument.visible=fix>.953;
   let target=V(),spread=0,pin=V(),lace=0,slope=0;
   if(work)({target,spread,pin,lace,slope}=tool(t));
   const opening=park?1-release:0;
   const roll=sin(PI*restWeight),out=loose*(1-restWeight);
   hand.position.set(k*(out*(press>0?1.842:opening?.421:1.68)+.174*transition+.719*roll),
     out*(press>0?.915:opening?.913:1.17)-.25*transition+.099*roll+.137*restWeight*(1-step(.002,.525,t)),
     out*(opening?-.77:-.35)+(plus?.139:-.181)*(1-work)*(1-restWeight)-.139*roll);
   const angle=press>0?1.126+.087*putty.userData.pressure:lace*(-.21+.116*cos(6*t));
   pressPitch=press>0?angle-(0.238+.195*loose):0;
   // Blend the working pose to the palm-down dome check in shell space.
   // The index and thumb contact centres remain the original tool/pad marks.
   const rest=(a,b)=>a.map((v,i)=>mix(v,b[i]??v,restWeight));
   const poised=(draw,a,b)=>draw(restWeight?a.map((row,i)=>rest(row,b[i])):a);
   function pose(x,y,z,X,Y,Z,w,d=w,tip=0){
     // Scale the working hand about its pinch, so contact holds. Narrow
     // the supporting palm along the rim, preserving the opposing pads.
     X*=.883;Y*=.88;Z*=.867;
     if(press>0){
       Y=-Y;Z=-Z;
       // Brace the dome side of the putty with the thumb while the
       // index presses down. Tangential motion opens the thumb web.
       if(tip<0){
         X+=tip*(.043+.043*putty.userData.pressure);Y-=tip*(.127-.021*putty.userData.pressure);
         Z-=tip*.041;
       }
     }
     if(press===0&&work){
       const close=step(.16,.58,X);
       X*=1-.063*close;Z-=.197*close*step(7.91,8.09,t)*(1-step(8.466,8.86,t));
     }
     const turn=press>0?step(.099,.542,X)*(1-abs(tip)):0;
     const pitch=angle-turn*(0.238+.195*loose);
     const twist=-0.563*turn;
     X*=1-0.133*turn;
     const lateral=Y*cos(twist)-Z*sin(twist);
     Z=Y*sin(twist)+Z*cos(twist);Y=lateral;
     const size=(.905+.055*abs(tip))*(1-.087*turn)*(1-(press?0:.05)*work*(1-abs(tip)));
     return [mix(x,target.x+X*cos(pitch)-Y*sin(pitch)+tip*pin.x,work),
             mix(y,target.y+X*sin(pitch)+Y*cos(pitch)+tip*pin.y+(press>0?0:tip>0?tip*(.012*(1-lace)-.109*slope):-.017*tip*(1-lace)),work),
             mix(z*.913,target.z+Z+tip*pin.z,work),w*size,d*size];
   }
   const wrist=rest(pose(1.465,.326,-.282,1.126,-.382,.518,.246,.178),
     [1.046,.875,-.716,.217,.171]);
   const backwards=V(.35,.594,-.294).lerp(V(.645,-.159,.126),work);
   if(press>0)backwards.set(.565,.292,-.148);
   backwards.lerp(V(.34,.268,-.595),restWeight);
   const point=(d,w,h=w)=>[wrist[0]+backwards.x*d,wrist[1]+backwards.y*d,wrist[2]+backwards.z*d,w*.936,h*.942];
   connect(t,actor,wrist,point(.421,.271,.249),press);
   hem([point(.248,.229,.193),point(.295,.257,.217),point(.354,.268,.232),point(.408,.274,.239),
      point(.441,.282,.252),point(.467,.271,.237),point(.473,.208,.188),point(.462,.181,.166)]);
   welting([point(.39,.272,.24),point(.41,.288,.256),point(.428,.29,.26),point(.449,.277,.243)]);
   poised(palm,[point(.402,.221,.191),point(.324,.254,.215),point(.242,.257,.207),point(.112,.243,.193),wrist,
     pose(1.473,.169,-.167,.906,-.388,.466,.301,.18),
     pose(1.408,.036,-.104,.731,-.354,.429,.35,.163),
     pose(1.345,-.076,-.073,.571,-.313,.412,press>0?.326:.371,.142),
     pose(1.297,-.149,-.057,.51,-.283,.397,press>0?.273:.343,.112),
     pose(1.268,-.18,-.054,.482,-.275,.396,press>0?.139:.178,.072),
     pose(1.264,-.188,-.054,.463,-.273,.391,.004,.002)],
     [point(.402,.221,.191),point(.324,.254,.215),point(.242,.257,.207),point(.112,.243,.193),wrist,
       [.951,.896,-.583,.269,.154],[.857,.916,-.437,.303,.131],
       [.773,.933,-.328,.314,.122],[.738,.941,-.255,.293,.091],
       [.725,.944,-.223,.186,.058],[.71,.937,-.201,.005,.003]]);
   // Thumb pad on the dome, opposing four fingers under the edge. For the
   // finer movement its distal pad closes opposite the index fingertip.
   const gap=.152*loose,breath=.007*sin(t*3.66+k);
   // Rest the pad on the actual curved shoulder of the dome. A shallow
   // tangent and a round cap keep the supported thumb from hooking upward.
   const domeZ=((plus?.139:-.181)+.166*.913+.092)/1.456;
   const domeX=1.124*sqrt(max(.02,1-domeZ*domeZ-sq((.475-.052+.045*domeZ)/1.013)));
   const brace=domeX-.121*loose,tipY=.475+breath-.092*loose;
   poised(thumb,[
     pose(1.443,.145,-.057,.872,-.364,.317,.15,.142),
     pose(1.351,.156,.044,.701,-.325,.198,.167,.148),
     pose(1.265,.191,.107,.557,-.268,.079,.13,.115),
     pose(1.188,.251-.023*loose,.147,.446,-.2,-.038,.106,.111),
     pose(mix(1.139,brace+.124,.479),.324-.048*loose,.164,.319,-.128,-.099-spread,.112,.104),
     pose(brace+.101,tipY-.083,.171,.198,-.104,-.116-spread,.094,.086,-.27),
     pose(brace+.076,tipY-.026,.172,.106,-.063,-.079-spread,.087,.078,-.5),
     pose(brace+.044,tipY+.006,.169,.049,-.028,-.047-spread,.065,.062,-.75),
     pose(brace+.011,tipY+.019,.166,.003,.012,-.007-spread,.002,.002,-.95)],
     [[.919,.904,-.493,.126,.118],[.821,.935,-.502,.127,.1],
      [.728,.956,-.493,.112,.095],[.62,.965,-.487,.103,.08],
      [.529,.979,-.461,.091,.077],[.436,1.012,-.407,.081,.075],
      [.37,1.04,-.365,.074,.061],[.315,1.042,-.335,.053,.041],
      [.283,1.032,-.307,.003,.003]]);
   for(let j=0;j<4;j++){
     // A staggered metacarpal arch with separate PIP and DIP flexion.
     // The ring and little finger curl back against the outer lip.
     const x=[.799,.742,.834,.955][j],z=[.206,.054,-.089,-.215][j],sz=.131+.159*j,
           w=[.077,.083,.074,.063][j],h=.93*w,fan=[.049,.011,-.009,-.052][j]*(1+.63*loose);
     const curl=.5+.5*sin(3.28*t+.877*j+k),flex=.009+.01*j+.008*curl;
     const squeeze=step(start-.522,start+.112,t)*(1-step(back-.117,back+.271,t));
     const root=z+.036*(plus?1:-1)+.021*(j-1.42)*(1-squeeze);
     const sweep=(plus?-.115:.143)*(1-loose);
     const tipZ=z+fan+[.059,.006,-.013,-.009][j]+.012*curl+sweep;
     const arc=[.014,-.006,-.048,-.057][j]*(.916+.121*curl)+.687*sweep-.025*(j-1.43)*squeeze;
     const pad=-.087-.225*sqrt(max(.001,1-sq(x/1.062)-sq((tipZ+.07)/1.37)))-gap-.045-.004*curl;
     const z1=j===0?.053+spread:sz-.021*j;
     const d=j===0?0:.988+.042*j+.038*curl,fold=press>0?(j?1:0):0;
     // This contact is fitted to the upper dome, above its raised scutes.
     const ax=[.434,.579,.728,.869][j],az=[.195,.272,.211,.066][j];
     const drift=.016*sin(4*t+.45*j)*restWeight;
     const upper=(x,z)=>.054+1.013*sqrt(max(.001,1-sq(x/1.124)-sq((z+.092)/1.456)))-.045*(z+.092)/1.456;
     const restPad=(f,h,w1,d1)=>{
       const z=mix(-.391,az,f)+drift*f;
       const x=ax+.107*(1-f)+.016*sin(PI*f);
       return [x,upper(x,z)+h,z,w1*w,d1*w];
     };
     const joints=[
       [.565+.144*j,.956-.037*j,-.409,w*1.18,h*1.29],
       [.521+.149*j,.964-.041*j,-.309,w*1.11,h*1.16],
       restPad(.278,.127,1.022,.98),restPad(.458,.103,1.048,1.016),
       restPad(.619,.078,.953,.881),restPad(.758,.067,.916,.824),
       restPad(.844,.057,.877,.834),restPad(.923,.046,.74,.726),
       restPad(.976,.038,.419,.443),restPad(1,.035,.01,.01)
     ];
     const bend=fold*(.051+.029*j),tuck=-fold*(.022+.004*j);
       poised(fingers[j],[
         pose(1.363,-.048+.036*j,root,.606,-.301,sz,w*1.212,h*1.242),
         pose(1.282,-.141+.031*j,z+.12*fan,.516,-.283,sz,w*1.193,h*1.151),
         pose(1.174,-.218+.018*j-.3*gap,z+.246*fan+.2*arc,.408,-.242,sz,w*1.041,h*1.021),
         pose(1.068,-.247-.6*gap-.712*flex,z+.47*fan+.727*arc,.306+.037*d,-.206+.062*d,sz-.01,w*1.042,h),
         pose(mix(1.09,x,.331),-.271-.8*gap-flex,z+.62*fan+.96*arc,.21+.064*d-.19*bend,-.153+.057*d-tuck,sz-.017,w*.906,h*.902),
         pose(mix(1.063,x,.547),mix(-.293-gap-flex,pad,.318),mix(z,tipZ,.68)+.17*arc,.121+.158*d-.15*bend,-.097+.003*d-tuck,z1+.021,w*.941,h*.931,j===0?.41:0),
         pose(mix(1.037,x,.744),pad-.033-.158*flex,mix(z,tipZ,.814)+.122*arc,.069+.252*d+.187*bend,-.061+.011*d-tuck,z1+.009,w*.83,h*.84,j===0?.68:0),
         pose(x+.014,pad-.008,mix(z,tipZ,.921)+.072*arc,.036+.365*d-.015*fold,-.036-.028*d-tuck,z1,w*.681,h*.721,j===0?.88:0),
         pose(x-.018,pad+.011,tipZ,.009+.461*d-.066*fold,-.023-.067*d-tuck,z1-.025,w*.41,h*.447,j===0?.96:0),
         pose(x-.034,pad+.017,tipZ-.006,-.004+.499*d-.07*fold,-.019-.094*d-tuck,z1-.043,.001,.001,j===0?1:0)
       ],joints);
   }
 };
}


// Two locations, one person in each. The same moving wrist anchors the coat
// or the rolled polo sleeve, including during the two-location exposure.
function rescueCast(){
 // Continuous fabric folds from the derivative of a periodic height field.
 const side=128,wrinkles=new Uint8Array(side*side*4);
 const fabric=(x,y)=>
    .92*sin(6*x+1.48*sin(2*y+x))+.57*sin(9*y+1.93*sin(2*x-y))+
    .34*sin(11*y+3*sin(3*x+y))+.19*cos(18*x+1.19*sin(6*y))+
    .102*sin(47*x+2*y)+.103*cos(53*y+3*x);
 for(let y=0;y<side;y++)for(let x=0;x<side;x++){
   const a=tau*x/side,b=tau*y/side,i=4*(y*side+x);
   const v=V(fabric(a-.022,b)-fabric(a+.022,b),fabric(a,b-.022)-fabric(a,b+.022),1).normalize();
   wrinkles[i]=127.5+126*v.x;wrinkles[i+1]=127.5+126*v.y;
   wrinkles[i+2]=127.5+126*v.z;wrinkles[i+3]=255;
 }
 const folds=new T.DataTexture(wrinkles,side,side,T.RGBAFormat);
 folds.wrapS=folds.wrapT=T.RepeatWrapping;
 folds.generateMipmaps=true;folds.minFilter=T.LinearMipmapLinearFilter;folds.magFilter=T.LinearFilter;folds.needsUpdate=true;
 const cloth=(hex,r=.691)=>{
   const m=pbr(hex,r,0,true);m.normalMap=folds;m.normalScale=new T.Vector2(.29,.352);
   m.sheen=.26;m.sheenColor=C(0xb9c9d2);return m;
 };
 const coat=cloth(hue('coat',0xd0d8d6)),polo=cloth(hue('polo',0x24585b)),trim=cloth(0x133d40),canvas=cloth(0x897d59),
       workPants=cloth(hue('trousers',0x334458)),brown=pbr(0x50342b,.55),shoe=pbr(0x262625,.8),
       keeperSkin=pbr(hue('complexion',0xb47c5b),.673),doctorSkin=pbr(hue('complexion',0xbc876d),.636),metal=pbr(0x948e79,.31,.56);
 for(const tone of [keeperSkin,doctorSkin]){
   tone.sheen=.124;tone.sheenColor=C(0xf4bd9b);tone.sheenRoughness=.8;
   tone.specularIntensity=.32;tone.clearcoat=.016;tone.clearcoatRoughness=.65;
   tone.emissive=C(0x58231d);tone.emissiveIntensity=.217;
 }
 function person(vet){
   const on=group(vet?room:site),figure=group(on),body=group(figure);
   const shirt=vet?coat:polo,pants=vet?workPants:canvas,skin=vet?doctorSkin:keeperSkin;
   on.name=vet?'clinic staff':'park worker';
   const hair=pbr(hue('hair',vet?0x372c2d:0x39211b),.519),locks=pbr(vet?0x65514e:0x633f31,.45);
   const seam=vet?cloth(0x9ebbc3):trim;
   const lower=group(on);
   body.scale.set(vet?.865:.861,1,.935);
   // Shirt drapes over the hips, tapers at the waist, then broadens
   // over the shoulder blades. Fold density rises at the bent waist.
   const rows=[[0,vet?-.788:-.29,vet?.642:-.015,vet?1.464:1.168,vet?1.089:.887],[0,vet?-.731:-.22,vet?.591:0,vet?1.455:1.193,vet?1.086:.869],
     [0,.16,.017,vet?1.357:1.119,vet?.931:.821],[0,.48,.055,1.128,.786],[0,.69,.048,1.046,.752],
     [0,.98,.061,1.046,.749],[0,1.36,.017,1.087,.758],[0,2.01,-.023,1.245,.796],
     [0,2.52,-.028,1.305,.799],[0,2.88,-.033,1.366,.712],[0,3.151,-.028,1.287,.647],
     [0,3.31,-.021,.76,.535],[0,3.371,0,.423,.419]];
   loft(body,shirt,rows,48,54, (a,v)=>1+.019*cos(10*a+2.9*v)+.012*cos(5*a+11*v)+
     .054*bell((v-.316)/.19)*sin(56*v+4*sin(2*a))+.028*bell((v-.791)/.12)*cos(8*a+13*v)
     +.039*bell((v-.583)/.176)*cos(26*v+3.4*sin(3*a+1.109*v)));
   for(const k of [-1,1]){
     const seamCurve=[];
     for(let i=0;i<12;i++){
       const t=.137+.712*i/11,[,y,z,w,d]=spline(rows,t);
       const a=1.309+.09*cos(7*t);
       seamCurve.push([w*k*sin(a),y,z+d*cos(a)]);
     }
     pipe(body,seam,.012,seamCurve,18,5);
   }
   // Tailor the pockets and the folded lapels to the chest surface.
   // Their upper edges project out from the drape to catch the key light.
   const coatEdge=vet?cloth(0xb6c4c6):cloth(0x39716c);
   const fabricEdge=shirt.clone();fabricEdge.side=T.DoubleSide;
   const dark=edge=>pbr(edge,.524,.179);
   const tube=dark(0x243747),metalTip=pbr(0xc0cfcb,.286,.647);
   function patch(mat,grid){
     grid=grid.map(([x0,x1,y,z,wave=0])=>[x0,x1,y,z,wave]);
     const surface=(u,v)=>{
       const [x0,x1,y,z,wave=0]=spline(grid,v);
       const x=mix(x0,x1,u);
       return [x,y+.016*sin(PI*u),z-.234*x*x+wave*sin(PI*u)];
     };
     sheet(body,mat,18,21,surface);
     return surface;
   }
   function pocket(x,y,w,h,top){
     const surf=patch(fabricEdge,[[x-w*.422,x+w*.426,y-h,top-.036,.018],
       [x-w*.487,x+w*.474,y-h*.886,top-.014,.019],
       [x-w*.516,x+w*.494,y-h*.212,top,.033],
       [x-w*.526,x+w*.508,y,top+.035,.038]]);
     pipe(body,coatEdge,.018,[surf(0,1),surf(.4,1),surf(1,1)],12,6);
     pipe(body,seam,.009,[surf(0,.981),surf(.012,.116),surf(.462,.017),surf(.984,.134),surf(1,.981)],16,5);
   }
   if(vet){
     const scrub=cloth(hue('scrubs',0x286073));
     patch(scrub,[[-.073,.068,1.421,.853],[-.273,.264,2.184,.875,.033],[-.548,.557,2.968,.783,.047],[-.356,.372,3.291,.513,.05]]);
     for(const k of [-1,1]){
       pipe(body,trim,.031,[[k*.336,3.29,.558],[k*.276,3.108,.742],[.01,2.777,.875]],10,6);
       // Rounded notch, pressed edge and narrow cast shadow.
       const lap=patch(fabricEdge,[[k*.061,k*.103,1.396,.869],[k*.187,k*.332,1.911,.916,.039],
          [k*.321,k*.626,2.367,.905,.063],[k*.421,k*.712,2.634,.893,.047],
          [k*.47,k*.576,2.712,.876,.041],[k*.529,k*.778,2.824,.841,.041],
          [k*.48,k*.72,3.041,.778,.063],[k*.297,k*.548,3.367,.431,.061]]);
       pipe(body,coatEdge,.013,Array.from({length:18},(_,i)=>lap(.991,i/17)),20,6);
       const pen=k>0?.658:.641;
       pocket(k*pen,.779,.581,.737,.809);
     }
     pipe(body,seam,.022,[[.068,1.486,.879],[.016,.87,.824],[-.009,.122,.861],[.041,-.34,1.319],[.034,-.772,1.733]]);
     for(const y of [.278,1.027,1.653])bean(body,metalTip,.094,y,.86,.052,.054,.025);
     pocket(.825,2.34,.527,.509,.833);
     const badge=group(body,.817,2.143,.754);badge.name='blank badge';badge.rotation.set(-.087,.34,-.082);
     box(badge,metal,0,0,0,.524,.366,.036);
     box(badge,white,0,-.013,.028,.484,.3,.028);
     box(badge,scrub,0,.107,.049,.491,.073,.018);
     box(badge,tube,0,.192,.053,.107,.143,.044);
     bean(badge,metalTip,.001,.171,.09,.037,.036,.018);
     // A single Y tube rests over the collar. The diaphragm hangs at
     // the front, offset from the blank badge and the working arm.
     const scope=group(body);scope.name='stethoscope';
     pipe(scope,tube,.041,[[.443,2.092,.994],[.48,2.366,.975],[.642,2.908,.812],[.521,3.325,.352],
       [.376,3.409,-.183],[.03,3.413,-.408],[-.387,3.405,-.213],[-.575,3.329,.206],
       [-.674,3.131,.702],[-.639,2.681,.887],[-.548,2.353,.946]],42,9);
     pipe(scope,tube,.042,[[-.548,2.353,.946],[-.523,2.092,1.015],[-.473,1.874,1.023]],12,7);
     for(const k of [-1,1]){
       const z=1.018+.016*k;
       pipe(scope,metalTip,.022,[[-.473,1.874,1.023],[-.481+.132*k,1.689,z],[-.481+.138*k,1.346,z],[-.481+.084*k,1.319,z]],14,6);
       bean(scope,tube,-.481+.076*k,1.322,z,.045,.039,.037);
     }
     const bellEnd=group(scope,.435,2.035,1.007);bellEnd.rotation.y=.27;
     bean(bellEnd,tube,0,0,0,.182,.182,.066);ring(bellEnd,metalTip,0,0,.064,.151,.025);
     bean(bellEnd,metalTip,0,0,.055,.139,.14,.027);
   }else{
     pocket(.601,2.462,.491,.456,.856);
     box(body,trim,.004,2.711,.831,.167,.708,.051);
     for(let j=0;j<3;j++)bean(body,metal,0,2.435+.221*j,.87,.033,.036,.016);
     for(const k of [-1,1]){
       const flap=patch(fabricEdge,[[k*.244,k*.275,2.742,.866],[k*.145,k*.467,2.891,.821,.038],
         [k*.136,k*.649,3.029,.772,.049],[k*.346,k*.527,3.327,.446,.01]]);
       pipe(body,trim,.017,Array.from({length:12},(_,i)=>flap(1,i/11)),12,6);
     }
     pipe(body,trim,.014,[[-.992,.16,.452],[-.56,.087,.705],[0,.103,.794],[.59,.131,.709],[1.04,.137,.401]],19,6);
   }
   loft(body,skin,[[0,3.153,0,.387,.349],[0,3.414,.021,.321,.318],
     [0,3.798,.178,.303,.289],[0,3.989,.206,.293,.275]],26,16);
   const collar=ring(body,seam,0,3.302,0,.42,.059);collar.rotation.x=PI*.5;collar.scale.x=1.147;
   // A three-quarter silhouette, downward gaze, swept locks and a small nape.
   const head=group(body,.019,vet?4.018:4.054,.348);head.name=vet?'vet head':'keeper head';
   // About 7.5 skull heights for the standing figure. The kneeling
   // figure has longer legs, measured along the two folded segments.
   const size=vet?.632:.753;
   head.scale.set(size*1.116,size,size*1.053);
   const profile=[[0,-.8,.296,.032,.049],[0,-.758,.263,.261,.332],[0,-.587,.148,.397,.506],
     [0,-.347,.029,.495,.634],[0,-.114,.027,.577,.688],[0,.131,0,.585,.694],
     [0,.349,-.021,.577,.712],[0,.611,-.047,.489,.597],[0,.776,-.079,.299,.383],[0,.84,-.082,.031,.064]];
   const skinMask=skin.clone(),blush=C(0xce7255),shadeTone=C(0x875444);
   const iris=pbr(vet?0x4e5e56:0x64402d,.233),pupil=pbr(0x241d1c,.227);
   const glint=pbr(0xbcc9c5,.226);
   const eyes=[],gazes=[];
   skinMask.color.set(0xffffff);
   sheet(head,skinMask,72,61,(u,v)=>{
     const a=tau*u,[,y,z,w,d]=spline(profile,v),x=w*sin(a);
     const fx=bell((abs(x)-.242)/.176),brow=bell((y-.104)/.097),lid=bell((y+.015)/.076);
     const cheek=.058*bell((abs(x)-.306)/.143)*bell((y+.228)/.147);
     const temple=.045*bell((abs(x)-.419)/.14)*bell((y-.111)/.247);
     const upperLip=.022*bell(x/.168)*bell((y+.389)/.051);
     const jaw=.025*bell((y+.644)/.109),pout=.023*bell((y+.502)/.04)*bell(x/.162);
     const chisel=fx*(.054*brow-.053*lid)+cheek-temple+upperLip+pout+jaw;
     const skinTint=skin.color.clone().lerp(blush,min(.425,5.51*cheek)).lerp(shadeTone,.311*lid*fx+.187*brow*fx);
     skinTint.multiplyScalar(.973+.019*cos(9*x+12*y)+.014*sin(19*x-11*y));
     return [x,y,z+d*cos(a)+max(0,cos(a))*chisel,skinTint.r,skinTint.g,skinTint.b];
   },true);
   loft(head,skin,[[0,-.306,.683,.023,.023],[0,-.256,.727,.092,.084],
     [0,-.192,.74,.098,.127],[0,-.036,.687,.068,.071],[0,.121,.661,.061,.041]],19,17);
   const lidTone=pbr(vet?0x8c5a48:0x935938,.734);
   const sclera=pbr(0xb7b2a1,.49),brows=pbr(0x422c26,.787),lashes=pbr(0x362623,.645);
   for(const k of [-1,1]){
     const ear=oval(head,skin,k*.555,-.112,-.071,.102,.188,.113);
     ear.rotation.x=-.174;
     pipe(head,skin,.031,[[k*.613,-.224,-.049],[k*.651,-.089,-.148],[k*.639,.035,-.076],[k*.621,-.048,.019]],11,6);
     const eye=group(head,k*.236,-.023,.653);eyes.push(eye);
     eye.rotation.y=k*.469;
     oval(eye,sclera,0,0,-.009,.122,.042,.032,bead);
     const gaze=group(eye);gazes.push(gaze);
     oval(gaze,iris,-.012*k,-.008,.014,.042,.034,.017,bead);
     oval(gaze,pupil,-.014*k,-.011,.031,.023,.023,.007,bead);
     bean(gaze,glint,-.014*k+.012,.006,.039,.008,.008,.004);
     const upper=[[-.124,0,-.011],[-.064,.037,.019],[.017,.041,.025],[.086,.026,.008],[.125,-.002,-.009]];
     pipe(eye,skin,.019,upper,15,7);
     pipe(eye,lashes,.007,upper.map(([x,y,z])=>[x,y-.012,z+.013]),14,6);
     pipe(eye,lidTone,.011,[[-.119,-.007,-.009],[0,-.042,.011],[.118,-.009,-.008]],12,6);
     pipe(eye,lidTone,.007,[[-.103,.059,.013],[.003,.078,.025],[.117,.058,.004]],12,5);
     const brow=group(head,k*.246,.111,.667);brow.rotation.y=k*.493;
     sheet(brow,brows,20,5,(u,v)=>{
       const x=2*u-1;
       return [.184*x,.039*(1-x*x)+.024*k*x+(v-.5)*(.052-.027*k*x),.046-.037*x*x+.007*sin(v*PI)];
     });
     bean(head,brown,.061*k,-.255,.786,.021,.021,.016);
   }
   const lips=pbr(0x875045,.668);
   pipe(head,lips,.023,[[-.163,-.451,.631],[-.068,-.431,.642],[0,-.44,.651],[.074,-.434,.644],[.154,-.451,.63]],14,6);
   pipe(head,brown,.008,[[-.151,-.456,.65],[0,-.455,.665],[.151,-.457,.649]],11,5);
   const mask=cloth(hue('mask',0x7fa8ae),.79);
   if(vet){
     mask.side=T.DoubleSide;
     sheet(head,mask,29,18,(u,v)=>{
       const x=2*u-1;
       return [.533*x,-.764+.635*v+.142*x*x*(1-v)+.054*v*cos(PI*x),
         .708+.209*v-.447*x*x+.011*sin(23*v+.66*x)];
     });
     for(const k of [-1,1]){
       pipe(head,mask,.018,[[k*.492,-.504,.407],[k*.604,-.222,.091],[k*.6,.028,-.085],[k*.542,-.156,.424]]);
       const rim=group(head,k*.273,-.018,.75);rim.rotation.y=k*.343;
       const corners=[];
       for(let n=0;n<29;n++){
         const a=n*tau/28;
         const soft=x=>Math.sign(x)*pow(abs(x),.704);
         corners.push([.211*soft(cos(a)),.141*soft(sin(a)),.018*cos(a*2)]);
       }
       pipe(rim,shoe,.014,corners,34,7);
       pipe(rim,metalTip,.006,[[-.156,.13,-.004],[0,.145,-.009],[.152,.129,-.006]],10,5);
       pipe(head,shoe,.014,[[k*.479,.011,.677],[k*.554,.023,.372],[k*.59,.043,-.063]],8,6);
     }
     pipe(head,shoe,.015,[[-.072,.026,.817],[0,.055,.829],[.072,.026,.817]],8,6);
     pipe(head,coatEdge,.011,[[-.491,-.18,.493],[0,-.078,.925],[.49,-.18,.49]],22,6);
     for(const z of [.32,.58])pipe(head,mask,.016,Array.from({length:13},(_,n)=>{
       const x=n/6-1;
       return [.49*x,-.764+.635*z+.139*x*x*(1-z)+.054*z*cos(PI*x),
          .73+.209*z-.383*x*x];
     }),18,6);
   }
   // Swept clumps follow the parting, temple and nape. Vary their
   // width, height and shine. A fitted cap closes the gaps at the crown.
   hair.sheen=.253;hair.sheenColor=C(vet?0x85716d:0x9b694c);hair.sheenRoughness=.469;
   locks.sheen=.257;locks.sheenColor=C(vet?0x655956:0x91694c);
   function scalp(a,v,offset=0){
     const boundary=1.693-.726*cos(a)+.11*sin(3*a+.3)+.057*sin(5*a+.11);
     const b=(.009+.991*v)*boundary,f=1+offset+.011*sin(9*a+3*v);
     return [.632*sin(a)*sin(b)*f,.093+.848*cos(b)*f,-.062+.803*cos(a)*sin(b)*f];
   }
   sheet(head,hair,50,24,(u,v)=>scalp(-tau*u,v));
   const part=vet?.34:-.137,num=vet?19:17;
   const swept=hair.clone();swept.side=T.DoubleSide;swept.color.set(0xffffff);
   const strand=hair.color.clone(),gleam=locks.color.clone();
   for(let j=0;j<num;j++){
     const a=tau*(j+.13*seed(j+77))/num+part,offset=seed(131*j+9);
     const lift=.054+.079*seed(j+9)+(vet?.076:0)*max(0,cos(a));
     const arc=vet?.59+.232*sin(a):.222+.172*cos(a-.85);
     const lock=(u,v)=>{
       const across=2*u-1;
       const q=v*(.941+.081*offset)+.051*sin(PI*u)*v;
       const ang=a+arc*(1-q)+(.709+.219*offset)*tau/num*across+.064*sin(6*q+3*a);
       const taper=sin(PI*(.054+.919*v));
       const shape=.613+.377*cos(PI*across)+.023*cos(24*u+3*q)+.022*sin(37*u);
       const pos=scalp(ang,q,.012+lift*shape*taper+.016*cos(2*a)*sin(PI*q));
       const tint=strand.clone().lerp(gleam,.07+.25*offset+.144*cos(32*u+5*q)+.114*sin(17*u+arc));
       return [...pos,tint.r,tint.g,tint.b];
     };
     sheet(head,swept,18,16,lock,true);
     if(j%3!==1){
       const strandPoints=Array.from({length:8},(_,n)=>lock(.37+.085*offset,.09+.123*n).slice(0,3));
       pipe(head,j%3?locks:hair,.006+.005*offset,strandPoints,12,5);
     }
   }
   if(vet){
     // A side part with a raised, tapered forelock, swept towards the ear.
     const quiff=hair.clone();quiff.side=T.DoubleSide;
     for(let q=0;q<4;q++){
       const off=.048*q;
       sheet(head,q===2?swept:quiff,22,10,(u,v)=>{
         const a=mix(.429,-1.426,u)-.141*sin(u*PI),h=.818+.103*v-.065*q;
         const [x,y,z]=scalp(a,h+.128*sin(u*PI),.014+.103*sin(PI*u)*sin(PI*v));
         const tone=strand.clone().lerp(gleam,.161+.154*sin(34*v+u*5));
         return [x,y+.024*sin(PI*v)+off,z+.031*sin(PI*u),tone.r,tone.g,tone.b];
       },q===2);
     }
   }else{
     const bun=group(head,.03,.379,-.802);
     bean(bun,hair,0,0,0,.345,.328,.376);
     for(let j=0;j<7;j++){
       const a=tau*j/7;
       const knot=oval(bun,j===2?locks:hair,.213*sin(a),.204*cos(a),-.051,.14,.196,.298);
       knot.rotation.set(.24*cos(a),.38*sin(a),-a-.347);
     }
     ring(bun,trim,0,0,.193,.279,.021);
   }
   // The knee on the ground and the foot on the opposite side each bear weight.
   function section(a,b,mat,rows,detail){
     const go=group(lower,...a);go.scale.set(vet?.87:.899,1,.91);
     const dir=V(...b).sub(V(...a)),length=dir.length();
     go.quaternion.setFromUnitVectors(unit,dir.normalize());
     loft(go,mat,rows.map(([t,r,d])=>[0,length*t,0,r,d]),32,32,detail);
     return go;
   }
   const fold=(a,v)=>1+.025*cos(6*a+v*5)+.058*bell((v-.722)/.25)*sin(34*v+2.7*sin(a*3));
   oval(figure,pants,0,.028,-.083,vet?.812:1.034,vet?.541:.691,vet?.631:.747);
   for(const k of [-1,1]){
     const knee=vet?[k>0?4.128:4.271,-.831,k*.623+.122]:k>0?[1.426,.531,-2.163]:[-1.88,2.761,-1.642];
     const hip=vet?[4.148,1.081,k*.487+.146]:[-.3+k*.58,2.418,-4.06];
     const foot=vet?[k>0?4.181:4.854,-2.072,k*.813+.142]:k>0?[1.08,.529,-5.205]:[-2.116,.617,-2.213];
     section(hip,knee,pants,vet?[[.234,.312,.336],[.39,.421,.425],[.62,.459,.489],[.925,.44,.459],[1,.42,.424],[1.098,.252,.252]]:[[-.081,.523,.556],[.076,.599,.633],[.36,.575,.616],
       [.659,.48,.541],[.916,.451,.475],[1,.456,.443],[1.12,.281,.244]],fold);
     section(knee,foot,pants,[[-.103,.332,.367],[0,.449,.455],[.29,.437,.418],[.614,.377,.379],
       [.77,.361,.398],[.866,.386,.414],[.921,.409,.409],[.953,.365,.37]],fold);
     oval(lower,pants,...knee,.393,.408,.409);
     const boot=group(lower,...foot);boot.name='boot';
     const contact=shade(lower,foot[0],foot[2],.631,.967);
     contact.position.y=vet?-2.617:.004;contact.scale.y=.27;
     boot.rotation.y=vet?-1.443+k*.249:k>0?PI-.107:.28;
     boot.rotation.x=vet?0:k>0?1.14:0;
     const leather=vet?shoe:brown;
     loft(boot,leather,[[0,-.452,.189,.313,.712],[0,-.379,.199,.373,.821],
       [0,-.211,.2,.365,.812],[0,-.095,.079,.341,.663],[0,.075,-.09,.328,.429],
       [0,.342,-.111,.317,.366]],29,23);
     loft(boot,shoe,[[0,-.548,.211,.339,.812],[0,-.428,.203,.379,.855],[0,-.391,.221,.357,.815]],28,8);
     for(let j=0;j<4;j++)pipe(boot,shoe,.017,[[-.166,-.063+j*.06,.636-j*.092],[.023,.022+j*.047,.629-j*.096],[.166,-.05+j*.06,.604-j*.082]],8,5);
     if(!vet)shade(on,k>0?knee[0]:foot[0],k>0?knee[2]:foot[2],.737,k>0?.81:1.034);
   }
   on.traverse(o=>{if(o.isMesh&&!o.material.transparent)o.receiveShadow=o.castShadow=true});
   return {on,body,skin,shirt,pose(t,flip,off){
     const reach=step(-.44,2.19,t);
     // The eyes lead the turn from the hand to the second fixing, then
     // follow the returning wire. Stance shifts before the tool advances.
     const reachIn=step(5.41,6.21,t),checkFirst=step(6.34,6.87,t),thread=step(7.89,8.49,t);
     const follow=step(8.98,9.689,t),easeOff=step(9.819,10.537,t);
     const attention=vet?-.74+.91*reachIn-.73*checkFirst+1.07*thread-.69*follow+.57*easeOff:
       -.756+.788*step(.038,.775,t)+.524*step(.98,1.508,t)-.579*step(1.778,2.414,t);
     const weight=vet?reachIn-.57*checkFirst+.446*thread-.74*easeOff:
       step(.017,.821,t)-.571*step(1.07,1.785,t)+.399*step(1.911,2.382,t);
     if(vet){
       figure.position.set(4.192+.049*cos(2*t)-.107*weight,1.049+.039*sin(t*2.6)-.068*weight,.086+.051*sin(2.121*t)+.112*weight);
       figure.rotation.y=-1.471+.105*sin(2.4*t);
       body.rotation.set(.427+.073*sin(2.203*t)+.084*step(8.02,8.77,t)*(1-step(9.74,10.43,t)),
         .046*sin(t*2.39)+.059*attention,-.063+.022*cos(3.05*t)-.031*weight);
       head.rotation.set(.108+.038*sin(3*t)+.104*reachIn+.066*thread-.087*easeOff,.234+.037*sin(2*t)+.316*attention+.113*motion.look,.039*sin(t*2)-.072*attention);
     }else{
       figure.position.set(-.234+.063*sin(2.1*t)-.124*weight,2.495-.115*reach+.098*flip-.056*weight,-4.117+.103*reach+.059*weight);
       figure.rotation.y=.115-.077*reach;
       body.rotation.set(.638+.246*reach-.133*flip,.086-.173*reach,-.043+.045*sin(t*1.9));
       head.rotation.set(.107+.03*sin(t*3.8)+.148*reach+.073*weight,-.058+.071*sin(2*t)+.289*attention,.032*cos(t*2.1)+.063*attention);
     }
     const close=motion.vetBlink??(bell((t-(vet?6.137:.436))/.074)+bell((t-(vet?9.731:2.13))/.071));
     for(const gaze of gazes){
       gaze.position.set(.028*attention+.012*motion.look,-.004-.008*weight,.002-.001*abs(attention));
     }
     for(const eye of eyes)eye.scale.y=1-.897*close;
     on.visible=!off;
     body.updateWorldMatrix(true,false);
   }};
 }
 const field=site.visible?person(false):null,clinic=site.visible?null:person(true);
 // Low-frequency tensile ripples plus fine, crosswise wrinkles on the glove.
 const data=new Uint8Array(128*128*4);
 for(let j=0;j<128;j++)for(let i=0;i<128;i++){
   const a=tau*i/128,b=tau*j/128,k=(128*j+i)*4;
   const strain=sin(9*b+.69*sin(2*a+b))+sin(15*b+1.24*cos(4*a-b))*.49;
   data[k]=128+15*sin(7*a+b*2)+7*cos(15*a-5*b);
   data[k+1]=128+22*strain;data[k+2]=251;data[k+3]=255;
 }
 const normal=new T.DataTexture(data,128,128,T.RGBAFormat);
 normal.wrapS=normal.wrapT=T.RepeatWrapping;
 normal.generateMipmaps=true;normal.magFilter=T.LinearFilter;normal.minFilter=T.LinearMipmapLinearFilter;normal.needsUpdate=true;
 return {field,clinic,normal,coat,trim};
}
function clinicLayer(){
 const monitor=group(room,0,3.85,-5.24);monitor.name='monitor';
box(monitor,steel,0,0,0,2.48,1.52,.21);box(monitor,black,0,0,.119,2.35,1.37,.066);
const led=bean(monitor,flat(0xff371d),1.07,-.603,.172,.044);
const line=[];
for(let j=0;j<56;j++)line.push(box(monitor,flat(0x72ffd3),j*.037-1,0,.191,.043,.023,.019));
 return examinationRoom(monitor,led,line);
}
function cartParts(){
 
 // The wheels are grounded independently of the shell. Four soft bonds
 // bridge the upper rails to the shell edge, with one close pressure shot.
 const frame=group(focus),parts=[],tyres=[],pads=[];
 const paint=[hue("frame",0x147dc6),hue("hub",0xf5b722),hue("accent",0xe64631),0x15a988,0x334ba9].map(c=>{
   const m=pbr(c,.312,.014);m.clearcoat=.254;m.clearcoatRoughness=.35;return m;
 });
 const rubber=pbr(0x282e37,.698),rub=pbr(0x3e454d,.67),rim=pbr(0xe3e6df,.316,.242),
       core=pbr(0x253d54,.423,.127),hub=pbr(0x969da4,.27,.54),clay=pbr(0xa17950,.599);
 const radius=.38;
 // Rounded plastic edges catch a narrow moving highlight. Each piece
 // uses a single recessed coupling tongue instead of a pattern of studs.
 function block(p,m,x,y,z,w,h,d,r=.02){
   const g=new T.BoxGeometry(w,h,d,5,5,5),pos=g.attributes.position,norm=g.attributes.normal;
   const point=V(),inner=V(),out=V(),edge=V(w*.5-r,h*.5-r,d*.5-r);
   for(let i=0;i<pos.count;i++){
     point.fromBufferAttribute(pos,i);
     for(const a of ['x','y','z']){
       const sign=Math.sign(point[a]),t=abs(point[a])/(edge[a]+r);
       point[a]=sign*(t>.88?edge[a]+r:t>.43?edge[a]:edge[a]*.48);
       inner[a]=sign*min(edge[a],abs(point[a]));
     }
     out.subVectors(point,inner).normalize();
     point.copy(inner).addScaledVector(out,r);
     pos.setXYZ(i,point.x,point.y,point.z);norm.setXYZ(i,out.x,out.y,out.z);
   }
   return mesh(p,g,m,x,y,z);
 }
 function insert(k,x,y,z){
   const o=group(frame);o.name='bricks';
   parts.push({o,k,x,y,z});
   return o;
 }
 function toy(k,x,y,z,w,h,d,palette){
   const m=paint[palette],o=insert(k,x,y,z);
   block(o,m,0,0,0,w,h,d,.023);
   block(o,m,0,h*.5+.013,0,w*.51,.037,d*.55,.01);
   // The mating channel and its shaded lip run along the outward face.
   block(o,core,k*w*.493,-.023,0,.014,.052,d*.46,.006);
   block(o,m,k*w*.508,-.027,0,.017,.024,d*.378,.006).name='coupling lip';
   return o;
 }
 for(const k of [-1,1]){
   const side=1.214*k;
   for(const j of [-1,1]){
     const z=j>0?.39:-.91;
     const fork=group(frame),wheel=group(fork,.236*k,0,0);
     wheel.name='tyre';wheel.rotation.y=k*PI/2;
     const contact=shade(world,0,0,.196,.269);
     tyres.push({fork,wheel,k,z,contact,phase:.67*k+.82*j});
     // Separate hubs, no through-axle across the injured underside.
     block(fork,paint[j<0?4:0],0,.123,0,.189,.381,.201,.029);
     block(fork,core,0,.028,0,.202,.191,.229,.035);
     const bearing=cyl(fork,hub,k*.116,0,0,.082,.237);
     bearing.rotation.z=PI*.5;
     const section=[[.237,.068],[.259,.088],[.293,.101],[.328,.099],[.357,.086],
       [.376,.062],[.379,.04],[.373,.028],[.379,.015],[.38,0],
       [.377,-.037],[.379,-.052],[.36,-.083],[.31,-.098],[.267,-.086],[.237,-.064],[.237,.068]];
     sheet(wheel,rubber,56,35,(u,v)=>{
       const [r,depth]=spline(section,v),f=u*tau;
       return [r*sin(f),r*cos(f),depth];
     });
     ring(wheel,rub,0,0,.098,.307,.005);
     ring(wheel,rim,0,0,.058,.239,.025);
     ring(wheel,core,0,0,.039,.208,.023);
     const disc=cyl(wheel,core,0,0,.001,.238,.058);disc.rotation.x=PI*.5;
     for(let i=0;i<5;i++){
       const angle=i*tau/5;
       block(wheel,rim,.135*sin(angle),.135*cos(angle),.055,.052,.161,.035,.012).rotation.z=-angle+.113;
     }
     // A second metal seat is visible through the chassis from the far
     // side. Keep the hub legible even before the rail spans both forks.
     ring(wheel,rim,0,0,-.066,.224,.022);
     const spokeSeat=cyl(wheel,hub,0,0,-.064,.128,.071);
     spokeSeat.rotation.x=PI*.5;
     const cap=cyl(wheel,rim,0,0,.064,.089,.057);cap.rotation.x=PI*.5;
     const pin=cyl(wheel,paint[1],0,0,.097,.06,.021);pin.rotation.x=PI*.5;pin.name='hub pin';
     // A short recessed mark makes wheel rotation readable even in profile.
     pipe(wheel,rub,.007,[[.048,.335,.096],[.107,.306,.102],[.14,.287,.1]],8,5);
   }
   // Fixed order from back to front on both sides. The front stops
   // short of the working foreleg so the entire stroke remains clear.
   const layout=[[-1.302,.577,3],[-.743,.532,2],[-.245,.456,1],[.197,.412,0],[.54,.259,2]];
   layout.forEach(([z,d,m],i)=>{
     const o=toy(k,side,.649,z,.243,.192,d,m);
     if(i===2||i===3)block(o,paint[i===2?3:1],-k*.072,.041,0,.303,.094,.223,.018);
   });
   const tail=insert(k,k*.615,.648,-1.69);
   block(tail,paint[k>0?1:0],0,0,0,1.235,.174,.213,.023);
   block(tail,paint[3],k*.578,0,.064,.272,.202,.239,.027);
   for(const j of [-1,1]){
     const z=j===1?.186:-.354,pad=group(frame);
     pad.name='putty';
     const patch={pad,k,j,z,pressure:0};
     // The pad first touches the rail, then flattens under the fingertip.
     // Preserve a small lip above the squeezed centre and a crescent of
     // material pushed up the dome. The lower ring is fixed to the rail.
     const colour=clay.clone();
     colour.clearcoat=.083;colour.clearcoatRoughness=.46;
     const shape=sheet(pad,colour,48,25,(u,v)=>{
       const a=u*tau,p=patch.pressure,b=sin(a),c=cos(a);
       const side=k*b,inside=max(0,-side),outer=max(0,side);
       const width=.092+.054*p,stretch=.112+.082*p;
       const contour=1+.039*cos(3*a+k*j)+.023*sin(5*a+2*j)+.012*cos(7*a-3*v);
       const r=sqrt(max(0,1-v*v))*contour*(.96+.095*sin(PI*v)+.12*p*bell((v-.191)/.133));
       // Push the inner half around the overhanging scute. The outer
       // half folds back over a contrasting narrow seam on the rail.
       const inward=(.045+.043*p)*inside*inside*(1-v);
       const x=b*r*width-k*inward+k*(.033+.009*p)*step(.49,1,v);
       const throat=(.084+.047*p)*inside*(1-step(.04,.57,v));
       const lip=.017*outer*p*bell((v-.286)/.138);
       const y=(.293-.122*p)*v-throat+lip+.012*p*r*step(.52,.92,v)
          +.006*r*sin(4*a+5*v)*sin(PI*v);
       return [x,y,stretch*c*r+.019*r*p*sin(a+j)+(patch.drift||0)*step(.49,1,v)];
     });
     const rootShade=group(pad,0,.013,0);
     for(let q=0;q<3;q++){
       const mask=bean(rootShade,flat(0x261709,.112+.048*q),k*.013,.002*q,0,.159-.014*q,.006,.192-.018*q);
       mask.rotation.y=.126*k;
     }
     // A thin dark meniscus sits at the join and spreads with the putty.
     patch.rim=sheet(pad,pbr(0x806344,.615),40,4,(u,v)=>{
       const a=u*tau,p=patch.pressure,d=1+.037*sin(4*a+k*j)+.012*cos(7*a);
       return [(.095+.054*p)*sin(a)*d*(1-.054*v),.014+.015*v+.003*sin(4*a),
          (.113+.083*p)*cos(a)*d*(1-.059*v)];
     });
     patch.shape=shape;patch.shade=rootShade;
     pad.userData.pressPoint=V();
     pads.push(patch);

   }
 }
 // Each side rolls in as a complete truck. All six pieces travel
 // with their carrier, including the rear half of the crossbar.
 const plastron=rig.getObjectByName('plastron');
 const soles=plastron?.geometry.attributes.position;
 const trucks=[],shoes=[];
 for(const k of [-1,1]){
   const chassis=group(frame);chassis.name='carrier';
   trucks.push({k,chassis});
   // One solid lower channel is visible beneath the bright pieces.
   block(chassis,core,0,.509,-.521,.208,.119,2.355,.018);
   block(chassis,hub,0,.559,-.452,.17,.025,2.191,.009);
   const skid=shade(world,0,0,.292,1.327);
   trucks.at(-1).skid=skid;
   // Locate the bearing surfaces directly on the generated underside.
   // Their local positions stay fixed as the animal rolls and breathes.
   for(const j of [-1,1]){
     const z=j>0?.186:-.354;
     let anchor=V(k*.741,-.252,z),least=1;
     if(soles)for(let i=0;i<soles.count;i++){
       const d=sq(soles.getX(i)-k*.741)+sq(soles.getZ(i)-z);
       if(d<least){least=d;anchor.fromBufferAttribute(soles,i)}
     }
     const shoe=group(chassis);shoe.name='underbody support';
     const base=block(shoe,paint[j<0?4:0],0,-.074,0,.56,.091,.188,.014);
     const cushion=block(shoe,rubber,0,-.031,0,.158,.057,.168,.013);
     const edge=block(shoe,clay,0,-.001,0,.139,.028,.147,.011);
     const post=block(chassis,core,0,0,0,.117,.4,.143,.01);
     const seal=oval(shoe,flat(0x22150c,.408),0,.003,0,.113,.013,.105);
     shoes.push({shoe,k,z,anchor,base,cushion,edge,post,seal});
   }
 }
 return (t,amount,travel)=>{
   const w=A.wheels,enabled=t<w[2],arrival=w[0]-1.282;
   frame.visible=enabled&&t>=arrival;frame.position.y=-focus.position.y;
   for(const truck of trucks){
     const {k,chassis,skid}=truck;
     const near=k>0;
     const start=near?arrival:w[0]+1.504;
     const glide=near?step(start,start+.712,t):step(start,start+.218,t);
     const dock=step(near?w[0]-.44:start,w[0]+(near?1.04:1.716),t);
     const free=1-dock;
     // Keep the far truck tucked behind the shell. Its first appearance
     // is a complete wheel with a rim, below the animal's silhouette.
     const reach=near?2.45*(1-glide)+.378*free:.069*free;
     const dz=near?.38*(1-glide)+.21*free:-.076*free;
     chassis.visible=skid.visible=enabled&&t>=start;
     chassis.position.set(k*(1.214+reach),0,dz);
     skid.position.set(chassis.position.x,.001,-.48+dz);
     truck.offset=reach;truck.dz=dz;truck.free=free;
   }
   for(const {fork,wheel,k,z,contact,phase} of tyres){
     const truck=trucks[k>0?1:0];
     fork.visible=contact.visible=truck.chassis.visible;
     fork.position.set(truck.chassis.position.x,radius,z+truck.dz);
     fork.rotation.y=0;
     wheel.rotation.z=phase+k*(travel-truck.dz)/(radius+.004);
     // Match the drawn bottom vertex to the tile plane even between
     // polygon corners. The bearing and the rim keep a constant height.
     const tread=wheel.children[0],pos=tread.geometry.attributes.position;
     const s=sin(wheel.rotation.z),c=cos(wheel.rotation.z);
     let low=0;
     for(let i=0;i<pos.count;i++)low=min(low,pos.getX(i)*s+pos.getY(i)*c);
     tread.scale.x=tread.scale.y=-(radius+.004)/low;
     contact.position.set(fork.position.x+k*.236,.002,fork.position.z);
   }
   if(plastron)plastron.updateWorldMatrix(true,false);
   for(const {shoe,k,z,anchor,base,cushion,edge,post,seal} of shoes){
     const truck=trucks[k>0?1:0],point=anchor.clone();
     if(plastron)point.applyMatrix4(localMatrix(plastron));
     else point.y+=focus.position.y;
     const h=point.y-.079*truck.free;
     const span=mix(.123,abs(truck.chassis.position.x-point.x),1-truck.free);
     shoe.position.set(0,h,mix(z,point.z-truck.dz,1-truck.free));
     base.position.x=-k*span*.5;base.scale.x=(span+.143)/.56;
     cushion.position.x=edge.position.x=seal.position.x=-k*span;
     post.position.set(0,(h-.079+.541)*.5,shoe.position.z);
     post.scale.y=max(.12,(.62-h)/.4);
     seal.visible=truck.free<.04&&truck.chassis.visible;
   }
   for(const {o,k,x,y,z} of parts){
     const truck=trucks[k>0?1:0];
     o.visible=truck.chassis.visible;
     o.position.set(x+k*truck.offset,y,z+truck.dz);
   }
   for(const patch of pads){
     const {pad,k,j,z}=patch;
     const near=k>0&&j>0,delay=near?.045:0;
     const p=step(w[1]+.025+delay,w[1]+.457+delay,t);
     const press=near?step(w[1]+.494,w[1]+1.354,t):p;
     pad.visible=amount>.0001&&p>.001;
     const shoulder=focus.position.y-.72;
     pad.position.set(k*(1.166-.043*press),.738+.029*shoulder,z);
     patch.pressure=press;patch.drift=.003*cos(4*t);
     pad.scale.setScalar(max(.0001,p));
     patch.shade.scale.set(.53+.52*press,1,.62+.45*press);
     if(pad.visible){patch.shape.redraw();patch.rim.redraw()}
     pad.userData.pressPoint.set(k*(.033+.009*press),.293-.122*press,patch.drift);
     pad.userData.pressure=press;
   }
 };
}

// Motion keys index the hand and pose curves only. No film or wall clock is
// sampled. Every block can receive the same normalized phase independently.
const gestures={
  idle:[.41,2.43],inspect:[4.06,5.102],lift:[2.38,3.98],lower:[10.971,12.41],
  reveal:[4.12,5.291],repair:[6.05,9.97],thread:[8.11,9.968],
  walk:[.6,3.07],fit:[14.528,20.456],track:[1.226,3.406]
};
const named={room:'idle',table:'idle',monitor:'idle',lamp:'idle',cart:'idle',
  profile:'idle',face:'idle',walk:'walk',fracture:'inspect',clasp:'repair',wheels:'fit',tracker:'track',
  exam:'inspect',hands:'inspect',shoulder:'repair',wire:'thread',
  section:'inspect',heart:'inspect',gut:'inspect',rim:'inspect'};
function phaseFor(view,u,state){
  const wanted=state.action??o.action,action=wanted==='auto'||!wanted?named[view]:wanted;
  if(!Object.hasOwn(gestures,action))throw Error('Unknown clinic action '+action);
  const [a,b]=gestures[action],key=mix(a,b,u);
  const walking=action==='walk',fitting=action==='fit';
  const turning=action==='lift'||action==='lower';
  const lifting=step(A.lift[0],A.lift[1],key)*(1-step(A.lift[2],A.lift[3],key));
  const inverted=['inspect','reveal','repair','thread'].includes(action);
  const open=action==='reveal'?step(.044,.698,u):anatomy?1:0;
  Object.assign(motion,{
    key,action,damage:clamp(state.damage??o.damage??1),
    flip:clamp(state.flip??(turning?lifting:inverted?1:0)),
    repair:clamp(state.repair??(action==='lower'?1:action==='repair'||action==='thread'?step(...A.repair,key):0)),
    open:clamp(state.open??o.open??open),reveal:action==='reveal'?ease(u):1,
    vitals:2.271*u,breath:state.breath??o.breath??1,pulse:state.pulse??o.pulse??1,
    highlight:state.highlight??o.highlight,blink:state.blink==null?null:clamp(state.blink),
    vetBlink:state.vetBlink==null?null:clamp(state.vetBlink),
    gaze:max(-.58,min(.58,state.gaze??o.gaze??0)),look:max(-1,min(1,state.look??o.look??0)),
    tracker:state.tracker??(action==='track'||o.tracker===true),
    walking,travel:walking?max(0,state.distance??o.distance??.64)*u/metre:0,
    onWheels:state.wheels??(fitting||o.wheels===true),fitting
  });
  // The head and shoulders follow the same segment as a manually keyed repair.
  if(state.repair!=null&&['repair','thread'].includes(action)){
    motion.key=mix(...A.repair,.5-Math.sin(Math.asin(1-2*motion.repair)/3));
  }
}
function targets(){
  const target=group(rig);target.name='grip guides';target.visible=false;
  const {clips,cords}=fixings(target,black);
  return x=>setFixings(clips,cords,x);
}
const roomPose=isClinic?clinicLayer():null;
const turtle=patient?animal():null;
const diagram=anatomy&&!patient?anatomyLayer(rig):null;
const sockets=isVet&&!patient?targets():null;
const clinicians=isVet?[clinician(-1),clinician(1)]:null;
let cartPose;
function move(u,state){
  world.position.z=metre*motion.travel;
  if(roomPose){
    world.position.z=0;
    roomPose(2.4*u,0,true,state.table??o.table);return;
  }
  const {key,flip,repair,walking,travel,onWheels,fitting}=motion;
  const wheelKey=fitting?key:21.5,amount=onWheels?clamp((wheelKey-A.wheels[0])/(A.wheels[1]-A.wheels[0])):0;
  const up=step(.51,.91,amount);
  focus.position.y=.56+1.08*flip+.165*up+.019*sin(key*7.1);
  rig.rotation.set(-1.52*flip+.045*sin(key*2.7),.041*cos(key*4),0);
  turtle?.(key,flip,repair,walking?1:0,up);
  if(patient&&onWheels&&!cartPose){
    cartPose=cartParts();
    focus.traverse(n=>{if(n.isMesh&&!n.material.transparent)n.castShadow=n.receiveShadow=true});
  }
  if(cartPose)cartPose(onWheels?wheelKey:0,amount,travel);
  diagram?.(key,motion.open);
  if(footShadow)footShadow.scale.setScalar(1-.35*flip);
  sockets?.(repair);
  if(clinicians)for(const f of clinicians)f(key,flip);
}
function lens(cam,aim,width,yaw,pitch,fov,span,offset=0){
  const target=V(...aim).multiplyScalar(metre).add(world.position);
  const d=width*metre/(2*cam.aspect*Math.tan(fov*PI/360));
  cam.near=.006;cam.far=26;cam.fov=fov;
  cam.position.copy(target).addScaledVector(V(sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch)),d);
  cam.lookAt(target);cam.rotateZ(offset);cam.updateProjectionMatrix();cam.updateMatrixWorld(true);
  return {focus:d,span:span*metre,keyTarget:target.toArray()};
}
function aimFor(view,u,cam){
  const h=.231*u+.769*ease(u),s=sin(PI*u);
  const look=(v,w,a,b,f=48,d=7)=>lens(cam,v,w,a,b,f,d,.009*sin(3.21*u));
  const underside=(x=0,y=-.33,z=-.06)=>toStage(rig,V(x,y,z)).toArray();
  const roll=(1-motion.flip)*-1.339;
  switch(view){
    case 'room':return look([-.264+1.179*h,2.13,-1.42],9.63-2.37*h,-.331+.427*h,.242-.109*h,55,18);
    case 'table':return look([.347,.981,-.102],6.42-1.327*h,.584-.42*h,.368-.157*h,51,12);
    case 'monitor':return look([.995,3.413,-6.315],3.71-.884*h,-.417+.3*h,.056+.086*h,48,7);
    case 'lamp':return look([.22,5.51,-2.76],3.239-.478*h,.262-.54*h,-.73+.27*h,52,8);
    case 'cart':return look([-3.66,1.347,-1.795],3.29-.454*h,-.583+.43*h,.286+.078*s,51,7);
    case 'exam':return site.visible?
      look([.064,2.079,-.893],7.136-.74*h,-.938+.492*h,.141+.041*s,56,11):
      look([1.107,2.321,.129],5.69-.817*h,-.323-.321*h,.194+.061*s,51,12);
    case 'hands':return look([.019,focus.position.y,.087],3.661-.716*h,.521-.64*h,.176+.139*s,45,6);
    case 'shoulder':return look([.106,1.577,.207],4.94-1.15*h,.842+.151*h,.838-.18*h,53,10);
    case 'wire':return look(underside(.01,-.345,-.035),2.073-.617*h,-.413+.341*h,-.183+.29*h,40,4);
    case 'profile':return look([0,.777,.235],4.329-.362*h,.527+.426*h,.144+.09*s,48);
    case 'walk':return look([0,.786,.339],4.24-.374*h,1.057-.552*h,.098+.168*h,51);
    case 'face':return look([.087,.801,1.834],1.466-.437*h,.715-.338*h,.127+.082*h,39,4);
    case 'fracture':return look(underside(),2.219-.647*h,-.516+.619*h,roll+.163-.188*h,38,5);
    case 'clasp':return look(underside(.021,-.344,-.045),2.31-.765*h,-.693+.818*h,roll+.351-.48*h,41,5);
    case 'tracker':return look([.028,1.644,-.28],1.775-.482*h,-.218+.592*h,.717+.186*h,39,4);
    case 'wheels':return look([1.364-.419*h,.711,.006],3.952-1.116*h,.888+.401*h,.164+.086*s,48);
    case 'section':return look(underside(0,-.214,-.049),1.813-.276*h,-.213+.396*h,.098-.187*h,38,3);
    case 'heart':return look(underside(-.017,-.188,.106),.766-.324*h,-.231+.267*h,.194-.181*h,34,2);
    case 'gut':return look(underside(.009,-.178,-.197),.984-.251*h,.273-.504*h,.083-.241*h,36,2);
    case 'rim':return look(underside(-.451,-.281,-.231),.867-.259*h,-.321+.538*h,.183-.249*h,39,3);
  }
}
world.traverse(n=>{
  if(!n.isMesh||n.material.transparent)return;
  n.receiveShadow=true;
  if(!isClinic)n.castShadow=true;
});
return function pose(view=spec.views[0],u=0,t=0,camera,state={}){
  if(!spec.views.includes(view))throw Error('Unknown '+type+' view '+view);
  u=state.phase??u;
  if(!Number.isFinite(u))throw TypeError('Expected finite block phase');
  u=clamp(u);
  phaseFor(view,u,state);
  move(u,state);
  return aimFor(view,u,camera);
};
}
