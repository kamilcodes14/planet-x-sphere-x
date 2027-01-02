// Browser speech is optional and always starts from a user gesture.
// No audio is stored in the mission archive or submitted to SpaceMind.
function makeCopilot({get,save,toast}){
 const speech=window.speechSynthesis,voiceAvailable=!!(speech&&window.SpeechSynthesisUtterance);
 const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;
 let enabled=voiceAvailable&&get('px-flight-speech')===true,listening=null,cancelCapture=null,utterance=null;
 function stop(){
  cancelCapture?.();
  if(utterance){utterance=null;speech.cancel()}
 }
 function say(text){
  if(!voiceAvailable||listening||document.hidden||!text)return;
  stop();
  const msg=new SpeechSynthesisUtterance(text.replace(/\[\d+\]/g,'').replace(/m\/s²/g,'metres per second squared').replace(/m\/s/g,'metres per second').replace(/·/g,', '));
  utterance=msg;msg.lang='en-US';msg.rate=1.02;
  msg.onend=()=>{if(msg===utterance)utterance=null};
  msg.onerror=e=>{
   if(msg!==utterance)return;
   utterance=null;
   if(!['interrupted','canceled'].includes(e.error))toast('No speaking voice available. Text guidance is still active.');
  };
  speech.speak(msg)
 }
 const callout=text=>{if(enabled)say(text)};
 function controls(node,body,input,ask,pending){
  const bar=node('div',null,'radioTools',body),status=node('div','','radioStatus',body);
  status.setAttribute('role','status');
  if(Recognition&&!pending){
   const mic=node('button','Ask by voice','',bar);
   mic.setAttribute('aria-pressed','false');
   mic.onclick=()=>{
    if(listening){stop();return}
    stop();
    let capture;
    try{capture=new Recognition()}catch{status.textContent='Voice input unavailable. You can type a question.';return}
    capture.lang='en-US';capture.interimResults=true;capture.continuous=false;
    const finish=message=>{
     if(listening!==capture)return;
     listening=cancelCapture=null;status.textContent=message;mic.textContent='Ask by voice';mic.setAttribute('aria-pressed','false')
    };
    capture.onerror=e=>finish(e.error==='not-allowed'?'Microphone blocked. You can type a question.':'Voice input unavailable. Try again or type a question.');
    capture.onend=()=>finish('Microphone off');
    capture.onresult=e=>{
     if(capture!==listening||!mic.isConnected)return;
     const result=e.results[e.resultIndex],text=result[0].transcript.trim().slice(0,500);
     input.value=text;
     if(result.isFinal&&text){finish('');capture.stop();ask(text,true)}
    };
    listening=capture;
    cancelCapture=()=>{finish('Microphone off');capture.abort()};
    try{
     capture.start();mic.textContent='Stop listening';mic.setAttribute('aria-pressed','true');
     status.textContent='Listening for one question…'
    }catch{finish('Voice input is unavailable in this browser.')}
   };
   status.textContent='Your browser may use an online speech service. A spoken question is sent when you finish speaking.';
  }else if(!Recognition)status.textContent='Voice input is unavailable in this browser. You can type a question.';
  if(voiceAvailable){
   const toggle=node('button','','',bar);
   function render(){toggle.textContent=enabled?'Guidance on':'Speak guidance';toggle.setAttribute('aria-pressed',String(enabled))}
   toggle.onclick=()=>{
    enabled=!enabled;save('px-flight-speech',enabled);render();
    if(enabled)callout('Flight guidance on. I’ll announce key events and read my replies.');else stop()
   };
   render();
   const mute=node('button','Stop audio','',bar);mute.onclick=stop;
  }
 }
 function recall(){
  const log=get('px-kestrel-log-1');
  const records=Object.values(log?.cargo||{}).filter(x=>x?.name&&x.site);
  if(!records.length)return 'No surveys recorded yet. Collect a sample at a base or run a station instrument. Kestrel will remember the results on this browser.';
  return 'You have survey records from '+records.length+(records.length===1?' site. ':' sites. ')+records.slice(-3).reverse().map(v=>v.name+' · '+v.site+'. '+(v[v.latest]||v.lab||v.sample||v.probe||v.scan||'Observation saved.')).join(' ')+' Open the mission archive for all records.';
 }
 // The full viewer supplies the same hands-free controls as the observatory.
 // Retain one-question speech support when the optional module is unavailable.
 if(window.CompanionVoice){
  let submit,entry;
  const shared=new window.CompanionVoice({
   onTranscript:text=>{if(entry?.isConnected&&!entry.disabled)entry.value=text.slice(0,500)},
   onQuestion:text=>submit?.(text.trim().slice(0,500),true)
  });
  return {stop:()=>shared.stop(),say:text=>shared.say(text),callout:text=>shared.callout(text),
   controls(node,body,input,ask){
    submit=ask;entry=input;
    shared.mount(node('div',null,'voiceConsole',body))
   },get lang(){return shared.lang},voiceAvailable,recall}
 }
 addEventListener('pagehide',stop);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
 return {stop,say,callout,controls,recall,voiceAvailable}
}
function explainFieldView({camera,spots,w,mode,orb,indoors,storm,driving,site,view,crew,profile,earthAltitude}){
 if(view)return {answer:view};
 if(mode)return {answer:w.station+'. '+profile.map(([key,value])=>key+' '+value).join(', ')+'. '+w.scan};
 if(earthAltitude!=null)return {answer:'The telescope is aimed toward Earth, '+earthAltitude.toFixed(1)+'° above the local level horizon in this scene. Nearby terrain can block the line of sight.'};
 if(crew)return {answer:'You are facing the '+['','flight commander','science officer','habitat engineer'][crew]+'. Select a crew member for a briefing'+(!orb&&!indoors?' or to ask them to accompany you.':'.')};
 // Match visible landmarks to the reticle using camera-space angles.
 let best=.135/(camera.zoom||1),target;
 for(const spot of Object.values(spots)){
  if(spot.hidden||driving&&spot.k==='rover')continue;
  const v=spot.p.clone().applyMatrix4(camera.matrixWorldInverse);
  if(v.z>=0)continue;
  const delta=Math.hypot(v.x,v.y)/-v.z;
  if(delta<best){best=delta;target=spot}
 }
 const notes={
  lander:'This is Kestrel, your return vehicle. Enter via the rear ramp to reach the flight deck.',
  airlock:'The two doors let the crew transfer between a pressurized space and the outside environment.',
  hatch:'This hatch closes the pressure boundary. Suit up before opening the outer door.',
  rover:'The rover carries the crew across uneven ground. It leaves tracks where its wheels meet the surface.',
  power:'Solar cells turn sunlight into electrical power. Dust and low illumination reduce their output.',
  oxygen:'This station maintains a breathable atmosphere inside the habitat.',
  greenhouse:'Plants use light, water and carbon dioxide to make sugars and release oxygen.',
  vault:'Shielding covers the extraction equipment. Heating a core can release water vapour for collection in a cold trap.',
  scan:'A spectrometer separates incoming light by wavelength. Features in the spectrum can constrain composition.',
  antenna:'The relay sends results back to Earth. The travel time of a radio signal varies with distance.',
  sample:w.brief,probe:w.brief,station:'This instrument package logs local surface conditions.',lab:'The laboratory tests the material collected during the survey.'
 };
 if(target)return {answer:target.label+' · '+Math.round(target.d)+' m. '+(notes[target.k]||'Use Navigate to reach this station and see the available controls.'),move:target.k};
 if(orb)return {answer:'You are '+(indoors?'on the observation deck':'outside the station')+' near '+w.name+'. '+w.brief};
 if(indoors)return {answer:'Inside '+w.zone+', pressure and temperature are controlled for the crew. Point toward a lab, life-support station or hatch to identify it.'};
 return {answer:(driving?'Rover view. ':'')+site.name+' on '+w.name+'. '+(storm?'Suspended dust scatters sunlight and reduces visibility. ':'')+(site.description||w.brief)}
}

// Only a user-initiated click may start a suggested visit or set a waypoint.
function fieldDestination(text,worlds,sites){
 const q=text.trim().toLowerCase();
 // Questions about mission feasibility must still reach scientific research.
 if(!/^(?:(?:please|can you|could you) )?(?:visit|go to|take me|travel|fly to|explore|land (?:on|at|near))\b|\b(?:jao|chalo)\b|चलो|ले जाओ|जाना है/.test(q))return;
 const match=(word)=>(' '+q.replace(/[?!,।]/g,' ')+' ').includes(' '+word.toLowerCase()+' ');
 for(const [k,[name]] of Object.entries(sites)){
  if(match(name))return {key:k==='shackleton'?'moon':'mars',site:k==='shackleton'?null:k,name}
 }
 const aliases={moon:['चांद','चाँद','चंद्रमा','chand','chaand'],mars:['मंगल','मंगल ग्रह','mangal'],earth:['पृथ्वी','धरती','dharti'],venus:['शुक्र'],jupiter:['बृहस्पति'],saturn:['शनि'],sun:['सूर्य','सूरज'],blackhole:['black hole']};
 for(const [key,w] of Object.entries(worlds)){
  if([w.name,...(aliases[key]||[])].some(match))return {key,name:w.name}
 }
}
function fieldPromptKind(q){
 if(/what (am i|are we) (looking at|seeing)|what is (this|in front of me)\??$|explain (my|this) view|what.?s (this|in view)|यह क्या|ये क्या|क्या (दिख|देख)|(?:yeh?|yah) kya|kya (dikh|dekh)/i.test(q))return 'view';
 if(/review my discoveries|what (have i|did i|have we|did we) (find|discover|collect)|previous (samples|discoveries|surveys)|my (journal|discoveries)|मेरी खोज|क्या मिला|meri khoj|kya mila/i.test(q))return 'archive';
 if(/flight status|(?:my |check |how much )fuel|^fuel\b|telemetry|my instruments|my (speed|altitude)|landing gear|how (fast |high )?(am i|are we) (going|moving|descending)|brak(e|ing)|उड़ान|ईंधन|ब्रेक|गति|speed kya/i.test(q))return 'flight';
 if(/what (should i do|is) next|next (step|task|objective|mission)|what now|how (?:do i|to) (?:fly|land|dock|take off)|अगला|आगे क्या|अब क्या|(?:ab|aage) kya|agla/i.test(q))return 'next';
 if(/hazard|warning|am i safe|my suit|my (oxygen|power)|suit status|resources|how much oxygen|check status|खतरा|ख़तरा|ऑक्सीजन|khatra/i.test(q))return 'safety';
 if(/^(what is|how much is|what's) (the )?(local |surface )?gravity( here)?[?]?$|गुरुत्व|gravity kitn/i.test(q))return 'gravity';
}
function fieldWarning({storm,driving,mode,survival,state,orb,indoors,shield}){
 if(survival){
  if(state.oxygen<25&&!indoors)return {message:'Low oxygen. Return through the airlock to replenish your suit.',move:'airlock'};
  if(state.dose>80&&!indoors)return {message:'Exposure is high. Return to shelter through the airlock.',move:'airlock'};
  if(state.failure||state.charge<20)return orb?{message:'Service the exterior array. Check oxygen before going outside.',move:'repair'}:{message:'Check the distribution panel and restore power.',move:'power'};
  if(orb&&!shield)return {message:'Activate the radiation shield before deploying the probe.',move:'shield'};
 }
 if(storm&&!indoors)return {message:'Airborne dust limits visibility and sunlight. '+(driving?'Slow the rover.':'Stay close to shelter.')};
 if(mode)return {message:'Watch the remote feed. The run ends when the simulated link closes.'};
 return null
}
