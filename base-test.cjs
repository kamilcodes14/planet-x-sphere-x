// Exercise the field instruments, interior access and remote cameras without a GPU.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const THREE=require('three'),{profile}=require('./expeditions/model');
const read=k=>fs.readFileSync('expeditions/'+k+'.js','utf8');
const {StationScience:m,fieldOperation}=vm.runInNewContext(read('operations')+';({StationScience,fieldOperation})');
const close=(x,y)=>assert.ok(Math.abs(x-y)<1e-8,x+' differs from '+y);
close(m.water(1,70).grams,3.99);
for(const i of [0,1,2])for(const efficiency of [30,70,90]){
 const {grams,ice}=m.water(i,efficiency);
 assert.ok(grams>0&&grams<=ice&&ice<300);
}
close(m.grow(270,16),15.552);
for(const rate of [5,8,12])for(const minutes of [15,60,120]){
 const {oxygen,co,feed}=m.electrolysis(rate,minutes);
 close(oxygen,rate*minutes/60);close(co+oxygen,feed);
}
close(m.atmosphere(1).temperature,165);
for(let pressure=.5;pressure<=22;pressure+=.5){
 const {depth,temperature}=m.atmosphere(pressure);
 const telemetry=Object.fromEntries(profile('jupiter',depth));
 assert.equal(telemetry.Pressure,pressure.toFixed(2)+' bar');
 assert.equal(telemetry.Temperature,Math.round(temperature)+' K');
}
const noop=()=>{};
const ctx=new Proxy({},{get:(_,k)=>String(k).endsWith('Gradient')?()=>({addColorStop:noop}):noop});
const element=()=>({getContext:()=>ctx,setAttribute:noop});
const document={createElement:element};
const makeHabitat=vm.runInNewContext(read('habitat')+';makeHabitat',{THREE,document});
const makeActivities=vm.runInNewContext(read('activities')+';makeActivities',{THREE});
function environment(id){
 const listeners={},walls=[],spots={};
 const renderer={domElement:{addEventListener:(k,fn)=>listeners[k]=fn}};
 return {id,low:true,scene:new THREE.Scene(),camera:new THREE.PerspectiveCamera(),pad:new THREE.Vector3(14,.154,21),
  height:()=>0,block:(...a)=>walls.push(a),addSpot:(k,label,...args)=>spots[k]=args,renderer,spots,walls,listeners};
}
for(const [id,key,values,expected] of [
 ['moon','vault',[2,80],/1\.92 g of water/],
 ['mars','greenhouse',[240,18],/15\.6 mol/],
 ['mars','oxygen',[9,30],/4\.50 g oxygen/],
 ['jupiter','scan',[1],/165 K at 1\.0 bar/]
]){
 const inputs=[],state={oxygen:50};let submit,note;
 const ui={id,state,done:()=>true,sheet:noop,close:noop,p:noop,
  node:k=>{const el=element();if(k==='input')inputs.push(el);return el},
  primary:(_,fn)=>submit={click:fn},row:noop,next:noop,assistant:noop,complete:(k,msg)=>{assert.equal(k,key);note=msg}};
 assert.ok(fieldOperation(key,ui));
 assert.equal(inputs.length,values.length);
 inputs.forEach((el,index)=>{el.value=values[index];el.oninput()});
 if(key==='greenhouse'){
  assert.equal(submit.disabled,false);
  inputs[0].value=100;inputs[0].oninput();assert.equal(submit.disabled,true);
  inputs[0].value=values[0];inputs[0].oninput();assert.equal(submit.disabled,false);
 }
 submit.click();assert.match(note,expected);assert.equal(state.oxygen,key==='oxygen'?100:50);
}
for(const id of ['moon','mars']){
 const env=environment(id),base=makeHabitat(env);
 if(id==='mars'){assert.equal(base.stand.vault,undefined);continue}
 assert.ok(env.spots.vault);
 const [x,z]=base.stand.vault;
 // Walk the straight route from the sample lab into the shielded room.
 for(let v=-4;v>=z;v-=.1){
  assert.ok(base.inside(x,v));
  assert.ok(!env.walls.some(([a,b,c,d])=>x>=a-.35&&x<=c+.35&&v>=b-.35&&v<=d+.35));
 }
 env.camera.position.set(x,1.64,z);base.interact('vault');base.update(1,.02);
}
for(const id of ['moon','mars','titan','europa','enceladus','pluto','mercury']){
 const env=environment(id),fx=makeActivities(env),{camera,listeners}=env;
 fx.fly(0,true);fx.dive(0);
 if(id!=='titan'&&id!=='europa'){fx.fly(.5);assert.equal(camera.position.length(),0);continue}
 const feed=id==='titan'?fx.fly:fx.dive;
 for(const q of [.01,.25,.5,.75,1]){
  feed(q);
  const telemetry=Object.fromEntries(profile(id,q));
  if(id==='europa')assert.equal(Math.round(-camera.position.y)+' m',telemetry.Depth);
  else{
   const target=new THREE.Vector3(-33-53*q,20+175*q,25-80*q);
   close(camera.position.distanceTo(target),6.55);
   assert.equal(Math.round(target.y)+' m',telemetry['Above base']);
   assert.ok(env.scene.children.some(c=>c.visible&&c.position.equals(target)));
  }
 }
 const original=camera.quaternion.clone();
 listeners.pointerdown({pointerId:1,clientX:10,clientY:20});
 listeners.pointermove({pointerId:1,clientX:310,clientY:192});feed(1);
 assert.ok(original.angleTo(camera.quaternion)>.25);
 fx.fly(0,true);fx.dive(0);feed(1);
 assert.ok(original.angleTo(camera.quaternion)<1e-5);
}
console.log('Field instruments, habitat access and remote cameras passed.');
