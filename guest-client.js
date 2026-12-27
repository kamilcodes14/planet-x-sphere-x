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
function bodyNote(){
 const title=document.getElementById('name').textContent;
 const text=document.getElementById('desc').textContent;
 return title&&text?title+' · '+text:'';
}
function guestFailure(error,holder,question,key,note){
 const limited=/rate limit|too many requests|provider is unavailable/i.test(error?.message||'');
 const detail=limited?'The research provider is busy. Try again shortly.':'Live research unavailable. '+(error?.message||'Please retry.');
 connectionLabel(limited?'SpaceMind · Provider busy':'SpaceMind · Retry available');
 holder.querySelector('.sm-text').textContent=detail+(note?'\n\nFrom the original observatory guide\n'+note:'');
 holder.classList.remove('sm-status');
 const retry=document.createElement('button');retry.className='sm-chip';retry.textContent='Retry';
 retry.onclick=()=>{if(busy)return;retry.remove();send(question,true,key,note)};
 holder.appendChild(retry);
}
