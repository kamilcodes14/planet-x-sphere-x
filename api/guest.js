// Planet X preview backend. Only forward the signed-in anonymous user's credentials.
const base='https://aqblctjucyxqjmylojgc.supabase.co';
module.exports=async(req,res)=>{
 res.setHeader('Cache-Control','private, no-store');
 const fail=(code,detail)=>res.status(code).json({detail});
 const origins=['planet-x-sphere-x.vercel.app',process.env.VERCEL_URL,process.env.VERCEL_BRANCH_URL].filter(Boolean).map(host=>'https://'+host);
 if(req.method!=='POST'||!origins.includes(req.headers.origin)||req.headers.origin!=='https://'+req.headers.host)return fail(403,'Use the official Planet X URL.');
 const path=req.query.action;
 if(!['research','paper-discovery','space-data'].includes(path)||typeof req.body!=='object'||!req.body||JSON.stringify(req.body).length>16000)return fail(400,'Invalid request.');
 const {authorization,apikey}=req.headers;
 if(!authorization?.startsWith('Bearer ')||!apikey?.startsWith('sb_publishable_'))return fail(401,'Guest session required.');
 const headers={authorization,apikey,'Content-Type':'application/json'};
 try{
  const auth=await fetch(base+'/auth/v1/user',{headers,signal:AbortSignal.timeout(7000)});
  if(!auth.ok||(await auth.json()).is_anonymous!==true)return fail(401,'Start a new guest session.');
  const r=await fetch(base+'/functions/v1/'+path,{method:'POST',headers,body:JSON.stringify(req.body),signal:AbortSignal.timeout(50000)});
  if(!r.headers.get('content-type')?.includes('application/json'))return fail(502,'Unexpected SpaceMind response.');
  return res.status(r.status).json(await r.json());
 }catch{return fail(503,'SpaceMind timed out. Please retry.')}
};
