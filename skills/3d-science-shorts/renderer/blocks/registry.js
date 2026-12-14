// Bind the named story layers once. Camera and key-light anchors share the hero's local axes.
export function registry(modules){
 const owners=new Map();
 for(const mod of modules)for(const [type,def] of Object.entries(mod.blocks)){
  if(owners.has(type)||!def.views.length)throw Error('Invalid or duplicate block '+type);
  owners.set(type,mod);
 }
 return owners;
}
export function makeStage(T,scene,story,owners,moveCamera=(T,c,m)=>m){
 const actors=new Map(),scratch=new T.PerspectiveCamera(52,9/16,.035,550);
 for(const spec of story.blocks){
  const {id,type,position=[0,0,0],yaw=0,scale=1}=spec;
  const mod=owners.get(type);
  if(!mod)throw Error('Unknown block type '+type);
  if(typeof id!=='string'||!id.trim()||actors.has(id))throw Error('Invalid or duplicate block id '+id);
  if(!Array.isArray(position)||position.length!==3||!position.every(Number.isFinite)||
     !Number.isFinite(yaw)||!Number.isFinite(scale)||scale<=0)throw Error('Invalid placement '+id);
  const root=new T.Group();
  root.name=id;root.visible=false;
  root.position.fromArray(position);root.rotation.y=yaw;root.scale.setScalar(scale);
  root.updateMatrix();
  actors.set(id,{root,spec,mod,views:mod.blocks[type].views,scale});
 }
 const layersOf=s=>[{id:s.scene,view:s.view,state:s.state},...(s.layers??[])];
 for(const s of story.shots){
  const seen=new Set();
  for(const {id,view} of layersOf(s)){
   if(seen.has(id))throw Error('Duplicate layer '+id+' in shot '+s.id);
   seen.add(id);
   const actor=actors.get(id);
   if(!actor)throw Error('Unknown layer '+id+' in shot '+s.id);
   if(view!=null&&!actor.views.includes(view))throw Error('Bad view '+view+' for '+id);
  }
 }
 for(const {root} of actors.values())scene.add(root);
 const sky=scene.background;
 return function pose(s,u,t,camera){
  for(const {root} of actors.values())root.visible=false;
  let meta;
  for(const [i,layer] of layersOf(s).entries()){
   const actor=actors.get(layer.id);
   const {root,mod,spec,scale,views}=actor;
   if(!actor.pose)actor.pose=mod.createBlock(T,root,spec);
   root.visible=true;
   const cam=i?scratch:camera;
   cam.position.set(0,0,0);cam.quaternion.identity();cam.up.set(0,1,0);
   Object.assign(cam,{aspect:camera.aspect,near:.035,far:550,zoom:1,fov:52});
   cam.updateProjectionMatrix();cam.updateMatrixWorld(true);
   const local=actor.pose(layer.view??views[0],u,t,cam,layer.state??{});
   if(i)continue;
   const m=moveCamera(T,cam,local,s,u);
   const key=new T.Vector3().fromArray(m.keyTarget).applyMatrix4(root.matrix);
   meta={...m,keyTarget:key.toArray(),focus:m.focus*scale,span:m.span*scale};
   cam.position.applyMatrix4(root.matrix);cam.quaternion.premultiply(root.quaternion);
   cam.near*=scale;cam.far*=scale;
   cam.updateProjectionMatrix();cam.updateMatrixWorld(true);
   if(!(meta.focus>0&&meta.span>0&&[meta.focus,meta.span,...meta.keyTarget,...cam.matrixWorld.elements].every(Number.isFinite)))throw Error('Invalid placement in shot '+s.id);
  }
  scene.background=meta.background??sky;
  return meta;
 };
}
