// Read-only fixed-size windows. All JDs and sample intervals are TDB.
const catalog=require('../catalog.json');
module.exports=async(req,res)=>{
 const {body,date}=req.query;
 const d=typeof body==='string'&&Object.hasOwn(catalog,body)&&catalog[body];
 const ms=Date.parse(date+'T00:00:00Z');
 if(req.method!=='GET'||d?.g!=='Mission'||typeof date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(ms)||ms<Date.UTC(1977,8,5)||ms>=Date.UTC(2100,0))return res.status(400).json({error:'Invalid mission or date'});
 const center=d.parent?catalog[d.parent].id:10,leo=!['jwst','voyager1'].includes(body);
 const start=ms/86400000+2440587.5,step=leo?1/480:1,count=leo?480:1;
 const params=new URLSearchParams({format:'json',COMMAND:"'"+d.id+"'",EPHEM_TYPE:'VECTORS',CENTER:"'500@"+center+"'",START_TIME:"'"+date+"'",STOP_TIME:"'"+new Date(ms+86400000).toISOString().slice(0,10)+"'",STEP_SIZE:leo?"'3 m'":"'1 d'",OUT_UNITS:'AU-D',CSV_FORMAT:'YES',VEC_TABLE:'2',OBJ_DATA:'NO',VEC_CORR:'NONE',REF_PLANE:'ECLIPTIC',REF_SYSTEM:'ICRF'});
 try{
  const r=await fetch('https://ssd.jpl.nasa.gov/api/horizons.api?'+params,{signal:AbortSignal.timeout(19000)});
  if(!r.ok)throw Error();
  const {result}=await r.json();
  if(!result.match(/Target body name:.*/)?.[0].includes('('+d.id+')')||!result.match(/Center body name:.*/)?.[0].includes('('+center+')')||!result.includes('Ecliptic of J2000.0')||!result.includes('GEOMETRIC cartesian states')||!result.includes('AU-D')||!result.includes('$$EOE'))throw Error();
  const v=result.split('$$SOE')[1].split('$$EOE')[0].trim().split('\n').map((line,i)=>{
   const cells=line.split(','),row=cells.slice(2,8).map(x=>parseFloat(x));
   if(!(Math.abs(Number(cells[0])-start-i*step)<1e-8)||row.length!==6||!row.every(Number.isFinite))throw Error();
   return row
  });
  if(v.length!==count+1)throw Error();
  res.setHeader('Cache-Control','public,s-maxage=3600');
  res.json({start,step,v,center,id:d.id})
 }catch{res.status(503).json({error:'No verified Horizons data for this day.'})}
}
