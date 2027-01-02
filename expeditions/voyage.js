// Same touchdown tolerances as KestrelPilot. At maximum thrust the engine
// provides g + 6 m/s², hence a net braking acceleration of 6 m/s² without
// aerodynamic assistance. Warn early to leave a short reaction interval.
function landingCue(s){
 if(!s.manual||s.landed)return '';
 const down=Math.max(0,-s.v),brakeDistance=Math.max(0,(down*down-2.4**2)/12);
 if(down>2.4&&s.h<brakeDistance+down*.9)return 'Brake now · Hold thrust';
 if(s.fuel<8)return 'Low propellant · Consider abort';
 if(Math.hypot(s.x,s.z)>1.8)return 'Off target · Steer toward centre';
 if(s.h<20&&Math.hypot(s.vx,s.vz)>1.25)return 'Reduce sideways speed';
 if(s.h<50&&s.gear<1)return 'Check landing gear';
 return ''
}
// The same vehicle moves between the orbital scene and the local field.
// Cabin geometry is a separate render pass, so its windows show the flight.
function makeVoyage(env,ui){
 const {scene,renderer,camera,site,id,low}=env;
 const {w,key,base,land,$,show,held,stick,close,sheet,p,row,primary,datum,h,toast,get,save,transfer}=ui;
 const T=THREE,V=T.Vector3,sat=x=>T.MathUtils.clamp(x,0,1),smooth=x=>sat(x)**2*(3-2*sat(x));
 const orbit=makeApproach(env,base),{space,dock}=orbit;
 const ship=makeShip({...env,id:id==='venus'?'earth':id,scene:space}),pilot=KestrelPilot.create(id,100,site.id);
 const ground=!!pilot.orbitKm,aux=id==='earth'||id==='venus',robot=pilot.robot,stellar=['sun','star','blackhole'].includes(id);
 const pad=aux?new V(0,0,0):env.pad;
 const port=id==='earth'?'Cape Canaveral':robot?'Venera 13 plains':site.name;
 const archiveKey='px-kestrel-log-1',record=get(archiveKey)||{events:[],cargo:{},flights:0};
 const bridge=new T.Scene(),eye=new T.PerspectiveCamera(65,1,.04,120),person=new V();
 const keysLabel=$('keys').innerHTML,mapLabel=$('mapButton').innerHTML,logLabel=$('log').innerHTML;
 const locationKey=key+'/'+site.id;
 let phase='',clock=0,time=0,rate=1,view='external',fault=false,burn=false,rot=0,tilt=0,zoom=1;
 let terrain=land,exterior=scene,interior,yaw=0,pitch=0,selected='',parked=false,moored=false,manual=false,logTimer=-1,arrival='',ascendFuel=100;
 let state=pilot.state,anchor=pad.clone(),returnHeight=0;
 const cityWalls=[];
 const countdown=3.8,handOff=aux?11.7:15.9;
 const reduced=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
 let nextTrip=null,freshLanding=false,seated=false,gearCalled=false;
 const radio=text=>ui.callout?.(text);
 let lastCue='',lastCueTime=-Infinity;
 let autoStart=false,autoExit=false,briefing=false;
 function hold(){
  autoStart=briefing=false;close();refresh()
 }
 const steps={orbit:'Orbital approach',entry:'Approach burn',descent:'Final descent',landed:'Touchdown',ascent:'Ascent',depart:'Orbital insertion',docking:'Rendezvous',flyby:'Instrument pass',cabin:'Inside Kestrel',eva:'Surface traverse',abort:'Return to safety'};
 const active=()=>phase!=='field',moving=()=>['entry','descent','ascent','depart','docking','flyby','abort'].includes(phase);
 const inSpace=()=>['orbit','entry','depart','flyby','docking'].includes(phase)||phase==='cabin'&&!parked;
 const shipName='KESTREL 01',seat=()=>view==='pilot'||view==='passenger'||phase==='cabin';
 function remember(text){
  record.events.unshift({name:w.name,site:ground?port:w.zone,text});record.events.length=Math.min(record.events.length,60);
  save(archiveKey,record);
 }
 const measurements={sample:'Sample',lab:'Analysis',scan:'Scan',probe:'Remote instrument',vault:'Ice recovery',greenhouse:'Hydroponics',oxygen:'Life support'};
 function collect(task,note){
  if(Object.hasOwn(measurements,task)){
   const item=record.cargo[locationKey]||{name:w.name,site:ground?port:w.zone};
   item[task]=note;item.latest=task;
   delete record.cargo[locationKey];record.cargo[locationKey]=item;
   remember(task==='lab'?'Lab results archived':task==='sample'?'Survey sample secured':'Instrument data saved');
  }
 }
 const count=()=>Object.keys(record.cargo).length;
 function ensureGround(){
  if(terrain||!ground)return;
  exterior=new T.Scene();
  const sun=new T.DirectionalLight(0xfff9f3,1),hemi=new T.HemisphereLight(0xbdeaff,0xab9580,.6);
  sun.castShadow=true;sun.shadow.mapSize.setScalar(low?1024:2048);
  Object.assign(sun.shadow.camera,{near:.2,far:500,left:-45,right:45,top:45,bottom:-45});
  sun.shadow.camera.updateProjectionMatrix();sun.shadow.bias=-.00015;sun.shadow.normalBias=.025;
  exterior.add(sun,hemi,sun.target);
  const fieldSite={name:port,lat:robot?-7.5:28.49,lon:robot?303:279.46};
  terrain=makeTerrain({...env,scene:exterior,site:fieldSite,lights:{sun,hemi},block:(...b)=>cityWalls.push(b)});
 }
 function vehicle(){
  if(!interior)interior=makeCabin({scene:bridge,camera:eye,low});
  return interior;
 }
 function set(key){
  autoStart=autoExit=briefing=false;
  phase=key;clock=0;$('stage').style.opacity='1';held.clear();rot=tilt=0;zoom=1;burn=false;
  document.body.classList.toggle('flying',active());show('voyage',active());
  show('shipButton',!active());$('vMain').disabled=false;$('keys').innerHTML=active()?'Drag to look · C camera · M controls':keysLabel;
  $('mapButton').innerHTML=active()?ui.icon('map')+'Flight plan':mapLabel;
  $('log').innerHTML=active()?ui.icon('book')+'Archive<span hidden id="count"></span>':logLabel;
  if(['landed','orbit','cabin','eva','field'].includes(key))rate=1;
  if(key==='orbit'){
   parked=moored=fault=manual=false;view='external';
   state=pilot.reset();anchor.copy(pad);
  }
  if(key==='field'){camera.clearViewOffset();ui.returnToField()}
  else refresh();
 }
 function start(auto=true){
  close();ensureGround();state=pilot.reset();manual=!auto;
  parked=moored=fault=false;
  gearCalled=false;lastCue='';lastCueTime=-Infinity;
  if(ground)set('entry');else set(stellar?'flyby':'docking');
  radio(robot?'Probe away. Crew remaining in orbit.':ground?'Beginning descent to '+port+'.':stellar?'Starting instrument pass.':'Matching speed with the station.');
 }
 function touchdown(skip=false){
  ensureGround();
  if(skip){state=pilot.reset();pilot.advance(80)}
  state.h=0;state.thrust=0;state.gear=1;state.chute=0;
  anchor.copy(pad);anchor.x+=state.x;anchor.z+=state.z;
  parked=true;manual=false;view='external';
  arrival=(skip?'Skipped approach':'Landing speed')+' · '+Math.abs(state.v).toFixed(1)+' m/s';state.v=0;
  record.flights++;remember(arrival);
  freshLanding=true;
  set('landed');autoExit=!skip&&!robot;
  if(skip)clock=16;
  radio(robot?'Surface signal acquired.':'Touchdown confirmed. Opening the ramp.');
  refresh()
 }
 function board(where){
  if(robot&&parked)return returnProbe();
  close();view='pilot';ui.rest();
  const cabin=vehicle(),at=where&&cabin.spots[where];
  const [x,z,y]=at?[at.x,at.z,at.yaw]:cabin.spawn;
  seated=where==='pilot';
  person.set(x,seated?1.36:1.64,z);yaw=y;pitch=where==='hatch'?-.14:where==='lab'?-.07:where==='crew'?-.18:0;
  selected=where||'hatch';set('cabin');
 }
 function enterField(){
  close();
  if(parked&&aux){
   person.set(anchor.x,1.64,anchor.z+(camera.aspect<.9?14.45:12.4));yaw=0;pitch=.015;view='external';set('eva');return
  }
  if(parked){
   if(freshLanding){env.people?.arrive(anchor);freshLanding=false}
   exterior.add(ship.root);ship.root.visible=true;ship.root.position.copy(anchor);ship.root.rotation.set(0,0,0);
   ship.update(time,0,{space:false,gear:1,ramp:1,alt:0,chute:0,thrust:0,heat:0,dust:0});
  }
  set('field');
 }
 function berth(){
  moored=true;parked=false;view='external';
  if(ship.root.parent!==space)space.add(ship.root);
  record.flights++;remember('Docked at '+w.zone);
  radio('Docking complete. Welcome to '+w.zone+'.');
  enterField();
 }
 function returnProbe(){
  remember('Surface telemetry returned to orbit');set('orbit');toast('Venus probe left on surface · crew in orbit');
 }
 // Keep the departure tied to the current ship until it reaches orbit.
 function depart(go,name){
  close();
  if(nextTrip){nextTrip={go,name};refresh();return}
  if(parked&&!robot){
   nextTrip={go,name};launch();rate=2;refresh();return
  }
  go()
 }
 function inOrbit(){
  const trip=nextTrip;nextTrip=null;set('orbit');
  if(trip){radio('Orbit established. Setting course for '+trip.name);trip.go()}
  else toast('Orbit established · Choose your next destination')
 }
 function skip(){
  close();if(phase==='field'||phase==='cabin'||phase==='eva')return;
  if(['ascent','depart','abort'].includes(phase))return inOrbit();
  if(!ground||phase==='docking')return berth();
  touchdown(true);
 }
 function launch(){
  close();if(robot&&parked)return returnProbe();
  if(!parked){moored=false;set('orbit');return}
  fault=false;view='external';state.fuel=100;radio('Crew secured. Ascent sequence started.');ascendFuel=state.fuel;
  remember('Launch checks complete · ascent stage ready');set('ascent');
 }
 function abort(){
  close();manual=fault=false;view='external';remember('Approach aborted');
  if(!['entry','descent'].includes(phase)||robot||phase==='entry'){set('orbit');toast(robot?'Remote feed ended':'Approach cancelled');return}
  returnHeight=state.h;ascendFuel=100;set('abort');
 }
 function rescue(reason){
  set('orbit');remember('Safety reset · '+reason);
  sheet('Rescue complete',w.name+' · Emergency simulation');p(reason+'. The simulator has returned your crew to orbit. Cargo and completed research are safe.');
  primary('Retry with guidance',()=>start());row('Return to orbit','',close);
 }
 function toggleManual(){
  if(phase!=='descent'||robot)return;
  manual=!manual;state.manual=manual;burn=false;if(manual)rate=1;
  if(manual)toast('Hold Space to brake · WASD to steer · Aim for less than 2.4 m/s',3900);
  refresh()
 }
 function cameraMode(){
  if(briefing){briefing=false;refresh();return}
  if(phase==='cabin')return board('pilot');
  view=view==='external'?'pilot':view==='pilot'&&(!robot||phase==='orbit'||phase==='docking')?'passenger':'external';rot=tilt=0;zoom=1;refresh();
 }
 function manifest(){
  sheet('Mission archive','Kestrel 01 · This browser');
  datum('Landings and dockings',String(record.flights));datum('Survey sites',String(count()));
  h('Samples and readings');
  const cargo=Object.values(record.cargo);
  if(!cargo.length)p('Collect a sample at a base or run a remote instrument. The records travel with Kestrel between destinations.');
  for(const slot of cargo)row(slot.name+' · '+slot.site,slot.lab?'Analyzed specimen':slot.sample?'Field sample':'Instrument data',()=>{
   sheet(slot.site,slot.name+' · Simulated measurements');
   for(const [key,label] of Object.entries(measurements))if(slot[key]){h(label);p(slot[key])}
   row('Back to archive','',manifest)
  },'book');
  h('Flight history');
  for(const e of record.events.slice(0,20)){h(e.name+' · '+e.site);p(e.text)}
  if(record.events.length||cargo.length||record.flights)row('Clear mission archive','Remove saved flight history and survey measurements',()=>{
   sheet('Clear mission archive?','Kestrel 01 · This browser');
   p('Delete archived surveys and flights from every destination on this browser? Site progress and mission logs will stay on each world.');
   primary('Keep archive',manifest);
   row('Delete archive permanently','This cannot be undone.',()=>{
    record.events=[];record.cargo={};record.flights=0;save(archiveKey,record);
    ui.forgetSurveys?.();manifest()
   })
  },'x');
 }
 function menu(){
  sheet('Flight plan',w.name+' · Kestrel 01');
  if(phase==='cabin'){
   for(const [k,a] of Object.entries(vehicle().spots))row(a.label,{pilot:'Control the spacecraft',lab:'Study the cargo and survey history',crew:'Review supplies and rest',hatch:parked?'Disembark':moored?'Enter station':'Airlock sealed in flight'}[k],()=>board(k),'pin');
   row('Exterior view','Leave cabin controls',leaveCabin);
  }else if(phase==='orbit'){
   if(ground){
    datum(robot?'Probe site':'Landing site',port);
    if(id==='mars')row('Choose landing site','Five regions on Mars',ui.regions,'map');
    p(robot?'Deploy an uncrewed pressure vessel. The crew remains in orbit. The probe transmits as it descends through the clouds.':'Select automatic guidance or fly the final descent. In manual mode, hold Space or the thrust button to brake. Steer with WASD or the stick. Keep the target centred and vertical speed below 2.4 m/s.');
    primary(robot?'Release probe':'Automatic landing',()=>start());
    if(!robot)row('Manual landing','Take control at final approach',()=>start(false));
    if(aux)row('Dock with '+w.zone,'Explore the station and start its original instrument mission',()=>{close();set('docking')});
   }else{
    p(id==='remote'?w.brief:stellar?'Pass the target at a distance with remote instruments, then dock with your observatory.':'Approach the station, match its velocity and dock. Deploy a robotic probe from the observation deck.');
    primary(stellar?'Start flyby':'Begin docking',()=>start());
   }
   if(autoStart)row('Hold orbit','Pause automatic arrival and explore the ship',hold);
   row('Skip approach',ground?port:w.zone,skip);
   row('Walk inside Kestrel','Flight deck, sample lab, crew quarters and hatch',()=>board());
  }else if(moving()){
   primary('Resume flight',close);
   if(nextTrip)row('Stay in orbit','Cancel transfer to '+nextTrip.name,()=>{nextTrip=null;close();refresh()});
   if(phase==='descent'&&!robot){
    row(manual?'Restore automatic guidance':'Take manual control','Space or Hold thrust to brake · WASD to steer',()=>{close();toggleManual()});
    row('Simulate a thruster fault','Emergency drill · select a backup system',failure);
   }
   row('Skip sequence','Continue immediately',skip);
   if(['docking','entry','descent','flyby'].includes(phase))row('Abort approach','Return to orbit',abort);
  }else{
   if(parked&&!robot){
    primary('Board Kestrel',()=>board());
    row('Lift off','Return to orbit with the ascent stage',launch);
   }
   if(robot)primary('End transmission',returnProbe);
  }
  if(!moving())row('Destinations','Select a new planet or station',ui.destinations,'map');
  row('Mission archive',count()+' survey sites',manifest,'book');
  row('Flight guide','Controls, modelling and scientific limits',guide);
 }
 function guide(){
  sheet('Flight guide','Kestrel 01 · Simulation');
  p('A confirmed visit starts the arrival countdown. Hold orbit pauses the countdown. After touchdown, watch the crew disembark or choose Join crew. On a base expedition, use V to switch between follow and helmet views outside.');
  row('Ask SpaceMind','View guide, flight telemetry and optional spoken alerts',()=>$('mind').click(),'sound');
  p('Drag to orbit the ship or look around the cabin. Press C for the cockpit, passenger and exterior views, M for the flight plan and E to use the primary action. Use WASD or the touch stick to walk.');
  p('In manual descent, hold Space or Hold thrust to slow down. WASD and the touch stick control horizontal motion. Stay within 1.8 m of the pad centre. Touch down below 2.4 m/s vertically and 1.25 m/s horizontally. Restore guidance early if you drift.');
  p('The opening views, high-altitude entry, ascent, docking and flybys are time-compressed animations. The final landing exercise integrates local gravity, steering, thrust and approximate drag. The fuel gauge represents a limited manoeuvre budget. Each new approach and ascent starts with a fresh stage.');
  p('Kestrel, its habitats and all crew activities are fictional. Venus is explored by a robot. The stars, giant planets and black hole are observed remotely.');
  if(terrain?.meta?.solarFlux){
   datum('Distance to Sun',terrain.meta.sunDistance.toFixed(3)+' AU');
   datum('Incident sunlight',Number(terrain.meta.solarFlux.toPrecision(3))+' W/m²');
   p('This is the irradiance perpendicular to sunlight before atmospheric losses. The camera adapts its exposure for each world.')
  }
  if(aux)p('The '+port+' landscape is an illustration. '+(robot?'Venus readings are typical near-surface values.':'The landing area is a fictional spaceport on the Florida coast.'));
  ui.link('Field data and limitations','./TERRAIN.md');
  if(ui.host)row('Universe flight','Return to the 3D flight viewer',ui.fly);
  row('Flight plan','',menu);
 }
 function failure(){
  fault=true;sheet('Thruster fault','Emergency drill · Simulation paused');
  p('The primary thrust controller has dropped offline. Switch to the redundant controller or abort the approach.');
  primary('Switch to backup',()=>{fault=false;manual=state.manual=false;close();toast('Backup online · automatic guidance active')});
  row('Abort and climb','Use the emergency stage',abort)
 }
 function leaveCabin(){
  view='external';close();
  if(moored)return enterField();
  if(parked){set('landed');clock=12;refresh()}else set('orbit');
 }
 function consoleAction(){
  if(selected==='lab')return manifest();
  if(selected==='crew'){
   sheet('Crew quarters','Kestrel 01');p('Review the ship’s supplies and prepare for the next shift.');datum('Cabin','Pressurized');datum('Crew air','Nominal');
   primary('Rest and replenish suit',()=>{ui.rest();close();toast('Crew rested · suit air restored')});return
  }
  if(selected==='hatch'){
   if(!parked&&!moored)return toast('Airlock sealed · land or dock first');
   return enterField()
  }
  if(!seated)return board('pilot');
  if(moored)return launch();
  if(parked)return launch();
  start()
 }
 function primaryAction(){
  if(phase==='orbit')return start();
  if(phase==='landed')return robot?probeReport():enterField();
  if(phase==='eva')return board('hatch');
  if(phase==='cabin')return consoleAction();
  if(phase==='descent'&&!robot)return toggleManual();
  if(['ascent','depart','abort'].includes(phase))return skip();
  if(phase==='entry'&&!robot){manual=!manual;if(manual)rate=1;refresh();return}
  skip()
 }
 function probeReport(){
  sheet('Venera 13 plains','Robotic surface science');
  p('The camera looks across a simulated basalt plain. A dense carbon dioxide atmosphere traps heat. The pressure and temperature below are representative near-surface values.');
  datum('Temperature','≈ 737 K');datum('Pressure','≈ 92 bar');datum('Gravity','8.87 m/s²');
  collect('probe','Robotic survey near Venera 13. Approximate near-surface conditions of 737 K and 92 bar.');
  primary('Return to orbiter',()=>{close();returnProbe()});row('Back to probe camera','',close);
 }
 function sideAction(){
  if(phase==='orbit')return autoStart?hold():board();
  if(phase==='cabin')return menu();
  if(phase==='landed')return robot?returnProbe():board('pilot');
  if(phase==='eva')return launch();
  abort();
 }
 function instructions(){
  if(autoStart)return (robot?'The probe will descend automatically. The crew stays in orbit.':ground?'The lander will descend automatically. Watch the ramp open, then join the crew.':'The ship will dock automatically. '+(id==='remote'?w.brief:'Look for the crew on the observation deck.'))+' Choose Hold orbit to stay aboard.';
  if(phase==='orbit'&&id==='remote')return w.brief;
  if(phase==='orbit')return ground?(robot?'Deploy the robotic probe. The crew stays in orbit.':'Begin descent to '+port+'. Open Flight plan to fly manually or change destinations.'):stellar?'Start a remote observation pass and dock with the observatory.':'Match speed with the orbital station and dock. A robotic probe can travel below the clouds.';
  if(phase==='descent')return robot?'Monitoring the pressure vessel. The lower atmosphere slows its descent.':manual?'Hold thrust to brake. Steer with WASD or the stick. Centre the dot and slow below 2.4 m/s.':'Guidance is holding the pad centre. Gear extends below 94 m. Watch vertical speed at touchdown.';
  if(phase==='entry')return robot?'The uncrewed pressure vessel will descend through dense gas. Monitor the feed from orbit.':'Approach in progress. '+(manual?'Prepare to brake with Space or Hold thrust.':'Guidance will take over for final descent.');
  if(phase==='cabin')return seated?'You are at the flight controls. Select '+status().primaryLabel+' when ready. Move to stand up.':'Walk with WASD or the stick. Drag to look around. Select Rooms to reach the flight deck.';
  if(phase==='docking')return 'Kestrel is matching the station’s orbital velocity. Monitor the closing range and port lock before entering.';
  if(phase==='flyby')return 'The remote instruments are recording a simulated pass. After docking, review the data in the mission archive.';
  if(phase==='ascent'||phase==='depart')return 'The ascent program is running. '+(nextTrip?'Your next destination is '+nextTrip.name+'. Open Flight plan to cancel that transfer.':'Choose a destination once you are in orbit.');
  if(phase==='abort')return 'The emergency ascent stage is returning the crew to orbit.';
  if(phase==='eva')return 'Explore the spaceport on foot. Select Board ship to visit Kestrel, or Lift off to head into orbit.';
  if(phase==='landed')return robot?'Read and transmit the surface measurements.':'Choose Join crew to explore the surface or board the ship and open the flight deck to launch again.';
  return steps[phase]+' · '+w.name;
 }

 function status(){
  const m=state,aboard=phase==='cabin',a=steps[phase],docking=phase==='docking';
  let title=w.name,eyebrow=ground?port:w.zone,caption='',primaryLabel,sideLabel,detail=a;
  let rows=[['Vehicle','K–01'],['Surveys',count()],['Fuel',Math.floor(m.fuel)+'%']];
  if(phase==='orbit'){
   detail=stellar?'Remote observation':'In orbit';
   eyebrow=ground?(robot?'Robotic descent':port):w.zone;
   primaryLabel=ground?(robot?'Deploy probe':'Begin descent'):stellar?'Start flyby':'Dock at station';
   sideLabel=autoStart?'Hold orbit':'Board ship';
   caption=ground?(robot?'Remote probe · Crew remains aboard':w.name==='Mars'?'Jezero to the polar cap · 5 landing sites':'Kestrel 01 · '+(pilot.hot?'Atmospheric entry':'Powered landing')):stellar?'Remote sensing · Observatory rendezvous':'Orbital rendezvous · Remote instruments';
   if(autoStart){
    const action=robot?'Probe release':ground?'Automatic descent':'Automatic docking';
    caption=action+' in '+Math.max(1,Math.ceil(countdown-clock))+' s · '+(robot?'Crew stays in orbit':id==='remote'?(key==='planetx'?'Hypothetical world':'Artist impression'):ground?port:'Crew transfer');
   }
   if(ground)rows=[['Orbit',pilot.orbitKm+' km'],['Gravity',pilot.g+' m/s²'],['Fuel','100%']];
  }else if(aboard){
   title=vehicle().spots[selected]?.label||'Kestrel 01';
   detail='Pressurized cabin';eyebrow=w.name+' / '+(moored?'Docked':parked?'On surface':'In orbit');
   primaryLabel={pilot:!seated?'Take pilot seat':moored?'Undock':parked?'Lift off':ground?(robot?'Deploy probe':'Begin descent'):stellar?'Start flyby':'Dock',crew:'Crew status',lab:'Review cargo',hatch:moored?'Enter station':parked?'Disembark':'Check airlock'}[selected];
   sideLabel='Rooms';caption=seated?'Pilot seat · Move to stand up':'Walk to a station or select a room';
  }else if(phase==='eva'){
   title=port;detail='Earth · Surface';eyebrow='Coastal spaceport';caption='Field simulation · Walk along the shore';
   primaryLabel='Board ship';sideLabel='Lift off';
   rows=[['To ship',Math.round(Math.hypot(person.x,person.z))+' m'],['Gravity','9.81 m/s²'],['Air','Breathable']];
  }else if(phase==='landed'){
   title=robot?'Signal acquired':'Touchdown';eyebrow=port;detail=robot?'Uncrewed probe':clock<2?'Ramp deploying':clock<6?'Crew descending':'Crew on surface';
   caption=robot?'Surface link · Simulated telemetry':autoExit&&clock>6?'Joining the crew in '+Math.max(1,Math.ceil(handOff-clock))+' s':w.name+' · '+arrival;
   primaryLabel=robot?'Read sensors':'Join crew';sideLabel=robot?'End feed':'Board ship';
   if(robot)rows=[['Pressure','92 bar'],['Temp','737 K'],['Signal','Online']];
  }else{
   title=docking?'Docking':phase==='entry'?(pilot.hot?'Atmospheric entry':'Deorbit burn'):phase==='descent'?(m.chute>.1?'Parachute descent':robot?'Probe descent':'Final approach'):a;
   primaryLabel=['ascent','depart','abort'].includes(phase)?'Return to orbit':docking||phase==='flyby'?'Skip to station':robot?'Skip to surface':manual?'Autopilot':'Take control';
   sideLabel=['ascent','depart','abort'].includes(phase)?'':'Abort';
   caption=docking&&id==='remote'?(key==='planetx'?'Hypothetical planet · Simulated mission':'Artist impression · Simulated mission'):phase==='descent'?(robot?'Dense atmospheric braking':manual?'Hold thrust to brake · WASD to steer':m.gear===1?'Gear locked · Automatic landing':'Autopilot · Tracking pad centre'):phase==='entry'?(manual?'Manual control at final approach':'Automatic landing · Time compressed'):docking?'Velocity matching · Time compressed':phase==='flyby'?'Shielded instruments online · Simulated pass':'Trajectory compressed · Returning to orbit';
   if(phase==='descent'||phase==='ascent'||phase==='abort'){
    rows=[['Altitude',m.h.toFixed(m.h<10?1:0)+' m'],['Vertical',m.v.toFixed(1)+' m/s'],[robot?'Probe':'Fuel',robot?'Live':Math.floor(m.fuel)+'%']];
    detail=robot?'Remote feed':manual?'Manual descent':'Guidance online';
   }else if(docking)rows=[['Range',Math.round(144*(1-smooth(clock/10)))+' m'],['Port','01'],['Lock',clock<7?'Seek':'Sync']];
   else if(phase==='entry')rows=[['Phase',Math.min(100,Math.round(clock/6*100))+'%'],['Entry',pilot.hot?'Shield':'Engine'],['Control',manual?'Manual':'Auto']];
  }
  if(nextTrip){caption='Next stop · '+nextTrip.name;primaryLabel='Skip ascent'}
  return {title,eyebrow,caption,primaryLabel,sideLabel,detail,rows}
 }
 function refresh(){
  if(!active())return;
  const a=status(),manualLand=phase==='descent'&&manual;
  const text=(k,v)=>{const el=$(k);if(el.textContent!==String(v))el.textContent=v};
  text('vPhase',a.detail);text('vTitle',a.title);text('vEyebrow',a.eyebrow);text('vLine',a.caption);
  text('vMain',a.primaryLabel);text('vSide',a.sideLabel);show('vSide',!!a.sideLabel);
  text('heading',shipName);
  const values=$('vReadings'),tag=JSON.stringify(a.rows);
  if(tag!==values.dataset.tag){
   values.dataset.tag=tag;
   values.replaceChildren(...a.rows.map(([k,v])=>{
    const div=document.createElement('div'),n=document.createElement('b'),cap=document.createElement('span');
    n.textContent=v;cap.textContent=k;div.append(n,cap);return div
   }))
  }
  show('stick',manualLand||phase==='cabin'||phase==='eva');
  show('vView',phase!=='eva'&&phase!=='cabin');
  $('vView').querySelector('span').textContent=view==='pilot'&&(!robot||phase==='orbit'||phase==='docking')?'Passenger':seat()||briefing?'Exterior':robot&&phase!=='orbit'&&phase!=='docking'?'Probe camera':'Cockpit';
  show('vBurn',manualLand);show('vGuidance',manualLand);
  if(manualLand){
   $('vGuidance').querySelector('i').style.transform='translate('+state.x*5+'px,'+state.z*5+'px)';
   $('vGuidance').querySelector('span').textContent=Math.hypot(state.x,state.z).toFixed(1)+' m offset'
  }
  show('vRate',moving()&&!manual);text('vRate',rate+'×');
  show('vSkip',phase==='orbit'||(!robot&&['entry','descent'].includes(phase)));
  const warning=manualLand?landingCue(state):'';
  show('vCue',!!warning||phase==='entry'&&clock>4.8);
  text('vCue',warning||'Final approach');
  if(warning&&warning!==lastCue&&(time-lastCueTime>2||warning.startsWith('Brake'))){
   radio(warning);lastCueTime=time;lastCue=warning
  }
  if(!warning)lastCue='';
  show('mapButton',true);show('log',true);
 }
 function walk(dt,dx,dz){
  const cabin=phase==='cabin';
  if(cabin&&seated){
   if(Math.hypot(dx,dz)<.02)return;
   seated=false;person.y=1.64
  }
  const step=dt*(cabin?1.7:held.has('ShiftLeft')?7:3.5)/Math.max(1,Math.hypot(dx,dz));
  const x=person.x+step*(Math.cos(yaw)*dx+Math.sin(yaw)*dz),z=person.z+step*(-Math.sin(yaw)*dx+Math.cos(yaw)*dz);
  const pass=(x,z)=>cabin?vehicle().inside(x,z):Math.hypot(x,z)<320&&Math.hypot(x-anchor.x,z-anchor.z)>4.1&&!terrain.wet(x,z)&&!cityWalls.some(([a,b,c,d])=>x>a-.3&&x<c+.3&&z>b-.3&&z<d+.3);
  if(pass(x,person.z))person.x=x;
  if(pass(person.x,z))person.z=z;
  if(cabin){
   let best=Infinity;
   for(const [k,s] of Object.entries(vehicle().spots)){
    const d=Math.hypot(person.x-s.x,person.z-s.z)-.36*Math.cos(yaw-s.yaw);
    if(d<best){selected=k;best=d}
   }
  }else person.y=terrain.height(person.x,person.z)+1.64;
 }
 function advance(dt){
  if(!active())return;
  const down=(a,b)=>Number(held.has(a)||held.has(b));
  const dx=down('KeyD','ArrowRight')-down('KeyA','ArrowLeft')+stick.x,dz=down('KeyS','ArrowDown')-down('KeyW','ArrowUp')+stick.y;
  if(phase==='cabin'||phase==='eva')walk(Math.min(.12,dt),dx,dz);
  if(manual)dt=Math.min(dt,.14);
  if(fault)return failure();
  clock+=dt*rate;time+=dt;
  if(autoStart&&clock>=countdown){start();rate=2;refresh();return}
  if(autoExit&&clock>=handOff){enterField();return}
  if(phase==='entry'&&clock>=6){state.manual=manual;if(manual)rate=1;set('descent')}
  else if(phase==='descent'){
   pilot.advance(dt*rate,{x:dx,z:dz,burn:burn||held.has('Space')});
   if(state.failed)return rescue(state.failed);
   if(!robot&&!gearCalled&&state.gear>=1&&!state.landed){
    gearCalled=true;radio('Landing gear locked. '+Math.round(state.h)+' metres above the pad.')
   }
   if(state.landed)return touchdown();
  }else if(phase==='ascent'||phase==='abort'){
   const elapsed=Math.max(0,clock-(phase==='ascent'?1.6:0));
   state.h=(phase==='abort'?returnHeight:0)+2.4*elapsed*elapsed;state.v=4.8*elapsed;
   state.gear=1-smooth((state.h-10)/45);
   state.fuel=Math.max(0,ascendFuel-(pilot.g+4.8)*elapsed/5.25);
   if(elapsed>=9)set('depart')
  }else if(phase==='depart'&&clock>=3.5)return inOrbit();
  else if(phase==='docking'&&clock>=10)return berth();
  else if(phase==='flyby'&&clock>=10){collect('scan',w.scan);set('docking')}
  if(time-logTimer>.1){logTimer=time;refresh()}
 }
 function draw(dt){
  if(!active())return;
  env.people.hide();
  const cosmic=inSpace(),inside=seat()||briefing,cabin=phase==='cabin',walkout=phase==='eva';
  const isRobot=robot&&!['orbit','cabin','docking'].includes(phase);
  const body=isRobot?probe:ship,root=body.root;
  if(probe)probe.root.visible=false;ship.root.visible=false;
  const layer=cosmic?space:exterior;
  if(root.parent!==layer)layer.add(root);
  root.visible=!inside||walkout;
  const ascending=phase==='ascent'||phase==='abort',entry=phase==='entry',u=entry?sat(clock/6):0;
  const docking=phase==='docking',pass=phase==='flyby',orbiting=phase==='orbit';
  const departure=phase==='depart',remaining=Math.max(0,6-clock);
  const local=entry?smooth((u-.48)/.51):departure?1-smooth(clock/1.85):0;
  const alt=cosmic?0:state.h;
  const ramp=phase==='ascent'?1-smooth(clock/1.45):phase==='landed'?smooth((clock-.18)/1.65):parked?1:0;
  const thrust=ascending?smooth((clock-(phase==='ascent'?1.25:0))/.35):phase==='descent'?state.thrust:entry&&!pilot.hot?.58:phase==='depart'?.7:0;
  const chute=phase==='descent'?state.chute:entry&&pilot.hot&&!robot&&state.chute?smooth((u-.76)/.21):entry&&robot?smooth((u-.68)/.15)*(1-smooth((u-.9)/.1)):0;
  const heat=entry&&pilot.hot?smooth((u-.1)*3)*(1-smooth((u-.56)/.24)):0;
  const dust=thrust*(1-sat(alt/14))+(phase==='landed'&&!robot?.42*(1-smooth(clock/1.5)):0);
  body.update(time,dt,{space:cosmic,gear:cosmic?0:state.gear,ramp,thrust,alt,chute,heat,dust});
  root.position.copy(cosmic?new V():anchor);
  if(!cosmic){root.position.y+=alt;root.position.x+=state.x-(parked?state.x:0);root.position.z+=state.z-(parked?state.z:0)}
  root.rotation.set(orbiting?.035*Math.cos(time*.38):0,0,orbiting?.08*Math.sin(time*.28):0);
  dock.visible=docking;dock.position.set(0,3.85,-4.35-144*(1-smooth(clock/10)));
  const target=root.position.clone();target.y+=isRobot?1.6:3.8;
  const lead=!robot&&(phase==='landed'||walkout)&&env.people.exit(layer,anchor,walkout?12:clock,time,terrain.height,!aux&&ui.follow());
  const closeUp=lead&&!walkout&&!inside?smooth((clock-1.85)/2.4):0;
  if(closeUp)target.lerp(lead.clone().add(new V(-(camera.aspect<.92?1.48:.84)*smooth((clock-6)/3),1.12,0)),closeUp);
  const cam=camera,dist=cam.aspect<.92?1.32:1;
  const wideFrame=orbiting?1:entry?1-smooth(u*2.5):0;
  if(wideFrame&&!inside&&cam.aspect>.91)cam.setViewOffset(innerWidth,innerHeight,-innerWidth*.137*wideFrame,0,innerWidth,innerHeight);
  else if(cam.view?.enabled)cam.clearViewOffset();
  if(walkout){
   cam.position.copy(person);cam.rotation.set(pitch,yaw,0,'YXZ');
  }else if(inside){
   cam.position.copy(root.position).add(new V(0,isRobot?1.3:5.75,-2.05));
   cam.rotation.set((phase==='descent'?-.67:entry?-.67*local:0)+(cabin?pitch:tilt),cabin?yaw:rot,0,'YXZ');
  }else{
   const pose=orbiting?-2.51+.17*Math.sin(time*.21):docking?.58:pass?-1.2+2.4*sat(clock/10):phase==='landed'?.55+.27*Math.sin(clock*.37):entry?-2.5+smooth(u)*(aux?1.64:2.35+2.5-2*Math.PI):departure?2.35+1.42*smooth(clock/3.5):ascending?.55+smooth(alt/145)*1.8:aux?-.86+.48*Math.sin(clock*.26):.55+1.8*smooth(alt/182);
   const elevation=orbiting?.13:phase==='landed'?.055:cosmic?.16+.54*local:THREE.MathUtils.lerp(.095,.7,smooth(alt/100));
   const angle=rot+THREE.MathUtils.lerp(pose,.22,closeUp),vertical=T.MathUtils.clamp(elevation+tilt,-1.27,1.38);
   const distance=dist*zoom*(1-(cam.aspect<.92?.706:.735)*closeUp)*((isRobot?6.4:14.8)+chute*(isRobot?9:17)+(phase==='depart'?clock*7:0));
   target.y+=chute*(isRobot?2:5.2);
   cam.position.set(Math.sin(angle)*Math.cos(vertical),Math.sin(vertical),Math.cos(angle)*Math.cos(vertical)).multiplyScalar(distance).add(target);
   if(!cosmic)cam.position.y=Math.max(cam.position.y,terrain.height(cam.position.x,cam.position.z)+1.45);
   cam.lookAt(target);
   // Match the field camera over the last steps down the ramp so control
   // can pass to the player without a cut or a change of heading.
   if(lead&&autoExit&&clock>8.9){
    const k=smooth((clock-8.9)/(handOff-9.2)),follow=!aux&&ui.follow();
    const z=anchor.z+(aux?(cam.aspect<.9?14.45:12.4):11.55);
    const y=terrain.height(anchor.x,z)+(follow?2.22:1.64);
    cam.position.lerp(new V(anchor.x,y,z+(follow?3.9:0)),k);
    cam.quaternion.slerp(new T.Quaternion().setFromEuler(new T.Euler(aux?.015:follow?-.190:.035,0,0)),k);
   }
  }
  const shake=reduced?0:Math.min(1,heat+.38*thrust+(!robot&&phase==='landed'?Math.exp(-clock*6):0));
  if(shake){cam.rotateX(Math.sin(51*time)*.004*shake);cam.rotateZ(Math.sin(73*time)*.0035*shake)}
  cam.updateMatrixWorld();
  if(cosmic){
   const arc=pass?-.68+1.36*smooth(clock/10):inside?(cabin?yaw:rot):.1*Math.sin(rot);
   orbit.backdrop(time,cam.aspect,pass?Math.sin(Math.PI*sat(clock/10)):entry?u:departure?1-sat(clock/3.5):0,arc,inside);
   if(local>0){
    // The cinematic high approach joins the integrated terminal path at
    // its actual height and velocity. On ascent reverse the transition.
    const h=entry?state.h-state.v*remaining+52*remaining**3:state.h+state.v*clock+140*clock**3;
    const old=cam.position.clone();
    cam.position.add(anchor);cam.position.y+=h;cam.updateMatrixWorld();
    terrain.update(time,dt);
    if(!aux){base.update(time,dt);ui.fx?.update(time,dt)}
    orbit.nearField(exterior,cam,local);
    cam.position.copy(old);cam.updateMatrixWorld();
   }
  }else{
   terrain.update(time,dt);
   if(!aux){base.update(time,dt);ui.fx?.update(time,dt)}
  }
  renderer.render(layer,cam);renderer.autoClear=true;
  if(inside&&!isRobot){
   const deck=vehicle();
   eye.fov=cam.aspect<.93?76:65;eye.aspect=cam.aspect;eye.updateProjectionMatrix();
   eye.position.copy(cabin?person:new V(deck.pilot[0],1.64,deck.pilot[1]));
   eye.rotation.set(cabin?pitch:0,cabin?yaw:0,0,'YXZ');
   if(view==='passenger'){eye.position.set(0,1.51,-.92);eye.rotation.set(-.09,-.48,0,'YXZ')}
   if(shake)eye.position.y+=shake*.012*Math.sin(51*time);
   if(briefing){eye.position.set(0,1.55,1.84);eye.rotation.x=-.14}
   if(view==='passenger')env.people.passengers?.(bridge,time);
   else if(cabin||briefing)env.people.cabin(bridge,eye,time,briefing);
   deck.update(time,dt,{name:w.name,phase:steps[phase],alt:cosmic?(phase==='orbit'||cabin)&&!moored&&pilot.orbitKm?pilot.orbitKm*1000:null:alt,velocity:cosmic?null:state.v,fuel:state.fuel,samples:count()});
   renderer.autoClear=false;renderer.clearDepth();renderer.render(bridge,eye);renderer.autoClear=true;
  }
  $('vMain').disabled=phase==='landed'&&clock<1.88&&!robot;

 }
 const probe=robot?makeShip({...env,scene:space}):null;
 const click=(el,fn)=>$(el).onclick=fn;
 click('vMain',primaryAction);click('vSide',sideAction);click('vView',cameraMode);click('vRate',()=>{rate=rate===1?3:1;refresh()});
 click('vSkip',skip);
 $('vBurn').onpointerdown=e=>{$('vBurn').setPointerCapture(e.pointerId);burn=true};
 $('vBurn').onlostpointercapture=()=>burn=false;
 addEventListener('blur',()=>burn=false);
 $('stage').addEventListener('wheel',e=>{if(active()&&!seat())zoom=T.MathUtils.clamp(zoom*Math.exp(.0007*e.deltaY),.75,2.6)},{passive:true});
 function drag(dx,dy){
  briefing=autoExit=false;
  if(phase==='cabin'||phase==='eva'){yaw-=dx*.0046;pitch=T.MathUtils.clamp(pitch-dy*.0045,-1.35,1.36)}
  else{rot-=dx*.005;tilt=T.MathUtils.clamp(tilt+(seat()?-1:1)*dy*.004,-1.05,1.12)}
 }
 function keypress(code){
  if(code==='KeyC'&&!['cabin','eva'].includes(phase))cameraMode();
  if(code==='KeyE'&&!$('vMain').disabled)primaryAction();
  if(code==='KeyM')menu();if(code==='KeyL')manifest();if(code==='KeyH')guide();
 }
 function briefingData(){
  const telemetry=status();
  let message=steps[phase]+' · '+w.name+' · '+telemetry.rows.map(([name,value])=>name+' '+value).join(', ')+'.';
  if(phase==='descent'){
   if(robot)return message+' The Venus probe is unpowered. Atmospheric drag slows the fall. The crew stays in orbit.';
   const offset=Math.hypot(state.x,state.z),drift=Math.hypot(state.vx,state.vz);
   const gear=state.gear===0?'stowed':state.gear>=1?'locked':'deploying';
   message+=' Gear '+gear+'. Pad offset '+offset.toFixed(1)+' m. Sideways speed '+drift.toFixed(1)+' m/s.';
   if(state.chute>.01)message+=' Parachute deployed.';
   if(manual){
    const warning=landingCue(state);
    message+=' '+(warning?warning+'. ':'')+'Manual landing. Hold thrust or Space to brake. Steer with WASD or the stick. Keep within 1.8 m of centre. Aim below 2.4 m/s vertically and 1.25 m/s sideways. Enable Autopilot early if unsure.';
   }else message+=' Automatic guidance is active.';
  }
  if(phase==='entry')message+=robot?' The probe will descend by itself.':manual?' Manual braking begins at final approach.':' The autopilot will brake during final approach.';
  return message
 }
 function describe(){
  if(phase==='cabin')return (vehicle().spots[selected]?.label||'Kestrel 01')+' inside the pressurized cabin. '+instructions();
  if(robot&&!inSpace())return 'A remote camera follows a robotic pressure vessel over the Venera 13 plains. The crew remains in orbit.';
  if(phase==='docking'||moored)return 'Kestrel is at '+w.zone+' near '+w.name+'. '+w.brief;
  if(parked||phase==='descent')return 'The landing area at '+port+' on '+w.name+'. '+(id==='earth'?'This spaceport is an illustration.':site.description||w.brief);
  return steps[phase]+' near '+w.name+'. '+(ground?'Kestrel is approaching '+port+'. ':w.brief+' ')+instructions()
 }
 function fieldShip(){
  if(w.orbital){moored=true;parked=false;board('pilot')}
  else board('hatch')
 }
 set('orbit');
 autoStart=briefing=!stellar;
 refresh();
 return {active,advance,draw,depart,describe,collect,board:fieldShip,manifest,guide,menu,drag,keypress,moving,instructions,
  status:briefingData,
  rescue:()=>rescue('Flight interrupted')};
}
