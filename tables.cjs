const fs=require('node:fs'),z=require('node:zlib');
const tables={};
for(const f of fs.readdirSync('horizons').filter(f=>f.endsWith('.b64'))){
 const bytes=Buffer.from(fs.readFileSync('horizons/'+f,'ascii'),'base64');
 const data=JSON.parse(z.gunzipSync(bytes));
 for(const [id,s] of Object.entries(data)){
  if(tables[id]||!(s.step>0)||!Number.isFinite(s.start)||s.v.length<2||!s.v.every(row=>row.length===6&&row.every(Number.isFinite)))throw Error('Invalid JPL series '+id);
  tables[id]=s
 }
}
module.exports=tables
