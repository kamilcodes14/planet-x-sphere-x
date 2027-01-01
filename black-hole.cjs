// Keep the archived scene immutable. Give its previously generic black hole
// the Galactic Centre catalogue entry without moving unrelated scene anchors.
const fs=require('node:fs'),path=require('node:path');
module.exports=function blackHole(html){
 function replace(marker,source){
  if(!html.includes(marker))throw Error('Missing black hole integration point: '+marker);
  html=html.replace(marker,()=>source);
 }
 const start=html.indexOf('const BH_RS='),end=html.indexOf('// ---- on-screen labels',start);
 if(start<0||end<0)throw Error('Missing black hole block');
 const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8');
 const block=read('black-hole.js').replace("'/* BH_FRAGMENT */'",()=>JSON.stringify(read('black-hole.frag')));
 html=html.slice(0,start)+block+'\n'+html.slice(end);
 html=html.replaceAll('bhPos.clone()','originalSkyAnchor.clone()');
 replace('<span class="nm">Black Hole</span><span class="tg">Model</span>','<span class="nm">Sagittarius A*</span><span class="tg">Black hole</span>');
 replace("blackhole:'Black Hole'", "blackhole:'Sagittarius A*'");
 replace(html.match(/blackhole:\['SUPERMASSIVE BLACK HOLE[^\n]*/)[0],`blackhole:['SUPERMASSIVE BLACK HOLE · MODEL','Sagittarius A*','The compact radio source at the centre of the Milky Way. The ray-traced model assumes a non-rotating black hole and a luminous disc. Disc orientation, brightness, colours and motion are illustrative.','Milky Way · Galactic Centre','GRAVITY Collaboration · 2022']`);
 replace('function model(k,d){',`function model(k,d){
 if(k==='blackhole')return 'GRAVITY · Galactic Centre orbit fit';`);
 replace('function readings(k){',`function readings(k){
 if(k==='blackhole')return [model(k,catalogue[k]),'Distance  8,277 pc  ·  ≈ 27,000 ly','Mass  4.297 million Suns','Schwarzschild radius  ≈ 12.7 million km','J2000 RA 266.4168°  Dec −29.0078°','Ray-traced Schwarzschild model. Size, disc, sky and time scale are illustrative.'].join('\\n');`);
 replace('function zoom(k){',`function zoom(k){
 if(k==='blackhole'){frameBlackHole();return}`);
 // Preserve the full scene composition on arrival, leaving Data accessible.
 const openData=html.match(/details\.hidden=[^;]*;ui\('pxMore'\)\.textContent=details.hidden\?[^;]*;details\.scrollTop=0;/);
 if(openData)replace(openData[0],openData[0].replace('details.hidden=',"details.hidden=k==='blackhole'||"));
 replace('function distributeLabels(){',`function distributeLabels(){
 if(follow==='blackhole')labs.blackhole.style.display='none';`);
 return html;
};

// J2000 reference coordinates from Reid & Brunthaler 2004, Table 1.
// Distance and mass from GRAVITY Collaboration 2022.
module.exports.record={
 n:'Sagittarius A*',g:'Black hole',sky:[266.41683708,-29.00781056,8277],
 massSolar:4297000,url:'https://doi.org/10.1051/0004-6361/202142465',
 positionSource:'https://doi.org/10.1086/424960'
};
