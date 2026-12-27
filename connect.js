function netState(v){document.getElementById('net').textContent=v}
async function timedFetch(url,opts={}){
 const timeout=AbortSignal.timeout?.(60000);
 const signal=opts.signal&&timeout&&AbortSignal.any?AbortSignal.any([opts.signal,timeout]):opts.signal||timeout;
 const dest=new URL(typeof url==='string'?url:url.url||url);
 if(dest.origin===SUPABASE_URL&&dest.pathname.startsWith('/functions/v1/'))url='/api/guest?action='+encodeURIComponent(dest.pathname.split('/').pop());
 const response=await fetch(url,{...opts,signal});
 if(response.status===401)ready=null;
 return response;
}
document.getElementById('smBtn').addEventListener('click',()=>{if(window.pxContext)inp.placeholder='Ask about '+document.getElementById('name').textContent});
