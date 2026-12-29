const catalog=require('../catalog.json');
module.exports=async(req,res)=>{
 const {body}=req.query,jd=Number(req.query.jd),windowed=req.query.window==='1';
 const d=typeof body==='string'&&Object.hasOwn(catalog,body)&&catalog[body];
 if(req.method!=='GET'||!d?.id||d.id===10||!(jd>=2415020&&jd<2488435)||windowed&&!(d.des||d.g==='Moon'))return res.status(400).json({error:'Unsupported target or epoch'});
 const center=d.parent?catalog[d.parent].id:10;
 // SPK identifiers and Horizons small-body designations are different namespaces.
 const comet=d.g==='Comet',target=d.des?(comet?'DES='+d.des+';CAP;NOFRAG;':d.des+';'):String(d.id);
 const params=new URLSearchParams({format:'json',COMMAND:"'"+target+"'",EPHEM_TYPE:'VECTORS',CENTER:"'500@"+center+"'",OUT_UNITS:'AU-D',CSV_FORMAT:'YES',VEC_TABLE:'2',OBJ_DATA:'NO',VEC_CORR:'NONE',REF_PLANE:'ECLIPTIC',REF_SYSTEM:'ICRF'});
 const minutes=d.des?360:Math.max(1,Math.min(180,Math.floor(d.p*1440/32)));
 const step=minutes/1440,start=windowed?Math.floor(jd-.5)+.5-(d.des?4:1):jd;
 const count=windowed?Math.ceil((d.des?14:4)/step):0;
 if(windowed){
  params.set('START_TIME',"'JD"+start+"'");
  params.set('STOP_TIME',"'JD"+(start+count*step+1e-7).toFixed(8)+"'");
  params.set('STEP_SIZE',"'"+minutes+" m'")
 }else params.set('TLIST',jd.toFixed(9));
 try{
  const r=await fetch('https://ssd.jpl.nasa.gov/api/horizons.api?'+params,{signal:AbortSignal.timeout(19000)});
  if(!r.ok)throw Error();
  const {result}=await r.json();
  const name=result.match(/Target body name:\s*([^\n{]+)/)?.[1].trim();
  if(!name||!(d.des?name.startsWith(d.des+(comet?'/':' ')):name.includes('('+d.id+')'))||
     !result.match(/Center body name:.*/)?.[0].includes('('+center+')')||!result.includes('Ecliptic of J2000.0')||!result.includes('GEOMETRIC cartesian states')||!result.includes('AU-D')||!result.includes('$$EOE'))throw Error();
  const v=result.split('$$SOE')[1].split('$$EOE')[0].trim().split('\n').map((line,i)=>{
   const cells=line.split(','),row=cells.slice(2,8).map(x=>x.trim()?Number(x):NaN);
   if(!(Math.abs(Number(cells[0])-start-i*step)<1e-8)||row.length!==6||!row.every(Number.isFinite))throw Error();
   return row
  });
  if(v.length!==count+1)throw Error();
  res.setHeader('Cache-Control','public,s-maxage=21600');
  res.json(windowed?{name,center,start,step,v}:{name,center,jd,v:v[0]})
 }catch{res.status(502).json({error:'No validated JPL state for this target and time.'})}
}
