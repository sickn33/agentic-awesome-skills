// Original procedural machinery, cutaways and effects. All distances are local.
// Placement, world lighting, the compositing order and captions belong to the host.
const steelOptions={metal:'#b9c2c9',bracket:'#e59525',boltCount:12,boltIndex:2,turnRadians:1.024,jacket:'#273b4d',hand:true};
const vehicleOptions={...steelOptions,paint:'#ffac20',wheelbase:3.18,shoeCount:46,load:'auto',
  terrain:false,guides:0,slope:0,steam:false,heat:0,distance:2.39,startX:0};
const jetOptions={brass:'#b48545',sleeve:'#243546',hand:true,spray:true,pressure:1};
const coolingOptions={...jetOptions,core:'#ffc28a',nozzle:true,sweep:false,steam:true,heat:1};
const pipeOptions={casing:'#191f28',water:'#72dbff',arrows:3,bubbles:84,fill:1,
  count:2,terrain:false,steam:false,heat:0,open:true};
const common={seed:68321};
const spec=(views,defaults)=>({views,defaults:{...common,...defaults}});
export const blocks={
  bulldozer:spec(['drive','carry','tighten','tow','parked'],vehicleOptions),
  pipeMount:spec(['mount','tighten'],steelOptions),
  wrench:spec(['turn','tighten','loosen'],{...steelOptions,coupling:false}),
  pipes:spec(['compare','flow','empty','single'],pipeOptions),
  coolingCutaway:spec(['cooling','section'],coolingOptions),
  steam:spec(['plume','smoke'],{count:17,size:1,color:'#f8fdff',wind:-2.22,rise:2.36,opacity:.43,heat:.28}),
  nozzle:spec(['spray','grip'],{...jetOptions,steam:false}),
  machines:spec(['cooling','carry','tighten','tow','compare','flow'],
    {...vehicleOptions,...pipeOptions,...coolingOptions,terrain:true,guides:2,slope:.074,sweep:true})
};
const oldViews={6:'cooling',9:'carry',10:'tighten',14:'tow',15:'compare',16:'flow'};

// Only this compatibility entry point knows the original film's shot IDs.
export function build(T,scene){
  const run=createBlock(T,scene,{type:'machines',id:'legacy'}),sky=scene.background;
  return (shot,u,t,camera)=>{
    const view=oldViews[shot];
    if(!view)throw Error('Unsupported machine shot '+shot);
    const {background,...meta}=run(view,u,t,camera);
    scene.background=background??sky;
    return meta;
  };
}

export function createBlock(T,root,config){
  const {type,id=type}=config;
  if(!Object.prototype.hasOwnProperty.call(blocks,type))throw Error('Unknown machine block '+type);
  const preset=type==='machines',opt={...blocks[type].defaults,...config.options};
  const wantsImpact=preset||type==='nozzle'||type==='coolingCutaway';
  const wantsPipes=preset||type==='pipes';
  const wantsVehicle=preset||type==='bulldozer'||type==='pipeMount'||type==='wrench';
  const vehicle=preset||type==='bulldozer',detached=type==='wrench'&&!opt.coupling;
  const scene=new T.Group();scene.name=id;root.add(scene);
  const number=(x,fallback)=>Number.isFinite(x)?x:fallback;
  const range=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
  const count=(x,lo,hi)=>Math.round(range(x,lo,hi));
  const colour=(key,fallback)=>opt[key]??fallback;
  const PI=Math.PI,TAU=PI*2,{sin,cos,sqrt,exp,abs,max,min,pow}=Math;
  const V=(x,y,z)=>new T.Vector3(x,y,z),C=x=>new T.Color(x);
  const clip=x=>max(0,min(1,x)),mod=x=>x-Math.floor(x),mix=(a,b,t)=>a+(b-a)*t;
  const smooth=x=>clip(x)**2*(3-2*clip(x));
  let seed=number(opt.seed,68321)>>>0;
  const R=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const pit=new T.Group(),mains=new T.Group();
  if(wantsImpact)scene.add(pit);
  if(wantsPipes)scene.add(mains);
  const mat=(color,props)=>new T.MeshStandardMaterial({color,...props});
  function add(group,name,geometry,material,cast=true,receive=true){
    const o=new T.Mesh(geometry,material);
    o.name=name;o.castShadow=cast;o.receiveShadow=receive;group.add(o);return o;
  }
  function light(group,col,power,range,x,y,z){
    const o=new T.PointLight(col,power,range,1.7);
    o.position.set(x,y,z);group.add(o);return o;
  }
  function batch(group,name,n,geo,material,cast=false){
    const o=new T.InstancedMesh(geo,material,n);o.name=name;o.castShadow=cast;o.receiveShadow=true;
    o.frustumCulled=false;group.add(o);return o;
  }
  const dummy=new T.Object3D();
  function at(o,i,x,y,z,a,b,c,rx=0,ry=0,rz=0){
    dummy.position.set(x,y,z);dummy.scale.set(a,b,c);dummy.rotation.set(rx,ry,rz);
    dummy.updateMatrix();o.setMatrixAt(i,dummy.matrix);
  }

  // Periodic lava veins and a multiscale scoria surface. No per-frame texture uploads.
  const table=Float32Array.from({length:65536},R);
  function n(x,y,d=256){
    const i=Math.floor(x),j=Math.floor(y),a=smooth(x-i),b=smooth(y-j);
    const f=(k,l)=>table[((k&d-1)<<8)+(l&d-1)];
    return mix(mix(f(i,j),f(i+1,j),a),mix(f(i,j+1),f(i+1,j+1),a),b);
  }
  function tex(size,sample,colour=true,repeat=true){
    const a=new Uint8Array(size*size*4);
    for(let i=0;i<size*size;i++){
      const p=sample(i%size/size,Math.floor(i/size)/size);
      for(let j=0;j<4;j++)a[4*i+j]=min(255,max(0,p[j]??255));
    }
    const t=new T.DataTexture(a,size,size);
    if(colour)t.colorSpace=T.SRGBColorSpace;
    if(repeat)t.wrapS=t.wrapT=T.RepeatWrapping;
    t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;
    t.anisotropy=4;t.needsUpdate=true;return t;
  }
  const rock=type!=='steam'&&tex(512,(u,v)=>{
    let f=0,h=1;
    for(let i=4;i<=256;i*=2){f+=h*(n(i*u,i*v,i)-.5);h*=.81;}
    const pore=smooth((.27-n(92*u,92*v,128))*7);
    const z=181+f*72+58*(R()-.5)-pore*83;
    return [z,z,z];
  },false);
  const fire=(wantsImpact&&type!=='nozzle'||wantsPipes&&opt.terrain)&&tex(512,(u,v)=>{
    const a=n(4*u,4*v,4),b=n(8*u,8*v,8);
    const y=v+.043*(a*2+b-1.5)+.011*sin(TAU*2*u)+.007*n(32*u,32*v,32);
    let g=n(u*8,y*32,32)*.45+n(32*u,128*y,128)*.31+n(u*256,y*256,256)*.24;
    g=clip(1.38*g+.38*a-.34+.08*sin(y*TAU*14));
    return [138+210*g,20+194*g*g,6+76*g*g*g];
  });
  // Swirls in the cut are advected in world coordinates. The top and base
  // boundaries can freeze without copying the same shallow wave down the face.
  const current=wantsImpact&&type!=='nozzle'&&tex(512,(u,v)=>{
    const a=n(u*4,v*4,4)-.5,b=n(u*8+9,v*8-5,8)-.5;
    const x=u+.068*a+.013*b,y=v+.105*b+.044*a+.009*n(32*u,32*v,32);
    const f=n(8*x,8*y,8),p=n(16*x,32*y,16),q=n(64*x,128*y,64);
    const r=abs(.6*f+.29*p+.11*q-.45);
    const skin=smooth((r-.21)*9),streak=smooth((.042-r)*26);
    const g=clip(.13+.61*f+.32*p+.14*(q-.5)+.22*streak-.49*skin);
    return [119+169*g,9+148*g**1.73,2+31*g**3];
  });
  const soft=tex(256,(u,v)=>{
    const x=u-.5,y=v-.5,a=n(5*u,6*v),b=n(9*u+3*a,12*v);
    const q=.55*a+.25*b+.13*n(27*u+4*b,29*v)+.07*n(61*u,65*v);
    const c=x+.14*(b-.5)+.12*sin(7*y);
    const k=1-2*sqrt(c*c+y*y);
    const w=smooth(7*min(u,1-u,v,1-v))*smooth((k+.49*q-.22)*1.84);
    const density=w*(.19+.84*smooth((q-.16)*1.71));
    return [221+q*33,232+q*24,244+q*12,255*density];
  },true,false);
  const stone=(c,r=.88,s=.06)=>mat(c,{map:rock,bumpMap:rock,bumpScale:s,roughness:r,side:T.DoubleSide});
  const lava=(lum=1)=>mat(0x711308,{map:fire,emissive:0xffe6bf,emissiveMap:fire,emissiveIntensity:lum,
    side:T.DoubleSide,bumpMap:rock,bumpScale:.035,roughness:.65});
  const back=(wantsImpact&&opt.sweep||wantsPipes&&opt.terrain)&&tex(256,(u,v)=>{
    const d=exp(-6*((u-.42)**2+(v-.55)**2));
    return [17+97*d,107+121*d,152+99*d];
  },true,false);
  const arr=()=>({p:[],uv:[],c:[],i:[]});
  function vertex(a,p,u,v,c){
    a.p.push(...p);a.uv.push(u,v);a.c.push(c.r,c.g,c.b);return a.p.length/3-1;
  }
  function surface(root,label,a,m,cast=true){
    const g=new T.BufferGeometry();
    for(const [key,data,len] of [['position',a.p,3],['uv',a.uv,2],['color',a.c,3]])
      g.setAttribute(key,new T.Float32BufferAttribute(data,len));
    g.setIndex(a.i);g.computeVertexNormals();m.vertexColors=true;
    return add(root,label,g,m,cast);
  }
  function grid(root,name,nx,ny,get,m,cast=true){
    const a=arr();
    for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
      const [x,y,z,c=C(0xffffff),u=x*.56,v=y*.56]=get(i/nx,j/ny);
      const k=vertex(a,[x,y,z],u,v,c);
      if(i*j)a.i.push(k-nx-2,k-nx-1,k,k-nx-2,k,k-1);
    }
    return surface(root,name,a,m,cast);
  }

  // Fractured lava plates. Intersect each seed's convex cell against its neighbours.
  function plates(root,x0,x1,z0,z1,step,height,depth,impact){
    const seeds=[],a=arr();
    for(let x=x0;x<x1;x+=step)for(let z=z0;z<z1;z+=step){
      if(!impact&&R()<.33)continue;
      seeds.push([min(x1-.008,x+(.015+.97*R())*step),min(z1-.008,z+(.015+.97*R())*step)]);
      if(!impact&&R()<.19)seeds.push([x+step*.67,z+step*.74]);
    }
    for(const [x,z] of seeds){
      let poly=[[x0,z0],[x0,z1],[x1,z1],[x1,z0]];
      for(const [u,v] of seeds){
        const dx=u-x,dz=v-z,b=(dx*dx+dz*dz)*.5;
        if(!b||b>step*step*17)continue;
        const d=([p,q])=>(p-x)*dx+(q-z)*dz-b;
        let next=[];
        poly.forEach((p,i)=>{
          const q=poly[(i+1)%poly.length],s=d(p),t=d(q);
          if(s<=0)next.push(p);
          if((s<=0)!=(t<=0))next.push([mix(p[0],q[0],s/(s-t)),mix(p[1],q[1],s/(s-t))]);
        });
        poly=next;
      }
      const cold=impact&&x*x+z*z<1.38;
      const col=C(cold?0x293443:0x343338).multiplyScalar(.5+R()*1.08);
      const lift=R()*depth*.45,tilt=(R()-.5)*.24,L=poly.length;
      const base=a.p.length/3;
      for(const [s,h,k] of [[.98,-1.7,.14],[.97,-.31,.48],[.88,-.03,1.4],[.59,.04,1],[.055,.16,.78]]){
        for(const [p,q] of poly){
          const open=s*(cold?.996:impact?.88:.74+.25*smooth(n(.68*x,.68*z)*2.09-.38));
          let xx=mix(x,p,open),zz=mix(z,q,open);
          if(impact){
            // Preserve edge registration at the cut. Enlarge the plates around
            // the impact while retaining the fine fragments at the apron.
            xx+=.304*sin((xx+.09)*.802);
            zz-=.396*sin((.58-zz)*.593);
          }
          if(!impact){
            xx+=.16*sin(zz*2.7)+.15*(n(xx*2,zz*2)-.5);
            zz+=.12*sin(xx*2.9)+.11*(n(zz*3,xx*3)-.5);
          }
          const yy=height(xx,zz)+lift+tilt*(p-x)+depth*(h+(R()-.5)*.17);
          const id=vertex(a,[xx,yy,zz],xx+yy*.3,zz+yy*.5,col.clone().multiplyScalar(k*(.62+R()*.8)));
          if(id>=base+L){
            const r=id+1-(id%L===(base+L-1)%L?L:0);
            a.i.push(id-L,r-L,r,id-L,r,id);
          }
        }
      }
      for(let k=2;k<L;k++)a.i.push(base+4*L,base+4*L+k-1,base+4*L+k);
    }
    return surface(root,'chipped scale plates',a,stone(0xffffff,.71,.075));
  }
  function cover(root,x0,x1,z0,z1,height,sink,material){
    grid(root,'fissures',130,90,(u,v)=>{
      const x=mix(x0,x1,u),z=mix(z1,z0,v);
      return [x,height(x,z)-sink,z,C(0xffffff),x*.5,z*.52];
    },material);
  }
  const smoke=[];
  function billows(parent,count,x,y,z,size,dark){
    for(let i=0;i<count;i++){
      const m=new T.SpriteMaterial({map:soft,color:dark?0x525563:0xf8fdff,transparent:true,depthWrite:false,
        fog:false,rotation:TAU*R()});
      const o=new T.Sprite(m);
      o.name=dark?'smoke thread':'steam plume';parent.add(o);
      smoke.push({o,x,y,z,size,dark,t0:(i+R())/count,a:R()-.5,b:R()-.5,c:R()});
    }
  }
  function mist(u){
    for(const {o,x,y,z,size,dark,t0,a,b,c} of smoke){
      const f=mod(t0+u*(.82+.38*c)),cut=o.parent===pit,wet=o.parent===mains;
      const wind=(cut?2.54:2.22)*f*(.57+.56*f)+.064*sin(TAU*(f+c));
      const plume=(.28+1.79*f)*size*(1.09+.59*c);
      o.position.set(x+size*(-wind+a*(.23+.72*f)),
                     y+size*(.15+f*(2.15+.66*c)+.12*sin(7*f+c)),z+size*b*(.37+f));
      o.scale.set(plume*(.71+.7*f),plume*(1.32+.36*c),1);
      o.material.rotation=.18+.69*f+.29*sin(TAU*(c+f));
      const alpha=cut?.45:dark?.26:wet?.218:.274;
      o.material.opacity=alpha*(.74+.58*c)*sin(PI*f)**.72;
      if(!dark)o.material.color.setRGB(.86+.14*f,.71+.25*f,.59+.41*f);
    }
  }
  function aim(camera,target,point,width,yaw,pitch,fov,span){
    camera.fov=fov;camera.near=.042;camera.far=104;
    const d=width/(2*camera.aspect*Math.tan(fov*PI/360));
    const direction=V(sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch));
    camera.position.copy(target).addScaledVector(direction,d);
    camera.lookAt(target);camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
    const focus=camera.position.clone().sub(point).dot(direction);
    return {focus,keyTarget:target.toArray(),span};
  }

  // Emitters can be placed independently, including on a moving parent.
  function makeSteam(){
    const size=range(number(opt.size,1),.01,100),amount=count(number(opt.count,17),1,96);
    const tint=C(opt.color),ash=C(0x505664);
    billows(scene,amount,0,0,0,size,false);
    return function steamPose(view,u,phase,camera,state){
      const wind=number(state.wind,opt.wind),height=number(state.rise,opt.rise);
      const alpha=clip(number(state.opacity,opt.opacity)),heat=clip(number(state.heat,opt.heat));
      for(const {o,t0,a,b,c} of smoke){
        const f=mod(t0+phase*(.82+.38*c)),w=(.28+1.79*f)*size*(1.09+.59*c);
        o.position.set(size*(wind*f*(.57+.56*f)+a*(.23+.72*f)),
          size*(.09+f*height*(.84+.32*c)),size*b*(.37+f));
        o.scale.set(w*(.71+.7*f),w*(1.32+.36*c),1);
        o.material.rotation=(wind<=0?1:-1)*(.18+.69*f+.29*sin(TAU*(c+f)));
        o.material.opacity=alpha*(.74+.58*c)*sin(PI*f)**.72;
        o.material.color.copy(view==='smoke'?ash:tint).lerp(C(0xff7629),heat*(1-f)**2);
      }
      const target=V(wind*.33,height*.52,0).multiplyScalar(size);
      return aim(camera,target,target,size*(3.28+.5*abs(wind)-u*.25),-.14+.24*u,.14,46,8*size);
    };
  }
  function makeCut(){
    const floor=add(pit,'blue sweep',new T.PlaneGeometry(90,78),mat(0x318eaa,{roughness:.95,transparent:true,
      alphaMap:tex(64,(u,v)=>[255,255*smooth((.687-v)*6),255],false,false)}),false);
    floor.rotation.x=-PI/2;floor.position.y=-2.83;
    const top=(x,z)=>.60+.14*sin(x*1.7+z)+.065*sin(x*4.8-z*2.7)+.13*(n(x*2,z*2)-.5)
        -.21*exp(-1.6*(x*x+z*z))-.34*max(0,x-1.85)**2;
    const bed=x=>-1.58+.095*sin(x*1.56)+.072*sin(5*x)+.07*(n(x*5,4)-.5);
    const roof=x=>top(x,.57)-.31-.23*exp(-1.9*x*x)+.055*sin(x*16);
    const front=x=>.57-.031*sin(x*6)+.018*sin(x*13);
    function section(tag,y0,y1,depth,m,mode){
      return grid(pit,tag,200,30,(u,v)=>{
        const x=-4.3+u*7.52+.22*smooth((u-.924)/.076),f=front(x),y=mix(y0(x),y1(x),v);
        const w=n(x*6,y*6),q=n(x*22,y*21);
        const z=f+depth+.065*(w-.47)+.027*(q-.5)+.045*sin(v*PI);
        let c=C(0xffffff);
        if(mode===1){
          const d=min(v*1.3,1-v);
          c.setRGB(.37+.72*smooth(d*10),.075+.98*smooth(d*5),.02+.85*smooth(d*4));
        }else if(mode===2){
          c.set(0x322d2c).multiplyScalar(.58+w+.4*q+.13*sin(70*y+x*2));
          if(v>.89)c.lerp(C(0xa32a0f),.42);
        }else{
          c.set(0x252731).multiplyScalar(.46+w+.42*q);
          if(v<.29)c.lerp(C(0xb02f0b),1-v/.29);
        }
        return [x,y,z,c,mode===1?x*.136+.014*w:x*.85,mode===1?y*.236+.031*v+.046*w:y*.9];
      },m);
    }
    section('clinker foundation',()=>-2.85,bed,.07,stone(0xffffff),2);
    section('flowing cut face',x=>bed(x)-.096,x=>roof(x)+.083,.008,
      Object.assign(lava(1.69),{map:current,emissiveMap:current,emissive:C(opt.core)}),1);
    section('frozen cut wall',roof,x=>top(x,.57),.048,stone(0xffffff,.7,.07),0);
    cover(pit,-4.3,3.22,-4.7,.58,top,.06,lava(1.57));
    const skinPlate=plates(pit,-4.3,3.22,-4.7,.58,.52,top,.221,true);
    const oldCrust=skinPlate.geometry.attributes.position.array.slice();
    const oldTone=skinPlate.geometry.attributes.color.array.slice();
    function quench(growth){
      const p=skinPlate.geometry.attributes.position,c=skinPlate.geometry.attributes.color;
      const edge=.036+growth*2.41;
      for(let i=0;i<p.count;i++){
        const j=3*i,x=oldCrust[j],z=oldCrust[j+2];
        const d=Math.hypot((x+.16)*.82,z-.04)+.16*(n(4*x,3*z)-.5);
        const wet=smooth((edge-d+.15)/.41),zone=smooth((1.41-d)/.63),raw=zone*(1-wet);
        p.setY(i,oldCrust[j+1]-.196*raw+.023*wet);
        c.setXYZ(i,oldTone[j]*(1-.35*wet)+.143*raw,oldTone[j+1]*(1-.24*wet)+.011*raw,oldTone[j+2]*(1-.13*wet));
      }
      p.needsUpdate=c.needsUpdate=true;
      skinPlate.geometry.computeVertexNormals();
      const m=mantle.geometry.attributes.position;
      for(let i=0;i<m.count;i++){
        const x=mantleRest[3*i],start=roof(x)+.075;
        const t=smooth((edge-abs(x+.16)+.09*(n(x*9,2)-.5))/.46);
        m.setY(i,mix(start,mantleRest[3*i+1],.025+.975*t));
      }
      m.needsUpdate=true;mantle.geometry.computeVertexNormals();
    }
    // A narrow growing carbon-black mantle seals the hottest part of the cut.
    const mantle=grid(pit,'spreading quenched lip',115,10,(u,v)=>{
      const x=(u-.5)*3.95,y=roof(x)+.075-v*(.042+.43*(sin(u*PI)**1.35)*(.87+.16*sin(23*x)+.13*sin(14*x)));
      return [x,y,front(x)+.112+.03*sin(x*7+v*2),C(0x24242c).lerp(C(0x9e2d11),v**4),x,y];
    },stone(0xffffff,.48,.052));
    // Drive the growth in place in world space, avoiding any change of profile at the joins.
    const mantleRest=mantle.geometry.attributes.position.array.slice();
    const clasts=batch(pit,'basalt fragments',252,new T.DodecahedronGeometry(1,0),stone(0x443938,.84,.025),true);
    for(let i=0;i<clasts.count;i++){
      const x=mix(-4.2,3.18,R()),y=i<190?-2.8+R()*.18:bed(x)-.055;
      const s=.03+R()**3*.25;
      at(clasts,i,x,y,.68+R()*(i<190?1:.05),s*1.55,s*.8,s*.72,R(),R(),R());
    }
    // A solid talus skirt carries the loose stone to the bottom of the slice.
    grid(pit,'talus apron',152,52,(u,v)=>{
      const x=mix(-4.9,4.36,u),z=mix(5.47,.38,v);
      const y=-2.796+.059*sin(7*x+5*z)+.115*(n(x*4,z*4)-.5)+.22*v**10;
      return [x,y,z,C(0x483939).multiplyScalar(.56+n(2*x,2*z)),x,z];
    },stone(0xffffff,.91,.09));
    floor.position.y=-3.28;
    const ash=batch(pit,'loose foreground pumice',488,new T.IcosahedronGeometry(1,0),stone(0x443938,.84,.025),true);
    for(let i=0;i<ash.count;i++){
      const s=.008+R()**3*.139;
      at(ash,i,mix(-4,4,R()),-2.735+R()*.05,.92+R()*3.43,s*1.41,s*.88,s*.67,R(),R(),R());
    }
    const bounce=light(pit,0xff3d06,4.1,5,0,-.8,1.45);
    light(pit,0xff5407,2.1,3.4,2.3,-1,1.2);
    light(pit,0x68ceff,2.35,3.8,-.25,1.53,.39);
    floor.visible=opt.sweep;
    const glow=[];
    pit.traverse(o=>{if(o.isMesh&&o.material.emissiveMap)glow.push([o.material,o.material.emissiveIntensity])});
    return {front,bed,roof,bounce,quench,glow};
  }

  function makeImpact(){
    const nozzleOnly=type==='nozzle';
    const layer=nozzleOnly?null:makeCut();
    // A diagonal pressure stream with a solid blue heart and torn white ribbons.
    const source=V(1.59,3.37,-.37),sink=V(-.16,.54,.04),axis=source.clone().sub(sink).normalize();
    const nozzle=new T.Group();pit.add(nozzle);nozzle.position.copy(source);
    nozzle.quaternion.setFromUnitVectors(V(0,1,0),axis);
    const brass=mat(opt.brass,{metalness:.8,roughness:.29,bumpMap:rock,bumpScale:.006});
    const steel=mat(0x54626d,{metalness:.89,roughness:.29});
    const rubber=stone(0x252731,.52,.014);
    function barrel(r,s,h,y,m){
      const o=add(nozzle,'machined nozzle',new T.CylinderGeometry(r,s,h,48),m);o.position.y=y;
    }
    barrel(.23,.18,.59,.29,steel);barrel(.264,.22,.21,.6,brass);
    barrel(.285,.285,2.4,1.9,rubber);
    for(const [h,r] of [[.032,.201],[.45,.24],[.53,.252],[.71,.305],[.84,.30]])barrel(r,r,.042,h,brass);
    for(let i=0;i<14;i++){
      const a=TAU*i/14;
      const rib=add(nozzle,'valve flute',new T.CylinderGeometry(.013,.012,.164,16),brass);
      rib.position.set(.254*cos(a),.619,.254*sin(a));
    }
    // A single rigid grip follows the brass barrel in both views. All dimensions
    // are in the enlarged insert's local nozzle coordinates, with +Y up the hose.
    function holdNozzle(barrel){
      const glove=new T.Group();glove.name='lead nozzle grip';barrel.add(glove);
      const gauntlet=mat(0x493529,{roughness:.66,bumpMap:rock,bumpScale:.005});
      const leather=mat(0x634936,{roughness:.55,bumpMap:rock,bumpScale:.004});
      const black=mat(0x171d24,{roughness:.47,bumpMap:rock,bumpScale:.004});
      const jacket=mat(opt.sleeve,{roughness:.74,bumpMap:rock,bumpScale:.009});
      const trim=mat(0xa6a694,{roughness:.49,metalness:.15});
      const tape=mat(0xdac98c,{roughness:.42,emissive:0x493922,emissiveIntensity:.21});
      const thread=mat(0xa28763,{roughness:.77});
      const ball=new T.SphereGeometry(1,24,16);
      function pad(name,m,x,y,z,w,h,d,angle=0){
        const o=add(glove,name,ball,m);o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.z=angle;return o;
      }
      function seam(name,m,pts,r){
        const path=new T.CatmullRomCurve3(pts.map(p=>V(...p)));
        return add(glove,name,new T.TubeGeometry(path,17,r,8),m);
      }
      // A ribbed hose continues through the cuff crop.
      for(let i=0;i<9;i++){
        const rib=add(glove,'hose binding',new T.TorusGeometry(.286,.007,6,36),black);
        rib.rotation.x=PI/2;rib.position.y=1.43+.094*i;
      }
      pad('palm heel',gauntlet,-.342,1.062,-.002,.224,.409,.272,-.255);
      pad('thumb root',leather,-.221,.957,-.25,.236,.227,.157);
      seam('opposed thumb',gauntlet,[[-.32,1.055,-.184],[-.177,.857,-.29],[.085,.754,-.346],[.295,.669,-.188],[.334,.605,-.035]],.11);
      pad('thumb pad',black,.325,.614,-.054,.104,.128,.129,-.33);
      // Each finger wraps around the near side of the hose. Raised piping and
      // the darker fingertip preserve the separation when reduced to phone size.
      for(let i=0;i<4;i++){
        const rad=[.085,.09,.084,.074][i],h=[.78,.947,1.121,1.277][i];
        const last=[1.11,1.36,1.22,.91][i],first=-1.263+i*.019;
        function digit(a,e=0){
          const f=(a-first)/(last-first),rho=.279+rad+.007*cos(4.5*a+i*.37)+e;
          return [rho*sin(a),h+.024*sin(f*PI)+(.03-i*.024)*f,rho*cos(a)];
        }
        const pts=Array.from({length:11},(_,j)=>digit(mix(first,last,j/10)));
        const name='curled finger '+i;
        seam(name,leather,pts,rad);
        pad('knuckle '+i,gauntlet,...digit(first+.09),rad*1.36,rad*1.04,rad*1.2);
        const tip=Array.from({length:5},(_,j)=>digit(last-.54+.135*j));
        seam('reinforced finger '+i,black,tip,rad*1.025);
        pad('fingertip '+i,black,...digit(last),rad*1.029,rad*1.016,rad*1.068);
        seam('stitched finger welt',thread,Array.from({length:7},(_,j)=>{
          const p=digit(mix(first+.15,last-.54,j/6),rad*.81);p[1]-=.52*rad;return p;
        }),.0059);
      }
      // Elliptical sections overlap at the wrist. The reflective trim follows
      // the sleeve folds instead of sitting on a separate flat strip.
      function band(name,m,rows,wrinkle){
        const g=new T.BufferGeometry(),verts=[],uv=[],ix=[];
        for(let j=0;j<rows.length;j++){
          const [y,x,z,w,d]=rows[j];
          for(let i=0;i<=40;i++){
            const a=TAU*i/40,k=1+wrinkle*(sin(7*a+4*y)+.44*sin(12*a-7*y));
            verts.push(x+w*sin(a)*k,y+.041*sin(a),z+d*cos(a)*k);
            uv.push(i/40,y);
            const t=j*41+i;if(i*j)ix.push(t-42,t-41,t,t-42,t,t-1);
          }
        }
        g.setAttribute('position',new T.Float32BufferAttribute(verts,3));
        g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
        g.setIndex(ix);g.computeVertexNormals();m.side=T.DoubleSide;
        return add(glove,name,g,m);
      }
      band('leather wrist',gauntlet,[[1.119,-.365,-.017,.221,.209],[1.259,-.398,-.014,.266,.239],[1.384,-.456,.01,.269,.268],[1.48,-.507,.03,.29,.269]],.024);
      band('gathered cuff',black,[[1.316,-.431,.005,.264,.248],[1.365,-.439,.011,.298,.286],[1.464,-.491,.024,.314,.298],[1.52,-.508,.046,.319,.276]],.027);
      band('connected sleeve',jacket,[[1.406,-.472,.036,.275,.26],[1.488,-.513,.037,.31,.277],[1.543,-.536,.043,.375,.327],[1.593,-.558,.055,.346,.305],[1.682,-.588,.06,.347,.33],[1.834,-.609,.074,.354,.342],[1.927,-.621,.082,.388,.378],[2.012,-.639,.098,.352,.35],[2.139,-.652,.12,.408,.388],[2.494,-.648,.15,.41,.38],[3.3,-.56,.19,.439,.418]],.042);
      band('silver cuff trim',trim,[[1.626,-.576,.052,.372,.348],[1.674,-.589,.06,.372,.349],[1.846,-.61,.074,.379,.362]],.038);
      band('reflective cuff',tape,[[1.662,-.581,.056,.38,.361],[1.739,-.597,.062,.378,.359],[1.815,-.607,.07,.386,.371]],.035);
      light(glove,0xffd5a4,2.1,3.8,-1.12,.66,1.83);
      return glove;
    }
    const grip=holdNozzle(nozzle);
    const fluid=tex(256,(u,v)=>{
      const g=n(64*u+.91*sin(TAU*v)+.8*n(8*u,8*v,8),8*v,64);
      return [13+223*g*g,109+153*g,184+129*g];
    });
    const pearly=mat(0xdaefff,{roughness:.16,emissive:0x9befff,emissiveIntensity:.42});
    const jet=grid(pit,'pressure jet',54,112,(u,v)=>{
      const a=TAU*u,g=.136+.048*v+.17*v**9+.024*v*sin(7*a+22*v)+.014*sin(3*a+17*v);
      const x=mix(source.x,sink.x,v)-.095*sin(PI*v);
      const y=mix(source.y,sink.y,v)+.074*sin(PI*v);
      const z=mix(source.z,sink.z,v);
      return [x+g*.86*cos(a),y-g*.51*cos(a),z+g*sin(a),C(0xeaffff),u,v];
    },mat(0xddffff,{map:fluid,roughness:.16,emissive:0x2479ab,emissiveIntensity:.34,side:T.DoubleSide}));
    const plume=batch(pit,'impact spray',148,new T.IcosahedronGeometry(1,1),pearly);
    const drops=Array.from({length:plume.count},(_,i)=>[R(),TAU*R(),.53+R()*1.14,.28+R()*.76,.009+.044*R()**2]);
    const pearls=batch(pit,'jet ligaments',71,new T.IcosahedronGeometry(1,1),pearly);
    const strays=Array.from({length:pearls.count},()=>[R(),R()*TAU,.004+.017*R(),.019+.15*R()]);
    const jetBase=jet.geometry.attributes.position.array.slice();
    const sprayPoints=nozzleOnly?null:(()=>{
      const flecks=batch(pit,'sheared incandescent lenses',104,new T.IcosahedronGeometry(1,1),
        mat(0xe74100,{emissive:0xff870e,emissiveIntensity:2.6}));
      const lenses=Array.from({length:flecks.count},()=>[R(),R(),.017+R()**3*.17]);
      return {flecks,lenses};
    })();
    if(nozzleOnly)pit.position.copy(source).negate();
    if(opt.steam){
      billows(pit,21,-.19,.54,-.22,1.03,false);
      billows(pit,8,-.25,.48,.12,.44,false);
    }
    let inclusions,sediments;
    function finish(){
      if(nozzleOnly)return;
      // Advect cooler inclusions against the streamlines near the two cut edges.
      inclusions=batch(pit,'entrained clinker',126,new T.IcosahedronGeometry(1,0),
        mat(0x501703,{roughness:.89,emissive:0xc61600,emissiveIntensity:.23}));
      sediments=Array.from({length:inclusions.count},()=>[R(),R()**2,.018+R()**3*.17]);
    }
    function setPressure(value){
      // Scale only the cross section, keeping the stream at the two anchors.
      const p=jet.geometry.attributes.position;
      for(let i=0;i<p.count;i++){
        const v=Math.floor(i/55)/112,k=i*3;
        const x=mix(source.x,sink.x,v)-.095*sin(PI*v);
        const y=mix(source.y,sink.y,v)+.074*sin(PI*v);
        const z=mix(source.z,sink.z,v);
        p.setXYZ(i,mix(x,jetBase[k],value),mix(y,jetBase[k+1],value),mix(z,jetBase[k+2],value));
      }
      p.needsUpdate=true;
    }
    function water(u,pressure){
      setPressure(pressure);
        fluid.offset.y=-u*3.21;
        for(let i=0;i<plume.count;i++){
          const [o,a,r,h,s]=drops[i],v=mod(o+u*3.15);
          const x=sink.x+cos(a)*r*v-.51*v,z=sink.z+sin(a)*r*v;
          const y=sink.y+.09+4*h*v*(1-v);
          const l=pressure*s*(.25+.75*sin(PI*v));
          at(plume,i,x,y,z,l,l*2.35,l*.89,0,-a,-Math.atan2(r,4*h*(1-2*v)));
        }
        for(let i=0;i<pearls.count;i++){
          const [o,a,r,l]=strays[i],v=mod(o+u*5.13);
          const d=pressure*(.142+.076*v+.26*(v**7));
          const x=mix(source.x,sink.x,v)-.095*sin(PI*v)+d*.86*cos(a);
          const y=mix(source.y,sink.y,v)+.074*sin(PI*v)-d*.51*cos(a);
          const z=mix(source.z,sink.z,v)+d*sin(a);
          at(pearls,i,x,y,z,r,l*sin(PI*v)+.002,r,-.12,0,-.55);
        }
      plume.instanceMatrix.needsUpdate=pearls.instanceMatrix.needsUpdate=true;
    }
    function freeze(u,growth,heat){
      const {bed,roof,front,bounce,glow,quench}=layer,{flecks,lenses}=sprayPoints;
        for(let i=0;i<sediments.length;i++){
          const [o,v,s]=sediments[i],x=mix(-4.3,3.2,mod(o+.177*u));
          const y=i%2?bed(x)+v*.41:roof(x)-v*.35;
          at(inclusions,i,x,y,front(x)+.052,s,s*.45,s*.33,0,0,.32*sin(4*x+5*v));
        }
        inclusions.instanceMatrix.needsUpdate=true;
        quench(growth);
        current.offset.set(-u*.292,.023*sin(3.2*u));
        for(let i=0;i<flecks.count;i++){
          const [t,v,s]=lenses[i],x=mix(-4.3,3.2,mod(t+.32*u));
          const y=mix(bed(x),roof(x),v*.8+.1);
          at(flecks,i,x,y,front(x)+.068,s,s*.115,s*.094,0,0,.12*sin(2.4*x+v));
        }
      flecks.instanceMatrix.needsUpdate=true;
      bounce.intensity=heat*(4.2+.22*cos(u*21));
      for(const [m,power] of glow)m.emissiveIntensity=power*heat;
    }
    function poseImpact(view,u,phase,camera,state){
      const h=smooth(u),v=.24*u+.76*h;
      const section=view==='section',show=state.nozzle??(nozzleOnly||opt.nozzle&&!section);
      const spray=state.spray??(view!=='grip'&&opt.spray);
      const pressure=range(number(state.pressure,opt.pressure),0,1.55);
      nozzle.visible=show;
      grip.visible=state.hand??opt.hand;
      grip.rotation.y=number(state.twist,-.71*v);
      jet.visible=plume.visible=pearls.visible=show&&spray&&pressure>0;
      water(phase,pressure);
      mist(phase);
      for(const puff of smoke)if(puff.o.parent===pit)puff.o.visible=state.steam??opt.steam;
      if(nozzleOnly){
        const near=view==='grip';
        const target=near?V(.52,.96,-.11):V(-.677,-.93,.19);
        return aim(camera,target,target,near?2.23-.47*v:4.7-.58*v,.29-.23*v,.254+.068*v,48,7.44);
      }
      const heat=range(number(state.heat,opt.heat),0,1.8);
      const growth=clip(number(state.growth,preset?.485+.515*u:u));
      fire.offset.x=-phase*.59;freeze(phase,growth,heat);
      if(section)return aim(camera,V(-.18,-.42,.16),V(0,-.52,.47),5.78-.77*v,.317-.32*v,.21+.12*v,43,8.7);
      const target=V(-.07,.51+.11*v,0);
      const hit=V(.15,1.19,.01).lerp(V(0,-.43,.57),smooth((u-.04)/.52));
      return aim(camera,target,hit,6.48-.83*v,.29-.23*v,.254+.068*v,48,8.7);
    }
    return {finish,pose:poseImpact};
  }


  function makePipes(){
    // Parallel heated mains. Each wall has an inner surface, two rim faces,
    // a rear shoulder and a sectioned front lip. The two empty edges have fused.
    const terrain=(x,z)=>-.024+.032*sin(3*x+z*2)+.044*(n(x*2,z*2)-.5);
    if(opt.terrain){
      cover(mains,-6,6,-17,6,terrain,.056,lava(1.38));
      plates(mains,-6,6,-17,6,.53,terrain,.13,false);
      const rubble=batch(mains,'angular ash and cooled crust',647,new T.DodecahedronGeometry(1,0),stone(0xffffff,.81,.053),true);
      for(let i=0;i<rubble.count;i++){
        const x=(R()-.5)*8,z=-10+R()*16;
        const size=.017+R()**4*(abs(abs(x)-.99)<.76&&z<2?.046:.235);
        at(rubble,i,x,terrain(x,z)+.043,z,size*1.41,size*.69,size,R(),R(),R());
        rubble.setColorAt(i,C(0x393336).multiplyScalar(.46+R()*.87));
      }
    }
    const dry=new T.Group();mains.add(dry);
    const wet=new T.Group(),water=new T.Group();mains.add(wet);wet.add(water);
    dry.name='deformable main';wet.name='intact main';water.name='liquid charge';
    if(opt.terrain){
      // Continue the sloping lava field beyond the close rack, including the off-axis corners.
      grid(mains,'distant clinker',108,104,(u,v)=>{
        const x=mix(-45,40,u),z=mix(13,-52,v);
        const q=smooth((abs(x)-5.9)*.54)+smooth((-z-16.5)*.24);
        const y=-.204-min(1,q)*(.159+.39*n(x*.92,z*.97));
        return [x,y,z,C(0x332b30).multiplyScalar(.52+.86*n(x,z)),x*.48,z*.5];
      },stone(0xffffff,.82,.133),false);
    }
    const tubeR=.812,za=1.88,zb=-4.57;
    const start=(x)=>x*.991;
    const joint=z=>smooth((z+4.40)/.19)*smooth((1.27-z)/.20);
    // Angle is measured from the top of each barrel, clockwise as seen from the open end.
    let melt=1;
    function pipePoint(side,z,a,r,cap=false){
      const hot=side<0;
      const g=hot?melt*smooth((z+3.01)/2.86):0;
      const kink=exp(-((z+.87)**2)*1.47);
      const axial=.026*sin(9*z+a*3)+.039*sin(4*z-a*3)+.025*sin(8*a+z)+.015*sin(19*a+3*z);
      const x=start(side)-g*.083*sin(3*z)+r*sin(a)*(1+g*(.086+axial));
      const radius=1-g*(.44+.254*kink+.054*sin(4*z));
      let y=tubeR+.026+r*cos(a);
      y=y*radius+g*(.053+axial*.88-.077*cos(2*a)*kink+.064*sin(4*a+z));
      const zz=z+(cap?g*(.092*cos(a*3)+.042*sin(11*a)):.015*g*sin(a*8+z*4));
      return [x,max(y,.059),zz];
    }
    const plastic=(rough)=>mat(0xffffff,{roughness:rough,side:T.DoubleSide,bumpMap:rock,bumpScale:.011});
    const walls=[];
    function wall(root,name,nx,ny,sample,material){
      melt=1;
      const o=grid(root,name,nx,ny,sample,material);
      if(root!==dry)return o;
      // Keep a single indexed wall and interpolate its full and collapsed profiles.
      const g=o.geometry,collapsed=g.attributes.position.clone(),normal=g.attributes.normal.clone();
      melt=0;
      for(let i=0;i<=nx;i++)for(let j=0;j<=ny;j++){
        const [x,y,z]=sample(i/nx,j/ny);g.attributes.position.setXYZ(j*(nx+1)+i,x,y,z);
      }
      melt=1;
      g.computeVertexNormals();
      g.morphAttributes.position=[collapsed];g.morphAttributes.normal=[normal];
      o.updateMorphTargets();walls.push(o);
      return o;
    }
    function main(side){
      const hot=side<0,root=hot?dry:wet,angle=z=>opt.open?(hot?1.09:1.14)*joint(z):0;
      const A=(u,z)=>mix(angle(z),TAU-angle(z),u);
      const pos=(z,a,r)=>pipePoint(side,z,a,r,z===za);
      for(const outer of [true,false]){
        wall(root,(hot?'scorched':'cooled')+(outer?' barrel':' bore'),104,142,(u,v)=>{
          const z=mix(zb,za,v),a=A(outer?1-u:u,z);
          const r=(outer?tubeR:.674)+(outer?.0026*sin(89*z):0);
          const p=pos(z,a,r);
          const c=C(outer?opt.casing:0x0b121a);
          const rim=hot?smooth((.35-min(u,1-u)*7)*3)*joint(z):0;
          if(hot){
            const cinder=n(7*u,4*z)*.54+n(21*u,21*z)*.46;
            c.lerp(C(0x69625b),.48*cinder).lerp(C(0x802301),rim*cinder);
            if(!outer)c.multiplyScalar(.31);
          }
          if(!hot&&!outer)c.lerp(C(0x005888),.37);
          c.multiplyScalar(.4+.65*smooth(p[1]*3));
          return [...p,c,u*4,z*.78];
        },plastic(hot?.65:.33));
      }
      if(opt.open)for(const s of [-1,1]){
        wall(root,'sawn channel',5,144,(u,v)=>{
          const z=mix(zb,za,v),a=s*angle(z);
          const c=C(hot?0x5d4333:0x48515e).multiplyScalar(.69+.26*cos(4*z)+.27*n(10*u,15*z));
          return [...pos(z,a,mix(.674,tubeR,u)),c,z*1.6,u*.18];
        },plastic(.62));
      }
      for(const z of [za,zb]){
        wall(root,'end grain',100,8,(u,v)=>{
          const a=u*TAU;
          const c=C(hot?0x59423c:0x40464e).multiplyScalar(.7+.42*n(u*25,v*4)+.39*abs(cos(PI*v)));
          return [...pos(z,a,mix(.674,tubeR,v)),c,5*u,v*.28];
        },plastic(.55));
      }
      // A soft occlusion band seats the main over the hot fissures.
      const shade=grid(root,'contact',16,64,(u,v)=>{
        const x=start(side)+mix(-1.07,1.07,u),z=mix(zb-.04,za+.09,v);
        return [x,opt.terrain?terrain(x,z)+.062:.003,z,C(0xffffff),u,v];
      },new T.MeshBasicMaterial({side:T.DoubleSide,color:0x130c11,transparent:true,depthWrite:false,
        alphaMap:tex(64,(u,v)=>[255,226*sin(u*PI)**1.56*smooth(v*24)*smooth((1-v)*24),255],false,false)}),false);
      shade.receiveShadow=false;
    }
    main(-1);main(1);
    // Water volume occupies the full bore. A light caustic breaks up its polished cut.
    const caustic=tex(256,(x,y)=>{
      const p=n(8*x,8*y,8),q=n(16*x,16*y,16);
      const k=pow(1-abs(sin(TAU*(p*.75+q*.16+.17))),6);
      return [8+154*k,98+86*p+83*k,187+98*p+77*k];
    });
    const aqua=mat(opt.water,{map:caustic,emissiveMap:caustic,emissive:0x35b9ff,emissiveIntensity:.79,
      metalness:.025,roughness:.21,side:T.DoubleSide});
    const cap=grid(water,'blue meniscus',90,43,(u,v)=>{
      const r=.675*v,a=TAU*u;
      const p=pipePoint(1,za+.006,a,r);p[2]+=.041*(1-v*v);
      return [...p,C(0xbaf4ff).multiplyScalar(1-.48*v**4),p[0]*.71,p[1]*.61];
    },aqua,false);
    const volume=grid(water,'seawater',80,84,(u,v)=>{
      const z=mix(zb,za,v),a=TAU*u;
      return [...pipePoint(1,z,a,.673+.005*sin(4*a+8*z)),C(0xffffff),u*2,z*.33];
    },aqua,false);
    const bubble=batch(water,'air beads',count(opt.bubbles,1,180),new T.SphereGeometry(1,10,7),mat(0xb6f8ff,
      {roughness:.13,emissive:0x17a5cc,emissiveIntensity:.47}));
    const beads=Array.from({length:bubble.count},()=>[R(),R(),.009+.037*R()**3]);
    const guide=new T.Shape();
    guide.moveTo(-.078,.41);
    for(const [x,y] of [[.078,.41],[.078,-.01],[.231,-.01],[0,-.39],[-.231,-.01],[-.078,-.01]])guide.lineTo(x,y);
    guide.closePath();
    const pointer=new T.ExtrudeGeometry(guide,{depth:.028,bevelThickness:.013,bevelSize:.014,bevelSegments:2});
    const arrows=[];
    for(let i=0;i<count(opt.arrows,0,8);i++){
      const o=add(water,'flow arrow',pointer,mat(0xf1ffff,{emissive:0x9ef8ff,emissiveIntensity:.87,roughness:.28}));
      o.rotation.x=-PI/2;arrows.push(o);
    }
    const emberData=[];
    const cinders=batch(dry,'melt beads',91,new T.IcosahedronGeometry(1,1),
      mat(0x671900,{roughness:.68,emissive:0xff4706,emissiveIntensity:1.43}));
    for(let i=0;i<cinders.count;i++){
      const z=i<65?mix(-2.39,1.12,R()):za;
      const a=i<65?1.09*(i%2?1:-1):TAU*R();
      const radius=mix(.688,.793,R());
      const s=.008+R()**3*.034;
      emberData.push([z,a,radius,s,R()*.15]);
      cinders.setColorAt(i,C(0xff7623).multiplyScalar(.45+R()*.65));
    }
    bubble.visible=opt.bubbles>0;
    if(opt.steam){
      billows(dry,12,-1.11,.75,-.57,.63,true);
      billows(dry,7,-1.41,.4,1.17,.37,true);
      billows(mains,9,1.862,.395,.47,.435,false);
      billows(mains,10,1.55,.47,-2.61,.71,false);
    }
    const bedGlow=opt.terrain?mains.getObjectByName('fissures').material:null;
    const hotLip=light(dry,0xff3d06,2.4,2.9,-1.18,.58,2.69);
    const hotBase=light(dry,0xff5609,3.2,3.8,-1.75,1.33,-.74);
    const reflected=light(water,0x52dfff,1.65,3,1.8,1.68,.73);
    // Clip each ring to its current free surface, always from the full shapes.
    const filled=[cap,volume].map(({geometry:g})=>({g,base:g.attributes.position.array.slice()}));
    let lastFill=1;
    function flow(u,fill,damage,heat){
      melt=clip(number(damage,.075+.925*smooth((u-.031)/.82)));
      const level=.164+1.348*fill;
      const halfWidth=fill<.5?sqrt(max(0,.674**2-(.838-level)**2)):.678;
      water.visible=fill>0;
      if(fill!==lastFill){
        for(const {g,base} of filled){
          const p=g.attributes.position;
          for(let i=0;i<p.count;i++){
            const x=base[3*i],y=base[3*i+1];
            p.setXY(i,fill>=.5?x:range(x,.991-halfWidth,.991+halfWidth),fill===1?y:min(level,y));
          }
          p.needsUpdate=true;g.computeVertexNormals();
        }
        lastFill=fill;
      }
      reflected.intensity=fill*(preset?1.65:.46);
      if(bedGlow)bedGlow.emissiveIntensity=1.38*heat;
      hotLip.visible=hotBase.visible=heat>0;
      hotLip.intensity=2.4*heat;hotBase.intensity=3.2*heat;
      cinders.visible=heat>0&&melt>0;
      for(const o of walls)o.morphTargetInfluences[0]=melt;
      for(let i=0;i<cinders.count;i++){
        const [z,a,r,r0,r1]=emberData[i],s=r0*(.18+.82*melt);
        const [x,y,k]=pipePoint(-1,z,a,r,z===za);
        at(cinders,i,x,y+.012,k+.015,s,s*.71,s*(i<65?3.7:1.05),r1,0,0);
      }
      cinders.instanceMatrix.needsUpdate=true;
      cinders.material.emissiveIntensity=heat*(.1+melt*(1.61+.28*sin(23*u)));
      for(const info of smoke)if(info.o.parent===dry)info.o.material.opacity*=melt;
      caustic.offset.y=-u*.96;
      arrows.forEach((o,i)=>{
        const v=mod(i/arrows.length+u*.44+.014),s=smooth(v*10)*smooth((1-v)*10);
        o.visible=opt.open&&fill>.05;
        o.position.set(start(1),level+.053,mix(-3.92,.74,v));
        o.scale.setScalar(.004+s*.996);
      });
      for(let i=0;i<bubble.count;i++){
        const [s,f,r]=beads[i],v=mod(s+u*.52);
        const a=i<48?(f-.5)*1.97:TAU*f;
        const pt=i<48?pipePoint(1,mix(-4.24,1.12,v),a,.677):
                      pipePoint(1,za+.052,a+.29*u,.627*sqrt(s)*(.95+.05*sin(TAU*v)));
        const w=i<48?r*sin(PI*v)**.36:r*(.77+.22*sin(14*u+f*TAU));
        if(fill<1){
          pt[0]=range(pt[0],.991-halfWidth,.991+halfWidth);
          pt[1]=min(pt[1],level-.006);
        }
        at(bubble,i,...pt,w,w,w*1.36);
      }
      bubble.instanceMatrix.needsUpdate=true;
    }
    return function pipePose(view,u,phase,camera,state){
      const insert=view==='flow',single=view==='single';
      const one=single||view==='empty'||view==='compare'&&count(state.count??opt.count,1,2)===1;
      dry.visible=view==='empty'||view==='compare'&&!one;
      wet.visible=view!=='empty';
      mains.position.x=one?(wet.visible?-.991:.991):0;
      if(fire)fire.offset.x=-phase*.29;
      mist(phase);
      for(const {o} of smoke)if(o.parent===mains)o.visible=wet.visible;
      flow(phase,clip(number(state.fill,opt.fill)),state.damage??opt.damage,range(number(state.heat,opt.heat),0,1.6));
      const v=.24*u+.76*smooth(u);
      if(one)return aim(camera,V(0,.68,-.29),V(0,.76,1.48),3.48-.45*v,-.23+.46*v,.62-.07*v,41,7.77);
      if(insert){
        const target=V(.931+.112*v,1.072-.249*v,1.014+.532*v);
        const point=V(1.1,1.51,-.14).lerp(V(1,.93,1.91),smooth((u-.12)/.58));
        return aim(camera,target,point,2.846-.625*v,.247+.287*v,.566-.263*v,27,5.86);
      }
      const target=V(.026*v,.69,-.296+.19*v);
      const point=V(-1,.739,1.13).lerp(V(1,1.25,1.19),smooth((u-.31)/.61));
      return aim(camera,target,point,5.331-.296*v,-.054+.068*v,.814-.093*v,47,9.55);
    };
  }


  function makeVehicle(){

    // 1970s crawler. Local +X is travel, Y is the surface normal, Z crosses the blade.
    function group(parent,name,x=0,y=0,z=0){
      const o=new T.Group();o.name=name;o.position.set(x,y,z);parent.add(o);return o;
    }
    const bank=group(scene,'lava shelf'),rig=vehicle?group(bank,'crawler'):new T.Group(),hull=group(rig,'engine and cab');
    const blade=group(rig,'mouldboard'),steelLoad=group(vehicle||detached?blade:bank,'steel water main'),tow=group(rig,'plastic main');
    bank.rotation.z=vehicle?number(opt.slope,0):0;
    const cube=new T.BoxGeometry(1,1,1);
    // Fillet the edges of castings to carry a glint across the push.
    const rounded=new T.BoxGeometry(1,1,1,5,5,5);
    {
      // Keep broad faces perfectly flat and match normals at the six UV seams.
      const {position:p,normal,uv}=rounded.attributes,q=new T.Vector3(),a=new T.Vector3();
      const remap=t=>Math.sign(t)*(abs(t)>.4?.5:abs(t)>.2?.476:.452);
      for(let i=0;i<p.count;i++){
        q.fromBufferAttribute(p,i);q.set(remap(q.x),remap(q.y),remap(q.z));
        a.copy(q).clampScalar(-.456,.456);
        q.sub(a).normalize();normal.setXYZ(i,q.x,q.y,q.z);
        q.multiplyScalar(.044).add(a);p.setXYZ(i,q.x,q.y,q.z);
        uv.setXY(i,.5+remap(uv.getX(i)-.5),.5+remap(uv.getY(i)-.5));
      }
    }
    const cylinder=new T.CylinderGeometry(1,1,1,22),hexagon=new T.CylinderGeometry(1,1,1,6);
    const ball=new T.SphereGeometry(1,16,10),up=V(0,1,0);
    const records=new Map();
    function piece(root,g,m,x,y,z,a,b,c,q){
      const key=root.id+' '+m.id+' '+g.id;
      if(!records.has(key))records.set(key,{root,g,m,list:[]});
      dummy.position.set(x,y,z);dummy.scale.set(a,b,c);
      if(q?.isQuaternion)dummy.quaternion.copy(q);
      else dummy.rotation.set(...(q||[0,0,0]));
      dummy.updateMatrix();
      records.get(key).list.push(dummy.matrix.clone());
    }
    const block=(p,m,x,y,z,a,b,c,q)=>piece(p,max(a,b,c)>.57&&min(a,b,c)>.028?rounded:cube,m,x,y,z,a,b,c,q);
    const casting=(p,m,x,y,z,a,b,c,q)=>piece(p,rounded,m,x,y,z,a,b,c,q);
    const round=(p,m,x,y,z,a,b,c,q)=>piece(p,ball,m,x,y,z,a,b,c,q);
    function pin(p,m,a,b,r,g=cylinder){
      const A=V(...a),B=V(...b),c=A.clone().lerp(B,.5);
      piece(p,g,m,c.x,c.y,c.z,r,A.distanceTo(B),r,new T.Quaternion().setFromUnitVectors(up,B.sub(A).normalize()));
    }
    function line(root,name,pts,m,r,segments=16,sides=8){
      return add(root,name,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(a=>V(...a))),segments,r,sides,false),m);
    }
    function axle(p,m,x,y,z,r,w,g=cylinder){piece(p,g,m,x,y,z,r,w,r,[PI/2,0,0]);}
    // Paint oxidation and exposed steel collect around edges, louvers and bearings.
    const wear=tex(384,(u,v)=>{
      const a=n(6*u,5*v),s=n(53*u,49*v),b=n(113*u,119*v);
      const lip=smooth(1-17*min(u,1-u,v,1-v));
      const chip=smooth((lip*(s*.59+b*.41)-.44)*6);
      const run=smooth((n(u*62,2*v)+.19*a-.86)*4)*smooth((v-.41)*2.1);
      const level=206+47*(a-.5)+39*(b-.5)-run*49-chip*132-24*lip;
      return [level,level-8*chip,level-17*chip];
    },false);
    const enamel=mat(colour("paint",0xffac20),{roughness:.48,metalness:.31,map:wear,bumpMap:rock,bumpScale:.008});
    const worn=mat(0xba600d,{roughness:.68,metalness:.4,map:rock,bumpMap:rock,bumpScale:.013});
    const plate=mat(0x5e666e,{roughness:.5,metalness:.66,map:rock,bumpMap:rock,bumpScale:.019});
    const nickel=mat(0xcfdbde,{metalness:.82,roughness:.265,bumpMap:rock,bumpScale:.004});
    const black=mat(0x181b1f,{roughness:.52,metalness:.37,map:rock});
    const iron=mat(0x333139,{roughness:.67,metalness:.64,bumpMap:rock,bumpScale:.029});
    const red=mat(0x921b0a,{emissive:0xff2805,emissiveIntensity:1.04});
    const bulb=mat(0xffedb5,{emissive:0xffc267,emissiveIntensity:1.85});
    const glass=mat(0x26566c,{roughness:.26,metalness:.28,transparent:true,opacity:.61,depthWrite:false});
    const chrome=mat(0x89949a,{metalness:.74,roughness:.31,map:rock,bumpMap:rock,bumpScale:.005});
    const coat=mat(0x253442,{roughness:.78,map:rock}),boots=mat(0x171d24),hat=mat(0xe59a20,{roughness:.37});
    const stripe=mat(0xe3ce8d,{roughness:.41,emissive:0x493912,emissiveIntensity:.31});
    let move,drive;
    const L=range(number(opt.wheelbase,3.18),2.6,3.36)*.5;
    const roll=v=>2.824-.193*sin(v*PI)-.094*v;
    const leather=mat(0x533527,{roughness:.66});
    if(vehicle){
      casting(hull,iron,0,.91,0,4.18,.66,1.92);
      casting(hull,worn,-.03,1.41,0,4.31,.41,2.52);
      casting(hull,enamel,.94,1.99,0,1.99,.84,1.61);
      casting(hull,enamel,1.02,2.44,0,1.91,.094,1.67);
      casting(hull,iron,1.975,1.98,0,.068,.66,1.31);
      casting(hull,enamel,-1.62,1.93,0,.76,.98,1.87);
      casting(hull,black,-2.015,1.99,0,.073,.64,1.42);
      for(let i=-5;i<=5;i++){
        block(hull,plate,-2.06,2.01+i*.05,0,.048,.019,1.35,[0,0,.22]);
        block(hull,iron,2.015,1.98+i*.052,0,.048,.023,1.3);
      }
      const cab=group(hull,'operator cab',-.077,1.5*(1-.865),0);
      cab.scale.set(.88,.865,.885);
      casting(cab,black,-.637,2.05,0,1.53,.81,1.68);
      casting(cab,enamel,-.671,3.39,0,1.82,.16,2.085);
      casting(cab,iron,-.684,3.273,0,1.72,.079,1.94);
      for(const s of [-1,1]){
        casting(hull,enamel,-.03,1.42,s*1.225,4.41,.116,.724);
        casting(cab,black,-.679,1.57,s*.938,1.6,.19,.3);
        block(cab,glass,-.641,2.661,s*.88,1.43,1.16,.031);
        for(const x of [-1.398,.103]){
          block(cab,enamel,x,2.499,s*.877,.097,1.53,.098);
          block(cab,black,x+.052,2.52,s*.885,.022,1.49,.104);
        }
        block(cab,enamel,-.64,2.104,s*.883,1.488,.097,.063);
        block(cab,enamel,-.64,1.852,s*.868,1.488,.473,.079);
        block(cab,iron,-.94,2.66,s*.889,.028,1.13,.061);
        casting(cab,black,-1.125,2.03,s*.939,.203,.053,.063);
        for(const x of [-1.33,.034]){
          pin(cab,black,[x,1.55,s*1.27],[x,2.312,s*1.27],.034);
          pin(cab,black,[x,2.31,s*1.27],[x,2.41,s*.935],.034);
          block(cab,black,x,3.116,s*.997,.204,.221,.208);
          round(cab,bulb,x+(x<0?-.098:.098),3.116,s*.997,.034,.084,.085);
        }
        casting(hull,iron,-1.913,1.77,s*.895,.217,.254,.117);
        round(hull,red,-2.021,1.772,s*.909,.025,.085,.043);
        for(let i=0;i<15;i++)block(hull,black,.51+i*.082,2.047,s*.818,.033,.405,.032,[0,0,-.17]);
        for(let i=0;i<20;i++)block(hull,chrome,-1.88+R()*3.75,1.466,s*1.593,R()*.126+.012,.006+R()*.017,.008,[0,0,(R()-.5)*.49]);
      }
      for(const x of [-1.412,.124])block(cab,glass,x,2.633,0,.032,1.13,1.69);
      casting(cab,leather,-.865,2.31,0,.27,.87,.76);
      round(cab,coat,-.67,2.494,0,.266,.435,.276);
      round(cab,boots,-.632,2.921,0,.131,.154,.133);
      round(cab,hat,-.617,3.05,0,.165,.116,.162);
      round(cab,hat,-.591,3.026,0,.185,.023,.174);
      for(const s of [-1,1])pin(cab,coat,[-.54,2.65,s*.29],[-.154,2.36,s*.221],.091);
      pin(hull,iron,[1.22,2.4,.454],[1.22,3.45,.454],.076);
      pin(hull,plate,[1.22,2.5,.454],[1.22,3.01,.454],.123);
      pin(hull,black,[1.22,3.37,.454],[1.086,3.53,.454],.082);
      pin(hull,black,[.746,2.446,-.413],[.746,2.984,-.413],.089);
      round(hull,plate,.746,2.986,-.413,.155,.06,.155);
      const beacon=add(cab,'amber beacon',new T.CylinderGeometry(.075,.098,.167,20),
        mat(0xe66a0a,{emissive:0xff6605}));
      beacon.position.set(-1.102,3.541,.565);
      pin(cab,black,[-1.11,3.447,.565],[-1.11,3.486,.565],.12);
      pin(cab,black,[-1.207,3.451,-.6],[-1.38,4.23,-.592],.009);

      // The straight part of each tread at ground level runs opposite chassis motion.
      const rw=.555,cy=.652,N=count(opt.shoeCount,38,52),beltLength=4*L+TAU*rw;
      const shoes=batch(rig,'track shoe',2*N,rounded,plate,true);
      const grousers=batch(rig,'track cleat',2*N,cube,chrome,true);
      const pivots=batch(rig,'link pin',2*N,cylinder,iron,true);
      const bogies=[];
      for(const s of [-1,1]){
        casting(rig,black,0,cy,s*1.146,2*L+.296,.84,.511);
        for(const x of [-L,L]){
          axle(rig,iron,x,cy,s*1.146,.52,.52);
          axle(rig,worn,x,cy,s*1.412,.446,.14);
          axle(rig,iron,x,cy,s*1.479,.343,.066);
          axle(rig,chrome,x,cy,s*1.524,.18,.062);
          const hub=group(rig,'revolving sprocket',x,cy,s*1.56);bogies.push(hub);
          for(let j=0;j<10;j++)axle(hub,nickel,.278*cos(TAU*j/10),.278*sin(TAU*j/10),0,.037,.057,hexagon);
        }
        for(let j=-4;j<=4;j++){
          axle(rig,iron,j*.279,.317,s*1.28,.143,.41);
          axle(rig,chrome,j*.279,.324,s*1.501,.086,.036);
        }
        casting(rig,worn,0,.592,s*1.463,2.117,.285,.138);
        for(let i=0;i<9;i++)axle(rig,nickel,-.815+i*.2,.605,s*1.541,.029,.03,hexagon);
      }
      function belts(d){
        for(let i=0;i<N;i++){
          let k=mod(i/N+d/beltLength)*beltLength,x,y,q;
          if(k<2*L){x=-L+k;y=cy+rw;q=0;}
          else if(k<2*L+PI*rw){q=-(k-2*L)/rw;x=L-rw*sin(q);y=cy+rw*cos(q);}
          else if(k<4*L+PI*rw){x=3*L+PI*rw-k;y=cy-rw;q=-PI;}
          else {q=-PI-(k-4*L-PI*rw)/rw;x=-L-rw*sin(q);y=cy+rw*cos(q);}
          for(const s of [-1,1]){
            const j=i+(s>0?N:0);
            at(shoes,j,x,y,s*1.163,.204,.104,.757,0,0,q);
            at(grousers,j,x-.073*sin(q),y+.073*cos(q),s*1.163,.055,.048,.792,0,0,q);
            at(pivots,j,x+.092*cos(q),y+.092*sin(q),s*1.164,.036,.786,.036,PI/2,0,0);
          }
        }
        for(const o of [shoes,grousers,pivots])o.instanceMatrix.needsUpdate=true;
        for(const hub of bogies)hub.rotation.z=-d/rw;
      }

      // Curved mouldboard, cutting edge and a strapped temporary pipe saddle.
      for(const [k,m] of [[0,enamel],[-.095,worn]]){
        grid(blade,'rolled blade',42,17,(u,v)=>{
          const x=roll(v)+k,y=.119+1.328*v,z=(.5-u)*4.434;
          return [x,y,z,C(0xffffff).multiplyScalar(.69+.19*n(z*8,y*6)+.14*v),z*.64,y];
        },Object.assign(m.clone(),{side:T.DoubleSide}));
      }
      casting(blade,plate,2.833,.122,0,.165,.183,4.562,[0,0,.27]);
      casting(blade,enamel,2.686,1.438,0,.192,.144,4.56);
      for(let i=0;i<17;i++)pin(blade,nickel,[2.911,.133,-2.14+i*.265],[2.942,.133,-2.14+i*.265],.034,hexagon);
      const links=[];
      for(const s of [-1,1]){
        for(let i=0;i<12;i++){
          const a=i/12,b=(i+1)/12;
          pin(blade,plate,[roll(a)-.036,.119+a*1.328,s*2.188],[roll(b)-.036,.119+b*1.328,s*2.188],.078);
        }
        casting(blade,worn,2.493,.789,s*1.353,.23,1.189,.137,[0,0,.047]);
        axle(blade,black,2.407,.78,s*1.386,.154,.285);
        axle(blade,chrome,2.407,.78,s*1.563,.089,.092);
        const arm=add(rig,'lift link',rounded,enamel),ram=add(rig,'hydraulic cylinder',cylinder,worn),
          rod=add(rig,'polished piston',cylinder,nickel),boot=add(rig,'gland',cylinder,iron);
        links.push({s,arm,rod,ram,boot});
        axle(rig,worn,.221,.913,s*1.734,.142,.209);
        axle(rig,chrome,.221,.913,s*1.869,.083,.086);
        axle(rig,black,.964,1.793,s*1.16,.112,.155);
        line(hull,'braided hydraulic hose',[[.837,1.738,s*.78],[1.096,1.75,s*1.07],[1.331,1.628,s*1.24],[1.644,1.44,s*1.229]],black,.021);
      }
      function connect(o,a,b,r,w=r){
        o.position.copy(a).lerp(b,.5);o.scale.set(r,a.distanceTo(b),w);
        o.quaternion.setFromUnitVectors(up,b.clone().sub(a).normalize());
      }
      function lift(h){
        blade.position.y=h;
        for(const {s,arm,rod,ram,boot} of links){
          const a=V(.964,1.793,s*1.16),b=V(2.407,.78+h,s*1.386);
          const end=a.clone().addScaledVector(b.clone().sub(a).normalize(),.986);
          connect(rod,end,b,.064);connect(ram,a,end,.12);
          connect(boot,end.clone().lerp(a,.13),end,.142);
          connect(arm,V(.221,.913,s*1.734),V(2.502,.42+h,s*1.682),.162,.125);
        }
      }
      // The rod eyes share the pivot axle with the blade gussets.
      for(const s of [-1,1]){
        casting(blade,worn,2.526,.491,s*1.633,.239,.267,.218,[0,0,.32]);
        axle(blade,iron,2.502,.42,s*1.715,.114,.218);
        axle(blade,chrome,2.502,.42,s*1.852,.07,.069,hexagon);
        for(let i=0;i<24;i++){
          const v=n(i,76),span=.014+.111*n(i,27);
          const edge=2.62+.131*n(i,53);
          block(blade,i%3?iron:chrome,edge,1.505,s*(v*2.15),.011+.028*n(i,79),.007,span,[0,.08*sin(i),0]);
        }
        for(let i=0;i<11;i++){
          const x=-1.426+.748*n(i,97);
          block(hull,i%2?plate:iron,x,1.647+.028*n(i,54),s*.911,.013+.094*n(i,39),.006+.012*n(i,21),.006);
        }
      }
      move=(d,height,time)=>{
        lift(height);belts(d);
        hull.rotation.z=.014*sin(7*time)+.004*sin(26*time);
        beacon.material.emissiveIntensity=.33+1.96*pow(.5+.5*sin(time*9.15),5);
      };
    }
    const px=3.046,py=.765;
    const brushing=tex(384,(u,v)=>{
      const q=n(u*48,v*104),stain=smooth((n(u*15,v*27)+.14*q-.76)*7);
      const abrasion=145+75*q+22*sin(v*823)-14*n(u*5,v*13);
      return [abrasion-51*stain,abrasion-103*stain,abrasion-117*stain];
    });
    const pipeSteel=mat(opt.metal,{metalness:.72,roughness:.36,map:brushing,bumpMap:rock,bumpScale:.006});
    const boltCount=count(opt.boltCount,6,16),workIndex=count(opt.boltIndex,0,boltCount-1);
    const caution=mat(opt.bracket,{roughness:.43,metalness:.41,map:wear,bumpMap:rock,bumpScale:.004});
    const forged=mat(0x474349,{roughness:.42,metalness:.67,map:brushing,bumpMap:rock,bumpScale:.006});
    const topNut=group(steelLoad,'turning clamp nut');
    if(!detached){
      axle(steelLoad,pipeSteel,px,py,0,.25,4.398);
      for(const s of [-1,1]){
        axle(steelLoad,black,px,py,s*2.205,.204,.016);
        const lip=add(steelLoad,'bore lip',new T.TorusGeometry(.23,.021,9,38),nickel);
        lip.position.set(px,py,s*2.205);
        casting(steelLoad,worn,2.957,.47,s*.973,.824,.119,.201);
        casting(steelLoad,plate,3.319,.565,s*.973,.073,.178,.207);
        axle(steelLoad,iron,px,py,s*.973,.267,.119);
        line(steelLoad,'load tie',[[2.6,.47,s*.973],[2.772,.855,s*.973],[3.038,1.039,s*.973],[3.297,.858,s*.973],[3.309,.507,s*.973]],iron,.035);
      }
      axle(steelLoad,plate,px,py,1.686,.341,.084);
      axle(steelLoad,iron,px,py,1.757,.349,.061);
      axle(steelLoad,nickel,px,py,1.825,.356,.089);
      const flangeMap=tex(384,(u,v)=>{
        const x=u-.5,y=v-.5,r=Math.hypot(x,y),a=Math.atan2(y,x);
        const swirl=sin(480*r+.6*sin(27*a)),p=n(151*u,151*v),q=n(22*u,22*v);
        const rust=smooth((q*.59+.29*p+.11*cos(a*boltCount-.33*TAU)-.47)*6);
        const soot=smooth((.391-r)*26)+.56*smooth((r-.459)*33);
        const b=189+11*swirl+29*p-55*soot;
        return [b-55*rust,b-94*rust,b-121*rust];
      });
      const collarFace=add(steelLoad,'abraded flange',new T.RingGeometry(.247,.355,80),
        mat(0xe4e1da,{map:flangeMap,metalness:.68,roughness:.39,bumpMap:rock,bumpScale:.0033}));
      collarFace.position.set(px,py,1.8704);
      const seal=add(steelLoad,'wicking weld line',new T.TorusGeometry(.256,.009,8,72),iron);
      seal.position.set(px,py,1.873);
      const polished=add(steelLoad,'burnished flange rim',new T.TorusGeometry(.353,.004,6,72),nickel);
      polished.position.set(px,py,1.87);
      for(let i=0;i<boltCount;i++){
        const a=TAU*(i+.33)/boltCount,x=px+.302*cos(a),y=py+.302*sin(a);
        axle(steelLoad,iron,x,y,1.876,.039,.027);
        axle(steelLoad,nickel,x,y,1.89,.034,.005);
        if(i===workIndex){
          topNut.position.set(x,y,1.903);
          axle(topNut,chrome,0,0,0,.031,.048,hexagon);
        }else axle(steelLoad,chrome,x,y,1.903,.031,.048,hexagon);
        axle(steelLoad,iron,x,y,1.939,.015,.022);
        axle(steelLoad,black,x,y,1.628,.031,.042,hexagon);
      }

      // Removable saddle. The lower jaw occupies the exposed throat ahead of the
      // flange. Both feet are bolted to the rolled blade below the pipe centre.
      const saddle=group(steelLoad,'bolted pipe saddle');
      const burnished=mat(0xe3c7a2,{roughness:.34,metalness:.7});
      const linkStock=mat(0x99928a,{roughness:.39,metalness:.71,bumpMap:rock,bumpScale:.003});
      function cradle(root,z,sign){
        const y=py-.347,zc=z*sign;
        // The plate, gusset and padded lower half-clamp all carry the same load.
        casting(root,iron,2.658,.662,zc,.178,.786,.209,[0,0,.086]);
        casting(root,caution,2.684,.711,zc+.044*sign,.136,.74,.203,[0,0,.086]);
        casting(root,forged,3.012,y-.041,zc,.787,.17,.197);
        casting(root,caution,3.018,y,zc+.056*sign,.779,.126,.163);
        casting(root,worn,2.832,y+.156,zc,.492,.112,.156,[0,0,-.685]);
        casting(root,caution,3.375,y+.136,zc,.094,.36,.176,[0,0,-.207]);
        for(const [x,h] of [[2.668,.91],[2.685,.702],[2.718,y],[3.016,y],[3.362,y]]){
          axle(root,black,x,h,zc+.135*sign,.053,.031);
          axle(root,nickel,x,h,zc+.161*sign,.037,.039,hexagon);
        }
        const a=arr(),L=33;
        for(let i=0;i<L;i++){
          const angle=PI*(1.053+.894*i/(L-1)),u=cos(angle),v=sin(angle);
          for(const [r,d] of [[.25,-.064],[.25,.064],[.257,.082],[.302,.082],[.316,.064],[.316,-.064],[.302,-.082],[.257,-.082],[.25,-.064]]){
            const id=vertex(a,[px+r*u,py+r*v,zc+d],i/L,d*3,C(0xffffff));
            if(i>0&&id%9)a.i.push(id-10,id-9,id,id-10,id,id-1);
          }
        }
        surface(root,'padded lower clamp',a,Object.assign(forged.clone(),{side:T.DoubleSide}));
        // A diagonal run of alternating forged links sits on the exposed upper cheek.
        const upper=V(2.668,1.377,sign*2.174),lower=V(px-.208,py+.182,sign*2.046);
        casting(root,iron,2.672,1.318,sign*2.126,.177,.26,.119);
        axle(root,chrome,upper.x,upper.y,upper.z+sign*.026,.057,.16);
        axle(root,iron,lower.x,lower.y,lower.z,.064,.109);
        axle(root,burnished,lower.x,lower.y,lower.z+sign*.066,.043,.039,hexagon);
        const dir=lower.clone().sub(upper).normalize(),q=new T.Quaternion().setFromUnitVectors(up,dir);
        for(let i=0;i<8;i++){
          const c=upper.clone().lerp(lower,i/7);
          const rot=q.clone().multiply(new T.Quaternion().setFromAxisAngle(up,i%2?1.12:-.19));
          piece(root,link,linkStock,c.x,c.y,c.z,.048,.069,.056,rot);
        }
        // A taut top strap behind the bolted flange, visible in the quarter view.
        axle(root,caution,px,py,sign*1.471,.277,.139);
        for(const d of [-.067,.067])axle(root,iron,px,py,sign*(1.471+d),.283,.017);
        casting(root,iron,px+.214,py+.162,sign*1.47,.128,.097,.192,[0,0,.71]);
        axle(root,nickel,px+.253,py+.191,sign*1.488,.041,.197,hexagon);
        pin(root,forged,[2.65,.564,sign*1.472],[3.294,.554,sign*1.472],.051);
      }
      const link=new T.TorusGeometry(1,.265,7,18);
      cradle(saddle,2.054,1);cradle(saddle,2.054,-1);
    }
    // The head and the hand turn around the exposed stud. A socket extension
    // clears the mouth and carries the wrench in front of the steel lip.
    const tool=group(detached?bank:steelLoad,'socket tool');
    const workGrip=group(tool,'socket hand');
    const rubberGrip=mat(0x243139,{roughness:.56,bumpMap:rock,bumpScale:.006});
    const gloveHide=mat(0x704829,{roughness:.69,bumpMap:rock,bumpScale:.004});
    const jacket=mat(colour("jacket",0x273b4d),{roughness:.68,bumpMap:rock,bumpScale:.008});
    const shoulderBand=mat(0xe4cc85,{roughness:.48,emissive:0x594727,emissiveIntensity:.31});
    const studAngle=TAU*(workIndex+.33)/boltCount;
    const stud=V(px+.302*cos(studAngle),py+.302*sin(studAngle),1.898);
    axle(tool,iron,0,0,.041,.044,.101,hexagon);
    axle(tool,nickel,0,0,.076,.048,.098);
    axle(tool,iron,0,0,.119,.046,.023);
    axle(tool,nickel,0,0,.281,.027,.325);
    axle(tool,forged,0,0,.431,.046,.09);
    axle(tool,chrome,0,0,.479,.079,.077);
    axle(tool,nickel,0,0,.52,.064,.012);
    axle(tool,iron,0,0,.534,.03,.021,hexagon);
    casting(tool,nickel,.255,0,.481,.471,.067,.039);
    casting(tool,plate,.236,0,.502,.297,.032,.006);
    casting(tool,black,.51,0,.48,.317,.082,.064);
    casting(tool,caution,.508,0,.485,.284,.064,.062);
    for(const x of [.371,.667])casting(tool,nickel,x,0,.485,.021,.081,.068);
    // Four bent fingers and opposing thumb surround the insulated workGrip.
    workGrip.position.z=.485;
    round(workGrip,leather,.543,.039,-.026,.129,.081,.067);
    round(workGrip,gloveHide,.58,.074,.008,.123,.078,.073,[0,.06,.15]);
    for(let i=0;i<4;i++){
      const x=.443+.049*i,l=[.024,.026,.025,.023][i];
      const y=.023-.004*i;
      line(workGrip,'working finger '+i,[[x+.018,.081,-.019],[x,.059,.044],[x-.006,y,.059],[x-.003,-.037,.044],[x+.005,-.05,.006]],gloveHide,l,15,10);
      round(workGrip,rubberGrip,x,-.036,.039,l,l*1.22,l*.94);
      round(workGrip,leather,x+.009,.069,.033,l*1.16,l,l*1.37);
    }
    line(workGrip,'opposed working thumb',[[.612,.083,-.044],[.559,.033,-.074],[.491,-.024,-.062],[.471,-.052,-.015]],leather,.033,17,10);
    round(workGrip,rubberGrip,.47,-.047,-.021,.034,.033,.031);
    // The reaching arm comes from the cooled side of the shelf, outside the
    // blade travel. Each band follows the same section curve and seam direction.
    function sleeve(name,m,rows,wrinkle){
      const a=arr();
      for(let j=0;j<rows.length;j++){
        const [x,y,z,rx,ry]=rows[j];
        for(let i=0;i<=30;i++){
          const theta=TAU*i/30,w=1+wrinkle*(sin(7*theta+11*z)+.61*sin(13*theta+7*z));
          const dx=rx*cos(theta)*w,dy=ry*sin(theta)*w;
          const id=vertex(a,[x+dx,y+dy,z-.416*dx-.2*dy],i/30,z,C(0xffffff));
          if(i&&j)a.i.push(id-32,id-31,id,id-32,id,id-1);
        }
      }
      surface(workGrip,name,a,Object.assign(m.clone(),{side:T.DoubleSide}));
    }
    sleeve('glove cuff',rubberGrip,[[.569,.078,.011,.084,.067],[.608,.091,.077,.102,.091],
      [.632,.099,.136,.117,.098],[.653,.108,.166,.094,.086]],.026);
    sleeve('coat sleeve',jacket,[[.62,.092,.113,.09,.079],[.656,.108,.166,.132,.113],[.681,.122,.207,.142,.138],
      [.725,.142,.246,.13,.121],[.764,.151,.322,.14,.132],[.791,.168,.429,.169,.145],[.825,.202,.481,.143,.129],
      [.91,.237,.553,.17,.16],[1.04,.302,.76,.158,.17],[1.58,.42,1.611,.21,.195],[2.34,.5,2.72,.23,.23]],.061);
    sleeve('reflective sleeve band',shoulderBand,[[.722,.135,.232,.145,.145],[.752,.15,.278,.154,.149],
      [.776,.159,.334,.157,.149]],.027);
    if(!vehicle&&!detached)steelLoad.position.copy(stud).negate();
    const pivot=detached?V(0,0,0):stud;
    function torque(u,enabled,state,continuous=false){
      tool.visible=(state.tool??enabled)&&(!vehicle||continuous||u>.133&&u<.941);
      workGrip.visible=state.hand??opt.hand??true;
      const off=continuous?0:1-smooth((u-.14)/.218)+smooth((u-.79)/.14);
      const clear=smooth((off-.03)/.58);
      const turn=clip(number(state.turn,continuous?smooth(u):smooth((u-.372)/.365)));
      tool.position.copy(pivot).add(vehicle?V(-3.16*off*off,2.77*off*off,.419*clear+.75*off):V(-.12*off*off,.13*off*off,.17*clear+.1*off));
      const angle=range(number(opt.turnRadians,1.024),-PI,PI);
      topNut.rotation.z=-angle*turn+.029*sin(turn*PI*2);
      tool.rotation.z=2.431-angle*turn+.029*sin(turn*PI*2);
    }
    function toolPose(view,u,phase,camera,state){
      const on=view!=='mount',release=view==='loosen',continuous=view!=='tighten';
      torque(!on?0:release?1-u:u,on,state,continuous);
      const v=.34*u+.66*smooth(u);
      const target=on?V(-.156,.128,.33):V(-.112,-.17,-.50);
      return aim(camera,target,V(0,0,.063),on?1.64-.29*v:2.29-.48*v,
        .31+.36*v,.17+.092*v,32,4.27);
    }
    if(vehicle){
      // Twin bridle converges at the towing eye on a collared flexible main.
      casting(rig,plate,-1.908,.794,0,.36,.225,1.637);
      for(const s of [-1,1]){
        axle(rig,worn,-2.069,.792,s*.677,.113,.107);
        line(tow,'tension cable',[[-2.058,.796,s*.677],[-2.63,.536,s*.343],[-3.241,.36,0]],chrome,.048);
        line(tow,'tension wrap',[[-2.09,.815,s*.677],[-2.35,.704,s*.525]],plate,.069,6);
      }
      const eye=add(tow,'towing eye',new T.TorusGeometry(.099,.035,8,24),worn);
      eye.position.set(-3.211,.363,0);eye.rotation.x=PI/2;
      pin(tow,plate,[-3.833,.253,0],[-3.266,.253,0],.252);
      pin(tow,iron,[-3.642,.253,0],[-3.363,.253,0],.254);
      for(let i=0;i<9;i++){
        const a=TAU*i/9;
        pin(tow,chrome,[-3.272,.253+.173*sin(a),.173*cos(a)],[-3.222,.253+.173*sin(a),.173*cos(a)],.027,hexagon);
      }
      const flex=mat(0x171d24,{side:T.DoubleSide,metalness:.18,roughness:.36,bumpMap:rock,bumpScale:.004});
      const blackLine=grid(tow,'drawn water main',44,101,(u,v)=>{
        const x=-3.75-21*v,a=TAU*u,g=.241+.003*sin(x*23);
        return [x,.242+g*sin(a),g*cos(a),C(0xe8ecff),x*.7,u];
      },flex);
      const collars=[];
      for(const x of [-4.071,-9.6,-15.13]){
        const band=group(tow,'compression collar',x,.242,0);collars.push(band);
        for(const a of [-.09,0])pin(band,iron,[a,0,0],[a-.029,0,0],.252);
      }
      function bend(x,d){return smooth((-5-x)/5.5)*(.354*sin((d+x)*.54)+.028*sin(3*x+d*.34));}
      function drawPipe(d){
        for(const o of collars){o.position.z=bend(o.position.x,d);o.rotation.y=-(bend(o.position.x+.04,d)-bend(o.position.x-.04,d))/.08;}
        const p=blackLine.geometry.attributes.position;
        for(let j=0;j<=101;j++){
          const x=-3.75-21*j/101;
          const bow=bend(x,d);
          for(let i=0;i<=44;i++)p.setZ(j*45+i,bow+(.241+.003*sin(x*23))*cos(TAU*i/44));
        }
        p.needsUpdate=true;blackLine.geometry.computeVertexNormals();
      }
      let fissure,hotRock;
      if(opt.terrain){
        // Interlocked volcanic shelf. A thin network of distorted, branching cracks
        // has its own moving emissive map, including a dark apron for the guides.
        fissure=tex(512,(u,v)=>{
          const x=8*u,y=8*v;
          const a=n(x,y,8),b=n(2*x,2*y,16),k=n(12*x,12*y,128);
          const f=.58*a+.28*b+.09*n(4*x,4*y,32)+.05*k;
          const g=abs(f-.5),s=smooth(1.0-g*32),h=smooth(1-g*116);
          return [s*238+30*h,s*69+126*h,s*7+53*h];
        });
        hotRock=mat(0x302a31,{bumpMap:rock,bumpScale:.153,map:rock,roughness:.74,emissive:0xffe6c6,
          emissiveMap:fissure,emissiveIntensity:2.13});
        function shelfY(x,z){
          if(z< -2.57)return 0;
          const k=smooth((abs(z)-2.26)*.96);
          return k*(.17*(n(x*.69,z*.71)-.42)+.083*(n(2*x,2*z)-.37)+.031*sin(4*z+1.6*x));
        }
        const shelf=grid(bank,'hot shelf',282,84,(u,v)=>{
          const x=mix(-22,25,u),z=mix(9.4,-2.61,v);
          return [x,shelfY(x,z),z,C(0xffffff).multiplyScalar(.64+.82*n(x*3,z*3)),x*.105,z*.13];
        },hotRock);
        // A solid, cooled ledge on the near side supplies the off-screen reach.
        const ledge=grid(bank,'coupling apron',42,32,(u,v)=>{
          const x=2.614+4.397*u,z=2.522+3.976*v+.113*sin(4.702*x)+.07*n(x*5,v);
          const q=n(x*6,z*4);
          return [x,shelfY(x,z)+.034+.079*q,z,C(0x433d44).multiplyScalar(.69+.84*q),x*.833,z*.913];
        },stone(0xffffff,.886,.076));
        ledge.castShadow=false;
        const apron=grid(bank,'solid basalt verge',116,49,(u,v)=>{
          const x=mix(-38,49,u),z=mix(-2.575,-28,v);
          return [x,z< -5.3?.057*n(x,z):0,z,C(0x4c494d).multiplyScalar(.45+.97*n(x,z)),x*.47,z*.5];
        },stone(0xffffff,.82,.133));
        // Rounded fracture planes and welded normals give each face worn edges.
        function eroded(detail,k){
          const src=new T.IcosahedronGeometry(1,detail),p=src.attributes.position;
          const a=arr(),weld=new Map();
          for(let i=0;i<p.count;i++){
            const v=V(0,0,0).fromBufferAttribute(p,i),{x,y,z}=v;
            const key=[x,y,z].map(t=>Math.round(t*8192)).join('/');
            if(!weld.has(key)){
              const q=n(1.43*x+z*.86+9*k,1.58*y+z*2.35),r=n(3*x-1.6*z,4*y+z+6*k);
              const scale=min(1,.82/max(.08,abs(x+.16*y-.24*z)),.69/max(.1,abs(y-.34*x)),
                .84/max(.1,abs(z+.18*y)));
              const seam=smooth((.118-abs(y*.43+z+x*.58+q*.4))/.16);
              v.multiplyScalar(scale*(.805+.32*q+.163*r-.091*seam));
              v.x+=.12*v.y+.032*sin(7*k+v.z*4);
              v.y+=.078*(q-.5);v.z-=.18*v.x;
              const c=C(0xffffff).multiplyScalar((.54+.71*q+.3*r)*(1-.54*seam)*(.61+.53*smooth(.42+v.y)));
              weld.set(key,vertex(a,v.toArray(),x*.93+y*.36-z*.16,z*.71+y*.86-x*.11,c));
            }
            a.i.push(weld.get(key));
          }
          const g=new T.BufferGeometry();
          for(const [key,data,len] of [['position',a.p,3],['uv',a.uv,2],['color',a.c,3]])
            g.setAttribute(key,new T.Float32BufferAttribute(data,len));
          g.setIndex(a.i);g.computeVertexNormals();return g;
        }
        const pockets=arr();
        function seat(x,z,rx,rz,yaw){
          const segments=rx>.25?5:2,span=segments+1;
          for(let i=0;i<=segments;i++)for(let j=0;j<=segments;j++){
            const a=i/segments,b=j/segments;
            const X=rx*(a-.5)*3.16,Z=rz*(b-.5)*3.22;
            const px=x+X*cos(yaw)+Z*sin(yaw),pz=z+Z*cos(yaw)-X*sin(yaw);
            const h=vertex(pockets,[px,shelfY(px,pz)+.009,pz],a,b,C(0xffffff));
            if(i*j)pockets.i.push(h-span-1,h-span,h,h-span-1,h,h-1);
          }
        }
        const debris=Array.from({length:6},()=>[]);
        for(let i=0;i<753;i++){
          const x=-16+R()*38,z=i<490?(i%2?1:-1)*(2.27+R()**2*.51):2.73+R()*4;
          const r=.028+R()**3*(z>3?.567:.198),yaw=TAU*R(),tilt=.25*(R()-.37),roll=.19*(R()-.5);
          const brightness=.51+R()*.71,k=(r>.19?4:r>.077?2:0)+i%2;
          const dx=r*(1.231+.91*n(x*4,z)),dz=r*(.83+.47*n(x,z*7));
          debris[k].push([x,shelfY(x,z)-.059*r,z,dx,r*(.58+.4*n(z,x)),dz,tilt,yaw,roll,brightness]);
          if(r>.031)seat(x,z,dx,dz,yaw);
        }
        const stoneSkin=stone(0xffffff,.82,.055);stoneSkin.vertexColors=true;
        debris.forEach((items,k)=>{
          const g=eroded(k<2?1:k<4?2:4,k);
          const o=batch(bank,'abraded scoria '+k,items.length,g,stoneSkin,true);
          items.forEach((a,i)=>{
            at(o,i,...a.slice(0,9));o.setColorAt(i,C(k%2?0x554341:0x44424a).multiplyScalar(a[9]));
          });
        });
        const occlusion=tex(96,(u,v)=>{
          const d=2*Math.hypot(u-.5,v-.5);
          return [255,213*smooth((1-d)*1.69),255];
        },false,false);
        surface(bank,'scoria ground contact',pockets,new T.MeshBasicMaterial({color:0x130f15,
          transparent:true,alphaMap:occlusion,depthWrite:false,side:T.DoubleSide}),false);
        const scatter=batch(bank,'fractured skerry',420,eroded(0,8),stoneSkin,true);
        for(let i=0;i<scatter.count;i++){
          const x=-19+R()*43,z=(R()-.5)*4.8;
          const s=.013+R()**2*.13;
          at(scatter,i,x,shelfY(x,z)-s*.16,z,s,s*.3,s*.66,0,R()*TAU,.21*R());
          scatter.setColorAt(i,C(0x28272f).multiplyScalar(.41+R()*.72));
        }
        const ridge=batch(bank,'windward ridges',196,eroded(2,9),stoneSkin);
        for(let i=0;i<ridge.count;i++){
          const far=i>=132,x=far?18+R()*24:-31+R()*76,z=far?-24+R()*39:-33+R()*17;
          const q=1.1+R()*3.32;
          at(ridge,i,x,-.49,z,q*2.08,q*(.42+.59*R()),q*1.7,R()*.51,R(),R()*.46);
          ridge.setColorAt(i,C(0x394659).multiplyScalar(.39+R()*.85));
        }
        const roofPaint=mat(0x8e422c,{roughness:.66,map:rock}),concrete=mat(0x807772,{roughness:.88,map:rock});
        for(let i=0;i<9;i++){
          const x=i*3.81-11,z=-11.48-R()*3.82,b=1.25+R()*.58;
          block(bank,concrete,x,.5*b,z,3.55,b,2.77);
          for(const s of [-1,1])block(bank,i%2?plate:roofPaint,x,b+.285,z+s*.72,3.71,.15,1.63,[s*.37,0,0]);
          block(bank,black,x+.54,.47*b,z+1.398,1.65,.92*b,.057);
          block(bank,bulb,x-.94,b*.68,z+1.408,.325,.229,.035);
        }
        for(const [x,z] of [[-5,-8.25],[1.62,-8.46],[8.93,-8.53],[16.65,-8.63]]){
          pin(bank,iron,[x,0,z],[x,3.53,z],.086);
          block(bank,plate,x,3.25,z,1.14,.122,.135);
          pin(bank,iron,[x,3.19,z],[x,3.92,z+.69],.033);
          block(bank,bulb,x,3.92,z+.7,.264,.098,.225);
        }
        line(bank,'utility line',[[-5,3.27,-8.25],[-1.71,2.93,-8.35],[1.62,3.27,-8.46],[5.29,2.91,-8.49],[8.93,3.27,-8.53],[12.78,2.99,-8.58],[16.65,3.27,-8.63]],iron,.013,46);
      }
      const ao=tex(96,(x,y)=>[255,255*smooth((1-abs(x-.5)*2)*3.1)*smooth((1-abs(y-.5)*2)*2.12),255],false,false);
      const shadeMat=new T.MeshBasicMaterial({alphaMap:ao,color:0x100b11,transparent:true,opacity:.76,depthWrite:false});
      function shadow(root,x,z,w,d){
        const o=add(root,'contact shadow',new T.PlaneGeometry(w,d),shadeMat,false,false);
        o.rotation.x=-PI/2;o.position.set(x,.004,z);return o;
      }
      shadow(rig,0,0,4.59,3.36);shadow(tow,-6.8,0,8.69,.728);
      for(const s of [-1,1])shadow(rig,0,s*1.152,3.694,.981);
      const ember=light(rig,0xff4610,4.18,4,1.63,.32,2.1);
      light(rig,0xff5d1a,3.54,4,-1.23,.281,1.84);
      light(rig,0xffc686,4.28,5,1.392,4.67,-1.853);
      if(opt.steam){
        billows(bank,10,3.16,.11,-2.11,1.56,false);
        billows(bank,9,-4.52,.11,-5.27,1.28,false);
        billows(bank,6,6.33,.087,-1.76,1.04,false);
        billows(rig,7,1.122,3.417,.42,.71,true);
        billows(rig,6,-1.671,.053,1.594,.345,false);
        billows(tow,7,-3.61,.083,-.42,.39,false);
      }
      // Guide figures stay on the cold shoulder. A radio at one cheek and a
      // second guide's sweeping arm keep the silhouettes distinct.
      const crew=group(bank,'radio crew'),people=[];
      for(const [i,x,z] of [[0,-3.51,-3.31],[1,.07,-3.82]]){
        const person=group(crew,'guide',x,.006,z);person.rotation.y=i?.57:1.04;
        const chest=group(person,'braced jacket',0,.929,0);
        const head=group(chest,'helmet',0,.656,.027);
        head.scale.set(.756,.698,.742);
        round(chest,coat,0,.503,.023,.126,.132,.122);
        person.scale.y=i?.99:1.027;
        const signal=group(chest,'signal shoulder',-.208,.398,.018);
        people.push({person,head,chest,signal});
        for(const s of [-1,1]){
          round(chest,coat,s*.208,.394,0,.075,.082,.084);
          const foot=s*.151,z0=s*(i?.125:-.09);
          casting(person,boots,foot,.064,z0+.033,.134,.129,.286);
          round(person,coat,foot*.92,.493,z0+.043,.088,.091,.081);
          pin(person,coat,[foot,.128,z0],[foot*.92,.493,z0+.043],.078);
          pin(person,coat,[foot*.92,.451,z0+.043],[s*.105,.937,0],.091);
          pin(person,stripe,[foot,.229,z0+.007],[foot,.269,z0+.015],.082);
        }
        casting(chest,coat,0,.181,0,.422,.63,.293);
        casting(chest,stripe,0,.034,0,.436,.068,.308);
        casting(chest,black,0,.13,0,.437,.063,.309);
        round(chest,coat,0,.414,0,.236,.135,.146);
        round(head,boots,0,.021,0,.14,.181,.142);
        round(head,leather,0,.012,.102,.107,.116,.059);
        round(head,hat,0,.135,.021,.162,.13,.177);
        round(head,hat,0,.107,.047,.18,.028,.206);
        block(head,iron,0,.051,.157,.21,.062,.032);
        pin(chest,coat,[.222,.398,0],[.319,.2,.181],.071);
        pin(chest,coat,[.319,.2,.181],[.161,.523,.249],.067);
        pin(chest,stripe,[.208,.41,.224],[.191,.446,.238],.071);
        round(chest,leather,.171,.544,.227,.056,.074,.054);
        casting(chest,black,.158,.594,.227,.083,.177,.081);
        pin(chest,black,[.166,.661,.228],[.157,.815,.228],.011);
        pin(signal,coat,[0,0,0],[-.142,.1,.23],.065);
        pin(signal,coat,[-.142,.1,.23],[-.199,.263,.421],.063);
        pin(signal,stripe,[-.174,.193,.342],[-.188,.224,.38],.069);
        round(signal,leather,-.213,.325,.467,.054,.088,.052);
        shadow(person,0,.01,.626,.714);
      }
      // Secondary occlusion under the loaded blade, wheels and rear bridle.
      const pad=shadow(steelLoad,2.99,0,1.36,5.1);
      shadow(rig,-.11,0,4.14,2.86);
      shadow(tow,-3.561,0,1.062,.83);
      for(const s of [-1,1]){
        shadow(rig,0,1.135*s,3.929,.861);
        for(const x of [-L,L])shadow(rig,x,1.141*s,1.011,.86);
      }
      const metalAO=tex(96,(u,v)=>{
        const d=Math.hypot((u-.5)*1.71,(v-.5)*2);
        return [255,202*smooth((1-d)*2.02),255];
      },false,false);
      grid(steelLoad,'load shadow on blade',12,25,(u,v)=>{
        const t=.164+.67*v;
        return [roll(t)+.008,.119+t*1.328,(.5-u)*4.42,C(0xffffff),u,v];
      },new T.MeshBasicMaterial({color:0x321107,transparent:true,alphaMap:metalAO,depthWrite:false,side:T.DoubleSide}),false);
      const bladeHeat=light(rig,0xff621d,3.2,4.45,3.57,.356,1.852);
      const edgeHeat=light(rig,0xff6826,5.76,5.21,-.57,.585,-1.92);
      light(crew,0xff762b,4.66,4.283,-2.14,.42,-2.237);
      light(tow,0xff6214,2.266,2.656,-3.664,.359,.795);
      // Warm, dense cores against a cooler translucent skirt. A separate map
      // leaves the lab steam and sea-water comparison untouched.
      const warmSteam=tex(256,(u,v)=>{
        const texel=4*(Math.floor(u*256)+256*Math.floor(v*256));
        const a=soft.image.data[texel+3],q=n(u*5.16,v*6.79),k=smooth(.98-v+.36*(q-.5));
        return [218+36*k,234-97*k,249-179*k,a*(.81+.66*q)];
      },true,false);
      for(const puff of smoke)if([bank,rig,tow].includes(puff.o.parent)&&!puff.dark){
        puff.o.material.map=warmSteam;
      }
      function steamBounce(time){
        for(const {o,c,b} of smoke)if(o.material.map===warmSteam){
          const high=smooth((o.position.y-.163)/1.869);
          o.material.color.setRGB(1.59-.71*high,.91+.093*high,.67+.35*high);
          o.material.opacity*=1.24-.19*high+.073*sin(time*4.68+c*11.83);
          o.scale.x*=1.03+.179*b;
          o.material.rotation*=.74;
        }
      }
      const heaters=[];
      bank.traverse(o=>{if(o.isPointLight)heaters.push([o,o.intensity])});
      drive=function(view,u,phase,camera,state){
        const c=view==='tighten',p=view==='tow',h=smooth(u),v=.37*u+.63*h;
        const time=preset?(p?phase*2.5:c?1.8+2.1*phase:1.8*phase):phase;
        const braking=min(1,u/.28);
        const load=state.load??opt.load,mode=load==='auto'?(p?'tow':c||view==='carry'?'mounted':'none'):load;
        const guides=count(state.guides??(preset&&!p?0:opt.guides),0,2);
        const travel=number(state.distance,opt.distance)*(c||view==='parked'?0:u);
        const route=preset?(p?-1.5+3.69*u:c?.75+.386*(2*braking-braking*braking):-1.64+2.39*u):opt.startX+travel;
        const d=number(state.travel,route);
        rig.position.x=d;tow.visible=mode==='tow';steelLoad.visible=mode==='mounted';crew.visible=guides>0;
        const liftDefault=p?.283+.058*sin(time*2.3):c?.514-.478*smooth(u/.337):.514+.047*sin(u*TAU);
        const height=range(number(state.bladeHeight,number(opt.bladeHeight,liftDefault)),0,.67);
        move(d,height,time);drawPipe(d);torque(u,c,state);
        pad.position.y=.006-height;
        const heat=range(number(state.heat,opt.heat),0,1.35);
        for(const [lamp,power] of heaters){lamp.visible=heat>0;lamp.intensity=power*heat}
        ember.intensity=heat*(3.98+.57*sin(time*6.8)+.39*sin(time*23));
        if(fissure){fissure.offset.x=-.044*time;hotRock.emissiveIntensity=2.13*heat}
        mist(time*.48);steamBounce(time);
        bladeHeat.intensity=heat*(2.76+.346*sin(time*6.603));
        edgeHeat.intensity=heat*(5.47+.529*sin(4.943*time+.43));
        for(let i=0;i<people.length;i++){
          const {head,chest,person,signal}=people[i];
          person.visible=i<guides;
          person.rotation.y=(i?.39:.87)+.27*v;
          chest.rotation.x=.07+.06*sin(time*3+i);
          head.rotation.y=.27*sin(time*3.4+i*2.4);
          signal.rotation.x=i?.3+.52*sin(time*4):1.81+.16*sin(time*3.8);
          signal.rotation.z=(i?.13:-.09)+.26*sin(time*4.2+i);
        }
        const local=(x,y,z)=>V(d+x,y,z).applyAxisAngle(V(0,0,1),bank.rotation.z);
        const wobble=.004*sin(time*6.4);
        if(p){
          const target=local(-1.85-.99*v,1.05-.43*v,-.23);
          return aim(camera,target,local(-.94-1.42*v,.77,.13),10.58-.86*v,
            -1.149+.21*v,.453+.057*v+wobble,57,14.61);
        }
        if(c){
          const target=local(2.027+.628*v,.81+.047*sin(u*PI),1.779);
          const point=local(1.43,.524,1.54).lerp(local(px,py+height+.136,2.205),smooth((u-.09)/.4));
          return aim(camera,target,point,3.54-1.84*v,.21+.56*v,.206+.118*v+wobble,31,5.74);
        }
        const target=local(.21+.408*v,1.429-.245*v,.084);
        return aim(camera,target,local(.176+1.01*v,1.52,1.09),8.36-.93*v,
          -1.036+.684*v,.313-.14*v+wobble,55,10.48);
      }
    }
    // Batch repeated rigid parts by their parent, geometry and material.
    for(const {root,g,m,list} of records.values()){
      const o=batch(root,root.name+' parts',list.length,g,m,true);
      list.forEach((v,i)=>o.setMatrixAt(i,v));
      if(m===glass||m===bulb)o.castShadow=false;
    }
    records.clear();
    // One shared set of tangent-space grain and roughness fields for the
    // industrial surfaces. Density and amplitude vary with metal and fabric.
    const relief=(i,j)=>rock.image.data[4*((i&511)+512*(j&511))]/255;
    const normalField=tex(512,(u,v)=>{
      const x=u*512,y=v*512;
      const dx=(relief(x-1,y)-relief(x+1,y))*1.68;
      const dy=(relief(x,y-1)-relief(x,y+1))*1.68;
      const l=127.49/sqrt(1+dx*dx+dy*dy);
      return [127.5+l*dx,127.5+l*dy,127.5+l];
    },false);
    const roughField=tex(256,(u,v)=>{
      const key=156+63*n(8*u,8*v,8)+47*n(64*u,64*v,64)+17*relief(512*u,512*v);
      return [255,key,255];
    },false);
    const visited=new Set();
    bank.traverse(o=>{
      const m=o.material;
      if(!m?.isMeshStandardMaterial||!o.geometry.attributes.uv||visited.has(m))return;
      visited.add(m);
      const strength=m===glass?.013:m===bulb?.02:m.metalness>.56?.132:m.roughness>.74?.389:.208;
      m.normalMap=normalField;
      m.normalScale.set(strength,strength*.85);
      m.roughnessMap=roughField;
    });
    return {bank,pose:vehicle?drive:toolPose};
  }


  const steam=type==='steam'?makeSteam():null;
  const impact=wantsImpact?makeImpact():null;
  const pipes=wantsPipes?makePipes():null;
  impact?.finish();
  const vehicleSet=wantsVehicle?makeVehicle():null;
  const tarnished=C(0x413b40);
  return function pose(view,u,t,camera,state={}){
    view??=blocks[type].views[0];
    if(!blocks[type].views.includes(view))throw Error('Unsupported '+type+' view '+view);
    u=clip(number(u,0));
    const clock=state.clock==='seconds'?number(t,u):preset&&view==='flow'?1+u*1.8/1.7:u;
    const phase=number(state.phase,clock)*number(state.speed,1);
    if(steam)return steam(view,u,phase,camera,state);
    const isCut=!!impact&&(!preset||view==='cooling');
    const isPipe=!!pipes&&(!preset||view==='compare'||view==='flow');
    pit.visible=isCut;mains.visible=isPipe;
    if(vehicleSet)vehicleSet.bank.visible=!isCut&&!isPipe;
    if(isCut||isPipe){
      const run=isCut?impact.pose:pipes;
      const meta=run(view,u,phase,camera,state);
      if(isCut?opt.sweep:opt.terrain)meta.background=view==='flow'?tarnished:back;
      return meta;
    }
    return vehicleSet.pose(view,u,phase,camera,state);
  };
}

