// Positions are heliocentric in light-years. X points to l=270°, Y to the
// north Galactic pole, and -Z to the Galactic centre. Retain doubles on the
// CPU. The renderer only uploads offsets relative to the moving observer.
function createAtlas(THREE,catalogue,fields,epoch=null){
 const V=THREE.Vector3, Q=THREE.Quaternion;
 const rad=Math.PI/180, km=1/9460730472580.8, AU=149597870.7*km, pc=3.26156;
 const galactic=new THREE.Matrix3().set(
   -.4941094279,.4448296300,-.7469822445,
   -.8676661490,-.1980763734,.4559837762,
    .0548755604,.8734370902,.4838350155);
 function direction([a,d,p]){
  const c=Math.cos(d*rad);
  return new V(c*Math.cos(a*rad),c*Math.sin(a*rad),Math.sin(d*rad)).applyMatrix3(galactic).multiplyScalar(p*pc);
 }
 function orbital(ref){
  return new V(...ref).applyAxisAngle(new V(1,0,0),23.43928*rad).applyMatrix3(galactic).multiplyScalar(AU);
 }
 // Convert the observatory's right-handed scene basis (X, Z, −Y) to
 // Galactic axes. The angle of the prime meridian is applied separately.
 const fromScene=new Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(
  orbital([1,0,0]).normalize(),orbital([0,0,1]).normalize(),orbital([0,-1,0]).normalize()));
 const objects={};
 function add(id,name,group,type,pos,r,meta={},basis=new Q()){
  objects[id]={id,name,group,type,pos,r,basis,...meta};
 }
 const planetNames=['sun','mercury','venus','earth','moon','mars','jupiter','saturn','uranus','neptune'];
 for(const id of planetNames){
  const data=catalogue[id],state=epoch?.states[id],ref=state?.ref||data.ref;
  const p=ref?orbital(ref):new V();
  if(id==='moon')p.add(objects.earth.pos);
  const axis=state?fromScene.clone().multiply(new Q().fromArray(state.axis)):null;
  add(id,data.n,'Solar System','world',p,data.r*km,{diameter:2*data.r,ref,axis,spin:state?.spin,gm:data.gm});
 }
 // Use the same heliocentric vectors as the telescope for the large
 // main-belt targets. The standalone viewer uses its labelled reference epoch.
 for(const id of ['ceres','sb20000002','sb20000004']){
  const data=catalogue[id];if(!data)continue;
  const ref=epoch?.states[id]?.ref||data.ref;
  add(id,data.n,'Main belt','minor',orbital(ref),data.r*km,{
   diameter:2*data.r,number:id==='ceres'?'Dwarf planet':'Asteroid',ref,
   referenceOnly:!!epoch&&!epoch.states?.[id],
   source:'https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html#/?sstr='+data.des
  });
 }
 const saturn=objects.saturn;
 const pole=saturn.axis||new Q().setFromEuler(new THREE.Euler(.24,0,-.26,'ZXY'));
 const normal=new V(0,1,0).applyQuaternion(pole);
 // A co-orbiting patch on the illuminated side of the A ring.
 const sunward=saturn.pos.clone().normalize().negate();
 if(normal.dot(sunward)<0)normal.negate();
 const radial=sunward.projectOnPlane(normal).normalize().applyAxisAngle(normal,1.08);
 saturn.ring={normal,radial,origin:saturn.pos.clone().addScaledVector(radial,saturn.r*2.18)};
 // A speculative destination only. Never use this illustrative location in the ephemeris.
 add('planetx','Planet X','Solar System','world',orbital([412,-255,127]),2.9*objects.earth.r,{hypothetical:true});
 add('solar','Solar System','Solar System','system',new V(),31*AU,{});
 for(const [id,k,radius,color] of [['sirius','hip32349',1.71,0xbacfff],['alpha','hip71683',1.22,0xffe0a3],['vega','hip91262',2.36,0xd9ecff],['betelgeuse','betelgeuse',764,0xff8350]]){
  const data=catalogue[k];
  const pos=epoch?.stars[k]?orbital(epoch.stars[k]).multiplyScalar(pc/AU):direction(data.sky);
  add(id,id==='alpha'?'Alpha Centauri A':data.n,'Stars','star',pos,objects.sun.r*radius,
   {color,ly:pos.length(),source:data.url});
 }
 const centre=direction(catalogue.blackhole.sky);
 const mass=catalogue.blackhole.massSolar;
 const rsKm=2*catalogue.sun.gm*mass/299792.458**2;
 add('blackhole','Sagittarius A*','Milky Way','lens',centre,rsKm*km,
  {ly:centre.length(),mass,source:catalogue.blackhole.url});
 const mw=new Q().setFromAxisAngle(new V(1,0,0),-Math.PI/2);
 add('milkyway','Milky Way','Milky Way','cloud',centre.clone(),58000,{
   model:0,exposure:1.42,number:'Home galaxy',source:'https://images.nasa.gov/details/PIA10748',
   credit:'NASA / JPL-Caltech / R. Hurt (SSC) · artist’s concept',image:'sky/mw6.jpg',width:100000
 },mw);
 const sizes={orion:26,crab:11,trifid:33.2,redspider:1.5,whirlpool:104000,pinwheel:170000,triangulum:60000,ngc1300:110000,sombrero:50000,andromeda:220000};
 const angles={andromeda:1.15,whirlpool:.33,pinwheel:.23,ngc1300:.45,triangulum:.63};
 for(const [id,f] of Object.entries({...fields,andromeda:{
  label:'Andromeda Galaxy',model:0,exposure:3.45,number:'M31',ly:2500000,
  source:'https://images.nasa.gov/details/PIA04921',credit:'NASA / JPL-Caltech / GALEX · ultraviolet mosaic'
 }})){
  const p=direction(catalogue[id].sky),basis=new Q().setFromUnitVectors(new V(0,0,1),p.clone().normalize().negate());
  if(angles[id])basis.multiply(new Q().setFromAxisAngle(new V(1,0,0),angles[id]));
  add(id,f.label,f.model<3?'Galaxies':'Nebulae','cloud',p,sizes[id]*.5,
   {...f,ly:catalogue[id].ly||p.length(),width:sizes[id],image:id==='andromeda'?'sky/and3.jpg':'deep-sky/'+id+'.jpg'},basis);
 }
 const route=['earth','saturn','solar','sirius','orion','milkyway','andromeda','whirlpool'];
 return {objects,route,km,AU,orbital,direction,utc:epoch?.utc};
}
if(typeof module!=='undefined')module.exports=createAtlas;
