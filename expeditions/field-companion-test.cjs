// Tests the local guidance logic independently of WebGL and speech services.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {worlds,sites}=require('./model.js'),Pilot=require('./pilot.js');
const read=name=>fs.readFileSync(__dirname+'/'+name+'.js','utf8');
const context={};
vm.runInNewContext(read('voyage')+'\n'+read('copilot'),context);
const {fieldDestination,fieldPromptKind,fieldWarning,landingCue}=context;

for(const [query,id,site] of [
 ['Go to the Moon','moon'],['Visit Jupiter','jupiter'],['Go to Jezero Crater','mars','jezero'],
 ['Land near Olympus Mons','mars','olympus'],['मुझे मंगल पर ले जाओ','mars'],['Chand par chalo','moon']
]){
 const option=fieldDestination(query,worlds,sites);
 assert.equal(option?.key,id,query);assert.equal(option?.site,site);
}
for(const query of ['Jupiter gravity','What is the Moon made of?','Can we land on Jupiter?','Why visit the Moon?','The Moon has no oceans.']){
 assert.equal(fieldDestination(query,worlds,sites),undefined)
}
for(const [query,kind] of [['What am I looking at?','view'],['ये क्या है','view'],['ab kya','next'],['gravity kitni hai','gravity'],
 ['Check flight status','flight'],['How do I brake?','flight'],['How fast am I descending?','flight']]){
 assert.equal(fieldPromptKind(query),kind,query)
}
const danger={survival:true,state:{oxygen:20,charge:17,dose:87}};
assert.equal(fieldWarning(danger).move,'airlock');
assert.equal(fieldWarning({...danger,indoors:true}).move,'power');
assert.equal(fieldWarning({...danger,indoors:true,orb:true}).move,'repair');
assert.match(fieldWarning({storm:true,driving:true}).message,/rover/);
assert.equal(fieldWarning({}),null);
const vehicle=Pilot.create('moon');
for(let i=0;i<1000&&!vehicle.state.landed;i++){
 vehicle.advance(.025);assert.equal(landingCue(vehicle.state),'')
}
const craft=vehicle.reset();
craft.manual=true;
while(craft.h>1&&!landingCue(craft))vehicle.advance(.01);
assert.match(landingCue(craft),/^Brake/);assert(craft.h>0);
assert.match(landingCue({...craft,h:12,v:-.4,gear:1,x:2}),/Off target/);
assert.match(landingCue({...craft,h:12,v:-.4,gear:1,vz:2}),/sideways/);
console.log('Field suggestions, language intents, survival alerts and manual braking cues passed');
