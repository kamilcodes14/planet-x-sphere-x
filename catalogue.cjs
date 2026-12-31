// Both browser builds and the research APIs use the same sky coordinates.
// Keep the photo configuration out of the science records.
const catalogue={...require('./catalog.json')};
for(const [key,{catalog}] of Object.entries(require('./galaxies.json'))){
 if(Object.hasOwn(catalogue,key))throw Error('Duplicate catalogue key: '+key);
 if(catalog?.g!=='Galaxy'||!catalog.n||!catalog.sky)throw Error('Invalid galaxy: '+key);
 catalogue[key]=catalog;
}
catalogue.blackhole=require('./black-hole.cjs').record;
module.exports=catalogue;
