// Lightweight explorer uses the observatory's reference epoch, without initializing WebGL.
const ui=id=>document.getElementById(id),day=86400000,auKm=149597870.7,sim=Date.UTC(2026,11,26,23,58,50,816);
const positions={},details=ui('quickDetails'),names={planetx:'Planet X',blackhole:'Black Hole',pulsar:'Pulsar'};
let selected='earth';
function vector(k){
 if(k==='sun')return [0,0,0];
 const d=catalogue[k];if(!d?.ref)return null;
 const offset=d.parent?vector(d.parent):[0,0,0];
 return d.ref.slice(0,3).map((v,j)=>v+offset[j])
}
function focus(k){
 selected=k;const t=window.pxTarget(k);
 ui('name').textContent=t.name;details.textContent=t.summary;details.hidden=false;
 ui('targetLink').href=t.source;
}
window.pxTarget=(key=selected)=>{
 const d=catalogue[key],name=d?.n||names[key];
 const method=positions[key]?'JPL Horizons · fixed epoch':d?.sky?'Catalogue estimate':key==='planetx'?'Hypothetical':'Illustration';
 const summary=[method];
 if(d?.p)summary.push('Orbit · '+d.p+' days');
 if(d?.host)summary.push('Host · '+d.host+(d.host==='Kepler-16'?' binary':'')+' · '+d.au+' AU semi-major axis');
 if(d?.eccBound)summary.push('Eccentricity limit '+(d.eccBound.type==='upper'?'<':'>')+d.eccBound.value);
 if(d?.sky?.[2])summary.push('Distance · '+(d.sky[2]*3.26156).toPrecision(4)+' ly');
 if(d?.ref)summary.push((d.parent?catalogue[d.parent].n:'Sun')+' distance · '+Math.round(Math.hypot(...d.ref.slice(0,3))*auKm).toLocaleString('en-US')+' km');
 return {key,d,name,time:new Date(sim).toISOString(),summary:summary.join('\n'),source:source(d),method}
};
window.pxSeparation=(a,b)=>{
 const v=vector(a),w=vector(b);
 return v&&w?Math.round(Math.hypot(...v.map((x,i)=>x-w[i]))*auKm).toLocaleString('en-US')+' km':'Unavailable in snapshot'
};
for(const key of [...Object.keys(catalogue),...Object.keys(names)]){
 const v=vector(key);if(v)positions[key]={length:()=>Math.hypot(...v)};
 const item=document.createElement('button'),span=document.createElement('span');
 span.textContent=catalogue[key]?.n||names[key];span.className='nm';item.className='si';item.dataset.body=key;
 item.append(span);item.onclick=()=>focus(key);ui('quickTargets').append(item)
}
ui('pxHome').onclick=()=>focus('earth');focus('earth');
