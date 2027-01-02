// Keep the original SpaceMind transcript, source cards and live data tools.
// The same panel can open above a flight. Context is frozen while asking.
const companion=(()=>{
 const {book,bookKey,read,save}=mentor;
 const el=(p,tag,text,cls)=>{
  const n=document.createElement(tag);
  if(text!=null)n.textContent=text;
  if(cls)n.className=cls;
  p?.append(n);return n
 };
 function button(p,label,action,cls='sm-chip'){
  const b=el(p,'button',label,cls);b.type='button';b.onclick=action;return b
 }
 function select(p,label,values,start){
  const s=el(p,'select');s.setAttribute('aria-label',label);
  for(const [k,v] of values){const o=el(s,'option',v);o.value=k}
  s.value=start;return s
 }
 const shell=el(null,'dialog',null,'sm-flight');
 document.body.append(shell);
 const toolbar=el(null,'div',null,'sm-context'),views=el(null,'div',null,'sm-views'),questions=el(null,'div',null,'sm-shortcuts');
 const audio=el(null,'div',null,'sm-audio');
 const data=panel.querySelector('.sm-data'),row=panel.querySelector('.sm-row');
 data.before(toolbar);log.before(views);row.before(questions,audio);
 btn.setAttribute('aria-label','SpaceMind');btn.title='SpaceMind';
 const level=select(toolbar,'Explanation level',[['Everyday','Everyday'],['Technical','Technical']],mentor.preferences().level);
 level.onchange=()=>save('px-explanation',level.value);
 const tabBar=el(null,'div',null,'sm-tabs');toolbar.after(tabBar);
 let section='Ask',activeTarget,flightFrame;
 const tabs=['Ask','Compare','Journal','Live data'].map(label=>button(tabBar,label,()=>switchTo(label)));
 const voice=new window.CompanionVoice({
  onQuestion:text=>new Promise(resolve=>{inp.value='';send(text,false,'',null,'chat',resolve)}),
  onTranscript:text=>{inp.value=text},
  onLanguage:()=>{if(panel.classList.contains('open'))prompts()}
 });
 voice.mount(audio);
 function prompts(){
  questions.replaceChildren();
  const lang=voice.lang;
  const labels=lang==='hi'?['यह क्या है?','अगला मिशन']:lang==='hinglish'?['Yeh kya hai?','Agla mission']:['What am I looking at?','Suggest a mission'];
  for(const text of labels)button(questions,text,()=>{chatTopic=null;send(text)});
 }
 function signature(t){
  activeTarget=t;
  toolbar.querySelectorAll('button,strong').forEach(n=>n.remove());
  const title=el(toolbar,'strong',t.name);title.title=t.name;toolbar.prepend(title);
  const marked=book.stars.includes(t.key);
  const star=button(toolbar,marked?'★':'☆',()=>{
   book.stars=marked?book.stars.filter(k=>k!==t.key):[t.key,...book.stars].slice(0,60);
   persist();signature(t);if(section==='Journal')journal();
  },'sm-star');
  star.setAttribute('aria-pressed',String(marked));star.title=marked?'Remove favourite':'Save favourite';star.setAttribute('aria-label',star.title);
  title.after(star);inp.placeholder='Ask about '+t.name+'…'
 }
 function switchTo(label){
  if(label!=='Ask')voice.stop();
  section=label;
  for(const tab of tabs)tab.setAttribute('aria-pressed',String(tab.textContent===label));
  for(const n of [log,row,questions,audio])n.hidden=label!=='Ask';
  data.hidden=label!=='Live data';
  if(!data.hidden){
   const menu=data.querySelector('.sm-data-menu');menu.hidden=false;
   const toggle=data.querySelector('.sm-data-toggle');toggle.setAttribute('aria-expanded','true');toggle.lastElementChild.textContent='−'
  }
  views.hidden=label==='Ask'||label==='Live data';views.replaceChildren();
  if(label==='Compare')compare();
  if(label==='Journal')journal();
 }
 data.addEventListener('click',e=>{if(e.target.closest('[data-space-query]'))switchTo('Ask')});
 function compare(){
  const t=activeTarget,targets=items().map(i=>window.pxTarget(i.dataset.body)).filter(a=>a.d);
  const metrics=[
   ['gravity','Gravity · m/s²',a=>a.d.gm&&a.d.r?1000*a.d.gm/a.d.r**2:null],
   ['escape','Escape speed · km/s',a=>a.d.gm&&a.d.r?Math.sqrt(2*a.d.gm/a.d.r):null],
   ['size','Radius · km',a=>a.d.r],['year','Orbital period · Earth days',a=>a.d.p],
   ['distance','Distance · light-years',a=>a.d.ly||a.d.sky?.[2]*3.26156]
  ];
  const has=(a,f)=>a.d&&f(a)>0;
  const grid=el(views,'div',null,'sm-pickers');
  const options=targets.map(a=>[a.key,a.name]);
  const left=select(grid,'First object',options,targets.some(a=>a.key===t.key&&metrics.some(m=>has(a,m[2])))?t.key:'earth');
  const right=el(grid,'select');right.setAttribute('aria-label','Second object');
  const metric=el(views,'select');metric.setAttribute('aria-label','Physical quantity');
  const control=el(views,'label',null,'sm-height'),alt=el(control,'input');
  alt.type='range';alt.min=0;alt.max=5;alt.step=.01;alt.value=0;
  const height=el(control,'span'),chart=el(views,'div',null,'sm-chart');
  const notes=el(views,'p'),sources=el(views,'div',null,'sm-ref');
  const current=s=>targets.find(a=>a.key===s.value);
  function update(){
   const m=metrics.find(r=>r[0]===metric.value);
   const a=current(left),b=current(right);sources.replaceChildren();chart.replaceChildren();
   metric.hidden=!m;control.hidden=!m||!['gravity','escape'].includes(m[0]);
   if(!a||!b||!m){notes.textContent='No comparable reference values. Select another object.';return}
   height.textContent='Altitude · '+Number(alt.value).toFixed(2)+' × each radius';
   const factor=m[0]==='gravity'?2:m[0]==='escape'?.5:0;
   const vals=[a,b].map(o=>m[2](o)/(1+Number(alt.value))**factor);
   for(const [i,o] of [a,b].entries()){
    const line=el(chart,'div',null,'sm-line');el(line,'span',o.name);
    el(line,'strong',Number(vals[i].toPrecision(5)).toLocaleString('en-US',{maximumSignificantDigits:5}));
    const bar=el(chart,'div',null,'sm-bar');el(bar,'i').style.width=100*vals[i]/Math.max(...vals)+'%';
   }
   notes.textContent=a.name+' is '+Number((vals[0]/vals[1]).toPrecision(4))+' × '+b.name+' for this quantity. '+
    (factor?(factor===2?'GM/r²':'√(2GM/r)')+' uses distance from the centre. Spherical estimate ignoring rotation, drag and local terrain. For giant planets the reference level is in the atmosphere.':m[0]==='distance'?'Approximate catalogue distances. For exoplanets the distance refers to the host star.':'Catalogue reference values. Orbital periods refer to each body’s parent.');
   for(const c of unique([...mentor.sources(a),...mentor.sources(b)]))linkNode(sources,c.url,c.source_file)
  }
  function second(){
   const m=metrics.find(r=>r[0]===metric.value),preferred=[right.value,...book.stars,'earth','moon'];
   right.replaceChildren();
   for(const a of targets)if(m&&a.key!==left.value&&has(a,m[2]))el(right,'option',a.name).value=a.key;
   right.value=preferred.find(k=>Array.from(right.options).some(o=>o.value===k))||right.value;
   update()
  }
  function first(){
   const a=current(left);metric.replaceChildren();
   for(const [k,label,f] of metrics)if(a&&has(a,f))el(metric,'option',label).value=k;
   second()
  }
  left.onchange=first;metric.onchange=second;right.onchange=update;alt.oninput=update;first()
 }
 function persist(){if(!save(bookKey,book))netState('Storage unavailable · changes last for this page only')}
 function journal(){
  views.replaceChildren();
  const text=el(views,'textarea');text.maxLength=600;text.placeholder='Note an observation about '+activeTarget.name;
  text.setAttribute('aria-label','Observation');
  button(views,'Save observation',()=>{
   if(!text.value.trim())return text.focus();
   note(activeTarget,text.value.trim());journal()
  });
  el(views,'p','Private to this browser and site. No journal notes are sent with research questions.');
  if(book.stars.length){
   el(views,'h3','Favourites');
   for(const k of book.stars){
    const b=items().find(b=>b.dataset.body===k);
    if(b)button(views,b.querySelector('.nm').textContent,()=>{
     toggle(false);
     if(document.getElementById('pxFlightRoom')?.open)window.pxReturnToBody(k);else b.click()
    })
   }
  }
  el(views,'h3','Saved observations · '+book.notes.length);
  for(const n of book.notes){
   const card=el(views,'article');el(card,'strong',n.name+' · '+new Date(n.time).toLocaleDateString());
   el(card,'p',n.text);for(const c of n.sources||[])linkNode(card,c.url,c.source_file);
   button(card,'Delete',()=>{book.notes=book.notes.filter(x=>x!==n);persist();journal()})
  }
  const records=Object.values(read('px-kestrel-log-1',{})?.cargo||{}).filter(x=>x?.name&&x.site);
  if(records.length){
   el(views,'h3','Kestrel · Simulated surveys');
   for(const rec of records.reverse()){const card=el(views,'article');el(card,'strong',rec.name+' · '+rec.site);el(card,'p',rec[rec.latest]||rec.lab||rec.sample||rec.scan||rec.probe||'Survey recorded')}
   el(views,'p','Manage these records in Kestrel’s mission archive.')
  }
  if(book.notes.length||book.stars.length)button(views,'Clear notes and favourites',e=>{
   const b=e.currentTarget;b.textContent='Confirm clear';b.onclick=()=>{book.notes=[];book.stars=[];persist();signature(activeTarget);journal()}
  })
 }
 function note(t,text,sources=[]){
  book.notes.unshift({name:t.name,text:text.slice(0,1200),time:Date.now(),sources:unique(sources).slice(0,4)});
  book.notes.length=Math.min(80,book.notes.length);persist()
 }
 function result(job,r){
  const {holder,t,reply}=job;
  if(r.offer){
   const offer=window.pxOffer?.(t.key);
   const item=items().find(b=>b.dataset.body===t.key);
   if(offer||item)button(holder,offer||'View '+t.name,()=>{
    toggle(false);
    if(offer)window.pxVisitBody(t.key);
    else if(document.getElementById('pxFlightRoom')?.open)window.pxReturnToBody(t.key);
    else item.click()
   })
  }
  if(r.comparison)button(holder,'Open comparison',()=>{
   switchTo('Compare');
   const [left,right,metric]=views.querySelectorAll('select');
   left.value=r.comparison.keys[0];left.onchange();
   metric.value=r.comparison.metric;metric.onchange();
   right.value=r.comparison.keys[1];right.onchange()
  });
  if(!r.retry&&!r.offer){
   button(holder,'Save to journal',e=>{note(t,r.answer,r.citations);e.currentTarget.textContent='Saved';e.currentTarget.disabled=true});
   if(voice.canSpeak)button(holder,'Listen',()=>voice.say(r.answer))
  }
  if(reply)reply(r.answer);
  else if(panel.classList.contains('open')&&section==='Ask'&&!voice.active)voice.callout(r.answer);
  log.scrollTop=log.scrollHeight
 }
 function togglePanel(open){
  if(open){
   signature(mentor.current());prompts();switchTo('Ask');
   if(matchMedia('(pointer:fine)').matches)inp.focus()
  }else{
   voice.stop();mentor.snapshot(null);chatTopic=null;
   if(shell.open){shell.close();btn.after(panel);flightFrame?.focus();flightFrame=null}
  }
 }
 shell.addEventListener('cancel',e=>{e.preventDefault();toggle(false)});
 panel.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();e.preventDefault();toggle(false)}});
 window.addEventListener('px:focus',()=>{
  chatTopic=null;
  if(panel.classList.contains('open')&&!mentor.inFlight()){signature(mentor.current());switchTo(section)}
 });
 window.addEventListener('px:depart',()=>toggle(false));
 window.addEventListener('px:flight-guide',e=>{
  const {key,facts,phase,ring}=e.detail;
  flightFrame=document.querySelector('#pxFlightRoom iframe.current');
  const t=['solar','milkyway'].includes(key)?{key,name:key==='solar'?'Solar System':'Milky Way',
    d:{g:key==='solar'?'System':'Galaxy',url:key==='solar'?'https://science.nasa.gov/solar-system/':'https://science.nasa.gov/universe/galaxies/'},summary:facts}:window.pxTarget(key);
  mentor.snapshot({...t,flight:phase,ring,guide:facts});
  shell.append(panel);shell.showModal();toggle(true)
 });
 return {toggle:togglePanel,result}
})();
