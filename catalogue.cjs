// Both browser builds and the research APIs use the same sky coordinates.
// Keep the photo configuration out of the science records.
const catalogue={...require('./catalog.json')};
// Adopt a single physical solution for each target in both browser views.
// The last sky coordinate is parsecs. Error pairs give the reported lower
// and upper uncertainty magnitudes in that same unit.
function distanceEstimate(key,pc,distanceErrorPc,distanceMethod,url){
 const entry=catalogue[key];
 catalogue[key]={...entry,sky:[entry.sky[0],entry.sky[1],pc],ly:Math.round(pc*3.26156),
  distanceErrorPc,distanceMethod,url};
}
// Menten et al. (2007), stellar parallax in the Orion Nebula Cluster.
distanceEstimate('orion',414,[7,7],'VLBA cluster parallax','https://arxiv.org/abs/0709.0485');
// Joyce et al. (2020), same solution as the 764 solar radii flight model.
distanceEstimate('betelgeuse',168,[15,27],'Stellar modelling','https://arxiv.org/abs/2006.09837');
for(const [key,{catalog}] of Object.entries(require('./galaxies.json'))){
 if(Object.hasOwn(catalogue,key))throw Error('Duplicate catalogue key: '+key);
 if(catalog?.g!=='Galaxy'||!catalog.n||!catalog.sky)throw Error('Invalid galaxy: '+key);
 catalogue[key]=catalog;
}
catalogue.blackhole=require('./black-hole.cjs').record;
module.exports=catalogue;
