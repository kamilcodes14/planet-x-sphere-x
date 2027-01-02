// Shared by the observatory and the embedded 3D flight. Position and target
// come from the renderer. No pixels, audio or personal notes go to research.
const mentor=(()=>{
 const read=(k,f)=>{try{return JSON.parse(localStorage.getItem(k))??f}catch{return f}};
 const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}};
 const bookKey='px-guide-journal-1',book=read(bookKey,{stars:[],notes:[]});
 const preferences=()=>({lang:read('sm-companion-language','en'),level:read('px-explanation','Everyday')});
 const phrases=(lang,en,hi,hinglish)=>lang==='hi'?hi:lang==='hinglish'?hinglish:en;
 const activity={
  moon:['Look for the contrast between impact craters and dark basalt plains. At the south pole, try the shadow survey.','mars'],
  mars:['Trace the ancient river delta at Jezero, then try the carbon dioxide electrolysis exercise.','moon'],
  jupiter:['Explore how pressure and temperature change during a simulated probe descent.','europa'],
  saturn:['Look for the Cassini Division between the A and B rings. Use 3D flight for a close look at simulated ice.','titan'],
  europa:['Compare Galileo’s magnetic measurements with a model of a salty ocean beneath the ice.','jupiter'],
  titan:['Try a rotorcraft survey under the dense nitrogen atmosphere.','saturn'],
  earth:['Compare Earth’s gravity with the Moon’s at different heights.','moon'],
  venus:['Follow an uncrewed probe into the thick atmosphere. The crew stays in orbit.','mars'],
  blackhole:['Explore how light bends near a compact mass. The image uses an idealized gravitational lens.','hip32349'],
  orion:['Look for the bright core in this nearby star-forming region, then compare it with the Crab supernova remnant.','crab'],
  andromeda:['Explore the tilted disc and compare its shape with the nearly face-on Whirlpool Galaxy.','whirlpool']
 };
 const features={
  mercury:'Impact scars cover much of Mercury. Long cliffs called scarps formed as the planet cooled and contracted.',
  moon:'Dark maria are basalt plains. Bright rays around some young craters are ejecta. A precise crater name requires a mapped location.',
  mars:'Iron oxides colour the dust. The large dark regions usually expose rock and sand. Jezero preserves an ancient delta.',
  earth:'The white layer represents clouds over continents and oceans. It is a texture, not current weather.',
  jupiter:'The bands trace atmospheric circulation. The Great Red Spot is an anticyclone in the southern hemisphere. Cloud patterns on the globe are illustrative.',
  saturn:'The broad rings consist mostly of water ice. The Cassini Division is the darker gap between the B and A rings.',
  europa:'Dark ridges and bands mark deformation of Europa’s icy shell. Evidence for the ocean beneath it is indirect.',
  titan:'An orange organic haze hides much of Titan’s surface in visible light. Radar and infrared observations reveal the terrain.',
  blackhole:'Sagittarius A* is a compact radio source at the Milky Way’s centre. The image simulates gravitational lensing.',
  venus:'The bright cloud layer contains droplets of sulfuric acid. Radar can reveal terrain hidden below it.',
  sun:'Solar granulation is caused by convection. The rendered surface does not show current solar activity.'
 };
 const agency={saturn:['ESA · Cassini–Huygens','https://www.esa.int/Science_Exploration/Space_Science/Cassini-Huygens'],
  titan:['ESA · Cassini–Huygens','https://www.esa.int/Science_Exploration/Space_Science/Cassini-Huygens'],
  jupiter:['ESA · Juice','https://www.esa.int/Science_Exploration/Space_Science/Juice'],
  europa:['ESA · Juice','https://www.esa.int/Science_Exploration/Space_Science/Juice'],
  mars:['NASA · Perseverance','https://science.nasa.gov/mission/mars-2020-perseverance/'],
  moon:['NASA · Moon facts','https://science.nasa.gov/moon/facts/']};
 function sources(t){
  const rows=agency[t.key]?[ref(...agency[t.key])]:[];
  if(['mercury','venus','earth','jupiter','saturn','uranus','neptune','mars','sun'].includes(t.key))rows.push(ref('NASA · '+t.name,'https://science.nasa.gov/'+t.key+'/facts/'));
  return unique(rows.concat(refs(t))).slice(0,5)
 }
 let flight=null;
 function current(){return flight||window.pxTarget()}
 function fieldView(t){
  if(t.key==='planetx')return 'This is a hypothetical planet. Its apparent size, orbit and position are invented.';
  if(t.ring)return 'A close view of Saturn’s A ring. The ice fragments and their motion are simulated in a co-orbiting frame.';
  if(t.d?.g==='Exoplanet')return 'This exoplanet is represented by an artist’s model. The appearance cannot establish surface conditions or habitability.';
  const cloud=['Galaxy','Nebula'].includes(t.d?.g);
  const text=features[t.key]||t.guide||t.summary||'Choose an object in Bodies to inspect it.';
  return text+(cloud?' The flight model estimates depth from a telescope image.':'')
 }
 function view(t,{lang,level}){
  const dist=t.d?.ly??(t.d?.sky?.[2]?Math.round(t.d.sky[2]*3.26156*10)/10:null);
  const size=t.d?.r?Math.round(t.d.r*2).toLocaleString('en-US')+' km':'';
  const category=t.key==='planetx'?'Hypothesis':t.d?.g==='Exoplanet'||t.flight?'Illustration':'Catalogue';
  const context=t.flight?t.flight:phrases(lang,'Observatory selection','चुनी हुई वस्तु','Selected object');
  let answer=context+' · '+t.name+'. '+fieldView(t);
  if(level==='Technical')answer+='\n'+[t.summary,t.method].filter(Boolean).join('\n');
  if(lang!=='en'){
   const facts=t.key==='planetx'?['यह एक काल्पनिक ग्रह है। इसके अस्तित्व की पुष्टि नहीं हुई है।','Ye hypothetical planet hai. Iski existence confirm nahi hui hai.']:
   t.ring?['शनि के A वलय के बर्फ़ीले टुकड़ों का सिमुलेशन है।','Ye Saturn ki A ring ke ice particles ka simulation hai.']:
   t.d?.g==='Exoplanet'?['यह एक कलात्मक मॉडल है। सतह के बारे में अभी निश्चित जानकारी नहीं है।','Ye artistic model hai. Surface ke baare mein confirmed data nahi hai.']:
   size?['लगभग '+size+' व्यास है।','Diameter lagbhag '+size+' hai.']:
   dist?['अनुमानित दूरी '+dist+' प्रकाश वर्ष है।','Approximate distance '+dist+' light years hai.']:
   ['यह वेधशाला का मॉडल है।','Ye observatory ka model hai.'];
   answer=t.name+' · '+phrases(lang,'',...facts)+' '+phrases(lang,'','दृश्य एक सिमुलेशन है।','View simulated hai.');
  }
  return {label:category+' · View guide',answer,citations:sources(t)}
 }
 function activityFor(t){
  const [task,sibling]=activity[t.key]||['Compare this target with a favourite, then check its catalogue sources.',t.d?.parent||'earth'];
  const fav=book.stars.find(k=>k!==t.key&&k!==sibling);
  const name=window.pxTarget(fav||sibling)?.name;
  return task+(name?' '+(fav?'From your favourites, compare with ':'Related target · ')+name+'.':'')
 }
 function comparison(t,q,lang){
  if(!/compare|\bvs\b|versus|तुलना|difference between/i.test(q)||/why|altitude|above|height|how does/i.test(q))return;
  const phrase=' '+clean(targetNames(q))+' ';
  const order=names.map(({b,n})=>[phrase.indexOf(' '+n+' '),b.dataset.body]).filter(([i])=>i>=0).sort((a,b)=>a[0]-b[0]);
  const keys=[...new Set(order.map(([,k])=>k))];
  if(keys.length===1&&keys[0]!==t.key)keys.unshift(t.key);
  if(keys.length!==2)return;
  const [a,b]=keys.map(k=>window.pxTarget(k));
  if(!a.d?.gm||!a.d?.r||!b.d?.gm||!b.d?.r)return;
  const escape=/escape|पलायन/i.test(q);
  if(!escape&&!/gravity|gravitational|गुरुत्व/i.test(q))return;
  const value=o=>Number((escape?Math.sqrt(2*o.d.gm/o.d.r):1000*o.d.gm/o.d.r**2).toPrecision(5));
  const unit=escape?' km/s':' m/s²';
  const result=[a,b].map(o=>o.name+' '+value(o)+unit).join(' · ');
  return {label:'Calculated · '+(escape?'Escape speed':'Gravity'),answer:result+'\n'+phrases(lang,
   'At each reference radius, ignoring rotation and atmosphere.','दोनों की संदर्भ त्रिज्या पर, घूर्णन और वायुमंडल को छोड़कर।','Dono ki reference radius par, rotation aur atmosphere ignore kiye hain.'),
   citations:unique([gmSource,reference(a),reference(b)]),comparison:{keys,metric:escape?'escape':'gravity'}}
 }
 function guideJob(job){
  const {t,q}=job,p=job.settings||preferences();
  if(job.action!=='chat'||job.pair)return;
  const pair=comparison(t,q,p.lang);if(pair)return pair;
  if(/what (?:am i|are we) (?:looking at|seeing|viewing)|explain (?:this|my) view|where am i|ये क्या है|यह क्या है|(?:ye|yeh) kya hai/i.test(q))return view(t,p);
  if(/what (?:should|can) (?:i|we) (?:do|explore|visit)|suggest (?:a |an )?(?:mission|destination|experiment)|what.s next|mission ideas?|agla mission|अगला मिशन/i.test(q)){
   return {label:'Optional mission · Simulation',answer:phrases(p.lang,activityFor(t),'तुलना में '+t.name+' और पृथ्वी के मान देखें या नीचे दिए गए विकल्प से यात्रा चुनें।','Compare mein '+t.name+' ko kisi aur object se compare karo. Visit karna optional hai.'),offer:t.key}
  }
  if(/^(?:please )?(?:go to|fly to|land on|visit|take me to|zoom to|focus(?: on)?|show me (?:the )?planet)\b|(?:par chalo|pe le chalo|चलो|ले चलो)/i.test(q)&&!job.field){
   if(!identify(q)&&!/^(?:visit|go to|fly to|land on) (?:here|this (?:planet|object)|it)[.?!]?$/i.test(q))return {answer:'Pick a destination from Bodies to see the available visits.',label:'Navigation'};
   const offer=window.pxOffer?.(t.key);
   return {answer:phrases(p.lang,'Choose the action below when you’re ready. Your view has not changed.','यात्रा के लिए नीचे का विकल्प चुनें।','Ready ho toh neeche ka option chuno.'),label:'Optional · '+t.name,offer:t.key,focusOnly:!offer}
  }
  if(t.d?.gm&&t.d?.r&&/gravity|गुरुत्व|gravity kitn/i.test(q)&&!job.pair&&!/why|compare|above|altitude|difference|orbit|change|versus/i.test(q)){
   const g=(1000*t.d.gm/t.d.r**2).toPrecision(4);
   const answer=phrases(p.lang,'At the reference radius, '+t.name+' has a gravitational acceleration of about '+g+' m/s². This spherical estimate ignores rotation.','औसत त्रिज्या पर '+t.name+' का अनुमानित गुरुत्वीय त्वरण '+g+' m/s² है। इसमें घूर्णन शामिल नहीं है।',t.name+' ki reference radius par gravity lagbhag '+g+' m/s² hai. Rotation ignore kiya hai.');
   if(p.lang!=='en'||p.level==='Everyday')return {answer,label:'Calculated · GM/r²',citations:sources(t)}
  }
 }
 return {preferences,read,save,book,bookKey,current,view,guideJob,sources,activityFor,
  snapshot:t=>flight=t,inFlight:()=>!!flight}
})();
