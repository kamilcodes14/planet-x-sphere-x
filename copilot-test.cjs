// Exercise the optional browser interfaces without a microphone or a network service.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const {Vector3,Matrix4}=require('three');
const events={},asked=[],said=[],storage={},messages=[];
const listen=(event,handler)=>events[event]=handler;
const doc={hidden:false,addEventListener:listen};
let current;
class Recognition {
 start(){current=this}
 abort(){this.aborted=true;this.onend()}
 stop(){this.stopped=true;this.onend()}
 result(transcript,isFinal){
  const r=[{transcript}];r.isFinal=isFinal;this.onresult({resultIndex:0,results:[r]})
 }
}
class Utterance {constructor(text){this.text=text}}
const browser={SpeechSynthesisUtterance:Utterance,SpeechRecognition:Recognition,
 speechSynthesis:{speak:m=>said.push(m.text),cancel:()=>{}}};
const context={window:browser,document:doc,addEventListener:listen,SpeechSynthesisUtterance:Utterance};
vm.runInNewContext(fs.readFileSync('expeditions/copilot.js','utf8'),context);
const hooks={get:k=>storage[k],save:(k,v)=>storage[k]=v,toast:t=>messages.push(t)};
const pilot=context.makeCopilot(hooks);
const nodes=[],input={};
function node(type,textContent,cls){
 const el={type,textContent,cls,isConnected:true,setAttribute(k,v){this[k]=v}};
 nodes.push(el);return el
}
pilot.controls(node,{},input,(q,spoken)=>asked.push([q,spoken]),false);
const find=t=>nodes.find(n=>n.textContent===t);
const mic=find('Ask by voice'),toggle=find('Speak guidance');
pilot.callout('Quiet');assert.equal(said.length,0);
toggle.onclick();assert.equal(storage['px-flight-speech'],true);
pilot.callout('Speed 2 m/s [1]');assert.match(said.at(-1),/2 metres per second/);
assert(!said.at(-1).includes('[1]'));
mic.onclick();assert.equal(mic['aria-pressed'],'true');
current.result('What is',false);assert.equal(input.value,'What is');assert.equal(asked.length,0);
current.result(' What is this? ',true);current.result('repeat',true);
assert.deepEqual(asked,[['What is this?',true]]);assert(current.stopped);
mic.onclick();current.onerror({error:'not-allowed'});
assert.match(nodes.find(n=>n.cls==='radioStatus').textContent,/blocked/);
mic.onclick();doc.hidden=true;events.visibilitychange();assert(current.aborted);
assert.equal(mic['aria-pressed'],'false');assert.equal(mic.textContent,'Ask by voice');
current.result('ignored',true);assert.equal(asked.length,1);
doc.hidden=false;mic.onclick();find('Stop audio').onclick();assert(current.aborted);
assert.match(pilot.recall(),/No surveys/);
storage['px-kestrel-log-1']={cargo:{old:{name:'Mars',site:'Jezero',lab:'Basalt'},
 newer:{name:'Moon',site:'Shackleton',latest:'vault',vault:'1.68 g simulated water'}}};
assert.match(pilot.recall(),/2 sites.*1.68 g.*Basalt/);
context.window={};nodes.length=0;
const fallback=context.makeCopilot(hooks);fallback.controls(node,{},input,()=>{},false);
assert(!fallback.voiceAvailable&&!find('Ask by voice'));assert(nodes.some(n=>/type a question/.test(n.textContent)));
const view={w:{},camera:{matrixWorldInverse:new Matrix4()},spots:{
 behind:{p:new Vector3(0,0,5)},hidden:{p:new Vector3(0,0,-3),hidden:true},
 ship:{p:new Vector3(.09,0,-9),label:'Kestrel',d:9,k:'lander'}}};
assert.equal(context.explainFieldView(view).move,'lander');
assert.match(context.explainFieldView({...view,crew:2}).answer,/science officer/);
assert.equal(context.explainFieldView({...view,view:'In flight'}).answer,'In flight');
console.log('SpaceMind speech lifecycle, typed fallback, archive recall and field of view passed');
