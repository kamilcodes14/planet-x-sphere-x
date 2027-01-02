const fs=require('node:fs');
const read=name=>fs.readFileSync(name,'utf8');
module.exports=function(){
 const lens=read('universe/lens.js').replace("'/* BH_FRAGMENT */'",()=>JSON.stringify(read('black-hole.frag')));
 const files=['model','pilot','ship','cabin','approach','voyage','earthscape','terrain/relief','terrain','habitat','orbital','activities','field'];
 const scripts=files.map(name=>read('expeditions/'+name+'.js'));
 fs.writeFileSync('public/expeditions.js',"'use strict';\n"+lens+'\n'+read('universe/planets.js')+'\n'+scripts.join('\n;\n'));
 fs.copyFileSync('expeditions/index.html','public/expeditions.html');
 fs.writeFileSync('public/expeditions.css',read('expeditions/style.css')+'\n'+read('expeditions/voyage.css'));
 fs.copyFileSync('expeditions/TERRAIN.md','public/TERRAIN.md');
};
