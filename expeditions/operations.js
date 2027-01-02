// Small instrument exercises. Scenario inputs are separate from astronomical
// reference values. Only the selected result is written to the mission log.
const StationScience={
 water(band,efficiency){
  const ice=[.002,.019,.008][band]*300; // one 300 g split of a hypothetical core
  return {ice,grams:ice*efficiency/100}
 },
 grow(flux,hours){return flux*3600*hours/1e6}, // mol of photons per m² per Earth day
 electrolysis(rate,minutes){
  const oxygen=rate*minutes/60;
  return {oxygen,feed:oxygen*88.02/32,co:oxygen*56.02/32}
 },
 atmosphere(pressure){
  return {temperature:165*pressure**(2/7),depth:Math.log(pressure/.5)/Math.log(22/.5)}
 }
};
function fieldOperation(k,ui){
 const {id,state,sheet,node,p,row,complete,close,primary,done,approach,next,assistant}=ui;
 const model=StationScience,units='Training simulation';
 function instrument(label){
  const screen=node('canvas',null,'instrument');screen.width=720;screen.height=230;
  screen.setAttribute('role','img');screen.setAttribute('aria-label',label);
  const c=screen.getContext('2d');
  return (name,reading,foot,graph)=>{
   screen.setAttribute('aria-label',[label,name,reading,foot].join('. '));
   c.clearRect(0,0,720,230);
   c.strokeStyle='#243341';c.lineWidth=1;
   for(let j=1;j<9;j++){
    c.beginPath();c.moveTo(30,j*24+6);c.lineTo(690,j*24+6);c.stroke()
   }
   c.fillStyle='#a8ceec';c.font='bold 19px monospace';c.fillText(name,32,59,333);
   c.fillStyle='#f4f8fb';c.font='500 57px system-ui';c.fillText(reading,28,137,335);
   c.fillStyle='#abdff8';c.font='21px monospace';c.fillText(foot,30,190,340);
   c.save();c.translate(396,18);graph(c);c.restore();
  }
 }
 function control(label,min,max,step,value,format){
  const field=node('label',null,'dial'),line=node('span',label,'',field);
  const readout=node('b',null,'',line),input=node('input',null,'',field);
  Object.assign(input,{type:'range',min,max,step,value});
  input.setAttribute('aria-label',label);
  function read(){
   const v=Number(input.value);readout.textContent=format(v);input.setAttribute('aria-valuetext',format(v));
   return v
  }
  return {read,input}
 }
 function setup(a,b,draw){
  function update(){draw(a.read(),b?.read())}
  a.input.oninput=update;if(b)b.input.oninput=update;update()
 }
 function record(label,result){
  return primary(label,()=>{
   const note=result();complete(k,note);
   sheet('Recorded',units);p(note);
   const n=next();
   primary(n?'Next · '+n[1]:'Review mission log',()=>approach(n?.[0]));
   row('Back to the scene','',close);
   row('Ask SpaceMind','Discuss your findings',assistant,'sound');
  })
 }
 if(id==='moon'&&k==='vault'){
  sheet('Ice processing vault','Regolith shielding · Simulation');
  if(!done('sample')||!done('lab')){
   p('The vacuum oven needs a sealed core and its thermal assay. A lower neutron count suggests extra hydrogen, but cannot identify water ice by itself.');
   if(!done('sample'))primary('Locate the drill',()=>approach('sample'));
   else primary('Locate the sample bench',()=>approach('lab'));
   return true
  }
  p('Select a 300 g portion of the polar core. Heat it under vacuum and trap the water vapour on a cold surface.');
  const display=instrument('Three simulated sections of the core, with the selected portion highlighted');
  const depths=['0–10 cm','10–20 cm','20–30 cm'];
  const split=control('Core interval',0,2,1,1,v=>depths[v]);
  const trap=control('Assumed recovery',30,90,5,70,v=>v+'%');
  const water=()=>model.water(split.read(),trap.read());
  setup(split,trap,(i,f)=>{
   const r=model.water(i,f);
   display('WATER RECOVERED',r.grams.toFixed(2)+' g',r.ice.toFixed(2)+' g ice in sample',c=>{
    for(let j=0;j<3;j++){
     c.fillStyle=j===i?'#9bcbdf':'#344751';c.fillRect(32,9+j*59,238,53);
     for(let n=0;n<160;n++){
      const x=(Math.sin(n*98.55+j)*9999)%1,y=(Math.cos(n*31.34+j)*9999)%1;
      c.fillStyle=n%4?'#0b203c68':'#ffffff7e';c.fillRect(152+x*112,33+j*59+y*22,4+n%4,3)
     }
     c.fillStyle=j===i?'#092032':'#dbe4ef';c.font='bold 23px monospace';c.fillText(depths[j],72,j*59+43);
    }
   })
  });
  record('Heat sample and collect frost',()=>water().grams.toFixed(2)+' g of water collected from the '+depths[split.read()]+' interval at '+trap.read()+'% recovery in the simulation. The condensate still requires purification.');
  node('p','The core profile and recovery are fictional. No sample has been returned from this site. Each run compares a fresh simulated portion.','foot');
  return true
 }
 if(id==='mars'&&k==='greenhouse'){
  sheet('Hydroponics','Ares · Controlled environment');
  p('Set the grow lights for an Earth day. Try to deliver 14–18 mol/m² of light to this simulated crop in 24 hours.');
  const display=instrument('Daily photon dose and the 14 to 18 mol per square metre target zone');
  const flux=control('Photon flux',100,480,10,270,v=>v+' µmol/m²/s');
  const hours=control('Light period',8,20,1,16,v=>v+' h');
  const note=node('p',null,'answer');
  const start=record('Start nutrient circulation',()=>'Nutrients circulating at a daily light integral of '+model.grow(flux.read(),hours.read()).toFixed(1)+' mol/m²/day. Lights are set to '+hours.read()+' hours per day at '+flux.read()+' µmol/m²/s.');
  setup(flux,hours,(f,d)=>{
   const amount=model.grow(f,d);
   display('DAILY LIGHT INTEGRAL',amount.toFixed(1),'mol/m² per day',c=>{
    c.lineWidth=20;c.lineCap='round';
    for(const [a,b,col,r] of [[0,36,'#425565',86],[14,18,'#72f8bc',86],[0,amount,'#fbd486',60]]){
     c.strokeStyle=col;c.beginPath();c.arc(144,119,r,Math.PI*(.84+a*1.32/36),Math.PI*(.84+b*1.32/36));c.stroke();
    }
    c.fillStyle='#b4e9da';c.font='bold 19px monospace';c.fillText('24 h',121,127)
   });
   start.disabled=amount<14||amount>18;
   note.textContent=amount<14?'Increase the light period or flux.':amount>18?'Reduce the light dose to stay in this recipe.':'Target dose reached for this crop recipe.';
  });
  node('p','The simulated growth chamber stays at 294 K. Ideal light levels depend on the crop, variety and growth stage.','foot');
  return true
 }
 if(id==='mars'&&k==='oxygen'){
  sheet('Oxygen generator','Ares · Electrolysis simulation');
  p('Run a solid oxide electrolyser based on the MOXIE experiment. Oxygen separates from carbon dioxide supplied by the Martian atmosphere.');
  const display=instrument('Mass balance for the conversion of carbon dioxide to oxygen and carbon monoxide');
  const rate=control('Oxygen output',5,12,1,8,v=>v+' g/h');
  const time=control('Operating time',15,120,15,60,v=>v+' min');
  setup(rate,time,(r,m)=>{
   const {oxygen,co,feed}=model.electrolysis(r,m);
   display('OXYGEN PRODUCED',oxygen.toFixed(2)+' g','2 CO₂ → 2 CO + O₂',c=>{
    c.font='bold 21px monospace';
    for(const [name,value,col,i] of [['CO₂',feed,'#b5d1e7',0],['CO ',co,'#ffc780',1],['O₂ ',oxygen,'#76efcd',2]]){
     c.fillStyle=col;c.fillText(name+'    '+value.toFixed(2)+' g',10,34+62*i);
     c.fillRect(10,44+62*i,value*4,12);
    }
   });
  });
  record('Run oxygen generator',()=>{
   const {oxygen,co,feed}=model.electrolysis(rate.read(),time.read());
   state.oxygen=100;
   return 'Ideal conversion of '+feed.toFixed(2)+' g CO₂ produced '+oxygen.toFixed(2)+' g oxygen and '+co.toFixed(2)+' g carbon monoxide. The suit was refilled separately from purified reserves.';
  });
  node('p','This calculation omits startup, collection losses and unreacted gas. A separate sealed stream handles toxic carbon monoxide.','foot');
  return true
 }
 if(id==='jupiter'&&k==='scan'){
  sheet('Storm sounding','Jupiter · Simulated profile');
  p('Move through the model atmosphere by pressure. Lightning can illuminate water clouds from within. Cloud layers and discharge depths vary from storm to storm.');
  const display=instrument('Temperature estimate and relative level within a simulated Jovian storm');
  const pressure=control('Pressure',.5,22,.5,5,v=>v.toFixed(1)+' bar');
  setup(pressure,null,v=>{
   const {temperature,depth}=model.atmosphere(v);
   display('MODEL TEMPERATURE',Math.round(temperature)+' K','T ∝ pressure^(2/7)',c=>{
    const sky=c.createLinearGradient(0,0,0,192);sky.addColorStop(0,'#fff6d8');sky.addColorStop(.32,'#cf9661');sky.addColorStop(1,'#352c39');
    c.fillStyle=sky;c.fillRect(24,4,244,184);
    for(let i=0;i<20;i++){
     c.fillStyle=i%3?'#ffffff14':'#070d141f';c.beginPath();c.ellipse(140+46*Math.sin(i),10+9*i,73,7,.096*Math.sin(i*.28),0,Math.PI*2);c.fill();
    }
    c.fillStyle='#a7eaff';c.fillRect(8,4+178*depth,282,5);
   });
  });
  record('Save atmospheric profile',()=>'The dry ideal gas approximation predicts '+Math.round(model.atmosphere(pressure.read()).temperature)+' K at '+pressure.read().toFixed(1)+' bar. The probe cutoff at 22 bar is a simulation limit. Jupiter has no solid surface accessible for landing.');
  node('p','Assumes 165 K at 1 bar and a dry adiabat for a diatomic ideal gas. Logarithmic pressure scale. Try the probe uplink to see the cloud layers.','foot');
  return true
 }
 return false
}
