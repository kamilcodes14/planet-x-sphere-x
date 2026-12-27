function netState(v){document.getElementById('net').textContent=v}
async function timedFetch(url,opts={}){
 const timeout=AbortSignal.timeout(60000);
 const signal=opts.signal?AbortSignal.any([opts.signal,timeout]):timeout;
 const response=await fetch(url,{...opts,signal});
 if(response.status===401)ready=null;
 return response;
}
document.getElementById('smBtn').addEventListener('click',()=>{if(window.pxContext)inp.placeholder='Ask about '+document.getElementById('name').textContent});
