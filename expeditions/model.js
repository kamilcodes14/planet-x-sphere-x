// All activities are hypothetical. These reference quantities are independent
// of the accelerated exercise timers and of the models' visual scale.
const FieldScience=(()=>{
 const worlds={};
 const sites={
  shackleton:['Shackleton region',-89.7,0,'A traverse along a polar ridge. A low Sun allows deep shadows to persist in some craters.'],
  jezero:['Jezero Crater',18.44,77.45,'Investigate sediment carried into an ancient crater lake by a river.'],
  olympus:['Olympus Mons',18.65,226.2,'Study basaltic volcanic terrain near the giant shield volcano.'],
  valles:['Valles Marineris',-13.9,300.8,'Study layered deposits in the equatorial canyon system.'],
  gale:['Gale Crater',-4.59,137.44,'Look for evidence of former lakes in the layered sediments.'],
  polar:['North polar cap',87,0,'Investigate exposed water ice and seasonal carbon dioxide frost.']
 };
 function terrain(key,name,zone,g,source,brief,station,scan,lab){
  worlds[key]={key,name,zone,g,source,brief,station,scan,lab};
 }
 const nasa='https://science.nasa.gov/';
 terrain('moon','Moon','Artemis Base',1.62,nasa+'moon/','Search for signs of buried ice near the lunar south pole using a neutron detector.',
 'Shadow survey','A lower count of epithermal neutrons can indicate abundant hydrogen. Water ice is one possible source.','Heating the simulated core releases water vapour. A real survey needs multiple measurements to determine the form and amount of ice.');
 terrain('mars','Mars','Ares Colony',3.73,nasa+'mars/facts/','Collect a geological sample, study it in the lab and test oxygen production from the atmosphere.',
 'Geology traverse','The simulated spectrum samples surface reflectance. Rock colour by itself cannot establish the presence of past water.','Mineral bands are consistent with aqueous alteration in this scenario. A history of water does not establish the presence of life.');
 terrain('mercury','Mercury','Terminator Station',3.70,nasa+'mercury/facts/','Investigate how craters near Mercury’s poles can keep ice in permanent shade.',
 'Thermal survey','The shaded model site is much colder than the adjacent sunlit terrain.','Radar-bright polar deposits and neutron measurements support the presence of water ice. The local temperatures here are modelled.');
 terrain('europa','Europa','Ice Laboratory',1.315,nasa+'jupiter/jupiter-moons/europa/europa-facts/','Investigate possible brines in the ice shell. Deploy a conceptual submersible at the research site.',
 'Ice borehole','Salts can alter the conductivity of brine. An ocean beneath Europa’s ice is inferred from several observations.','The model includes dissolved salts. Galileo’s magnetic measurements support a conducting layer. Ocean chemistry remains uncertain.');
 terrain('titan','Titan','Kraken Survey',1.352,nasa+'saturn/moons/titan/','Map an inferred shoreline with an aerial scout in the dense nitrogen atmosphere.',
 'Shore survey','Simulated spectral dips indicate hydrocarbons. Titan has lakes and seas containing liquid methane and ethane.','At about 94 K water ice behaves as rock. A simulated methane signature is consistent with a cold hydrocarbon cycle.');
 terrain('enceladus','Enceladus','South Polar Lab',.113,nasa+'saturn/moons/enceladus/','Sample the plume in a robotic survey of the south polar fractures.',
 'Plume sampler','The simulated collector captured ice grains. Cassini flew through actual plumes.','Cassini found salts, organic compounds and molecular hydrogen in plume material. Those findings alone are not evidence of organisms.');
 terrain('pluto','Pluto','Sputnik Station',.616,nasa+'dwarf-planets/pluto/','Study nitrogen ice at the simulated edge of Sputnik Planitia.',
 'Frost survey','The simulated spectrometer detects nitrogen ice with traces of methane.','New Horizons revealed glacial flows and polygonal terrain. Nitrogen ice can convect under Pluto’s surface conditions.');
 function orbit(key,name,zone,station,brief,scan,source,kind=key){
  worlds[key]={key,name,zone,station,brief,scan,source,kind,orbital:true};
 }
 orbit('jupiter','Jupiter','Helios IV','Atmospheric entry','Fly a remote probe through the cloud bands. Log pressure and temperature before radio contact is lost.','The Great Red Spot is an anticyclonic storm. The surrounding bands travel in alternating directions. Jupiter has no solid surface to land on.',nasa+'jupiter/facts/');
 orbit('saturn','Saturn','Cassini Watch','Atmospheric entry','Study the rings from orbit and send a probe into the atmosphere.','The rings are mostly water ice. The Cassini Division is relatively sparse, with structure influenced by orbital resonances.',nasa+'saturn/facts/');
 orbit('uranus','Uranus','Polar Observer','Cloud sounding','Investigate the tilted ice giant from an orbital platform.','The rotation axis tilts about 98° to the orbit normal. Methane absorbs red light and contributes to the blue-green colour.',nasa+'uranus/facts/');
 orbit('neptune','Neptune','Triton Watch','Cloud sounding','Observe the clouds and send a pressure probe through the upper atmosphere.','High clouds trace fast winds. Voyager 2 measured winds approaching 2,000 km/h. The scene is a simulation.',nasa+'neptune/facts/');
 orbit('earth','Earth','Low Earth Orbit','Earth observation','Inspect Earth’s limb, operate a camera and service the station outside.','A low orbit at 400 km has a period of about 93 minutes. The glowing limb comes from sunlight scattered by the atmosphere.',nasa+'earth/facts/');
 orbit('venus','Venus','Aerostat Lab','Cloud profile','Deploy a conceptual balloon into the temperate cloud layer while the crew stays aboard the station.','Around 50–60 km above the ground, pressure and temperature are much milder than on the surface. Sulfuric acid droplets still pose a major hazard.',nasa+'venus/facts/');
 orbit('sun','Sun','Solar Observer','Coronal survey','Follow a conceptual Parker-style flyby with shielded instruments.','A visible surface called the photosphere lies beneath the hotter corona. The apparent colours are illustrative.',nasa+'mission/parker-solar-probe/');
 orbit('blackhole','Sagittarius A*','Galactic Centre','Timing experiment','Compare ideal clocks outside a nonrotating black hole. The gas and stellar background are illustrative.','The Schwarzschild radius is about 12.7 million km for a mass of 4.297 million Suns. The timing experiment compares a stationary clock with one far away.','https://doi.org/10.1051/0004-6361/202142465');
 for(const [k,n,desc] of [['hip32349','Sirius A','The bright star Sirius A has a white dwarf companion, Sirius B.'],['hip71683','Alpha Centauri A','This Sun-like star orbits a common centre of mass with Alpha Centauri B.'],['hip91262','Vega','Vega rotates rapidly and is seen almost pole-on from Earth.'],['betelgeuse','Betelgeuse','This pulsating red supergiant has an extended atmosphere. Its exact radius is uncertain.']]){
  orbit(k,n,'Stellar Observatory','Remote spectroscopy','Study the star’s colour and relative flux from a simulated remote platform.',desc,nasa+'universe/stars/','star');
 }
 const temp={moon:90,mars:210,mercury:99,titan:94,europa:105,enceladus:75,pluto:40};
 const gas={jupiter:[165,22,30],saturn:[135,8,20],uranus:[76,6,12],neptune:[72,8,18]};
 function profile(key,x){
  x=Math.max(0,Math.min(x,1));
  const round=Math.round;
  if(gas[key]){
   const [base,end,rad]=gas[key], p=.5*(end/.5)**x;
   return [['Pressure',p.toFixed(2)+' bar'],['Temperature',round(base*p**.2857)+' K'],['Wind Δv',round(8+rad*x+5*Math.sin(16*x))+' m/s']];
  }
  if(key==='blackhole'){
   const r=20-17*x;
   return [['Radius',r.toFixed(2)+' Rs'],['Clock ratio',Math.sqrt(1-1/r).toFixed(3)],['Far clock','1.000']];
  }
  if(key==='venus')return [['Altitude',round(68-14*x)+' km'],['Pressure',(.09*7**x).toFixed(2)+' bar'],['Droplets','H₂SO₄']];
  if(key==='earth')return [['Altitude','400 km'],['Speed','7.67 km/s'],['Track',round(x*360)+'°']];
  if(key==='europa')return [['Depth',round(x*120)+' m'],['Run time',round(x*32)+' s'],['Signal',round(100-x*38)+'%']];
  if(key==='titan')return [['Above base',round(20+x*175)+' m'],['Air','94 K'],['Track',round(x*Math.hypot(53,80))+' m']];
  if(key==='sun')return [['Distance',(45-35*x).toFixed(1)+' R☉'],['Relative flux',(45/(45-35*x))**2>10?((45/(45-35*x))**2).toFixed(1)+'×':((45/(45-35*x))**2).toFixed(2)+'×'],['Shield','Facing Sun']];
  return [['Wavelength',round(400+x*300)+' nm'],['Scan',round(x*100)+'%'],['Channel','Visible']];
 }
 function siteOf(w,key){
  if(w.orbital)return {id:w.key,name:w.name};
  const s=sites[key]||[w.zone,...({mercury:[85,0],europa:[0,90],titan:[68,310],enceladus:[-85,16],pluto:[25,180]}[w.key]||[0,0]),w.brief];
  return {id:key,name:s[0],lat:s[1],lon:s[2],description:s[3]};
 }
 return {worlds,sites,profile,temp,siteOf};
})();
if(typeof module!=='undefined')module.exports=FieldScience;
