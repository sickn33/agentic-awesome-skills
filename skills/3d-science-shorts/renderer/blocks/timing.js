// Word starts are always measured in playback seconds. Block actions and
// camera moves live on the independently retimed editorial timeline.
const unit=x=>Math.max(0,Math.min(1,x));
const harmonic=(a,b)=>2*a*b/(a+b);

function timings(shots,plan){
  if(!Array.isArray(plan)||plan.length!==shots.length)throw Error('Story and timing disagree');
  const spans=[];
  let planned=0,actual=0;
  shots.forEach((s,i)=>{
    const a=plan[i],name=s.id??i;
    if(s.at!==planned||!Number.isFinite(s.end)||s.end<=planned)throw Error('Check shot times at '+name);
    if(a.at!==actual||!Number.isFinite(a.end)||a.end<=actual)throw Error('Check clock times at '+name);
    const path=s.timing?.path;
    if(path!=null&&(typeof path!=='string'||!path.trim()))throw Error('Invalid shared path at '+name);
    const last=spans.at(-1);
    if(path&&last?.path===path){
      last.to=i;last.end=a.end;last.finish=s.end;
    }else{
      spans.push({from:i,to:i,path,at:a.at,end:a.end,origin:s.at,finish:s.end});
    }
    actual=a.end;planned=s.end;
  });
  const gates=[];
  for(const block of spans){
    const len=block.end-block.at,delta=block.finish-block.origin;
    block.rate=delta/len;
    // A continuous path can cross a spoken line early or late. Its internal
    // cut times must use the path's rate for all shutter samples too.
    for(let i=block.from;i<=block.to;i++){
      const s=shots[i];
      gates.push({
        start:i===block.from?block.at:block.at+(s.at-block.origin)*len/delta,
        end:i===block.to?block.end:block.at+(s.end-block.origin)*len/delta,
        rate:block.rate
      });
    }
  }
  spans.forEach((span,i)=>{
    const a=spans[i-1],b=spans[i+1],v=span.rate;
    const match=j=>shots[j]?.transition?.type==='match';
    // Constant-speed paths keep their slope. At other matches use the harmonic
    // mean so neither side can inherit an arbitrarily high camera velocity.
    span.left=a&&match(span.from)?(a.path?Math.min(a.rate,2*v):harmonic(a.rate,v)):v;
    span.right=b&&match(b.from)?(b.path?Math.min(b.rate,2*v):harmonic(v,b.rate)):v;
  });
  return {spans,gates};
}

function captions(story,plan){
  const cues=[],shots=story.shots;
  const maxHold=story.timing?.captionHold===undefined?1.17:story.timing.captionHold;
  if(maxHold!==null&&!(Number.isFinite(maxHold)&&maxHold>0))throw Error('Check captionHold');
  shots.forEach((s,i)=>{
    const a=plan[i],label=s.id??i;
    const spoken=(s.voice||'').trim().split(/\s+/).filter(Boolean);
    const tail=i===shots.length-1?Math.max(0,Math.min(s.end-s.at-.1,story.tail||0)):0;
    const speech=(a.end-a.at)/(s.end-s.at)*(s.end-s.at-tail);
    const words=a.words?.length?a.words:spoken.map((w,j)=>({w,s:a.at+speech*j/spoken.length}));
    if(!Array.isArray(words)||words.length!==spoken.length||words.some((v,j)=>v.w!==spoken[j]))
      throw Error('Script mismatch at '+label);
    for(let j=0;j<words.length;j++){
      const start=words[j].s;
      if(!Number.isFinite(start)||start<a.at||start>a.end||j&&start<words[j-1].s)
        throw Error('Check word starts at '+label);
    }
    const sizes=s.groups;
    if(sizes!=null&&(!Array.isArray(sizes)||sizes.some(n=>!Number.isInteger(n)||n<1||n>3)||
       sizes.reduce((n,k)=>n+k,0)!==words.length))throw Error('Check caption groups at '+label);
    if(s.caption===false||!words.length){cues.push({at:a.at,text:''});return}
    for(let j=0,k=0;j<words.length;k++){
      const at=words[j].s,remaining=words.length-j;
      let n=sizes?.[k];
      if(n===undefined){
        n=Math.min(remaining,remaining===3&&a.end-at<1.09?3:2);
        while(n>1&&words[j+n-1].s-at>=.94)n--;
      }
      const text=spoken.slice(j,j+n).join(' ').replace(/[.,;:!?]$/,'');
      cues.push({at,text});j+=n;
    }
  });
  return seconds=>{
    let lo=0,hi=cues.length;
    while(lo<hi){
      const mid=(lo+hi)>>1;
      if(cues[mid].at<=seconds)lo=mid+1;else hi=mid;
    }
    const cue=cues[lo-1];
    return cue&&(maxHold===null||seconds-cue.at<maxHold)?cue.text:'';
  };
}

export function createClock(story,clock){
  const shots=story?.shots;
  if(!Array.isArray(shots)||!shots.length)throw Error('Add at least one shot');
  const plan=clock?.shots??shots;
  const {spans,gates}=timings(shots,plan);
  const duration=clock?.duration??plan.at(-1).end;
  if(duration!==plan.at(-1).end)throw Error('Clock duration must end with the last shot');
  const caption=captions(story,plan);
  function sample(input){
    const seconds=Math.max(0,Math.min(duration,Number(input)||0));
    const b=spans.find(row=>seconds<row.end)??spans.at(-1);
    const h=b.end-b.at,p=(seconds-b.at)/h,v=b.rate;
    const t=b.path?b.origin+(b.finish-b.origin)*(seconds-b.at)/h:
      b.origin+h*(v*p+p*(1-p)*((1-p)*(b.left-v)-p*(b.right-v)));
    let index=b.from;
    while(index<b.to&&t>=shots[index].end)index++;
    const shot=shots[index];
    return {
      shot,index,seconds,t,u:unit((t-shot.at)/(shot.end-shot.at)),text:caption(seconds),
      previous:shots[index-1],next:shots[index+1],...gates[index]
    };
  }
  return {duration,sample};
}

