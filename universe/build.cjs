const fs=require('node:fs');
module.exports=()=>{
 const read=f=>fs.readFileSync(f,'utf8');
 const catalog=require('../catalogue.cjs');
 const ids=['ceres','sb20000002','sb20000004','sun','mercury','venus','earth','moon','mars','jupiter','saturn','uranus','neptune','hip32349','hip71683','hip91262','betelgeuse','blackhole','andromeda'];
 const stars=Object.fromEntries([...ids,...Object.keys(require('../photo-data.cjs'))].map(id=>[id,catalog[id]]));
 const fields=require('../flight/build.cjs').destinations();
 const data='const atlas = createAtlas(THREE,'+JSON.stringify(stars)+','+JSON.stringify(fields)+',JSON.parse(window.frameElement?.dataset.epoch||"null"));\n';
 const scene=read('observatory-source/part-01.txt');
 const noise=scene.slice(scene.indexOf('const H=(x,y,z)=>'),scene.indexOf('function tex('));
 const original=scene.match(/const pxFn=.*$/m)[0];
 const art='function planetXMap(){'+noise+scene.match(/function tex\(w,h,f\).*$/m)[0]+original+'return tex(768,384,pxFn)}\n';
 const code=art+['world','planets','lens','small-bodies','cosmos','travel','ui'].map(k=>read('universe/'+k+'.js')).join('\n').replace("'/* BH_FRAGMENT */'",()=>JSON.stringify(read('black-hole.frag')));
 fs.writeFileSync('public/universe.js',"'use strict';\n"+data+code);
 for(const folder of ['maps','sky','icons'])fs.cpSync('universe/'+folder,'public/'+folder,{recursive:true});
 for(const f of ['PLANETS.md','SKY.md'])fs.copyFileSync('universe/'+f,'public/'+f);
 fs.copyFileSync('GALAXIES.md','public/GALAXIES.md');
 for(const ext of ['css','html'])fs.copyFileSync('universe/universe.'+ext,'public/universe.'+ext);
};
