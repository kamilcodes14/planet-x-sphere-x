const fs=require('fs'),read=p=>fs.readFileSync(p,'utf8'),put=(p,s)=>fs.writeFileSync('public/'+p,s);
fs.mkdirSync('public/vendor',{recursive:true});
let s=Array.from({length:8},(_,i)=>read('observatory-source/part-0'+(i+1)+'.txt')).join('');
function change(a,b){if(typeof a==='string'?!s.includes(a):!a.test(s))throw Error(String(a));s=s.replace(a,()=>b)}
s=s.replace(/<script src="https:\/\/cdn.jsdelivr.net\/npm\/([^"]+)"><\/script>/g,(_,p)=>'<script src="./vendor/'+(p.includes('supabase')?'supabase.js':p.split('/').pop())+'"></script>');
change('</head>', '<style>'+read('styles.css')+'</style><script src="./vendor/astronomy.browser.min.js"></script></head>');
change('<nav class="side-list">','<input id="findBody" autocomplete="off" placeholder="Find a world or mission" aria-label="Search objects"><nav class="side-list">');
change('SOLAR SYSTEM</span>','CATALOGUE</span>');
change("Beyond the Known | Solar System with Pluto","Planet X · Observatory preview");
change('<canvas id="space">',read('dock.html')+'<canvas id="space">');
change('tour=true,elapsed','tour=false,elapsed');
change('sp:o.sp||.005','sp:o.sp??.005');
change('Math.min(devicePixelRatio,2)','Math.min(devicePixelRatio,innerWidth<760?1.15:1.6)');
change('bu.t.value=elapsed*10;', 'window.pxTail=(v)=>{hP.copy(hal.position);hA.copy(hP).normalize();fillT(hion,hP,hA,35,null,0,.35);fillT(hdust,hP,hA,21,v,.35,.25)};bu.t.value=elapsed*10;');
change('const vis=showLab&&_v.z','const vis=showLab&&o.visible&&_v.z');
change('const vis=showLab&&dist','const vis=showLab&&o.visible&&dist');
change('intersectObjects(selectables,true)','intersectObjects(selectables.filter(o=>o.visible),true)');
change(/document.querySelectorAll\('\[data-body\]'\).+?\n/,"document.querySelectorAll('[data-body]').forEach(b=>b.addEventListener('click',()=>focus(b.dataset.body)));\n");
const samples=Object.fromEntries(fs.readdirSync('states').map(f=>[f.split('.')[0],JSON.parse(read('states/'+f))]));
change('let lastTour=0;', read('ephemeris.js')+'\nconst samples='+JSON.stringify(samples)+';const catalogue='+read('catalog.json')+';\n'+read('orbits.js')+'\n'+read('interface.js')+'\nlet lastTour=0;');
change('if(running){elapsed+=.004;', 'const delta=stepClock();if(running){elapsed+=delta*.24;');
change("window.dispatchEvent(new CustomEvent('planetx:body-selected',{detail:{name:document.getElementById('name').textContent}}));","");
change('place();voyUpdate();','place();voyUpdate();updateSystem();');
change('controls.update();bhGuard();labels();','controls.update();bhGuard();labels();distributeLabels();drawHUD();');
change("select('planetx');loading", "select('earth');loading");
change('fly-.02','fly-delta*.85');
change('controls.target.lerp(o.position,.08);camera.position.lerp(_o.copy(o.position).add(off),.08);','const ease=fly===0?1:1-Math.exp(-delta*5);controls.target.lerp(o.position,ease);camera.position.lerp(_o.copy(o.position).add(off),ease);');
change('class="sm-note">Connected to SpaceMind AI · Research · Live space data','class="sm-note" id="net">Guest research · Connects on request');
change('async function initialize(){', read('connect.js')+'\n async function initialize(){');
change('detectSessionInUrl:false','detectSessionInUrl:false},global:{fetch:timedFetch');
const first=s.indexOf('async function discovery(q)'),last=s.indexOf('function toggle(open)',first);
if(first<0||last<0)throw Error('Cannot locate chat transport');
s=s.slice(0,first)+read('spacemind.js')+'\n'+s.slice(last);
change(/window\.addEventListener\('planetx:body-selected'.*?\n/, "window.addEventListener('planetx:body-selected',onTarget);\n");
change("send(query,true);","send(query,true,'',null,'feed:'+Array.from(dataMenu.querySelectorAll('[data-space-query]')).indexOf(action));");
change("I’m connected to the SpaceMind research engine. Ask about planets, astronomy, research papers, or live space data.","Select an object and ask about its orbit or evidence. Guest research connects on demand.");
change("send(q);","send(q,false,'',holder._target);");
put('index.html',s);
for(const [name,path] of Object.entries(require('./vendor.json'))){
 let bytes=fs.readFileSync(path);put('vendor/'+name,bytes)
}
