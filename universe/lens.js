// Camera-relative lens. One local scene unit is one Schwarzschild radius.
// The parent handles global floating-origin conversion and visibility.
function createLens(){
 const object=new THREE.Group();
 object.name='Sagittarius A*';
 const normal=new THREE.Vector3(.158,1,-.154).normalize();
 const ex=new THREE.Vector3(1,0,0).addScaledVector(normal,-normal.x).normalize();
 const ez=new THREE.Vector3().crossVectors(ex,normal);
 const rest=new THREE.Matrix3().set(ex.x,ex.y,ex.z,normal.x,normal.y,normal.z,ez.x,ez.y,ez.z);
 let seed=99731;
 function rand(){seed=seed*16807%2147483647;return seed/2147483647}
 const noise=new THREE.DataTexture(Uint8Array.from({length:256*256*4},()=>rand()*256),256,256,THREE.RGBAFormat);
 noise.wrapS=noise.wrapT=THREE.RepeatWrapping;
 noise.magFilter=THREE.LinearFilter;noise.minFilter=THREE.LinearMipmapLinearFilter;
 noise.generateMipmaps=true;noise.needsUpdate=true;
 // The outgoing ray samples this stable all-sky field. The outer lens blends
 // into the surrounding explorer sky as gravitational deflection falls away.
 const c=document.createElement('canvas');c.width=2048;c.height=1024;
 const ctx=c.getContext('2d');
 ctx.fillStyle='#010205';ctx.fillRect(0,0,c.width,c.height);
 const hues=['#afc7ff','#a0c9ff','#f7dfbb','#fffff4','#dae4ff'];
 for(let i=0;i<20000;i++){
  const x=rand()*2048,y=512+Math.asin(rand()*2-1)*1024/Math.PI;
  const weight=rand()**8,r=.33+weight*.52;
  ctx.fillStyle=hues[Math.floor(rand()*5)];
  ctx.globalAlpha=rand()*.48+.4*weight;
  ctx.fillRect(x-r,y-r,r*2,r*2);
  if(weight>.6){ctx.globalAlpha=.059;ctx.beginPath();ctx.arc(x,y,r*2.5,0,2*Math.PI);ctx.fill()}
 }
 const sky=new THREE.CanvasTexture(c);
 sky.wrapS=THREE.RepeatWrapping;
 const uniforms={
  uC:{value:new THREE.Vector3()},uRs:{value:1},uTime:{value:0},uPixel:{value:0},
  uNoise:{value:noise},uSky:{value:sky},uExtent:{value:22},uBasis:{value:rest.clone()}
 };
 const material=new THREE.ShaderMaterial({
  uniforms,
  vertexShader:`
   uniform vec3 uC;
   uniform float uExtent,uRs;
   varying vec3 vWorld;
   void main(){
    vec3 axis=normalize(cameraPosition-uC);
    vec3 right=cross(vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]),axis);
    if(dot(right,right)<.00001)right=cross(vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),axis);
    right=normalize(right);
    vec3 up=cross(axis,right);
    vWorld=uC+(right*position.x+up*position.y)*uExtent*uRs;
    gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.);
    // The quad is a sampling surface, so a smaller-than-near sphere can
    // still be traced when a frame spans planetary and Galactic distances.
    gl_Position.z=max(gl_Position.z,-.999*gl_Position.w);
   }`,
  fragmentShader:'/* BH_FRAGMENT */',
  transparent:true,depthWrite:false
 });
 const quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),material);
 quad.frustumCulled=false;
 quad.renderOrder=12;
 quad.raycast=()=>{};
 object.add(quad);
 const viewport=new THREE.Vector2(),unrotate=new THREE.Matrix3(),rotation=new THREE.Matrix4(),scale=new THREE.Vector3();
 function update(timeSeconds,camera,renderer){
  uniforms.uTime.value=timeSeconds;
  object.updateWorldMatrix(true,false);
  uniforms.uC.value.setFromMatrixPosition(object.matrixWorld);
  uniforms.uRs.value=scale.setFromMatrixScale(object.matrixWorld).x;
  quad.visible=uniforms.uRs.value>0&&camera.position.distanceToSquared(uniforms.uC.value)>0;
  rotation.extractRotation(object.matrixWorld);
  uniforms.uBasis.value.multiplyMatrices(rest,unrotate.setFromMatrix4(rotation).transpose());
  const target=renderer.getRenderTarget();
  const height=target?target.height:renderer.getDrawingBufferSize(viewport).y;
  uniforms.uPixel.value=2/(camera.projectionMatrix.elements[5]*Math.max(1,height));
 }
 return {object,update};
}
