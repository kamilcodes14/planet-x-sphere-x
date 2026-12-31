const catalog=require('../catalogue.cjs');
module.exports=async(req,res)=>{
 const key=req.query.body;
 const sky=typeof key==='string'&&Object.hasOwn(catalog,key)&&catalog[key].sky;
 if(req.method!=='GET'||!sky)return res.status(400).json({error:'Select a sky target.'});
 const [ra,dec]=sky,source='https://mast.stsci.edu/portal/Mashup/Clients/Mast/Portal.html';
 const tess='https://mast.stsci.edu/tesscut/api/v0.1/sector?'+new URLSearchParams({ra,dec,radius:.05});
 const hst='https://hst.esac.esa.int/tap-server/tap/sync?'+new URLSearchParams({
  REQUEST:'doQuery',LANG:'ADQL',FORMAT:'json',
  QUERY:"SELECT TOP 10 obs_id,instrument_name,target_name,t_exptime FROM ivoa.obscore WHERE 1=CONTAINS(POINT('ICRS',s_ra,s_dec),CIRCLE('ICRS',"+ra+","+dec+",0.05))"
 });
 async function query(url,field){
  const r=await fetch(url,{signal:AbortSignal.timeout(8000)});
  if(!r.ok)throw Error();
  const rows=(await r.json())[field];
  if(!Array.isArray(rows))throw Error();
  return rows
 }
 const request={service:'Mast.Caom.Cone',params:{ra,dec,radius:.05},format:'json',pagesize:20,page:1};
 const body=new URLSearchParams({request:JSON.stringify(request)});
 const host='https://mast.stsci.edu/api/v0/invoke';
 const backup=Promise.allSettled([query(tess,'results'),query(hst,'data')]);
 try{
  const result=await Promise.any([false,true].map(async get=>{
   const r=await fetch(get?host+'?'+body:host,{...(get?{}:{method:'POST',body}),signal:AbortSignal.timeout(8500)});
   if(!r.ok)throw Error();
   const a=await r.json();
   if(!Array.isArray(a.data)||a.status!=='COMPLETE')throw Error();
   return a.data
  }));
  const rows=result.map(r=>({target:r.target_name,obsid:r.obsid,collection:r.obs_collection,instrument:r.instrument_name,exposure_s:r.t_exptime}));
  res.setHeader('Cache-Control','public,s-maxage=1800');
  return res.json({rows,provider:'STScI MAST',retrieved_at:new Date().toISOString(),source})
 }catch{ /* Report narrower coverage below. */ }
 const [a,b]=await backup;
 if(!a.value&&!b.value)return res.status(503).json({error:'Archives unavailable'});
 const rows=[],links=[];
 if(a.value){
  links.push(['MAST TESSCut sector coverage',tess]);
  for(const r of a.value.slice(0,4))rows.push({target:'TESS coverage',collection:'Sector '+r.sector,instrument:'Camera '+r.camera+' CCD '+r.ccd})
 }
 if(b.value){
  links.push(['ESA Hubble archive',hst]);
  for(const [obsid,instrument,target,exposure_s] of b.value)rows.push({obsid,instrument,target,exposure_s,collection:'HST'})
 }
 res.setHeader('Cache-Control','public,s-maxage=1800');
 return res.json({rows,provider:'Partial archive search',links,source,retrieved_at:new Date().toISOString(),warnings:['Full MAST search unavailable. '+(a.value?'TESS coverage is not a detection. ':'TESS coverage unavailable. ')+(b.value?'Hubble results use observation centres only.':'Hubble results unavailable.')]})
}
