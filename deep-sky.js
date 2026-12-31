// Telescope mosaics are projected on the existing sky targets. The long side
// is in compressed scene units. Keep the two Sagittarius nebulae separate.
const deepSky = {
 whirlpool: {span:190, pixels:8192, aspect:8192/5688, feather:.65,
  credit:'NASA, ESA, S. Beckwith (STScI) and the Hubble Heritage Team (STScI/AURA)'},
 crab: {span:145, pixels:3864, aspect:1, feather:.70,
  credit:'NASA, ESA, J. Hester and A. Loll (Arizona State University)'},
 orion: {span:78, pixels:8192, aspect:1, feather:.34, view:[.2,1,.5],
  credit:'NASA, ESA, M. Robberto (STScI/ESA) and the Hubble Space Telescope Orion Treasury Project Team'},
 redspider: {span:56, view:[1,-.46,-.35], pixels:3204, aspect:3204/1784, feather:.52,
  credit:'ESA/Garrelt Mellema (Leiden University, the Netherlands)'},
 trifid: {span:78, view:[1,.28,-.48], pixels:5752, aspect:3496/5752, feather:.32,
  credit:'ESO', source:'https://www.eso.org/public/images/eso0930a/'}
};
const skyLoader = new THREE.TextureLoader();

// Follow the brightness of the outer filaments as the field fades to space.
// Use normal alpha blending so dark lanes still obscure background stars.
function softenPhoto(shader, feather, region=new THREE.Vector4(0,0,1,0)){
 shader.uniforms.photoRegion={value:region};
 shader.uniforms.featherStart={value:feather};
 shader.fragmentShader='uniform float featherStart; uniform vec4 photoRegion;\n'+shader.fragmentShader.replace(
  '#include <map_fragment>', `
  // Fade the whole mosaic, never the edges of individual tiles.
  vec2 imageUV = photoRegion.xy + vUv * photoRegion.z;
  vec2 sampleUV = mix(imageUV, vUv, photoRegion.w);
  diffuseColor *= mapTexelToLinear(texture2D(map, sampleUV));
  vec2 p = abs(imageUV * 2.0 - 1.0);
  float radius = mix(length(p), sqrt(length(p*p)), 0.76);
  float light = max(max(diffuseColor.r, diffuseColor.g), diffuseColor.b);
  float edge = mix(featherStart, 0.93, light * 0.67);
  float coverage = 1.0 - smoothstep(edge, 1.0, radius);
  // Keep photographic highlights below the scene's bloom threshold.
  diffuseColor.rgb *= 1.0 - 0.09 * smoothstep(0.72, 1.0, light);
  diffuseColor.a *= coverage * smoothstep(0.015, 0.13, light);
  `
 );
}

function showPhoto(k, texture){
 const field=deepSky[k], sprite=field.sprite, mat=sprite.material;
 if(!field.ready){
  mat.map.dispose(); // Original procedural fallback
  mat.opacity=1;
  mat.onBeforeCompile=shader=>softenPhoto(shader,field.feather);
  mat.needsUpdate=true;
  sprite.scale.set(field.width,field.height,1);
  field.ready=true;
  const label=info[k];
  label[0]=catalogue[k].g.toUpperCase()+' · '+(field.source?'ESO':'HUBBLE');
  label[2]=label[2].split(' This is an illustrative model')[0]+' Telescope image projected at an illustrative scale.';
  label[3]='Deep sky';
  label[4]=field.credit;
  if(selected===k)select(k);
 }
 mat.map=texture;
}

for(const [k,field] of Object.entries(deepSky)){
 const group=objects[k], sprite=group.children.find(child=>child.isSprite);
 field.sprite=sprite;
 field.width=field.span*Math.min(1,field.aspect);
 field.height=field.span/Math.max(1,field.aspect);
 // The legacy spherical pick mesh can span two nearby catalogue objects.
 // Use the actual image bounds, including Whirlpool's companion, instead.
 group.children.find(child=>child.isMesh).raycast=()=>{};
 sprite.raycast=THREE.Sprite.prototype.raycast;
 sprite.scale.set(field.span,field.span,1);
 group.userData.r=field.height/2;
 skyLoader.load('./deep-sky/preview/'+k+'.jpg', texture=>{
  field.preview=texture;
  if(!field.full)showPhoto(k,texture);
  else if(follow!==k)releasePhoto(k);
 });
}

// Return to the small map when leaving a target. If its preview failed,
// retain the full map as the only photographic fallback.
function releasePhoto(key){
 const field=deepSky[key];
 if(!field.full || !field.preview)return;
 showPhoto(key,field.preview);
 field.full.dispose();
 field.full=null;
}
function focusPhoto(k){
 clearTiles();
 for(const key of Object.keys(deepSky))if(key!==k)releasePhoto(key);
 const field=deepSky[k];
 if(!field || field.full || field.loading)return;
 field.loading=true;
 skyLoader.load('./deep-sky/'+k+'.jpg', texture=>{
  field.loading=false;
  if(follow!==k){texture.dispose();return}
  field.full=texture;
  showPhoto(k,texture);
 },undefined,()=>{field.loading=false});
}

resetAngleButton.addEventListener('click',()=>focusPhoto(null));

function photoDistance(field){
 const width=innerWidth, height=innerHeight;
 const side=width>900&&!document.body.classList.contains('side-off')?280:0;
 const availableWidth=Math.max(width*.42,width-2*side)*.98;
 const frame=Math.max(field.width*height/availableWidth,field.height/.81);
 return frame/(2*Math.tan(camera.fov*rad/2));
}

// Some sightlines intersect other enlarged objects at compressed distances.
// Approach these targets from the side while preserving their sky positions.
function framePhoto(k){
 const field=deepSky[k];
 if(field.view)off.fromArray(field.view);
 else off.copy(objects[k].position).negate();
 off.setLength(photoDistance(field));
}

window.addEventListener('resize',()=>{
 const field=deepSky[follow];
 if(!field)return;
 const scale=photoDistance(field)/off.length();
 off.multiplyScalar(scale);
 if(!fly)camera.position.sub(controls.target).multiplyScalar(scale).add(controls.target);
});

// The original star sphere ends inside the galaxy catalogue. Carry it
// along during a deep-sky visit and render it behind the telescope fields.
function photoBackground(){
 const active=!!deepSky[follow];
 updateLens(deepSky[follow]);
 for(const points of skyP){
  // voyUpdate restores the original star positions before each frame.
  if(active)points.position.copy(camera.position);
  points.renderOrder=active ? -8 : 0;
 }
}

// All tiles share their parent's projection. Each one starts on its section
// of the 2K base map, so slow or failed requests leave no gaps.
const detailTiles=new Map();
function dropTile(id,tile){
 tile.parent.remove(tile);
 if(tile.userData.loaded)tile.material.map.dispose();
 tile.material.dispose();
 detailTiles.delete(id);
}
let tiledField;
function clearTiles(){
 if(!tiledField)return;
 tiledField.sprite.material.visible=true;
 tiledField=null;
 for(const [id,tile] of detailTiles)dropTile(id,tile);

}
function addTile(field,x,y,n,id){
 const region=new THREE.Vector4(x/n,1-(y+1)/n,1/n,0);
 const mat=new THREE.SpriteMaterial({map:field.full,depthWrite:false});
 mat.onBeforeCompile=shader=>softenPhoto(shader,field.feather,region);
 const tile=new THREE.Sprite(mat);
 tile.center.set(n/2-x,1+y-n/2);
 tile.scale.set(field.width/n,field.height/n,1);
 tile.frustumCulled=false; // Bounding spheres ignore the sprite centre offset.
 tile.raycast=()=>{};
 tile.renderOrder=field.sprite.renderOrder;
 field.sprite.parent.add(tile);
 detailTiles.set(id,tile);
 skyLoader.load('./deep-sky/'+follow+'/'+x+'-'+y+'.jpg', texture=>{
  if(!tile.parent){texture.dispose();return}
  tile.userData.loaded=true;
  mat.map=texture;
  region.w=1;
 });
}

const photoCenter=new THREE.Vector3();
function drawTiles(field,height){
 tiledField=field;
 camera.updateMatrixWorld();
 photoCenter.copy(objects[follow].position).applyMatrix4(camera.matrixWorldInverse);
 const n=field.pixels>6000?8:4, w=field.width/n, h=field.height/n;
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const id=y*n+x, tile=detailTiles.get(id);
  const cx=photoCenter.x+(x+.5-n/2)*w, cy=photoCenter.y+(n/2-y-.5)*h;
  const visible=Math.abs(cx)<(height*camera.aspect+w)/2 && Math.abs(cy)<(height+h)/2;
  if(visible&&!tile)addTile(field,x,y,n,id);
  if(!visible&&tile)dropTile(id,tile);
 }
}

let lensActive=null;
function updateLens(field){
 const ready=!!field&&!fly;
 const lens=elById('pxLens');
 if(ready===lens.hidden)lens.hidden=!ready;
 const frustum=2*Math.tan(camera.fov*rad/2);
 const scale=ready?field.span*innerHeight*renderer.getPixelRatio()/frustum:0;
 // Stop at the resolution of the actual observation, including wheel/pinch.
 const closest=ready?Math.min(off.length(),scale/(field.pixels*1.35)):0;
 let distance=camera.position.distanceTo(controls.target);
 if(distance<closest){
  distance=closest;
  camera.position.sub(controls.target).setLength(distance).add(controls.target);
 }
 const zoom=ready?off.length()/distance:1;
 const pan=zoom>1.08;
 if(lensActive!==pan){
  controls.mouseButtons.LEFT=pan?THREE.MOUSE.PAN:THREE.MOUSE.ROTATE;
  controls.touches.ONE=pan?THREE.TOUCH.PAN:THREE.TOUCH.ROTATE;
  lensActive=pan;
 }
 const tiled=ready && field.full && zoom>=2.25 && scale/distance>1900;
 if(tiled)drawTiles(field,distance*frustum);
 else clearTiles();
 // A hidden material keeps the sprite available for picking.
 if(field)field.sprite.material.visible=!tiled;
 if(!ready)return;
 const value=zoom.toFixed(1).replace(/\.0$/,'')+'×';
 if(elById('pxFit').textContent!==value)elById('pxFit').textContent=value;
 const zoomIn=elById('pxIn'),zoomOut=elById('pxOut');
 if(zoomIn.disabled!==(distance<=closest*1.001))zoomIn.disabled=distance<=closest*1.001;
 if(zoomOut.disabled!==(zoom<1.01))zoomOut.disabled=zoom<1.01;
}
function zoomPhoto(factor){
 const field=deepSky[follow];
 if(!field||fly)return;
 const current=camera.position.distanceTo(controls.target);
 const distance=Math.min(off.length(),current*factor);
 if(distance>=off.length()){
  controls.target.copy(objects[follow].position);
  camera.position.copy(controls.target).add(off);
 }else camera.position.sub(controls.target).setLength(distance).add(controls.target);
 controls.update();
}
