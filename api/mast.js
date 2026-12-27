const catalog=require('../catalog.json');
module.exports=async(req,res)=>{
 const key=req.query.body;
 const sky=typeof key==='string'&&Object.hasOwn(catalog,key)&&catalog[key].sky;
 if(req.method!=='GET'||!sky)return res.status(400).json({error:'Select a sky target.'});
 const [ra,dec]=sky,source='https://mast.stsci.edu/portal/Mashup/Clients/Mast/Portal.html';
 const request={service:'Mast.Caom.Cone',params:{ra,dec,radius:.05},format:'json',pagesize:20,page:1};
 const body=new URLSearchParams({request:JSON.stringify(request)});
 const host='https://mast.stsci.edu/api/v0/invoke';
 try{
  const result=await Promise.any([false,true].map(async get=>{
   const r=await fetch(get?host+'?'+body:host,{...get?{}:{method:'POST',body},signal:AbortSignal.timeout(8500)});
   if(!r.ok)throw Error();
   const a=await r.json();
   if(!Array.isArray(a.data)||a.status!=='COMPLETE')throw Error();
   return a.data
  }));
  const rows=result.map(r=>({target:r.target_name,obsid:r.obsid,collection:r.obs_collection,instrument:r.instrument_name,exposure_s:r.t_exptime}));
  res.setHeader('Cache-Control','public,s-maxage=1800');
  return res.json({rows,provider:'STScI MAST',retrieved_at:new Date().toISOString(),source})
 }catch{return res.status(503).json({error:'MAST unavailable'})}
}
