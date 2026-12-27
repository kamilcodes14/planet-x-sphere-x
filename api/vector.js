const catalog=require('../catalog.json');
module.exports=async(req,res)=>{
 const d=catalog[req.query.body],jd=Number(req.query.jd);
 if(!Object.hasOwn(catalog,req.query.body)||!d?.id||d.id===10||!(jd>=2415020&&jd<2488435))return res.status(400).json({error:'Unsupported target or epoch'});
 const center=d.parent?catalog[d.parent].id:10;
 const params=new URLSearchParams({format:'json',COMMAND:"'"+d.id+"'",EPHEM_TYPE:'VECTORS',CENTER:"'500@"+center+"'",TLIST:jd.toFixed(8),OUT_UNITS:'AU-D',CSV_FORMAT:'YES',VEC_TABLE:'2',OBJ_DATA:'NO',VEC_CORR:'NONE',REF_PLANE:'ECLIPTIC',REF_SYSTEM:'ICRF'});
 try {
  const response=await fetch('https://ssd.jpl.nasa.gov/api/horizons.api?'+params,{signal:AbortSignal.timeout(18000)});
  if(!response.ok)throw Error();
  const {result}=await response.json(),line=result.split('$$SOE')[1].split('$$EOE')[0].trim().split(','),v=line.slice(2,8).map(Number);
  const name=result.match(/Target body name:\s*([^\n{]+)/)[1].trim();
  if(!name.includes('('+d.id+')')||!result.match(/Center body name:.*?\(([-0-9]+)\)/)?.[1]||Number(result.match(/Center body name:.*?\(([-0-9]+)\)/)[1])!==center||Math.abs(Number(line[0])-jd)>1e-6||v.length!==6||!v.every(Number.isFinite))throw Error();
  res.setHeader('Cache-Control','public,s-maxage=86400');res.json({name,center,jd,v});
 } catch {res.status(502).json({error:'JPL has no verified state available for this target and date. Try another date.'})}
}
