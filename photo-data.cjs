// Telescope mosaics are projected on the existing sky targets. The long side
// is in compressed scene units. Keep the two Sagittarius nebulae separate.
const deepSky = {
 whirlpool: {span:190, pixels:8192, aspect:8192/5688, feather:.65,
  credit:'NASA, ESA, S. Beckwith (STScI) and the Hubble Heritage Team (STScI/AURA)'},
 crab: {span:145, pixels:3864, aspect:1, feather:.70,
  credit:'NASA, ESA, J. Hester and A. Loll (Arizona State University)'},
 orion: {span:78, pixels:8192, aspect:1, feather:.34, view:[.2,1,.5],
  source:'https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/messier-42/',
  credit:'NASA, ESA, M. Robberto (STScI/ESA) and the Hubble Space Telescope Orion Treasury Project Team'},
 redspider: {span:56, view:[1,-.46,-.35], pixels:3204, aspect:3204/1784, feather:.52,
  credit:'ESA/Garrelt Mellema (Leiden University, the Netherlands)'},
 trifid: {span:78, view:[1,.28,-.48], pixels:5752, aspect:3496/5752, feather:.32,
  credit:'ESO', telescope:'MPG/ESO 2.2 m', source:'https://www.eso.org/public/images/eso0930a/'}
};
for(const [key,entry] of Object.entries(require('./galaxies.json')))deepSky[key]=entry.photo;
module.exports=deepSky;
