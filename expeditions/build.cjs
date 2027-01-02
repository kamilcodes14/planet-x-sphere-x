const fs=require('node:fs');
const read=name=>fs.readFileSync(name,'utf8');
module.exports=function(){
 const lens=read('universe/lens.js').replace("'/* BH_FRAGMENT */'",()=>JSON.stringify(read('black-hole.frag')));
 const remoteCatalogue=Object.fromEntries(Object.entries(require('../catalogue.cjs')).filter(([,d])=>d.g==='Exoplanet'));
 const files=['model','remote','astronaut','crewmate','people','pilot','ship','cabin','approach','voyage','earthscape','terrain/relief','terrain','habitat','orbital','activities','operations','copilot','field'];
 const scripts=[read('companion-voice.js'),...files.map(name=>read('expeditions/'+name+'.js'))];
 fs.writeFileSync('public/expeditions.js',"'use strict';\n"+lens+'\n'+read('universe/planets.js')+'\n'+'const remoteCatalogue='+JSON.stringify(remoteCatalogue)+';\n'+scripts.join('\n;\n'));
 fs.copyFileSync('expeditions/index.html','public/expeditions.html');
 fs.writeFileSync('public/expeditions.css',read('expeditions/style.css')+'\n'+read('expeditions/voyage.css')+'\n'+read('expeditions/operations.css')+'\n'+read('expeditions/copilot.css'));
 fs.copyFileSync('expeditions/TERRAIN.md','public/TERRAIN.md');
};
