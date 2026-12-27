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
fs.writeFileSync('public/index.html',html);
for(const dir of ['observatory-source','assets'])fs.cpSync(dir,'public/'+dir,{recursive:true});
