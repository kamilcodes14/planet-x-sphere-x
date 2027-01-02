// node crew-test.cjs — exercise the real Three.js rigs without WebGL.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const THREE=require('three'),V=THREE.Vector3;
const source=['astronaut','crewmate','people'].map(name=>fs.readFileSync('expeditions/'+name+'.js','utf8')).join('\n');
const {makeAstronaut,makeCrewmate,makePeople}=vm.runInNewContext(source+';({makeAstronaut,makeCrewmate,makePeople})',{THREE});
const suit=makeAstronaut(),pilot=makeCrewmate({low:true,number:2});
const near=(a,b,epsilon=.00001)=>assert.ok(Math.abs(a-b)<epsilon,a+' != '+b);
function soles(model,options){
 model.pose(options);model.root.updateMatrixWorld(true);
 const eva=model===suit,clearance=[];
 for(const side of ['Left','Right']){
  const foot=model.root.getObjectByName(side+(eva?' boot':' shoe'));
  for(const z of eva?[-.09,.218]:[-.081,.157]){
   const v=foot.localToWorld(new V(0,eva?-.115:-.084,z));
   clearance.push(v.y-v.z*Math.tan(options.slope||0));
  }
 }
 return Math.min(...clearance)
}
// At least one boot stays on the ramp. Low gravity adds a short flight
// phase on level terrain, and seated boots stay above the rover's deck.
for(const slope of [0,-.458,.2])for(let j=0;j<100;j++){
 for(const model of [suit,pilot])near(soles(model,{slope,walk:1,cycle:j/100}),0);
}
assert.ok(soles(suit,{walk:1,cycle:.46,light:.95,stride:1.59})>.025);
for(const driver of [true,false])near(soles(suit,{seated:true,driver}),.993,.002);
near(soles(suit,{gesture:'service'}),0);
pilot.pose({t:1});
const lips=pilot.root.getObjectByName('Lip aperture'),closed=lips.scale.y;
pilot.pose({t:1,talking:true,attentive:true});
assert.ok(lips.scale.y>closed);
pilot.pose({t:2});
near(lips.scale.y,closed);

const camera=new THREE.PerspectiveCamera(),scene=new THREE.Scene(),bridge=new THREE.Group();
const pad=new V(14,.154,21),height=()=>0;
const people=makePeople({id:'moon',camera,scene,pad,height,low:true});
people.passengers(bridge,1);
assert.equal(bridge.children.length,2);
for(const actor of bridge.children){
 near(Math.abs(actor.position.x),1.33);
 near(actor.rotation.y,Math.PI);
 const brow=actor.getObjectByName('Brows').getWorldPosition(new V());
 assert.ok(brow.y>1.26&&brow.y<1.5);
}
people.hide();
assert.ok(bridge.children.every(a=>!a.visible));
for(const [t,count] of [[1,0],[3,1],[5,2],[16,3]]){
 people.hide();people.exit(scene,pad,t,t,height);
 assert.equal(scene.children.filter(a=>a.visible).length,count);
}
const astronaut=n=>scene.getObjectByName('Kestrel EVA '+n);
people.arrive(pad);
const [x,z]=people.spawn(),pos=new V(x,0,z),rover=new THREE.Group();
near(astronaut(3).position.distanceTo(pos),0);
const base={rover,inside:()=>false};
rover.position.set(-5.6,0,9);
let time=0;
function frame(options={}){
 camera.position.copy(pos);camera.position.y+=1.64;
 people.field({t:time+=.1,pos,base,yaw:0,pitch:.035,lift:0,blocked:()=>false,follow:true,...options});
}
frame();
assert.ok(astronaut(3).visible);
frame({blocked:()=>true});
assert.ok(!astronaut(3).visible,'Use helmet view at a wall');
assert.equal(people.order(1),'work');
assert.equal(people.order(1,'stay'),true);
const teammate=astronaut(1),initial=teammate.position.clone();
for(let j=0;j<60;j++){pos.z+=.12;frame()}
near(teammate.position.distanceTo(initial),0);
assert.ok(people.order(1,'follow'));
for(let j=0;j<60;j++)frame();
assert.ok(teammate.position.distanceTo(pos)<3);
camera.lookAt(teammate.position.clone().add(new V(0,1.2,0)));
camera.updateMatrixWorld();
assert.equal(people.pick({x:0,y:0}),1);
pos.copy(rover.position);
rover.rotation.y=.71;
frame({driving:true});
near(teammate.position.distanceTo(astronaut(3).position),.96);
near(teammate.rotation.y,rover.rotation.y+Math.PI);
scene.updateMatrixWorld(true);rover.updateMatrixWorld(true);
for(const side of ["Left","Right"]){
 const glove=astronaut(3).getObjectByName(side+" glove");
 const hand=rover.worldToLocal(glove.localToWorld(new V(0,-.134,.018)));
 near(hand.y,1.58,.03);near(hand.z,-1,.025);
}
frame();
assert.ok(teammate.position.distanceTo(pos)<3);
frame({base:{rover,inside:()=>true}});
assert.ok(!astronaut(3).visible);
assert.ok(scene.getObjectByName('Kestrel crew 1').visible);
console.log('Crew checks passed for ramp walking, low gravity, speech, passenger seats, landing, orders, camera and rover.');
