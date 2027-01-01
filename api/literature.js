// Read-only Crossref lookup, restricted to known catalogue targets.
const catalog=require('../catalogue.cjs');
module.exports=async (req,res)=>{
 const key=req.query.body;
 if(req.method!=='GET'||typeof key!=='string'||!Object.hasOwn(catalog,key))return res.status(400).json({error:'Unknown object.'});
 const d=catalog[key];
 const topic={Moon:'lunar',Exoplanet:'exoplanet',Star:'stellar',Solar:'planetary',Mission:'spacecraft',Asteroid:'asteroid',Outer:'Kuiper',Comet:'comet',Galaxy:'galaxy'}[d.g];
 const terms=d.g==='Moon'&&key!=='moon'?d.parent+' moon':topic;
 const params=new URLSearchParams({'query.title':d.n,'query.bibliographic':terms||'astronomy',filter:'type:journal-article',rows:'15',select:'title,DOI,issued,container-title'});
 try{
  const r=await fetch('https://api.crossref.org/works?'+params,{signal:AbortSignal.timeout(6500)});
  if(!r.ok)throw Error();
  const rows=(await r.json()).message.items.filter(rec=>rec.DOI&&rec.title?.[0]).map(rec=>({title:rec.title[0].replace(/<[^>]+>/g,''),year:rec.issued?.['date-parts']?.[0]?.[0],url:'https://doi.org/'+rec.DOI,journal:rec['container-title']?.[0]}));
  res.setHeader('Cache-Control','public,s-maxage=86400');
  res.json({rows});
 }catch{res.status(503).json({rows:[]})}
}
