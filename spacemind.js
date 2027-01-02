// Preserve a snapshot of each request, including those queued during slow provider calls.
const pendingJobs=[],history=new Map(),fieldHistory=new Map(),library=new Map();
function rememberTurn(memory,t,q,r){
 if(!r.retry&&!r.offer){const past=memory.get(t.key)||[];memory.set(t.key,[...past,q.slice(0,100)+' → '+r.answer.slice(0,210)].slice(-2))}
}
const clean=s=>String(s||'').normalize('NFKD').toLowerCase().replace(/[‐‑–−]/g,'-').replace(/[^a-z0-9]+/g,' ').trim();
const word=(hay,needle)=>(' '+clean(hay)+' ').includes(' '+clean(needle)+' ');
const aliases={moon:['the moon','lunar','LCROSS'],sun:['solar'],mars:['martian'],jupiter:['jovian'],saturn:['saturnian'],earth:['terrestrial earth'],jwst:['jwst','james webb'],iss:['international space station','iss'],halley:['halley'],blackhole:['sgr a','sagittarius a star'],planetx:['planet nine','planet 9'],whirlpool:['m51','messier 51'],orion:['m42','messier 42'],andromeda:['m31','messier 31']};
const names=items().flatMap(b=>[b.querySelector('.nm').textContent,...(aliases[b.dataset.body]||[])].map(n=>({b,n:clean(n)}))).sort((a,b)=>b.n.length-a.n.length);
function targetNames(q){
 const translated=String(q).replace(/चन्द्रमा|चंद्रमा|चाँद|चांद|\bcha+nd\b/gi,' moon ')
 .replace(/मंगल|\bmangal\b/gi,' mars ').replace(/पृथ्वी|धरती|\b(?:dharti|prithvi)\b/gi,' earth ')
 .replace(/बृहस्पति/gi,' jupiter ').replace(/शनि|\bshani\b/gi,' saturn ').replace(/सूर्य|सूरज/gi,' sun ');
 return translated
}
function identify(q){
 q=targetNames(q);
 const matches=names.filter(x=>word(q,x.n));
 // If an instrument observed another named body, search that body first.
 const target=matches.find(x=>!['jwst','hubble','spherex'].includes(x.b.dataset.body));
 if(target&&['jwst','hubble','spherex'].includes(matches[0]?.b.dataset.body)&&
    /\b(on|around|at|observe|observed|observations of|study|detect|detected)\b/i.test(q))return target;
 return matches[0];
}
function scienceText(value){
 return String(value||'').replace(/\$_\{?2\}?\$/g,'₂').replace(/\$\^\{(12|13)\}\$/g,(_,n)=>n==='12'?'¹²':'¹³')
  .replace(/\$\s*(?:\\nu|u)_3\$/g,'ν₃');
}
const titleOf=c=>scienceText(c.title||c.source_file).replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#39;/g,"'");
const ref=(source_file,url)=>({source_file,url});
const europaInduction=ref('Kivelson et al. · Galileo Magnetometer Measurements: A Stronger Case for a Subsurface Ocean at Europa','https://doi.org/10.1126/science.289.5483.1340');
const europaFacts=ref('NASA · Europa facts','https://science.nasa.gov/jupiter/jupiter-moons/europa/europa-facts/');
const planetXSource=ref('NASA · Hypothetical Planet X','https://science.nasa.gov/solar-system/planet-x/');
const gmSource=ref('JPL · DE440 gravitational parameters','https://naif.jpl.nasa.gov/pub/naif/generic_kernels/pck/gm_de440.tpc');
const lcross=ref('Colaprete et al. · Detection of Water in the LCROSS Ejecta Plume','https://doi.org/10.1126/science.1186986');
const moxie=ref('Hoffman et al. · Mars Oxygen ISRU Experiment (MOXIE)','https://doi.org/10.1126/sciadv.abp8636');
const galileoProbe=ref('Young et al. · Galileo Probe observations of Jupiter’s atmosphere','https://doi.org/10.1126/science.272.5263.837');
const handpicked={
 exo39:[ref('Bonfils et al. · A temperate exo-Earth around a quiet M dwarf at 3.4 parsecs','https://arxiv.org/abs/1711.06177')],
 europa:[europaInduction,ref('Trumbo & Brown · The distribution of CO₂ on Europa indicates an internal source of carbon','https://doi.org/10.1126/science.adg4155')]
};
function reference(t){
 const d=t.d;
 if(t.key==='planetx')return planetXSource;
 if(t.key==='blackhole')return ref('GRAVITY Collaboration · Galactic Centre orbit fit',d.url);
 if(d?.distanceMethod)return ref(d.distanceMethod+' · '+t.name,d.url);
 if(d?.g==='Exoplanet')return ref('NASA Exoplanet Archive · '+t.name,t.source);
 if(d?.g==='Solar')return ref('JPL · Planetary physical parameters','https://ssd.jpl.nasa.gov/planets/phys_par.html');
 if(d?.g==='Mission')return ref('NASA JPL Horizons · '+t.name,t.source);
 if(d?.parent)return ref('JPL Horizons · '+t.name,t.source);
 if(d?.url)return ref((d.ly?'NASA · ':'Published distance · ')+t.name,t.source);
 if(d?.des)return ref('JPL Small-Body Database · '+t.name,t.source);
 return ref(d?.g==='Star'?'HYG stellar catalogue':'Observatory reference · '+t.name,t.source)
}
function refs(t){
 const a=[reference(t),...(handpicked[t.key]||[])];
 if(t.d?.parent&&t.d.g!=='Mission')a.push(ref('JPL · Satellite physical parameters','https://ssd.jpl.nasa.gov/sats/phys_par/'));
 if(t.d?.g==='Solar'||t.d?.parent)a.push(ref('JPL Horizons · geometric positions','https://ssd.jpl.nasa.gov/horizons/'));
 if(t.key==='spherex')a.push(ref('NASA · SPHEREx','https://science.nasa.gov/mission/spherex/'));
 if(t.key==='mars')a.push(ref('NASA · Mars facts','https://science.nasa.gov/mars/facts/'));
 if(t.key==='europa')a.push(europaFacts);
 if(t.d?.gm)a.push(gmSource);
 return a
}
function unique(rows){
 const urls=new Set(),titles=new Set(),out=[];
 for(const row of rows){
  const title=clean(titleOf(row)),url=(row.url||'').split(/[?#]/)[0].toLowerCase().replace(/\/$/,'');
  if(!title||!/^https?:\/\//.test(url)||urls.has(url)||titles.has(title))continue;
  urls.add(url);titles.add(title);out.push({...row,source_file:titleOf(row)})
 }
 return out
}
function relevant(c,t){
 if(/^https?:\/\/(?:[a-z0-9-]+\.)*(?:instagram|facebook|reddit|pinterest|tiktok|twitter|x)\.com(?:[\/:?#]|$)/i.test(c.url||''))return false;
 const title=titleOf(c),terms=[t.name,...(aliases[t.key]||[])];
 if(t.d?.g==='Exoplanet')terms.push(t.name.replace(/ (\w)$/,'$1'));
 if(!terms.some(n=>word(title,n)))return false;
 if(t.key==='europa'&&!/jupiter|ice|surface|ocean|water|moon|europa clipper|salts?|jwst|plume|galilean|chaos terrain|irradiat|habitability|europan|carbon dioxide|spectr|co2/i.test(title))return false;
 if(t.key==='mars'&&/marsupial|algorithm|regression splines|mars bar|marketing|software framework|colonial press|literary|fiction|astrology|mythology/i.test(title))return false;
 if(c.journal&&!/astro|planet|space|icarus|geophys|nature|science|cosmo|arxiv|earth|physic|heliophys|geol|remote sensing/i.test(c.journal))return false;
 return true
}
async function callService(path,body){
 await initialize();
 if(path==='research')body={...body,chat_id:chatId};
 const {data,error}=await client.functions.invoke(path,{body});
 if(error){
  let detail=error.message;
  try{detail=(await error.context.clone().json()).detail||detail}catch{}
  const e=new Error(detail);e.status=error.context?.status;
  if(e.status===401)ready=null;
  throw e
 }
 if(!data||data.error)throw Error('No usable response from '+path);
 return data
}
async function fetchJSON(path,timeout=11000){
 const r=await fetch(path,{signal:AbortSignal.timeout(timeout)});
 if(!r.ok)throw Error('Source unavailable');return r.json()
}
async function literature(t,query,arxiv=false){
 const key=t.key+'|'+clean(query)+'|'+arxiv;
 if(library.has(key))return library.get(key);
 const [sm,cr]=await Promise.allSettled([
  callService('paper-discovery',{kind:arxiv?'arxiv':'scholar',query:query.slice(0,100)}),
  t.d&&!arxiv?fetchJSON('/api/literature?body='+encodeURIComponent(t.key)):Promise.resolve({rows:[]})
 ]);
 const data=sm.value||{},papers=[...(data.papers||[]),...(cr.value?.rows||[])];
 const specific=clean(query).replace(clean(t.name),'').split(' ').filter(x=>x.length>2&&!['the','about','recent','latest','research','papers','and','for','arxiv','this','its'].includes(x));
 const topical=c=>!specific.length||specific.some(x=>word(titleOf(c),x));
 const hits=unique([...(handpicked[t.key]||[]),...papers.filter(c=>relevant(c,t))].filter(c=>topical(c)&&(!arxiv||/arxiv.org/.test(c.url||''))));
 const warnings=[];
 if(sm.status==='rejected')warnings.push('SpaceMind paper search unavailable. Showing only matching records from other available sources.');
 if(data.source==='imported_corpus')warnings.push('SpaceMind returned imported library matches. Crossref and curated references are checked separately.');else if(data.warnings?.length)warnings.push('SpaceMind reported limited coverage. Results may include library records.');
 if(cr.status==='rejected')warnings.push('Crossref unavailable.');
 const result={hits:hits.slice(0,7),warnings};
 if(hits.length&&sm.status==='fulfilled')library.set(key,result);
 return result
}
function guide(t,reason=''){
 const detail=t.summary.split('\n').filter(s=>!s.includes('J2000 XYZ')&&!/^[-0-9]/.test(s)).join('\n');
 return {answer:t.name+' · '+t.time+'\n'+detail,citations:refs(t),warnings:reason?[reason]:[],label:'Observatory data · '+t.method,retry:!!reason}
}
function questionFor(t){
 const d=t.d;
 if(t.key==='exo39')return 'How strongly does stellar activity affect the radial-velocity signal of Ross 128 b? Refit the HARPS velocities with and without activity indicators. Compare the inferred minimum mass and period on held-out seasons. The discovery observations constrain minimum mass, not surface conditions.';
 if(t.key==='europa')return 'Does the CO₂ distribution on Europa track geological terrain after correcting for viewing geometry? Compare spectra of chaos terrain and nearby ice at matched illumination. Spatial association alone cannot establish a transport mechanism.';
 if(t.key==='mars')return 'How much does atmospheric dust bias surface temperature estimates on Mars? Compare orbital thermal measurements against lander data at matching local times across clear and dusty seasons.';
 if(d?.g==='Exoplanet')return 'How stable is the reported '+d.p+'-day period of '+t.name+' across independent observing seasons? Fit each interval separately, check sampling aliases and compare with a stellar-activity model.';
 if(d?.g==='Mission')return 'How do predicted positions of '+t.name+' compare with later reconstructed trajectories? Check the same epoch and reference frame.';
 if(t.key==='sun')return 'How well does the sunspot number predict the monthly frequency of large solar flares? Compare activity cycles and test a separate cycle.';
 if(d?.parent||d?.el||d?.g==='Solar')return 'How well does the orbit model reproduce independent positions of '+t.name+'? Compare predictions with astrometric measurements at matching epochs and reference frames, then test whether residuals vary with orbital phase.';
 if(d?.g==='Star')return 'Do independent astrometric catalogues agree for '+t.name+'? Propagate positions to a common epoch and compare the residuals against the combined uncertainties.';
 return 'Which observations of '+t.name+' constrain the model most strongly? Compare independent data sets after accounting for their resolution and calibration differences.'
}
async function scientific(job){
 const {t,action,q}=job;
 const query=action==='papers'?q.replace(/^(?:find|show|search)(?: me)?(?: for)?(?: research| arxiv)? papers?(?: about| on| for)?\s*/i,'').trim():t.name;
 const {hits,warnings}=await literature(t,query||t.name,/arxiv/i.test(q));
 if(action==='papers')return {answer:hits.length?'Found '+hits.length+' distinct title matches for '+t.name+'.':'No matching papers verified for '+query+'. Try a different target or search phrase.',citations:hits,warnings,label:'Paper search · title filtered',retry:!hits.length};
 if(action==='gap'){
  const pre=hits.length?'Related literature found. Novelty still needs verification.':'No direct paper matches. This is a proposed test based on catalogue information only.';
  return {answer:t.name+' · Proposed research question\n\n'+(job.proposal||questionFor(t))+'\n\n'+pre,citations:unique([...(handpicked[t.key]||[]),reference(t),...hits]),warnings,label:'Research gaps · proposed test'}
 }
 const e=guide(t);
 const note=t.d?.g==='Mission'?'JPL states may include predictions. The display exaggerates size and compresses distance.':t.d?.g==='Exoplanet'?'The host direction is catalogued. Orbital phase and orientation are model estimates. A catalogue radius may come from a mass–radius relation.':t.d?.parent||t.d?.g==='Solar'?'The orbit and distance are calculated for the selected time. Surface gravity assumes a spherical body.':'The on-screen model is illustrative. Check the catalogue before interpreting its physical properties.';
 const observed={mars:'NASA describes geological evidence for water on ancient Mars. Those features alone cannot establish past life.',europa:'The published CO₂ distribution supports an internal carbon source. It does not demonstrate life.',exo39:'The discovery used radial velocities. These measurements constrain a minimum mass and orbital period, without directly measuring the atmosphere.'};
 e.answer+='\n\n'+(observed[t.key]||'')+'\n'+note+'\n\nPaper links are further reading. Catalogue values come from the listed data sources.';
 e.citations=unique([...e.citations,...(handpicked[t.key]||[]),...hits]);e.warnings=warnings;e.label='Evidence · measurements and limits';return e
}
const feeds=['weather','asteroids','horizons','mast','exoplanets','launches'];
async function live(kind,t,q){
 const now=new Date(),iso=now.toISOString(),params={};
 if(kind==='asteroids'){params.start_date=iso.slice(0,10);params.end_date=new Date(+now+6*86400000).toISOString().slice(0,10)}
 if(kind==='horizons'){
  if(!t.d?.id||t.key==='sun')return {answer:'Choose a planet, moon, small body or spacecraft to retrieve its position.',label:'Select a target'};
  const jd=window.pxJulian(+now);
  const x=await fetchJSON('/api/vector?body='+encodeURIComponent(t.key)+'&jd='+jd.toFixed(9),23000);
  const center=window.pxTarget(t.d.parent||'sun');
  if(x.center!==center.d.id||!Array.isArray(x.v)||x.v.length!==6||!x.v.every(Number.isFinite)||!Number.isFinite(x.jd)||Math.abs(x.jd-jd)>1e-8)throw Error('Mismatched Horizons state');
  const show=(values,scale,digits)=>values.map(v=>(v*scale).toFixed(digits)).join(', ');
  return {label:'Science data · horizons',answer:[t.name+' · '+iso,
   center.name+'-relative · geometric ecliptic J2000',
   'XYZ (km) '+show(x.v.slice(0,3),149597870.7,1),
   'Velocity (km/s) '+show(x.v.slice(3),149597870.7/86400,5),
   'Horizons states can include predictions.'].join('\n'),citations:[ref('JPL Horizons','https://ssd.jpl.nasa.gov/horizons/')]}
 }
 if(kind==='mast'){
  const sky=t.d?.sky;
  if(!sky)return {answer:'Select a catalogued star or exoplanet for a MAST cone search. This object has no fixed sky coordinates.',label:'Select a sky target'};
  Object.assign(params,{ra:sky[0],dec:sky[1],radius:.05})
 }
 if(kind==='exoplanets'){
  if(t.d?.g!=='Exoplanet')return {answer:'Select a confirmed exoplanet such as Ross 128 b, then open this search again.',label:'Select an exoplanet'};
  params.query=t.name
 }
 let data;
 try{data=await callService('space-data',{kind,params})}
 catch(e){
  if(kind==='weather')data=await fetchJSON('/api/solar');
  else if(kind==='mast')data=await fetchJSON('/api/mast?body='+encodeURIComponent(t.key));
  else throw e
 }
 const lines=[(data.provider||kind)+' · '+(data.retrieved_at||iso)],citations=[ref(data.provider||kind,data.source)],warnings=[...(data.warnings||[])];
 if(kind==='weather'){
  const a=data.latest||{},flare=a.flares?.slice().sort((x,y)=>String(y.max_time).localeCompare(String(x.max_time)))[0];
  if(a.kp?.value!=null&&a.kp.time_tag)lines.push('Kp '+a.kp.value+' · '+a.kp.time_tag+' UTC');
  if(a.plasma?.speed_km_s!=null)lines.push('Solar wind '+a.plasma.speed_km_s+' km/s · '+a.plasma.time_tag);
  if(flare)lines.push('Latest flare in feed '+(flare.max_class||'unclassified')+' · '+(flare.max_time||flare.begin_time||'time unavailable'));
  if(a.alerts?.length)lines.push('Latest bulletin · '+String(a.alerts[0].message||a.alerts[0].issue_datetime||'').slice(0,230));
  if(a.cmes?.length)lines.push('Most recent CME in feed · '+(a.cmes.at(-1).startTime||a.cmes.at(-1).activityID||'time unavailable'));
  if(data.sources?.cmes)citations.push(ref('NASA DONKI · coronal mass ejections',data.sources.cmes));
  for(const [k,v] of Object.entries(data.freshness||{}))if(v?.stale)warnings.push(k+' observations may be stale.');
  if(lines.length===1)throw Error('No timestamped measurements');
  lines.push('Times refer to observations in the returned feeds, not forecasts.')
 }else{
  if(kind==='mast'&&data.links)for(const [name,url] of data.links)citations.push(ref(name,url));
  if(kind==='mast')lines.push(t.name+' · 0.05° cone around '+params.ra+'°, '+params.dec+'°');
  if(kind==='asteroids')lines.push('Near-Earth approaches over seven UTC dates. Hazard classification is not an impact prediction.');
  for(const r of (data.rows||[]).slice(0,8)){
   if(kind==='asteroids')lines.push(r.name+' · '+r.close_approach_utc+' · '+r.miss_distance_km+' km · '+r.relative_velocity_km_s+' km/s · '+r.estimated_diameter_min_m+'–'+r.estimated_diameter_max_m+' m');
   if(kind==='launches')lines.push([r.name,r.provider,r.location,r.net&&'NET '+r.net,r.status].filter(Boolean).join(' · '));
   if(kind==='exoplanets')lines.push(r.pl_name+' · '+r.discoverymethod+' · '+r.disc_year+' · '+r.pl_orbper+' days');
   if(kind==='mast')lines.push([r.target||r.obsid,r.collection,r.instrument,r.exposure_s!=null&&r.exposure_s+' s'].filter(Boolean).join(' · '))
  }
  if(!data.rows?.length)lines.push('No matching records returned.')
 }
 return {label:'Science data · '+kind,answer:lines.join('\n\n'),citations:unique(citations),warnings}
}
function period(t){
 const d=t.d;
 if(!d?.p)return {answer:'No verified orbital period is stored for '+t.name+'.',label:'Catalogue'};
 const parent=d.parent?window.pxTarget(d.parent).name:d.host==='Kepler-16'?'both stars of the Kepler-16 binary':d.g==='Exoplanet'?'its host star':'the Sun';
 return {answer:t.name+' orbits '+parent+' in about '+Number(d.p.toPrecision(7))+' Earth days.',citations:d.parent&&d.g!=='Mission'?[ref('JPL · Satellite orbital parameters','https://ssd.jpl.nasa.gov/sats/elem/'),reference(t)]:[reference(t)],label:'Catalogue · orbital period'}
}
function distancePair(q){
 if(!/\b(distance|far|separation)\b/i.test(q)||/\b(why|compare|closest|maximum|minimum|average|mean|light time)\b/i.test(q))return;
 const parts=q.split(/\b(?:from|to|between|and)\b/i);
 if(parts.length<2)return;
 const other=identify(parts.pop());
 if(other)return {subject:identify(parts.join(' ')),other:other.b.dataset.body}
}
function localAnswer(job){
 const {t,q}=job;
 if(t.key==='planetx'&&!/discovery history|history of|search for/i.test(q))
  return {label:'Hypothesis · NASA',answer:'Planet X is unconfirmed. The globe and its location are illustrative. There is no measured orbit, mass, radius or distance for this proposed planet.',citations:[planetXSource]};
 if(job.pair){
  const {other,value}=job.pair;
  if(other.key==='planetx')return {label:'Hypothesis · NASA',answer:'Planet X is unconfirmed. Its distance from '+t.name+' is unknown.',citations:[planetXSource]};
  return {answer:t.name+' to '+other.name+' · '+t.time+'\n'+value+'\n'+t.method+' / '+other.method,label:'Observatory · geometric separation',citations:unique([...refs(t),...refs(other)])}
 }
 // Handle measured quantities from the selected snapshot before asking
 // a language model. Keep the evidence and its limits together.
 if(!/latest|newest|recent|202\d|proposal|papers|journal|how much|how many/i.test(q)){
  if(t.key==='moon'&&/(?:LCROSS|\bwater ice\b|polar ice|lunar ice|ice (?:at|on|near|in) (?:the )?(?:moon|poles?|craters?))/i.test(q)&&
     /evidence|detect|find|found|discover|LCROSS|is there|know|presence|where|confirm/i.test(q)){
   return {label:'Lunar ice · LCROSS',
    answer:'In 2009, LCROSS observed material excavated by an impact in Cabeus crater near the lunar south pole. Spectra of the ejecta showed water vapour and ice [1]. In some permanently shaded craters, temperatures stay low enough for ice to persist [2]. A neutron detector maps hydrogen indirectly. On its own it cannot establish the form of the hydrogen or the amount of ice at the simulated base.',
    citations:[lcross,ref('NASA · Moon water and ices','https://science.nasa.gov/moon/moon-water-and-ices/')]};
  }
  if(t.key==='mars'&&/\bMOXIE\b|(?:make|made|produc\w*|generat\w*|extract\w*) (?:breathable )?oxygen|oxygen (?:production|generator)/i.test(q)){
   return {label:'Oxygen production · Perseverance',
    answer:'The MOXIE experiment on Perseverance drew in the thin Martian atmosphere and used high-temperature solid oxide electrolysis to split carbon dioxide. The reaction is 2 CO₂ → 2 CO + O₂ [1]. The oxygen came from the atmosphere. A crew would need a much larger plant, power and safe storage.',
    citations:[moxie]};
  }
  if(t.key==='jupiter'&&/Galileo|probe|solid surface|land on|landing on/i.test(q)&&/atmospher|probe|surface|land|pressure|descent/i.test(q)){
   return {label:'Jupiter · Galileo probe',
    answer:'Jupiter has no solid surface suitable for landing [1]. The Galileo probe entered its atmosphere on 7 December 1995 and radioed data as pressure and temperature rose. The initial mission report describes pressures of roughly 24 bar [2].' + (t.field?' The expedition’s 22 bar cutoff is a simulated equipment limit. It does not mark a surface.':''),
    citations:[ref('NASA · Jupiter facts','https://science.nasa.gov/jupiter/facts/'),galileoProbe]};
  }
 }
 if(t.key==='mars'&&/water|lakebeds?|rivers?|oceans?|deltas?|valleys/i.test(q)&&
    /ancient|geolog|once|past|flowed|evidence|early mars|used to/i.test(q)&&
    !/recent|latest|202\d|today|how much|how long|where exactly/i.test(q))
  return {label:'Evidence · Martian geology',
   answer:'Ancient valley networks on Mars have branching channels carved by flowing water. Deltas preserve sediment deposited as rivers entered standing water, and some rocks contain minerals that formed in water [1]. Together they point to past rivers and lakes. These observations alone cannot establish whether Mars hosted life.',
   citations:[ref('NASA · Mars facts, surface and water','https://science.nasa.gov/mars/facts/')]};
 if(t.key==='earth'&&/\bsky\b/i.test(q)&&/\bblue\b/i.test(q)&&!/ocean|cloud|other planet|mars|venus/i.test(q))
  return {label:'Atmospheric physics · NASA',answer:'Air molecules scatter short wavelengths of sunlight much more strongly than long wavelengths. This Rayleigh scattering sends blue light into your line of sight from across the sky. When the Sun is low, the longer path through the air removes more blue light from the direct beam, leaving warmer colours [1].',
   citations:[ref('NASA Space Place · Why Is the Sky Blue?','https://spaceplace.nasa.gov/blue-sky/en/')]};
 if(/^(what (is|are)|explain|define) (a )?black holes?\??$/i.test(q))
  return {label:'NASA · black holes',answer:'A black hole is a region of spacetime bounded by an event horizon. Once inside, even light cannot escape. Glowing matter outside the horizon can still emit light that reaches us [1].',
   citations:[ref('NASA · Black holes','https://science.nasa.gov/universe/black-holes/')]};
 if(t.key==='europa'&&/\b(ocean|oceans|water|induction|magnetometer|magnetic field)\b/i.test(q)&&
    /evidence|observations?|how do|why|is there|does .*have|support|galileo|know|infer/i.test(q)&&
    !/recent|newest|latest|202\d|plumes?|clipper|how (?:deep|much)/i.test(q))
  return {label:'Evidence · Galileo magnetometer',
   answer:'Galileo measured a changing magnetic field around Europa as Jupiter’s field varied. The pattern is consistent with currents induced in a global conducting layer [1]. A salty liquid ocean beneath the ice is the leading explanation [2]. This is indirect evidence. It does not establish the presence of life.',
   citations:[europaInduction,europaFacts]};
 if(t.d?.gm&&t.d.r&&t.key!=='earth'&&/\bearth\b/i.test(q)&&
    /\b(gravity|gravitational acceleration)\b/i.test(q)&&
    /compar|difference|stronger|weaker|relative|versus|\bvs\b|fraction|ratio|percent|times/i.test(q)&&
    !/orbit|altitude|above|underground|below|why/i.test(q)){
  const earth=window.pxTarget('earth');
  const g=1000*t.d.gm/t.d.r**2,g0=1000*earth.d.gm/earth.d.r**2;
  const ratio=(100*g/g0).toPrecision(3);
  return {label:'Calculated · spherical approximation',
   answer:'At its mean radius, '+t.name+' has a gravitational acceleration of '+g.toPrecision(4)+' m/s², about '+ratio+'% of Earth’s '+g0.toPrecision(4)+' m/s². This uses GM/r² for each body and ignores rotation and local terrain.',
   citations:unique([...refs(t),...refs(earth)])}
 }
 if(t.d?.gm&&t.d.r&&/\b(gravity|escape velocity|escape speed|surface acceleration)\b/i.test(q)&&!/why|compare|orbit|altitude|above|changes?|difference|versus/i.test(q)){
  const {gm,r}=t.d;
  return {label:'Calculated · spherical approximation',answer:t.name+' at its mean radius of '+r.toLocaleString('en-US')+' km has gravitational acceleration '+(1000*gm/r**2).toPrecision(4)+' m/s² and escape speed '+Math.sqrt(2*gm/r).toPrecision(4)+' km/s. These use GM/r² and √(2GM/r), ignoring rotation, atmosphere and terrain.',citations:refs(t)};
 }
 if(t.key==='blackhole'&&/mass|radius|how far|distance|size/i.test(q)&&!/why|compare|how (?:was|is it measured)/i.test(q))return guide(t);
 if(t.d?.sky&&/how far|distance (?:to|of)/i.test(q)&&!/maximum|minimum|why|compare|travel/i.test(q))return guide(t);
 if(t.d?.er&&(job.action==='overview'||/eccentricity|orbit shape|how many stars/i.test(q))){
  const record=guide(t);
  const note=t.key==='exo39'?'HARPS detected Ross 128 b through the radial velocity of its star. These data constrain minimum mass. They do not establish surface conditions.\n':t.d.host==='Kepler-16'?'The host marker represents the centre of mass of the two stars.\n':'';
  record.answer=period(t).answer+'\n'+note+record.answer;
  return record
 }
 if(/orbital period|how long .*orbit|how long .*year|period of (?:its|the) orbit/i.test(q)&&!/(?:altitude|above|satellite at|calculate|derive|why|change|compare)/i.test(q))return period(t);
 if(/^(?:what is|what's|tell me|give me|how (?:big|large|far|fast))\b/i.test(q)&&/radius|gravity|escape speed|distance from|orbital speed|rotation period|mass of/i.test(q)&&!/mass of|compare|why|versus/i.test(q))return guide(t);
}
function trimAnswer(data,t){
 const citations=Array.isArray(data.citations)?data.citations:[],out=[],used=new Map();
 const mapIndex=n=>{
  const c=citations[Number(n)-1];if(!c||!relevant(c,t)||!unique([c]).length)return '';
  const key=clean(titleOf(c));
  const i=out.findIndex(row=>unique([row,c]).length===1);
  if(i>=0)return '['+(i+1)+']';
  if(!used.has(key)){if(out.length>=8)return '';used.set(key,out.push(c))}
  return '['+used.get(key)+']'
 };
 const answer=scienceText(data.answer).replace(/\(sources?\s*([\d,\s&]+)\)|\[([0-9]+(?:\s*,\s*[0-9]+)+)\]/gi,(_,a,b)=>(a||b).match(/\d+/g)?.map(n=>'【'+n+'】').join('')||'').replace(/【(\d+)[^】]*】|\[(\d+)\]/g,(_,a,b)=>mapIndex(a||b)).replace(/(\[\d+\])(?:\1)+/g,'$1').replace(/\*\*/g,'').replace(/ +([.,;])/g,'$1').trim();
 const links=unique([...out,...citations.filter(c=>relevant(c,t))]);
 const warnings=[...(data.warnings||[])];
 if(links.length<citations.length)warnings.unshift('Only distinct target-matched links are shown. Verify claims against the sources.');
 if(!links.length)warnings.unshift('No matching citations were verified for this generated explanation.');
 else warnings.unshift('AI synthesis. Links were filtered by title. Check the original sources for evidence.');
 return {answer,citations:links.slice(0,8),warnings,follow_up_questions:data.follow_up_questions,label:'SpaceMind · guest research'}
}
async function answerJob(job){
 const {t,q,action}=job;
 const settings=job.settings||{};
 const contextual=typeof mentor!=='undefined'&&mentor.guideJob(job);if(contextual)return contextual;
 if(action.startsWith('feed:'))return live(feeds[Number(action.slice(5))],t,q);
 if(['gap','evidence','papers'].includes(action))return scientific(job);
 if(/(?:current|latest|live|today).*(?:solar activity|solar flare|space weather)|^(?:solar activity|space weather)\??$/i.test(q))return live('weather',t,q);
 const local=localAnswer(job);if(local)return local;
 const prior=(t.field?fieldHistory:history).get(t.key)||[];
 const context=action==='overview'||/\b(orbit|ephemeris|distance|position|measurements?|speed|velocity|radius|gravity|spin|simulation)\b/i.test(q);
 const followUp=/^(?:it|its|why|and|then|also|explain|tell me more|how|what about|aur|kyu)|\b(?:that|this|there|it|those|they)\b|क्यों|और/i.test(q)&&!identify(q);
 // The research service routes text that mentions orbital quantities to a
 // calculator. Keep unrelated numbers and field activities out of the query.
 const fieldContext=t.field&&/\b(simulat\w*|mission log|my (?:experiment|instrument|measurements?|readings?|data|mission))\b/i.test(q);
 const prompt=(action==='overview'?'Give a concise scientific overview of '+t.name+' and explain the selected measurements.':q)+'\nTarget: '+t.name+'. Resolve pronouns to this object. Use sources directly about this target. Separate calculations and estimates from measurements. Never infer facts from simulated sizes or positions. If search coverage is limited, say what you could not verify without implying the evidence does not exist.'+
 (settings.lang==='hi'?'\nRespond in Hindi using Devanagari.':settings.lang==='hinglish'?'\nRespond in clear conversational Roman-script Hinglish.':'')+
 (settings.level==='Technical'?'\nGive a technical explanation with units and model limits.':'\nExplain in accessible language. Distinguish observations, hypotheses and simulations.')+
 (context?'\nObservatory, '+t.time+': '+t.summary:'')+(fieldContext?'\nSimulated field exercise. Measurements below are synthetic. '+t.fieldContext:'')+(followUp&&prior.length?'\nRecent questions and answers for this target: '+prior.join(' | '):'');
 const data=await callService('research',{question:prompt.slice(0,3200),depth:'technical',use_web:null});
 const tool=data.citations?.find(c=>c.origin==='spacemind-tool-v1');
 if(tool){
  const route=JSON.parse(tool.snippet).tool;
  const supplied=await callService('space-data',route);
  return {answer:[data.answer,JSON.stringify((supplied.rows||supplied.latest||supplied),null,2).slice(0,2200)].join('\n'),label:'SpaceMind · science data',citations:[ref(supplied.provider||'Science data',supplied.source)],warnings:supplied.warnings||[]}
 }
 const r=trimAnswer(data,t);
 if(!r.answer||/provider is unavailable|rate limited|^insufficient_search/i.test(r.answer))throw Error('Research provider unavailable');
 if(!r.citations.length||/unrelated excerpts|no (?:relevant|matching) (?:evidence|sources)|cannot answer|^Evidence from the retrieved papers|supplied evidence does not contain/i.test(r.answer)){
  if(action==='overview')return guide(t,'The research service found no matching evidence. These are catalogue data.');
  return {answer:'I could not verify an answer to this question about '+t.name+' from the retrieved papers. Try a narrower question or search for papers on this topic.',
   citations:r.citations.length?r.citations:refs(t),label:'Reference links · insufficient evidence',retry:true};
 }
 return r
}
function queueJob(job){
 job.settings??=mentor.preferences();
 job.holder=status('Waiting for '+job.t.name+'…');job.holder._target=job.t;
 pendingJobs.push(job);runJobs()
}
async function runJobs(){
 if(busy)return;busy=true;
 try{
  while(pendingJobs.length){
   const job=pendingJobs.shift(),{t,q,holder}=job;
   holder.querySelector('.sm-text').textContent='Checking sources for '+t.name+'…';
   netState('Working · '+pendingJobs.length+' queued');
   let r;
   try{r=await answerJob(job)}
   catch(e){
    const note=e.status===429?'Provider rate limit reached. Retry later.':e.status===401?'Guest session expired. Retry to reconnect.':'The upstream service did not return a usable result. Retry later.';
    if(job.action.startsWith('feed:')||/solar activity|space weather/i.test(q)){
     const links=[['NOAA SWPC','https://www.swpc.noaa.gov/'],['NASA close approaches','https://cneos.jpl.nasa.gov/ca/'],['JPL Horizons','https://ssd.jpl.nasa.gov/horizons/'],['MAST Portal','https://mast.stsci.edu/portal/Mashup/Clients/Mast/Portal.html'],['NASA Exoplanet Archive','https://exoplanetarchive.ipac.caltech.edu/'],['Launch Library','https://thespacedevs.com/']];
     const info=links[Number(job.action.slice(5))||0];r={label:'Feed unavailable',answer:note,citations:[ref(...info)],retry:true}
    }
    else if(job.action==='overview')r=guide(t,note+' Showing the observatory record instead of a live answer.');
    else r={label:'Research unavailable',answer:note,citations:refs(t),retry:true}
   }
   rememberTurn(history,t,q,r);
   netState(r.label);renderResult(r,holder);
   companion.result(job,r);
   if(r.retry){
    const retry=document.createElement('button');retry.textContent='Retry';retry.className='sm-chip';
    retry.onclick=()=>{retry.remove();queueJob({...job})};holder.appendChild(retry)
   }
  }
 }finally{busy=false;if(pendingJobs.length)runJobs()}
}
let chatTopic=null,sceneKey=null;
function send(v,skipFocus=false,key='',target=null,action='chat',reply=null){
 const q=String(v||inp.value).trim();if(!q)return;
 if(!v)inp.value='';
 const paper=/^(?:(?:find|search|show)(?: me)?(?: for)? )?(?:research |arxiv )?papers?\b/i.test(q);
 const request=!skipFocus&&!paper&&action==='chat'?distancePair(q):null;
 const hit=request?request.subject:!skipFocus?identify(q):null;
 if(!skipFocus&&!mentor.inFlight()&&/^(reset|reset view)$/i.test(q)){document.getElementById('pxHome').click();netState('Navigation');add('bot','SpaceMind','Camera reset.');reply?.('Camera reset.');return}
 const scene=mentor.current();
 if(sceneKey!==scene.key){sceneKey=scene.key;chatTopic=null}
 const aboutView=/what (?:am i|are we) (?:looking at|seeing|viewing)|explain (?:this|my) view|where am i|ये क्या है|यह क्या है|(?:ye|yeh) kya hai/i.test(q);
 const id=hit?.b.dataset.body||(!skipFocus&&!target&&chatTopic);
 const t=aboutView||id===scene.key?scene:id?window.pxTarget(id):target||scene;
 if(!action.startsWith('feed:'))chatTopic=t.key;
 if(!skipFocus&&paper)action='papers';
 if(action==='chat'&&/research gaps?|open questions/i.test(q))action='gap';
 if(action==='chat'&&/^(?:review|show|evaluate) (?:the )?evidence/i.test(q))action='evidence';
 add('me','',action==='overview'?'Explain '+t.name+' and its measurements.':action==='gap'?'Research questions for '+t.name:action==='evidence'?'Evidence for '+t.name:q);
 const pair=request?{other:window.pxTarget(request.other),value:window.pxSeparation(t.key,request.other)}:null;
 queueJob({q,t,action,pair,reply,proposal:skipFocus&&action==='gap'&&!q.startsWith('Identify open research')?q:null})
}
function onTarget(e){
 const {name,prompt,action}=e.detail||{};if(!name)return;toggle(true);
 const target=window.pxTarget();
 send(prompt||'Explain '+name,true,'',target,action||'chat')
}

// The Explorer uses the same vetted source selection and session as chat.
window.pxQuestion=questionFor;
window.pxLiterature=literature;

// Same-origin field viewer. Only expose the question interface. Credentials
// and chat state stay in the parent and never cross the frame boundary.
window.pxFieldAsk=async function(key,question,summary){
 if(key==='planetx')return {label:'Hypothetical planet',answer:'Planet X is a proposed distant planet. Its existence is unconfirmed. The globe, station and survey spectra here are imaginary [1].',citations:[ref('NASA · Hypothetical Planet X','https://science.nasa.gov/solar-system/planet-x/')],warnings:[]};
 const t=window.pxTarget(key);
 if(!t?.d||!question.trim())throw Error('Unknown target');
 const q=question.trim().slice(0,500);
 const action=/^(find |show )?(research )?papers?\b/i.test(q)?'papers':'chat';
 const request=action==='chat'&&distancePair(q);
 const pair=request&&request.other!==key?{other:window.pxTarget(request.other),value:window.pxSeparation(key,request.other)}:null;
 const settings=typeof mentor!=='undefined'?mentor.preferences():{};
 const r=await answerJob({q,action,pair,settings,field:true,t:{...t,field:true,fieldContext:String(summary).slice(0,450)}});
 rememberTurn(fieldHistory,t,q,r);
 return {answer:r.answer,label:r.label,citations:unique(r.citations||[]).slice(0,8),warnings:r.warnings||[]};
};
window.pxForgetField=key=>fieldHistory.delete(key);
