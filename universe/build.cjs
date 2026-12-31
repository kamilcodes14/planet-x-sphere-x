const fs=require('node:fs');
module.exports=()=>{
 const read=f=>fs.readFileSync(f,'utf8');
 const catalog=require('../catalogue.cjs');
 const ids=['sun','mercury','venus','earth','moon','mars','jupiter','saturn','uranus','neptune','hip32349','hip71683','hip91262','betelgeuse','blackhole','andromeda'];
 const stars=Object.fromEntries([...ids,...Object.keys(require('../photo-data.cjs'))].map(id=>[id,catalog[id]]));
 const fields=require('../flight/build.cjs').destinations();
 const data='const atlas = createAtlas(THREE,'+JSON.stringify(stars)+','+JSON.stringify(fields)+');\n';
 const code=['world','planets','lens','cosmos','travel','ui'].map(k=>read('universe/'+k+'.js')).join('\n').replace("'/* BH_FRAGMENT */'",()=>JSON.stringify(read('black-hole.frag')));
 fs.writeFileSync('public/universe.js',"'use strict';\n"+data+code);
 for(const folder of ['maps','sky','icons'])fs.cpSync('universe/'+folder,'public/'+folder,{recursive:true});
 for(const f of ['PLANETS.md','SKY.md'])fs.copyFileSync('universe/'+f,'public/'+f);
 fs.copyFileSync('GALAXIES.md','public/GALAXIES.md');
 for(const ext of ['css','html'])fs.copyFileSync('universe/universe.'+ext,'public/universe.'+ext);
};
