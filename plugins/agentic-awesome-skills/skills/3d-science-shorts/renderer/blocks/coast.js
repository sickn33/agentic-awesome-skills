// Coastal building blocks. All dimensions use the same local waterline.
const finishSets = new WeakMap();
const preset={approach:1,aerial:2,quay:3,surge:11,burial:12,cooling:17,entrance:18,basalt:19,breakers:20,sail:21,return:22,aftermath:23};
export const blocks={
  town:{views:['street','rooftops','facade'],defaults:{count:35,damage:0,windows:0}},
  harbour:{views:['quay','entrance','basin'],defaults:{count:5,water:true,beacon:true,wall:false,storm:.08}},
  volcano:{views:['cone','crater','slope'],defaults:{eruption:1,smoke:1,glow:'#ff6921'}},
  lavaFlow:{views:['edge','track','overhead'],defaults:{shape:'flow',heat:1,steam:.85,height:1,glow:'#ff5613'}},
  sea:{views:['surface','overhead','horizon'],defaults:{storm:.055,color:'#124260'}},
  waves:{views:['breakers','swell','overhead'],defaults:{storm:.93,color:'#133c57',wall:false,foam:1}},
  boat:{views:['broadside','bow','deck'],defaults:{count:1,color:'#a88142',fisherman:false,water:false,heading:1.55,travel:0,bob:1}},
  fisherman:{views:['portrait','rail','full'],defaults:{coat:'#f2a420',cap:'#ae3f24',skin:'#bc7652',rail:true,deck:true}},
  coast:{views:Object.keys(preset),defaults:{town:true,harbour:true,water:true,volcano:true,lava:true,wall:true,boats:5,houses:35,fisherman:true,beacon:true}}
};

export function build(T,scene){
  return assemble(T,scene,{id:'coast',type:'coast',options:{}},true);
}
export function createBlock(T,root,config){
  if(!config||!Object.hasOwn(blocks,config.type))throw new Error('Unsupported coastal block '+config?.type);
  return assemble(T,root,config,false);
}
function assemble(T,root,config,legacy){
  const type=config.type,opts={...blocks[type].defaults,...config.options};
  const composite=type==='coast',onMap=opts.map===true;
  const settlement=type==='town'||(composite&&opts.town);
  const dock=type==='harbour'||(composite&&opts.harbour);
  const seaOn=type==='sea'||type==='waves'||!!opts.water;
  const coneOn=type==='volcano'||(composite&&opts.volcano);
  const lavaOn=type==='lavaFlow'||(composite&&opts.lava);
  const bits=type==='lavaFlow'?opts.shape:'flow';
  const needWall=!!opts.wall||bits==='wall';
  const wantsFlow=lavaOn&&bits!=='wall',wantsSurge=wantsFlow&&(composite||bits==='surge');
  const wantsFleet=type==='boat'||type==='harbour'||composite;
  const lone=type==='fisherman';
  const limit=(v,n)=>Number.isFinite(+v)?Math.max(0,Math.min(n,Math.floor(+v))):n;
  const hullCount=wantsFleet?Math.max(type==='boat'?1:0,limit(composite?opts.boats:opts.count,5)):0;
  const homeCount=settlement?limit(composite?opts.houses:opts.count,35):0;
  const scene=new T.Group();
  scene.name=config.id||type;root.add(scene);
  if(!onMap&&type==='volcano')scene.position.set(5.541,0,40.2);
  if(!onMap&&(type==='waves'||type==='sea'))scene.position.set(-15,0,-3);
  if(!onMap&&type==='lavaFlow'&&bits==='wall')scene.position.set(-15,0,1.93);
  const PI=Math.PI,TAU=PI*2,{sin,cos,abs,min,max,sqrt,pow,floor,exp}=Math;
  const V=(...a)=>new T.Vector3(...a),C=c=>new T.Color(c),mix=(a,b,t)=>a+(b-a)*t;
  const sat=x=>max(0,min(1,x)),S=(a,b,x)=>{x=sat((x-a)/(b-a));return x*x*(3-2*x)};
  let state=(opts.seed??876134)>>>0;
  function rand(){state=(Math.imul(1664525,state)+1013904223)>>>0;return state/4294967296}
  function hash(x,y){
    let h=Math.imul(x,1836311903)^Math.imul(y,2971215073);
    h=Math.imul(h^(h>>>16),492876847);h=Math.imul(h^(h>>>11),2246822507);
    return ((h^(h>>>15))>>>0)/4294967296;
  }
  function noise(x,z,period=0){
    const i=floor(x),j=floor(z),a=S(0,1,x-i),b=S(0,1,z-j);
    const f=(u,v)=>period?hash((i+u+period)%period,(j+v+period)%period):hash(i+u,j+v);
    return mix(mix(f(0,0),f(1,0),a),mix(f(0,1),f(1,1),a),b);
  }
  function fb(x,y){return .55*noise(x,y)+.26*noise(2.07*x,2.07*y)+.13*noise(4.22*x,4.22*y)+.06*noise(8.76*x,8.76*y)}
  function texture(w,h,fn,repeat=true){
    const data=new Uint8Array(4*w*h);
    for(let i=0;i<w*h;i++)data.set(fn(i%w/w,floor(i/w)/h,i),4*i);
    const tex=new T.DataTexture(data,w,h,T.RGBAFormat);
    if(repeat)tex.wrapS=tex.wrapT=T.RepeatWrapping;
    tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;
    tex.needsUpdate=true;return tex;
  }
  const grain=texture(256,256,(x,y,i)=>{
    const g=.24*noise(5*x,5*y,5)+.19*noise(21*x,21*y,21)+.21*noise(64*x,64*y,64)+.36*hash(i,8);
    const l=113+128*g;return [l,l,l,255];
  });
  const mat=(color,r=.62,m=.03,extra={})=>new T.MeshStandardMaterial({color,roughness:r,metalness:m,...extra});
  const coated=mat(0xffffff,.52,.06,{map:grain,bumpMap:grain,bumpScale:.012});
  const tin=mat(0xffffff,.441,.31,{map:grain,bumpMap:grain,bumpScale:.009});
  const dark=mat(0xffffff,.835,.016,{map:grain,bumpMap:grain,bumpScale:.037});
  const pane=mat(0xffffff,.227,.28);
  const lit=new T.MeshBasicMaterial({color:0xffffff});
  // Paint, relief and roughness share one sampled height field. Tangent
  // normals come from centred spatial derivatives, without bitmap assets.
  // Only immutable, procedurally generated paint data is shared. Each
  // block has its own texture transforms and independently seekable state.
  const surfaces=finishSets.get(T)??[];
  finishSets.set(T,surfaces);
  let nextSurface=0;
  function finish(size,strength,pattern){
    const id=nextSurface++;
    if(surfaces[id])return Object.fromEntries(Object.entries(surfaces[id]).map(([k,v])=>[k,v.clone()]));
    const heights=new Float32Array(size*size),gloss=new Uint8Array(size*size);
    const color=texture(size,size,(x,y,i)=>{
      const [r,g,b,h,rough]=pattern(x,y,i);
      heights[i]=h;gloss[i]=255*sat(rough);
      return [255*sat(r),255*sat(g),255*sat(b),255];
    });
    const normal=texture(size,size,(x,y,i)=>{
      const X=i%size,Y=floor(i/size);
      const h=(dx,dy)=>heights[((Y+dy+size)%size)*size+(X+dx+size)%size];
      const a=strength*(h(-1,0)-h(1,0)),b=strength*(h(0,-1)-h(0,1));
      const l=127/Math.hypot(a,b,1);
      return [128+l*a,128+l*b,128+l,255];
    });
    const rough=texture(size,size,(x,y,i)=>[gloss[i],gloss[i],gloss[i],255]);
    surfaces[id]={color:color.clone(),normal:normal.clone(),rough:rough.clone()};
    return {color,normal,rough};
  }
  const planks=finish(384,.78,(x,y,i)=>{
    const row=y*19,course=floor(row),gap=row-course;
    const seam=1-S(.027,.104,min(gap,1-gap));
    const knot=noise(x*6.28,course*.729),bark=noise(13*x,229*y+knot*6);
    const fibre=.49*bark+.32*noise(81*x,162*y)+.19*hash(i,337);
    const wear=S(.658,.816,.42*fibre+.58*knot);
    const dirt=.39*(1-S(.014,.289,y+.106*(fibre-.61)))+.114*S(.831,1,y)+.095*abs(x-.5);
    const c=.668+.308*fibre+.113*hash(course,715)+.136*wear-dirt-.211*seam;
    return [c+.042*wear,c,c-.076*wear-.114*dirt,.42*fibre+.33*gap-.309*seam,.694+.266*fibre+.133*wear];
  });
  const panels=finish(384,1.18,(u,v,i)=>{
    const n=fb(5*u,7*v+1.853),f=noise(6.11*u,73.94*v);
    const ridge=.5+.5*cos(TAU*19*v);
    const rust=S(.54,.779,.337*n+.466*f+.197*noise(16*u,64*v))*S(.051,.643,n);
    const dust=.223*S(.284,.69,n)+.071*hash(i,441);
    const c=.621+.129*ridge+.093*f+dust;
    return [c+.102*rust,c-.314*rust,c-.489*rust,.79*ridge+.134*f+.13*rust,.62+.259*rust+.14*n];
  });
  const roadbed=finish(512,.699,(u,v,i)=>{
    const h=.394*noise(52*u,52*v,52)+.211*noise(172*u,172*v,172)+.395*hash(i,35);
    const patch=noise(5*u,5*v,5),peb=S(.714,.856,h);
    const c=.464+.389*h+.199*patch+.177*peb;
    return [c+.022*peb,c,c+.047*h,.57*h+.146*peb,.722+.234*h-.124*patch];
  });
  const oxide=finish(256,.713,(x,y,i)=>{
    const grit=.396*hash(i,841)+.344*noise(47*x,47*y,47)+.26*noise(16*x,16*y,16);
    const c=.661+.291*grit;
    return [c,c,c+.02,.619*grit,.751+.231*grit];
  });
  const enamel=finish(256,.273,(u,v,i)=>{
    const p=noise(28*u,5*v,1e3),scuff=S(.47,.697,p)*S(.36,.75,noise(18*u,91*v));
    const c=.824+.125*p+.063*hash(i,237)-.152*scuff;
    return [c+.04*scuff,c,c-.074*scuff,.272*scuff+.31*hash(i,127),.687+.28*scuff+.121*p];
  });
  const masonry=finish(256,.609,(x,y,i)=>{
    const rain=noise(23*x,4*y),grit=noise(69*x,63*y);
    const tide=S(.033,.682,y+.226*(rain-.5)),c=.368+.41*tide+.134*rain+.126*hash(i,344);
    return [c,c+.035*(1-tide),c+.016,.49*grit+.29*hash(i,229),.538+.29*tide+.12*grit];
  });
  const soffit=mat(0xffffff,.91,.032,{map:planks.color});
  const roofPaint=mat(0xffffff,.712,.263,{map:panels.color});
  const waterfront=mat(0xffffff,.812,.092,{map:masonry.color});
  function applyFinishes(){
    const visited=new Set();
    scene.traverse(o=>{
      const m=o.material;
      if(!m?.isMeshStandardMaterial||visited.has(m))return;
      visited.add(m);
      const stone=m===dark||m===wetStone||m===cinder||m===scarp||m.map===bankGrain||m.map===crustGrain;
      const f=m===soffit?planks:m===roofPaint?panels:m===basalt?roadbed:m===waterfront?masonry:stone?oxide:enamel;
      if(m===tin||m===coated||m===dark||m===basalt||o.name==='Trawler hull')m.map=f.color;
      m.normalMap=f.normal;m.roughnessMap=f.rough;m.bumpMap=null;
      const intensity=m===seaMat?.126:m===pane?.161:m===wetStone?.402:m.map===bankGrain?.668:1;
      m.normalScale.set(intensity,intensity);
    });
  }
  const contactMat=new T.MeshBasicMaterial({color:0x10131e,map:texture(96,96,(x,y)=>{
    const d=Math.hypot((2*x-1),(2*y-1));
    return [255,255,255,255*(1-S(.57,1,d))];
  },false),depthWrite:false,transparent:true,opacity:.46});
  const contactGeo=new T.PlaneGeometry(1,1);
  function contact(p,x,y,z,w,d,a=0){
    inst(p,contactGeo,contactMat,0xffffff,x,y,z,w,d,1,-1.571,a);
  }
  const crustGrain=texture(384,384,(x,y,i)=>{
    const n=.34*noise(x*17,y*17,17)+.29*noise(x*46,y*46,46)+.26*noise(x*124,y*124,124)+.11*hash(i,45);
    const g=74+133*n+34*S(.46,.68,n);
    return [g,g,g,255];
  });
  // Coplanar inner faces, two softened shoulder bands at each edge,
  // and explicit rounded corner facets. Shared variants keep batching.
  function rolledBox(bevel){
    const g=new T.BoxGeometry(1,1,1,3,3,3);
    const {position:p,normal:n,uv:t}=g.attributes;
    for(let i=0;i<p.count;i++){
      const a=[p.getX(i),p.getY(i),p.getZ(i)];
      const norm=V(...a.map(v=>abs(v)>.49?Math.sign(v):0)).normalize().toArray();
      const f=a.map((v,k)=>Math.sign(v)*(.5-bevel[k])+bevel[k]*norm[k]);
      const u=t.getX(i),v=t.getY(i);
      const A=abs(n.getX(i))>.5?2:0,B=abs(n.getY(i))>.5?2:1;
      t.setXY(i,.5+Math.sign(u-.5)*abs(f[A]),.5+Math.sign(v-.5)*abs(f[B]));
      p.setXYZ(i,...f);n.setXYZ(i,...norm);
    }
    return g;
  }
  const cube=rolledBox([.022,.026,.023]),deckBox=rolledBox([.011,.176,.014]);
  const trimBox=rolledBox([.015,.022,.148]),pillar=rolledBox([.107,.011,.113]);
  const cylinder=new T.CylinderGeometry(.5,.5,1,18);
  const ball=new T.SphereGeometry(.5,12,8),torus=new T.TorusGeometry(.44,.06,7,24);
  const gable=new T.BufferGeometry();
  gable.setAttribute('position',new T.Float32BufferAttribute([-.5,-.5,.5,.5,-.5,.5,0,.5,.5,-.5,-.5,-.5,.5,-.5,-.5,0,.5,-.5],3));
  gable.setIndex([0,1,2,5,4,3,0,3,4,4,1,0,2,1,5,1,4,5,3,0,2,2,5,3]);
  gable.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,.5,1,0,0,1,0,.5,1],2));
  const roofEnd=gable.toNonIndexed();roofEnd.computeVertexNormals();
  // Smoothed, waterworn rock profiles. The darker lower hemisphere
  // carries the contact tint even before the key shadow is applied.
  function basaltProfiles(count=5){
    return Array.from({length:count},(_,index)=>{
      const g=new T.SphereGeometry(.5,10,7),p=g.attributes.position,c=[];
      for(let j=0;j<p.count;j++){
        const x=p.getX(j),y=p.getY(j),z=p.getZ(j);
        const f=.796+.375*noise(x*3.4+index+y*.47,z*3.21-y*1.35);
        const hue=.563+.48*S(-.445,.117,y);
        c.push(hue*.968,hue*.992,hue);
        p.setXYZ(j,x*f+.129*y,(.84*y+.132*z)*f+.048*(f-.971),z*f-.093*x);
      }
      g.setAttribute('color',new T.Float32BufferAttribute(c,3));
      g.computeVertexNormals();
      const n=g.attributes.normal;
      for(let j=0;j<p.count;j++){
        const a=V().fromBufferAttribute(n,j).lerp(V().fromBufferAttribute(p,j).normalize(),.526).normalize();
        n.setXYZ(j,...a.toArray());
      }
      return g;
    });
  }
  const basaltStone=basaltProfiles(),rock=basaltStone;
  const wetStone=mat(0xffffff,.612,.057,{map:grain,bumpMap:crustGrain,bumpScale:.013,vertexColors:true,envMapIntensity:.372});
  function add(p,o,x=0,y=0,z=0){p.add(o);o.position.set(x,y,z);return o}
  const group=(p,...v)=>add(p,new T.Group(),...v);
  const town=group(scene),land=group(town),coast=group(town),live=group(scene);
  const bins=new Map(),tmp=new T.Object3D(),q=new T.Quaternion(),m4=new T.Matrix4(),unit=V(0,1,0);
  // Batch by moving parent, preserving stable transforms across random seeks.
  function inst(p,geo,m,c,x,y,z,w,h,d,pitch=0,yaw=0,roll=0,local=null){
    if(geo===cube){
      if(h<.29*min(w,d))geo=deckBox;else if(d<.335*min(w,h))geo=trimBox;
      else if(h>2.9*max(w,d))geo=pillar;
    }
    const key=p.id+'/'+geo.id+'/'+m.id;
    if(!bins.has(key))bins.set(key,{p,geo,m,items:[]});
    tmp.position.set(x,y,z);tmp.scale.set(w,h,d);
    if(pitch?.isQuaternion)tmp.quaternion.copy(pitch);else tmp.rotation.set(pitch,yaw,roll,'YXZ');
    tmp.updateMatrix();
    bins.get(key).items.push([local?m4.multiplyMatrices(local,tmp.matrix).clone():tmp.matrix.clone(),c.isColor?c:C(c)]);
  }
  function bar(p,m,c,a,b,r,local=null){
    const v=b.clone().sub(a),center=a.clone().lerp(b,.5);
    inst(p,cylinder,m,c,...center.toArray(),r,v.length(),r,q.setFromUnitVectors(unit,v.normalize()),0,0,local);
  }
  function wire(p,c,points,r,n=13){
    const curve=new T.CatmullRomCurve3(points.map(x=>V(...x)));
    let last=curve.getPoint(0);for(let i=1;i<=n;i++){const b=curve.getPoint(i/n);bar(p,coated,c,last,b,r);last=b}
  }
  function grid(parent,name,material,W,H,fn){
    const g=new T.BufferGeometry(),pos=[],col=[],uv=[],idx=[];
    for(let j=0;j<=H;j++)for(let i=0;i<=W;i++){
      const u=i/W,v=j/H,a=fn(u,v,i,j);
      pos.push(a[0],a[1],a[2]);col.push(a[3].r,a[3].g,a[3].b);
      uv.push(a[4]??u,a[5]??v);
      if(i<W&&j<H){const p=j*(W+1)+i;idx.push(p,p+1,p+W+1,p+1,p+W+2,p+W+1)}
    }
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setIndex(idx);g.computeVertexNormals();material.vertexColors=true;material.side=T.DoubleSide;
    const o=add(parent,new T.Mesh(g,material));o.name=name;o.castShadow=o.receiveShadow=true;return o;
  }
  const charcoal=0x202934,cream=0xe7d9bb,slate=0x495766;
  const edge=z=>4.64+.193*z+.71*S(-14,-3,z)-.116*pow(max(0,z-10),1.72);
  const box=(p,m,c,...a)=>inst(p,cube,m,c,...a);
  // Wet volcanic aggregate, a broken gutter and shallow pools of light.
  const basalt=mat(0xffffff,.61,.087,{map:grain,bumpMap:grain,bumpScale:.045});
  // A low basalt headland extends behind the quay. Its south and east
  // boundaries run below the troughs, including at the concrete return.
  const groundHeight=(x,z)=>.088*max(0,-x-7)+.09*max(0,-z-15);
  function bluff(x,z){
    const c=fb(x*.38,z*.47),reef=fb(.74*x+4,.91*z);
    const lip=14.35+1.24*sin(.42*x)-.122*x+2.48*(c-.52);
    const rim=edge(z)+.39+1.33*c-S(11.9,15.2,z)*(.6+3.99*c);
    const d=max(z-lip,x-rim);
    const f=S(8.27,11.4,z),low=S(-2,.33,d),pool=S(-.68,.78,d);
    const y=.035*(fb(.45*x,.56*z)-.52)+groundHeight(x,z);
    const rise=(.133+.82*c+.28*sin(.86*x+1.67*z)+.61*(reef-.4))*S(.13,.74,c);
    const wet=C(0x424245).lerp(C(0x262c34),.6*reef).lerp(C(0x555d39),S(.23,.66,c)*(1-low));
    return [mix(y,mix(.07+rise-.48*low,-1.47-.43*c,pool),f),wet,f];
  }
  if((settlement||dock)&&opts.ground!==false){
    grid(land,'Cinder street',basalt,188,216,(u,v)=>{
      const z=25-81*v,x=mix(-55,edge(z)+S(8.66,10.16,z)*3.94,u);
      let [y,dirt,m]=bluff(x,z);
      if(dock&&!settlement&&!coneOn){
        // No mountain behind an isolated harbour. The distant coast must
        // taper below the waterline instead of ending in a straight edge.
        const inlet=S(-19,-28,z+2.7*noise(.17*x,.32*z));
        const promontory=S(edge(z)-1.44,edge(z)+.1,x)*S(-18,-21,z);
        y=mix(y,-1.89,max(inlet,promontory));
        m=max(m,inlet,promontory);
      }
      const c=C(opts.streetColor??0x484344).lerp(C(0x21272d),.62*S(.23,.82,fb(.45*x,.56*z))).lerp(dirt,m);
      return [x,y,z,c.multiplyScalar(.78+.46*hash(floor(229*u),floor(236*v))),x*.31,z*.31];
    }).castShadow=false;
    if(type==='town'&&!onMap&&!seaOn){
      // Give a standalone street a continuous verge and foothills in the
      // high view. Map placement reserves this strip for the harbour.
      grid(land,'Road shoulder',basalt,100,216,(u,v)=>{
        const z=25-81*v,rim=edge(z)+S(8.66,10.16,z)*3.94,x=rim+57*u;
        const shoulder=S(.002,.047,u),stone=fb(.73*x,.52*z),hill=fb(.091*x,.152*z);
        const first=bluff(rim,z)[0];
        const rise=S(5,19,x)*(1.91*hill+.38*stone)+S(-18,-31,z)*.807*stone;
        const soil=C(0x424245).lerp(C(0x6a6746),(.27+.6*stone)*shoulder).lerp(C(0x282e34),.764*hill);
        return [x,mix(first,groundHeight(x,z)+rise+.123*(stone-.5),shoulder),z,soil,x*.31,z*.31];
      }).castShadow=false;
      grid(land,'Town foothills',basalt,152,42,(u,v)=>{
        const x=-55+109*u,z=-55.55-74*v,h=fb(.107*x,.086*z);
        const rise=groundHeight(x,-56)-1.9+S(0,.27,v)*(3.1+9.727*h);
        const tint=C(0x252729).lerp(C(0x5e6149),h);
        return [x,rise,z,tint,x*.17,z*.17];
      }).castShadow=false;
    }
    for(let i=0;i<293;i++){
      const x=-9.934+18.842*hash(i,35),z=10.14+hash(i,184)*6.435;
      const [y,c]=bluff(x,z),d=.116+.829*hash(i,58);
      if(y<-.974)continue;
      inst(land,rock[i%5],dark,c,x,y-.114*d,z,d*1.472,.811*d,.863*d,.14*i,TAU*hash(i,45),.23);
    }
    // Mitre the quay into a returned wall, closing the underside of the cap.
    for(let i=0;i<6;i++){
      const x=edge(9.81)-.563-.916*i;
      box(land,waterfront,0x555659,x,-.709,10.537,.981,1.585,.631,0,.03);
      box(land,dark,0x73736a,x,.127,10.54,.951,.149,.721,0,.03);
    }
    const wet=mat(0x5d6570,.28,.16,{map:grain,bumpMap:grain,bumpScale:.009});
    for(let i=0;i<78;i++){
      const x=-4+rand()*9,z=1.35+6.84*rand();
      inst(land,ball,wet,0xa8a7a4,x,.007,z,.3+1.57*rand(),.012,.045+.29*rand(),0,.12*rand());
    }
    for(let i=0;i<1280;i++){
      const x=-8+rand()*12.26,z=-5+rand()*12.2;
      const d=.016+.109*pow(rand(),4);
      inst(land,rock[i%5],dark,[0x48525e,0x353942,0x6a6561,0x22232b][i%4],x,.007,z,d,d*.48,d*.67,.12,rand()*TAU,.05);
    }
  }
  // Standing seam roofs, board courses and inset windows. The nearest
  // red gable appears in both street shots as the visual match.
  const paint=opts.paint?.length?opts.paint:[0x9b3830,0xd39844,0x597878,0x54637e,0xd8d4b8,0x47718b,0x745143,0x9f4f3e];
  const roofs=opts.roofs?.length?opts.roofs:[0x596873,0x823b35,0x385451,0x574e53,0x8e9ba3,0x414951];
  let housesBuilt=0;
  const casualties=[];
  const emberWindows=new T.MeshBasicMaterial({color:0x243b49});
  function house(x,z,w,d,h,yaw,id,detail=1,sink=false){
    if(housesBuilt>=homeCount)return;
    housesBuilt++;
    const parent=sink?group(town,x,0,z):town;
    if(sink)casualties.push({parent,x,z});
    const y=.088*max(0,-x-7)+.09*max(0,-z-15);
    const local=new T.Matrix4().makeRotationY(yaw).setPosition(sink?0:x,y,sink?0:z);
    function piece(m,c,x,y,z,w,h,d,az=0,pitch=0,roll=0,geo=cube){
      inst(parent,geo,m,c,x,y,z,w,h,d,pitch,az,roll,local);
    }
    const b=w*.5,e=d*.5,g=w*(.259+.169*rand()),r=Math.atan(g/b),len=Math.hypot(g,b);
    const color=opts.houseColor??paint[id%paint.length],roof=opts.roofColor??roofs[(id+floor(3*rand()))%roofs.length];
    const trim=id%4===2?0xa9d0ce:cream;
    piece(waterfront,0x474747,0,.057,0,w+.18,.305,d+.14);
    if(detail)contact(parent,sink?0:x,y+.026,sink?0:z,w*1.52,d*1.49,yaw);
    piece(soffit,color,0,h*.5+.086,0,w,h-.172,d);
    piece(soffit,color,0,h+g*.5,0,w,g,d,0,0,0,roofEnd);
    for(const k of [-1,1]){
      const xs=k*(b*.5+.066),ys=h+.5*g-.066*g/b;
      piece(roofPaint,roof,xs,ys,0,len+.319,.128,d+.464,0,0,-k*r);
      piece(coated,trim,xs,ys,e+.241,len+.33,.155,.095,0,0,-k*r);
      piece(coated,0x2d3940,k*(b+.141),h-.128,0,.11,.103,d+.417);
      piece(coated,trim,k*(b-.021),h*.5,e+.015,.117,h,.08);
      if(detail){
        const N=Math.round(d/.224);
        for(let i=0;i<=N;i++)piece(tin,C(roof).lerp(C(0x98989b),.193+.23*hash(i,id)),xs,ys+.077,mix(-e-.18,e+.18,i/N),len+.288,.028,.018,0,0,-k*r);
        for(let j=0;j<6;j++){
          const a=rand()*.84+.076;
          piece(roofPaint,C(roof).lerp(C(0x5c514c),.46),k*a*b,h+g*(1-a)+.085,(rand()-.5)*d,.21+.616*rand(),.007,.021+.068*rand(),0,0,-k*r);
        }
        piece(tin,slate,k*(b+.063),h*.5,e-.13,.078,h-.066,.076,0,0,0,cylinder);
        for(let j=1;j<h/.183;j++)piece(coated,C(color).multiplyScalar(.73),k*(b+.003),j*.183,0,.025,.023,d);
      }
    }
    piece(tin,0x777e81,0,h+g+.071,0,.151,.117,d+.498);
    const stack=(id%3===0?-.41:.45)*b,stackTop=h+g+.22+.54*rand();
    piece(dark,0x635653,stack,stackTop-.72,-.34*e,.428,1.44,.489);
    piece(tin,charcoal,stack,stackTop,-.34*e,.536,.129,.591);
    if(detail)for(let j=1;j<(h+g)/.176;j++){
      const yy=j*.176,W=w*min(1,(h+g-yy)/g);
      if(W>.015)piece(coated,C(color).multiplyScalar(.62+.19*rand()),0,yy,e+.004,W,.026,.027);
    }
    function windowPane(X,Y,Z,a,W,H,glow){
      const frame=(m,c,xx,yy,zz,ww,hh,dd)=>piece(m,c,X+xx*cos(a)+zz*sin(a),Y+yy,Z-xx*sin(a)+zz*cos(a),ww,hh,dd,a);
      frame(coated,0x24282c,0,0,.023,W+.155,H+.161,.084);
      frame(coated,trim,0,0,.078,W+.086,H+.105,.079);
      frame(sink?emberWindows:glow?lit:pane,sink?0xffffff:glow?C(0xffad59).multiplyScalar(1.16+rand()):0x274358,0,0,.128,W-.086,H-.077,.043);
      frame(coated,trim,0,0,.166,.043,H-.046,.043);
      if(detail){
        frame(coated,trim,0,H*.124,.17,W,.048,.048);
        frame(coated,trim,0,-.52*H,.156,W+.203,.075,.25);
      }
    }
    const doorX=(id%2?-.08:.099)*w;
    for(const k of [-1,1]){
      const X=k*b*.66;
      windowPane(X,1.58,e,0,w*.186,1.171,rand()<.26);
      if(h>4.5)windowPane(X,3.664,e,0,w*.178,1.036,rand()<.15);
      for(const s of [-1,1])windowPane(k*b,1.61,s*e*.49,k*PI*.5,.859,1.133,rand()<.12);
    }
    if(g>1.3||sink)windowPane(0,h+.337,e,0,.637,.646,id===0||rand()<.22);
    piece(coated,trim,doorX,1.154,e+.055,.978,2.139,.104);
    piece(coated,id%2?0x483a30:0x214249,doorX,1.128,e+.124,.819,2.016,.093);
    piece(pane,0x436471,doorX,1.758,e+.185,.563,.447,.041);
    piece(tin,0xb18a4d,doorX+.27,1.147,e+.204,.098,.098,.08,0,0,0,ball);
    piece(dark,0x646569,doorX,.095,e+.41,1.329,.219,.717);
    if(detail){
      piece(tin,roof,doorX,2.315,e+.406,1.417,.117,.891,.0,.181);
      for(let k of [-1,1])piece(coated,trim,doorX+k*.574,2.102,e+.277,.086,.564,.088,0,.85);
    }
  }
  if(settlement){
    house(-2.828,-5.623,4.104,4.018,3.376,.093,0,1,true);
    house(1.429,-6.99,3.462,3.864,3.782,-.105,1,1,true);
    house(-3.023,-11.046,4.103,4.396,4.062,.129,5);
    house(-11.663,-2.672,3.756,4.054,3.841,-.235,4);
    house(-16.881,-3.417,3.866,4.163,3.472,.121,2);
    house(-1.28,-15.006,4.35,3.42,3.604,-.097,4,0);
    house(-3.316,-19.102,3.593,4.31,4.136,.119,7,0);
    for(let j=0;j<4;j++)for(let i=0;i<5;i++){
      const x=-12.36-i*4.974+(rand()-.5)*.81,z=-8.88-j*5.829+(rand()-.5)*1.48;
      house(x,z,3.52+.776*rand(),3.4+1.041*rand(),2.41+1.56*rand(),rand()*.49-.23,2+j*5+i,0);
    }
    for(let i=0;i<5;i++)house(i===1?-31.67:-.91-i*5.087,-23.53-.72*rand(),3.811,4.22,2.41+1.836*rand(),rand()*.55-.28,3+i,0);
    house(-7.288,5.896,4.905,4.237,3.466,-.34,6);
    house(-11.849,3.412,3.486,4.802,3.141,.138,3);
    house(-15.965,2.118,3.639,4.614,3.761,.323,7);
  }
  // A road running down to the quay, overhead lines, foundation shadows,
  // red and white navigation lamp, low fence and stacks of fish crates.
  const quay=group(town);
  if(dock){
    box(quay,dark,0x44464b,.529,-.611,-9.72,5.363,1.281,5.45,0,-.183);
    for(let i=0;i<20;i++){
      const z=9.81-1.566*i,x=edge(z);
      box(quay,waterfront,0x57595b,x-.325,-.624,z,.81,1.411,1.657,-.022,.19);
      box(quay,waterfront,0x939285,x-.331,.12,z,.852,.145,1.592,0,.197);
      if(i%2===0){
        inst(quay,cylinder,tin,charcoal,x-.301,.356,z,.234,.452,.234);
        inst(quay,cylinder,tin,0x896843,x-.301,.559,z,.329,.081,.329);
        inst(quay,torus,dark,0x1b2326,x+.163,-.151,z,.784,.814,.819,0,1.777);
      }
    }
  }
  if(settlement){
    for(const [a,b,x,z,n] of [[-5.62,-1.34,.0,-2.671,15],[-4.37,-2.51,0,3.54,8],[5.124,6.382,0,4.745,5]]){
      for(let i=0;i<n;i++)box(land,coated,0x9b9481,mix(a,b,i/(n-1)),.363,z,.167,.676+.135*rand(),.073,0,.04,.05*rand());
      for(const y of [.193,.556])box(land,coated,0x777566,(a+b)*.5,y,z-.062,b-a+.17,.072,.062);
    }
    for(const [x,z,height] of [[-5.67,-2.311,6.871],[2.789,-6.037,6.463],[-7.514,-16.11,7.777]]){
      inst(land,cylinder,coated,0x594d44,x,height*.5,z,.121,height,.123);
      box(land,coated,0x433d38,x,height-.238,z,1.244,.086,.093);
      for(const k of [-1,0,1])inst(land,cylinder,tin,0x888e87,x+.451*k,height-.107,z,.075,.161,.075);
    }
    for(let k=0;k<2;k++){
      const s=(k-.5)*.903;
      wire(land,0x222425,[[-5.67+s,6.815,-2.311],[-1+s,6.102-k*.121,-4.261],[2.789+s,6.422,-6.037]],.016);
      wire(land,0x2c3039,[[2.789+s,6.422,-6.037],[-2.2+s,5.839,-11.21],[-7.514+s,7.677,-16.11]],.019);
    }
  }
  let lampLight;
  if((settlement||dock)&&opts.ground!==false){
    const lamp=group(coast,4.376,0,-1.628);
    inst(lamp,cylinder,tin,0x2f4046,0,1.974,0,.092,3.954,.092);
    inst(lamp,cylinder,tin,0x6a483d,0,.344,0,.179,.672,.179);
    wire(lamp,0x2b3338,[[0,3.873,0],[-.046,4.232,0],[-.308,4.406,0],[-.617,4.27,0]],.069,9);
    inst(lamp,ball,tin,0x982e22,-.62,4.169,0,.58,.297,.576);
    inst(lamp,ball,lit,C(0xffcf82).multiplyScalar(3.88),-.619,4.076,0,.349,.221,.329);
    lampLight=add(lamp,new T.PointLight(0xffad59,3.6,6),-.622,3.916,.011);
    for(const [x,z,s] of [[2.771,-4.234,2],[3.484,-4.122,1],[4.935,3.653,1],[-3.136,3.479,2],[1.672,-11.607,2]]){
      contact(quay,x,.028,z,.891,.813);
      for(let n=0;n<s;n++){
        const y=.172+.347*n,col=n?0x7e452b:0x315e63;
        box(quay,dark,0x292d2d,x,y,z,.537,.294,.427);
        for(const k of [-1,1])for(let j=0;j<3;j++){
          box(quay,coated,col,x,y-.114+.111*j,z+k*.221,.594,.095,.044);
          box(quay,coated,col,x+k*.274,y-.114+.111*j,z,.037,.095,.474);
        }
      }
    }
  }
  // A hooked headland faces the later toe of the basalt field. Painted
  // white and red sector beacon gives the viewer a fixed harbour mouth.
  const head=u=>[mix(-6,21.5,u),-23.9+10.98*pow(u,2.77)+.476*sin(u*8.01)];
  const scarp=mat(0xffffff,.78,.073,{map:crustGrain,bumpMap:crustGrain,bumpScale:.131});
  if(dock){
    const prom=grid(coast,'North arm',scarp,172,46,(u,v)=>{
      const [x,z]=head(u),d=(.5-v)*2,n=fb(21*u,5*v);
      const a=pow(S(.0,.27,1-u),.48)*.82+.18;
      const h=(.46+.47*n+.52*S(.85,.21,u))*(1-pow(abs(d),4))-.86*pow(abs(d),4);
      return [x-d*u*1.78,h,z+d*a*(3.74+1.66*n),C(0x333333).lerp(C(0x7d7a60),.77*n),u*9,v*2];
    });
    if(opts.beacon!==false){
      const point=group(coast,20.18,0,-13.934);
      inst(point,cylinder,dark,0x535055,0,.148,0,1.416,1.672,1.416);
      for(let j=0;j<4;j++)inst(point,cylinder,coated,j%2?0xa82e26:0xe9e5d3,0,1.22+j*.584,0,.91-j*.092,.585,.91-j*.092);
      inst(point,cylinder,tin,charcoal,0,3.376,0,1.185,.21,1.185);
      inst(point,cylinder,lit,C(0xffc57c).multiplyScalar(3.35),0,3.712,0,.544,.636,.544);
      inst(point,ball,coated,0x992926,0,4.031,0,.862,.398,.862);
      for(const k of [-1,1])bar(point,tin,charcoal,V(k*.32,3.312,.11),V(k*.32,4,.11),.066);
    }
    for(let i=0;i<491;i++){
      const u=rand(),[xx,zz]=head(u),d=(rand()<.52?-1:1)*(.35+rand()*.65);
      const x=xx-d*u*1.52,z=zz+d*(2.45+1.47*rand())*S(1.11,.76,u);
      const size=.364+rand()*1.534;
      inst(coast,basaltStone[i%5],wetStone,[0x39464d,0x485058,0x222e39][i%3],x,.135+rand()*.38-.179*abs(d),z,size,size*.723,size*.807,rand(),i,.124);
    }
  }
  // The bank is low enough to see the luggers riding in the lee.
  const jettyZ=x=>1.775-.226*min(18.9,max(0,x));
  // The finest spacing covers the harbour. Progressively longer cells
  // offshore only carry frequencies they can resolve. The repeating
  // capillary-wave map is in metres across all of the water.
  function makeOcean(){
    const ripples=texture(512,512,(u,v,i)=>{
      const wave=noise(6*u,6*v,6),warp=.039*wave+.013*noise(17*u,17*v,17);
      const a=noise(u*51,(v+warp)*51,51);
      const b=noise((u+warp)*103,(v-warp*.3)*103,103);
      const h=.21*wave+.39*a+.23*b+.17*hash(i,41);
      const l=156+95*h;
      return [l,l,l,255];
    });
    const seaMat=mat(0xffffff,.491,.054,{map:ripples,bumpMap:ripples,bumpScale:.018,envMapIntensity:.31});
    const open=opts.openWater??(!dock&&!onMap&&!needWall&&!composite);
    const seaSetup=[];
    function axis(n,lo,hi,mid,step,tail){
      const d=max(0,lo-n,n-hi);
      return (n-mid)*step+(n<lo?-1:1)*.149*(pow(1.227,d)-1-.198*d)*tail;
    }
    function swash(x,z){
      const ax=min(17.436,max(4.693,x)),dz=z-jettyZ(ax);
      return Math.hypot((x-ax)*1.44,dz)+.222*cos(3.57*x-.59*z)+.154*sin(4.12*z+2.27*x);
    }
    const sea=grid(coast,'Harbour',seaMat,236,231,(u,v,i,j)=>{
      const xx=k=>axis(k,34,202,72,.229,1.71);
      const zz=k=>-axis(k,34,197,97,.243,1.92);
      const x=xx(i),z=zz(j);
      const spacing=max(xx(i+1)-xx(i-1),zz(j-1)-zz(j+1))*.5;
      const detail=1-S(.246,.755,spacing);
      const broad=1-S(.47,2.4,spacing);
      const swell=1-S(1.62,5.6,spacing);
      const d=z-jettyZ(x),outside=open?1:S(1.87,4.27,d)*S(3.67,7.44,x);
      const cove=1-S(-20,-11,z);
      const h=fb(x*.476,z*.858);
      const sw=open?8:swash(x,z)+.39*S(-.16,-2.16,d);
      const haze=S(40,129,Math.hypot(x-5,z));
      const bend=(fb(.31*x+3.1,.287*z+18)-.5);
      const drift=(fb(.284*x-12,.52*z+4)-.5);
      const shift=.194*sin(x*.85+z*.272)+1.88*bend+.76*drift+.41*(h-.52);
      const a1=(d+shift)*1.354-.327*x,a2=2.21*shift+.774*x+z*2.173;
      const a3=2.67*x-3.171*z+.643*drift,a4=-.366*x+.691*z+1.87*bend;
      const a5=3.639*x+1.961*z+.931*shift;
      const waterHue=opts.waterColor??((type==='sea'||type==='waves')?opts.color:null);
      const c=C(waterHue??0x0c324a).lerp(C(0x255e71),waterHue?.179:.685-.512*outside-.126*cove)
       .lerp(C(0x457277),.22*S(-2.817,1.71,sw-2.218)*broad)
       .lerp(C(0x3e6081),.29*(1-broad)).lerp(C(0x487299),.77*haze);
      const foam=open?0:S(1.524,2.351,sw)*S(4.786,2.52,sw)*S(4.6,7.324,x)*S(-.148,1.424,d);
      const sheen=S(7.929,4.8,x)*S(-4.84,1.6,z)*S(5.4,1.73,z);
      const beach=open?0:S(9.94,12.41,z)*S(2.89,1.047,abs(z-(14.53+sin(.42*x)*1.47-.133*x)))*S(8.1,4.61,x);
      const channel=open?0:S(7.2,5.7,x)*S(-15,-6,z)*S(8.44,4.11,z);
      seaSetup.push([sin(a1),cos(a1),sin(a2),cos(a2),sin(a3),cos(a3),sin(a4),cos(a4),sin(a5),cos(a5),
        detail,broad,swell,outside,c.r,c.g,c.b,h,foam,sheen,beach,channel]);
      return [x,-.486,z,c,x*.0641+z*.0163,z*.1443-x*.015];
    });
    sea.castShadow=false;sea.frustumCulled=false;
    const water=sea.geometry.attributes;
    // The world-space falloff is below the distant cliffs. It removes
    // the hard edge of the far plane without bleaching the sea.
    const oceanTint=new T.BufferAttribute(new Float32Array(water.position.count*4),4);
    for(let i=0;i<water.position.count;i++){
      const x=water.position.getX(i),z=water.position.getZ(i);
      const alpha=1-S(63,157,Math.hypot(x-4,z));
      oceanTint.setXYZW(i,.067,.187,.241,alpha);
    }
    sea.geometry.setAttribute('color',oceanTint);
    seaMat.transparent=true;seaMat.depthWrite=true;seaMat.side=T.FrontSide;
    seaMat.fog=false;sea.renderOrder=-12;
    // Match the triangular interpolation of the displaced water surface.
    function seaY(x,z){
      const u=x/.229+72,v=97-z/.243,i=floor(u),j=floor(v),f=u-i,g=v-j,k=i+j*237,h=water.position;
      if(f+g<1)return h.getY(k)*(1-f-g)+f*h.getY(k+1)+g*h.getY(k+237);
      return h.getY(k+238)*(f+g-1)+(1-f)*h.getY(k+237)+(1-g)*h.getY(k+1);
    }
    // Narrow, translucent strands curl around the head of the breakwater.
    // Empty cells between the air bubbles reveal the water underneath.
    function foamLace(samples=246,rows=16){
      const tex=texture(1024,176,(u,v,i)=>{
        const h=fb(24*u,4*v),k=fb(119*u,11*v);
        const pool=gap(134*u+.79*h,7.8*v+.391*k);
        const cell=1-S(.027,.164,pool);
        const w=abs(v-.446-.27*(h-.467)-.139*(k-.5));
        const spray=1-S(.021,.359,w+.181*(.468-k));
        const streak=1-S(.004,.043,w);
        const d=(.178+.822*S(.277,.601,h))*(.63+.37*hash(i,8));
        return [220,244,249,255*sat((.75*streak+.83*spray*cell+.086*spray)*d)];
      },false);
      const m=new T.MeshBasicMaterial({map:tex,color:0xd9f4f4,transparent:true,opacity:.83,depthWrite:false});
      const lace=grid(coast,'Surf lace',m,samples,rows,(u,v)=>[u,0,v,C(0xffffff)]);
      lace.castShadow=lace.receiveShadow=lace.frustumCulled=false;lace.renderOrder=-5;
      const pos=lace.geometry.attributes.position,uv=lace.geometry.attributes.uv;
      const points=[];
      for(let i=0;i<pos.count;i++){
        const u=uv.getX(i),v=uv.getY(i),a=max(0,u-.796)*7.833;
        const x=6.294+14.009*min(u,.796),z=jettyZ(x);
        const r=2.581+.193*sin(4.14*x)+.27*(noise(37*u,7)-.5);
        points.push([u,v,x,z,r,cos(a),sin(a),noise(u*21,v*3)]);
      }
      return function breakFoam(time,storm,bank){
        lace.visible=bank;lace.material.opacity=sat((.599+.327*storm)*(opts.foam??1));
        for(let i=0;i<points.length;i++){
          const [u,v,bx,bz,r,ca,sa,g]=points[i],p=2.46*time+u*26.7;
          const roll=.212*sin(p)+.134*cos(1.71*p+4.3*g);
          const width=.878+.341*sin(p)*storm+.53*g;
          const q=r+roll+(v-.422)*width;
          const x=bx+sa*(.63*q+.227)+.093*sin(1.683*time+29.46*u);
          const z=bz+ca*q;
          pos.setXYZ(i,x,seaY(x,z)+.021+.025*storm*g,z);
        }
        pos.needsUpdate=true;
      };
    }
    const breakFoam=foamLace();
    function hullShadows(){
      const a=water.position.array,c=water.color.array;
      for(const {p} of boats){
        const x=p.position.x,z=p.position.z,ca=cos(p.rotation.y),sa=sin(p.rotation.y);
        const s=p.scale.x,xi=floor(x/.229+72),zi=floor(97-z/.243);
        for(let row=zi-19;row<=zi+19;row++)for(let col=xi-19;col<=xi+19;col++){
          if(row<0||row>=232||col<0||col>=237)continue;
          const i=row*237+col;
          const dx=(a[i*3]-x)/s,dz=(a[i*3+2]-z)/s;
          const across=dx*ca-dz*sa,along=(dx*sa+dz*ca)/2.917;
          const shade=1-.734*S(1.76,.829,along*along+pow(across/(1.087-.221*along),2));
          c[i*4]*=shade;c[i*4+1]*=shade;c[i*4+2]*=shade;
        }
      }
    }
    const spray=group(coast);
    const scatter=new T.InstancedMesh(new T.SphereGeometry(.5,6,4),new T.MeshBasicMaterial({color:0xb8dbe2,transparent:true,opacity:.714,depthWrite:false}),371);
    scatter.frustumCulled=false;spray.add(scatter);
    const splash=[];
    for(let i=0;i<371;i++){
      const p=(i%5),x=6.143+p*2.74+1.61*(hash(i,6)-.5);
      splash.push([x,jettyZ(x)+2.826+.47*hash(i,31),p,.17+.74*hash(i,21),hash(i,41),hash(i,3)-.5]);
    }
    function waves(time,storm,glow,bank){
      const a1=time*2.619,a2=3.62*time,a3=time*4.923,a4=1.542*time,a5=5.267*time;
      const s1=sin(a1),c1=cos(a1),s2=sin(a2),c2=cos(a2),s3=sin(a3),c3=cos(a3);
      const s4=sin(a4),c4=cos(a4),s5=sin(a5),c5=cos(a5);
      const h=water.position.array,k=water.color.array;
      ripples.offset.set(-.00872*time,.03457*time);
      for(let i=0;i<seaSetup.length;i++){
        const n=seaSetup[i],j=i*3,r=i*4;
        const a=(n[0]*c1+n[1]*s1)*n[11],b=(n[2]*c2+n[3]*s2)*n[10];
        const c=(n[4]*c3-n[5]*s3)*n[10],d=(n[6]*c4+n[7]*s4)*n[12],e=(n[8]*c5+n[9]*s5)*n[10];
        const rough=storm*n[13],grit=(n[17]-.5)*n[10];
        const crest=max(0,a*.761+.24*b+.279*d+.094*e);
        const flash=.212+.43*S(-.433,.67,a+b*.37+c*.34)+.18*e+.34*grit;
        const brine=n[18]*bank*(.113+.471*storm)*flash+.163*n[20]*flash;
        const white=sat((opts.foam??1)*(rough*S(.782,1.217,crest)*(.389+.526*n[17]+.16*c)+brine));
        const glint=glow*n[19]*max(0,.27+.1*b+.08*c+.21*a);
        h[j+1]=-.437+.008*b+.003*c+.008*a+.002*e+.026*d+
          rough*(.319*a+.072*b+.018*c+.196*d+.517*crest*crest);
        const shade=(.927+.037*a+.019*b+.011*c+.034*d+.15*grit)*(1-.134*rough-.187*n[21]);
        k[r]=n[14]*shade+.684*white+glint*2.594;
        k[r+1]=n[15]*shade+.864*white+.421*glint;
        k[r+2]=n[16]*shade+.893*white+.086*glint;
      }
      hullShadows();
      water.position.needsUpdate=water.color.needsUpdate=true;
      sea.geometry.computeVertexNormals();
      spray.visible=!open&&storm>.291&&(opts.foam??1)>0;
      for(let i=0;i<splash.length;i++){
        const [x,z,p,h,v,j]=splash[i],phase=time*(.468+.024*p)-.127*p-.199*v;
        const b=phase-floor(phase),lift=4*b*(1-b);
        const height=lift*(.773+1.814*h)*storm-.613;
        const size=(.011+.049*v*v)*(1-.34*lift);
        tmp.position.set(x+j*1.49*b-.336*b,height,z+.93*j-.671*b);
        tmp.rotation.set(-.35,j,.225*j);tmp.scale.set(size,size*(1.1+1.85*h),size);
        tmp.updateMatrix();scatter.setMatrixAt(i,tmp.matrix);
      }
      scatter.instanceMatrix.needsUpdate=true;
    }
    return {material:seaMat,waves,breakFoam,spray,seaY};
  }
  const ocean=seaOn?makeOcean():null,seaMat=ocean?.material,spray=ocean?.spray;
  // Hull sections narrow at the bow and open into gunwales with rub rails.
  const heroIndex=Math.max(0,Math.min(hullCount-1,limit(opts.hero??(type==='boat'?0:3),4)));
  const boats=[];
  function trawler(x,z,az,s,col){
    const hero=boats.length===heroIndex;
    const p=group(coast,x,-.407,z);p.scale.setScalar(s);p.rotation.y=az;
    boats.push({p,x,z,az,i:boats.length});
    const hull=mat(0xffffff,.382,.16,{map:grain});
    const profile=new T.CatmullRomCurve3([
      V(.43,-.386,0),V(.958,.087,0),V(1,.206,0),V(1.038,.617,0),
      V(1.049,.672,0),V(1.069,.732,0),V(1.056,.826,0),V(.961,.824,0)
    ]);
    grid(p,'Trawler hull',hull,78,28,(u,v,i,j)=>{
      const a=TAU*u,t=cos(a),{x:width,y}=profile.getPoint(v);
      const c=[0x302a2a,0x612f27,col,col,0xdedacc,0x202d36,0x18272e,0xe3dac4][Math.round(7*v)];
      const rust=S(.457,.741,fb(72*u,2.1*v))*S(.69,.26,v);
      const color=C(c).lerp(C(0x653724),.472*rust).multiplyScalar(.69+.31*S(.16,.47,v));
      return [width*sin(a)*(1-.252*t),y+.32*pow(max(0,t),4),2.884*t,color,u*2,v];
    });
    inst(p,ball,dark,0x695b47,0,.739,0,1.931,.201,5.512);
    box(p,coated,0xe2ddd1,0,1.256,.349,1.552,.874,1.824);
    for(const k of [-1,1]){
      box(p,pane,0x243b4c,k*.372,1.409,1.272,.446,.223,.041);
      box(p,coated,col,k*.777,1.127,.37,.036,.082,1.737);
      inst(p,cylinder,pane,0x233141,k*.789,1.427,.873,.277,.063,.277,0,0,PI*.5);
      inst(p,torus,tin,0x826b4b,k*.823,1.427,.873,.299,.299,.291,0,PI*.5);
    }
    box(p,tin,col,0,1.724,.36,1.667,.103,1.926);
    box(p,coated,cream,0,2.09,.554,1.256,.671,1.226);
    box(p,coated,0xf4f1de,0,2.446,.538,1.446,.131,1.433);
    for(let k=-1;k<=1;k++){
      box(p,pane,0x15344a,k*.395,2.139,1.174,.338,.373,.052);
      for(const d of [-1,1])box(p,pane,0x203341,d*.643,2.132,.535+k*.392,.048,.367,.328);
    }
    for(const d of [-1,1])for(const zz of [-1.23,.14,1.286]){
      inst(p,torus,dark,0x222532,d*(1.022-.09*abs(zz)),.516,zz,.462,.557,.439,0,1.571);
    }
    bar(p,tin,0xa69777,V(0,1.84,.5),V(0,4.391,.321),.094);
    bar(p,tin,0x433d2f,V(-.728,3.589,.332),V(.728,3.589,.332),.071);
    for(const k of [-1,1])bar(p,coated,0x343b3c,V(0,4.081,.363),V(k*.792,.92,hero?-.671:-1.46),.023);
    bar(p,tin,0xa18b69,V(.561,.841,-1.114),V(.732,2.321,-.698),.059);
    inst(p,ball,lit,C(0xffc474).multiplyScalar(3),0,4.416,.32,.115,.141,.113);
    inst(p,ball,coated,0x457168,hero?.344:0,1.034,-1.448,hero?.976:1.536,.574,1.279);
    for(let i=0;i<5;i++)inst(p,torus,coated,0x817457,hero?.344:0,1.011,-1.91+.2*i,hero?.949:1.51,.659,.298);
  }
  const moorings=[
    [6.071,-9.957,-.951,.931,0xa43e31],[8.617,-14.761,1.051,1.15,0x276078],
    [3.636,-15.41,.349,.813,0x43705c],[8.669,-1.592,1.762,1.048,0xa88142],
    [13.906,-12.732,.723,.829,0x244158]
  ];
  for(let i=0;i<hullCount;i++){
    const [x,z,a,s,col]=moorings[i],solo=type==='boat'&&!onMap;
    const loc=opts.moorings?.[i];
    trawler(loc?.[0]??(solo?i*3.79:x),loc?.[1]??(solo?i*4.366:z),loc?.[2]??opts.heading??a,
      loc?.[3]??(solo?1:s),opts.colors?.[i]??opts.color??col);
    boats[i].p.name='Trawler '+(i+1);
  }
  // Cabin hardware, wire stays, quarter rail and a cork line on the nets.
  for(const {p,i} of boats){
    for(const k of [-1,1]){
      bar(p,coated,cream,V(k*.79,.94,.327),V(k*.79,1.279,.327),.043);
      bar(p,tin,0x646866,V(k*.903,1.183,-1.816),V(k*.848,1.194,.557),.037);
      for(let j=0;j<6;j++){
        const d=.082+.023*hash(i,j);
        inst(p,ball,coated,(i+j)%3===0?0x9c5e28:0xbbbaa6,k*.561,.984+.064*sin(2*j),-1.866+.203*j,d,d,d);
      }
    }
    const a=hash(919,i);
    box(p,tin,0x3c4748,-.522,2.669,.67,.193,.36+a*.33,.235);
    bar(p,tin,0x607079,V(.34,2.39,.86),V(.42,3.04+a*.61,.86),.049);
    box(p,pane,0x24333e,.027,2.108,-.07,1.042,.351,.041);
    for(const k of [-1,1]){
      box(p,tin,0x283740,k*.44,2.114,1.211,.288,.013,.024,0,0,k*.73);
      bar(p,tin,0x71706b,V(k*.057,3.216,.38),V(k*.49,2.384,1.233),.015);
    }
    if(i===heroIndex||i===0){
      const db=0x5c3326;
      box(p,coated,db,i===heroIndex?.458:-.52,1.083,-.998,.57,.45,.69);
      for(let k=0;k<4;k++)box(p,tin,0x587574,i===heroIndex?.451:-.51,1.11+k*.084,-1.335,.563,.052,.04);
    }
    // A soft patch under the waterline anchors each hull in the troughs.
    contact(p,0,.112,0,2.72,6.43);
  }
  // A seated grip stays fixed to the port rail as the entire deck rolls.
  function fishingDeck(p,coat=0xf2a420,cap=0xae3f24){
    const deck=group(p);
    const skin=opts.skin??0xbc7652,beard=0x472d28,rubber=0x282e37,oil=C(coat).multiplyScalar(.669);
    const bead=(parent,m,c,...a)=>inst(parent,ball,m,c,...a);
    const rod=(c,a,b,w,m=coated)=>bar(deck,m,c,V(...a),V(...b),w);
    if(opts.deck!==false){
      for(let i=lone?-1:0;i<(lone?6:4);i++)box(deck,dark,0x76513a,-.786+.171*i,.785,-1.34,.161,.097,lone?1.724:1.179);
      if(lone)for(const z of [-1.992,-.714])box(deck,dark,0x4d392f,-.436,.683,z,1.349,.109,.177);
    }
    if(opts.rail!==false)for(const z of [-1.992,-.714])rod(0x838579,[-.887,.688,z],[-.887,1.746,z],.05,tin);
    if(opts.rail!==false)rod(0x8e908f,[-.887,1.742,-1.994],[-.887,1.742,-.695],.058,tin);
    // Each garment is a continuous series of measured elliptical sections.
    // The asymmetric trouser outlines shift the weight onto the aft leg.
    function garment(name,sections,c,yaw=0){
      const cloth=mat(c,.693,.018,{map:grain});
      const rings=sections.length-1;
      return grid(deck,name,cloth,18,3*rings,(u,v)=>{
        const id=min(rings-1,floor(v*rings)),f=v*rings-id;
        const a=sections[id],b=sections[id+1],at=k=>mix(a[k],b[k],f);
        const angle=TAU*u,fold=1+.016*sin(5*angle+v*3)+.015*sin(7*angle-17*v);
        const x=at(3)*sin(angle)*fold,z=at(4)*cos(angle)*fold;
        const tint=(.724+.247*S(0,.27,v)+.031*sin(9*angle+21*v))*(.924+.071*hash(id,29));
        return [at(0)+x*cos(yaw)+z*sin(yaw),at(1),at(2)-x*sin(yaw)+z*cos(yaw),C(0xffffff).multiplyScalar(tint)];
      });
    }
    const sole=.8335;
    for(const side of [-1,1]){
      const x=-.493+.064*side,z=-1.349+.167*side;
      const yaw=-.837+.31*side,lean=side===1?.121:.058;
      const sx=x+.048*sin(yaw),sz=z+.048*cos(yaw),hip=-1.351+.103*side;
      const ankle=x+.047,knee=x-lean;
      box(deck,dark,0x151b20,sx,sole+.022,sz,.122,.044,.271,0,yaw);
      box(deck,dark,rubber,sx,sole+.064,sz,.12,.064,.256,0,yaw);
      bead(deck,dark,rubber,sx+.032*sin(yaw),sole+.093,sz+.032*cos(yaw),.123,.067,.201,0,yaw);
      contact(deck,sx,sole+.002,sz,.207,.359,yaw);
      garment('Boot',[
        [x,sole+.055,z,.058,.074],[x,1.008,z,.062,.072],
        [ankle,1.136,z-.014,.071,.074],[ankle,1.197,z-.013,.082,.08]
      ],rubber,yaw);
      rod(oil,[ankle,1.175,z-.015],[ankle,1.193,z-.014],.155);
      garment('Folded trousers',[
        [ankle,1.146,z-.013,.067,.071],[ankle,1.196,z-.013,.082,.076],
        [x,1.231,z,.075,.069],[knee,1.283,z+.018,.09,.081],
        [knee+.004,1.308,z+.026,.079,.087],[knee,1.327,z+.032,.087,.089],
        [x-.021,1.499,hip,.095,.102],[x+.013,1.633,hip,.105,.126],
        [x+.019,1.735,hip,.108,.119]
      ],opts.trousers??0x304350,-.813);
    }
    const chest=[
      [-.483,1.576,-1.343,.206,.151],[-.483,1.6,-1.343,.214,.166],
      [-.49,1.635,-1.343,.203,.166],[-.49,1.699,-1.343,.193,.153],
      [-.504,1.759,-1.338,.183,.143],[-.51,1.78,-1.338,.19,.147],
      [-.523,1.804,-1.338,.183,.141],[-.541,1.93,-1.336,.203,.139],
      [-.548,2.025,-1.336,.212,.133],[-.555,2.087,-1.335,.209,.118],
      [-.567,2.139,-1.334,.171,.108],[-.576,2.164,-1.331,.094,.084],
      [-.576,2.172,-1.331,.022,.021]
    ];
    garment('Oilskin coat',chest,coat,-1.102);
    garment('Turned collar',[
      [-.556,2.129,-1.351,.128,.114],[-.579,2.166,-1.338,.149,.124],
      [-.581,2.206,-1.327,.128,.107],[-.582,2.224,-1.327,.115,.092]
    ],oil,-1.102);
    for(let i=1;i<chest.length-2;i++){
      const seam=j=>[chest[j][0]-.906*chest[j][4],chest[j][1],chest[j][2]+.462*chest[j][4]];
      rod(0xbe7612,seam(i),seam(i+1),.012);
    }
    for(const side of [-1,1]){
      box(deck,coated,oil,-.647+side*.046,1.751,-1.275+side*.091,.108,.038,.023,0,-1.102);
    }
    // Bent, weighted arms, reflective cuff tape and gloved fingers
    // around the rail. The far arm rests on its aft section.
    for(const [shoulder,elbow,hand] of [
      [[-.451,2.088,-1.182],[-.558,1.834,-.937],[-.887,1.748,-1.01]],
      [[-.61,2.088,-1.529],[-.814,1.837,-1.766],[-.883,1.753,-1.684]]
    ]){
      bead(deck,coated,coat,...shoulder,.173,.187,.171);
      rod(coat,shoulder,elbow,.153);
      bead(deck,coated,oil,...elbow,.152,.143,.151);
      const section=v=>elbow.map((k,j)=>mix(k,hand[j],v));
      rod(coat,elbow,section(.825),.143);
      rod(0xdac997,section(.468),section(.624),.149);
      rod(rubber,section(.826),hand,.098);
      bead(deck,dark,rubber,...hand,.13,.099,.125);
      for(let j=0;j<4;j++)bead(deck,coated,0x374454,hand[0]-.054,hand[1]-.018,hand[2]+.031*j-.045,.053,.107,.026);
    }


    bead(deck,coated,skin,-.599,2.224,-1.322,.151,.221,.162);
    const face=group(deck,-.602,2.263,-1.313);
    face.scale.set(.672,.638,.674);
    bead(face,coated,skin,0,.188,0,.302,.366,.321);
    bead(face,coated,beard,0,.093,.028,.273,.195,.305);
    bead(face,coated,skin,0,.156,.085,.244,.191,.179);
    bead(face,coated,C(skin).lerp(C(0xa04336),.12),0,.153,.177,.066,.094,.084,.269);
    bead(face,coated,skin,0,.184,.149,.046,.103,.057,.168);
    bead(face,coated,beard,0,.112,.156,.131,.035,.041);
    bead(face,dark,0x5d352c,0,.087,.157,.088,.017,.024);
    for(const k of [-1,1]){
      bead(face,coated,skin,k*.149,.176,0,.065,.089,.057);
      bead(face,coated,C(skin).multiplyScalar(.64),k*.157,.181,.019,.041,.067,.043);
      bead(face,coated,C(skin).multiplyScalar(.773),k*.064,.197,.142,.082,.054,.041);
      bead(face,coated,0xe5ccae,k*.063,.196,.146,.069,.037,.036);
      bead(face,coated,C(skin).multiplyScalar(1.034),k*.088,.152,.113,.092,.057,.076);
      bead(face,pane,0x322c25,k*.06,.199,.163,.034,.036,.023);
      bead(face,lit,0xeedcd2,k*.06+.006,.203,.172,.009,.009,.008);
      bead(face,dark,beard,k*.064,.231,.151,.093,.023,.032,0,0,k*.119);
    }
    bead(face,coated,cap,.006,.343,-.024,.355,.252,.353,-.068);
    inst(face,cylinder,coated,C(cap).multiplyScalar(.849),0,.295,-.001,.366,.081,.367,-.046);
    for(let i=0;i<21;i++){
      const a=i/21*TAU;
      bead(face,coated,i%2?cap:C(cap).multiplyScalar(1.13),.181*sin(a),.298,.181*cos(a),.018,.081,.018);
    }
    bead(face,coated,cap,.015,.466,-.049,.101,.063,.098);
    return function watch(clock,time,late,look){
      deck.visible=late;
      face.rotation.set(.047+.084*cos(2.897*time)-.08*S(38.1,39.53,clock),
        (look==null?-.378-1.144*S(37.671,39.31,clock)+.258*S(39.578,40.5,clock):look)+.056*sin(1.81*time),
        -.067+.052*sin(2.18*time),'YXZ');
    };
  }
  const deckParent=lone?group(coast,.51,-.8335,1.35):boats[heroIndex]?.p;
  const watchHarbour=(lone||(opts.fisherman&&deckParent))?fishingDeck(deckParent,opts.coat,opts.cap):null;
  // The bow wave and white seam aft travel with the ochre trawler.
  const wake=hullCount?group(coast):null;
  const trail=mat(0xc3e5e2,.387,.11,{transparent:true,opacity:.612,depthWrite:false});
  if(wake){
    for(let i=0;i<432;i++){
      const v=hash(i,938),k=i%2?1:-1,r=hash(i,33),b=hash(i,61);
      const ledge=i%4===0;
      const x=ledge?1.13-.734*v*v:1.074+.899*v+.47*r;
      const z=ledge?.423+2.331*v:-1.773-v*4.74;
      inst(wake,ball,trail,0xffffff,k*(x+.088*b),.011+.052*r,z,.041+.116*r,.036+.052*r,.075+.231*b,0,(ledge?-.497:-.318)*k);
    }
  }
  // A collapsed saddle at the eastern rim feeds two broken channels.
  // Rills and strata displace the geometry, including the silhouette.
  const summit=V(-5.541,14.23,-40.2);
  const cinder=mat(0xffffff,.897,0,{map:crustGrain,bumpMap:crustGrain,bumpScale:.137});
  const volcanic=(a,t)=>{
    const su=sin(a),cv=cos(a),seam=fb(10*su+t,10*cv-.7*t);
    const rim=(sin(a*4-.48*t)+.64*cos(a*9+t))*(.44+.56*S(0,.39,t));
    const scarf=fb(5.8*su+t,4*cv+.91*t);
    const lip=S(.61,.96,su)*S(.3,.96,cv+.5);
    const r=(2.54+.53*rim+.43*seam+t*(14.98+5.88*seam+6*t+1.91*rim))*(1-.46*max(0,su)*max(0,cv)*2);
    const x=summit.x+r*su-2.67*t,z=summit.z+r*cv;
    const structure=fb(.53*x,.79*z)+.27*fb(2.4*x,2.1*z);
    const h=(14.24-1.42*lip+1.22*(scarf-.5))*pow(max(0,1-t),1.46)+(1.11+.62*S(.034,.32,t))*(structure-.53)+.49*rim-2.11*t;
    const sediment=S(.58,.78,fb(1.84*su+7,.6*cv+10*t)*.88+.114*sin(h*5.2));
    const c=C(opts.rockColor??0x1e1d23).lerp(C(0x775243),.61*structure+.19*scarf).lerp(C(0x242a34),.75*sediment).multiplyScalar(.85+.32*(seam-.5));
    return [x,h,z,c];
  };
  if(coneOn){
    grid(town,'Eroded cone',cinder,296,106,(u,v)=>[...volcanic(TAU*u,1-v),u*13,v*6]);
    grid(town,'Vent',cinder,96,12,(u,v)=>{
      const [x,y,z,c]=volcanic(u*TAU,0);
      return [mix(x,summit.x,v),y-v*3.1,mix(z,summit.z,v),c.multiplyScalar(1-.8*v),u*3,v];
    });
  }
  const hotLight=wantsFlow?add(scene,new T.PointLight(0xff5115,28,12),.2,1.71,2.77):null;
  const reflected=wantsFlow?add(scene,new T.PointLight(0xff5d19,39,13),-1.42,2.29,-1.89):null;
  const surgeLight=wantsFlow?add(scene,new T.PointLight(0xff4311,96,16),-5.01,4.21,-8.07):null;
  const molten=new T.MeshBasicMaterial({color:C(0xfe7321).multiplyScalar(3.84)});
  if(coneOn){
    inst(live,ball,molten,0xffffff,summit.x,14.03,summit.z,5.866,1.726,5.521);
    for(let n=0;n<21;n++){
      const a=TAU*n/21,l=.67+rand()*2.2;
      inst(live,rock[n%5],molten,0xffac54,summit.x+1.524*cos(a),14.11+l*.23,
        summit.z+1.78*sin(a),.38+.23*rand(),l,.52,a*.04,a,.2*cos(a));
    }
    for(const [a0,w,len,drift] of [[-.43,.057,.69,-.39],[.189,.085,.59,.117],[.332,.023,.34,.58],[.151,.027,.79,-.56],[.74,.026,.29,.12]]){
      const channel=grid(live,'Lava rill',new T.MeshBasicMaterial({color:0xff691c}),6,98,(u,v,i,j)=>{
        const h=noise(v*16,13*a0),wobble=.139*(noise(7*v,a0*5)-.5)+.047*(h-.5);
        const a=a0+drift*v+wobble+(u-.5)*w*(.36+1.5*h)*(1-v*.7);
        const [x,y,z]=volcanic(a,len*v);
        const f=hash(j,65)*.15+.09+2.82*S(.25,.68,h)*S(.47,.1,abs(u-.5));
        return [x,y+.094+.086*(h-.39),z,C(0xff9f4b).multiplyScalar(f)];
      });
      channel.castShadow=channel.receiveShadow=false;
    }
    // Sample an irregular fracture field in two scales. Plate interiors
    // stay almost black, while the connected channels have hotter cores.
  }
  function gap(x,y){
    let d=99,e=99;
    for(let i=floor(x)-1;i<=floor(x)+1;i++)for(let j=floor(y)-1;j<=floor(y)+1;j++){
      const dx=x-i-.07-.86*hash(i+44,j),dy=y-j-.07-.86*hash(i,j-45);
      const n=dx*dx+dy*dy;
      if(n<d){e=d;d=n}else e=min(e,n);
    }
    return sqrt(e)-sqrt(d);
  }
  // Three unrelated fields, each covering one whole piece of lava.
  // Large cooled plates share dark edges and a hot, narrow inner core.
  function lavaField(scale,aspect,seed,resolution=768){
    function seam(u,v){
      const x=u*scale+seed,y=v*aspect-seed*.43;
      const a=x+.487*noise(x*1.14,y*.94)+.094*noise(4.241*x,5.115*y)+.027*noise(11*x,14*y);
      const b=y+.339*noise(x*.92,y*1.71)+.106*noise(4.76*x,4.14*y)+.03*noise(12*x,9*y);
      const width=.083+.124*noise(x*.783,y*.817);
      const d=gap(a,b);
      const active=S(.171,.658,noise(a*.936+2,b*.773+1));
      const seam=(.544+.479*active)*(1-S(.12*width,1.04*width,d));
      const rim=.081*(1-S(.76*width,2.1*width,d));
      return sat(seam+rim);
    }
    const map=texture(resolution,resolution/2,(u,v,i)=>{
      const h=seam(u,v)*(.93+.07*hash(i,411));
      return [255*sat(h*1.422-.021),255*pow(h,1.848),255*pow(h,4.76),255];
    },false);
    return {map,seam};
  }
  const mainField=wantsFlow&&bits!=='surge'?lavaField(8.57,4.276,11.3):null;
  const sideField=wantsSurge?lavaField(6.76,3.763,24.61):null;
  const deepField=needWall||(wantsFlow&&coneOn)?lavaField(16.391,5.171,47.82):null;
  const fire=deepField?.map;
  const bankGrain=crustGrain.clone();bankGrain.repeat.set(8.412,3.951);bankGrain.needsUpdate=true;
  // Permanent bed running from the broken saddle into the street. The
  // vent, ravine and the seaward bank do not change places when cooling.
  let ravine;
  if(coneOn&&wantsFlow){
    ravine=mat(0xffffff,.793,.045,{map:bankGrain,bumpMap:bankGrain,bumpScale:.061,emissiveMap:fire,emissive:0xffffff});
    ravine.emissive.setRGB(6.78,1.203,.049);
    const channelGuide=[];
    for(let i=0;i<=276;i++){
      const u=i/276,p=min(.674,u*1.529),a=.023+.031*sin(19*p)-.03*sin(5*p);
      let [x,y,z]=volcanic(a,p);
      const k=sat((u-.674/1.529)/(1-.674/1.529));
      const b=S(0,1,k);
      x=mix(x,-7.387,b)+.351*sin(12.54*k);
      z=mix(z,-2.047,k);
      const bend=.249*sin(u*16.36);
      const width=mix(.43,2.38,S(0,.614,u))*(.916+.143*sin(31*u)+.096*noise(17*u,4));
      const floorY=groundHeight(x,z);
      channelGuide.push({x:x+bend,y:max(y+.331-.38*b,floorY+2.031+.138*sin(u*14)),z,width,floorY});
    }
    const feeder=grid(town,'Crater to street',ravine,276,43,(u,v,i,j)=>{
      const g=channelGuide[i],l=v*2-1;
      const r=fb(63*u+2,8*v);
      const xx=g.x+l*g.width+.241*(r-.5);
      const f=deepField.seam(u,v),bank=1-S(.44,1,abs(l));
      const base=mix(g.y-.58,g.floorY-.32,S(.173,.402,u));
      const y=mix(base,g.y,bank)+.328*(r-.5)-.085*f;
      const c=C(0x171821).lerp(C(0x594b45),r).multiplyScalar(.73+.291*bank-.18*f);
      return [xx,y,g.z+.09*(r-.5),c,u,v];
    });
  }
  function front(parent,second,breakwater=false){
    const root=group(parent),length=breakwater?20.62:second?10.858:10.411;
    const field=breakwater?deepField:second?sideField:mainField;
    const crust=mat(0xffffff,breakwater?.692:.734,.037,{emissiveMap:field.map,emissive:0xffffff,map:bankGrain,bumpMap:bankGrain,bumpScale:.023});
    crust.emissive.setRGB(5.78,.942,.036);
    const blocks=mat(0xffffff,.828,.035,{map:crustGrain,bumpMap:crustGrain,bumpScale:.047});
    const inside=mat(0xffffff,.794,.02,{emissive:0xffffff,map:grain});
    inside.emissive.setRGB(2.35,.157,.005);
    function surf(u,v){
      const s=(1-u)*length,q=1-2*v,edge=abs(q),a=noise(1.2*s,3.07*q);
      const rise=breakwater?2.185:second?3.936:2.711;
      const k=breakwater?-.226:second?.374:.34;
      const track=second?.313*sin(s*.5+.25):.327*sin(s*.824-.67);
      const bank=second?2.459:2.354-(breakwater?.418*S(-.02,-.569,q):0);
      const width=bank*(.968+.15*sin(.93*s+.17)+.18*noise(.77*s,.53*q));
      const x=-s-1.13*edge*edge+.54*(a-.5)+.205*(noise(q*5.61,s*3.23)-.5);
      const z=track-k*s+q*width*(.928+.146*noise(s*.96,q*4.74));
      const apron=pow(S(.0,1.58,s),.346)*pow(1-S(.415,1,edge),.462);
      const grit=.263*(noise(5.71*s,16*q)-.5)+.141*(noise(12.7*s,46*q)-.5);
      const y=apron*(rise*(.616+.56*fb(s*.64+13,1.82*q))+.368*(a-.5)+grit)-.077-(breakwater?1.18*(1-apron):0);
      return [x,y,z,apron];
    }
    const hot=grid(root,breakwater?'Breakwater':second?'New lava':'Street lava',crust,312,115,(u,v)=>{
      const [x,y,z,layer]=surf(u,v);
      const f=field.seam(u,v);
      const strata=fb(3*x+1.6*y,5*z-2.37*y);
      const patina=S(breakwater?.601:.654,breakwater?.789:.877,fb(1.19*x+.55*y,1.92*z-1.339*y)+.063*strata);
      const c=C(0x1d1b20).lerp(C(0x59525b),.73*strata).lerp(C(0x898c81),patina*(breakwater?.319:.257))
       .multiplyScalar((.57+.56*hash(floor(638*u),floor(230*v)))*(.91-.58*f)*(.47+.53*S(.03,.46,layer)));
      return [x,y+(.107-.288*f)*layer,z,c];
    });
    // Locate the actual displaced triangle. Bury each clast inward along
    // its face normal, including on the near-vertical leading edge.
    const surface=hot.geometry.attributes.position;
    const va=V(),vb=V(),vc=V(),vab=V(),vac=V(),dir=V(),seat=V();
    function anchor(u,v,r){
      const U=u*312,VV=v*115,i=min(311,floor(U)),j=min(114,floor(VV));
      const m=j*313+i,du=U-i,dv=VV-j;
      const back=du+dv>1;
      va.fromBufferAttribute(surface,back?m+314:m);
      vb.fromBufferAttribute(surface,back?m+313:m+1);
      vc.fromBufferAttribute(surface,back?m+1:m+313);
      vab.subVectors(vb,va);vac.subVectors(vc,va);
      dir.crossVectors(vab,vac).normalize();
      if(dir.y<-.23)dir.multiplyScalar(-1);
      return seat.copy(va).addScaledVector(vab,back?1-du:du).addScaledVector(vac,back?1-dv:dv)
        .addScaledVector(dir,-r*(.217+.168*S(.572,.03,abs(dir.y))));
    }
    for(let i=0;i<1593;i++){
      const u=1-pow(rand(),second?1.18:1.75),v=rand();
      const hotspot=field.seam(u,v);
      const r=.056+pow(rand(),2.526)*(breakwater?.324:.434);
      if(hotspot>.32&&r>.117&&i%7)continue;
      const cut=(i%41===0&&hotspot>.34);
      const c=C([0x272429,0x464448,0x312c31,0x53494a,0x342f33][i%5]).multiplyScalar(.69+.336*rand());
      const point=anchor(u,v,r);
      inst(root,breakwater?basaltStone[i%5]:rock[i%5],breakwater?wetStone:cut?inside:blocks,c,point.x,point.y,point.z,
        r*1.173,r*(.42+.44*rand()),r*.971,.241+rand(),rand()*TAU,.66*rand());
    }
    if(breakwater){
      // A single, continuous wet shelf wraps the toe. The sheltered side
      // is narrow so the passage stays open. Outer courses descend below
      // the lowest trough, with white deposits along the wash line.
      const basaltFoot=mat(0xffffff,.613,.062,{map:bankGrain,bumpMap:bankGrain,bumpScale:.016,envMapIntensity:.379});
      const foot=grid(root,'Wet basalt foot',basaltFoot,172,54,(u,v)=>{
        const x=mix(-14.69,.874,u),z0=-.226*x;
        const w=2*v-1,outer=w<0,z=z0-w*(outer?3.336:2.514);
        const g=fb(2.07*x,1.951*z),k=fb(4.58*x,3.98*z);
        const across=Math.hypot(abs(w),max(0,x+1.079)*.542);
        const rim=across+.097*(g-.46)+.063*(k-.5);
        const y=.198+.479*(g-.518)+.253*(k-.467)-1.726*S(.618,.995,rim)-2.11*S(.89,1,abs(w));
        const band=S(-.61,-.312,y)*S(.081,-.135,y);
        const c=C(0x161e23).lerp(C(0x4c4948),g).lerp(C(0x898981),.162*band*S(.18,.741,k));
        return [x,y,z,c,u*1.483,v*.877];
      });
      const p=foot.geometry.attributes.position;
      for(let j=0;j<583;j++){
        const right=j%3===0;
        const a=right?147+floor(24*hash(961,j)):floor(155*hash(1,j));
        const b=right?11+floor(31*hash(937,j)):4+floor(7*hash(918,j));
        const index=b*173+a;
        const x=p.getX(index),y=p.getY(index),z=p.getZ(index);
        if(y<-.725)continue;
        const r=.133+.318*hash(944,j);
        const shade=foot.geometry.attributes.color;
        for(const offset of [0,1,-1,173,-173]){
          const k=index+offset;const ao=offset===0?.479:.831;
          shade.setXYZ(k,ao*shade.getX(k),ao*shade.getY(k),ao*shade.getZ(k));
        }
        inst(root,basaltStone[j%5],wetStone,C(0x292c33).lerp(C(0x51535a),hash(j,50)),x,y-.116*r,z,
          r*1.24,r*(.58+.21*hash(j,141)),r*.92,.17,TAU*hash(j,341),.18*hash(j,41));
      }
    }else{
      // Dry fragments are sunk into the road rather than scattered
      // outside a waterline from which the waves could retreat.
      for(let i=0;i<274;i++){
        const v=rand(),u=i%3?.995:1-rand()*.336;
        const [x,y,z]=surf(u,i%3?v:.003);
        const w=.026+.27*pow(rand(),2),k=rand();
        inst(root,basaltStone[i%5],i%17?blocks:inside,0x302c30,x+(i%3?k:0),.002+w*.146,z+(i%3?0:k),w,w*.758,w*1.28,rand(),i,.327);
      }
    }
    return {root,hot,crust,inside,blocks};
  }
  const stream=mainField?front(town,false):null;
  const surge=sideField?front(town,true):null;
  const arm=needWall?front(town,false,true):null;
  const fronts=[stream,surge,arm].filter(Boolean);
  for(const f of fronts){
    if(opts.glow!=null)f.crust.emissive.copy(C(opts.glow)).multiplyScalar(5.78);
    if(opts.crustColor!=null)f.blocks.color.copy(C(opts.crustColor));
  }
  // The wall contact line is sampled on each tipping facade each frame.
  // The crust rises against the boards, then falls away to the road.
  function facadeBank(cottage,index){
    const W=index?3.462:4.104,E=index?1.932:2.009;
    const m=surge.crust.clone(),cols=58,rows=22,points=[];
    const shape=grid(town,'Wall contact '+index,m,cols,rows,(u,v,i,j)=>{
      const s=.086+.417*index+.394*u,t=.29+.366*v;
      const strength=sideField.seam(s,t),grit=fb(10*u+index,6*v);
      const c=C(0x28232b).lerp(C(0x544d48),grit).multiplyScalar(.741+.234*hash(i,j+21));
      points.push([u,v,grit,strength,noise(u*8.46,index+.128)]);
      return [0,0,0,c,s,t];
    });
    shape.frustumCulled=false;
    const surface=shape.geometry.attributes.position,p=V();
    return function climb(clock,late,time){
      const lead=S(index?19.677:18.692,index?21.41:20.726,clock);
      shape.visible=clock>=18.5;
      cottage.parent.updateMatrix();m.emissiveIntensity=late?0:.847+.054*sin(3.71*time+index);
      for(let i=0;i<points.length;i++){
        const [u,v,g,f,r]=points[i];
        const rise=S(-.201,.33,1.482*lead-u-.155+.14*(r-.5));
        const l=(u-.5)*W;
        p.set(l,.86,E+.066).applyMatrix4(cottage.parent.matrix);
        const toes=1-S(.382,.515,abs(u-.5));
        const h=(.811+1.018*pow(v,4.2)+.18*sin(u*13.77)+.31*r+.416*(g-.46)-.187*f);
        const z=p.z+(1-v)*(index?3.586:2.47)+.087*(g-.51)-.192*pow(v,8);
        const weight=rise*S(.013,.263,v)*toes;
        surface.setXYZ(i,p.x+.112*(r-.47),mix(-.137,h,weight),z);
      }
      surface.needsUpdate=true;shape.geometry.computeVertexNormals();
    };
  }
  const climbing=surge?casualties.map(facadeBank):[];
  const salt=group(town);
  if(stream){
    for(const [x,z] of [[-1.54,1.14],[1.04,.81],[-3.793,-.61]])contact(town,x,.024,z,6.17,6.92);
    for(let i=0;i<118;i++){
      const r=.118+.411*rand(),a=rand()*1.196-1.04;
      const x=1.63+rand()*.846-1.86*a*a,z=1.079+a*2.37;
      inst(salt,rock[i%5],dark,i%9===1?0x969185:0x606054,x,r*.241,z,r*1.51,r*.804,r,rand(),i,.15);
    }
  }
  // Soft, broken steam lobes drift up and to the left in world space.
  const vapour=texture(128,128,(u,v)=>{
    const x=2*u-1,z=2*v-1,f=fb(4*u+9,4*v);
    const a=S(1.014,.125,Math.hypot(x,z)+.354*(f-.5))*S(.148,.76,f);
    return [255,255,255,255*a];
  },false);
  // Three low rock shelves give the north arm a broken shadow and a
  // distant horizon. This avoids a painted skyline on the harbour pan.
  if((composite&&opts.hills!==false)||opts.hills){
    for(const [x,z,r,a] of [[15,-64,21,.29],[41,-59,13,.83],[-31,-52,18,.49]]){
      const hill=mat(0xffffff,.93,.01,{map:grain,bumpMap:crustGrain,bumpScale:.21});
      grid(coast,'Basalt shelf',hill,78,15,(u,v)=>{
        const q=TAU*u,t=1-v;
        const n=fb(4*cos(q)+a+1.6*v,4*sin(q)+.73*v);
        const d=r*(.18+.82*t)*(.72+.46*n);
        const c=C(0x484742).lerp(C(0x657554),S(.32,.68,n)*S(.21,.548,v));
        return [x+cos(q)*d,.48*r*pow(v,.771)*(.63+n*.52)-1.2,z+sin(q)*d*.612,c,u*7,v*4];
      }).castShadow=false;
    }
  }
  // Mooring rope, side ventilation grilles, small nav lights and bright
  // tops on the net floats are close enough to read on the harbour dolly.
  for(const {p,i} of boats){
    for(const k of [-1,1]){
      const r=k<0?0xc52219:0x1b9965;
      box(p,coated,0x444549,.782*k,1.235,.066,.048,.453,.451);
      for(let j=0;j<4;j++)box(p,tin,0x909188,k*.809,1.09+.098*j,.066,.03,.044,.382);
      inst(p,ball,lit,C(r).multiplyScalar(3.21),k*.642,2.526,.874,.134,.119,.122);
      for(let j=0;j<3;j++){
        const d=.082*(j+1);
        wire(p,0x695749,[[k*.799,1.213,-.271-d],[k*.909,.764,-.267-d],[k*.972,.513,-.384-d]],.017,4);
      }
    }
    const l=hash(218,i);
    bar(p,tin,0x76513a,V(.52,.61,1.649),V(.52,1.29,1.649),.041);
    bar(p,tin,0x76513a,V(-.52,.61,1.649),V(-.52,1.29,1.649),.041);
    wire(p,0x89644b,[[-.52,1.29,1.649],[.013,1.183,2.127+l*.29],[.52,1.29,1.649]],.042,8);
  }
  const foam=[];
  if(ocean){
    for(let i=0;i<18;i++){
      const sprayMap=new T.SpriteMaterial({map:vapour,color:0xe6f4f3,transparent:true,opacity:.42,depthWrite:false});
      foam.push(add(spray,new T.Sprite(sprayMap)));
    }
  }
  function blowingSpindrift(time,storm){
    for(let i=0;i<foam.length;i++){
      const p=foam[i],x=8.33+10.024*hash(i,148);
      const age=((.58*time-.051*x+hash(i,571))%1+1)%1;
      const size=(.36+.932*age)*storm;
      p.position.set(x-.863*age,storm*(.11+1.914*age),jettyZ(x)+2.626-.322*age);
      p.scale.set(size*.981,size*1.135,1);
      p.material.opacity=storm*.291*sin(age*PI);p.material.rotation=.33+1.1*age;
    }
  }
  // Warm illuminated underside and a cool, billowing crown. Each plume
  // has an opacity profile and an independent drift through the wind.
  function steamLayer(seed){
    return texture(128,128,(u,v)=>{
      const x=u*2-1,y=v*2-1;
      const a=fb(u*5.87+seed,v*4.44),b=fb(u*12.32,v*14.77+seed);
      const edge=1-S(.21,1.01,Math.hypot(x,y)+.436*(a-.5)+.195*(b-.52));
      const alpha=edge*S(.14,.684,.59*a+.41*b);
      const lift=S(.167,.781,v+.221*(a-.52));
      return [252-51*lift,129+84*lift,51+166*lift,255*alpha];
    },false);
  }
  const steamMaps=fronts.length?[steamLayer(7.43),steamLayer(23.618),steamLayer(34.314)]:[];
  const plumes=[];
  for(let i=0;i<65;i++){
    const smoke=i<15,far=i>=41;
    if(smoke?!coneOn:!fronts.length||far&&!surge)continue;
    const material=new T.SpriteMaterial({map:smoke?vapour:steamMaps[i%3],transparent:true,opacity:.37,depthWrite:false,color:0xffffff});
    const sprite=add(scene,new T.Sprite(material));
    plumes.push({sprite,smoke,far,h:rand(),phase:rand(),seed:rand(),w:rand()});
  }
  // A single batch of falling hot particles traces the vent, with a
  // much sparser scattering of incandescent crumbs on the moving toe.
  const sparks=coneOn||wantsFlow?add(scene,new T.InstancedMesh(rock[0],molten,119)):null;
  if(sparks)sparks.frustumCulled=false;
  for(const {p,geo,m,items} of bins.values()){
    const b=add(p,new T.InstancedMesh(geo,m,items.length));
    for(let i=0;i<items.length;i++){
      b.setMatrixAt(i,items[i][0]);b.setColorAt(i,items[i][1]);
    }
    b.castShadow=m!==lit&&m!==molten&&m!==contactMat&&m!==trail;
    b.receiveShadow=true;b.computeBoundingSphere();
  }
  applyFinishes();
  // Timed control points are shared by both shots at each moving join.
  // Local Hermite slopes preserve reversals without overshooting a roof.
  // Columns: time, eye, aim, vertical angle, shadow width, roll, focus bias.
  // Identical framing in both aerials at the midpoint. The entrance
  // beacon and the two edges of the cooled field establish direction.
  const chart=[3.71,34.183,34.558,6.113,2.598,-10.993,62.437,69,-.014,-.731];
  const paths=[
    [
      [0,-1.193,5.094,16.234,.19,1.782,-.412,52.416,19,-.021,-2.14],
      [.618,-.723,4.112,13.245,.694,1.956,-.49,49.184,19,-.016,-2.19],
      [.983,.163,2.476,10.223,1.261,1.508,.526,49.129,18,-.029,-1.319],
      [1.223,1.849,1.414,8.474,1.434,1.218,1.187,52.547,16,-.024,-1.166],
      [1.447,4.873,1.341,7.613,1.775,1.137,1.239,53.637,16,-.041,-.619],
      [1.61,6.389,3.774,9.334,2.104,1.358,.414,54.697,18,-.052,-.427],
      [1.909,4.646,29.418,30.763,5.516,2.582,-9.613,61.937,61,-.028,-.81],
      [2.1,...chart],
      [2.557,4.781,33.614,35.194,6.497,2.308,-10.437,61.552,65,.002,-.78],
      [2.82,5.622,18.181,20.573,6.45,1.172,-6.591,52.61,38,.037,-.286],
      [3.11,9.112,6.214,11.668,8.214,1.018,-2.368,45.21,25,.041,-.391],
      [3.524,10.631,4.478,10.837,8.103,1.038,-1.697,48.66,17,.017,-.863],
      [4.23,12.289,3.641,10.717,8.226,1.263,-1.535,46.469,15,-.005,-.791],
      [5,14.971,3.323,8.314,8.391,1.331,-1.661,45.185,15,-.033,-.651]
    ],[
      [18.5,2.87,10.48,12.763,-2.121,2.191,-5.663,58.774,27,-.031,-1.528],
      [19.237,1.797,7.035,11.06,-1.572,2.353,-5.34,56.441,24,-.015,-1.374],
      [19.966,.793,5.836,10.335,-1.193,2.317,-5.314,55.788,22,-.003,-1.218],
      [20.461,.028,5.693,10.19,-.857,2.151,-5.174,57.423,21,.011,-1.14],
      [21.104,-1.069,5.628,9.292,-.671,2.027,-4.916,56.17,19,.023,-1.02],
      [21.5,-1.516,5.838,8.879,-.312,1.997,-4.537,55.921,18,.027,-.96]
    ],[
      [29,-1.143,13.7,12.7,3.9,1.417,-2.34,56.648,31,-.033,-1.646],
      [29.93,8.223,28.446,25.89,8.293,.623,-5.673,62.45,44,-.014,-1.033],
      [30.633,9.427,34.761,21.224,8.764,.73,-5.881,63.213,56,.015,-.773],
      [31.463,10.917,39.613,-1.413,11.86,.467,-6.28,58.74,58,.028,-.03],
      [32.293,15.148,31.552,-3.219,14.753,.541,-6.46,57.02,47,.043,-.16],
      [33.09,16.528,26.087,-3.513,15.118,.69,-6.455,55.51,38,.061,-.38],
      [33.657,18.897,12.374,4.456,15.921,1.016,-2.072,49.538,23,.008,-.758],
      [34.328,21.196,8.862,8.718,16.874,.947,-2.538,52.928,20,-.026,-.911],
      [35.164,20.836,7.458,7.195,16.687,.927,-3.014,48.933,19,-.009,-.634],
      [35.892,20.723,6.712,9.328,16.829,.929,-3.491,54.691,23,.012,-.181],
      [36.87,20.021,5.848,11.136,16.792,.843,-3.892,57.359,24,.025,-.983],
      [37.744,19.914,4.841,10.748,17.152,.831,-4.068,53.973,23,.017,-.209],
      [38.421,22.764,5.419,5.433,15.151,1.143,-6.168,48.473,20,-.021,-.233],
      [39.025,22.892,3.633,1.114,15.359,1.358,-6.153,39.27,17,-.014,-.744],
      [39.744,22.216,2.947,.736,16.683,1.227,-6.316,36.093,16,-.009,-.652],
      [40.5,23.114,3.518,4.126,19.718,1.068,-6.672,48.271,18,-.021,-.361]
    ],[
      [40.5,3.892,26.796,26.946,6.773,1.858,-8.628,57.911,55,.031,-.733],
      [41.75,...chart],
      [42.314,3.062,35.64,36.138,6.246,2.371,-11.013,62.871,69,-.018,-.671],
      [42.746,-1.277,19.435,24.721,1.715,2.261,-4.76,56.817,39,-.017,-.852],
      [43.129,-.861,5.37,14.769,.498,1.923,-.39,50.77,20,-.021,-2.183],
      [43.912,-.73,4.817,14.102,.593,1.902,-.481,49.944,19,-.014,-2.1],
      [45.6,-.511,4.488,13.384,.721,1.937,-.487,49.29,19,-.006,-2.23]
    ]
  ];
  function shotPath(id,t,camera){
    const a=paths[id<11?0:id<17?1:id<22?2:3];
    let j=0;
    while(j<a.length-2&&t>a[j+1][0])j++;
    const p=a[j],q=a[j+1],w=q[0]-p[0],x=sat((t-p[0])/w);
    const values=q.map((b,k)=>{
      const slope=(a,b)=>(b[k]-a[k])/(b[0]-a[0]);
      const harmonic=(l,r)=>l*r>0?2*l*r/(l+r):0;
      const d=(b-p[k])/w;
      const f=j?harmonic(slope(a[j-1],p),d):d;
      const g=j<a.length-2?harmonic(d,slope(q,a[j+2])):d;
      return mix(p[k],b,S(0,1,x))+w*x*(1-x)*((1-x)*f-x*g);
    });
    const target=V(...values.slice(4,7));
    camera.position.fromArray(values,1);
    const sway=id>=22?t-39.65:t;
    camera.position.x+=.025*sin(4.44*sway);camera.position.y+=.023*sin(3.21*sway+.51);
    camera.near=.086;camera.far=294;camera.fov=values[7];
    camera.lookAt(target);camera.rotateZ(values[9]+.0024*sin(4.18*sway));
    camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
    return {focus:camera.position.distanceTo(target)+values[10],keyTarget:target.toArray(),span:values[8]};
  }
  const beats={1:[0,1.2],2:[1.2,3],3:[3,5],11:[18.5,20],12:[20,21.5],17:[29,31],18:[31,33.2],19:[33.2,35.5],20:[35.5,38],21:[38,40.5],22:[40.5,43],23:[43,45]};
  // Standalone camera moves follow local geometry. Each is entirely a
  // function of the selected view and phase, independent of shot order.
  function frameLocal(view,u,t,camera,tip,frontZ,hero,poseState){
    const a=V(),eye=V();
    let fov=48,span=24;
    const ease=S(0,1,u),s=.5*(u+ease);
    function shot(x,y,z,X,Y,Z,lens,width){
      eye.set(x,y,z);a.set(X,Y,Z);fov=lens;span=width;
    }
    function alongBoat(x,y,z,X,Y,Z,lens,width){
      eye.set(x,y,z);a.set(X,Y,Z);
      hero.updateMatrix();eye.applyMatrix4(hero.matrix);a.applyMatrix4(hero.matrix);
      fov=lens;span=width;
    }
    if(type==='town'){
      if(view==='rooftops')shot(-4+4*s,24-4*s,18,-3.15,1.93,-6.77,59,39);
      else if(view==='facade')shot(-5.47+3.46*s,2.117+.515*s,6.712-2.22*s,-2.841,2.106,-4.063,53,14);
      else shot(-.86+1.23*s,3.415-.625*s,14.315-4.741*s,-1.62,2.118,-5.631,51,24);
    }else if(type==='harbour'){
      if(view==='entrance')shot(17.325+2.21*s,15.144-4.91*s,9.77,15.737,1.063,-10.045,52,29);
      else if(view==='basin')shot(7.16+4.109*s,26.332+3.21*s,16.33,10.343,.841,-8.712,58,47);
      else shot(16.13-2.41*s,7.88-1.83*s,7.47-2.81*s,8.118,1.126,-8.544,52,25);
    }else if(type==='volcano'){
      const {x,y,z}=summit;
      if(view==='crater')shot(x+4.82-6*s,y+8.13-1.94*s,z+9.47,x,y-.153,z,55,18);
      else if(view==='slope')shot(x+9.47-5*s,9.18+2.61*s,z+21.48,x,9.936,z+6.164,59,35);
      else shot(x-4.338+7.631*s,13.763+3.04*s,z+44.33-4.96*s,x,7.625,z+1.423,58,64);
    }else if(type==='boat'){
      if(view==='deck')alongBoat(-3.512+.546*s,2.23,-.334-.811*s,-.491,1.757,-1.27,46,8);
      else if(view==='bow')alongBoat(-2.317+4.133*s,1.621+.241*s,10.093-1.733*s,0,1.927,.842,48,13);
      else alongBoat(-12.658+.754*s,3.973-1.71*s,4.767-5.31*s,0,1.722,0,55,16);
    }else if(type==='fisherman'){
      if(view==='portrait')shot(-1.361+.246*s,1.653,.617+.31*s,-.089,1.428,.012,41,4.3);
      else if(view==='rail')shot(-2.141+.691*s,1.196+.31*s,1.564,-.144,1.137,.048,45,5.8);
      else shot(-2.638+.351*s,1.282+.166*s,1.963-.421*s,-.088,.932,.029,45,5.31);
    }else if(type==='sea'||type==='waves'||bits==='wall'){
      const x=type==='sea'?10.5:16.69;
      if(view==='overhead')shot(x+.92*s,27.28-5.068*s,4.82,x,.198,-1.891,56,36);
      else if(view==='surface'||view==='swell'||view==='track')shot(x-4.536+6.772*s,1.448+.324*s,10.631,x,.049,1.37,58,22);
      else if(view==='horizon')shot(x+4.5*s,3.473,10.27,x,1.378,-12.531,49,43);
      else shot(x+4.22-2.427*s,5.141-.729*s,11.947,x,.926,-2.367,55,24);
    }else{
      if(view==='overhead')shot(tip-.73,13.94-1.842*s,frontZ+3.96,tip-1.91,.714,frontZ-.536,56,21);
      else if(view==='track')shot(tip+3.73-3.817*s,1.499+.273*s,frontZ+6.093,tip-.971,1.229,frontZ,54,15);
      else shot(tip+6.461-1.745*s,3.778-s,frontZ+8.792-1.27*s,tip-1.071,1.101,frontZ,50,18);
    }
    eye.y+=.013*sin(t*2.88);eye.x+=.016*cos(t*2.917);
    const zoom=poseState.zoom??opts.zoom??1;
    camera.position.copy(eye).add(scene.position);
    camera.near=.045;camera.far=294;camera.fov=max(12,min(99,fov/max(.12,zoom)));
    camera.lookAt(a.clone().add(scene.position));
    camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
    return {focus:eye.distanceTo(a),span,keyTarget:a.add(scene.position).toArray()};
  }
  return function pose(view,u,t,camera,poseState={}){
    u=sat(u);const time=t??0;
    if(!legacy&&!blocks[type].views.includes(view))throw new Error('Unknown '+type+' view '+view);
    const setting=(name,fallback)=>poseState[name]??opts[name]??fallback;
    // The historical three hard-cut rails remain available as named
    // presets. Generic blocks have no dependency on that timeline.
    const shot=legacy?view:(composite?preset[view]:0);
    const clock=composite?mix(beats[shot][0],beats[shot][1],u):0;
    const cooled=setting('heat',1)<=0||bits==='wall';
    const early=composite?shot<11:!wantsSurge;
    const late=composite?shot>=17:cooled||!wantsFlow;
    const finish=composite?S(28.91,30.834,clock):sat(1-setting('heat',1));
    const temp=bits==='wall'?(poseState.heat??config.options?.heat??0):setting('heat',composite?(late?.319*(1-finish):1):(wantsFlow?1:0));
    const eruption=coneOn?max(0,setting('eruption',late&&composite?0:1)):0;
    const heat=(1+.073*sin(3.54*time)+.022*sin(9.37*time))*max(0,temp);
    const stage=sat(setting('advance',u));
    const seaState=sat(setting('storm',composite?.062+.058*S(29,31.43,clock)+.901*S(33.316,35.749,clock)-.302*S(40.633,42.839,clock):0));
    const run=sat(setting('sail',composite?S(34.918,42.118,clock):type==='boat'&&setting('travel',0)?u:0));
    const mainTip=composite?(early?1.168+1.487*min(1,clock/1.2)+.364*S(1.2,5,clock):3.093):mix(-1.193,3.093,stage);
    const tip=composite&&poseState.advance!=null?mix(-1.193,3.093,stage):mainTip;
    const frontZ=.276+.335*tip;
    const push=composite?S(18.306,21.323,clock):stage;
    const advance=mix(-4.775,2.998,push);
    const activeWall=needWall&&setting('barrier',composite?late:true);
    const steam=max(0,bits==='wall'?(poseState.steam??config.options?.steam??0):setting('steam',1));
    live.visible=eruption>0;
    if(coneOn)molten.color.copy(C(opts.glow??0xfe7321)).multiplyScalar(3.84*eruption);
    salt.visible=!!stream&&late;
    if(arm){
      arm.root.visible=!!activeWall;
      arm.root.position.set(18.731+.216*finish,0,-2.445);arm.root.scale.y=(1.037-.098*finish)*setting('height',1);
      arm.crust.emissiveIntensity=heat*.833;
    }
    if(stream){
      stream.root.position.set(tip,0,frontZ);
      stream.root.scale.set((tip+7.318)/10.411,(late?.769:early?.919+.009*sin(3.41*time):.487)*setting('height',1),1);
      stream.crust.emissiveIntensity=heat*(early?1:.479);
    }
    if(surge){
      surge.root.visible=!early;
      surge.root.position.set(advance,0,-7.112+2.464*push);
      surge.root.scale.set((advance+7.86)/10.858,(late?.526:.368+.203*push)*setting('height',1),1);
      surge.crust.emissiveIntensity=heat*.967;
    }
    if(ravine){
      ravine.emissiveIntensity=heat*(early?1:.716);
      ravine.color.setScalar(late?1.33:1);
    }
    for(const f of fronts){
      f.inside.emissiveIntensity=heat*.682;
      f.crust.color.copy(C(opts.crustColor??0xffffff)).multiplyScalar(late?1.081:1);
      f.blocks.color.copy(C(opts.crustColor??0xffffff)).multiplyScalar(late?1.073:1);
    }
    const dx=heat?-.00334*sin(time*1.314):0,dy=heat?.0023*cos(time*2.39):0;
    if(fire)fire.offset.set(dx,dy);
    if(mainField)mainField.map.offset.set(dx,dy);
    if(sideField)sideField.map.offset.set(-.71*dx,.53*dy);
    if(hotLight){
      hotLight.position.set(tip-.82,1.658,frontZ+2.432);hotLight.intensity=stream?41.72*heat:0;
      reflected.position.set(tip-2.53,2.117,frontZ-2.614);reflected.intensity=stream?(early?57.16:42.61)*heat:0;
      surgeLight.intensity=!surge||early?0:86.47*heat;surgeLight.position.set(-3.434+5.071*push,1.477,-1.857);
    }
    if(lampLight)lampLight.intensity=(3.48+.071*sin(9.2*time))*setting('lamp',1);
    const windowLight=sat(setting('windows',composite&&!late?S(18.53,19.704,clock):0));
    emberWindows.color.copy(C(0x203847)).lerp(C(0xff8919).multiplyScalar(3.63),windowLight);
    casualties.forEach(({parent,x,z},i)=>{
      const fall=sat(setting('damage',composite?S(i?19.583:18.831,i?21.316:20.871,clock):0));
      parent.position.set(x+(i?.151:.364)*fall,-(i?.932:1.287)*fall,z+(i?.338:.76)*fall);
      parent.rotation.set((i?-.16:.116)*fall,(i?.066:-.116)*fall,(i?-.338:.369)*fall);
    });
    for(const rise of climbing)rise(clock,late,time);
    const hero=boats[heroIndex]?.p;
    const look=setting('look',composite?null:mix(-.48,-1.247,S(0,1,u)));
    if(watchHarbour)watchHarbour(clock,time,setting('visibleCrew',composite?late:true),look);
    const bob=setting('bob',1);
    for(const {p,x,z,az,i} of boats){
      const v=i===heroIndex?run:0;
      const turning=i===heroIndex&&composite&&late;
      const course=setting('course',turning?1.646+.087*sin(3.12*run):az);
      const travel=setting('travel',type==='harbour'?9.8:0);
      p.position.set(x+bob*.063*sin(time+i)+(composite?12.67:travel*sin(course))*v,
        -.419+bob*.041*sin(1.927*time+i*1.35),
        (turning?-5.689:z)+bob*.087*cos(time*.84+i)+(composite?-1.22:travel*cos(course))*v);
      p.rotation.set(bob*.027*sin(time*2.32+i),course+bob*.021*cos(time+i),bob*.041*sin(time*2.103+.82*i));
    }
    if(wake){
      wake.visible=!!setting('wake',run>.01);
      wake.position.copy(hero.position);wake.position.y=-.402;
      wake.rotation.y=hero.rotation.y;wake.scale.z=.96+.051*sin(2.94*time);
    }
    if(ocean){
      const surf=!!activeWall||type==='waves';
      ocean.waves(time,seaState,wantsFlow?heat:0,surf?1:0);
      ocean.breakFoam(time,seaState,!!activeWall);
      blowingSpindrift(time,seaState);
      // A standalone trawler can carry its own ocean. Average displaced
      // heights under five parts of the hull and incline to the swell.
      if(type==='boat'&&bob){
        for(const {p} of boats){
          const {x,z}=p.position;
          if(x< -6||x>27||z< -21||z>12)continue;
          const h=ocean.seaY,dx=h(x+1.3,z),sx=h(x-1.3,z),dz=h(x,z+1.3),sz=h(x,z-1.3);
          p.position.y+=bob*(.437+.4*h(x,z)+.15*(dx+sx+dz+sz));
          p.rotation.z+=bob*.145*(dx-sx);
          p.rotation.x-=bob*.145*(dz-sz);
        }
        if(wake)wake.position.y=hero.position.y+.017;
      }
    }
    const source=activeWall?arm:stream??surge??arm;
    const wind=setting('wind',1);
    for(const {sprite,smoke,far,h,phase,seed,w} of plumes){
      const onArm=activeWall&&arm;
      const origin=smoke?summit:onArm?arm.root.position:far&&surge?surge.root.position:source.root.position;
      sprite.visible=smoke?eruption>0&&setting('smoke',1)>0:steam>0&&(!far||!early)&&(!composite||clock<35.5);
      const life=(phase+time*(smoke?.123:.183)+10)%1;
      const rad=smoke?2.325+life*6.32:(.83+w*1.29)*(1+1.43*life);
      sprite.scale.set(rad,rad*(1.042+.54*seed),1);
      const x=smoke?summit.x:origin.x-.18-h*(onArm?16.1:far?8.7:5.74);
      const z=smoke?summit.z:origin.z-h*(onArm?-3.2:far?7.2:1.87)+1.53*(seed-.5);
      sprite.position.set(x-(smoke?4.8:1.579)*life*wind+.14*sin(time+16*phase),smoke?14.637+life*8.75:(far&&!late?1.732:1.784)+life*(2.62+1.54*w),z);
      sprite.material.opacity=(smoke?.73*setting('smoke',1):steam*(late?.533*(1-S(30.784,35.37,clock)):far?.213:.269))*sin(PI*life);
      sprite.material.rotation=smoke?.67*life+seed*3.1:.44*life+.714*(seed-.5);
      sprite.material.color.copy(C(smoke?0x4c3b39:late?0xd4e7e9:0xffab6a)).lerp(C(smoke?0x202534:0xc2cbce),S(.04,.67,life)).multiplyScalar(smoke||late?1:1.04+1.31*pow(1-life,2));
      if(!smoke)sprite.material.map=late?vapour:steamMaps[floor(3*seed)];
    }
    if(sparks){
      sparks.visible=eruption>0||heat>0;
      for(let i=0;i<119;i++){
        const vent=i<85,v=(time*(.543+hash(i,6)*.431)+hash(i,72)+10)%1;
        const arc=4*v*(1-v),size=(vent?.071*eruption:wantsFlow?.023*min(1,heat):0)*(.6+.65*hash(i,3));
        const X=vent?summit.x:tip-5.745*hash(i,5);
        const Y=vent?14.53:2.672;
        const Z=vent?summit.z:frontZ+.614;
        tmp.position.set(X+(hash(i,7)-.5)*(vent?4.3:1.59)*v-.55*v*wind,Y+arc*(.451+hash(i,9)*(vent?2.52:1.3)),Z+hash(i,1)-.5);
        tmp.rotation.set(v,v*TAU,i);tmp.scale.set(size,size*1.944,size);tmp.updateMatrix();
        sparks.setMatrixAt(i,tmp.matrix);
      }
      sparks.instanceMatrix.needsUpdate=true;
    }
    const here=!stream&&surge?advance:tip,there=!stream&&surge?surge.root.position.z:frontZ;
    return composite?shotPath(shot,clock,camera):frameLocal(view,u,time,camera,here,there,hero,poseState);
  };
}
