const fs=require('fs'),read=p=>fs.readFileSync(p,'utf8'),put=(p,s)=>fs.writeFileSync('public/'+p,s);
fs.mkdirSync('public/vendor',{recursive:true});
const catalogueJSON=JSON.stringify(require('./catalogue.cjs'));
const photoConfig='const deepSky='+JSON.stringify(require('./photo-data.cjs'))+';const galaxyRecords='+read('galaxies.json')+';';
let s=Array.from({length:8},(_,i)=>read('observatory-source/part-0'+(i+1)+'.txt')).join('');
function change(a,b){if(typeof a==='string'?!s.includes(a):!a.test(s))throw Error(String(a));s=s.replace(a,()=>b)}
s=s.replace(/<script src="https:\/\/cdn.jsdelivr.net\/npm\/([^"]+)"><\/script>/g,(_,p)=>'<script src="./vendor/'+(p.includes('supabase')?'supabase.js':p.split('/').pop())+'"></script>');
change('</head>', '<style>'+read('styles.css')+'</style><script src="./vendor/astronomy.browser.min.js"></script></head>');
change('<nav class="side-list">','<input id="findBody" autocomplete="off" placeholder="Find a world or mission" aria-label="Search objects"><nav class="side-list">');
change('Ares Lander &middot; walk, ship interior','Ares Colony &middot; lander, rover, labs');
change('It&rsquo;s very dangerous, but you still wanna do it?','Orbital station &middot; probe, escape');
change('Artemis lander &middot; dome &middot; rover','Artemis Base &middot; rover, lab, polar survey');
change('SOLAR SYSTEM</span>','CATALOGUE</span>');
change("Beyond the Known | Solar System with Pluto","Planet X · Observatory preview");
change('<canvas id="space">',read('dock.html')+'<canvas id="space">');
change('tour=true,elapsed','tour=false,elapsed');
change('sp:o.sp||.005','sp:o.sp??.005');
change('Math.min(devicePixelRatio,2)','Math.min(devicePixelRatio,innerWidth<760?1.15:1.6)');
change('bu.t.value=elapsed*10;', 'window.pxTail=(v)=>{hion.pt.visible=hdust.pt.visible=!!v;if(!v)return;hP.copy(hal.position);hA.copy(hP).normalize();fillT(hion,hP,hA,35,null,0,.35);fillT(hdust,hP,hA,21,v,.35,.25)};bu.t.value=elapsed*10;');
change('const vis=showLab&&_v.z','const vis=showLab&&o.visible&&_v.z');
change('const vis=showLab&&dist','const vis=showLab&&o.visible&&dist');
change('intersectObjects(selectables,true)','intersectObjects(selectables.filter(o=>o.visible),true)');
change(/document.querySelectorAll\('\[data-body\]'\).+?\n/,"document.querySelectorAll('[data-body]').forEach(b=>b.addEventListener('click',()=>focus(b.dataset.body,true)));\n");
change('focus(obj.name);','focus(obj.name,true);');
// Keep the original close-up controls available beside the crewed arrival.
change("'EXPLORE SURFACE'","'CLASSIC MARS VIEW'");
change("'EXIT LANDING VIEW':'ENTER LANDING VIEW'","'EXIT CLOSE-UP':'CLOSE-UP VIEW'");
const samples=Object.fromEntries(fs.readdirSync('states').map(f=>[f.split('.')[0],JSON.parse(read('states/'+f))]));
for(const [k,d] of Object.entries(require('./catalog.json')))if(d.g==='Mission')samples[d.id]=JSON.parse(read('missions/'+k+'.json'));
change(/craft\.position\.set\(e\.x[^\n]+?craft\.rotation\.y=-t\*9;/,'');
change(/ \{const a=t\*14;iss\.position[^\n]+\n \{const a=t\*11[^\n]+\n \{_dr\.copy\(e\)[^\n]+/,'');
change('function voyStart(){voy.position.copy(V0);','function voyStart(){');
change('vOn=true;const up=', 'vOn=false;const up=');
change('A simplified educational spacecraft model. Its path here is animated for demonstration and is not its real orbit.','SPHEREx scans the sky from a near-polar, Sun-synchronous Earth orbit. Each circuit takes about 98 minutes.');
change('Near-Earth mission concept','Sun-synchronous orbit');
change('This model is simplified, and its position and path here are illustrative, not to scale.','Its open trajectory is shown relative to the Sun at compressed distances.');
change('Beyond the Solar System (illustrative)','Interstellar space');
change('Sun-Earth L2 (illustrative)','Sun-Earth L2 halo');
change('at the Sun-Earth L2 point','in a halo orbit around the Sun-Earth L2 point');
Object.assign(samples,require('./tables.cjs'));
change('roughly 28 million','roughly 31 million');
change('roughly 550 to 700 light-years away','about 550 light-years away in one stellar model');
change('several thousand light-years','about 3,000 light-years');
change('const ph=pt*.12;pg.position.set(PP.x+Math.cos(ph)*140,PP.y+Math.sin(ph)*60,PP.z+Math.sin(ph)*130);','pg.position.copy(PP);');
// Keep the archived procedural artwork as a small offline fallback.
fs.cpSync('deep-sky','public/deep-sky',{recursive:true});
change('const dnz=(S,seed,fn,starN,post)=>{','const dnz=(S,seed,fn,starN,post)=>{S=160;');
for(const name of ['neb','spider']){
 const start=s.indexOf('const '+name+'='),size=s.indexOf('const S=768,',start);
 if(start<0||size<0)throw Error('Missing fallback for '+name);
 s=s.slice(0,size)+s.slice(size).replace('const S=768,','const S=160,');
}
change('if(running){whirlSp.material.rotation+=.00008;orionSp.material.rotation+=.00003;crabSp.material.rotation-=.00003;}','');
change('(function nbLoop(){requestAnimationFrame(nbLoop);if(running)tm.rotation+=.00004;})();','');
change('let lastTour=0;', read('ephemeris.js')+'\nconst samples='+JSON.stringify(samples)+';const catalogue='+catalogueJSON+';\n'+read('mission.js')+'\n'+read('science.js')+'\n'+read('orbits.js')+'\n'+read('sky.js')+'\n'+photoConfig+read('deep-sky.js')+'\n'+read('interface.js')+'\n'+read('photon.js')+'\nlet gravityTrip;(()=>{const replayTracks='+read('tracks.json')+';\n'+read('discovery.js')+'\n'+read('explore.js')+'\n'+read('gravity.js')+'\n})();'+'\nlet lastTour=0;');
change('let lastTour=0;',read('universe/planets.js')+'\n'+read('observatory-planets.js')+'\n'+read('observatory-flight.js')+'\n'+read('expeditions/bridge.js')+'\nlet lastTour=0;');
change('sunU.t.value=elapsed*10;', 'sunU.t.value=elapsed*10;observatoryPlanets.update(elapsed/.24);');
change('if(running){elapsed+=.004;', "if(flightRoom.open||ui('pxStudio')?.open){previousClock=performance.now();return}const delta=stepClock();if(running){elapsed+=delta*.24;");
change("window.dispatchEvent(new CustomEvent('planetx:body-selected',{detail:{name:document.getElementById('name').textContent}}));","");
change('place();voyUpdate();','place();voyUpdate();updateSystem();');
change('controls.update();bhGuard();labels();','controls.update();bhGuard();photoBackground();labels();distributeLabels();drawHUD();lightTrip.update();gravityTrip.update();');
change("select('planetx');loading", "select('earth');if(location.hash==='#photon')lightTrip.start();if(location.hash==='#gravity')gravityTrip.start();openPhoto();loading");
change('fly-.02','fly-delta*.85');
change('controls.target.lerp(o.position,.08);camera.position.lerp(_o.copy(o.position).add(off),.08);','const ease=fly===0?1:1-Math.exp(-delta*5);controls.target.lerp(o.position,ease);camera.position.lerp(_o.copy(o.position).add(off),ease);');
change('class="sm-note">Connected to SpaceMind AI · Research · Live space data','class="sm-note" id="net">Guest research · Connects on request');
change('async function initialize(){', read('connect.js')+'\n async function initialize(){');
change('detectSessionInUrl:false','detectSessionInUrl:false},global:{fetch:timedFetch');
const first=s.indexOf('async function discovery(q)'),last=s.indexOf('function toggle(open)',first);
if(first<0||last<0)throw Error('Cannot locate chat transport');
s=s.slice(0,first)+['spacemind','mentor','companion-panel'].map(f=>read(f+'.js')).join('\n;\n')+'\n'+s.slice(last);
change("btn.setAttribute('aria-expanded',open);if(open)inp.focus();","btn.setAttribute('aria-expanded',open);companion.toggle(open);");
change('<button class="sm-btn"', '<script src="./companion-voice.js"></script><button class="sm-btn"');
put('companion-voice.js',read('companion-voice.js'));
change(/window\.addEventListener\('planetx:body-selected'.*?\n/, "window.addEventListener('planetx:body-selected',onTarget);\n");
change("send(query,true);","send(query,true,'',null,'feed:'+Array.from(dataMenu.querySelectorAll('[data-space-query]')).indexOf(action));");
change("I’m connected to the SpaceMind research engine. Ask about planets, astronomy, research papers, or live space data.","Select an object and ask about its orbit or evidence. Guest research connects on demand.");
change("send(q);","send(q,false,'',holder._target);");
s=require('./black-hole.cjs')(s);
put('index.html',s);
put('CATALOGUE.md',read('CATALOGUE.md'));
require('./flight/build.cjs')();
require('./universe/build.cjs')();
require('./expeditions/build.cjs')();
for(const [name,path] of Object.entries(require('./vendor.json'))){
 let bytes=fs.readFileSync(path);put('vendor/'+name,bytes)
}

// Ship the same five tools as a small, directly addressable page.
const chatStart=s.indexOf('<button class="sm-btn"'),chatEnd=s.indexOf('<div id="aresOv"',chatStart);
if(chatStart<0||chatEnd<0)throw Error('Missing chat shell');
const chat=s.slice(chatStart,chatEnd).replace('<script src="./vendor/supabase.js">','<script defer src="./vendor/supabase.js">');
const sourceHelper=read('interface.js').split('const jplURL=')[1].split('const fmt=')[0];
put('explore.html',`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Planet X · Explore</title><script src="./companion-voice.js"></script><script src="./vendor/astronomy.browser.min.js"></script><style>${s.slice(s.indexOf('<style>')+7,s.indexOf('</style>'))}
${read('styles.css')}
body{background:radial-gradient(ellipse at 50% 30%,#112339,#02050d 78%);display:grid;place-items:center}
#quick{width:min(90vw,460px);line-height:1.7;font-size:15px;padding:26px;border:1px solid #ffffff26;border-radius:18px;background:#090e19}
#quick p{white-space:pre-line;color:#b5c6db}#quick a{color:#98e7ff;margin-right:15px}
#quick button{font-size:16px;padding:10px 22px;margin-right:10px}
#quick #name{font-size:26px;position:static;display:block}
</style></head><body><div id="quick"><small>PLANET X &nbsp; / &nbsp; 27 DEC 2026 · 00:00 TDB</small>
<strong id="name">Earth</strong><p id="quickDetails"></p><button id="pxExplore">Explore</button><a id="targetLink" target="_blank" rel="noopener">Source</a><a href="/">3D view</a></div>
<div hidden id="quickTargets"><button id="pxMore"></button><button id="pxHome"></button></div>
<script>(()=>{const catalogue=${catalogueJSON},replayTracks=${read('tracks.json')};
const A=window.Astronomy;
${read('ephemeris.js')}
window.pxJulian=dynamicalJD;
const jplURL=${sourceHelper}
${read('quick.js')}
${read('discovery.js')}
${read('explore.js')}
const routes=['photon','gravity','missions','research','timeline'];
function openTool(){tab=Math.max(0,routes.indexOf(location.hash.slice(1)));ui('pxExplore').click()}
window.addEventListener('hashchange',openTool);
window.addEventListener('quick-launch',openTool);
})();</script>${chat}<script>window.dispatchEvent(new Event('quick-launch'))</script></body></html>`);
