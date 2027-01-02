// Discovery information comes from the same catalogue as the system view.
// The station, globe and spectrum exercise are simulated for every target.
const RemoteWorlds=(()=>{
 const worlds={};
 function survey(key,name,brief,scan,source){
  worlds[key]={key,name,zone:'Kestrel Observatory',station:'Spectral survey',
   brief,scan,source,kind:'remote',orbital:true};
 }
 for(const [key,record] of Object.entries(remoteCatalogue)){
  const {n:name,p:period,method}=record;
  const orbit=Number.isFinite(period)&&period>0?'One orbit takes about '+Number(period.toPrecision(5))+' Earth days. ':'';
  const discovery=method==='Transit'?'Transits reveal the planet through periodic dips in starlight.':
   method==='Radial Velocity'?'Doppler shifts reveal the motion of the host star as the planet orbits.':'';
  survey(key,name,
   'Study '+name+' from a fictional crewed observatory. The colours and features are an artist’s impression. No landing site is known.',
   orbit+discovery+' The practice spectrum is synthetic and cannot establish atmospheric composition.',
   'https://exoplanetarchive.ipac.caltech.edu/overview/'+encodeURIComponent(name));
 }
 survey('planetx','Planet X',
  'Planet X is hypothetical. This view from a fictional observatory imagines what a distant planet beyond Neptune might look like.',
  'No spectrum of Planet X has been identified. This simulated scan demonstrates the instrument only.',
  'https://science.nasa.gov/solar-system/planet-x/');
 return worlds;
})();
