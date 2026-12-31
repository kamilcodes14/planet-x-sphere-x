// Distances in the lens shader are Schwarzschild radii. The catalogue uses
// parsecs and the same compressed skyRadius projection as other deep targets.
const originalSkyAnchor=new THREE.Vector3(-500,-260,-1150);
const BH_RS=3.2;
const bh=new THREE.Group();
bh.name='blackhole';
bh.userData.r=BH_RS*5;
bh.add(new THREE.Mesh(new THREE.SphereGeometry(BH_RS*5,12,8),new THREE.MeshBasicMaterial({visible:false})));
scene.add(bh);objects.blackhole=bh;selectables.push(bh);
const bhPos=bh.position;
function frameBlackHole(){
 // This oblique approach clears the foreground Sagittarius nebulae.
 off.set(-.58,.205,-1).setLength(BH_RS*Math.max(17,10.5*innerHeight/innerWidth));
}
addEventListener('resize',()=>{
 if(follow!=='blackhole')return;
 const distance=off.length();
 frameBlackHole();
 if(!fly)camera.position.sub(controls.target).multiplyScalar(off.length()/distance).add(controls.target);
});
const bhArm=new THREE.Vector3();
const bhGuard=()=>{
 const arm=bhArm.subVectors(camera.position,bhPos);
 if(arm.lengthSq()<(3.4*BH_RS)**2){
  if(!arm.lengthSq())arm.z=1;
  camera.position.copy(bhPos).add(arm.setLength(3.4*BH_RS));
 }
};
{
 const normal=new THREE.Vector3(-.136,1,.17).normalize();
 const ex=new THREE.Vector3(1,0,0).addScaledVector(normal,-normal.x).normalize();
 const ez=new THREE.Vector3().crossVectors(ex,normal);
 // A repeatable stellar backdrop and shared turbulence lookup. Refracting
 // the actual outgoing ray direction produces arcs around the capture cone.
 let seed=39849;
 function random(){seed=seed*16807%2147483647;return seed/2147483647}
 const data=Uint8Array.from({length:256*256*4},()=>random()*256);
 const noise=new THREE.DataTexture(data,256,256,THREE.RGBAFormat);
 noise.wrapS=noise.wrapT=THREE.RepeatWrapping;
 noise.magFilter=THREE.LinearFilter;noise.minFilter=THREE.LinearMipMapLinearFilter;
 noise.generateMipmaps=true;noise.needsUpdate=true;
 const canvas=document.createElement('canvas');canvas.width=4096;canvas.height=2048;
 const ctx=canvas.getContext('2d');
 ctx.fillStyle='#010207';ctx.fillRect(0,0,4096,2048);
 const hues=['#b1c9f7','#819bcb','#fee6c7','#fff7e5','#dde5ff'];
 for(let i=0;i<44000;i++){
  const x=random()*4096,y=1024+Math.asin(random()*2-1)*2048/Math.PI;
  const weight=random()**9, r=.4+weight*.77;
  ctx.fillStyle=hues[Math.floor(random()*5)];
  ctx.globalAlpha=random()*.5+.45*weight;
  ctx.fillRect(x-r,y-r,r*2,r*2);
  if(weight>.8){ctx.globalAlpha=.075;ctx.beginPath();ctx.arc(x,y,r*2.6,0,2*Math.PI);ctx.fill()}
 }
 const sky=new THREE.CanvasTexture(canvas);
 sky.wrapS=THREE.RepeatWrapping;
 const uniforms={
  uC:{value:bhPos},uRs:{value:BH_RS},uTime:{value:0},uPixel:{value:0},
  uNoise:{value:noise},uSky:{value:sky},uExtent:{value:22},
  uBasis:{value:new THREE.Matrix3().set(ex.x,ex.y,ex.z,normal.x,normal.y,normal.z,ez.x,ez.y,ez.z)}
 };
 const material=new THREE.ShaderMaterial({
  uniforms,
  vertexShader:`
   uniform vec3 uC;
   uniform float uExtent,uRs;
   varying vec3 vWorld;
   void main(){
    vec3 right=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]);
    vec3 up=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
    vWorld=uC+(right*position.x+up*position.y)*uExtent*uRs;
    gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.);
   }`,
  fragmentShader:'/* BH_FRAGMENT */',
  transparent:true,depthWrite:false
 });
 const quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),material);
 quad.frustumCulled=false;
 quad.renderOrder=12;
 quad.raycast=()=>{};
 const viewport=new THREE.Vector2();
 quad.onBeforeRender=(renderer,scene,camera)=>{
  renderer.getDrawingBufferSize(viewport);
  uniforms.uPixel.value=2*Math.tan(camera.fov*Math.PI/360)/viewport.y;
  uniforms.uTime.value=elapsed;
 };
 scene.add(quad);
}
