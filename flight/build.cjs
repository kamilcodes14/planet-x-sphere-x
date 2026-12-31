const fs=require('node:fs');
const catalogue=require('../catalogue.cjs');
const ids={
 whirlpool:['Whirlpool Galaxy','M51',1,1.75],
 orion:['Orion Nebula','M42',6,2.12],
 crab:['Crab Nebula','M1',3,1.42],
 redspider:['Red Spider Nebula','NGC 6537',4,1.92],
 trifid:['Trifid Nebula','M20',5,1.94],
 pinwheel:['Pinwheel Galaxy','M101',0,1.8],
 triangulum:['Triangulum Galaxy','M33',0,1.85],
 ngc1300:['NGC 1300','Barred spiral',0,1.86],
 sombrero:['Sombrero Galaxy','M104',2,2]
};
function destinations(){
 const data={};
 const photos=require('../photo-data.cjs');
 for(const [k,[label,number,model,exposure]] of Object.entries(ids)){
  const {ly,url}=catalogue[k],{source,credit,telescope}=photos[k];
  data[k]={label,number,model,exposure,ly,credit,source:source||url,telescope:telescope||(k==='trifid'?'La Silla':'Hubble')};
 }
 return data;
}
module.exports=()=>{
 fs.writeFileSync('public/flight-data.js','const flightData='+JSON.stringify(destinations())+';');
 for(const f of ['flight.css','volume.js','flight.js','index.html'])fs.copyFileSync('flight/'+f,'public/'+(f==='index.html'?'flight.html':f));
};
module.exports.destinations=destinations;
