const fs=require('node:fs');
const read=name=>fs.readFileSync(name,'utf8');
module.exports=function(){
 const lens=read('universe/lens.js').replace("'/* BH_FRAGMENT */'",()=>JSON.stringify(read('black-hole.frag')));
 const files=['model','terrain/relief','terrain','habitat','orbital','activities','field'];
 const scripts=files.map(name=>read('expeditions/'+name+'.js'));
 fs.writeFileSync('public/expeditions.js',"'use strict';\n"+lens+'\n'+scripts.join('\n;\n'));
 fs.copyFileSync('expeditions/index.html','public/expeditions.html');
 fs.copyFileSync('expeditions/style.css','public/expeditions.css');
 fs.copyFileSync('expeditions/TERRAIN.md','public/TERRAIN.md');
};
