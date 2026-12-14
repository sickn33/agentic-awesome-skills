// One unit is one metre. The firefighter faces local -Z.
// Pure geometry and sampled surfaces. No external textures or dependencies.
const {PI,sin,cos,sqrt,pow,floor,abs,max,min}=Math, TAU=2*PI;
const clamp=x=>max(0,min(1,x)),mix=(a,b,x)=>a+(b-a)*x;
function smooth(a,b,x){x=clamp((x-a)/(b-a));return x*x*(3-2*x)}
const bump=x=>Math.exp(-x*x);
function hash(i,j=0){
  let h=Math.imul(i,1597334677)^Math.imul(j,3812015801);
  h=Math.imul(h^(h>>>16),2246822507);
  h=Math.imul(h^(h>>>13),3266489909);
  return ((h^(h>>>16))>>>0)/4294967296;
}
function noise(x,y){
  const i=floor(x),j=floor(y);
  x-=i;y-=j;x*=x*(3-2*x);y*=y*(3-2*y);
  return mix(mix(hash(i,j),hash(i+1,j),x),mix(hash(i,j+1),hash(i+1,j+1),x),y);
}
const fb=(x,y)=>.514*noise(x,y)+.268*noise(2.07*y,2.1*x+5)+.143*noise(4.3*x,4.27*y)+.075*noise(8.61*x,8.75*y);
function kit(T,lod=1){
  const V=(...a)=>new T.Vector3(...a), C=c=>new T.Color(c);
  const lit=(color,roughness=.74,metalness=.01,extra={})=>new T.MeshStandardMaterial({color,roughness,metalness,...extra});
  function put(g,o,x=0,y=0,z=0){g.add(o);o.position.set(x,y,z);return o}
  const group=(g,...p)=>put(g,new T.Group(),...p);
  function mesh(g,geo,m,...p){
    const o=put(g,new T.Mesh(geo,m),...p);o.castShadow=o.receiveShadow=!m.transparent;return o;
  }
  const sphere=new T.SphereGeometry(1,20,13),boxG=new T.BoxGeometry();
  function blob(g,m,x,y,z,w,h=w,d=w,geo=sphere){
    const o=mesh(g,geo,m,x,y,z);o.scale.set(w,h,d);return o;
  }
  const box=(g,m,x,y,z,w,h,d)=>blob(g,m,x,y,z,w,h,d,boxG);
  function tube(g,m,r,pts,n=18,k=8){
    return mesh(g,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>V(...p))),n,r,k,false),m);
  }
  function lathe(g,m,x,y,z,r,h,bot=r,n=34){
    return mesh(g,new T.CylinderGeometry(r,bot,h,n),m,x,y,z);
  }
  function grid(n,h,f,colors=false){
    const g=new T.BufferGeometry(),pts=[],idx=[],uv=[],col=[];
    for(let j=0;j<=h;j++)for(let i=0;i<=n;i++){
      const u=i/n,v=j/h,a=i+(n+1)*j,b=a+n+1;
      const p=f(u,v,i,j);
      pts.push(p[0],p[1],p[2]);uv.push(u,v);
      if(colors)col.push(p[3],p[4],p[5]);
      if(i<n&&j<h)idx.push(a,a+1,b,b,a+1,b+1);
    }
    const attr=(name,data,k)=>g.setAttribute(name,new T.Float32BufferAttribute(data,k));
    attr('position',pts,3);attr('uv',uv,2);if(colors)attr('color',col,3);
    g.setIndex(idx);g.computeVertexNormals();return g;
  }
  // Loft through rows of [height, x radius, z radius, x shift, z shift].
  function shape(g,m,rows,fold=(a,v)=>1,n=36,h=32){
    const geo=grid(max(11,Math.round(n*lod)),max(3,Math.round(h*lod)),(u,v)=>{
      const s=v*(rows.length-1),j=min(rows.length-2,floor(s)),t=s-j;
      const row=k=>mix(rows[j][k]||0,rows[j+1][k]||0,t);
      const a=TAU*u,k=fold(a,v);
      return [row(3)+sin(a)*row(1)*k,row(0),row(4)+cos(a)*row(2)*k];
    });
    return mesh(g,geo,m);
  }
  const place=(g,m,a,b,rows,fold,n,h)=>{
    const start=V(...a),end=V(...b).sub(start),o=group(g,...a);
    o.quaternion.setFromUnitVectors(V(0,1,0),end.clone().normalize());
    shape(o,m,rows.map(([t,r,d=r])=>[t*end.length(),r,d]),fold,n,h);return o;
  };
  return {V,C,lit,put,group,mesh,blob,box,tube,lathe,grid,shape,place};
}

// Reusable for the street, nozzle and wall. The nozzle is aligned along
// local -Z. hosePort is the back seal and mouth is the exact water origin.
function harbourFace(T,head,hood){
  const {group,mesh,V,C,lit,grid,tube,blob,shape}=kit(T);
  const skin=lit(0xb87556,.662,.017),rim=lit(0x93553e,.751),crease=lit(0x653a30,.703);
  const flesh=lit(0xffffff,.714,.012,{vertexColors:true,emissive:0x321613,emissiveIntensity:.065});
  const sclera=lit(0xa38879,.381),iris=lit(0x493a2b,.231),pupil=lit(0x171719,.203);
  const dew=lit(0xffeed9,.169,.035,{emissive:0xffe6ba,emissiveIntensity:1.482});
  const liner=lit(0x211c1a,.774),rubber=lit(0x252928,.562);
  const y0=-.037,y1=.172;
  // Smooth horizontal rings across the chin and temples. Oval layers for
  // the sockets, cheekbones, alae and upper lip stay on one surface.
  const table=[
    [.019,.031,-.032],[.052,.065,-.034],[.073,.086,-.022],[.084,.099,-.012],
    [.09,.105,-.006],[.092,.107,-.004],[.092,.109,-.003],[.094,.112,-.002],
    [.094,.111,-.002],[.088,.109,.002],[.077,.091,.009]
  ];
  function row(y,col){
    const t=10*clamp((y-y0)/(y1-y0)),j=min(9,floor(t)),v=t-j;
    const a=table[max(0,j-1)][col],b=table[j][col],c=table[j+1][col],d=table[min(10,j+2)][col];
    return b+.5*v*(c-a+v*(2*a-5*b+4*c-d+v*(3*(b-c)+d-a)));
  }
  function model(x,y,front=1){
    const X=abs(x),f=sqrt(max(0,1-(x/row(y,0))**2)),a=f*front;
    const socket=bump((y-.081)/.014)*bump((X-.033)/.019);
    const bridge=bump(x/.0125)*bump((y-.076)/.038);
    const tip=bump(x/.013)*bump((y-.055)/.011);
    const wing=bump((X-.013)/.007)*bump((y-.052)/.007);
    const brow=bump((y-.098)/.013)*bump((X-.038)/.031);
    const cheek=bump((X-.048)/.023)*bump((y-.056)/.022);
    const chin=bump((y-.002)/.013)*bump(x/.036);
    const fold=bump((X-.018-.46*(.051-y))/.0041)*bump((y-.035)/.018);
    const philtrum=bump((X-.005)/.003)*bump((y-.038)/.008);
    const mouth=.023+.0017*cos(28*x)-.0024*bump(x/.003),sx=bump(x/.022);
    const lower=bump((y-mouth+.004)/.0039)*sx,upper=bump((y-mouth-.003)/.0029)*sx;
    const contour=.008*chin+.011*brow+.011*cheek-.005*socket+.018*bridge+.021*tip+.012*wing-.0029*fold+.0019*philtrum+.0039*lower+.003*upper;
    const z=row(y,2)-a*row(y,1)-max(0,a)**1.5*contour;
    return {z,cheek,wing,tip,socket,mouth,lower,upper};
  }
  const face=mesh(head,grid(148,106,(u,v)=>{
    const y=mix(y0,y1,v),a=TAU*(u-.5),x=-sin(a)*row(y,0),X=abs(x);
    const m=model(x,y,cos(a)>=0?1:-1);
    // Warm flush, darker stubble and a soft occlusion band immediately
    // below the edge of the helmet liner.
    const dust=hash(floor(517*x),floor(619*y)),salt=noise(134*x,167*y);
    const stubble=clamp(smooth(.046,.002,y+.012*bump(x/.036))+.463*smooth(.06,.087,X)*smooth(.101,.056,y));
    const shade=.39*smooth(.078,.132,y)+.37*m.socket+.273*smooth(.075,.102,X);
    const c=C(0xc98964).lerp(C(0xa55142),.279*m.cheek+.319*m.tip+.231*m.wing)
      .lerp(C(0x503b31),stubble*(.283+.124*dust+.179*salt))
      .lerp(C(0x884237),.629*m.upper+.483*m.lower)
      .lerp(C(0x3c2b26),shade).multiplyScalar(.92+.103*dust);
    const ridge=.094+.0056*bump((X-.036)/.018)-.0021*bump((X-.057)/.013);
    const brow=smooth(.008,.018,X)*smooth(.064,.046,X)*bump((y-ridge)/(.0036+.0011*salt));
    c.lerp(C(0x503727),brow*(.827+.113*dust));
    return [x,y,m.z,c.r,c.g,c.b];
  },true),flesh);
  face.name='lead face';
  const eyes=[];
  for(const k of [-1,1]){
    blob(head,skin,k*.09,.056,.001,.012,.025,.014);
    tube(head,rim,.0028,[[k*.092,.038,-.007],[k*.1,.057,-.009],[k*.097,.074,.002],[k*.086,.067,.007]],13,6);
    blob(head,crease,k*.01,.047,model(.01,.047).z,.0042,.0023,.0018);
    const eye=group(head,k*.034,.078,0);eyes.push(eye);
    const contour=(t,v)=>{
      const x=-.016*t,y=.001*k*t+(1-t*t)*mix(-.0041,.0055,v);
      return [x,y,model(x+k*.034,y+.078).z-.0018-.0013*(1-t*t)];
    };
    mesh(eye,grid(24,7,(u,v)=>contour(u*2-1,v)),sclera);
    const outline=(side,mat,r)=>tube(eye,mat,r,Array.from({length:17},(_,j)=>{
      const [x,y,z]=contour(j/8-1,side);return [x,y,z-.00096];
    }),24,6);
    outline(1,crease,.00167);outline(0,rim,.00135);
    const focus=group(eye);focus.name='iris';
    blob(focus,iris,0,0,0,.0056,.0048,.00108);
    blob(focus,pupil,0,0,-.00094,.00328,.00324,.00094);
    blob(focus,dew,.00141,.00159,-.00182,.00141,.00116,.00053);
    tube(head,liner,.0041,[[k*.089,.134,-.047],[k*.088,.084,-.041],[k*.088,.048,-.034],[k*.074,.011,-.051],[k*.039,-.021,-.077]],20,8);
    tube(head,hood,.0087,[[k*.083,.138,-.059],[k*.09,.102,-.043],[k*.093,.076,-.023]],12,7);
    blob(head,rubber,k*.087,.056,-.035,.007,.012,.01);
    eye.userData.focus=focus;
  }
  // A narrow open line with curved corners keeps the lower lip continuous.
  const mouth=lit(0x40211c,.864);
  mesh(head,grid(31,5,(u,v)=>{
    const t=1-2*u,x=.0235*t,y=model(x,.024).mouth+.0009*t+(1-t*t)*mix(-.0029,.0023,v);
    return [x,y,model(x,y).z-.00093];
  }),mouth);
  blob(head,hood,0,.039,.047,.107,.116,.099);
  shape(head,hood,[[-.081,.089,.073],[-.046,.101,.092],[-.021,.096,.088],[.001,.078,.073]],undefined,44,8);
  shape(head,liner,[[.114,.089,.116],[.122,.111,.133],[.139,.132,.146],[.148,.142,.152]],undefined,48,9);
  return u=>{
    const blink=bump((u-.39)/.014)+bump((u-.815)/.013),look=smooth(.772,.944,u);
    for(const eye of eyes){
      eye.scale.y=1-.887*blink;
      const focus=eye.userData.focus;
      const x=.0011+.0033*look+.00061*cos(9.73*u),y=-.00043+.00097*look;
      focus.position.set(x,y,model(x+eye.position.x,.078+y).z-.00382);
      focus.rotation.y=eye.position.x<0?.29:-.29;
    }
  };
}

function originIn(object,base,target){
  target.set(0,0,0);
  for(let o=object;o&&o!==base;o=o.parent){
    if(o.matrixAutoUpdate)o.updateMatrix();
    target.applyMatrix4(o.matrix);
  }
  return target;
}
function bounded(x,lo,hi){return max(lo,min(hi,x))}
function countOf(n,maxCount){return Math.round(bounded(n,1,maxCount))}

export function createFirefighter(T,parent,options={}){
  const {V,lit,group,blob,box,tube,lathe,shape,place}=kit(T,options.lod??1);
  const root=group(parent),body=group(root,0,.917,0);
  root.name='quay firefighter';
  const cloth=lit(options.coat??0x232e38,.81),trouser=lit(options.trousers??0x293540,.835),trim=lit(0x43515a,.68);
  const boot=lit(0x171d24,.584),rubber=lit(0x101619,.586),leather=lit(0x493529,.637);
  const flash=lit(options.tape??0xdac98c,.447,.113),tape=lit(0xa6a694,.45,.16);
  const gold=lit(options.helmetColor??0xd99620,.339,.142);
  const brass=lit(0xc4884b,.359,.618),alloy=lit(0xc2b6a2,.314,.664);
  const canvas=lit(options.hoseColor??0xac6840,.628);
  const ripples=(a,v)=>1+.029*cos(6*a+4*v)+.023*sin(3*a+9*v)+
    (.047+.043*bump((v-.624)/.18))*sin(38*v+2.3*sin(3*a)+.46*cos(9*a))+.018*cos(12*a-7*v);
  const upper=(a,v)=>1+.019*cos(9*a+2.6*v)+.04*sin(4*a+7*v)+.038*sin(27*v+2.66*sin(2*a+9*v))*bump((v-.402)/.269);
  // The line carriers have distinct foot, elbow and load marks. A single
  // continuous skin per garment carries the reflective binding, so a moving
  // fold can never cut through an independently modelled trim cylinder.
  const role=options.role,team=Number.isInteger(role);
  const clothes=new Map();
  function dress(parent,base,start,end,rows,fn,marks,steps=24){
    const L=start?V(...end).distanceTo(V(...start)):1;
    const taper=base===trouser?.829:(start?.804:.903);
    const points=rows.map(([t,r,d])=>[L*t,r*taper,(d??r)*(start?taper:.933)]);
    const q=team?(.23+.472*role):0;
    const g=shape(parent,base,points,(a,v)=>1+(fn(a+q,v)-1)*.753,34,steps);
    if(options.uncovered&&!start){
      const p=g.geometry.attributes.position;
      for(let j=0;j<p.count;j++){
        const fold=smooth(-.004,-.149,p.getY(j)),front=smooth(.076,-.121,p.getZ(j));
        const x=p.getX(j),z=p.getZ(j);
        const slit=bump(x/.026)*front*fold;
        p.setXYZ(j,x*(1+.015*fold),p.getY(j)+.014*slit+.009*fold*sin(27*x),z-fold*front*.026);
      }
      g.geometry.computeVertexNormals();
    }

    if(start){g.position.set(...start);g.quaternion.setFromUnitVectors(V(0,1,0),V(...end).sub(g.position).normalize())}
    const low=rows[0][0],high=rows[rows.length-1][0],p=g.geometry.attributes.position,uv=g.geometry.attributes.uv;
    for(let i=0;i<p.count;i++)uv.setY(i,(p.getY(i)/L-low)/(high-low));
    const key=base.uuid+JSON.stringify(marks);
    if(!clothes.has(key)){
      const data=new Uint8Array(24*256*4);
      for(let j=0;j<256;j++){
        const x=mix(low,high,j/255),b=marks.find(([lo,hi])=>x>=lo&&x<=hi);
        for(let i=0;i<24;i++){
          const tint=b?b[2]||flash:base;
          const c=tint.color.clone().convertLinearToSRGB(),k=(j*24+i)*4;
          const change=(.963+.068*hash(i+role,j))*(i===5||i===19?.882:1);
          data[k]=255*clamp(c.r*change);data[k+1]=255*clamp(c.g*change);data[k+2]=255*clamp(c.b*change);data[k+3]=255;
        }
      }
      const map=new T.DataTexture(data,24,256);map.colorSpace=T.SRGBColorSpace;
      map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;map.needsUpdate=true;
      clothes.set(key,lit(0xffffff,.713,.029,{map}));
    }
    g.material=clothes.get(key);return g;
  }
  const feet=[],braced=[];
  for(const k of [-1,1]){
    const fx=team?(k<0?[-.236,-.302,-.146]:[.176,.286,.232])[role]:k*.203;
    const fz=team?(k<0?[-.269,.093,.198]:[.247,-.159,-.138])[role]:k*.148;
    const f=group(root,fx,0,fz);
    f.rotation.y=team?(k<0?[.157,.469,.702]:[-.569,-.192,-.158])[role]:k<0?.194:-.289;
    f.scale.set(.739,.863,.852);feet.push(f);
    shape(f,boot,[[.031,.083,.15,0,-.071],[.085,.087,.168,0,-.069],
      [.123,.081,.156,0,-.058],[.164,.077,.106,0,-.023],[.212,.078,.09],[.29,.082,.083]]);
    shape(f,rubber,[[.001,.085,.161,0,-.067],[.026,.092,.173,0,-.067],[.051,.095,.173,0,-.066],[.06,.09,.16,0,-.067]],undefined,24,8);
    shape(f,trim,[[.136,.081,.14,0,-.048],[.152,.08,.113,0,-.028]],undefined,24,3);
    if(options.guard)continue;
    if(options.uncovered){
      const lower=group(root),rest=V(fx,.157,fz),bend=V(),hip=V(),up=V(0,1,0),d=V();
      const calf=dress(lower,trouser,[0,0,0],[0,1,0],[[0,.087],[.09,.113],[.21,.11],[.426,.102],[.818,.113],[1.121,.103]],ripples,[[.212,.233,trim],[.233,.326],[.326,.353,tape],[.353,.388]]);
      const thigh=dress(lower,trouser,[0,0,0],[0,1,0],[[-.128,.091],[.094,.109],[.382,.115],[.706,.101],[.915,.067]],ripples,[]);
      const stretch=(part,a,b)=>{d.subVectors(b,a);part.position.copy(a);part.scale.y=d.length();part.quaternion.setFromUnitVectors(up,d.normalize())};
      // Keep trouser tops inside the coat as the waist shifts behind
      // the planted knee. The original bind positions make seeks independent.
      const clothPos=thigh.geometry.attributes.position,restPos=clothPos.array.slice();
      const M=new T.Matrix4(),inv=new T.Matrix4(),pt=V();
      braced.push({lower,set(){
        hip.set(.098*k,.003,-.017).applyQuaternion(body.quaternion).add(body.position);
        bend.lerpVectors(rest,hip,.451);bend.z-=.131+.467*(.947-body.position.y);
        bend.x+=.053*k;stretch(calf,rest,bend);stretch(thigh,bend,hip);
        body.updateMatrix();thigh.updateMatrix();M.copy(body.matrix).invert().multiply(thigh.matrix);inv.copy(M).invert();
        for(let i=0;i<clothPos.count;i++){
          pt.fromArray(restPos,3*i).applyMatrix4(M);
          const edge=Math.hypot(pt.x/.193,pt.z/.131);
          if(edge>1){
            const f=mix(1,1/edge,smooth(-.265,-.179,pt.y));
            pt.x*=f;pt.z*=f;
          }
          pt.applyMatrix4(inv);clothPos.setXYZ(i,pt.x,pt.y,pt.z);
        }
        clothPos.needsUpdate=true;thigh.geometry.computeVertexNormals();
      }});
      continue;
    }
    if(team){
      const hip=[.107*k,[.948,.868,.927][role],.008],ankle=[fx,.176,fz];
      const knee=[.051*k+.645*fx,[.497,.464,.513][role],.748*fz-[.105,.18,.131][role]];
      dress(root,trouser,ankle,knee,[[0,.087],[.09,.113],[.21,.11],[.426,.102],[.818,.113],[1.121,.103]],ripples,
        [[.212,.233,trim],[.233,.326],[.326,.353,tape],[.353,.388]]);
      dress(root,trouser,knee,hip,[[-.128,.089],[.094,.109],[.39,.116],[.78,.128],[1.051,.109]],ripples,[]);
      const patch=group(root,knee[0]*.618+hip[0]*.382,.649,mix(knee[2],.01,.383)+.081);
      patch.rotation.set(.174,.323*k,-.079*k);
      box(patch,cloth,0,0,0,.117,.141,.04);box(patch,trim,0,.049,.016,.119,.039,.023);
      continue;
    }
    const hip=[.126*k,.927,.001],ankle=[k*.203,.172,k*.148],knee=[k*.191,.51,k*.14-.111];
    place(root,trouser,ankle,knee,[[0,.079],[.064,.108],[.151,.115],[.269,.107],[.543,.096],[.86,.109],[1.13,.098]],ripples);
    place(root,trouser,knee,hip,[[-.141,.088],[.083,.113],[.47,.125],[.921,.134],[1.1,.114]],ripples);
    place(root,flash,ankle,knee,[[.247,.111],[.368,.113]],undefined,28,5);
    place(root,tape,ankle,knee,[[.327,.113],[.352,.115]],undefined,24,2);
    const patch=box(root,trim,k*.202,.673,k*.078+.068,.108,.174,.039);
    patch.rotation.set(.16,.33*k,-.079*k);
  }
  if(team){
    dress(body,cloth,null,null,[[-.156,.251,.175],[-.139,.254,.177],[-.086,.251,.174],[-.014,.249,.169],[.078,.246,.165],
    [.244,.244,.157],[.365,.254,.166],[.472,.256,.154],[.528,.214,.124],[.598,.096,.088]],upper,
      [[-.156,-.144,trim],[-.123,-.087],[.023,.09,boot],[.305,.338],[.338,.351,tape]],74);
    const side=role===2?1:-1;
    const pouch=group(body,side*.132,.005,.137);pouch.rotation.y=side*.311;
    box(pouch,leather,0,0,0,.104,.121,.046);box(pouch,boot,0,.039,.023,.108,.042,.024);
    blob(pouch,brass,0,.027,.039,.009,.009,.004);
    for(const k of [-1,1])box(body,trim,.159*k,.061,.099,.029,.099,.038).rotation.y=k*.469;
    if(role===1){
      tube(body,boot,.021,[[.171,.475,.114],[.126,.336,.167],[-.053,.161,.148],[-.146,.053,.119]],19,7);
      const radio=group(body,-.064,.086,.139);
      box(radio,rubber,0,0,0,.088,.153,.042);box(radio,trim,0,.012,.02,.061,.048,.009);
      lathe(radio,rubber,.021,.134,0,.005,.138);
    }
  }else{
  shape(body,cloth,[[-.193,.272,.171],[-.17,.278,.169],[.013,.231,.146],[.082,.22,.141],
    [.226,.229,.147],[.362,.251,.166],[.468,.257,.152],[.542,.216,.119],[.598,.091,.088]],upper,50,52);
  shape(body,trim,[[-.174,.279,.174],[-.157,.279,.172]],upper,42,4);
  const band=(y,h,w,d,m)=>shape(body,m,[[y,w,d],[y+h,w+.002,d+.003]],
    (a,v)=>1+.014*cos(8*a)+.022*sin(3*a+.16*v),42,4);
  band(-.123,.042,.272,.178,flash);band(.312,.044,.263,.173,flash);
  band(.34,.012,.268,.177,tape);band(.04,.073,.244,.164,boot);
  for(const k of [-1,1]){
    const edge=k*.132;
    tube(body,trim,.005,[[edge,-.153,.147],[.129*k,.09,.124],[.149*k,.29,.137],[.148*k,.419,.142],[.198*k,.539,.082]],18,5);
    const pouch=group(body,k*.224,-.016,.107);pouch.rotation.y=k*.76;
    box(pouch,leather,0,0,0,.117,.154,.052);box(pouch,boot,0,.059,.022,.126,.055,.029);
    blob(pouch,brass,0,.048,.042,.011,.012,.005);
  }
  }
  const collar=group(body,0,options.uncovered?.521:.543,0);collar.scale.set(.907,.961,.867);
  shape(collar,trim,[[-.049,.135,.133],[.036,.141,.129],[.098,.124,.119]],ripples,30,15);
  const head=group(body,.001,.617,-.012);head.name='brim and hood';
  head.scale.setScalar(options.uncovered?.975:.92);
  const gaze=options.uncovered?harbourFace(T,head,cloth):null;
  if(!options.uncovered){
  blob(head,boot,0,.092,-.008,.108,.14,.121);
  shape(head,cloth,[[-.069,.153,.143,0,.04],[.024,.135,.143,0,.024],[.162,.117,.12]],upper,26,18);
  }
  const hat=group(head,0,options.uncovered?.173:.163,-.009);hat.scale.set(.889,.92,.906);
  if(options.uncovered){
    hat.rotation.x=-.044;
    blob(hat,rubber,0,-.043,.012,.159,.012,.2);
    shape(hat,boot,[[-.067,.106,.129],[-.054,.129,.15],[-.04,.144,.161]],undefined,44,12);
  }
  shape(hat,gold,[[-.038,.141,.148],[.004,.137,.15],[.043,.133,.144],[.086,.103,.119],[.113,.065,.078],[.126,.006,.007]],undefined,40,28);
  shape(hat,gold,[[-.038,.164,.213,0,.022],[-.024,.173,.216,0,.02],[-.004,.142,.159]],undefined,40,7);
  shape(hat,boot,[[-.052,.164,.212,0,.022],[-.038,.17,.219,0,.022]],undefined,42,4);
  shape(hat,flash,[[-.007,.14,.153],[.018,.14,.153]],undefined,40,5);
  for(const k of [-1,0,1]){
    const x=k*.054;
    tube(hat,gold,k?.008:.013,[[x,.018,-.133],[x,.093,-.072],[x,.128-.019*abs(k),0],
      [x,.099,.063],[x,.046,.128]],12,6);
  }
  for(const k of [-1,1]){
    blob(hat,alloy,k*.137,.003,.001,.005,.015,.014);
    if(!options.uncovered)tube(head,leather,.0055,[[.109*k,.13,0],[.097*k,.045,-.032],[.052*k,-.017,-.071]],11,6);
  }
  // Both hands and the heavy line move with the chest. The rolled cuffs
  // end at the same wrist centres as the separate curved leather fingers.
  const barrel=team?group(body,...[[.013,.217,-.364],[.037,.156,-.317],[.042,.118,-.341]][role]):group(body,.057,.151,-.326);
  barrel.rotation.order='YXZ';barrel.rotation.set(options.pitch??.324,options.turn??.914,0);
  const end=(z,r,h,m=brass,b=r)=>{
    const part=lathe(barrel,m,0,0,z,r,h,b);part.rotation.x=-PI/2;return part;
  };
  if(options.carrier){
    end(-.088,.05,.695,canvas);end(.153,.061,.118,brass);end(.185,.064,.021,alloy);end(.112,.065,.018,brass);
    // Slip joint between the canvas tail and the carrier's rigid inlet.
    end(-.428,.052,.095,leather,.049);
    end(-.436,.056,.067,brass);
    end(-.461,.058,.013,alloy);
    end(-.408,.059,.012,rubber);
  }else{
  end(-.096,.051,.568,rubber);end(-.369,.053,.106,brass);
  end(-.446,.038,.087,alloy,.049);end(-.504,.035,.034,brass,.039);
  end(-.526,.038,.015,alloy);end(-.534,.029,.003,boot);
  end(.19,.064,.117,brass);end(.238,.065,.046,canvas);
  for(let n=0;n<5;n++)end(.117+n*.024,.067,.012,n===2?alloy:brass);
  for(const z of [-.314,-.287,-.257,-.226,-.196,-.162,-.129,-.096,-.068])end(z,.057,.014,boot);
  }
  const mouth=group(barrel,0,0,options.carrier?-.433:-.539),hosePort=group(barrel,0,0,.258);
  mouth.name='outlet';hosePort.name='hose coupling';
  barrel.updateMatrix();
  for(const k of [-1,1]){
    if(options.guard&&k<0)continue;
    const z=team?(k<0?[-.276,-.207,-.232]:[.039,.061,.092])[role]:k>0?.059:-.259;
    const wrist=V(k*.063,-.031,z+.025).applyMatrix4(barrel.matrix).toArray();
    const shoulder=[k*.192,.438,.005];
    if(team){
      const elbow=(k>0?[[.301,.182,-.031],[.311,.173,.082],[.373,.259,-.018]]:[[-.287,.274,-.193],[-.362,.194,-.087],[-.346,.146,-.194]])[role];
      dress(body,cloth,shoulder,elbow,[[-.21,.059],[-.119,.101],[.033,.115],[.421,.106],[.771,.094],[1.113,.086]],ripples,
        [[.348,.376,trim],[.376,.511],[.511,.536,tape]]);
      dress(body,cloth,elbow,wrist,[[-.185,.061],[-.056,.095],[.119,.101],[.373,.094],[.733,.089],[.829,.094],[.917,.08],[1.043,.061]],ripples,
        [[.633,.753],[.753,.775,tape],[.812,1.05,boot]]);
      blob(body,boot,...wrist,.065,.061,.059);
    }else{
    const elbow=k>0?[.334,.148,.037]:[-.344,.242,-.158];
    place(body,cloth,shoulder,elbow,[[-.203,.053],[-.104,.103],[.061,.12],[.437,.102],[.77,.093],[1.102,.089]],ripples);
    place(body,flash,shoulder,elbow,[[.396,.109],[.518,.109]],undefined,22,4);
    place(body,cloth,elbow,wrist,[[-.117,.086],[.106,.102],[.376,.093],[.798,.082],[.91,.083],[1.043,.056]],ripples);
    place(body,flash,elbow,wrist,[[.659,.09],[.816,.091]],undefined,23,4);
    place(body,boot,elbow,wrist,[[.858,.084],[.98,.067]],undefined,24,5);
    }
    blob(barrel,leather,.056*k,-.02,z,.039,.061,.061);
    for(let j=0;j<4;j++){
      const x=k*.041,zz=z+.026*j-.038;
      tube(barrel,boot,.014,[[x,-.029,zz],[.018*k,-.062,zz],[-.03*k,-.055,zz],[-.052*k,-.018,zz]],7,6);
    }
    tube(barrel,leather,.018,[[.065*k,.002,z],[.042*k,.056,z-.015],[.001,.064,z-.04]],9,6);
  }

  // The body and the moving limbs use local joint targets. The ankle
  // remains at the planted sole until its own swing interval starts.
  let backAway;
  if(options.guard){
    const attach=(owner,mat,rows,bands)=>{
      const part=dress(owner,mat,[0,0,0],[0,1,0],rows,ripples,bands);
      const y=V(0,1,0),d=V();
      return (p,q)=>{
        d.subVectors(q,p);part.position.copy(p);part.scale.y=d.length();
        part.quaternion.setFromUnitVectors(y,d.normalize());
      };
    };
    const legs=feet.map((f,i)=>{
      const ankle=V(),knee=V(),hip=V(),rest=f.position.clone();
      const calf=attach(root,trouser,[[-.03,.082],[.09,.113],[.23,.113],[.42,.106],[.76,.099],[1.13,.098]],[[.24,.354],[.354,.391,tape]]);
      const thigh=attach(root,trouser,[[-.121,.089],[.09,.117],[.48,.126],[.912,.133],[1.13,.115]],[]);
      return (u,drift)=>{
        const k=i===0?-1:1,step=i?smooth(.272,.553,u):smooth(.559,.843,u),rise=sin(PI*step);
        f.position.copy(rest);f.position.x+=(-.116+.069*k)*step;f.position.y+=.121*rise;f.position.z+=.571*step;
        ankle.copy(f.position);ankle.y+=.172;
        hip.set(.135*k,.91-.073*rise,.016).add(drift);
        knee.lerpVectors(ankle,hip,.459);knee.z-=.105+.094*rise;knee.x+=k*(.044+.022*rise);
        calf(ankle,knee);thigh(knee,hip);
      };
    });
    const shoulder=V(-.209,.437,.005),elbow=V(),wrist=V(),drift=V();
    const arm=attach(body,cloth,[[-.18,.06],[-.07,.108],[.024,.117],[.417,.102],[.73,.091],[1.111,.083]],[[.387,.511],[.511,.542,tape]]);
    const fore=attach(body,cloth,[[-.128,.074],[-.057,.095],[.128,.105],[.57,.087],[.821,.091],[.958,.079],[1.087,.064]],
      [[.63,.772],[.772,.801,tape],[.823,1.08,boot]]);
    const glove=group(body);glove.name='visor shield';
    blob(glove,boot,-.013,-.009,.013,.067,.067,.051);
    blob(glove,leather,.01,.025,-.008,.044,.069,.056);
    for(let i=0;i<4;i++){
      const z=-.05+i*.027;
      tube(glove,boot,.015,[[.008,.064,z],[.021,.096,z],[.049,.135-.007*abs(i-1),z],[.062,.137-.007*abs(i-1),z]],9,6);
    }
    tube(glove,leather,.019,[[.011,.008,.033],[.04,.052,.054],[.063,.073,.04]],10,7);
    barrel.updateMatrix();
    const rest=V(-.063,-.031,-.251).applyMatrix4(barrel.matrix);
    const grip=barrel.quaternion.clone(),cover=new T.Quaternion().setFromEuler(new T.Euler(-.246,.092,-.869));
    backAway=u=>{
      const s=smooth(.259,.841,u),guard=smooth(.139,.482,u)-.174*smooth(.772,1,u);
      const bend=bump((u-.412)/.108)+.897*bump((u-.701)/.106);
      drift.set(-.128*s,-.067*bend,.583*s);
      body.position.add(drift);body.position.z+=.068*guard;
      body.rotation.x+=.203*guard;body.rotation.y-=.157*s;body.rotation.z-=.154*guard;
      head.rotation.x-=.351*guard;head.rotation.y-=.197*guard;
      for(const leg of legs)leg(u,drift);
      elbow.set(-.334-.169*guard,.269+.327*guard,-.201-.023*guard);
      wrist.set(-.152,.759,-.231).lerp(rest,1-guard);wrist.x-=.097*sin(guard*PI);

      arm(shoulder,elbow);fore(elbow,wrist);
      glove.position.copy(wrist);glove.quaternion.copy(grip).slerp(cover,guard);
    };
  }

  function pose(u){
    const take=smooth(-.14,.482,u),lift=smooth(.283,.891,u);
    body.position.set(-.022-.024*take+.009*sin(u*8.14),.915-.037*take+.018*lift,.014-.028*take);
    body.rotation.set(-.144-.049*take+.112*lift,.117+.058*sin(u*4.77),-.054+.049*lift);
    head.rotation.set(.136+.331*lift,.17+.25*take-.136*lift,.059*sin(4*u));
    for(const leg of braced)leg.set();
    if(gaze)gaze(u);
    if(backAway)backAway(u);
    root.updateWorldMatrix(true,true);
  }
  pose(.5);
  return {root,body,head,feet,barrel,hosePort,mouth,pose,gaze,braced};
}

// rear is an array of world-space Vector3 hose controls. Run seatHose
// after posing the firefighter to keep the flexible inlet seated.

export function createFeedHose(T,scene,hosePort,rear,options={}){
  const {mesh,V,lit}=kit(T),canvas=lit(options.color??0x98603d,.711),hoseR=options.radius??.042;
  const hose=new T.CatmullRomCurve3([originIn(hosePort,scene,V()),...rear]);
  const feed=mesh(scene,new T.TubeGeometry(hose,144,hoseR,14,false),canvas);
  feed.name='seawater hose';
  const pos=feed.geometry.attributes.position,normal=feed.geometry.attributes.normal;
  const temp=V(),radial=V();
  function seatHose(){
    hose.points[0].copy(originIn(hosePort,scene,temp));hose.updateArcLengths();
    const frames=hose.computeFrenetFrames(144,false);
    for(let i=0;i<=144;i++){
      hose.getPointAt(i/144,temp);temp.y=max(hoseR,temp.y);
      for(let j=0;j<=14;j++){
        const a=TAU*j/14,p=i*15+j;
        radial.copy(frames.normals[i]).multiplyScalar(-cos(a)).addScaledVector(frames.binormals[i],sin(a));
        normal.setXYZ(p,radial.x,radial.y,radial.z);
        pos.setXYZ(p,temp.x+radial.x*hoseR,temp.y+radial.y*hoseR,temp.z+radial.z*hoseR);
      }
    }
    pos.needsUpdate=normal.needsUpdate=true;
    feed.geometry.computeBoundingSphere();
  }

  seatHose();
  return {feed,seatHose};
}

// A single prop only creates the textures it uses. No wall, truck, apron or
// other backdrop is needed to place a worker or a valve in a new setting.
  function textureData(T,data,w,h){
    const m=new T.DataTexture(data,w,h,T.RGBAFormat);
    m.generateMipmaps=true;m.minFilter=T.LinearMipmapLinearFilter;m.magFilter=T.LinearFilter;
    m.anisotropy=4;m.needsUpdate=true;return m;
  }
  function rockFragment(T,detail,offset){
    const V=()=>new T.Vector3();
    const geo=new T.SphereGeometry(1,[7,11,15][detail],[5,7,10][detail]),a=geo.attributes.position;
    const radial=geo.attributes.normal.array.slice();
    for(let j=0;j<a.count;j++){
      const x=a.getX(j),y=a.getY(j),z=a.getZ(j);
      const f=.687+.567*noise(x*2.186+z*2.975+offset,y*3.812+x)+.116*sin(8*x+7*y+4*z);
      a.setXYZ(j,x*f+.211*y, y*f-.112*z,z*f);
    }
    geo.computeVertexNormals();
    const normal=geo.attributes.normal;
    for(let i=0;i<normal.count;i++){
      const n=V().fromBufferAttribute(normal,i).lerp(V().fromArray(radial,3*i),.397).normalize();
      normal.setXYZ(i,n.x,n.y,n.z);
    }
    return geo;
  }
function surfacePair(T){
  const map=(...args)=>textureData(T,...args);
  const rough=new Uint8Array(256*256*4),nrm=new Uint8Array(rough.length);
  for(let j=0;j<256;j++)for(let i=0;i<256;i++){
    const a=4*(i+256*j),f=fb(i/31,j/31),g=hash(i+80,j);
    const r=clamp(.19+smooth(.457,.636,f)*.657+.09*g);
    rough[a]=rough[a+1]=rough[a+2]=255*r;rough[a+3]=255;
    nrm[a]=93+69*g;nrm[a+1]=91+74*hash(j,i);nrm[a+2]=246;nrm[a+3]=255;
  }
  const mud=map(rough,256,256),grain=map(nrm,256,256);
  for(const tex of [mud,grain]){tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(5,3)}
  return {grain,mud};
}
function shadeMap(T){
  const disk=new Uint8Array(96*96*4);
  for(let j=0;j<96;j++)for(let i=0;i<96;i++){
    const d=Math.hypot((i-47.5)/47.5,(j-47.5)/47.5),k=(96*j+i)*4;
    disk[k]=disk[k+1]=disk[k+2]=255;disk[k+3]=255*pow(max(0,1-d*d),2.423);
  }
  return textureData(T,disk,96,96);
}
function steamTextures(T){
  const map=(...args)=>textureData(T,...args);
  function vapor(seed,warm){
    const data=new Uint8Array(160*160*4);
    for(let j=0;j<160;j++)for(let i=0;i<160;i++){
      const x=(i-79.5)/79.5,y=(j-79.5)/79.5,k=(i+160*j)*4;
      const n=fb(3.1*x+seed,2.61*y-73),e=fb(9.26*x+.91*n,8.29*y+1.1);
      const d=Math.hypot(x+.42*(e-.5),y+.41*(n-.5));
      const alpha=clamp((1-smooth(.11,.992,d))*smooth(.148,.736,n+.41*e-.21));
      const edge=clamp(.19+.57*n+.261*e+.21*y),ember=warm*bump((y+.32)/.55);
      data[k]=255*clamp(.219+.51*edge+.626*ember);
      data[k+1]=255*clamp(.248+.564*edge-.092*ember);
      data[k+2]=255*clamp(.313+.621*edge-.407*ember);
      data[k+3]=255*alpha;
    }
    return map(data,160,160);
  }
  const clouds=[vapor(71,1),vapor(19,.55),vapor(24,0)];
  return clouds;
}

function buildQuay(T,scene,options={}){
  const {V,C,lit,put,group,mesh,blob,box,tube,lathe,grid,shape}=kit(T);
  let seed=127;
  const rand=()=>hash(++seed,739),pick=(lo,hi)=>lo+(hi-lo)*rand();
  const rock=group(scene);rock.name='advancing basalt';
  const ash=C(0x454451),char=C(0x13181f),ochre=C(0x744434),salt=C(0x999991);
  const xStart=-18,xSpan=33;
  function crest(x){
    const high=18.96+.69*sin(.61*x+.9)+1.4*(fb(.66*x,12)-.5);
    return (high-1.42*bump((x+.73)/1.77))*(1-.645*smooth(1.63,10.8,x+.84*sin(x)));
  }
  // The flow folds around a headland. A wide shear field curls the
  // cooling skin. The two nearest crack nuclei delimit a broken plate.
  function field(x,y){
    const shift=fb(.286*x+11.941,.283*y+9.86)-.5;
    const fault=fb(.315*y+2.146,.23*x-6.61)-.5;
    const a=x+.789*sin(.67*y+.45*x+4*shift)+1.83*fault;
    const b=y+.344*x+1.173*sin(.715*x-.381*y+4*fault)+1.83*shift;
    const warp=fb(1.37*a,1.43*b)-.5;
    const X=a*.627+.337*warp,Y=b*.638+.296*warp;
    const k=floor(X),l=floor(Y);let d=5,e=5,id=0;
    for(let i=k-1;i<=k+1;i++)for(let j=l-1;j<=l+1;j++){
      const n=hash(i+921,j+32),dx=X-i-.08-.84*n,dy=Y-j-.079-.84*hash(j-86,i+927);
      const r=dx*dx+dy*dy;
      if(r<d){e=d;d=r;id=n}else if(r<e)e=r;
    }
    const vein=sqrt(e)-sqrt(d),shelf=smooth(.008,.123,vein);
    const coil=b+.226*sin(4*b+.5*a)+.541*warp;
    const fold=abs(sin(.981*coil+1.897*fault+.9*shift));
    const tide=fb(.334*a,.392*b),flame=smooth(.267,.781,tide-.163*shift);
    const fractured=max(0,1-smooth(.021,.291,vein));
    const line=1-smooth(.003,.018+.157*flame*flame,vein);
    const tear=(1-smooth(.029,.086+.32*flame,fold))*smooth(.08,.38,shift-fault+.13);
    const bed=smooth(2.31,.45,y)*smooth(.26,.64,tide);
    const core=max(line*(.17+.98*flame),tear,bed*.68*(.77+.32*sin(2*b)));
    const warm=clamp(.454*fractured*flame+.582*core+.12*tear+.083*bed);
    const flash=clamp(max(core,.21*warm)*(.76+.42*flame+.201*warp));
    const relief=.244*shelf+.171*id+.196*sqrt(fold)+.54*shift+.246*warp-.169*core;
    return {relief,shelf,id,flash,warm,tide,warp};
  }
  function surface(u,v){
    const x=xStart+u*xSpan,y=21*v,local=field(x,y),H=crest(x);
    const alt=v*(H+1.4)-1.4;
    const fold=.871*sin(.53*y+.44*x+.617*sin(.991*x))+.31*cos(.569*y-.517*x);
    const rolled=.718*sin(.73*x-.3*y)*cos(.342*y+.236*x);
    const c=char.clone().lerp(ash,.139+.394*local.shelf+.304*local.id);
    c.lerp(ochre,.129*local.warm).lerp(salt,
      .43*smooth(6.6,.64,alt)*smooth(.566,.723,local.tide+.17*local.warp));
    c.multiplyScalar(.617+.77*local.id+.38*local.warp);
    const bend=-.036*(x+1.83)*(x+1.83);
    return [x,alt+.216*local.relief,
      -11.12-.158*y+bend+fold*.61+rolled+.81*local.relief,c.r,c.g,c.b];
  }
  // Linear emission is distinct from surface albedo. A second sampled
  // map supplies normals for the chipped edges and finer clinker grains.
  const W=896,H=576,raw=new Uint8Array(W*H*4),relief=new Float32Array(W*H);
  const veins=new Uint8Array(W*H*4);
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){
    const x=xStart+xSpan*i/(W-1),y=21*j/(H-1),v=field(x,y);
    const grit=hash(i,j),small=fb(6.85*x,7.23*y)-.5;
    const scorch=clamp(v.flash*(.914+.157*grit+.18*small));
    const k=(i+j*W)*4,f=max(.026*v.warm,scorch);
    raw[k]=255*clamp(f*f*.88+.203*v.warm);
    raw[k+1]=255*clamp(pow(f,3.8)*.986+.0214*v.warm);
    raw[k+2]=255*pow(f,6.1);raw[k+3]=255;
    relief[i+j*W]=v.relief+.149*small+.032*(grit-.5);
  }
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){
    const p=j*W+i,a=relief[p-(i>0?1:0)]-relief[p+(i<W-1?1:0)];
    const b=relief[p-(j>0?W:0)]-relief[p+(j<H-1?W:0)];
    const s=127/sqrt(a*a+b*b+.017),k=4*p;
    veins[k]=127+a*s;veins[k+1]=127+b*s;veins[k+2]=127+.13*s;veins[k+3]=255;
  }
  const map=(...args)=>textureData(T,...args);
  const fire=map(raw,W,H),wallNormal=map(veins,W,H);
  const skin=lit(0xffffff,.828,.012,{vertexColors:true,normalMap:wallNormal,
    normalScale:new T.Vector2(.873,.94),emissive:C(0xffffff).setRGB(6.81,1.035,.051),emissiveMap:fire});
  const wall=mesh(rock,grid(372,228,surface,true),skin);
  wall.name='fractured moving face';
  const coal=lit(0x393844,.849,.023);
  const basewash=lit(0x241413,.633,.015,{emissive:C(0xffffff).setRGB(.761,.044,.001)});
  const plate=lit(0x3f3f46,.743,.021);
  const slate=lit(0x262a34,.878);
  const lip=lit(0x8c3210,.539,.021,{emissive:C(0xffffff).setRGB(5.413,.611,.028)});
  // Irregular banks emerging along the buried toe and behind the crest.
  const ridge=(x,y,j)=>surface((x-xStart)/xSpan,y)[j];
  const cap=grid(211,12,(u,v)=>{
    const x=xStart+u*xSpan;
    return [x,ridge(x,1,1)-.35+v*(.43+.75*sin(x))+noise(x*3,11*v)*.49,ridge(x,1,2)-.018-9*v];
  });
  mesh(rock,cap,coal);
  const transform=new T.Object3D();
  function scatter(g,geo,m,count,fill,name){
    const inst=put(g,new T.InstancedMesh(geo,m,count));inst.name=name;
    inst.castShadow=inst.receiveShadow=true;
    for(let j=0;j<count;j++){
      const [x,y,z,w,h,d,c,ax,ay,az]=fill(j);
      transform.position.set(x,y,z);transform.scale.set(w,h,d);
      transform.rotation.set(ax??pick(-.21,.21),ay??pick(-PI,PI),az??pick(-.237,.237));
      transform.updateMatrix();inst.setMatrixAt(j,transform.matrix);
      if(c)inst.setColorAt(j,c);
    }
    inst.instanceMatrix.needsUpdate=true;
    return inst;
  }
  const clinker=(d,o)=>rockFragment(T,d,o);
  finish(T,'basalt',.267,[coal,plate,slate]);
  const shard=clinker(1,39),crag=clinker(2,91),chips=clinker(0,282);
  scatter(rock,crag,slate,162,j=>{
    const x=pick(-13,10),y=pick(.946,1.003),p=surface((x-xStart)/xSpan,y);
    const a=pick(.234,.994);
    return [x,p[1]-.107,p[2]-.262,a,a*pick(.52,1.27),a*.87,C(0xbcc0c8).multiplyScalar(pick(.477,1.24))];
  },'broken crown');
  scatter(rock,shard,plate,994,j=>{
    const x=pick(-14,12),v=pick(.086,.996),p=surface((x-xStart)/xSpan,v);
    const a=pick(.057,.447)*pick(.426,1.372);
    return [x,p[1],p[2]-.103,a*1.52,a*pick(.39,.92),a*.786,C(0xfff0ec).multiplyScalar(pick(.329,1.04)),pick(-.58,.22),pick(-.71,.56),pick(-.938,.347)];
  },'lifted clinker plates');
  scatter(rock,shard,coal,419,j=>{
    const x=pick(-12,11),y=pick(-.72,2.1),f=1-smooth(.065,2.56,y);
    const a=pick(.18,.841),z=-10.89+pick(.08,2.76)*f-.029*x*x;
    return [x,y-.62,z,a*1.43,a,a*.84,C(j%9?0xe9ddd5:0xffbb95).multiplyScalar(pick(.447,1.129))];
  },'unstable rubble apron');
  scatter(rock,chips,basewash,133,j=>{
    const x=pick(-9,8),y=pick(-.12,1.101),a=pick(.063,.254);
    return [x,y,-10.62+pick(.34,2.056)-.03*x*x,a*1.4,a*.856,a*.829,C(0xda4a1f)];
  },'glowing fragments');
  // Occasional bared ropes of incandescent interior. Each splits into
  // hot and cooled lengths where the outer skin folds over it.
  for(let j=0;j<13;j++){
    const x0=pick(-9.85,3.28),y0=pick(.227,.906),s=pick(1.033,3.718);
    const p=[];
    for(let i=0;i<20;i++){
      const x=x0+s*i/19,y=y0-.0082*i+.019*sin(i*.36+j);
      const pt=surface((x-xStart)/xSpan,y);
      p.push([x,pt[1],pt[2]+.012]);
    }
    tube(rock,j%3?basewash:lip,pick(.021,.073),p,37,8);
  }

  // The sheltered side of the channel. The water carries a broken
  // reflection in the troughs, with a colder specular sheen on the crests.
  const ocean=lit(0xffffff,.243,.156,{vertexColors:true});
  const blue=C(0x2d4d62),copper=C(0xb24b25);
  const channel=mesh(scene,grid(217,85,(u,v)=>{
    const x=-19+38*u,z=-3.85-24*v,n=fb(4.3*x,11.3*z);
    const ripple=.032*sin(9*z+2.4*x)+.016*sin(14*z-1.6*x)+.147*(n-.49);
    const refl=smooth(.358,.705,n)*(.68+.28*sin(2.84*x+3*n)+.12*sin(2.5*z));
    const c=blue.clone().lerp(copper,clamp(refl)).multiplyScalar(.49+1.238*n);
    return [x,-.142+ripple*.694,z,c.r,c.g,c.b];
  },true),ocean);
  channel.castShadow=false;channel.name='separating water';
  const {mud,grain}=surfacePair(T);
  const quayMaterial=lit(0xffffff,.896,.116,{vertexColors:true,roughnessMap:mud,
    normalMap:grain,normalScale:new T.Vector2(.511,.461)});
  const concrete=C(0x535965),wet=C(0x192331),rust=C(0x9d5534);
  const shore=mesh(scene,grid(182,97,(u,v)=>{
    const x=-12+24*u,z=7-11.54*v,n=fb(.73*x,1.18*z);
    const glint=bump((x+.538+.669*sin(3*z+2.34*x))/1.773)*smooth(.242,.626,n);
    const c=wet.clone().lerp(concrete,.97*n).lerp(rust,.371*glint);
    c.multiplyScalar(.611+.813*hash(floor(8771*x),floor(9747*z)));
    return [x,-.005,z,c.r,c.g,c.b];
  },true),quayMaterial);
  shore.name='rain darkened quay';
  finish(T,'tarmac',.513,[quayMaterial]);
  const joint=lit(0x1b2024,.761),edge=lit(0x4f565e,.703),rebar=lit(0x372b23,.671,.324);
  const metal=lit(0x22272b,.424,.614),ferrule=lit(0x9d6c44,.337,.667),rope=lit(0x817565,.785);
  for(let i=-5;i<6;i++)box(scene,joint,2.25*i+.431,-.009,1.23,.019,.013,11.5);
  for(let i=0;i<4;i++)box(scene,joint,0,-.009,-4.26+2.57*i,23,.014,.025);
  const paving=new T.BoxGeometry();
  scatter(scene,paving,edge,15,j=>[1.543*(j-7)+.179,-.362,-4.57,1.53,.937,.361,null,0,pick(-.009,.008),0],'sill blocks');
  scatter(scene,paving,joint,15,j=>[1.543*(j-7)+.179,.075,-4.365,1.531,.067,.041,null,0,0,0],'sill coping');
  scatter(scene,new T.CylinderGeometry(.032,.032,.029,6),rebar,30,j=>[1.543*(floor(j/2)-7)+.19+.491*(j%2?1:-1),.119,-4.57,1,1,1,null,0,0,0],'anchor heads');
  scatter(scene,chips,slate,463,j=>{
    const x=pick(-5,5),z=pick(-4.3,4.78),a=pick(.004,.045)*pick(.21,1.34);
    return [x,.001,z,a,a*.414,a*.72,C(0xe4dbd1).multiplyScalar(pick(.294,1.137))];
  },'wet grit and chipped stone');
  // Contact patches share a smooth radial falloff, with the ground fully
  // visible through the penumbra. They supplement the moving key shadow.
  const falloff=shadeMap(T),plane=new T.PlaneGeometry(2,2);
  function shade(x,z,w,d,a,angle=0){
    const matte=new T.MeshBasicMaterial({color:0x0d1118,map:falloff,transparent:true,opacity:a,depthWrite:false});
    const o=mesh(scene,plane,matte,x,.004,z);o.rotation.set(-PI/2,0,angle);o.scale.set(w,d,1);
    return o;
  }
  function bollard(x,z,size){
    const b=group(scene,x,0,z);b.scale.setScalar(size);
    box(b,metal,0,.048,0,.606,.096,.568);
    box(b,rebar,.002,.078,0,.576,.043,.544);
    lathe(b,metal,0,.303,0,.146,.419,.171);lathe(b,rebar,0,.479,0,.167,.046,.16);
    lathe(b,metal,0,.555,0,.237,.119,.243);lathe(b,edge,0,.623,0,.196,.034,.235);
    for(const k of [-1,1])for(const q of [-1,1]){
      lathe(b,rebar,k*.23,.111,q*.204,.036,.034,.036,6);
      lathe(b,edge,k*.23,.132,q*.204,.021,.017,.021,8);
    }
    const p=[];
    for(let n=0;n<=48;n++){
      const a=n/48*TAU*2.35,r=.197+.008*sin(3*a);
      p.push([sin(a)*r,.15+.0195*a,cos(a)*r]);
    }
    tube(b,rope,.045,p,74,9);
    shade(x,z,.677*size,.52*size,.742);
  }
  bollard(-2.436,-2.841,.943);
  bollard(3.417,-4.071,.85);
  tube(scene,rope,.04,[[-2.609,.318,-2.755],[-2.588,.14,-2.316],[-2.175,.04,-1.839],
    [-2.496,.041,-1.061],[-3.755,.04,-.787]],34,9);
  // A pair of narrow raised seams leads the eye from the weathered
  // foreground hose to the figure, avoiding a disconnected nozzle.
  const observer=group(scene),actor=createFirefighter(T,observer,{role:0,guard:true,helmetColor:options.helmet??0xe29b26,coat:options.coat??0x243546,hoseColor:options.hoseColor});
  actor.root.position.set(.739,.002,-.934);actor.root.rotation.y=.608;
  actor.pose(.5);
  const marks=actor.feet.map(()=>shade(0,0,.24,.374,.868,-.724));
  const penumbra=shade(.91,-.693,.712,.492,.416,-.432);
  observer.add(...marks,penumbra);
  const wire=lit(0x5d4939,.736);
  const rear=[V(1.367,.869,-.875),V(1.722,.527,-.436),V(2.022,.134,.029),
    V(2.491,.052,-1.445),V(1.759,.051,-1.025),V(.586,.051,-.861),
    V(-.692,.051,-.933),V(-1.203,.05,-.489),V(-.947,.05,.077),V(.373,.05,.313),V(1.663,.05,.693),V(2.751,.05,1.516)];
  for(let i=3;i<rear.length;i++){rear[i].z+=1.918;rear[i].x-=.414}
  const {seatHose}=createFeedHose(T,observer,actor.hosePort,rear,{color:options.hoseColor});
  const ferruleGroup=group(observer,.152,.052,1.064);
  ferruleGroup.rotation.z=PI*.5;ferruleGroup.rotation.y=.06;
  lathe(ferruleGroup,ferrule,0,0,0,.072,.264,.072,28);
  for(const k of [-1,1]){
    lathe(ferruleGroup,metal,0,k*.105,0,.076,.044);
    lathe(ferruleGroup,wire,0,k*.161,0,.062,.047);
  }
  const shadowMat=new T.MeshBasicMaterial({color:0x0b1114,transparent:true,opacity:.472,depthWrite:false});
  const below=tube(observer,shadowMat,.071,rear.slice(3).map(p=>[p.x,.001,p.z]),83,8);
  below.scale.y=.035;

  // Backlit steam uses three independently seeded wisps, with ignited
  // lower edges and broad cool tops. All layers share a single wind.
  const clouds=steamTextures(T);
  // Match the hot lower face to the reflected lava, while keeping the
  // macro's existing plume maps independent from the wind on the quay.
  function shoreCloud(seed,heat){
    const n=144,pixels=new Uint8Array(n*n*4);
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){
      const x=2*i/(n-1)-1,y=2*j/(n-1)-1,b=4*(i+n*j);
      const q=fb(4.294*x+seed,4.07*y),r=fb(9.743*x+2.013*q,10.741*y+seed);
      const d=Math.hypot(x+.596*(q-.52),y+.552*(r-.48));
      const rim=fb(16*x+seed+q,15*y+r);
      const density=smooth(.943,.256,d)*smooth(.254,.799,q+.543*r+.31*rim-.169);
      const warm=heat*smooth(.462,-.584,y)*smooth(.173,.544,q);
      const edge=clamp(.171+q*.541+.199*y+.233*rim+.113*r);
      pixels[b]=255*clamp(.163+.734*edge+.791*warm);
      pixels[b+1]=255*clamp(.194+.776*edge-.089*warm);
      pixels[b+2]=255*clamp(.224+.844*edge-.481*warm);
      pixels[b+3]=255*density;
    }
    return map(pixels,n,n);
  }
  const banks=[shoreCloud(161,1.175),shoreCloud(281,.798),shoreCloud(82,.19)];
  const wisps=[];
  function billow(x,y,z,r,kind,a){
    const mat=new T.SpriteMaterial({map:banks[kind],color:0xffffff,opacity:a,
       transparent:true,depthWrite:false,rotation:pick(-.798,.773)});
    const cloud=put(scene,new T.Sprite(mat),x,y,z);
    wisps.push({cloud,x,y,z,r,a,phase:rand(),rotate:mat.rotation,kind});
  }
  for(let i=0;i<19;i++){
    const x=pick(-10,11);
    billow(x,crest(x)+pick(-.421,4.611),pick(-23,-19),pick(4.29,11.31),i%4?2:1,pick(.423,.788));
  }
  for(let i=0;i<18;i++){
    const d=i/17,x=6.779-2.67*d+pick(-1.442,1.076);
    billow(x,.156+8.741*d,pick(-13.68,-10.51),pick(2.42,5.87)+1.4*d,d<.44?0:1,pick(.397,.726));
  }
  for(let i=0;i<12;i++){
    const x=pick(-8,4);
    billow(x,pick(.16,1.48),pick(-12.28,-10.31),pick(1.426,3.966),i%2,.365);
  }
  for(let i=0;i<8;i++){
    billow(pick(-8.96,-4.56),pick(2,14),pick(-14.18,-10.76),pick(3.8,7.4),i%2,.36);
  }
  const sparks=[];
  // Use one point layer for the flecks swept out of the hot face.
  const particles=new T.BufferGeometry();
  const cp=new T.Float32BufferAttribute(new Float32Array(126*3),3),rgb=[];
  for(let i=0;i<126;i++){
    sparks.push([pick(-9,6.8),pick(1.21,17.1),pick(-14.81,-11.12),rand()]);
    rgb.push(pick(1.06,3.92),pick(.13,.615),pick(.022,.078));
  }
  particles.setAttribute('position',cp);particles.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  const flecks=put(scene,new T.Points(particles,new T.PointsMaterial({
    size:.043,vertexColors:true,transparent:true,opacity:.681,depthWrite:false,blending:T.AdditiveBlending
  })));
  flecks.frustumCulled=false;
  const bounce=put(scene,new T.PointLight(0xff631f,64,15,2),-1.719,2.112,-6.421);
  const lipLight=put(scene,new T.PointLight(0xff6226,47,9.82,2),2.484,1.298,-10.354);
  const halo=put(scene,new T.PointLight(0xffae6b,18,8.25,2),.818,2.411,-4.468);
  // A low broken horizon of flattened fractured slabs, with small fallout on the near lip.
  scatter(rock,shard,plate,432,j=>{
    const x=pick(-10,8),p=surface((x-xStart)/xSpan,pick(.967,1.001));
    const a=pick(.067,.37);
    return [x,p[1]+.028,p[2]+.043,a*1.42,a*.719,a,C(0xa6a7a7).multiplyScalar(pick(.372,1.221)),pick(-.31,.27),pick(-.41,.38),pick(-.74,.61)];
  },'crumbled upper lip');
  const hauling=group(scene),haul=buildHaul(T,hauling,falloff,options);
  for(let j=0;j<21;j++){
    const s=j%2?1:-1,h=hash(j,87),f=hash(j,44);
    billow(s*(4.97+h*2.39)-f*1.202,.598+5.623*f,-10.761+1.251*h,1.714+2.828*h,f>.5?1:0,.425+.297*hash(j,73));
  }
  const resources={clouds,skin,shard,grain,mud,falloff};
  function pose(shot,u,t,camera,state={}){
    u=clamp(u);
    const progress=.25*u+.75*smooth(-.11,1.11,u);
    const isWall=shot===7||shot==="wall";
    hauling.visible=!isWall;observer.visible=isWall;
    if(isWall){
      actor.pose(u);
      const back=smooth(.259,.841,u);
      rear[0].set(1.367+.279*back,.949-.046*back,-.975+.421*back);
      rear[1].set(1.704+.146*back,.568,-.442+.213*back);
      seatHose();
      for(let j=0;j<2;j++){
        const foot=originIn(actor.feet[j],observer,V());
        marks[j].position.set(foot.x-.049,.003,foot.z-.036);
        marks[j].material.opacity=.829-2.791*foot.y;
      }
      penumbra.position.set(.739+.226*back,.002,-.934+.531*back);
    }

    rock.position.set(-.376+.873*u,.017*sin(4.27*u),-2.084+.155*progress);
    rock.scale.set(1+.012*u,.975+.042*progress,1-.017*progress);
    fire.offset.x=(.5-u)*.00171;fire.offset.y=(.5-u)*.00089;
    skin.emissiveIntensity=.924+.051*sin(8.13*u)+.033*sin(u*3.59+2.56);
    bounce.intensity=63+4.411*sin(u*7.31+.4);
    lipLight.intensity=47+4.059*cos(u*9.1);halo.intensity=16.78+1.64*sin(7.46*u);
    channel.position.y=.036*sin(5.42*u);channel.position.x=.141*sin(u*3.07);
    for(const {cloud,x,y,z,r,a,phase,rotate,kind} of wisps){
      const f=u-.5,p=TAU*phase;
      cloud.position.set(x-f*(1.022+phase*.91)+.123*sin(p+u*5.2),
        y+f*(1.78+phase*1.14)+.171*cos(4.9*u+p),z+.056*sin(7.13*u+p));
      const size=r*(1+f*.23+.062*sin(4.71*u+p));
      cloud.scale.set(size*(.966+.382*phase),size,1);
      cloud.material.rotation=rotate-.192*f;
      const heat=(kind===0?1:kind===1?.541:.068)*(.936+.134*sin(u*7.9+phase));
      cloud.material.color.setRGB(1+.593*heat,1+.065*heat,1-.207*heat);
      cloud.material.opacity=a*(.918+.142*sin(6.033*u+p));
    }
    for(let i=0;i<sparks.length;i++){
      const [x,y,z,p]=sparks[i];
      cp.setXYZ(i,x-(u-.5)*(.61+1.824*p)+.164*sin(8.232*u+11.3*p),
        y+(u-.5)*(1.371+p*2.39),z+.314*cos(3*u+p*TAU));
    }
    cp.needsUpdate=true;
    flecks.visible=isWall;
    if(!isWall){
      rock.scale.set(.87,.187,.873);rock.position.set(-5.09+.84*u,.056,-2.38);
      for(const {cloud} of wisps){cloud.position.y*=.286;cloud.scale.multiplyScalar(.525)}
      halo.position.set(-1.41,2.22,-3.45);halo.intensity=14.75+2.09*sin(8*u);
      return haul(u,t,camera,state);
    }
    halo.position.set(.818,2.307,-3.779);halo.intensity=21.4+1.573*sin(7.46*u);
    camera.near=.085;camera.far=149;
    camera.fov=71.85-3.71*u;
    camera.position.set(.469-.69*u,.812-.115*progress,5.625-.431*u);
    camera.lookAt(-.52+.241*u,3.814+1.339*progress-.397*progress*progress,-14.971);
    camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
    return {focus:9.022+.438*progress,keyTarget:[-.33,5.38,-8.437],span:30.81};
  };

  return {pose,resources};
}


// Fuse static groups by finish. All coordinates remain in the group's own
// space, so the resulting hulls, rotors, vehicles and clothing still move.
function fuse(T,root){
  root.updateWorldMatrix(true,true);
  const inverse=root.matrixWorld.clone().invert(),bins=new Map();
  root.traverse(o=>{
    if(!o.isMesh||o.isInstancedMesh||o.material.transparent||o.geometry.attributes.color||!o.visible)return;
    const bin=bins.get(o.material)||[];bin.push(o);bins.set(o.material,bin);
  });
  const point=new T.Vector3(),m=new T.Matrix4(),n=new T.Matrix3();
  for(const [material,objects] of bins){
    if(objects.length<2)continue;
    let length=0,total=0;
    for(const o of objects){length+=o.geometry.attributes.position.count;total+=o.geometry.index?.count||o.geometry.attributes.position.count}
    const pos=new Float32Array(length*3),nor=new Float32Array(length*3),uv=new Float32Array(length*2);
    const idx=length>=65535?new Uint32Array(total):new Uint16Array(total);
    let at=0,k=0;
    for(const o of objects){
      m.multiplyMatrices(inverse,o.matrixWorld);n.getNormalMatrix(m);
      const {position,normal,uv:coord}=o.geometry.attributes,index=o.geometry.index;
      const count=index?.count||position.count;
      for(let j=0;j<count;j++)idx[k++]=at+(index?index.array[j]:j);
      for(let j=0;j<position.count;j++,at++){
        point.fromBufferAttribute(position,j).applyMatrix4(m).toArray(pos,at*3);
        point.fromBufferAttribute(normal,j).applyNormalMatrix(n).toArray(nor,at*3);
        if(coord){uv[at*2]=coord.getX(j);uv[at*2+1]=coord.getY(j)}
      }
      o.removeFromParent();
    }
    const geo=new T.BufferGeometry();
    for(const [name,arr,size] of [['position',pos,3],['normal',nor,3],['uv',uv,2]])geo.setAttribute(name,new T.BufferAttribute(arr,size));
    geo.setIndex(new T.BufferAttribute(idx,1));
    const o=new T.Mesh(geo,material);o.castShadow=o.receiveShadow=true;root.add(o);
  }
}
function frame(T,cam,pos,aim,fov,span,focusAt=aim,target=aim,far=240){
  cam.near=.042;cam.far=far;cam.fov=fov;cam.position.set(...pos);cam.lookAt(...aim);
  cam.updateProjectionMatrix();cam.updateMatrixWorld(true);
  const axis=new T.Vector3(...aim).sub(cam.position).normalize();
  return {focus:new T.Vector3(...focusAt).sub(cam.position).dot(axis),keyTarget:target,span};
}
const finishes=new WeakMap();
function finish(T,kind,amount,materials){
  if(!finishes.has(T))finishes.set(T,new Map());
  const bank=finishes.get(T);
  if(!bank.has(kind)){
    const N=192,normals=new Uint8Array(N*N*4),rough=new Uint8Array(N*N*4),base=new Uint8Array(N*N*4),relief=new Float32Array(N*N);
    const metallic=kind==='metal',wood=kind==='timber',rib=kind==='zinc',road=kind==='tarmac';
    for(let j=0;j<N;j++)for(let i=0;i<N;i++){
      const u=i/N,v=j/N,k=i+N*j,a=4*k,q=hash(136+i,j),grain=fb(9.37*u,11.67*v),stain=fb(56*u,3.8*v);
      const streak=smooth(.568,.831,stain+.141*q),dir=sin(2*PI*(v*17+.033*sin(14*u)+.116*grain));
      const board=wood?bump((.5+.5*dir)*14):0;
      const seam=rib?.5+.5*cos(TAU*23*u):0;
      const wet=road?.687*smooth(.537,.718,grain+.132*stain):0;
      const dirt=wood?.52*smooth(.392,.018,v-.199*streak):.077*streak;
      relief[k]=.237*grain+(road?.37:wood?.144:.078)*q+.101*streak+.457*seam-.329*board;
      const tint=.784+.153*q+.142*grain-dirt-.18*board-.152*seam;
      base[a]=255*clamp(tint+.112*streak);base[a+1]=255*clamp(tint-.061*streak);base[a+2]=255*clamp(tint-.123*streak);base[a+3]=255;
      const f=clamp(.689+.212*grain+.169*q+.132*streak-wet-(metallic?.19:0));
      rough[a]=rough[a+1]=rough[a+2]=255*f;rough[a+3]=255;
    }
    for(let j=0;j<N;j++)for(let i=0;i<N;i++){
      const a=i+N*j,b=4*a,x=relief[j*N+(i+N-1)%N]-relief[j*N+(i+1)%N],y=relief[(j+N-1)%N*N+i]-relief[(j+1)%N*N+i];
      const w=127/sqrt(x*x+y*y+.123);
      normals[b]=127+w*x;normals[b+1]=127+w*y;normals[b+2]=127+w*.35;normals[b+3]=255;
    }
    const tex=data=>{
      const t=new T.DataTexture(data,N,N);t.wrapS=t.wrapT=T.RepeatWrapping;t.generateMipmaps=true;
      t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.anisotropy=4;
      if(road)t.repeat.set(18,13);t.needsUpdate=true;return t;
    };
    bank.set(kind,[tex(normals),tex(rough),tex(base)]);
  }
  const [normal,rough,base]=bank.get(kind);
  for(const m of materials){
    m.normalMap=normal;m.normalScale.set(amount,amount);m.roughnessMap=rough;
    if(!m.map&&(kind==='timber'||kind==='zinc'||kind==='tarmac'||kind==='metal'))m.map=base;
  }
}
function easedBox(T,parent,material,x,y,z,w,h,d){
  const fillet=min(.065,min(w,h,d)*.132);
  const g=new T.BoxGeometry(w,h,d,4,4,4),p=g.attributes.position,n=g.attributes.normal;
  const a=new T.Vector3(),v=new T.Vector3(),L=new T.Vector3(w/2-fillet,h/2-fillet,d/2-fillet),lo=L.clone().negate();
  for(let i=0;i<p.count;i++){
    a.fromBufferAttribute(p,i);v.copy(a).clamp(lo,L);a.sub(v).normalize();v.addScaledVector(a,fillet);
    p.setXYZ(i,v.x,v.y,v.z);n.setXYZ(i,a.x,a.y,a.z);
  }
  const part=new T.Mesh(g,material);parent.add(part);part.position.set(x,y,z);
  part.castShadow=part.receiveShadow=true;return part;
}

function gear(T){
  const base=kit(T),{lit,V,mesh,group,box,lathe}=base;
  const black=lit(0x171f29,.675),dark=lit(0x394550,.472,.238);
  const steel=lit(0xadb3ae,.327,.669),alloy=lit(0x5b6468,.418,.485),brass=lit(0xbd7842,.392,.603);
  const ivory=lit(0xe0dacf,.483,.136),gold=lit(0xe19837,.453,.26),rust=lit(0x934032,.715,.199);
  const glass=lit(0x193e54,.144,.48,{emissive:0x10232b}),red=lit(0xba271c,.412,.303);
  const lamp=lit(0xffedc9,.26,.131,{emissive:0xffe6be,emissiveIntensity:2.68});
  const amber=lit(0xf3530d,.365,.162,{emissive:0xfe4112,emissiveIntensity:1.55});
  const tyreGeo=new T.TorusGeometry(.736,.262,12,32),up=V(0,1,0);
  function wheel(g,x,y,z,r,axis=0,paint=alloy){
    const o=group(g,x,y,z);o.rotation.y=axis;
    const tire=mesh(o,tyreGeo,black);tire.scale.setScalar(r);
    for(const [a,d,b,m] of [[.788,0,.443,black],[.59,.189,.11,paint],[.441,.246,.024,dark],[.248,.259,.091,steel]]){
      const hub=lathe(o,m,0,0,r*d,r*a,r*b,r*a,26);hub.rotation.x=PI/2;
    }
    for(let i=0;i<7;i++){
      const n=TAU*i/7;
      lathe(o,steel,.341*r*sin(n),.341*r*cos(n),.273*r,.051*r,.06*r,.05*r,6).rotation.x=PI/2;
    }
    return o;
  }
  function strut(g,mat,a,b,r,bottom=r,n=12){
    const p=V(...a),d=V(...b).sub(p),q=p.clone().addScaledVector(d,.5);
    const rod=lathe(g,mat,...q.toArray(),r,d.length(),bottom,n);
    rod.quaternion.setFromUnitVectors(up,d.normalize());return rod;
  }
  function beam(g,mat,a,b,w,d){
    const dir=V(...b).sub(V(...a)),q=V(...a).addScaledVector(dir,.5);
    const o=box(g,mat,...q.toArray(),w,dir.length(),d);o.quaternion.setFromUnitVectors(up,dir.normalize());return o;
  }
  function shadow(g,map,x,y,z,w,d,a,angle=0){
    const material=new T.MeshBasicMaterial({map,color:0x020811,transparent:true,opacity:min(.983,a*1.164),depthWrite:false});
    const o=mesh(g,new T.PlaneGeometry(w*1.11,d*1.11),material,x,y,z);
    o.rotation.set(-PI/2,0,angle);return o;
  }
  const panels=(parent,m,x,y,z,w,h,d)=>min(w,h,d)>.154&&max(w,h,d)>.482?
    easedBox(T,parent,m,x,y,z,w,h,d):box(parent,m,x,y,z,w,h,d);
  return {...base,box:panels,black,dark,steel,alloy,brass,ivory,gold,rust,glass,red,lamp,amber,wheel,strut,beam,shadow};
}
function plume(T,parent,clouds,count,base,size,height,drift,hot=0){
  const bank=[];
  for(let i=0;i<count;i++){
    const map=clouds[i%4||!hot?2:1],m=new T.SpriteMaterial({map,transparent:true,opacity:.67,depthWrite:false});
    const o=new T.Sprite(m);parent.add(o);bank.push([o,(i+hash(i)) / count,hash(i,531),hash(i,91),hash(i,411)]);
  }
  return (time,alpha=1)=>{
    for(const [o,a,k,v,b] of bank){
      const f=(a+time*(.54+.34*v))%1,r=size*(.478+1.072*f)*(.81+.56*k);
      o.position.set(base[0]+(k-.5)*size*.87-drift*f+sin(11*f+4*v)*size*.125,base[1]+f*height,base[2]+(b-.5)*size*.65);
      o.scale.set(r*(1.134+.194*sin(5*f+b)),r,1);o.material.rotation=4.57*b-.61*f;
      o.material.opacity=alpha*(.54+.258*b)*smooth(0,.086,f)*smooth(1,.588,f);
    }
  };
}


function weather(T,seed,glass){
  const n=192,data=new Uint8Array(n*n*4);
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const u=i/n,v=j/n,g=hash(i+seed,j),m=fb(u*7.9+seed,v*4.5);
    const rain=fb(74*u+seed,3.47*v),fleck=smooth(.6,.861,m+.218*g);
    const bottom=smooth(.51,.008,v-.097*sin(8*u));
    const k=4*(i+n*j);
    if(glass){
      const horizon=.374+.127*sin(6*u)+.071*noise(13*u+seed,13);
      const sky=smooth(horizon-.037,horizon+.023,v);
      const glint=bump((u-.39*v-.21)/.193)+.298*bump((u-.39*v-.522)/.041);
      const warm=smooth(.4,.062,u)*smooth(.714,.313,v);
      data[k]=19+16*sky+35*glint+74*warm;
      data[k+1]=24+41*sky+47*glint+16*warm;
      data[k+2]=36+56*sky+67*glint+14*m;
    }else{
      const k0=(.68+.187*m+.14*g-.258*bottom-.197*fleck+.171*rain)*255;
      data[k]=min(255,k0);data[k+1]=min(255,k0-29*bottom);data[k+2]=min(255,k0-43*bottom);
    }
    data[k+3]=255;
  }
  const map=new T.DataTexture(data,n,n);map.generateMipmaps=true;
  map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;map.needsUpdate=true;
  return map;
}

function fishingQuay(T,scene,falloff){
  const k=gear(T),{lit,box,tube,group,lathe,blob,beam,strut,shadow,black,dark,steel,glass,ivory,rust,gold}=k;
  const wood=lit(0x926245,.786),rope=lit(0x9b865e,.859),blue=lit(0x466878,.698),slat=lit(0x558293,.77);
  const gantry=group(scene),net=lit(0x344c49,.742),cedar=lit(0xb17a48,.741);
  const warm=lit(0xffcc79,.441,.098,{emissive:0xff9a41,emissiveIntensity:1.518});
  const bricks=lit(0x66544c,.911),paint=[blue,rust,slat];
  finish(T,'timber',.463,[wood,cedar,blue,rust,slat]);finish(T,'zinc',.242,[dark,black]);finish(T,'tarmac',.269,[bricks]);
  // A low timber store extends over the harbour on piles. Corrugated
  // flashing, window reveals and a hanging light catch the ash-coloured key.
  for(const [j,x,z,y,w] of [[0,-3.686,-4.785,2.745,3.456],[1,1.926,-6.552,2.517,3.122],[2,4.291,-6.13,3.584,2.892]]){

    const cabin=group(gantry,x,0,z);cabin.rotation.y=[.067,-.051,.045][j];
    const d=1.962+.146*j,h=y/w;
    box(cabin,bricks,0,-.093,0,w+.491,.471,2*d+.273);
    box(cabin,paint[j],0,y*.5,0,w,y,2*d);
    for(let i=0;i<17;i++){
      const lo=.22+(y-.249)*i/17;
      box(cabin,paint[j],0,lo,d,w,.036,.037);
    }
    const rise=w*.317;
    for(let i=0;i<16;i++)box(cabin,paint[j],0,y+rise*i/16,0,w*(1-i/16),rise/16+.012,2*d);
    for(const s of [-1,1]){
      const roof=group(cabin,s*w*.264,y+.453*rise,0);roof.rotation.z=-s*.561;
      box(roof,black,0,0,0,w*.691,.103,2*d+.382);
      for(let i=0;i<21;i++)box(roof,dark,0,.063,(i-10)*.098*d,w*.687,.039,.037);
      box(roof,ivory,0,0,d+.191,w*.691,.16,.098);
      box(cabin,ivory,s*(w*.5-.041),.5*y,d+.03,.101,y,.113);
      const win=group(cabin,s*w*.226,y*.624,d+.092);
      box(win,ivory,0,0,0,.942,.984,.092);
      box(win,glass,0,0,.046,.836,.866,.067);
      box(win,ivory,0,0,.091,.042,.871,.033);box(win,ivory,0,.053,.092,.846,.042,.034);
      box(win,wood,0,-.512,.017,1.03,.068,.284);
    }
    box(cabin,bricks,.661,y+rise*.83,-.711,.343,1.59,.453);
    box(cabin,dark,.661,y+rise*.83+.832,-.711,.428,.109,.541);
    tube(cabin,steel,.036,[[w*.5+.169,y-.076,d],[w*.48,y-.143,d+.071],[w*.45,.268,d+.089],[w*.45,.14,d+.21]]);
    blob(cabin,warm,0,y+.151,d+.134,.076,.094,.084);
    lathe(cabin,dark,0,y+.241,d+.134,.076,.116,.196);
    if(!j)shadow(scene,falloff,x,.001,z+1.93,6.214,2.107,.66);
  }
  for(const [i,x,z] of [[0,-2.938,-1.682],[1,-3.621,-1.139],[2,1.796,1.211],[3,2.391,1.219]]){

    const a=group(gantry,x,0,z);a.rotation.y=.126+.526*sin(i*1.643);
    const m=i%3?wood:blue;
    box(a,black,0,.104,0,.563,.089,.447);
    for(const s of [-1,1]){
      for(let j=0;j<4;j++){
        box(a,m,s*.298,.057+j*.089,0,.027,.077,.511);
        box(a,m,0,.057+j*.089,s*.241,.56,.077,.026);
      }
      for(const q of [-1,1])box(a,i%3?cedar:slat,s*.271,.199,q*.223,.055,.398,.059);
    }
    shadow(scene,falloff,x,.002,z,1.164,.932,.955,a.rotation.y);
    shadow(scene,falloff,x,.004,z,.857,.706,.793,a.rotation.y);
    if(i===2||i===4){
      for(let j=0;j<14;j++){
        const d=(j-6.5)*.043;
        tube(a,net,.009,[[-.287,.379,d*.661],[.001,.438+.039*sin(j),d*.76],[.284,.389,d*.68],[.314,.179,d*.728]],12,5);
        tube(a,net,.008,[[d,.395,-.243],[d,.444+.036*cos(j),-.029],[d,.418,.213],[d,.123,.285]],12,5);
      }
      for(let j=0;j<5;j++)blob(a,j%2?ivory:gold,.104*cos(j*2.7),.454+.009*j,.127*sin(j*2.7),.044,.05,.043);
    }
  }
  for(let i=0;i<2;i++){
    const a=group(gantry,-2.01+3.6*i,0,1.205-.183*i);
    lathe(a,dark,0,.032,0,.184,.073);
    lathe(a,black,0,.214,0,.121,.386);
    lathe(a,steel,0,.423,0,.166,.057);
    const p=[];
    for(let j=0;j<=36;j++){
      const t=TAU*2.611*j/36;p.push([.137*sin(t),.086+.012*t,.136*cos(t)]);
    }
    tube(a,rope,.031,p,56,7);
    shadow(scene,falloff,a.position.x,.002,a.position.z,.979,.773,.761);
  }
  tube(gantry,rope,.026,[[-2.08,.111,1.22],[-1.947,.029,1.552],[-.834,.026,1.418],[.199,.024,1.943],[1.212,.027,1.821],[1.598,.191,1.183]],67,7);
  fuse(T,gantry);
}

function pumpTruck(T,scene,falloff,options={}){
  const k=gear(T),{V,lit,group,box,lathe,tube,black,dark,steel,alloy,brass,ivory,gold,rust,glass,red,lamp,amber,wheel,strut,shadow}=k;
  const truck=group(scene);truck.name='harbour pump truck';
  const old=lit(options.trim??0x781c18,.543,.251),panel=lit(0x62625c,.614,.292);
  // Light rolls off the small radius of the pressed panels as the pan crosses
  // the cab. Dirt lies in the lower lip, with fainter vertical rain tracks.
  const wear=weather(T,17,0),glint=weather(T,46,1);
  red.color.set(options.paint??0xa32a20);red.roughness=options.roughness??.613;red.map=old.map=wear;
  finish(T,'metal',.183,[red,old,panel,steel,alloy,brass]);
  glass.map=glint;glass.color.set(0x9eb7bc);glass.roughness=.337;glass.metalness=.243;
  const seal=lit(0x151f25,.625,.102);
  const chalk=lit(0xb8c0b9,.54,.145,{map:wear});
  const rubber=lit(0x1e2025,.707,.054);
  const boxRound=(parent,material,x,y,z,w,h,d,r)=>{
    const g=new T.BoxGeometry(w,h,d,6,6,6),P=g.attributes.position,N=g.attributes.normal;
    const A=V(),B=V(),R=V(w*.5-r,h*.5-r,d*.5-r),L=R.clone().negate();
    for(let i=0;i<P.count;i++){
      A.fromBufferAttribute(P,i);B.copy(A).clamp(L,R);
      A.sub(B).normalize();B.addScaledVector(A,r);
      P.setXYZ(i,B.x,B.y,B.z);N.setXYZ(i,A.x,A.y,A.z);
    }
    return k.mesh(parent,g,material,x,y,z);
  };
  box(truck,black,.406,.588,0,6.127,.37,1.712);
  boxRound(truck,red,1.285,1.443,0,4.396,1.386,1.885,.086);
  box(truck,old,1.336,2.104,0,4.508,.133,1.932);
  const hubs=[];
  for(const z of [-1,1]){
    for(const x of [-1.737,2.532]){
      const axle=group(truck,x,.452,0);hubs.push(axle);
      wheel(axle,0,0,.897*z,.462,z<0?PI:0,old);
      shadow(truck,falloff,x,.004,.936*z,1.298,.976,.947);
      shadow(truck,falloff,x,.005,.936*z,.721,.51,.967);
      const rim=k.mesh(axle,new T.TorusGeometry(.261,.031,8,31),alloy,0,0,1.018*z);
      for(let j=0;j<21;j++){
        const a=TAU*j/21,p=box(axle,rubber,.442*sin(a),.003+.442*cos(a),.917*z,.074,.025,.166);
        p.rotation.z=-a;
      }
      tube(truck,black,.063,[[x-.536,.541,.996*z],[x-.404,.879,.996*z],[x,.998,.996*z],[x+.411,.851,.996*z],[x+.512,.513,.996*z]],16,7);
    }
    const a=group(truck,-1.816,1.337,0);
    boxRound(a,old,-.004,.052,.947*z,1.387,.777,.076,.031);
    boxRound(a,seal,-.148,.739,.921*z,1.288,.644,.064,.03);
    boxRound(a,glass,-.148,.739,.952*z,1.212,.566,.041,.017);
    box(a,alloy,-.144,.448,.993*z,1.251,.023,.011);
    for(const n of [-.741,.457])box(a,red,n,.739,.975*z,.059,.699,.046);
    box(a,seal,-.309,.739,.975*z,.034,.568,.021);
    for(let p=0;p<6;p++){
      box(a,seal,-1.088+.046*p,.026,.938*z,.024,.195,.024).rotation.z=-.106;
    }
    for(const x of [-.778,-.221,.426])box(a,red,x,.731,.935*z,.055,.69,.059);
    box(a,alloy,-.147,.391,.978*z,1.393,.027,.039);
    box(a,steel,.232,.194,.993*z,.152,.025,.041);
    tube(a,dark,.023,[[-.56,.482,.954*z],[-.69,.583,1.203*z],[-.69,.839,1.203*z]]);
    box(a,alloy,-.69,.748,1.189*z,.069,.26,.154);
    for(let i=0;i<4;i++){
      const x=-.412+.94*i;
      box(truck,ivory,x,1.574,.939*z,.878,.986,.051);
      box(truck,panel,x,1.55,.966*z,.822,.91,.028);
      for(let j=0;j<10;j++)box(truck,steel,x,1.175+.081*j,.985*z,.822,.016,.018);
      box(truck,dark,x,1.184,1.001*z,.268,.035,.057);
    }
    box(truck,steel,.737,.734,.988*z,1.014,.077,.119);
    strut(truck,steel,[-.935,2.303,.854*z],[3.4,2.303,.854*z],.052);
    for(let j=0;j<13;j++)box(truck,alloy,-.75+.328*j,2.3,0,.041,.055,1.679);
  }
  boxRound(truck,red,-1.896,1.316,0,1.579,.973,1.88,.127);
  boxRound(truck,red,-1.895,2.435,0,1.672,.142,1.967,.067);
  boxRound(truck,old,-1.895,2.376,0,1.684,.057,1.989,.026);
  for(const s of [-1,1]){
    boxRound(truck,red,-2.613,2.086,.92*s,.161,.659,.126,.041).rotation.z=-.107;
    boxRound(truck,red,-1.151,2.101,.944*s,.133,.691,.131,.039);
    box(truck,steel,-1.083,1.213,.987*s,.037,.901,.046);
    for(let j=0;j<4;j++)box(truck,alloy,-2.826+j*.073,1.236,.914*s,.031,.194,.028).rotation.z=.243;
    for(const y of [1.052,1.592])box(truck,alloy,-2.471,y,1.019*s,.074,.089,.033);
    for(const y of [1.01,1.678])for(let n=0;n<6;n++)k.blob(truck,alloy,-2.342+n*.193,y,.997*s,.009,.009,.009);
    boxRound(truck,seal,-2.537,1.432,.994*s,.117,.164,.062,.025);
    boxRound(truck,amber,-2.543,1.431,1.026*s,.09,.13,.041,.017);
    box(truck,old,-2.357,2.551,.738*s,.296,.091,.268);
  }
  box(truck,glass,-2.613,2.092,0,.049,.635,1.803).rotation.z=-.106;
  box(truck,ivory,-2.668,2.092,0,.049,.673,.045).rotation.z=-.106;
  boxRound(truck,red,-2.686,1.208,0,.596,.794,1.824,.107);
  boxRound(truck,old,-2.704,1.594,0,.592,.089,1.799,.04);
  boxRound(truck,seal,-3.023,.718,0,.212,.224,2.021,.067);
  boxRound(truck,alloy,-3.062,.719,0,.221,.182,2.026,.061);
  box(truck,black,-2.984,1.209,0,.061,.604,1.13);
  for(let i=0;i<14;i++)box(truck,alloy,-3.026,1.204,-.53+i*.081,.027,.577,.028);
  for(const z of [-.737,.737]){
    lathe(truck,steel,-2.996,1.194,z,.147,.112).rotation.z=PI/2;
    lathe(truck,lamp,-3.062,1.194,z,.109,.024).rotation.z=PI/2;
    lathe(truck,black,-2.393,2.527,z,.105,.065);
    lathe(truck,amber,-2.393,2.641,z,.085,.179,.103);
  }
  for(const s of [-1,1]){
    box(truck,chalk,-1.807,1.413,.997*s,1.361,.07,.017);
    box(truck,steel,-1.921,.924,1.021*s,1.394,.087,.17);
    for(const x of [-2.512,-1.152])box(truck,old,x,1.34,.997*s,.033,.856,.03);
    box(truck,amber,-2.631,1.413,.942*s,.191,.107,.081);
    box(truck,steel,-1.195,1.548,1.019*s,.164,.042,.053);
    box(truck,old,-1.213,1.476,1.012*s,.066,.032,.031);
    box(truck,seal,-1.423,2.073,.973*s,.027,.569,.024);
    const branch=group(truck,-.056,2.486,.485*s);
    lathe(branch,old,0,0,0,.365,.316).rotation.x=PI/2;
    for(let i=0;i<5;i++){
      const reel=k.mesh(branch,new T.TorusGeometry(.09+i*.061,.03,8,33),i%2?rust:brass,0,0,.168*s);
    }
    lathe(branch,alloy,0,0,.213*s,.079,.151).rotation.x=PI/2;
    for(let j=0;j<2;j++)box(truck,old,.514+2.629*j,2.371,.836*s,.088,.339,.069);
    strut(truck,steel,[.444,2.548,.836*s],[3.431,2.548,.836*s],.028);
  }
  for(const k of [-1,1])strut(truck,black,[-2.652,1.809,.133*k],[-2.659,1.858,.733*k],.014);
  const lampLight=new T.PointLight(0xff3d16,1.2,3.1,2);
  truck.add(lampLight);lampLight.position.set(-2.379,2.748,.71);
  for(let j=0;j<2;j++)for(let h=0;h<2;h++){
    const x=.036+j*.352,y=.869+.228*h;
    lathe(truck,dark,x,y,.964,.128,.122,.128,22).rotation.x=PI/2;
    lathe(truck,brass,x,y,1.012,.094,.133,.107,23).rotation.x=PI/2;
    lathe(truck,alloy,x,y,1.086,.107,.049,.107,12).rotation.x=PI/2;
    lathe(truck,black,x,y,1.114,.061,.024,.062,16).rotation.x=PI/2;
  }
  const socket=group(truck,.388,.869,1.134);
  socket.name='outboard coupling';
  // Lower the roofline without squashing the wheels or their contact.
  const inside=new T.Matrix4(),local=V(),back=new T.Matrix4();
  truck.updateWorldMatrix(true,true);
  truck.traverse(o=>{
    if(!o.isMesh||o.material.transparent)return;
    inside.copy(truck.matrixWorld).invert().multiply(o.matrixWorld);back.copy(inside).invert();
    if(o.geometry.attributes.position.count===0)return;
    o.geometry=o.geometry.clone();
    const p=o.geometry.attributes.position;
    for(let i=0;i<p.count;i++){
      local.fromBufferAttribute(p,i).applyMatrix4(inside);
      if(local.x<-.939&&local.y>1.655)local.y=1.655+(local.y-1.655)*.857;
      local.applyMatrix4(back);p.setXYZ(i,local.x,local.y,local.z);
    }
    o.geometry.computeBoundingSphere();
  });
  lampLight.position.y=2.576;
  if(options.distance)for(const hub of hubs){truck.remove(hub);fuse(T,hub)}
  fuse(T,truck);shadow(truck,falloff,.196,.001,.1,9.197,3.571,.911);
  if(options.distance)truck.add(...hubs);
  return {truck,socket,signal(u,on=true){
    if(options.distance)for(const hub of hubs)hub.rotation.z=-truck.position.x/.462;
    lampLight.intensity=on?.12+2.764*pow(.5+.5*cos(u*21),4):0;
    amber.emissiveIntensity=on?1.55:.041;
  }};
}

function lineTeam(T,scene,falloff,socket,options={}){
  const {V,group,shadow,lathe,brass,dark}=gear(T);
  const number=countOf(options.count??3,3);
  const supply=socket??group(scene,...(options.source??[1.64*(number-1)-.132,.073,-2.62]));
  if(!socket){
    supply.name='supply coupling';
    for(const [z,r,h,m] of [[-.063,.058,.165,brass],[-.086,.067,.024,dark],[.017,.063,.023,dark]])
      lathe(supply,m,0,0,z,r,h).rotation.x=PI/2;
    shadow(supply,falloff,0,-.068,-.037,.27,.54,.796);
  }
  const crew=[],controls=[];
  for(const [i,x,z,yaw,helm,coat,sz] of [[0,-1.284,-1.094,1.231,0xe29b26,0x243546,1.01],[1,-.156,-.587,.195,0xe6c37c,0x384554,.962],[2,1.154,-.076,.838,0xda7431,0x253540,1.042]]){
    if(i>=number)break;
    const actor=createFirefighter(T,scene,{helmetColor:options.helmets?.[i]??options.helmet??helm,coat:options.coat??coat,trousers:options.trousers,tape:options.tape,hoseColor:options.hoseColor,role:i,uncovered:i===0,lod:i?.728:1,carrier:i!==0,pitch:[-.056,-.17,.146][i],turn:[.21,1.103,.561][i]});
    actor.root.name='line team '+i;actor.root.position.set(x,.001,z);actor.root.rotation.y=yaw;actor.root.scale.setScalar(sz);
    const head=actor.head,body=actor.body;body.remove(head);fuse(T,body);body.add(head);
    actor.root.remove(body);
    for(const limb of actor.braced)actor.root.remove(limb.lower);
    fuse(T,actor.root);
    for(const limb of actor.braced)actor.root.add(limb.lower);
    actor.root.add(body);
    for(const f of actor.feet){
      const p=originIn(f,scene,V());shadow(scene,falloff,p.x-.019,.003,p.z-.04,.388,.648,.947,-yaw);
    }
    shadow(scene,falloff,x,.001,z,1.412,1.108,.515);
    actor.pose(0);crew.push(actor);
  }
  // The rigid equipment moves with both grips. The slack is solved only
  // between the moving ferrules, so the three carriers pull on one line.
  for(let i=0;i<number;i++){
    const port=crew[i].hosePort,end=i<number-1?crew[i+1].mouth:supply;
    const a=originIn(port,scene,V()),b=originIn(end,scene,V());
    const pts=!socket||i<number-1||number<3?[...Array.from({length:7},(_,j)=>a.clone().lerp(b,(j+1)/8)),b]:
       [V(1.68,.862,-.174),V(1.97,.421,-.182),V(2.297,.081,-.406),V(2.54,.042,-.751),V(2.616,.042,-1.081),V(2.671,.226,-1.584),V(2.674,.704,-1.927),b];
    const feed=createFeedHose(T,scene,port,pts,{color:options.hoseColor});
    const feet=Array.from({length:7},()=>shadow(scene,falloff,0,.002,0,.287,.173,.342));
    controls.push([a,b,port,end,pts,feed,feet]);
  }
  const prime=crew[0],tip=V(),target=V(),axis=V();
  const stream=options.canSpray?waterJet(T,scene,.033,.591,4):null;
  return (u,t,cam,state={})=>{
    const action=state.action??options.action;
    if(action==='hold')u=.834+.017*sin(6.141*u);
    if(action==='pull')u=.038+.593*u;
    const push=smooth(.419,1.031,u);
    for(let i=0;i<number;i++){
      const c=crew[i],v=smooth([-.119,.014,.219][i],[.743,.868,1.103][i],u),pull=sin(PI*v);
      c.pose(.071+.592*v+.038*i);
      const B=c.body,H=c.head;
      if(i===0){
        const brace=smooth(.568,.937,u),look=smooth(.743,1.023,u);
        B.position.set(-.023-.047*pull+.059*brace,.946-.068*pull-.061*brace,.031-.129*pull+.082*brace);
        B.rotation.set(-.129-.213*pull+.184*brace,.214+.061*v,.045+.071*pull-.141*brace);
        H.rotation.set(-.029-.117*sin(PI*u)+.038*look,.797-.13*v+.068*push-.476*look,.035*sin(u*7));
        c.gaze(u);
        for(const limb of c.braced)limb.set();
      }else if(i===1){
        B.position.set(.058-.139*v,.867-.114*pull+.033*v,-.018-.016*pull);
        B.rotation.set(-.106-.132*pull,-.066+.32*v,-.173+.413*v);
        H.rotation.set(-.251+.3*v,-.412+.982*v,-.077*cos(u*6));
      }else{
        B.position.set(.021-.056*pull,.914-.061*pull,.033-.051*pull);
        B.rotation.set(-.445+.307*v+.041*sin(u*7),.013-.241*pull,-.082+.241*pull);
        H.rotation.set(.007+.221*pull,.329-.537*v,-.112*cos(u*5));
      }
      c.root.updateWorldMatrix(true,true);
    }
    for(let j=0;j<number;j++){
      const [a,b,start,end,pts,feed,feet]=controls[j];
      originIn(start,scene,a);originIn(end,scene,b);
      if(j===number-1&&(!socket||number<3)){
        for(let l=0;l<7;l++){
          const v=(l+1)/8,p=pts[l].lerpVectors(a,b,v);
          p.y=max(.042,mix(a.y,b.y,v)-.683*sin(PI*v));
          p.x+=.294*sin(PI*v);
        }
        pts[0].copy(a).addScaledVector(axis.subVectors(a,originIn(crew[j].mouth,scene,target)).normalize(),.169);
        if(!socket)pts[6].set(b.x,.05,b.z+.181);
      }else if(j<number-1){
        const sag=.563-.128*smooth(.214,.783,u);
        for(let l=0;l<7;l++){
          const v=(l+1)/8,g=sin(PI*v);
          const p=pts[l].copy(a).lerp(b,v);
          if(!j){
            p.y=[a.y-.093,a.y*.475,.112,.042,.044,.221,b.y-.106][l];
            p.z-=(.598-.068*sin(5.41*u))*g*g;
          }else{
            p.y-=sag*g*g;
            p.z-=.227*g;
          }
        }
        // Keep a straight approach through each collar before letting
        // the open span sag. It avoids exposing the cut face at a bend.
        axis.subVectors(a,originIn(crew[j].mouth,scene,target)).normalize();
        pts[0].copy(a).addScaledVector(axis,.115);
        axis.subVectors(b,originIn(crew[j+1].hosePort,scene,target)).normalize();
        pts[6].copy(b).addScaledVector(axis,.114);
        if(!j){
          pts[5].lerpVectors(pts[4],pts[6],.538);pts[5].y=.303;
          pts[5].z-=.056;
        }
      }
      feed.seatHose();
      for(let l=0;l<7;l++){
        const p=pts[l];feet[l].position.set(p.x,.002,p.z);
        feet[l].material.opacity=.634*smooth(.45,.04,p.y);
      }
    }
    originIn(prime.mouth,scene,tip);
    if(stream){
      axis.subVectors(tip,originIn(prime.hosePort,scene,target)).normalize();
      target.copy(tip).addScaledVector(axis,options.range??3.6);
      const arc=max(.042,target.y*.25);target.y=.026;
      stream(u*1.28,tip,target,clamp(state.pressure??(action==='spray'?smooth(.054,.387,u):0)),arc);
    }
    return tip;
  };
}

function buildHaul(T,scene,falloff,options={}){
  if(options.town!==false)fishingQuay(T,scene,falloff);
  const fill=new T.PointLight(0xffb479,1.223,2.83,2);
  const reflection=new T.PointLight(0xff5921,7.372,5.629,2);
  reflection.position.set(-2.741,.746,-1.043);scene.add(reflection);
  fill.position.set(-2.506,1.97,-.064);scene.add(fill);

  const engine=pumpTruck(T,scene,falloff,{paint:options.truckColor});
  engine.truck.position.set(1.542,0,-3.234);engine.truck.rotation.y=.257;
  const team=lineTeam(T,scene,falloff,engine.socket,options);
  return (u,t,cam,state={})=>{
    const h=.216*u+.784*smooth(-.04,1.05,u),push=smooth(.419,1.031,u);
    engine.signal(u,state.beacon!==false);
    reflection.intensity=8.266+1.067*sin(7.551*u)+.454*cos(19.45*u);
    team(u,t,cam,state);
    const eye=[-1.493-.411*h-1.329*push,2.063-.431*h-.206*push,6.093-.881*h-3.625*push];
    const aim=[-.125-.043*h-1.484*push,1.179-.021*h+.143*push,-1.562+.508*push];
    return frame(T,cam,eye,aim,55.97-2.42*h-17.35*push,9.25,[aim[0]+.191*push,1.18+.294*push,-1.31+.253*push],[0,1.065,-1.887]);
  };
}

// A pressurised stream with a solid core, high speed strands and a second,
// ballistic population of drops after contact. Source and impact may move.

function waterJet(T,parent,width,power,kind){
  const {V,lit,mesh,grid}=kit(T),rings=96,sides=23;
  const core=lit(0x5ca7dc,.189,.125,{vertexColors:true,emissive:0x1672aa,emissiveIntensity:.47,side:T.DoubleSide});
  const geo=grid(sides,rings,()=>[0,0,0,1,1,1],true),flow=mesh(parent,geo,core);
  flow.frustumCulled=flow.castShadow=false;flow.name='sea water stream';
  const p=geo.attributes.position,c=geo.attributes.color;
  const ice=lit(0xc9f0ff,.193,.13,{emissive:0x7dc7f8,emissiveIntensity:.52});
  const spray=new T.InstancedMesh(new T.IcosahedronGeometry(1,kind===8?0:1),ice,kind===8?1105:224);
  parent.add(spray);spray.frustumCulled=false;
  const axis=V(),perp=V(),away=V(),pt=V(),Y=V(0,1,0),Z=V(0,0,1),o=new T.Object3D();
  const streaks=kind===8?742:92;
  const drops=Array.from({length:spray.count},(_,j)=>[hash(j,8),hash(84,j),hash(j,287),hash(j,39),hash(j,110)]);
  return (time,a,b,progress,arc)=>{
    const wet=clamp(progress);
    const delta=V().subVectors(b,a);
    flow.visible=spray.visible=wet>.0001;
    function center(v){
      pt.copy(a).addScaledVector(delta,v);
      pt.y+=4*v*(1-v)*arc;
      if(kind===5)pt.x-=.095*sin(PI*v);
      axis.copy(delta);axis.y+=4*(1-2*v)*arc;
      if(kind===5)axis.x-=.095*PI*cos(PI*v);
      axis.normalize();perp.crossVectors(axis,Z).normalize();away.crossVectors(perp,axis);
    }
    for(let i=0;i<=rings;i++){
      const v=i/rings*wet;
      center(v);
      for(let j=0;j<=sides;j++){
        const key=i*(sides+1)+j,theta=TAU*j/sides;
        const line=cos(7*theta+v*5.77+1.231*sin(v*13-time*13.85))+.564*cos(13*theta-time*5.312-10.74*v);
        const foam=kind===8?(.931-.613*smooth(.104,.848,v))*(1+.162*sin(71*v-53*time+3*theta)+.112*cos(101*v-71*time+5*theta)):1;
        const scale=foam*width*(.883+.278*v+.41*v**9+.077*line+.078*sin(34*v-29*time+theta));
        const w=scale*cos(theta),d=scale*sin(theta);
        p.setXYZ(key,pt.x+perp.x*w+away.x*d,pt.y+perp.y*w+away.y*d,pt.z+perp.z*w+away.z*d);
        const h=pow(clamp((line+.572)*.508),2);
        c.setXYZ(key,.914+4.223*h,.865+1.317*h,1.117+.736*h);
      }
    }
    p.needsUpdate=c.needsUpdate=true;geo.computeVertexNormals();
    for(let j=0;j<drops.length;j++){
      const [x,y,z,k,r]=drops[j],v=(time*(j<streaks?(kind===8?.904+.124*r:1.86+r):1.034+.87*y)+x)%1,theta=TAU*k;
      const s=width*(.056+.183*z*z)*(.25+.75*sin(v*PI));
      if(j<streaks){
        center(v*wet);const rad=width*(kind===8?(.55+.369*y+v*(.534+.582*r)+v*v*(4.525*y*y+.826*z)):(.862+.52*y+.214*v));
        o.position.copy(pt).addScaledVector(perp,rad*cos(theta)).addScaledVector(away,rad*sin(theta));
        o.quaternion.setFromUnitVectors(Y,axis);
        if(kind===8)o.scale.set(s*(.611+.342*k),s*(2.477+9.454*r)*(1.029-.728*v),s*(.712+.438*z));
        else o.scale.set(s*.458,s*(1.272+5.293*y),s*.521);
      }else{
        const d=power*v*(.327+.998*r)*(kind===8?1.372:1);
        o.position.copy(b);o.position.x+=d*sin(theta)-.178*power*v;o.position.z+=d*cos(theta);
        o.position.y+=power*(4*v*(1-v)*(.196+.553*y)-.16*v);
        if(kind===8)o.position.y+=1.873*v*(1-v)*(1.693+y);
        axis.set(sin(theta),2.72*(1-2*v)*y,cos(theta)).normalize();
        o.quaternion.setFromUnitVectors(Y,axis);
        o.scale.set(s,s*(1.059+1.71*r),s).multiplyScalar(smooth(.864,1,wet)*(kind===8?1.41:1));
      }
      o.updateMatrix();spray.setMatrixAt(j,o.matrix);
    }
    spray.instanceMatrix.needsUpdate=true;
  };
}

function buildInsert(T,scene,{skin,shard,grain,clouds}){
  const {V,C,put,group,mesh,lit,lathe,grid}=kit(T);
  const a=V(1.59,3.37,-.37),b=V(-.16,.54,.04),delta=V(),target=V(),nozzle=group(scene);
  nozzle.name='nozzle detail';
  const brass=lit(0xb48545,.29,.8,{normalMap:grain,normalScale:new T.Vector2(.109,.14)});
  const steel=lit(0x54626d,.29,.89),rubber=lit(0x252731,.52,.08,{normalMap:grain,normalScale:new T.Vector2(.22,.31)});
  function part(r,s,h,y,m,root=nozzle){return lathe(root,m,0,y,0,r,h,s,48)}
  part(.23,.18,.59,.29,steel);part(.264,.22,.21,.6,brass);
  part(.285,.285,2.4,1.9,rubber);part(.164,.164,.009,-.008,rubber);
  const valve=group(nozzle);
  for(const [h,r] of [[.032,.201],[.45,.24],[.53,.252],[.71,.305],[.84,.30]])part(r,r,.042,h,brass,h>.5?valve:nozzle);
  for(let i=0;i<14;i++){
    const a=TAU*i/14;
    const r=part(.013,.012,.164,.619,brass,valve);r.position.x=.254*cos(a);r.position.z=.254*sin(a);
  }
  function makeImpactShelf(){
    const PI=Math.PI,TAU=PI*2,{sin,cos,sqrt,exp,abs,max,min,pow}=Math;
    const V=(x,y,z)=>new T.Vector3(x,y,z),C=x=>new T.Color(x);
    const clip=x=>max(0,min(1,x)),mod=x=>x-Math.floor(x),mix=(a,b,t)=>a+(b-a)*t;
    const smooth=x=>clip(x)**2*(3-2*clip(x));
    let seed=68321;
    const R=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const pit=new T.Group();scene.add(pit);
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
    const rock=tex(512,(u,v)=>{
      let f=0,h=1;
      for(let i=4;i<=256;i*=2){f+=h*(n(i*u,i*v,i)-.5);h*=.81;}
      const pore=smooth((.27-n(92*u,92*v,128))*7);
      const z=181+f*72+58*(R()-.5)-pore*83;
      return [z,z,z];
    },false);
    const fire=tex(512,(u,v)=>{
      const a=n(4*u,4*v,4),b=n(8*u,8*v,8);
      const y=v+.043*(a*2+b-1.5)+.011*sin(TAU*2*u)+.007*n(32*u,32*v,32);
      let g=n(u*8,y*32,32)*.45+n(32*u,128*y,128)*.31+n(u*256,y*256,256)*.24;
      g=clip(1.38*g+.38*a-.34+.08*sin(y*TAU*14));
      return [138+210*g,20+194*g*g,6+76*g*g*g];
    });
    // Swirls in the cut are advected in world coordinates. The top and base
    // boundaries can freeze without copying the same shallow wave down the face.
    const current=tex(512,(u,v)=>{
      const a=n(u*4,v*4,4)-.5,b=n(u*8+9,v*8-5,8)-.5;
      const x=u+.068*a+.013*b,y=v+.105*b+.044*a+.009*n(32*u,32*v,32);
      const f=n(8*x,8*y,8),p=n(16*x,32*y,16),q=n(64*x,128*y,64);
      const r=abs(.6*f+.29*p+.11*q-.45);
      const skin=smooth((r-.21)*9),streak=smooth((.042-r)*26);
      const g=clip(.13+.61*f+.32*p+.14*(q-.5)+.22*streak-.49*skin);
      return [119+169*g,9+148*g**1.73,2+31*g**3];
    });
    const stone=(c,r=.88,s=.06)=>mat(c,{map:rock,bumpMap:rock,bumpScale:s,roughness:r,side:T.DoubleSide});
    const lava=(lum=1)=>mat(0x711308,{map:fire,emissive:0xffe6bf,emissiveMap:fire,emissiveIntensity:lum,
      side:T.DoubleSide,bumpMap:rock,bumpScale:.035,roughness:.65});
    const floor=add(pit,'blue sweep',new T.PlaneGeometry(90,78),mat(0x318eaa,{roughness:.95,transparent:true,
      alphaMap:tex(64,(u,v)=>[255,255*smooth((.687-v)*6),255],false,false)}),false);
    floor.rotation.x=-PI/2;floor.position.y=-2.83;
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
      Object.assign(lava(1.69),{map:current,emissiveMap:current,emissive:C(0xffc28a)}),1);
    section('frozen cut wall',roof,x=>top(x,.57),.048,stone(0xffffff,.7,.07),0);
    function cover(root,x0,x1,z0,z1,height,sink,material){
      grid(root,'fissures',130,90,(u,v)=>{
        const x=mix(x0,x1,u),z=mix(z1,z0,v);
        return [x,height(x,z)-sink,z,C(0xffffff),x*.5,z*.52];
      },material);
    }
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

    // A single rigid grip follows the brass barrel in both views. All dimensions
    // are in the enlarged insert's local nozzle coordinates, with +Y up the hose.
    function holdNozzle(barrel){
      const glove=new T.Group();glove.name='lead nozzle grip';barrel.add(glove);
      const gauntlet=mat(0x493529,{roughness:.66,bumpMap:rock,bumpScale:.005});
      const leather=mat(0x634936,{roughness:.55,bumpMap:rock,bumpScale:.004});
      const black=mat(0x171d24,{roughness:.47,bumpMap:rock,bumpScale:.004});
      const jacket=mat(0x243546,{roughness:.74,bumpMap:rock,bumpScale:.009});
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
    return function freeze(u,bloom){
      const shift=u-1;
      fire.offset.x=-shift*.37;
      current.offset.set(-shift*.193,.018*sin(shift*3.2));
      quench(.485*bloom);
      bounce.intensity=4.2+.22*cos(shift*15);
      grip.rotation.y=-.065*(1-bloom);
    };
  }
  const freeze=makeImpactShelf();
  const backdrop=mesh(scene,grid(32,22,(u,v)=>{
    const n=bump((u-.396)*5.12)*bump((v-.589)*3.56);
    return [(u-.5)*52,(v-.5)*36,-8,.012+.158*n,.213+.419*n,.39+.397*n];
  },true),new T.MeshBasicMaterial({vertexColors:true,fog:false}));
  backdrop.castShadow=backdrop.receiveShadow=false;
  const jet=waterJet(T,scene,.143,1.399,5);
  const cloud=plume(T,scene,clouds,23,[-.31,.55,.09],2.026,4.273,2.71,1);
  return (shot,u,t,cam)=>{
    const h=.14*u+.86*smooth(.018,1,u),launch=smooth(.03,.257,u),bloom=smooth(.141,.417,u);
    const shake=(1-h)*sin(27*u)*.059;
    a.set(1.59-.414*(1-h)+shake,3.37-.083*(1-h)+.134*sin(h*PI),-.37+.566*(1-h));
    b.set(-.16+.144*sin(PI*h)-shake,.54,.04+.106*sin(PI*h));
    nozzle.position.copy(a);nozzle.quaternion.setFromUnitVectors(V(0,1,0),delta.subVectors(a,b).normalize());
    valve.position.y=-.068*(1-launch);valve.rotation.y=.764*launch;
    jet(u*1.56,a,b,launch,.074);cloud(1.8*u,bloom*.631);
    freeze(u,smooth(.14,1,u));
    target.set(mix(.472,-.07,h),mix(1.891,.51,h),mix(-.03,0,h));
    const yaw=.29+.217*(1-h),pitch=.254-.204*(1-h),width=4.173+2.307*h,fov=48-17.84*(1-h);
    const back=V(sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch));
    const eye=target.clone().addScaledVector(back,width/(2*cam.aspect*Math.tan(fov*PI/360)));
    return frame(T,cam,eye.toArray(),target.toArray(),fov,8.7,[.15+.751*(1-h),1.19+1.579*(1-h),.01],[-.07,.51,0],96);
  };
}

function skyline(T,scene,range,y,flight){
  const {group,mesh,grid,box,lathe,lit,ivory,black,glass,red,rust,gold}=gear(T);
  const shore=group(scene,0,y,-range);
  const ash=lit(0x443f46,.936),grey=lit(0x60636b,.862),blue=lit(0x416782,.754);
  finish(T,'timber',.269,[ivory,red,blue,gold]);finish(T,'zinc',.227,[grey,rust,black]);
  const roof=[rust,grey,black],sides=[ivory,blue,gold,red,ivory];
  const cone=mesh(shore,grid(194,28,(u,v)=>{
    const x=(u-.5)*327,h=32*max(0,1-abs(x+20)*.0123);
    return [x,v*(h+2+7*fb(x*.106,v*2.35)), -47+4*sin(11*u+v)+3*fb(x*.33,v*2.3)];
  }),ash);cone.castShadow=false;
  box(shore,grey,0,.024,0,254,1.94,15);
  if(!flight){
    const slats=lit(0x9ca8a7,.815),ox=lit(0x644333,.622),green=lit(0x57685e,.686);
    const paint=[ivory,blue,rust,green,gold,ox,slats];
    const frames=[glass,black,blue],masonry=[grey,ash,slats];
    const pier=group(shore);
    for(let i=0;i<38;i++){
      const rear=i>20,j=rear?i-21:i;
      const x=rear?-49+6.721*j+.84*sin(j):-49+5.162*j+.216*sin(j);
      const z=rear?-7.53+1.115*sin(i):1.983*sin(.73*i)+1.219*hash(i,8);
      const f=hash(i,234),h=(rear?4.71:2.17)+2.626*hash(97,i),w=(rear?4.136:3.154)+1.219*hash(i,28);
      const depth=3.58+1.01*f;
      const g=group(shore,x,.981,z),p=paint[floor(hash(i,43)*7)],colour=roof[floor(3*hash(i,129))];
      g.rotation.y=(i%3===0?PI/2:0)+.419*(f-.5)+.163*sin(1.047*i);
      box(g,p,0,h*.5,0,w,h,depth);
      box(g,masonry[i%3],0,.246,0,w+.124,.482,depth+.104);
      const rake=.398+.218*hash(i,34),rise=Math.tan(rake)*w*.491;
      for(const k of [-1,1]){
        box(g,colour,k*w*.259,h+.47*rise,0,w*.575/cos(rake),.174,depth+.571).rotation.z=-rake*k;
        box(g,slats,k*(w*.5-.061),h*.498,.5*depth,.109,h,.123);
        box(g,ox,k*(w*.5+.153),h-.058,0,.148,.142,depth+.48);
        for(let l=0;l<(h>4.527?2:1);l++){
          const y=h-.817-l*1.781;
          box(g,ivory,k*w*.239,y,depth*.5,.968,1.128,.134);
          box(g,frames[(i+l)%3],k*w*.239,y,depth*.5+.101,.822,.956,.138);
          box(g,ivory,k*w*.239,y,depth*.5+.188,.05,.941,.044);
          box(g,ivory,k*w*.501,y,.231*k*depth,.13,1.123,.92);
          box(g,glass,k*(w*.5+.102),y,.231*k*depth,.122,.962,.792);
        }
      }
      for(let k=0;k<6;k++)box(g,p,0,h+(k+.5)*rise/6,0,w*(1-(k+.51)/6),rise/6+.021,depth-.029);
      if(i%4!==1)box(g,masonry[i%3],w*.17,h+rise*.771,-.456,.396,1.785,.58);
      box(g,ox,-.241,.795,depth*.512,.747,1.601,.171);
      if(!rear&&i%2===0){
        box(pier,black,x,1.071,5.896,.169,5.569,.153);
        box(pier,ox,x,3.456,5.896,1.35,.124,.144);
        if(i>0){
          const a=-49+(i-2)*5.162+.216*sin(i-2);
          const line=new T.CatmullRomCurve3([new T.Vector3(a,3.519,5.896),new T.Vector3((a+x)*.5,2.994,5.956),new T.Vector3(x,3.519,5.896)]);
          mesh(pier,new T.TubeGeometry(line,13,.022,5,false),black);
        }
      }
    }
    for(let i=0;i<69;i++){
      const x=-55+1.792*i;
      box(pier,masonry[i%3],x,.419,7.502,1.769,1.226,.457);
      box(pier,ox,x-.731,.281,7.833,.203,2.026,.256);
      if(i%3===1)mesh(pier,new T.TorusGeometry(.341,.121,6,14),black,x,.594,7.966);
    }
    fuse(T,shore);return;
  }
  for(let j=0;j<28;j++){
    const x=(j-14)*5.5+hash(j,8),z=hash(136,j)*3.2;
    const h=2+2.42*hash(j,19),w=3.54+hash(j,28)*1.13;
    if(flight&&j%3!==0)continue;
    const house=group(shore,x,1,z);house.scale.setScalar(flight?1.86:1);
    box(house,sides[j%5],0,h*.5,0,w,h,4.4);
    for(const k of [-1,1]){
      box(house,roof[j%3],0,h+.5,1.19*k,w+.41,.22,2.88).rotation.x=.46*k;
      box(house,glass,.241*w*k,h*.641,2.218,.918,.827,.12);
    }
    box(house,grey,1,h+.924,-.533,.31,1.76,.46);
  }
  fuse(T,shore);
}

function deckValve(T,ship,ground,grain,options={}){
  const k=gear(T),{V,lit,group,mesh,shape,box,tube,lathe,blob,strut,shadow,black,dark,steel,alloy,brass,ivory,gold,rust,red}=k;
  const station=group(ship,...(options.mount??[-7.471,4.322,1.599]));station.name='pump discharge station';
  const fittings=group(station),rotor=group(station);rotor.name='sea valve';
  const rubber=lit(0x25272a,.61),navy=lit(options.coat??0x243742,.74);
  const ochre=lit(0xc8873e,.655,.041,{normalMap:grain,normalScale:new T.Vector2(.124,.124)});
  const glove=lit(options.glove??0x70442c,.673,.021,{normalMap:grain,normalScale:new T.Vector2(.262,.292)});
  const stripe=lit(0xcfd4a8,.463,.077);
  const enamel=lit(options.wheel??0xab2518,.377,.338,{normalMap:grain,normalScale:new T.Vector2(.192,.148)});
  const flange=lit(options.flange??0x477370,.581,.384,{normalMap:grain,normalScale:new T.Vector2(.344,.27)});
  const stack=(g,m,x,y,z,r,h,n=36)=>{
    const part=lathe(g,m,x,y,z,r,h,r,n);part.rotation.x=PI/2;return part;
  };
  tube(fittings,dark,.241,[[-.072,.061,-1.62],[-.045,.032,-.977],[.006,.023,-.621],[.008,.005,-.441],[.018,-.261,-.359],[.018,-1.144,-.351]],39,19);
  if(options.mount){
    lathe(fittings,dark,.018,-1.204,-.351,.244,.173);
    lathe(fittings,flange,.018,-1.26,-.351,.318,.061);
    for(let i=0;i<8;i++)lathe(fittings,brass,.018+.278*cos(i*PI/4),-1.214,-.351+.278*sin(i*PI/4),.024,.034,.024,6);
  }
  for(const [h,r,m] of [[-.882,.284,flange],[-.812,.292,brass],[-.793,.27,dark],[-.214,.274,flange],[-.181,.244,alloy]]){
    lathe(fittings,m,.018,h,-.35,r,.05);
  }
  stack(fittings,flange,0,0,-.331,.307,.234);
  stack(fittings,alloy,0,0,-.223,.279,.033);
  stack(fittings,flange,0,0,-.191,.247,.037);
  for(let i=0;i<12;i++){
    const a=TAU*i/12,x=.211*cos(a),y=.211*sin(a);
    stack(fittings,alloy,x,y,-.169,.021,.027);
    stack(fittings,brass,x,y,-.151,.016,.028,6);
  }
  stack(fittings,dark,0,0,-.147,.111,.069);
  stack(fittings,brass,0,0,-.105,.089,.056,8);
  stack(fittings,steel,0,0,-.054,.037,.109);
  const radius=.184;
  const rim=mesh(rotor,new T.TorusGeometry(radius,.017,16,104),enamel);rim.name='valve rim';
  for(let i=0;i<5;i++){
    const a=TAU*i/5+.154,b=a+.123;
    tube(rotor,enamel,.011,[[.032*cos(a),.032*sin(a),-.023],[.117*cos(b),.117*sin(b),-.011],[radius*cos(b),radius*sin(b),0]],13,9);
  }
  stack(rotor,enamel,0,0,-.009,.047,.07);
  stack(rotor,brass,0,0,.03,.036,.014);
  stack(rotor,steel,0,0,.048,.024,.021,6);
  const keeper=group(rotor,0,radius,0);keeper.name='wheel grip';
  const gloveDetails=group(keeper);
  gloveDetails.rotation.x=.552;
  const leather=(a,v)=>1+.021*sin(8*a+14*v)+.033*bump((v-.42)/.23)*cos(3*a+5*v)+.011*sin(53*v+4*sin(a));
  const mitt=group(gloveDetails,.01,.006,.034);mitt.rotation.z=-PI/2;
  shape(mitt,glove,[[-.064,.008,.014,0,-.008],[-.054,.024,.021,-.001,-.004],
    [-.036,.028,.022,-.001,0],[-.007,.03,.021,0,.001],[.016,.031,.021,.001,.005],
    [.048,.026,.021,-.004,.012],[.074,.029,.022,-.009,.018],[.107,.032,.026,-.013,.024]],
    leather,31,34);
  shape(mitt,ochre,[[-.048,.013,.004,-.004,.013],[-.031,.02,.005,-.004,.018],
    [.013,.024,.006,0,.022],[.044,.021,.004,-.004,.031],[.067,.012,.003,-.009,.038]],
    leather,23,21);
  for(let j=0;j<4;j++){
    const x=-.04+.024*j,y=-radius+sqrt(radius*radius-x*x),d=.0119-.0009*abs(j-1);
    const finger=[[x+.009,y+.009,.037],[x,y+.025,.018],[x,y+.029,-.006],[x,y+.014,-.027],[x+.003,y-.006,-.025]];
    tube(gloveDetails,ochre,d,finger,21,10);
    tube(gloveDetails,glove,.00172,[[x-.01,y+.023,.039],[x-.012,y+.036,.018],[x-.012,y+.039,-.003],[x-.012,y+.026,-.021]],15,5);
    tube(gloveDetails,glove,.00169,[[x-.011,y+.035,-.011],[x,y+.04,-.011],[x+.009,y+.034,-.012]],11,5);
    blob(gloveDetails,glove,x+.003,y-.006,-.025,d*1.011,d*.928,d);
    blob(gloveDetails,ochre,x+.005,y+.02,.034,d*1.11,d*1.066,d*1.3);
    tube(gloveDetails,glove,.00138,[[x-.01,y+.023,.021],[x,y+.028,.016],[x+.009,y+.022,.019]],8,5);
  }
  tube(gloveDetails,glove,.0138,[[.064,.002,.042],[.045,-.017,.041],[.016,-.025,.018],[-.008,-.024,-.002]],20,9);
  blob(gloveDetails,glove,-.008,-.024,-.002,.014,.013,.014);
  const cuff=group(gloveDetails,.108,.018,.057);cuff.name='valve wrist';
  shape(mitt,glove,[[.076,.029,.024,-.009,.018],[.081,.034,.027,-.01,.018],
    [.093,.034,.027,-.012,.02],[.104,.036,.028,-.013,.023]],leather,26,12);
  shape(mitt,ochre,[[.081,.035,.028,-.01,.018],[.085,.035,.028,-.011,.019]],leather,26,4);
  for(const s of [-1,1])tube(gloveDetails,glove,.0011,[[-.032,.006+s*.014,.051],[.011,.006+s*.019,.057],[.047,.009+s*.014,.065],[.072,.015+s*.009,.072]],14,6);
  // A short binding meets the glove above the heel of the palm.
  const chest=group(station,.583,-.424,.426),Y=V(0,1,0);
  const fold=(a,v)=>1+.036*sin(32*v+1.328*sin(3*a))+.024*cos(5*a+11*v)+.018*sin(7*a-18*v);
  shape(chest,navy,[[-.083,.252,.161],[.117,.23,.154],[.343,.247,.155],[.505,.248,.14],[.589,.118,.089]],fold,29,25);
  shape(chest,stripe,[[.269,.261,.166],[.319,.268,.173]],undefined,24,4);
  shape(chest,navy,[[.483,.136,.137],[.644,.133,.125]],fold,21,12);
  blob(chest,black,0,.668,-.051,.105,.119,.122);
  blob(chest,gold,0,.76,-.044,.143,.129,.151);
  blob(chest,gold,0,.717,-.051,.167,.019,.212);
  for(const k of [-1,1]){
    const x=.203*k;
    strut(chest,navy,[.109*k,.066,0],[x,-.398,-.039],.109,.139);
    strut(chest,navy,[x,-.401,-.039],[x,-.799,.036],.093,.108);
    blob(chest,black,x,-.801,-.018,.103,.086,.165);
    shadow(chest,ground,x,-.867,0,.58,.815,.8);
  }
  tube(chest,navy,.093,[[.217,.447,.011],[.288,.216,-.067],[.067,.151,-.285]],16,9);
  blob(chest,rubber,.062,.141,-.293,.055,.071,.061);
  const upper=group(station),lower=group(station);
  shape(upper,navy,[[-.27,.086,.08],[.023,.113,.11],[.392,.103,.104],[.714,.098,.094],[1.18,.087,.086]],fold,29,27);
  shape(lower,navy,[[.141,.053,.052],[.258,.072,.076],[.54,.078,.079],[.861,.092,.093],[1.112,.083,.086]],fold,34,41);
  shape(lower,rubber,[[-.024,.034,.032],[.051,.042,.043],[.168,.054,.056],[.262,.076,.079]],fold,32,14);
  shape(lower,stripe,[[.327,.083,.084],[.419,.085,.089]],undefined,28,5);
  const p=V(),elbow=V(),shoulder=V(.387,.016,.437),dir=V(),side=V(),target=V();
  function arm(o,a,b){
    dir.subVectors(b,a);o.position.copy(a);o.scale.y=dir.length();o.quaternion.setFromUnitVectors(Y,dir.normalize());
  }
  fuse(T,fittings);fuse(T,chest);
  shadow(station,ground,0,options.mount?-1.288:-1.149,-.34,1.31,1.551,.747);
  const bounce=new T.PointLight(0xff9f64,1.226,2.77,2);
  bounce.position.set(-.718,.504,.844);station.add(bounce);
  const local=new T.Matrix4();
  chest.visible=keeper.visible=upper.visible=lower.visible=options.worker!==false;
  return (u,h,cam,state={},tight=false)=>{
    ship.updateMatrix();station.updateMatrix();local.multiplyMatrices(ship.matrix,station.matrix);
    const turn=clamp(state.turn??(tight?smooth(-.04,.961,u):smooth(-.034,.292,u)));
    const opening=(state.action??options.action)!=='close';
    const reveal=tight?0:smooth(.227,.562,u);
    rotor.rotation.z=.726-(options.travel??1.534)*(opening?turn:1-turn)+(tight?0:.065*bump((u-.328)/.042));
    chest.rotation.z=.041-.084*turn;
    chest.updateMatrix();shoulder.set(-.189,.433,.039).applyMatrix4(chest.matrix);
    p.copy(cuff.position).applyQuaternion(gloveDetails.quaternion).add(keeper.position).applyQuaternion(rotor.quaternion);
    dir.subVectors(shoulder,p);const length=dir.length();dir.normalize();
    side.set(1.13,-.54,.16);side.addScaledVector(dir,-side.dot(dir)).normalize();
    elbow.lerpVectors(p,shoulder,.531).addScaledVector(side,sqrt(max(.002,.321*.321-.25*length*length)));
    arm(lower,p,elbow);arm(upper,shoulder,elbow);
    if(reveal>=1)return null;
    const macro=V(.021+.037*turn,.104-.055*turn,.025).applyMatrix4(local);
    const wide=V(-1.566-4.584*h,5.651-.383*h,-.947+1.502*h),wideCam=V(-9.681-9.328*h,15.284-5.643*h,57.92-8.026*h);
    const far=wideCam.sub(wide),f=far.length(),d=1.342-.193*turn-(tight?.055*u:0);
    const radius=d*Math.pow(f/d,reveal);
    const axis=V(-.523-.095*turn,.421-.222*turn,1).transformDirection(local).lerp(far.normalize(),reveal).normalize();
    target.copy(macro).lerp(wide,Math.pow(reveal,3.54));
    const cameraPos=target.clone().addScaledVector(axis,radius);
    const focus=target.clone().lerp(V(0,4,0),reveal**4);
    return frame(T,cam,cameraPos.toArray(),target.toArray(),mix(43.281,57.726-1.189*h,reveal),mix(2.965,46,reveal*reveal),focus.toArray(),macro.lerp(V(0,2.187,0),reveal*reveal).toArray());
  };
}

function buildDredge(T,scene,{clouds,grain,shard,falloff},options={}){
  const {group,mesh,V,C,lit,put,box,tube,lathe,grid,blob,strut,beam,black,dark,steel,alloy,brass,ivory,gold,rust,glass,red,lamp,amber}=gear(T);
  const ship=group(scene);ship.name='rust red pumping dredge';
  const hull=lit(0xa73523,.563,.287,{normalMap:grain,normalScale:new T.Vector2(.293,.42),side:T.DoubleSide});
  hull.map=weather(T,37,0);hull.color.set(options.hull??0xae3f27);hull.roughness=options.roughness??.692;
  glass.map=weather(T,216,1);glass.color.set(0x95afb7);glass.roughness=.313;
  const keel=lit(0x542a24,.612,.145,{side:T.DoubleSide}),rail=lit(0x424443,.591,.368);
  const stripe=lit(options.stripe??0xe9dbb9,.512,.24,{side:T.DoubleSide}),deck=lit(0x595749,.748,.209,{side:T.DoubleSide});
  finish(T,'metal',.167,[hull,keel,rail,stripe,deck,steel,alloy,ivory,red,rust]);
  const beamAt=t=>3.482*pow(max(.000001,1-pow(1-t,6.18)),.64)*(.994-.117*t**12);
  const height=t=>2.831+.968*(1-smooth(.047,.326,t))+.166*t**3;
  const X=t=>-14+28*t;
  for(const k of [-1,1]){
    for(const [low,high,m] of [[-2.04,.214,keel],[.214,2.481,hull],[2.481,2.608,stripe],[2.608,2.831,hull]]){
      const o=mesh(ship,grid(87,8,(t,v)=>{
        const h=mix(low,high,v);
        return [X(t)+max(0,1-.417*h)*(1-t)**9,h+max(h/2.831,0)*(height(t)-2.831),
         k*beamAt(t)*(.824+.067*h-.02*bump(h-.372))];
      }),m);o.castShadow=false;
    }
  }
  mesh(ship,grid(76,6,(t,v)=>[X(t),height(t),(v-.5)*2*beamAt(t)*1.014]),deck);
  box(ship,hull,13.964,1.376,0,.16,3.257,6.113);
  for(const k of [-1,1]){
    const points=Array.from({length:36},(_,j)=>{
      const t=j/35;return [X(t),height(t),k*beamAt(t)];
    });
    for(const h of [.014,.421,.862]){
      tube(ship,h?stripe:rail,h?.042:.112,points.map(([x,y,z])=>[x,y+h,z]),58,6);
    }
    for(let i=1;i<=27;i++){
      const t=i/27;
      lathe(ship,rail,X(t),height(t)+.376,k*beamAt(t),.042,.965,.042,6);
      if(i%3===0&&i<26){
        const x=X(t),z=k*(beamAt(t)+.105);
        const ring=mesh(ship,new T.TorusGeometry(.362+.108*hash(i,77),.113+.034*hash(i,78),9,22),black,x,height(t)-.763+.182*sin(i),z);
        ring.rotation.y=.331*sin(i);ring.scale.y=.923+.121*hash(7,i);
        strut(ship,rail,[x-.02,height(t)-.557,z],[x+.11,height(t)+.399,z-.15*k],.039);
      }
    }
  }
  const cabin=group(ship,7.648,3.006,0);
  box(cabin,ivory,.514,1.347,0,7.051,2.971,5.336);
  box(cabin,rust,.393,2.832,0,7.399,.224,5.866);
  box(cabin,ivory,-.814,3.347,0,4.72,1.034,5.31);
  box(cabin,glass,-.814,4.324,0,4.774,1.012,5.423);
  box(cabin,ivory,-.812,4.928,0,5.246,.239,5.943);
  box(cabin,red,-.812,5.043,0,5.274,.101,5.97);
  for(const k of [-1,1]){
    for(let j=0;j<5;j++)box(cabin,ivory,-3.18+j*1.186,4.32,k*2.721,.093,1.109,.115);
    for(let j=0;j<5;j++){
      const x=-2.139+j*1.25;
      box(cabin,dark,x,1.672,2.68*k,.743,.759,.078);
      box(cabin,glass,x,1.692,2.742*k,.642,.617,.069);
    }
    box(cabin,ivory,3.593,1.157,2.764*k,.724,2.215,.065);
    lathe(cabin,amber,-2.962,5.252,2.633*k,.091,.317);
  }
  for(let j=0;j<7;j++)box(cabin,ivory,-3.211,4.377,-2.649+j*.889,.079,1.134,.068);
  lathe(cabin,dark,2.589,4.617,0,.719,4.76,.773);lathe(cabin,rust,2.589,5.736,0,.779,1.03);
  lathe(cabin,black,2.589,6.76,0,.812,.461);
  lathe(cabin,ivory,-1.246,6.968,0,.078,4.01,.167);
  strut(cabin,ivory,[-1.246,7.355,-2.27],[-1.246,7.355,2.27],.079);
  for(const k of [-1,1])strut(cabin,dark,[-1.246,8.94,0],[-.317,5.093,k*2.63],.023);
  lathe(cabin,lamp,-1.246,9.054,0,.091,.157);
  const radar=group(ship,6.44,11.02,0);
  box(radar,ivory,0,0,0,2.05,.247,.212);
  // Raised suction line, articulated discharge elbow, winches, feed pipe and braces.
  for(const k of [-1,1]){
    box(ship,dark,-2.322,3.483,2.307*k,11.227,1.08,.384);
    for(const x of [-6.9,-4.41,-2.14,.495,2.068]){
      box(ship,steel,x,3.487,2.516*k,.189,1.136,.129);
      box(ship,rust,x,4.104,2.354*k,.433,.147,.497);
    }
  }
  box(ship,black,-1.854,3.144,0,12.436,.514,4.212);
  for(let i=0;i<2;i++){
    const x=-4.235+i*5.033;
    for(const k of [-1,1])strut(ship,gold,[x,3.12,2.639*k],[x-.91,6.168,1.533*k],.132);
    strut(ship,gold,[x-.91,6.168,-1.618],[x-.91,6.168,1.618],.169);
    strut(ship,alloy,[x-.91,6.168,0],[x-.859,4.66,0],.047);
    for(const k of [-1,1])lathe(ship,black,x+1.611,3.631,2.859*k,.32,.88).rotation.z=PI*.5;
  }
  tube(ship,rail,.58,[[5.331,4.211,0],[-2.902,4.134,0],[-6.211,4.119,0],[-8.288,4.581,0],[-9.043,5.337,0],[-9.322,6.728,0]],39,18);
  for(const x of [-5.721,-1.848,1.906,4.192])lathe(ship,alloy,x,4.174,0,.686,.227).rotation.z=PI*.5;
  lathe(ship,red,-9.285,4.065,0,.98,1.845,1.194);
  lathe(ship,ivory,-9.313,5.894,0,.657,.42);
  blob(ship,dark,-9.285,6.248,0,.673,.742,.635);
  const start=[-9.322,6.356,0],tip=[-10.881,8.948,-1.091];
  strut(ship,dark,start,tip,.412,.527,26);strut(ship,brass,[-10.692,8.644,-.961],tip,.481,.487,30);
  const port=group(ship,...tip);
  for(let j=0;j<62;j++){
    const t=.05+.938*hash(j,201),h=height(t),r=.064+hash(j,30)*.684;
    box(ship,keel,X(t),h-.314-r*.5,(.823+.067*(2.45-r*.5))*beamAt(t),.025+.141*hash(j,73),r,.022);
  }
  // A rub rail interrupted by hawse openings, uneven corrosion below the
  // scuppers, safety treads and conduits break up the broad paint planes.
  const oxide=lit(0x692e20,.772,.103),rain=lit(0x772d21,.623,.186);
  const fair=(t,h)=>[X(t)+max(0,1-.417*h)*(1-t)**9,h+max(h/2.831,0)*(height(t)-2.831),beamAt(t)*(.824+.067*h-.02*bump(h-.372))+.012];
  for(const h of [.604,2.29]){
    const points=Array.from({length:61},(_,i)=>fair(.072+.92*(i/60),h));
    tube(ship,h>1?rail:oxide,.034,points,90,6);
  }
  for(let i=0;i<38;i++){
    const t=.129+.826*hash(i,62),h=1.924+.37*hash(891,i),z=.284+.948*hash(i,64);
    const a=fair(t,h),b=fair(t+.004*hash(i,12),h-z);
    beam(ship,i%3?rain:oxide,a,b,.032+.132*hash(i,40),.016);
  }
  for(const t of [.148,.221,.387,.568,.613,.812,.946]){
    const p=fair(t,2.191);
    blob(ship,rail,...p,.194,.093,.028);
    blob(ship,black,p[0],p[1],p[2]+.017,.142,.061,.022);
  }
  for(let i=0;i<8;i++){
    const x=6.661+i*.581;
    box(ship,rail,x,5.982,2.822,.041,.533,.041);
  }
  strut(ship,rail,[6.611,6.234,2.819],[11.238,6.234,2.819],.036);
  for(let i=0;i<9;i++)box(ship,rail,5.236,3.509+i*.282,2.848,.584,.044,.124);
  for(const x of [4.951,5.531])lathe(ship,alloy,x,4.782,2.845,.038,3.165);
  for(const k of [-1,1]){
    mesh(ship,new T.TorusGeometry(.322,.086,8,24),red,8.118,4.217,k*2.846);
    strut(ship,rail,[-9.224,3.622,2.307*k],[-8.624,6.184,2.06*k],.048);
    strut(ship,rail,[-8.624,6.184,2.06*k],[-10.239,3.633,1.486*k],.027);
  }
  tube(ship,oxide,.093,[[-7.162,3.534,1.121],[-7.768,4.794,.822],[-8.888,5.761,.626],[-9.186,6.281,.584]],18,7);
  ship.remove(radar);fuse(T,ship);ship.add(radar);
  // Swells refract around the breakwater. Evaluate the same irregular
  // surface under the wake to avoid a band hovering above the troughs.
  function waterHeight(x,z){
    const a=fb(x*.249,z*.341)-.5,b=noise(x*.079+4.189,z*.16)-.5,c=noise(x*.497,z*.737);
    const crest=.036*sin(1.52*z+.46*x+5.786*b+2.214*a)+.026*sin(1.79*z-.542*x+5.1*c);
    return .209*a+.113*b+.146*(c-.512)+crest+.028*sin(2.19*x-.841*z+5.293*a);
  }
  const valve=deckValve(T,ship,falloff,grain,options);
  const station=ship.getObjectByName('pump discharge station');
  const seaOn=options.sea!==false;
  // A standalone vessel can use an existing ocean without a second water
  // surface. The launch, valve and smoke layers remain individually optional.
  const oceanRoot=group(scene);oceanRoot.name='ship wash';oceanRoot.visible=seaOn;
  const occlusion=mesh(oceanRoot,grid(59,19,(u,v)=>[u,0,-v]),new T.MeshBasicMaterial({map:falloff,color:0x071419,transparent:true,opacity:.913,depthWrite:false}));
  occlusion.name='hull waterline shade';occlusion.frustumCulled=false;
  const patch=occlusion.geometry.attributes.position,uv=occlusion.geometry.attributes.uv;
  const salt=grain.clone();salt.repeat.set(3.21,3.98);salt.needsUpdate=true;
  const ocean=lit(0xffffff,.313,.191,{vertexColors:true,normalMap:salt,normalScale:new T.Vector2(.29,.284)});
  const sea=mesh(oceanRoot,grid(seaOn?309:1,seaOn?196:1,(u,v)=>{
    const x=(u-.5)*122,z=42-v*112,n=fb(x*.209+8,z*.311);
    const y=waterHeight(x,z),g=.4*(n-.38)+2.19*y+.382*fb(.711*x,.604*z);
    const c=C(0x0d3342).lerp(C(0x527887),smooth(-.173,.827,g));
    return [x,y,z,c.r,c.g,c.b];
  },true),ocean);
  sea.castShadow=false;
  const aerated=lit(0x9abdc5,.664,.011,{transparent:true,opacity:.807,depthWrite:false,flatShading:true});
  const surf=new T.InstancedMesh(shard,aerated,seaOn?1339:0);
  const scatter=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),lit(0xacd1df,.466,.087),seaOn?389:0);
  const tmp=new T.Object3D();surf.frustumCulled=scatter.frustumCulled=false;oceanRoot.add(surf,scatter);
  const seeds=Array.from({length:surf.count},(_,j)=>{
    surf.setColorAt(j,C(j%7?0xcad9de:0xffffff).multiplyScalar(.475+.921*hash(813,j)));
    return [hash(j,67),hash(j,44),hash(j,81),hash(j,68),hash(j,49),hash(j,327)];
  });
  if(options.town!==false)skyline(T,scene,48,-.399,false);
  const runJet=true, rocks=options.rocks!==false;
  const cloud=rocks&&runJet?plume(T,scene,clouds,27,[-17.931,.961,-6.171],5.714,9.461,4.626,1):null;
  const sprayCloud=rocks&&runJet?plume(T,scene,clouds,15,[-17.414,1.33,-5.283],3.844,4.313,2.369):null;
  const stack=options.exhaust!==false?plume(T,ship,clouds,9,[10.238,9.944,0],1.975,4.431,2.313):null;
  const splash=runJet?waterJet(T,scene,.37,4.652,8):null,a=V(),b=V();
  if(rocks){
  const rock=new T.InstancedMesh(shard,dark,146);
  for(let j=0;j<146;j++){
    const r=.577+1.558*hash(j,99),x=-16.707-12*hash(j,87),z=-5.813-6.987*hash(j,88);
    tmp.position.set(x,r*.331,z);tmp.scale.set(r*1.515,r*.774,r*.856);tmp.rotation.set(.562*sin(j),j,.52*cos(j));
    tmp.updateMatrix();rock.setMatrixAt(j,tmp.matrix);
  }
  scene.add(rock);
  put(scene,new T.PointLight(0xff6319,103,10,2),-17.333,2.024,-4.423);
  }
  return (shot,u,t,cam,state={},view="dredge")=>{
    const h=.497*u+.503*smooth(-.087,1.063,u);
    ship.position.set(2.893-4.478*h,.154+.074*sin(5.45*u),-.737+2.203*h);
    if(view!=='dredge'){
      const speed=(state.action??options.action)==='moor'?0:(options.distance??4.478);
      ship.position.set((.5-h)*speed,.154+.074*sin(5.45*u),(.5-h)*speed*-.491);
    }
    ship.rotation.set(.023*sin(3.12*u+.54),.482+.086*h,.017*sin(4.016*u+.83));
    radar.rotation.y=7.351*u+.542;
    sea.position.set(.537*sin(3.37*u),0,.87*u);
    ship.updateWorldMatrix(true,true);
    originIn(port,scene,a);b.set(-17.839-1.071*h,rocks?1.416:.068,-6.832+.608*sin(u*3.602));
    const close=view==='deck',wide=view!=='dredge'&&!close;
    const pumping=view==='pump'||(state.action??options.action)==='pump';
    station.visible=close||options.valve!==false;
    const turn=state.turn??(pumping&&!close?smooth(.04,.54,u):undefined);
    const approach=valve?.(u,h,cam,{...state,turn},close);
    const press=clamp(state.pressure??(wide?(pumping?smooth(.111,.528,u):options.jet?1:0):smooth(.212,.578,u)));
    const plumeStrength=smooth(.491,.601,u);
    splash?.(u*1.25,a,b,press,9.131+1.208*sin(2.13*u));
    cloud?.(u*.832,.246+.567*plumeStrength);sprayCloud?.(u*1.231,.869*plumeStrength);stack?.(u*.858,.495);
    if(seaOn){
    for(let i=0;i<patch.count;i++){
      const p=tmp.position.set((uv.getX(i)-.5)*39,0,(.5-uv.getY(i))*13.46).applyMatrix4(ship.matrix);
      const h=waterHeight(p.x-sea.position.x,p.z-sea.position.z)+.037;
      patch.setXYZ(i,p.x,h,p.z);
    }
    patch.needsUpdate=true;
    salt.offset.set(.042*u,-.104*u);
    for(let j=0;j<surf.count;j++){
      const [x0,r0,f,q,e,z0]=seeds[j],k=j%2?1:-1;
      const d=(x0+u*(.24+.193*r0))%1;
      const wake=j<431;
      const x=wake?-13.623+7.82*d:-12.793+36.51*d;
      const frac=clamp((x+14)/28);
      const eddy=noise(.632*x,3.734*f+.361*u)-.441;
      const churn=.496+.826*smooth(.224,.712,noise(11*d+.859*u,f*3.1));
      const r=churn*(.038+.229*r0*r0)*smooth(.013,.113,d)*smooth(.987,.621,d);
      const beam=.813*beamAt(frac);
      const z=k*(beam-.134+(wake?.842+1.127*d:1.021+2.873*d)*f*f+eddy*(1.448+.513*d)+max(0,x-3)*(.046+.227*e));
      tmp.position.set(x,0,z).applyMatrix4(ship.matrix);
      const p=tmp.position;
      p.y=waterHeight(p.x-sea.position.x,p.z-sea.position.z)+.018+.056*q+(wake?.071:0);
      tmp.rotation.set(-.195+.341*z0,ship.rotation.y+.921*eddy-k*(.122+.648*e)*(1-frac),-.226+.597*r0);
      tmp.scale.set((.712+2.197*q)*r,(wake?.412:.242)*r,(.513+.532*e)*r);
      tmp.updateMatrix();surf.setMatrixAt(j,tmp.matrix);
    }
    for(let j=0;j<scatter.count;j++){
      const [x0,r0,f,q,e,z0]=seeds[j+17],k=j%2?1:-1;
      const v=(x0+(1.635+.939*q)*u)%1,x=-13.726+3.86*f+1.754*v;
      const r=(.012+.036*r0)*sin(PI*v);
      tmp.position.set(x,0,k*(.766*beamAt((x+14)/28)+.057+v*(.593+1.638*e))).applyMatrix4(ship.matrix);
      const p=tmp.position;p.y=.028+4*v*(1-v)*(.146+.784*z0*z0)*(1.017-.47*f);
      tmp.rotation.set(.297+.17*q,ship.rotation.y,-1.618*v);tmp.scale.set(r,r*(1.34+.943*e),r);
      tmp.updateMatrix();scatter.setMatrixAt(j,tmp.matrix);
    }
    surf.instanceMatrix.needsUpdate=scatter.instanceMatrix.needsUpdate=true;
    }
    if(!wide&&approach)return approach;
    if(view==='bow')return frame(T,cam,[-32.61+5.73*h,5.25+3.16*h,19.7+3.57*h],[-4.7,4.21,.331],53.1,39);
    if(view==='broadside')return frame(T,cam,[-14.6+7.13*h,10.52-2.8*h,56.78-3.18*h],[0,4,.3],58.3,46);
    if(view==='pump')return frame(T,cam,[-14-10.61*h,13.4-5.73*h,58.4-2.24*h],[-4.738,6.261,-.746],60.4,48);
    return frame(T,cam,[-9.681-9.328*h,15.284-5.643*h,57.92-8.026*h],[-1.566-4.584*h,5.651-.383*h,-.947+1.502*h],57.726-1.189*h,46,[0,4,0],[0,2.187,0]);
  };
}

function groundHandling(T,scene,falloff,options={}){
  const k=gear(T),{V,C,group,lit,mesh,put,lathe,grid,shape,box,blob,strut,beam,wheel,tube,shadow,black,dark,steel,alloy,brass,ivory,gold,rust,glass,red,lamp,amber}=k;
  const navy=lit(0x293d4d,.796),orange=lit(0xd05c21,.68),tape=lit(0xe4dd9e,.58),brown=lit(0x815b42,.631);
  const chalk=lit(0xb9c2c1,.521,.183),sage=lit(options.siding??0x546861,.661,.212),roof=lit(options.roof??0x556676,.64,.241);
  finish(T,'zinc',.23,[sage,roof]);finish(T,'metal',.161,[chalk,orange,steel,alloy,black]);
  if(options.hangar!==false){
  const hangar=group(scene,-10.711,0,-18.439);hangar.name='open hangar';
  const face=group(hangar);
  box(face,navy,0,3.763,-.462,17.521,7.526,8.483);
  box(face,black,.026,2.911,3.928,14.611,5.866,.104);
  for(let j=0;j<28;j++){
    const y=7.51+1.949*j/28;
    box(face,sage,0,y,0,17.602*(1-j/28),.091,8.042);
  }
  for(const s of [-1,1]){
    box(face,sage,s*7.327,3.761,4.102,3.041,7.54,.383);
    for(let i=0;i<12;i++)box(face,roof,s*(5.853+i*.267),3.736,4.316,.064,7.46,.098);
    const o=group(face,4.544*s,8.391,0);o.rotation.z=-s*.219;
    box(o,roof,0,0,0,9.538,.269,8.868);
    box(o,chalk,0,-.013,4.452,9.619,.289,.125);
    box(face,steel,5.733*s,3.107,4.371,.188,6.189,.264);
    box(face,gold,5.733*s,.591,4.39,.243,1.173,.291);
    box(face,ivory,7.819*s,1.229,4.412,1.16,2.45,.142);
    box(face,glass,7.819*s,1.739,4.493,.921,.761,.077);
  }
  box(face,chalk,0,6.596,4.293,15.733,1.261,.139);
  for(let i=-7;i<=7;i++)box(face,glass,1.013*i,6.61,4.405,.894,.966,.113);
  for(let i=-2;i<=2;i++)box(face,lamp,2.624*i,5.819,4.362,1.035,.051,.16);
  fuse(T,face);
  shadow(scene,falloff,-10.81,.004,-13.6,23.05,9,.814);
  }
  if(options.fence!==false){
  const fence=group(scene);
  for(const [x,z,n] of [[3.371,-9.843,11],[-16.823,3.17,5]]){
    const sec=group(fence,x,0,z);sec.rotation.y=x<0?.039:-.181;
    for(let i=0;i<=n;i++){
      lathe(sec,alloy,i*2.293,.911,0,.045,1.844,.055,7);
      box(sec,steel,i*2.293,1.741,0,.118,.123,.114);
    }
    for(const y of [.232,1.036,1.609])strut(sec,alloy,[0,y,0],[n*2.293,y,0],.024);
    for(let j=0;j<n*6;j++)for(const s of [-1,1]){
      const x=j*2.293/6;
      strut(sec,dark,[x,.161,0],[x+.724*s,1.637,0],.011,.011,4);
    }
  }
  fuse(T,fence);
  }
  if(options.tanker!==false){
  const fuel=group(scene,6.817,.001,2.842);fuel.rotation.y=.344;fuel.name='apron service tanker';
  box(fuel,black,.011,.634,0,6.903,.342,1.922);
  for(const s of [-1,1]){
    for(const x of [-2.479,1.491,2.655]){
      wheel(fuel,x,.471,1.062*s,.473,s<0?PI:0,steel);
      shadow(fuel,falloff,x,.008,1.064*s,1.437,.911,.847);
    }
    box(fuel,dark,1.923,1.02,1.062*s,2.424,.099,.321);
    box(fuel,steel,-1.671,.785,1.055*s,1.915,.133,.412);
  }
  box(fuel,orange,-2.576,1.276,0,2.011,.967,2.119);
  box(fuel,glass,-2.532,2.056,0,1.961,.754,2.086);
  box(fuel,orange,-2.53,2.476,0,2.061,.177,2.214);
  box(fuel,dark,-3.597,1.208,0,.089,.641,1.483);
  for(const s of [-1,1]){
    for(const x of [-3.483,-2.467,-1.593])box(fuel,orange,x,2.078,1.034*s,.078,.764,.106);
    box(fuel,lamp,-3.645,1.121,.863*s,.058,.191,.291);
    box(fuel,chalk,-2.522,1.398,1.072*s,1.741,.092,.046);
  }
  lathe(fuel,amber,-2.749,2.691,.816,.119,.237,.141);
  lathe(fuel,chalk,.964,1.728,0,1.005,4.361,1.005,32).rotation.z=PI/2;
  for(const x of [-1.17,3.128])blob(fuel,chalk,x,1.728,0,.265,1.003,1.003);
  for(const x of [-.897,.142,1.871,2.879])lathe(fuel,alloy,x,1.728,0,1.016,.087,1.016,28).rotation.z=PI/2;
  for(const x of [.066,1.771])lathe(fuel,dark,x,2.786,0,.288,.159);
  for(let i=0;i<7;i++)box(fuel,steel,2.599,1.059+.222*i,.974,.391,.043,.063);
  for(const x of [2.414,2.788])lathe(fuel,alloy,x,1.847,.977,.032,1.843);
  shadow(fuel,falloff,.016,.004,0,9.004,4.092,.814);fuse(T,fuel);
  }
  // Two handlers approach from opposite sides of the ramp. Their soles
  // advance one full stride while lifted, then hold during the weight pass.
  function porter(index){
    const direction=index?1:-1;
    const root=group(scene),body=group(root),head=group(body,0,.591,-.01);
    root.name='ground handler '+index;
    const dye=lit(index?0xbacc2c:0xed5524,.668);
    body.scale.set(.887,1,.913);
    const wave=(a,v)=>1+.041*sin(32*v+.614*sin(3*a))+.027*sin(a*7+3.19*v);
    shape(body,navy,[[-.169,.204,.137],[-.059,.234,.149],[.089,.208,.142],[.342,.228,.147],[.503,.241,.15],[.554,.121,.092]],wave,21,21);
    shape(body,dye,[[-.012,.253,.164],[.084,.225,.157],[.339,.246,.166],[.496,.269,.151],[.534,.194,.138]],wave,24,18);
    for(const y of [.099,.269])shape(body,tape,[[y,.262,.174],[y+.048,.261,.176]],undefined,24,4);
    blob(head,brown,0,.076,-.013,.09,.127,.11);
    blob(head,navy,0,.091,.042,.102,.127,.107);
    blob(head,ivory,0,.161,0,.136,.111,.144);
    blob(head,ivory,0,.117,-.026,.146,.019,.19);
    for(const side of [-1,1]){
      const elbow=[side*.327,.224,-.134],hand=[side*.249,.167,-.354];
      strut(body,navy,[side*.19,.441,.004],elbow,.086,.102);
      blob(body,navy,...elbow,.091,.094,.097);
      strut(body,navy,elbow,hand,.067,.088);
      blob(body,black,...hand,.065,.054,.059);
    }
    const load=group(body,0,.147,-.361);
    if(index){
      for(let j=0;j<4;j++)mesh(load,new T.TorusGeometry(.216,.034,8,26),j===3?rust:black,0,-.053+j*.046,0).rotation.x=PI/2;
      lathe(load,brass,-.179,.053,-.166,.052,.134).rotation.z=PI/2;
    }else{
      box(load,roof,0,-.042,0,.446,.223,.275);
      for(const s of [-1,1])box(load,steel,.222*s,-.043,0,.056,.235,.303);
      box(load,brass,0,.064,0,.432,.032,.29);
    }
    const legs=[];
    for(const side of [-1,1]){
      const foot=group(root),thigh=group(root),leg=group(root);
      blob(foot,black,0,.072,-.042,.071,.081,.142);
      box(foot,black,0,.022,-.042,.132,.044,.269);
      const mark=shadow(scene,falloff,0,.003,0,.622,.377,.876);
      shape(thigh,navy,[[-.08,.104,.094],[.373,.101,.114],[.825,.121,.115],[1.113,.104,.119]],wave,16,15);
      shape(leg,navy,[[-.052,.085,.085],[.137,.109,.106],[.66,.092,.093],[1.111,.108,.103]],wave,16,17);
      shape(leg,tape,[[.281,.112,.115],[.399,.114,.117]],undefined,16,3);
      legs.push({side,foot,leg,thigh,mark});
    }
    const d=V(),y=V(0,1,0),ankle=V(),knee=V(),hip=V();
    function connect(g,p,q){
      d.subVectors(q,p);g.position.copy(p);g.scale.y=d.length();g.quaternion.setFromUnitVectors(y,d.normalize());
    }
    body.remove(head);fuse(T,body);body.add(head);
    return u=>{
      const distance=index?1.614:1.426,x=index?1.65:-1.196,z=index?16.874:16.637;
      const theta=index?-.093:.148,phase=distance*u/1.134+.194*index;
      root.rotation.y=-direction*PI/2+theta;
      root.position.set(x+direction*distance*u*cos(theta),0,z-direction*distance*u*sin(theta));
      body.position.set(.03*sin(TAU*phase),.906-.043*cos(2*TAU*phase),-.037);
      body.rotation.set(-.088+.021*sin(TAU*phase),.133*sin(TAU*phase+.146),-.047*sin(TAU*phase));
      head.rotation.y=(index?-.224:.238)+.281*cos(4.09*u);
      for(const {foot,leg,thigh,side,mark} of legs){
        const q=(phase+(side<0?.5:0))%1,swing=clamp(2*q-1),lift=sin(PI*swing);
        foot.position.set(.142*side,.112*lift,(q-.25-smooth(0,1,swing))*1.134);
        hip.set(.109*side,body.position.y-.019,-.034);
        ankle.copy(foot.position);ankle.y+=.104;
        knee.lerpVectors(ankle,hip,.486);knee.z-=.105+.094*lift;
        connect(leg,ankle,knee);connect(thigh,knee,hip);
        leg.scale.x=leg.scale.z=.834;thigh.scale.x=thigh.scale.z=.887;
        originIn(foot,scene,d);mark.position.set(d.x,.003,d.z);mark.material.opacity=.83-.53*lift;
      }
    };
  }
  const actors=Array.from({length:bounded(Math.round(options.handlers??2),0,2)},(_,i)=>porter(i));
  return u=>{for(const actor of actors)actor(u)};
}

function buildFlight(T,scene,{falloff,grain,mud},options={}){
  const landing=options.airfield!==false,flying=options.plane!==false,shipping=options.pumps!==false;
  const moveHandlers=landing?groundHandling(T,scene,falloff,options):null;
  const k=gear(T);
  const {V,C,group,lit,mesh,put,lathe,grid,shape,box,blob,strut,beam,wheel,tube,shadow,black,dark,steel,alloy,brass,ivory,gold,rust,glass,red,lamp,amber}=k;
  const enamel=lit(options.paint??0x9ca9b2,.486,.283,{side:T.DoubleSide,normalMap:grain,normalScale:new T.Vector2(.109,.13)});
  const belly=lit(options.belly??0x65727c,.538,.296,{side:T.DoubleSide}),line=lit(0x43515d,.634,.198);
  const ice=lit(0xcfd4d3,.464,.32),ash=lit(0x333e44,.564,.224);
  const propellers=[];
  finish(T,'metal',.137,[enamel,belly,line,ice,ash,alloy,steel]);
  const apronZ=4.794,endZ=11.721,level=1.556;
  const slope=Math.atan((level-.079)/(endZ-apronZ));
  const run=group(scene);run.name='taxi motion';
  if(flying){
    const airstrip=group(run);
  const plane=group(run);plane.name='cargo aircraft';
  const airframe=group(plane);
  // Airfoil ribs run along the aircraft's local x axis. Position, span
  // chord and thickness follow our own transport silhouette.
  function wing(parent,k,rows,m){
    const g=grid(40,(rows.length-1)*3,(u,v)=>{
      const s=v*(rows.length-1),j=min(floor(s),rows.length-2),t=s-j;
      const a=i=>mix(rows[j][i],rows[j+1][i],t),angle=TAU*u;
      return [k*a(0),a(1)+sin(angle)*a(4)*(.824-.382*cos(angle)),a(2)+cos(angle)*a(3)];
    });
    mesh(parent,g,m);
  }
  function body(rows,m){
    const o=shape(airframe,m,rows.map(([z,w,h,y])=>[z,w,h,0,-y]),undefined,64,(rows.length-1)*5);o.rotation.x=PI/2;
  }
  const main=[[-11.657,.059,.193,2.486],[-11.38,.917,.729,2.588],[-10.4,1.523,1.12,2.609],
    [-9.39,1.771,1.684,2.886],[-8.688,1.914,1.949,2.939],[-6.483,2.037,2.054,2.925],[2.726,2.039,2.051,2.929],[4.66,1.994,1.887,3.012]];
  body(main,enamel);
  body([[4.647,1.98,.609,4.291],[6.867,1.822,.671,4.591],[9.246,1.196,.648,5.092],
    [11.01,.636,.504,5.512],[12.197,.081,.163,5.68]],enamel);
  const fin=group(airframe);
  shape(fin,belly,[[4.964,.237,2.879,0,9.239],[5.87,.282,2.293,0,9.678],
    [9.962,.121,1.168,0,11.169],[10.113,.092,1.108,0,11.179]],undefined,28,12);
  box(airframe,ice,0,10.119,11.13,.221,.044,2.21);
  strut(airframe,line,[0,5.73,11.358],[0,10.154,12.075],.034);

  for(const z of [-8.87,-7.39,-5.491,-3.69,-1.546,.471,2.318]){
    const radius=z<-8?1.933:2.043;
    const ring=mesh(airframe,new T.TorusGeometry(radius,.012,5,45),alloy,0,2.943,z);
  }
  for(const s of [-1,1]){
    wing(airframe,s,[[.278,4.79,-2.262,2.439,.486],[4.522,4.948,-2.023,2.069,.371],[11.68,5.206,-1.596,1.559,.267],
      [14.589,5.357,-1.38,1.128,.158],[14.901,5.388,-1.401,.748,.073]],enamel);
    wing(airframe,s,[[.012,5.702,9.874,1.652,.192],[5.926,6.12,10.59,.841,.12],[6.354,6.19,10.762,.551,.049]],enamel);
    beam(airframe,alloy,[2.021*s,4.893,-.102],[14.561*s,5.34,-.261],.077,.12);
    beam(airframe,alloy,[.556*s,5.771,11.314],[6.116*s,6.141,11.418],.062,.081);
    blob(airframe,s<0?amber:lamp,14.848*s,5.378,-1.644,.101,.092,.218);
    for(const x of [4.464,9.024]){
      const y=x>8?4.513:4.246,z=x>8?-1.943:-2.36;
      const nacelle=shape(airframe,enamel,[[-2.295,.581,.568],[-2.146,.741,.722],[-1.171,.811,.804],[.11,.789,.751],[1.889,.487,.483],[2.713,.256,.256],[2.806,.229,.229]],undefined,32,23);
      nacelle.position.set(x*s,y,z);nacelle.rotation.x=PI/2;
      for(const [d,r,h,m] of [[-2.283,.601,.121,black],[-2.437,.25,.302,steel],[2.811,.239,.242,dark],[2.955,.192,.053,black]]){
        lathe(airframe,m,x*s,y,z+d,r,h).rotation.x=PI/2;
      }
      const rotor=group(plane,x*s,y,z-2.557);
      for(let j=0;j<4;j++){
        const blade=group(rotor);blade.rotation.z=PI*.5*j;
        shape(blade,black,[[.119,.064,.043],[.887,.129,.054],[1.546,.086,.041],[1.702,.064,.028]],undefined,10,8);
        box(blade,gold,0,1.622,.007,.155,.103,.057);
      }
      blob(rotor,steel,0,0,-.116,.267,.267,.447);
      fuse(T,rotor);propellers.push(rotor);
    }
    const cowling=blob(airframe,belly,1.874*s,1.678,.197,.757,.922,3.352);
    for(const z of [-.872,.941]){
      strut(airframe,dark,[2.046*s,1.36,z],[2.29*s,.584,z],.149);
      for(const x of [2.171,2.532])wheel(airframe,s*x,.554,z,.554,PI*.5*s);
      shadow(airstrip,falloff,2.33*s,.006,z,1.961,1.91,.891);
    }
    wheel(airframe,.258*s,.437,-8.403,.437,PI*.5*s);
    for(let j=0;j<3;j++)blob(airframe,glass,(1.347+.155*j)*s,3.566,-9.843+.545*j,.155,.284,.337);
    for(const z of [-6.621,-5.48,2.285,3.131])blob(airframe,glass,s*1.946,3.131,z,.129,.236,.236);
    for(const x of [1.667,1.869]){
      beam(airframe,belly,[x*s,1.449,4.621],[x*s,3.891,4.891],.119,.474);
    }
    lathe(airframe,lamp,s*1.456,3.602,4.736,.116,.127).rotation.x=PI/2;
  }
  box(airframe,dark,0,2.607,4.501,3.487,2.369,.146);
  box(airframe,black,0,2.623,4.633,3.057,2.04,.132);
  for(let i=0;i<5;i++)box(airframe,alloy,0,3.443-.261*i,4.706,2.95,.044,.023);
  if(options.ramp!==false){
  const ramp=group(airframe,0,level,apronZ);ramp.rotation.x=slope;
  const len=(endZ-apronZ)/cos(slope);
  box(ramp,dark,0,-.104,len*.5,3.501,.207,len);
  for(const s of [-1,1]){
    box(ramp,steel,s*1.699,.042,len*.5,.109,.156,len);
    box(ramp,gold,s*1.496,.01,len*.5,.085,.023,len);
    beam(airframe,alloy,[1.757*s,3.475,4.679],[1.753*s,1.071,7.223],.086,.092);
    for(let j=0;j<20;j++)box(ramp,alloy,.741*s,.007,.196+j*.353,.712,.021,.131);
  }
  box(ramp,steel,0,-.041,len+.121,3.387,.088,.251);
  }
  strut(airframe,dark,[0,.396,-8.401],[0,1.843,-8.401],.147);
  fuse(T,airframe);
  shadow(airstrip,falloff,0,.002,0,13.053,24.817,.788);
  for(const s of [-1,1])shadow(airstrip,falloff,s*.258,.007,-8.403,1.119,1.679,.938);
  shadow(airstrip,falloff,0,.003,8.638,6.326,10.462,.768);
  shadow(airstrip,falloff,0,.004,-1.606,38.276,7.138,.53);
    if(options.second!==false){
  // A second unloaded transport is parked on the far apron.
  const inbound=plane.clone(true);run.add(inbound);
  inbound.position.set(-11.421,0,-27.831);inbound.rotation.y=1.239;
  for(let i=1;i<inbound.children.length;i++)inbound.children[i].rotation.z=.923+1.27*i;
  shadow(airstrip,falloff,-11.101,.007,-27.427,24.9,10.825,.584,-.319);
    }
  }
  if(landing){
  const airstrip=group(scene);
  const apron=lit(options.surface??0xffffff,.771,.142,{roughnessMap:mud,normalMap:grain,normalScale:new T.Vector2(.281,.279),vertexColors:true});
  finish(T,'tarmac',.447,[apron]);
  mesh(airstrip,grid(143,123,(u,v)=>{
    const x=(u-.5)*157,z=43-v*117,n=fb(x*.21,z*.214);
    const c=C(0x4f565e).lerp(C(0x818586),.774*n).multiplyScalar(.815+.237*hash(floor(x*14),floor(z*17)));
    return [x,-.007,z,c.r,c.g,c.b];
  },true),apron);
  const pavement=group(airstrip);
  for(let i=-9;i<=9;i++){
    box(pavement,line,i*4.99,-.005,0,.028,.011,87);
    box(pavement,line,0,-.005,i*4.81,122,.011,.036);
    box(pavement,ice,-11.11,-.006,i*4.81,.346,.012,2.537);
    box(pavement,dark,i*5,.078,-17.69,.363,.162,.384);
    blob(pavement,amber,i*5,.211,-17.69,.093,.117,.094);
  }
  for(const x of [-4.621,4.621])box(pavement,gold,x,-.003,2.132,.158,.014,33);
  for(let j=0;j<21;j++)box(pavement,ivory,2.71+j*.542,-.001,16.994,.283,.015,2.519);
  fuse(T,pavement);if(options.town!==false)skyline(T,scene,65,-.563,true);
  }

  // The high-contrast volute, flanged socket and open frame distinguish
  // the pumps from freight crates even in the wider transport shot.
  const orange=lit(0xbf5121,.454,.287),marine=lit(options.motor??0x2d6877,.503,.412);
  const casing=options.casing==null?null:lit(options.casing,.51,.22);
  finish(T,'metal',.174,[orange,marine,...(casing?[casing]:[])]);
  function pump(parent,j){
    const cart=group(parent),equipment=group(cart),paint=casing??[gold,orange,gold,rust][j%4],motor=j%3?marine:dark;
    cart.name='pump '+(j+1);
    const base=group(equipment,0,.433,0);
    box(base,dark,0,-.038,0,2.167,.191,1.656);
    for(const k of [-1,1]){
      box(base,paint,k*.942,.134,0,.131,.219,1.823);
      for(const side of [-1,1]){
        strut(base,paint,[k*.937,.139,side*.769],[k*.937,1.524,side*.769],.046);
        wheel(equipment,k*1.094,.222,.561*side,.222,PI*.5*k);
        box(base,steel,k*.921,.085,side*.631,.051,.041,.105);
      }
      box(base,paint,k*.93,1.531,0,.093,.089,1.662);
      box(base,paint,0,1.531,k*.786,1.97,.086,.085);
    }
    box(base,motor,.208,.593,-.316,1.347,1.044,.657);
    box(base,alloy,.551,.692,-.309,.664,.828,.733);
    for(let n=0;n<6;n++)box(base,black,.579,.303+.117*n,.071,.556,.046,.071);
    for(const [z,r,h,m] of [[.244,.501,.61,paint],[.555,.456,.118,paint],[.632,.354,.058,dark],[.714,.273,.176,steel],[.812,.309,.074,brass],[.861,.211,.041,black]]){
      lathe(base,m,-.253,.642,z,r,h,r,23).rotation.x=PI/2;
    }
    for(let n=0;n<8;n++){
      const a=TAU*n/8;
      lathe(base,steel,-.253+.264*sin(a),.642+.264*cos(a),.859,.027,.039,.027,6).rotation.x=PI/2;
    }
    tube(base,paint,.154,[[-.209,.958,.256],[-.272,1.247,.256],[-.492,1.33,.248],[-.871,1.336,.247]],15,12);
    lathe(base,steel,-.875,1.334,.246,.21,.091).rotation.z=PI/2;
    lathe(base,black,-.928,1.334,.246,.128,.021).rotation.z=PI/2;
    tube(base,black,.038,[[.404,.951,.109],[.696,1.147,.306],[.781,.544,.431],[.326,.457,.283]],20,6);
    fuse(T,equipment);
    shadow(cart,falloff,0,.008,0,3.483,2.65,.845);
    for(const s of [-1,1])for(const q of [-1,1])shadow(cart,falloff,s*1.094,.019,.561*q,.611,.746,.852);
    return cart;
  }
  const active=shipping?pump(scene,0):null;if(active)active.name='descending seawater pump';
  const independently=options.local===true,total=countOf(options.count??10,13);
  for(let j=0;shipping&&j<total-1;j++){
    const c=pump(scene,j+1),k=j<6?1:-1,l=j%6;
    c.position.set(k*(3.174+floor(l/3)*2.451+.093*hash(j,8)),.002,6.149+l%3*3.251+.39*hash(6,j));
    c.rotation.y=k*(.121+.488*hash(j,76));
    if(independently){
      const offset=1+floor(j/2)%2,side=j%2===0?1:-1;
      c.position.set(side*(offset*2.83+.073*hash(j,1)),.002,-2.53*floor(j/4)+.213*hash(j,2));
      c.rotation.y=side*(.053+.166*hash(j,3));
    }
  }
  const lamps=flying&&options.ramp!==false?put(scene,new T.PointLight(0xffbb79,8.174,7.002,2),0,3.323,5.678):null;
  return (shot,u,t,cam,state={},view="unload")=>{
    moveHandlers?.(u);
    const h=.38*u+.62*smooth(-.151,1.121,u);
    const action=state.action??options.action;
    run.position.z=action==='taxi'?-(options.distance??8)*h:0;
    if(active){
    const z=5.948+7.631*h;
    const y=a=>.004+max(0,level-(a-apronZ)*Math.tan(slope));
    active.position.set(.13*sin(1.34*PI*h),.5*(y(z-.561)+y(z+.561)),z);
    active.rotation.x=Math.atan2(y(z-.561)-y(z+.561),1.122);
    active.rotation.y=.059*sin(6.181*u)-.306*smooth(.762,1,h);
      if(independently){
        const move=action==='roll'?h:0;
        active.position.set(.058*sin(move*PI),.003,(options.distance??2.38)*move);
        active.rotation.set(0,.039*sin(PI*move),0);
      }
    }
    if(lamps)lamps.intensity=8.422+1.546*cos(5.647*u);
    for(let j=0;j<propellers.length;j++)propellers[j].rotation.z=.278+j*.617+(action==="taxi"||action==="spin"?u*(options.spin??37.8):.041*sin(3*u+j));
    if(view==='nose')return frame(T,cam,[15.51-11.394*h,6.17-2.057*h,-53.184+2.724*h+run.position.z],[0,3.737,-2.105+run.position.z],61.5,38);
    if(view==='ramp')return frame(T,cam,[1.932-3.66*h,3.463-1.602*h,22.17-2.547*h+run.position.z],[0,2.573,6.978+run.position.z],48,19);
    if(view==='rear')return frame(T,cam,[-9.718+12.281*h,10.05-3.147*h,55.37-3.51*h+run.position.z],[0,4.369,run.position.z],61.6,39);
    if(view==='apron'||view==='hangar'&&options.hangar===false||view==='tanker'&&options.tanker===false)return frame(T,cam,[17.572-7.811*h,6.942-2.871*h,26.788-3.532*h],[-4.5-2.36*h,3.384,-13.75],56.4,56);
    if(view==='hangar')return frame(T,cam,[-4.739-6.428*h,5.537-2.436*h,25.983-4.47*h],[-10.711,4.47,-13.879],61.16,40);
    if(view==='tanker')return frame(T,cam,[-3.439+3.614*h,2.097+1.285*h,13.586-1.99*h],[6.813,1.34,2.871],54.62,17);
    if(view==='line'){
      const d=total===1?6.6:total<4?18.7:24.81;
      return frame(T,cam,[d*(.326-.39*h),d*(.271-.087*h),active.position.z+d*(1-.09*h)],[0,1.032,active.position.z-.811],54.87,18);
    }
    if(view==='socket'){
      const pos=active.position;
      return frame(T,cam,[pos.x-1.172+1.119*h,pos.y+1.631-.504*h,pos.z+3.972-.673*h],[pos.x-.243,pos.y+1.174,pos.z+.871],43.23,4);
    }

    return frame(T,cam,[14.863-12.951*h,7.129-1.837*h,39.819-7.825*h],[1.049-1.225*h,3.921-1.553*h,3.147+5.798*h],52.74-4.728*h,36,[0,2,5.411+6.114*h],[0,2,3.72]);
  };
}

export function build(T,scene){
  const roots=new Map(),parts=new Map();
  function set(shots,factory){
    const world=new T.Group();scene.add(world);world.visible=false;
    const run=factory(world);
    for(const n of shots){roots.set(n,world);parts.set(n,run)}
  }
  let shared;
  set([4,7],world=>{const result=buildQuay(T,world);shared=result.resources;return result.pose});
  set([5],world=>buildInsert(T,world,shared));
  set([8],world=>buildDredge(T,world,shared));
  set([13],world=>buildFlight(T,world,shared));
  return function pose(shot,u,t,camera){
    if(!parts.has(shot))throw Error('Unknown crew shot '+shot);
    const root=roots.get(shot);
    for(const g of roots.values())g.visible=g===root;
    return parts.get(shot)(shot,clamp(u),t,camera);
  };
}

export const blocks={
  firefighters:{views:['team','lead','grip'],defaults:{
    count:3,coat:null,helmet:null,helmets:null,tape:'#dac98c',trousers:'#293540',
    hoseColor:'#98603d',range:3.6,action:'brace',source:null}},
  fireTruck:{views:['cab','broadside','panel'],defaults:{
    paint:'#a32a20',trim:'#781c18',roughness:.613,beacon:true,distance:0}},
  hose:{views:['coupling','spray','side'],defaults:{
    color:'#98603d',metal:'#c4884b',radius:.042,height:1.04,reach:3.35,length:3.4,stand:true,action:'spray'}},
  ship:{views:['broadside','bow','pump','deck'],defaults:{
    hull:'#ae3f27',stripe:'#e9dbb9',roughness:.692,sea:false,town:false,rocks:false,
    valve:false,worker:true,exhaust:true,jet:false,distance:4.478,action:'sail'}},
  valve:{views:['turn','fitting'],defaults:{
    wheel:'#ab2518',flange:'#477370',coat:'#243742',glove:'#70442c',worker:true,action:'open',travel:1.534}},
  plane:{views:['rear','nose','ramp'],defaults:{
    paint:'#9ca9b2',belly:'#65727c',ramp:true,action:'park',distance:8,spin:37.8}},
  pumps:{views:['line','socket'],defaults:{
    count:1,casing:null,motor:'#2d6877',action:'roll',distance:2.38}},
  airfield:{views:['apron','hangar','tanker'],defaults:{
    hangar:true,fence:true,tanker:true,handlers:0,town:false,siding:'#546861',roof:'#556676',surface:'#ffffff'}},
  crew:{views:['haul','nozzle','wall','dredge','unload'],defaults:{
    coat:null,helmet:null,truckColor:'#a32a20',hoseColor:null,town:true,
    count:3,handlers:2,pumpCount:10,second:true,hull:'#ae3f27',worker:true}}
};

function portableLine(T,scene,options){
  const k=gear(T),{V,lit,group,lathe,shadow}=k;
  const {color,metal}=options,height=bounded(options.height,.23,2.4),reach=bounded(options.reach,1.1,14),length=bounded(options.length,1.66,16),falloff=shadeMap(T);
  const radius=bounded(options.radius,.024,.067),barrel=group(scene),alloy=lit(metal,.331,.612);
  const rubber=lit(0x22272b,.674),seal=lit(0x161b22,.747),steel=lit(0x94948b,.384,.547);
  finish(T,'metal',.151,[alloy,steel]);
  barrel.name='line nozzle';
  const end=(p,m,x,r,w,b=r)=>{lathe(p,m,x,0,0,r,w,b).rotation.z=PI*.5};
  end(barrel,rubber,-.142,.052,.364);
  for(let i=0;i<8;i++)end(barrel,seal,-.071-.027*i,.057,.014);
  end(barrel,steel,-.332,.053,.08,.063);
  end(barrel,alloy,-.411,.038,.089,.056);
  end(barrel,steel,-.455,.041,.018);end(barrel,seal,-.465,.031,.003);
  end(barrel,alloy,-.01,.066,.094,radius+.016);
  end(barrel,rubber,.038,radius+.014,.037);
  const mouth=group(barrel,-.468,0,0),inlet=group(barrel,.052,0,0);
  mouth.name='outlet';inlet.name='hose coupling';
  if(options.stand!==false){
    const support=group(scene,-.093,0,0);support.name='hose cradle';
    lathe(support,steel,0,height*.5,0,.026,height-.064,.046);
    lathe(support,rubber,0,height-.079,0,.051,.041);
    lathe(support,alloy,0,height-.139,0,.041,.067);
    for(let i=0;i<3;i++){
      const x=.313*cos(i*TAU/3+.756),z=.313*sin(i*TAU/3+.756);
      k.strut(support,steel,[0,height*.487,0],[x,.026,z],.021,.028,13);
      lathe(support,seal,x,.019,z,.042,.038,.057);
      shadow(support,falloff,x,.001,z,.241,.217,.832);
    }
    const cuff=k.mesh(barrel,new T.TorusGeometry(.061,.012,8,31),alloy,-.093,0,0);
    cuff.rotation.y=PI/2;
    shadow(support,falloff,0,.001,0,.745,.548,.498);
  }
  const rear=[V(.23,.99,0),V(.512,.547,0),V(.85,.134,.03),V(1.09,radius,.14),
    V(1.48,radius,.354),V(1.913,radius,.216),V(2.784,radius,-.282),V(3.4,radius+.014,-.285)];
  for(const p of rear)p.x*=length/3.4;
  const heel=group(scene,...rear.at(-1).toArray());heel.name='hose tail';
  end(heel,alloy,.049,radius+.012,.164);end(heel,steel,.091,radius+.018,.025);
  end(heel,rubber,.139,radius+.008,.022);end(heel,seal,.152,radius*.839,.006);
  const {seatHose}=createFeedHose(T,scene,inlet,rear,{color,radius});
  const marks=rear.map(()=>shadow(scene,falloff,0,.002,0,.724,.249,.591));
  const flow=waterJet(T,scene,.028,.47,4),a=V(),b=V();
  return (view,u,t,camera,state)=>{
    const press=clamp(state.pressure??((state.action??options.action)==='spray'?smooth(.07,.387,u):0));
    const h=smooth(-.04,1.04,u),tilt=-.081+.108*press+.034*sin(u*8.15);
    barrel.position.set(.028*sin(5.41*u)+.033*press,height+.007*sin(u*7.42),0);
    barrel.rotation.z=tilt;
    rear[0].y=barrel.position.y+rear[0].x*sin(tilt);rear[1].y=barrel.position.y*.514;
    rear[2].y=radius+.092*height;
    seatHose();
    rear.forEach((p,i)=>{marks[i].position.set(p.x,.002,p.z);marks[i].material.opacity=.638*smooth(.2,radius,p.y)});
    originIn(mouth,scene,a);b.set(a.x-reach,0,a.z);
    flow(u*1.873,a,b,press,max(.012,(a.y-reach*Math.tan(tilt))*.25));
    if(view==='coupling')return frame(T,camera,[-.922+.249*h,height+.446-.196*h,1.784-.193*h],[-.194,height,0],41,3.8);
    const wide=view==='side',depth=wide?(reach+length+1.6)*1.733:(reach+1)*1.747;
    return frame(T,camera,[-1.714+2.768*h,2.218-.961*h,depth*(1-.087*h)],
      [wide?(length-reach)*.5-.211:-reach*.5-.317,height*.541,0],53,10);
  };
}

function stationBlock(T,root,o){
  const base=new T.Group();root.add(base);
  const valve=deckValve(T,base,shadeMap(T),surfacePair(T).grain,{...o,mount:[0,1.291,0],travel:bounded(o.travel,.15,1.56)});
  return (view,u,t,camera,state)=>{
    const meta=valve(u,u,camera,state,true);
    if(view==='turn')return meta;
    const h=smooth(-.07,1.07,u);
    return frame(T,camera,[-1.451+1.228*h,1.638-.349*h,3.442-.331*h],[.073,1.014,-.091],43.9,4.35);
  };
}

function workerBlock(T,root,o){
  const layer=new T.Group();layer.position.set(1.284,0,1.094);root.add(layer);
  const n=countOf(o.count,3),source=o.source?o.source.map((v,i)=>v-layer.position.getComponent(i)):null;
  const act=lineTeam(T,layer,shadeMap(T),null,{...o,count:n,canSpray:true,source});
  return (view,u,t,camera,state)=>{
    const p=act(u,t,camera,state).clone().add(layer.position),h=smooth(-.06,1.06,u);
    if(view==='grip'){
      const aim=p.clone().add(new T.Vector3(.316,.047,0));
      return frame(T,camera,[aim.x-.64+.239*h,aim.y+.292-.187*h,aim.z+1.985-.193*h],aim.toArray(),43.75,3.625);
    }
    if(view==='lead')return frame(T,camera,[-2.526+.837*h,1.612-.223*h,3.097-.427*h],[-.228,1.243,0],38.97,5.47);
    const ctr=(n-1)*.605,depth=5.524+1.403*(n-1);
    return frame(T,camera,[ctr-2.441+1.784*h,1.87-.617*h,depth-.617*h],[ctr-.257,.899,.24*(n-1)],53.14,9.189);
  };
}

function engineBlock(T,root,o){
  const {truck,signal}=pumpTruck(T,root,shadeMap(T),o);
  return (view,u,t,camera,state)=>{
    const h=smooth(-.08,1.08,u),x=truck.position.x=-h*o.distance;
    signal(u,state.beacon??o.beacon);
    if(view==='panel')return frame(T,camera,[x-.497+1.15*h,1.466-.309*h,4.217-.674*h],[x+.426,1.237,.959],46,5.41);
    if(view==='cab')return frame(T,camera,[x-8.672+.611*h,1.561+.636*h,3.142+1.763*h],[x-1.446,1.382,.159],51.7,9.311);
    return frame(T,camera,[x-4.137+3.475*h,3.074-1.043*h,13.863-.611*h],[x+.093,1.21,0],56.6,10.521);
  };
}

function shipResources(T,options){
  return {grain:surfacePair(T).grain,shard:rockFragment(T,1,39),falloff:shadeMap(T),clouds:steamTextures(T)};
}
function crewViews(T,root,o){
  const layers=new Map();
  // Allocate on first use so a valve or nozzle story can skip the wall.
  function layer(kind){
    if(layers.has(kind))return layers.get(kind);
    const group=new T.Group();group.name='crew '+kind;
    let run;
    if(kind==='quay')run=buildQuay(T,group,o).pose;
    if(kind==='nozzle')run=buildInsert(T,group,{grain:surfacePair(T).grain,clouds:steamTextures(T)});
    if(kind==='dredge')run=buildDredge(T,group,shipResources(T,o),o);
    if(kind==='unload')run=buildFlight(T,group,{...surfacePair(T),falloff:shadeMap(T)},{...o,count:o.pumpCount});
    root.add(group);
    const item={run,group};layers.set(kind,item);return item;
  }
  return (view,u,t,camera,state)=>{
    const part=layer(view==='haul'||view==='wall'?'quay':view);
    for(const entry of layers.values())entry.group.visible=entry===part;
    return part.run(view,u,t,camera,state);
  };
}

export function createBlock(T,root,config){
  const {type,id=type,options={}}=config;
  if(!Object.hasOwn(blocks,type))throw new Error('Unknown crew block '+type);
  const spec=blocks[type],o={...spec.defaults,...options};
  const group=new T.Group();group.name=String(id);group.userData.blockType=type;
  let run;
  switch(type){
    case 'firefighters':run=workerBlock(T,group,o);break;
    case 'fireTruck':run=engineBlock(T,group,o);break;
    case 'hose':run=portableLine(T,group,o);break;
    case 'valve':run=stationBlock(T,group,o);break;
    case 'crew':run=crewViews(T,group,o);break;
    case 'ship':{
      const motion=buildDredge(T,group,shipResources(T,o),o);
      run=(view,u,t,cam,state)=>motion(null,u,t,cam,state,view);break;
    }
    default:{
      const flight=type==='plane',pumps=type==='pumps',airport=type==='airfield';
      const opts={...o,plane:flight,pumps,airfield:airport,second:false,local:true,count:pumps?o.count:1};
      const motion=buildFlight(T,group,{...surfacePair(T),falloff:shadeMap(T)},opts);
      run=(view,u,t,cam,state)=>motion(null,u,t,cam,state,view);
    }
  }
  root.add(group);
  return function pose(view=spec.views[0],u=0,t=0,camera,state={}){
    if(!spec.views.includes(view))throw new Error('Unknown '+type+' view '+view);
    const phase=state.phase??u;
    if(!Number.isFinite(phase))throw new TypeError('Expected finite block phase');
    return run(view,clamp(phase),t,camera,state);
  };
}
