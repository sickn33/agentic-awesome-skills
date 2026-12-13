// Transparent fx canvas above a persistent opaque WebGL canvas. The renderer
// always receives a complete shot and time, including on reverse seeks.
const W=1080,H=1920;
const unit=x=>Math.min(1,Math.max(0,x));
const smooth=x=>x*x*(3-2*x);
const number=(x,fallback)=>Number.isFinite(x)?x:fallback;
const positive=(x,fallback)=>Number.isFinite(x)&&x>0?x:fallback;

export function paintCaption(fx,text){
  if(!text)return;
  fx.save();
  try{
    fx.textAlign='center';fx.textBaseline='middle';
    fx.font='800 85px "Segoe UI", Arial, sans-serif';fx.lineJoin='round';fx.lineWidth=5;
    fx.shadowColor='#080c21ef';fx.shadowBlur=15;fx.shadowOffsetY=6;
    fx.strokeStyle='#111a2caa';fx.fillStyle='white';
    fx.strokeText(text,540,1498,929);fx.fillText(text,540,1498,929);
  }finally{fx.restore()}
}

// Move relative to a freshly posed local camera. Orbit preserves the framing of
// the pivot. Track follows camera right, crane follows the local set's vertical.
export function moveCamera(T,camera,meta,shot,u){
  const m=shot.move;
  if(!m||[m.track,m.crane,m.orbit,m.push,m.focus].every(v=>v==null))return meta;
  const x=unit(u),p=m.ease==='linear'?x:m.ease==='in'?x*x:m.ease==='out'?x*(2-x):smooth(x);
  function offset(value,base=0){
    const from=Array.isArray(value)?number(value[0],base):base;
    const to=Array.isArray(value)?number(value[1],from):number(value,base);
    return from+(to-from)*p;
  }
  const push=Math.min(.95,offset(m.push)),track=offset(m.track),crane=offset(m.crane);
  const pivot=new T.Vector3().fromArray(m.pivot??meta.keyTarget);
  const orbit=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),offset(m.orbit));
  camera.position.sub(pivot).applyQuaternion(orbit).add(pivot);
  camera.quaternion.premultiply(orbit);
  const shift=new T.Vector3(track,0,0).applyQuaternion(camera.quaternion);
  shift.y+=crane;
  const forward=new T.Vector3(0,0,-1).applyQuaternion(camera.quaternion);
  camera.position.add(shift).addScaledVector(forward,meta.focus*push);
  const target=new T.Vector3().fromArray(meta.keyTarget).add(shift);
  const distance=meta.focus*(1-push)-forward.dot(shift);
  const focus=Math.max(camera.near*1.01,Math.min(camera.far*.99,distance*offset(m.focus,1)));
  camera.updateMatrixWorld(true);
  return {...meta,keyTarget:target.toArray(),focus};
}

function expose(render,s,t,seconds,turn=0,push=0){
  const u=unit((t-s.at)/(s.end-s.at));
  const when=s.timing?.clock==='seconds'?seconds:s.at+u*(s.end-s.at);
  render(s,u,when,turn,push);
}

// Whips are centered on real cut times. Each half of a whip only visits its
// own world. Truncate the shutter at a cut instead of reusing an old frame.
function shutter(sample,fx,canvas,render){
  const {shot:s,next,previous,t,seconds,start,end,rate}=sample;
  const elapsed=seconds-start,left=s.transition,right=next?.transition;
  const exiting=right?.type==='whip'&&end-seconds<positive(right.radius,.108);
  const entering=previous&&left?.type==='whip'&&elapsed<positive(left.radius,.108);
  const departing=exiting&&(!entering||end-seconds<elapsed);
  const launch=s.move?.launch;
  const peak=positive(launch?.peak,.26),settle=positive(launch?.settle,.46);
  const opening=!!launch&&!entering&&!departing&&elapsed>=0&&elapsed<peak+settle;
  if(!opening&&!entering&&!departing)return false;
  const settings=opening?launch:departing?right:left;
  const cut=departing?end:start;
  const distance=departing?cut-seconds:seconds-cut;
  const travel=positive(settings.radius,.108);
  const ramp=1-distance/travel;
  const adaptive=opening?(elapsed<peak*.11/.26?6:elapsed<peak?3:2):ramp>.53?8:ramp>.22?4:2;
  const count=Math.max(2,Math.min(16,Math.round(number(settings.samples,adaptive))));
  const width=Math.min(end-start,positive(settings.shutter,1/60));
  const first=Math.min(end-width,Math.max(start,seconds-width*.5));
  fx.save();
  try{
    fx.globalCompositeOperation='source-over';
    for(let i=0;i<count;i++){
      const when=first+width*((i+.5)/count);
      const at=Math.min(s.end,Math.max(s.at,t+(when-seconds)*rate));
      let turn=0,push;
      if(opening){
        const age=when-start,r=unit((age-peak)/settle);
        const from=number(launch.from,-.08),to=number(launch.to,.12);
        push=age<peak?to-(to-from)*(1-age/peak)**2.5:to*(1-r*r*(3-2*r));
      }else{
        const q=Math.max(0,1-Math.abs(when-cut)/travel);
        const strength=q*q*(.72+.28*q);
        turn=(departing?number(settings.out,-.16):number(settings.in,.16))*strength;
        push=number(settings.push,.026)*strength;
      }
      expose(render,s,at,when,turn,push);
      fx.globalAlpha=1/(i+1);
      fx.drawImage(canvas,0,0,W,H);
    }
  }finally{fx.restore()}
  return true;
}

function blend(s,distance){
  const mode=s?.transition;
  if(!['pan','push','swap'].includes(mode?.type))return false;
  return distance<positive(mode.radius,.12);
}

export function draw(sample,fx,canvas,render,caption){
  const {t,shot:s,seconds,previous,next,text}=sample;
  fx.clearRect(0,0,W,H);
  if(!shutter(sample,fx,canvas,render)){
    const incoming=previous&&blend(s,t-s.at)?s:next&&blend(next,next.at-t)?next:null;
    if(incoming){
      const mode=incoming.transition;
      const radius=positive(mode.radius,.12);
      const pan=number(mode.turn,mode.type==='pan'?.15:0);
      const zoom=number(mode.push,mode.type==='push'?.16:0);
      const outgoing=incoming===s?previous:s;
      const x=unit((t-incoming.at+radius)/(2*radius));
      const alpha=smooth(x),a=x*x,b=(1-x)*(1-x);
      // The outgoing image sits on fx. The incoming image remains on GL.
      expose(render,outgoing,t,seconds,pan*a,zoom*a);
      fx.save();
      try{
        fx.globalAlpha=1-alpha;
        fx.drawImage(canvas,0,0,W,H);
      }finally{fx.restore()}
      expose(render,incoming,t,seconds,-pan*b,-zoom*b);
    }else expose(render,s,t,seconds);
  }
  if(caption)caption(text);else paintCaption(fx,text);
}

