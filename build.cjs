// Assemble the original 37-body document before serving it, keeping the renderer unchanged.
const fs=require('node:fs');
const source=Array.from({length:8},(_,i)=>fs.readFileSync('observatory-source/part-0'+(i+1)+'.txt','utf8')).join('');
fs.mkdirSync('public/vendor',{recursive:true});
const scripts=new Map();
const html=source.replace(/<script src="https:\/\/cdn\.jsdelivr\.net\/npm\/([^"]+)"><\/script>/g,(tag,path)=>{
 const file=path==='@supabase/supabase-js@2'?'@supabase/supabase-js/dist/umd/supabase.js':path.replace(/^three@0\.128\.0\//,'three/');
 if(!file.startsWith('three/')&&!file.startsWith('@supabase/')||file.includes('..'))throw Error(path);
 const url='./vendor/'+file.split('/').pop();
 fs.copyFileSync('node_modules/'+file,'public/'+url);
 scripts.set(url,tag);
 return '<script src="'+url+'"></script>';
});
if(scripts.size!==9||html.includes('cdn.jsdelivr.net')||html.split('class="si"').length!==38)throw Error('Unexpected original dependency or object count');
let restored=html;
for(const [url,tag] of scripts)restored=restored.replace('<script src="'+url+'"></script>',tag);
if(restored!==source)throw Error('Unexpected change to scene');
for(const dir of ['observatory-source','assets'])fs.cpSync(dir,'public/'+dir,{recursive:true});
// Keep the scene intact. Restrict connection fixes to the original SpaceMind script.
const start=html.indexOf('var SUPABASE_URL='),end=html.indexOf('</script>',start);
let chat=html.slice(start,end);
function edit(from,to){
 if(chat.split(from).length!==2)throw Error('SpaceMind integration point missing or duplicated: '+from);
 chat=chat.replace(from,()=>to)
}
edit('async function initialize(){',fs.readFileSync('guest-client.js','utf8')+'\n async function initialize(){');
edit('detectSessionInUrl:false','detectSessionInUrl:false},global:{fetch:timedFetch');
edit('var selected=skipFocus?null:focusScene(v);','var selected=skipFocus?null:followQuestion(v);');
edit("function(e){var detail=e.detail||{},name=detail.name;","function(e){if(focusingFromQuestion)return;var detail=e.detail||{},name=detail.name;");
edit('if(!v||busy)return;','if(!v)return;if(busy){queuedOverview=[v,skipFocus,planetCacheKey,note];return;}');
edit("go.textContent='Send';inp.focus();","go.textContent='Send';if(queuedOverview){var next=queuedOverview;queuedOverview=null;send(...next)}else inp.focus();");
edit("await initialize();","connectionLabel('Connecting to SpaceMind…');await initialize();");
edit("if(result){pending","var saved=!!result;if(result){pending");
edit("renderResult(result,pending);","renderResult(result,pending);connectionLabel(saved?'Saved overview · up to 7 days old':'Connected to SpaceMind AI · Research · Live space data');");
edit('async function send(v,skipFocus,planetCacheKey){','async function send(v,skipFocus,planetCacheKey,note){');
edit('send(prompt,true,cacheKey);','send(prompt,true,cacheKey,name===document.getElementById("name").textContent?bodyNote():"");');
edit('var pending=status(', 'if(selected)note=bodyNote();var pending=status(');
const begin=chat.indexOf('}catch(e){pending.querySelector'),finish=chat.indexOf('finally{busy=false',begin);
if(begin<0||finish<0)throw Error('Unexpected chat error handler');
chat=chat.slice(0,begin)+'}catch(e){guestFailure(e,pending,v,planetCacheKey,note)}'+chat.slice(finish);
edit('I’m connected to the SpaceMind research engine.', 'SpaceMind connects when you ask a question.');
edit("var btn=document.getElementById('smBtn')","connectionLabel('SpaceMind AI · Research · Live space data');var btn=document.getElementById('smBtn')");
fs.writeFileSync('public/index.html',html.slice(0,start)+chat+html.slice(end));
