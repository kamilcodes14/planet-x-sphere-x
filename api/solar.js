// Secondary feed when SpaceMind's weather aggregator is unavailable.
module.exports=async(req,res)=>{
 if(req.method!=='GET')return res.status(405).end();
 const host='https://services.swpc.noaa.gov';
 async function rows(path){
  const r=await fetch(host+path,{signal:AbortSignal.timeout(7500)});
  if(!r.ok)throw Error();
  const a=await r.json();if(!Array.isArray(a)||!a.length)throw Error();
  if(!Array.isArray(a[0]))return a;
  return a.slice(1).map(row=>Object.fromEntries(a[0].map((k,i)=>[k,row[i]])));
 }
 const [kp,flares]=await Promise.allSettled([rows('/products/noaa-planetary-k-index.json'),rows('/json/goes/primary/xray-flares-7-day.json')]);
 const k=kp.value?.filter(x=>x.time_tag&&Number.isFinite(parseFloat(x.Kp??x.kp??x.kp_index))).sort((a,b)=>b.time_tag.localeCompare(a.time_tag))[0];
 const events=flares.value?.filter(x=>x.max_time&&x.max_class).sort((a,b)=>b.max_time.localeCompare(a.max_time)).slice(0,5)||[];
 if(!k&&!events.length)return res.status(503).json({error:'NOAA data unavailable.'});
 res.setHeader('Cache-Control','public,s-maxage=60');
 res.json({provider:'NOAA SWPC',source:host,retrieved_at:new Date().toISOString(),latest:{kp:k?{value:Number(k.Kp??k.kp??k.kp_index),time_tag:k.time_tag}:null,flares:events},warnings:['Partial NOAA feed. Solar wind, alerts and CME records are unavailable.']})
}
