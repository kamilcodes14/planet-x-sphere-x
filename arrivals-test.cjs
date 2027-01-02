// Exercise the real voyage timers and autopilot without a GPU or a browser.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const THREE=require('three'),KestrelPilot=require('./expeditions/pilot');
const {worlds,siteOf}=require('./expeditions/model');
const catalogue=require('./catalogue.cjs');
const remoteCatalogue=Object.fromEntries(Object.entries(catalogue).filter(([,d])=>d.g==='Exoplanet'));
const read=name=>fs.readFileSync('expeditions/'+name+'.js','utf8');
const remote=vm.runInNewContext(read('remote')+';RemoteWorlds',{remoteCatalogue});
assert.equal(Object.keys(remote).length,41);
assert.match(remote.planetx.brief,/hypothetical/);
for(const [key,record] of Object.entries(remoteCatalogue)){
 assert.equal(remote[key].name,record.n);
 assert.ok(remote[key].orbital);
 assert.match(remote[key].scan,/synthetic/);
 assert.doesNotMatch(remote[key].scan,/undefined|NaN/);
}
const nothing=()=>{};
const element=()=>({dataset:{},style:{},append:nothing,replaceChildren:nothing,addEventListener:nothing,querySelector:element});
const makeVoyage=vm.runInNewContext(read('voyage')+';makeVoyage',{
 THREE,KestrelPilot,document:{body:{classList:{toggle:nothing}},createElement:element},addEventListener:nothing,
 makeApproach:()=>({space:new THREE.Scene()}),makeShip:()=>({root:new THREE.Group(),update:nothing})
});
function flight(key){
 const w=worlds[key]||remote[key],nodes={},$=name=>nodes[name]??=element();
 const scene=new THREE.Scene(),pad=new THREE.Vector3(14,.154,21);
 const env={scene,id:w.kind||key,site:siteOf(w,key),pad,camera:new THREE.PerspectiveCamera()};
 const voyage=makeVoyage(env,{
  w,key,$,show:nothing,held:new Set(),stick:{x:0,y:0},close:nothing,get:nothing,save:nothing,
  icon:nothing,returnToField:nothing,transfer:(_,fn)=>fn(),land:{wet:()=>false,height:()=>0}
 });
 return {voyage,$,tick:seconds=>{for(let i=0;i<seconds*10;i++)voyage.advance(.1)}}
}
for(const key of [...Object.keys(worlds),...Object.keys(remote)]){
 const {voyage,$,tick}=flight(key);
 const seen=new Set();
 for(let second=0;second<45&&voyage.active();second++){
  tick(1);seen.add($('vTitle').textContent);
 }
 if(['sun','blackhole','star'].includes(worlds[key]?.kind)){
  assert.match(voyage.status(),/^Orbital approach/);continue
 }
 if(key==='venus'){
  assert.equal($('vPhase').textContent,'Uncrewed probe');
  assert.ok(!seen.has('Touchdown'));continue
 }
 if(KestrelPilot.sites[key]){
  assert.ok(seen.has('Touchdown'),key);
  if(key==='earth'){assert.match(voyage.status(),/^Surface traverse/);continue}
 }else assert.ok(seen.has('Docking')&&!seen.has('Touchdown'),key);
 assert.equal(voyage.active(),false,key);
}
const {voyage,$,tick}=flight('mars');
$('vSide').onclick();tick(8);
assert.match(voyage.status(),/^Orbital approach/);
$('vSkip').onclick();tick(2);
assert.equal($('vPhase').textContent,'Crew on surface');
$('vMain').onclick();
assert.ok(!voyage.active());

// A change of destination launches once. A second selection while climbing
// replaces the pending route and cannot start a second flight.
const routes=[];
voyage.depart(()=>routes.push('Moon'),'Moon');
assert.match(voyage.status(),/^Ascent/);
tick(.6);assert.equal(routes.length,0);
voyage.depart(()=>routes.push('Saturn'),'Saturn');
tick(19);assert.deepEqual(routes,['Saturn']);
const home=flight('moon');
home.$('vSkip').onclick();home.$('vMain').onclick();
home.voyage.depart(()=>routes.push('Mars'),'Mars');
home.$('vMain').onclick();home.tick(18);
assert.deepEqual(routes,['Saturn','Mars']);

// Check the walking route in the same metre frame as the ship's rear ramp.
const makePeople=vm.runInNewContext(read('people')+';makePeople',{THREE,makeAstronaut:()=>({root:new THREE.Group(),pose:nothing})});
const team=makePeople({id:'moon'}),layer=new THREE.Scene(),pad=new THREE.Vector3(14,.154,21);
const at=t=>team.exit(layer,pad,t,t,()=>0);
assert.equal(at(1.8),undefined);
const upper=at(1.85).clone();
assert.ok(Math.abs(upper.y-pad.y-2.04)<1e-5);
for(let s=2;s<16;s+=.05){
 const lead=at(s);
 assert.ok(lead.y>=0&&lead.y<=upper.y&&lead.z>=upper.z);
 if(layer.children.length===2)assert.ok(lead.distanceTo(layer.children[1].position)>1);
}
assert.equal(layer.children.length,3);
assert.ok(Math.abs(layer.children[2].position.z-pad.z-11.55)<1e-5);
for(const actor of layer.children)assert.equal(actor.position.y,0);
team.hide();assert.ok(layer.children.every(actor=>!actor.visible));
console.log('Arrival modes, hold, skip, auto-entry and ramp clearance passed');
