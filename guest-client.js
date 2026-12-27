async function timedFetch(url,opts={}){
 const timeout=AbortSignal.timeout?.(65000);
 const signal=opts.signal&&timeout&&AbortSignal.any?AbortSignal.any([opts.signal,timeout]):opts.signal||timeout;
 const dest=new URL(typeof url==='string'?url:url.url||url);
 if(dest.origin===SUPABASE_URL&&dest.pathname.startsWith('/functions/v1/'))url='/api/guest?action='+encodeURIComponent(dest.pathname.split('/').pop());
 const response=await fetch(url,{...opts,signal});
 if(response.status===401)ready=null;
 return response;
}
var queuedOverview=null, focusingFromQuestion=false;
function followQuestion(q){
  focusingFromQuestion=true;
  try{return focusScene(q)}finally{focusingFromQuestion=false}
}
function connectionLabel(message){
 document.querySelector('#smPanel .sm-note').textContent=message;
}
