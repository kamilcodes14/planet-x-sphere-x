// Run with node deep-sky-test.cjs. Use the project's actual Three.js objects
// and control image arrival order without depending on the network or GPU.
const assert=require('node:assert/strict'), fs=require('node:fs'), vm=require('node:vm');
const THREE=require('three'), catalogue=require('./catalogue.cjs');
const deepSky=structuredClone(require('./photo-data.cjs')),keys=Object.keys(deepSky);
const pending=new Map(), objects={}, info={};
class Loader {
 load(path,done,progress,fail){
  assert(fs.statSync(path).size>0,path);
  pending.set(path,{done,fail});
 }
}
for(const k of keys){
 const group=objects[k]=new THREE.Group();
 group.add(new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.Texture()})),new THREE.Mesh());
 group.position.set(1,2,3);
 info[k]=['MODEL',catalogue[k].n,'Target. This is an illustrative model.'];
}
const ctx=vm.createContext({
 THREE:{...THREE,TextureLoader:Loader},objects,info,catalogue,deepSky,selected:'earth',follow:null,
 select(){},window:{addEventListener(){}},resetAngleButton:{addEventListener(){}},
 document:{body:{classList:{contains:()=>false}}},camera:new THREE.PerspectiveCamera(48),
 off:new THREE.Vector3(),rad:Math.PI/180
});
const fields=vm.runInContext(fs.readFileSync('deep-sky.js','utf8')+'\ninitPhotos();deepSky',ctx);
assert.equal(pending.size,keys.length);
assert(!fields.andromeda);
function arrive(k,preview=false){
 const path='./deep-sky/'+(preview?'preview/':'')+k+'.jpg';
 const image=new THREE.Texture();
 pending.get(path).done(image);
 pending.delete(path);
 return image;
}
function focus(k){ctx.follow=ctx.selected=k;ctx.focusPhoto(k)}
for(const k of keys){
 const f=fields[k];
 for(const [w,h] of [[390,844],[844,390],[1280,800],[1920,1080]]){
  ctx.innerWidth=w;ctx.innerHeight=h;
  ctx.framePhoto(k);
  const dist=ctx.off.length(),height=dist*2*Math.tan(ctx.camera.fov*ctx.rad/2);
  assert(dist<800 && f.height<=height && f.width<=height*w/h,k+' framing');
 }
 if(k!=='trifid')arrive(k,true);
}
focus('trifid');
const full=arrive('trifid');
arrive('trifid',true);
assert.equal(fields.trifid.sprite.material.map,full);
let released=false;
full.addEventListener('dispose',()=>{released=true});
focus('whirlpool');
assert(released);
assert.equal(fields.trifid.sprite.material.map,fields.trifid.preview);
focus('crab');
arrive('whirlpool');
assert.equal(fields.whirlpool.sprite.material.map,fields.whirlpool.preview);
pending.get('./deep-sky/crab.jpg').fail();
assert.equal(fields.crab.sprite.material.map,fields.crab.preview);
focus('crab');
arrive('crab');
assert(fields.crab.full);
console.log('Deep-sky framing, late images, fallback, retries and texture disposal passed');

for(const [k,field] of Object.entries(fields)){
 const n=field.pixels>6000?8:4;
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const path='deep-sky/'+k+'/'+x+'-'+y+'.jpg';
  const data=fs.readFileSync(path);
  assert.equal(data.readUInt16BE(0),0xffd8,path);
  assert.equal(data.readUInt16BE(data.length-2),0xffd9,path);
 }
}
// A late tile must never replace an image on another target.
const field=fields.crab;
ctx.addTile(field,1,2,4,9);
const part=objects.crab.children.at(-1);
assert.equal(part.material.map,field.full);
assert.equal(part.center.x,1);
assert.equal(part.center.y,1);
const done=pending.get('./deep-sky/crab/1-2.jpg').done;
ctx.dropTile(9,part);
const tileImage=new THREE.Texture();
let staleDisposed=false;
tileImage.addEventListener('dispose',()=>{staleDisposed=true});
done(tileImage);
assert(staleDisposed);
console.log('All 432 detail tiles and stale request cleanup passed');
