const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const reqHandler=require('./api/guest.js');
async function verify(){
 let calls=0;
 const oldFetch=global.fetch;
 global.fetch=async()=>{calls++;return Response.json(calls%2===1?{is_anonymous:true}:{answer:'ok'})};
 const host='planet-x-sphere-x.vercel.app';
 const check=async(origin,host)=>{
  const res={setHeader(){},status(n){this.code=n;return this},json(){return this.code}};
  return reqHandler({headers:{origin,host,authorization:'Bearer test',apikey:'sb_publishable_test'},body:{question:'test'},query:{action:'research'},method:'POST'},res)
 };
 assert.equal(await check('https://'+host,host),200);
 assert.equal(await check('https://other.invalid',host),403);
 assert.equal(await check('https://other.invalid','other.invalid'),403);
 assert.equal(calls,2);global.fetch=oldFetch;
 const context=vm.createContext({items:()=>[],console,document:{},window:{},cleaned:[],values:require('./catalogue.cjs')});
 vm.runInContext(fs.readFileSync('spacemind.js','utf8')+'\nObject.assign(globalThis,{unique,relevant,period,trimAnswer,questionFor})',context);
 const first=await vm.runInContext("var chatId=null; async function initialize(){chatId='unit'}; var client={functions:{invoke:async (path,opts)=>({data:opts.body})}};callService('research',{question:'ok'})",context);
 assert.equal(first.chat_id,'unit');
 const t={key:'europa',name:'Europa',d:context.values.europa};
 context.window.pxTarget=()=>({name:'Jupiter'});
 assert.match(context.period(t).answer,/Europa orbits Jupiter in about 3.551181/);
 const europa=context.localAnswer({t,q:'What evidence supports an ocean under the ice?'});
 assert.match(europa.answer,/indirect evidence/);
 assert.equal(europa.citations.length,2);
 const linked=(key,q)=>context.localAnswer({t:{key,d:context.values[key],name:context.values[key]?.n},q});
 assert.match(linked('pluto','What is the gravity of Pluto?').answer,/0.6158/);
 assert.match(linked('planetx','How far away is Planet X?').answer,/unconfirmed/);
 assert.match(linked('mars','What evidence supports ancient rivers?').answer,/Deltas/);
 assert.match(linked('earth','Why is the sky blue?').answer,/Rayleigh/);
 context.window.pxTarget=key=>({key,d:context.values[key],name:context.values[key].n,summary:'test'});
 const comparison=await context.window.pxFieldAsk('moon','How does the Moon’s gravity compare to Earth?','Training, polar site');
 assert.match(comparison.answer,/16.5% of Earth/);
 assert.ok(comparison.citations.some(c=>/gravitational parameters/.test(c.source_file)));
 assert.match(linked('moon','What evidence did LCROSS find for water ice on the Moon?').answer,/Cabeus/);
 assert.match(linked('mars','How does MOXIE make oxygen?').answer,/electrolysis/);
 assert.match(linked('jupiter','Can we land on Jupiter?').answer,/no solid surface/);
 assert.equal(context.relevant({title:'Lunar rocks',url:'https://www.instagram.com/p/1'},context.window.pxTarget('moon')),false);
 let query='';
 context.client.functions.invoke=async(path,opts)=>{
  query=opts.body.question;
  return {data:{answer:'See the reference [1].',citations:[{title:'Moon formation',url:'https://science.nasa.gov/moon/formation/'}]}}
 };
 await context.window.pxFieldAsk('moon','How did the Moon form?','simulated oxygen 83%');
 assert.doesNotMatch(query,/Observatory,|simulated oxygen/);
 await context.window.pxFieldAsk('moon','Explain my instrument readings','simulated oxygen 83%');
 assert.match(query,/simulated oxygen 83%/);
 context.window.pxJulian=()=>2461401.5;
 context.window.pxTarget=()=>({name:'Jupiter',d:{id:599}});
 context.AbortSignal=AbortSignal;
 const vector={center:599,jd:2461401.5,v:[.004,0,0,0,.01,0]};
 context.fetch=async()=>({ok:true,json:async()=>vector});
 const xyz=await context.live('horizons',t);
 assert.match(xyz.answer,/Jupiter-relative/);
 vector.center=10;
 await assert.rejects(context.live('horizons',t),/Mismatched/);
 const good={title:'Infrared spectra of Europa surface ice',url:'https://example.org/ice'};
 const bad={title:'Emission lines in young stellar objects',url:'https://example.org/other'};
 const r=context.trimAnswer({answer:'Ice【2†L12-L18】.',citations:[bad,good,good]},t);
 assert.equal(context.trimAnswer({answer:'Ice[1][2]',citations:[good,good]},t).answer,'Ice[1]');
 assert.equal(r.citations.length,1);assert.equal(r.answer,'Ice[1].');
 assert.equal(context.trimAnswer({answer:'Ice (sources 1, 2). Ice (source 1).',citations:[bad,good]},t).answer,'Ice [1]. Ice.');
 assert.equal(context.relevant(bad,t),false);
 assert.equal(context.relevant({title:'Political history of Europa'},t),false);
 assert.equal(context.relevant({title:'Ross 128 b spectroscopy'}, {key:'exo39',name:'Ross 128 b',d:context.values.exo39}),true);
 assert.equal(context.relevant({title:'A search for dark matter in neutron stars'}, {key:'exo39',name:'Ross 128 b',d:context.values.exo39}),false);
 console.log('Origin simulation, source filtering, duplicate removal, citation remapping and moon period passed')
}
verify().catch(e=>{console.error(e);process.exitCode=1});
