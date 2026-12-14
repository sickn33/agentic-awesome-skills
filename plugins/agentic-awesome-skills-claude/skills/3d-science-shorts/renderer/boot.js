// The camera runs in editorial time. Narration defines playback time.
(() => {
  'use strict';
  const shots=window.STORY.shots, clock=window.CLOCK, plan=clock?clock.shots:shots;
  if (!shots.length || plan.length!==shots.length) throw Error('Story and timing disagree');
  window.TOTAL=clock?clock.duration:shots[shots.length-1].end;
  // Bind the pose inside a line to the actual spoken word starts. The silent
  // example estimates them, reserving the requested final breath.
  const markers=shots.map((s,i)=>{
    const a=plan[i],n=s.voice.trim().split(/\s+/).length;
    const tail=i===shots.length-1?Math.min(s.end-s.at-.1,window.STORY.tail||0):0;
    const planned=s.end-s.at-tail,rate=(a.end-a.at)/(s.end-s.at);
    const marks=[];
    for(let k=0;k<n;k++){
      const time=a.words?.[k]?.s??(a.at+rate*planned*k/n);
      if(!k||time>marks.at(-1)[0])marks.push([time,s.at+planned*k/n]);
    }
    marks.push([a.end,s.end]);
    return marks;
  });
  const targets=window.STORY.highlights||[];
  window.eventTimes=Object.fromEntries(targets.map(([name,j,k])=>{
    const row=shots[j];
    return [name,row.at+(row.end-row.at-(j===shots.length-1?window.STORY.tail||0:0))*k/row.voice.trim().split(/\s+/).length];
  }));
  const captions=shots.map((s,i)=>{
    const a=plan[i],spoken=s.voice.trim().split(/\s+/);
    const words=a.words||spoken.map((w,j)=>({w,s:markers[i][j][0]}));
    const cues=[];
    if(s.caption===false)return cues;
    for(let k=0;k<words.length;){
      const start=k,at=words[k].s;
      let target=s.groups?.[cues.length]||2;
      if(!s.groups && words.length-k===3 && a.end-at<1.09)target=3;
      k++;
      while(k<words.length && k-start<Math.min(3,target) && words[k].s-at<.94)k++;
      cues.push({at,text:spoken.slice(start,k).join(' ').replace(/[.,;:!?]$/,'')});
    }
    return cues;
  });
  window.setT=seconds=>{
    const t=Math.max(0,Math.min(window.TOTAL,Number(seconds)||0));
    let i=plan.findIndex(row=>t<row.end);
    if(i===-1)i=plan.length-1;
    const s=shots[i],a=plan[i],phase=Math.max(0,Math.min(1,(t-a.at)/(a.end-a.at)));
    let caption='';
    for(const c of captions[i])if(t>=c.at && t-c.at<1.17)caption=c.text;
    const m=markers[i];
    let j=1;while(j<m.length-1 && t>m[j][0])j++;
    const [t0,p0]=m[j-1],[t1,p1]=m[j];
    const pose=p0+(p1-p0)*Math.max(0,Math.min(1,(t-t0)/Math.max(.0001,t1-t0)));
    window.drawFrame(pose,s,phase,caption);
  };
  window.setT(0);window.READY=true;
})();
