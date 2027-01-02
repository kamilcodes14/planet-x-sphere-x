// All experiment coordinates are independent of the renderer and the observatory clock.
function flight(radius,speed){
 const mu=398600.435507,dt=4,points=[];
 let x=radius,y=0,vx=0,vy=speed,r=x;
 for(let i=0;i<=2700;i++){
  if(r<=6371){
   const prev=points.at(-1),f=(prev[3]-6371)/(prev[3]-r);
   const angle=Math.atan2(prev[1],prev[0])+f*Math.atan2(prev[0]*y-prev[1]*x,prev[0]*x+prev[1]*y);
   points.push([6371*Math.cos(angle),6371*Math.sin(angle),prev[2]+f*(i*dt-prev[2]),6371,Math.sqrt(speed**2+2*mu*(1/6371-1/radius))]);break
  }
  if(i%5===0)points.push([x,y,i*dt,r,Math.hypot(vx,vy)]);
  let a=-mu*dt/(2*r**3);
  vx+=a*x;vy+=a*y;x+=dt*vx;y+=dt*vy;
  r=Math.hypot(x,y);a=-mu*dt/(2*r**3);vx+=a*x;vy+=a*y
 }
 return {points,circular:Math.sqrt(mu/radius),escape:Math.sqrt(2*mu/radius)}
}
// NASA Apollo 11 Mission Commentary, ground elapsed time (hours, minutes), reported Earth range in nautical miles.
const apollo=[[3,0,1245],[3,46,9002],[4,34,15895],[5,31,22971],[6,52,31565],[8,8,38812],[14,25,67819],[23,22,99308],[26,27,108594],[29,40,117682],[49,52,164558],[53,20,171293],[54,6,172748],[59,9,182000]].map(([h,m,r])=>[h*60+m,r*1.852]);
const lab=document.createElement('dialog');
lab.id='pxStudio';lab.setAttribute('aria-label','Explore Planet X');
lab.innerHTML=`<header><span>PLANET X &nbsp; / &nbsp; EXPLORE</span><button aria-label="Close explorer" id="exClose">×</button></header>
<nav aria-label="Explore features"></nav>
<main><h2></h2><div id="exControls"></div><canvas width="1280" height="540" id="exPlot" aria-label="Experiment animation"></canvas>
<div id="exPlayback"><button id="exPlay">Pause</button><input type="range" min="0" max="1000" value="0" aria-label="Replay position" id="exScrub"><button id="exReset" aria-label="Restart">↺</button></div>
<div id="exStats"></div><div id="exNote"></div><section id="exList"></section></main>`;
document.body.append(lab);
const nav=lab.querySelector('nav'),heading=lab.querySelector('h2'),plot=ui('exPlot'),ctx=plot.getContext('2d'),bar=ui('exControls'),stats=ui('exStats'),note=ui('exNote'),out=ui('exList'),slider=ui('exScrub'),play=ui('exPlay'),blue='#80e6ff',gold='#ffce79',muted='#a0b5cd';
const number=n=>Math.round(n).toLocaleString('en-US');
let tab=0,playing=false,progress=0,paint,duration,frame,previous;
function node(parent,tag,text){
 const n=document.createElement(tag);n.textContent=text;parent.append(n);return n
}
function button(parent,label,click){const b=node(parent,'button',label);b.onclick=click;return b}
function link(parent,label,url){const a=node(parent,'a',label+' ›');a.href=url;a.target='_blank';a.rel='noopener noreferrer'}
function menu(label,pairs,initial,fn){
 const s=node(bar,'select','');s.setAttribute('aria-label',label);
 for(const [k,n] of pairs)s.add(new Option(n,k));
 s.value=initial;s.onchange=()=>fn(s.value);return s
}
function line(points,color,width=1){
 ctx.beginPath();for(const p of points)ctx.lineTo(p[0],p[1]);ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke()
}
function dotAt(x,y,r,color){
 ctx.save();ctx.shadowColor=color;ctx.shadowBlur=16;ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fill();ctx.restore()
}
function caption(x,y,text,color=muted,align='left'){
 ctx.font='14px system-ui';ctx.fillStyle=color;ctx.textAlign=align;ctx.fillText(text,x,y)
}
function draw(){
 ctx.setTransform(2,0,0,2,0,0);ctx.clearRect(0,0,640,270);
 for(let i=1;i<110;i++){ctx.fillStyle='rgba(194,220,255,'+(.12+(i%5)*.07)+')';ctx.fillRect((i*i*73)%637,(i*113)%267,1,1)}
 paint(progress);slider.value=Math.round(progress*1000);play.textContent=playing?'Pause':progress===1?'Replay':'Play'
}
function tick(now){
 if(!lab.open||!playing)return;
 progress=Math.min(1,progress+Math.max(0,Math.min(.15,(now-previous)/1000))/duration);previous=now;
 if(progress>=1)playing=false;
 draw();if(playing)frame=requestAnimationFrame(tick)
}
function start(run){
 cancelAnimationFrame(frame);playing=run;previous=performance.now();draw();
 if(run)frame=requestAnimationFrame(tick)
}
function animate(seconds,fn){
 duration=seconds;paint=fn;progress=0;
 start(!matchMedia('(prefers-reduced-motion: reduce)').matches)
}
play.onclick=()=>{if(progress===1)progress=0;start(!playing)};
slider.oninput=()=>{progress=Number(slider.value)/1000;start(false)};
ui('exReset').onclick=()=>{progress=0;start(false)};
function photon(){
 const targets=['mercury','venus','earth','mars','jupiter','saturn','uranus','neptune','pluto','voyager1'].filter(k=>positions[k]);
 const target=menu('Light destination',targets.map(k=>[k,'Sun → '+catalogue[k].n]),targets.includes(selected)?selected:'earth',run);
 const rateMenu=menu('Playback speed',[['fit','Fit to 12 s'],['1','Real time'],['60','60×'],['600','600×']], 'fit',run);
 function run(){
  const k=target.value,km=positions[k]?.length()*auKm,seconds=km/299792.458,to=catalogue[k].n;
  if(!km){cancelAnimationFrame(frame);playing=false;stats.textContent='Position unavailable. Choose another target.';ctx.clearRect(0,0,640,270);paint=()=>{};return}
  const speed=rateMenu.value==='fit'?seconds/12:+rateMenu.value;
  note.textContent='Frozen geometry at '+new Date(sim).toISOString().slice(0,19).replace('T',' ')+' UTC. Centre-to-centre vacuum travel at 299,792.458 km/s. Sizes exaggerated. ';
  link(note,'Distance source',jplURL);
  animate(seconds/speed,p=>{
   const x=50+540*p;
   caption(24,29,'LIGHT TRAVEL    /    '+speed.toFixed(1)+'×');
   line([[50,135],[590,135]],'#334359',2);
   for(let i=1;i<=9;i++)line([[50+54*i,130],[50+54*i,140]],'#56687d');
   line([[50,135],[x,135]],gold,2.5);
   dotAt(50,135,23,gold);dotAt(590,135,10,blue);dotAt(x,135,5,'#fff');
   caption(50,185,'Sun',gold,'center');caption(590,185,to,blue,'center');
   caption(320,86,number(km*p)+' km travelled','#f3f7ff','center');
   caption(320,240,p===1?'Arrival':(seconds*(1-p)).toFixed(1)+' s remaining',muted,'center');
   stats.textContent=number(km)+' km  ·  '+(seconds/60).toFixed(2)+' light-minutes  ·  '+seconds.toFixed(1)+' s'
  })
 }
 run()
}
function gravity(){
 const alt=menu('Launch altitude',[[629,'629 km altitude'],[2000,'2,000 km altitude'],[6000,'6,000 km altitude']],629,run);
 const speed=node(bar,'input','');Object.assign(speed,{type:'range',min:3,max:13,step:.01,value:7.55});speed.setAttribute('aria-label','Tangential speed in kilometres per second');speed.oninput=run;
 const label=node(bar,'b','');
 button(bar,'Circular',()=>{speed.value=Math.sqrt(398600.435507/(6371+Number(alt.value)));run()});
 function run(){
  const r=6371+Number(alt.value),v=Number(speed.value),{points,circular,escape}=flight(r,v),last=points.at(-1);
  const scale=115/Math.max(...points.map(p=>p[3])),xy=p=>[320+scale*p[0],135-scale*p[1]];
  const path=points.map(xy);
  label.textContent=v.toFixed(2)+' km/s';
  note.textContent='Isolated Earth and massless probe. Tangential launch, spherical Earth, no drag or other bodies. Four-second integration steps, up to three hours. View fits each path. ';
  link(note,'JPL constants','https://ssd.jpl.nasa.gov/astro_par.html');
  animate(16,p=>{
   const i=Math.round((points.length-1)*p),q=points[i];
   line(path,'#445974',1.3);line(path.slice(0,i+1),blue,2);
   dotAt(320,135,6371*scale,'#266493');dotAt(...path[i],4,gold);
   caption(16,26,last[3]<=6371?'Surface impact':v>=escape?'Escape trajectory':Math.abs(v-circular)<.006?'Near circular':'Bound orbit',gold);
   caption(16,250,'T + '+(q[2]/60).toFixed(1)+' min');caption(624,250,number(Math.max(0,q[3]-6371))+' km altitude',blue,'right');
   stats.textContent='Speed '+q[4].toFixed(2)+' km/s  ·  Circular '+circular.toFixed(2)+'  ·  Escape '+escape.toFixed(2)+' km/s at launch'
  })
 }
 run()
}
function replay(){
 const choice=menu('Replay mission',[...Object.keys(replayTracks),'Apollo 11'].map(k=>[k,k]),'Voyager 1',run);
 function run(){
  const name=choice.value,t=replayTracks[name];
  if(!t){
   note.textContent='Apollo 11 outbound flight, July 1969. Range reported by Apollo Control, converted from nautical miles. Dots mark observations. The line interpolates range only. ';
   link(note,'NASA commentary','https://www.nasa.gov/wp-content/uploads/2026/01/as11-pao.pdf');
   const xy=([m,r])=>[50+540*(m-180)/(apollo.at(-1)[0]-180),226-r/1800];
   animate(20,p=>{
    const m=180+(apollo.at(-1)[0]-180)*p,i=Math.max(1,apollo.findIndex(q=>q[0]>=m)),a=apollo[i-1],b=apollo[i],range=a[1]+(m-a[0])/(b[0]-a[0])*(b[1]-a[1]);
    line([[50,28],[50,226],[590,226]],'#344459');line(apollo.map(xy),blue,2);
    for(const q of apollo)dotAt(...xy(q),2,blue);dotAt(...xy([m,range]),5,gold);
    caption(17,20,'Earth range · km');caption(50,251,'3 h');caption(590,251,'59 h 09 min',muted,'right');
    stats.textContent='T + '+Math.floor(m/60)+' h '+Math.floor(m%60)+' min  ·  ≈ '+number(range)+' km from Earth'
   });return
  }
  note.textContent='Sun-centred ecliptic projection, J2000. Archive samples every '+t.step+' days, joined by straight segments. Range uses all three coordinates. ';
  link(note,'JPL Horizons '+t.id,jplURL);
  const scale=116/Math.max(...t.v.map(p=>Math.hypot(p[0],p[1]))),xy=q=>[320+q[0]*scale,135-q[1]*scale],path=t.v.map(xy);
  animate(24,p=>{
   const f=p*(path.length-1),i=Math.max(0,Math.min(Math.floor(f),path.length-2)),q=t.v[i].map((x,j)=>x+(t.v[i+1][j]-x)*(f-i)),point=xy(q);
   line(path,'#44536c',1.5);line([...path.slice(0,i+1),point],blue,2);dotAt(320,135,5,gold);dotAt(...point,4,'#fff');
   caption(18,26,name,blue);caption(18,250,t.start);caption(622,250,new Date(Date.parse(t.start)+(path.length-1)*t.step*day).toISOString().slice(0,10),muted,'right');
   stats.textContent=new Date(Date.parse(t.start)+f*t.step*day).toISOString().slice(0,10)+' TDB  ·  '+Math.hypot(...q).toFixed(3)+' AU from Sun'
  })
 }
 run()
}
function timeline(){
 const records=discoveryEvents(),q=node(bar,'input','');
 q.placeholder='Search name or year';q.type='search';q.setAttribute('aria-label','Search timeline');
 const group=menu('Object family',[['','All families'],...[...new Set(records.map(x=>x.group))].map(g=>[g,g])],'',render);
 q.oninput=render;
 note.textContent='Discovery, early observation or launch year. Choose a record to visit it. ';
 link(note,'JPL discovery records','https://ssd.jpl.nasa.gov/discovery.html');
 function render(){
  const rows=records.filter(r=>(!group.value||group.value===r.group)&&(r.name+' '+r.year).toLowerCase().includes(q.value.trim().toLowerCase()));
  stats.textContent=rows.length+' / '+records.length+' objects';out.replaceChildren();
  for(const r of rows){
   const row=button(out,'',()=>{lab.close();focus(r.key,true)});
   node(row,'small',r.year===Infinity?'Undated':r.year||'Ancient');const box=node(row,'span','');node(box,'b',r.name);node(box,'span',r.note)
  }
 }
 render()
}
function researchDesk(){
 const targets=Array.from(document.querySelectorAll('.si'),b=>[b.dataset.body,b.querySelector('.nm').textContent]);
 const picker=menu('Research object',targets,selected,show);
 let revision=0;
 function show(){
  revision++;out.replaceChildren();bar.querySelectorAll('button').forEach(b=>b.remove());
  const t=window.pxTarget(picker.value);
  stats.textContent=t.name+' · Suggested research question';
  const d=t.d;
  const prompts=[window.pxQuestion(t)];
  if(d?.er){
   prompts.push('How sensitive is the inferred orbit of '+t.name+' to assumptions about eccentricity? Compare fits with a free eccentricity and a circular reference model using the same observations.');
   prompts.push(d.method==='Transit'?'Could unocculted starspots bias the radius estimate for '+t.name+'? Compare transit depths across multiple wavelengths.':'Could stellar rotation mimic the signal of '+t.name+'? Check the velocity periodogram against independent activity indicators.')
  }else if(d?.sky){
   prompts.push('Which distance estimates for '+t.name+' agree within their reported uncertainties? Compare the calibration and assumptions of two independent studies.')
  }else if(d){
   prompts.push('Which observations best constrain the motion of '+t.name+'? Compare the positional residuals of two independently dated data sets in the same reference frame.');
   prompts.push('How much does light travel time shift the apparent position of '+t.name+' as seen from '+(t.key==='earth'?'Mars':'Earth')+'? Compare geometric and light-time-corrected ephemerides.')
  }else prompts.push('What observations could distinguish a proposed explanation for '+t.name+' from alternatives? Separate direct evidence from inference.');
  let j=0;note.textContent=prompts[0];
  button(bar,'Next question',()=>{j=(j+1)%prompts.length;note.textContent=prompts[j]});
  button(bar,'Find papers',async()=>{
   const n=++revision;
   out.replaceChildren();node(out,'p','Checking SpaceMind and Crossref…');
   try{
    const {hits,warnings}=await window.pxLiterature(t,t.name);
    if(n!==revision||!lab.open||tab!==3)return;
    out.replaceChildren();node(out,'p',hits.length?'Reading list · '+hits.length+' records. Check each paper before drawing conclusions.':'No matching papers verified for this object.');
    for(const h of hits)link(out,h.source_file,h.url);
    if(warnings.length)node(out,'p',warnings.join(' '))
   }catch{if(n===revision&&tab===3)out.textContent='Paper lookup unavailable. Retry or open the catalogue record.'}
  });
  button(bar,'Ask SpaceMind',()=>{lab.close();focus(t.key);details.hidden=true;ui('pxMore').textContent='Data ▾';
   window.dispatchEvent(new CustomEvent('planetx:body-selected',{detail:{name:t.name,action:'gap',prompt:prompts[j]}}))});
  link(bar,'Catalogue',t.source)
 }
 show()
}
const modes=[['Photon journey',photon],['Gravity experiment',gravity],['Mission replay',replay],['SpaceMind',researchDesk],['Discovery timeline',timeline]];
function changeMode(i){
 if(i===1&&ui('gravityLaunch')){lab.close();gravityTrip.start();return}
 if(i===0&&ui('lightLaunch')){lab.close();lightTrip.start();return}
 tab=i;cancelAnimationFrame(frame);playing=false;
 Array.from(nav.children).forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
 heading.textContent=modes[i][0];bar.replaceChildren();out.replaceChildren();note.replaceChildren();stats.replaceChildren();
 plot.hidden=ui('exPlayback').hidden=i>2;
 lab.querySelector('main').scrollTop=0;modes[i][1]()
}
modes.forEach(([label],i)=>button(nav,label,()=>changeMode(i)));
ui('pxExplore').onclick=()=>{lab.showModal();changeMode(ui('lightLaunch')&&tab<2?2:tab)};
ui('exClose').onclick=()=>lab.close();
lab.onclose=()=>{playing=false;cancelAnimationFrame(frame)};
