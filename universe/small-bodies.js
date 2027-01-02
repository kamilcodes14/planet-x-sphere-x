// Synthetic limb and crater relief for main-belt flybys. The catalogue
// supplies positions and radii, not the locations of individual craters.
function makeMinorBody(o,low){
 const T=THREE,V=T.Vector3,random=rng(Number(o.id.replace(/\D/g,''))||1);
 const ceres=o.id==='ceres',vesta=o.id==='sb20000004';
 const g=new T.IcosahedronGeometry(1,low?62:90),p=g.attributes.position;
 const craters=[];
 function crater(size,scale){
  const v=new V(random()-.5,random()-.5,random()-.5).normalize();
  craters.push([v,size,scale])
 }
 for(let j=0;j<165;j++)crater(.035+.22*random()**3,.095+.13*random());
 if(vesta)craters.push([new V(0,-1,.18).normalize(),.77,.2]);
 const rgb=[],point=new V(),cache=new Map(),gauss=x=>Math.exp(-x*x);
 for(let i=0;i<p.count;i++){
  const dir=point.fromBufferAttribute(p,i).normalize(),{x,y,z}=dir;
  const key=[x.toFixed(5),y.toFixed(5),z.toFixed(5)].join(',');
  if(!cache.has(key)){
   const large=Math.sin(x*6+y*3)*Math.cos(z*6-y*2);
   let h=large*(ceres?.005:.044),soil=.85+.09*large;
   for(const [center,r,depth] of craters){
    const q=dir.distanceToSquared(center)/(r*r);if(q>2)continue;
    const d=Math.sqrt(q);
    h+=r*depth*(.48*gauss((d-.98)*10)-Math.max(0,1-q)**1.5);
    soil+=.20*gauss((d-1)*6)-.24*gauss(d*1.9);
   }
   h+=.005*Math.sin(x*45+z*7)*Math.cos(y*48-z*16)+.004*(random()-.5);
   const pos=dir.clone().multiplyScalar(1+h);
   if(ceres)pos.multiply(new V(1.026,.949,1.026));
   else pos.multiply(vesta?new V(1.105,.857,1.065):new V(1.074,.927,1.008));
   cache.set(key,{pos,soil,normal:new V()})
  }
  const node=cache.get(key);
  p.setXYZ(i,node.pos.x,node.pos.y,node.pos.z);
  rgb.push(node.soil);
  cache.set(i,node);
 }
 const temp=new V(),edge=new V();
 for(let i=0;i<p.count;i+=3){
  const a=cache.get(i),b=cache.get(i+1),c=cache.get(i+2);
  temp.subVectors(b.pos,a.pos).cross(edge.subVectors(c.pos,a.pos));
  for(const item of [a,b,c])item.normal.add(temp)
 }
 for(let i=0;i<p.count;i++){
  const n=cache.get(i).normal.normalize();g.attributes.normal.setXYZ(i,n.x,n.y,n.z);
 }
 g.setAttribute('soil',new T.Float32BufferAttribute(rgb,1));
 const material=new T.ShaderMaterial({
  uniforms:{sun:{value:o.light},rock:{value:new V(...(ceres?[.6,.6,.59]:vesta?[.79,.72,.64]:[.6,.575,.54]))}},
  vertexShader:`attribute float soil; varying float a;varying vec3 n,v;
   void main(){n=normalMatrix*normal;v=position;a=soil;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform vec3 sun,rock;varying float a;varying vec3 n,v;
   float hash(vec3 x){x=fract(x*.1031);x+=dot(x,x.yzx+33.33);return fract((x.x+x.y)*x.z);}
   float noise(vec3 x){vec3 p=floor(x),q=fract(x);q=q*q*(3.-2.*q);
    vec3 i=vec3(1,0,0),j=i.yxz,k=i.zyx;
    return mix(mix(mix(hash(p),hash(p+i),q.x),mix(hash(p+j),hash(p+i+j),q.x),q.y),
     mix(mix(hash(p+k),hash(p+i+k),q.x),mix(hash(p+j+k),hash(p+i+j+k),q.x),q.y),q.z);}
   void main(){
    float dust=noise(v*20.)*.3+noise(v*64.)*.27+noise(v*136.)*.24+noise(v*335.)*.19;
    float lit=max(0.,dot(normalize(n),normalize(sun)));
    gl_FragColor=vec4(rock*a*(.67+.68*dust)*(.025+1.14*pow(lit,.64)),1.);
   }`
 });
 return new T.Mesh(g,material)
}

// In a local, co-orbiting frame one unit is one metre. Use doubles for
// subtracting heliocentric coordinates before uploading the small offset.
function makeRingPatch(atlas,low){
 const T=THREE,V=T.Vector3,body=atlas.objects.saturn,{normal,radial,origin}=body.ring;
 const x=normal.clone().cross(radial),basis=new T.Matrix4().makeBasis(x,normal,radial);
 const inv=basis.clone().transpose(),random=rng(31337),count=low?3700:8300;
 const target=new V(),dummy=new T.Object3D(),color=new T.Color();
 const geo=new T.IcosahedronGeometry(1,low?1:2);
 const uniforms={offset:{value:new V()},time:{value:0},gain:{value:1},sun:{value:body.pos.clone().negate().normalize()}};
 const material=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:true,
  vertexShader:`
   uniform vec3 offset,sun;uniform float time,gain;
   varying vec3 tint,grain;varying float opacity;
   void main(){
    vec3 center=instanceMatrix[3].xyz;
    float u=dot(center,vec3(17.,39.,63.));
    grain=position+fract(center.yzx*.71);
    vec3 twist=sin(position.yzx*5.+u)*.13+cos(position.zxy*8.+u*.13)*.08;
    vec3 dir=mat3(instanceMatrix)*(position*(1.+twist));
    float spin=time*(.08+.05*cos(u))+u,c=cos(spin),s=sin(spin);
    mat2 turn=mat2(c,s,-s,c);
    dir.xz=turn*dir.xz;
    center+=offset;
    center.xz=mod(center.xz+54.+vec2(time*.68+.04*sin(time+u),time*.24),108.)-54.;
    center.y+=sin(u+time*.15)*.2;
    float d=length(center);
    opacity=gain*(1.-smoothstep(35.,53.,d))*smoothstep(.8,1.55,d);
    vec3 N=mix(normal,position,.57)+twist*.8;N.xz=turn*N.xz;
    float power=dot(normalize(mat3(modelMatrix)*N),sun);
    float occlusion=.59+.41*smoothstep(-2.,2.,center.y-offset.y);
    tint=instanceColor*(.26+.95*max(0.,power)+.13*max(0.,-power))*occlusion;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(dir+center,1.);
   }`,
  fragmentShader:`varying vec3 tint,grain;varying float opacity;
   float hash(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
   float ice(vec3 p){
    vec3 i=floor(p),q=fract(p);
    q=q*q*(3.-2.*q);
    vec3 x=vec3(1,0,0),y=x.yxz,z=x.yzx;
    return mix(mix(mix(hash(i),hash(i+x),q.x),mix(hash(i+y),hash(i+x+y),q.x),q.y),
     mix(mix(hash(i+z),hash(i+x+z),q.x),mix(hash(i+y+z),hash(i+x+y+z),q.x),q.y),q.z);
   }
   void main(){
    if(opacity<.02)discard;
    float fracture=ice(grain*4.)*.38+ice(grain*9.)*.26+ice(grain*23.)*.2+ice(grain*79.)*.16;
    vec3 color=tint*mix(vec3(.38,.39,.43),vec3(1.33,1.29,1.25),smoothstep(.19,.79,fracture));
    gl_FragColor=vec4(color,opacity);
   }`
 });
 const mesh=new T.InstancedMesh(geo,material,count);
 mesh.frustumCulled=false;mesh.quaternion.setFromRotationMatrix(basis);
 for(let i=0;i<count;i++){
  const size=.035+Math.pow(random(),6)*.94;
  dummy.position.set((random()-.5)*108,(random()+random()-1)*4.8,(random()-.5)*108);
  dummy.scale.set(size*(.76+random()*.47),size*(.55+.39*random()),size);
  dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);
  mesh.setColorAt(i,color.setRGB(.92,.91,.88).multiplyScalar(.67+.5*random()))
 }
 return function draw(renderer,camera,p,t){
  target.subVectors(origin,p).multiplyScalar(1000/atlas.km).applyMatrix4(inv);
  uniforms.offset.value.copy(target);uniforms.time.value=t/1000;
  uniforms.gain.value=1-T.MathUtils.smoothstep(Math.abs(target.y),28,49);
  if(uniforms.gain.value>0){
   renderer.clearDepth();renderer.render(mesh,camera);
  }
 }
}
