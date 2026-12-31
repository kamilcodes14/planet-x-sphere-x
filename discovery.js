// A date represents the event described, which can differ from the first recorded observation.
function discoveryEvents(){
 const records=new Map();
 const mark=(year,names,note)=>names.split('|').forEach(n=>records.set(n,[year,note]));
 mark(1781,'Uranus','William Herschel observed a moving disc through a telescope.');
 mark(1846,'Neptune','Galle and d’Arrest found the planet near Le Verrier’s predicted position.');
 mark(1930,'Pluto','Clyde Tombaugh compared photographs with a blink comparator.');
 mark(1610,'Io|Europa|Ganymede|Callisto','Galileo tracked points of light changing position around Jupiter.');
 mark(1877,'Phobos|Deimos','Asaph Hall observed the moons with the US Naval Observatory refractor.');
 mark(1655,'Titan','Christiaan Huygens followed a satellite of Saturn with a telescope.');
 for(const [y,n] of [[1671,'Iapetus'],[1672,'Rhea'],[1684,'Tethys|Dione']])mark(y,n,'Giovanni Domenico Cassini made telescopic observations of Saturn.');
 mark(1789,'Enceladus|Mimas','William Herschel identified a faint satellite near Saturn’s rings.');
 mark(1848,'Hyperion','Independent telescopic observations by the Bonds and William Lassell.');
 mark(1898,'Phoebe','William Pickering identified the moon on photographic plates.');
 mark(1966,'Janus|Epimetheus','First observations of the co-orbital pair. Their distinct orbits were resolved later.');
 mark(1980,'Helene|Telesto|Calypso','Ground-based telescopes revealed a small Trojan moon of Saturn.');
 mark(1980,'Atlas|Prometheus|Pandora','Identified in Voyager photographs of Saturn’s rings.');
 mark(1990,'Pan','Mark Showalter found Pan in archived Voyager 2 images.');
 mark(1787,'Titania|Oberon','William Herschel observed satellites orbiting Uranus.');
 mark(1851,'Ariel|Umbriel','William Lassell observed the moons through a reflecting telescope.');
 mark(1948,'Miranda','Gerard Kuiper identified the moon from telescope photographs.');
 mark(1846,'Triton','William Lassell observed Triton shortly after the discovery of Neptune.');
 mark(1949,'Nereid','Gerard Kuiper identified this distant satellite of Neptune photographically.');
 mark(1989,'Proteus','Voyager 2 imaged the moon during its passage by Neptune.');
 mark(1978,'Charon','James Christy noticed a recurring bulge in photographs of Pluto.');
 for(const [y,n] of [[2005,'Nix|Hydra'],[2011,'Kerberos'],[2012,'Styx']])mark(y,n,'Hubble imaging revealed a faint companion orbiting the Pluto system.');
 for(const [y,n] of [[1801,'Ceres'],[1802,'Pallas'],[1804,'Juno'],[1807,'Vesta'],[1845,'Astraea'],[1847,'Hebe|Iris|Flora'],[1848,'Metis'],[1849,'Hygiea'],[1850,'Parthenope|Victoria|Egeria'],[1851,'Irene|Eunomia'],[1852,'Psyche|Thetis|Melpomene|Fortuna|Massalia|Lutetia|Kalliope|Thalia'],[1853,'Themis|Phocaea|Proserpina'],[1854,'Bellona|Amphitrite|Urania|Euphrosyne'],[1853,'Euterpe'],[1898,'Eros'],[1999,'Bennu|Ryugu'],[2004,'Apophis']])
 mark(y,n,y<1890?'Telescopic searches revealed motion against background stars.':y===1898?'Photographic observations revealed a near-Earth asteroid.':'Repeated survey images showed the asteroid moving across the sky.');
 for(const [y,n] of [[1986,'103P/Hartley 2'],[1862,'109P/Swift-Tuttle'],[1812,'12P/Pons-Brooks'],[1904,'19P/Borrelly'],[1900,'21P/Giacobini-Zinner'],[1786,'2P/Encke'],[1948,'46P/Wirtanen'],[1865,'55P/Tempel-Tuttle'],[1969,'67P/Churyumov-Gerasimenko'],[1978,'81P/Wild 2'],[1867,'9P/Tempel 1']])mark(y,n,'Modern discovery apparition. Subsequent observations helped establish the returning orbit.');
 mark(1705,'Halley','Edmond Halley connected earlier sightings and predicted a return. The comet had been seen since antiquity.');
 for(const [y,n] of [[2000,'Varuna'],[2002,'Quaoar'],[2003,'Sedna'],[2004,'Orcus'],[2005,'Makemake|Eris|Haumea'],[2007,'Gonggong'],[2014,'Arrokoth']])mark(y,n,y===2014?'Hubble images revealed a distant target for New Horizons.':y===2005?'Public announcement of detections from outer Solar System surveys. Images may predate this year.':'Astronomers identified slow motion in repeated images beyond Neptune.');
 mark(964,'Andromeda','Al-Sufi described a faint cloud in the Book of Fixed Stars. Earlier sightings are possible.');
 mark(1974,'Sagittarius A*','Balick and Brown detected the compact radio source at the Galactic Centre. Stellar orbits later established its mass.');
 mark(1773,'Whirlpool','Charles Messier observed a nebulous object while searching for comets.');
 mark(1764,'Triangulum','Charles Messier catalogued M33 after observing it in August. Earlier sightings are possible.');
 mark(1781,'Pinwheel','Pierre Méchain discovered M101 in Ursa Major.');
 mark(1781,'Sombrero','Pierre Méchain discovered M104 in Virgo.');
 mark(1835,'NGC 1300','John Herschel discovered this galaxy in Eridanus on 11 December.');
 mark(1610,'Orion Nebula','Early telescopic observation by Nicolas-Claude Fabri de Peiresc.');
 mark(1731,'Crab Nebula','John Bevis observed the nebula. The supernova was recorded in 1054.');
 mark(1764,'Trifid Nebula','Charles Messier catalogued this object during telescopic observations.');
 mark(1882,'Red Spider Nebula','Edward Pickering identified the planetary nebula NGC 6537.');
 for(const [y,n] of [[1977,'Voyager 1'],[1990,'Hubble'],[1998,'ISS'],[2021,'Webb'],[2025,'SPHEREx']])mark(y,n,n==='ISS'?'Zarya, the first ISS module, launched into low Earth orbit.':'Launch year of the spacecraft.');
 return Array.from(document.querySelectorAll('.si'),b=>{
  const key=b.dataset.body,d=catalogue[key],name=d?.n||b.querySelector('.nm').textContent;
  let event=records.get(name);
  if(d?.er)event=[d.year,'NASA Exoplanet Archive discovery year · '+d.method+'. '+(d.method==='Transit'?'The planet periodically dims its host system.':d.method==='Radial Velocity'?'The star’s spectrum shifts as it moves along our line of sight.':'')];
  if(d?.g==='Star'||['Sun','Mercury','Venus','Earth','Mars','Jupiter','Saturn','Moon'].includes(name))event=[0,name==='Earth'?'Our home world has no discovery date.':'Visible to the unaided eye. No single discovery date is known.'];
  if(!d)event=[Infinity,key==='planetx'?'Hypothetical planet. No confirmed discovery.':'This illustration represents a class of objects, without an individual discovery date.'];
  if(!event)throw Error('Missing timeline record: '+name);
  return {key,name,year:event[0],note:event[1],group:d?.g||'Illustrative'}
 }).sort((a,b)=>a.year-b.year||a.name.localeCompare(b.name))
}
