// Stochastically sampled emission and extinction in a finite 3D medium.
// The telescope mosaic constrains colours and features in x and y. Depth,
// gas turbulence and the embedded stellar populations are illustrative.
function volumeMaterial(){
 const size=64, data=new Uint8Array(size**3*4);
 const random=rng(3519);
 for(let c=0;c<4;c++){
  const values=new Float32Array(size**3);
  for(const n of [8,16,32,64]){
   const noise=Float32Array.from({length:n**3},()=>random()-.5);
   const weight=Math.pow(8/n,.54), inc=n/size;
   for(let i=0;i<values.length;i++){
    const x=i%size*inc,y=(i>>6)%size*inc,z=(i>>12)*inc;
    const a=x|0,b=y|0,d=z|0,u=x-a,v=y-b,w=z-d;
    const A=(a+1)%n,B=(b+1)%n,D=(d+1)%n;
    const p=d*n*n,q=D*n*n,l=b*n,m=B*n;
    values[i]+=weight*((1-w)*((1-v)*((1-u)*noise[p+l+a]+u*noise[p+l+A])+v*((1-u)*noise[p+m+a]+u*noise[p+m+A]))+
      w*((1-v)*((1-u)*noise[q+l+a]+u*noise[q+l+A])+v*((1-u)*noise[q+m+a]+u*noise[q+m+A])));
   }
  }
  for(let i=0;i<values.length;i++)data[4*i+c]=Math.max(0,Math.min(255,128+values[i]*175));
 }
 const cloud=new THREE.DataTexture3D(data,size,size,size);
 cloud.format=THREE.RGBAFormat;cloud.minFilter=cloud.magFilter=THREE.LinearFilter;
 cloud.wrapS=cloud.wrapT=cloud.wrapR=THREE.RepeatWrapping;
 cloud.needsUpdate=true;
 return new THREE.ShaderMaterial({
  depthTest:false,depthWrite:false,
  uniforms:{
   cloud:{value:cloud}, photo:{value:null}, model:{value:0},
   viewAxes:{value:new THREE.Matrix3()}, eye:{value:new THREE.Vector3()},
   halfSize:{value:new THREE.Vector3()}, fovScale:{value:new THREE.Vector2()},
   samples:{value:64}, exposure:{value:1}
  },
  vertexShader:`
  varying vec2 screenXY;
  void main(){
    screenXY=position.xy;
    gl_Position=vec4(position.xy,0.,1.);
  }`,
  fragmentShader:`
  precision highp sampler3D;
  uniform sampler3D cloud;
  uniform sampler2D photo;
  uniform int model,samples;
  uniform mat3 viewAxes;
  uniform vec3 eye,halfSize;
  uniform vec2 fovScale;
  uniform float exposure;
  varying vec2 screenXY;

  float bell(float a){return exp(-a*a);}
  float jitter(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
  void main(){
   vec3 ray=viewAxes*normalize(vec3(screenXY*fovScale,-1.0));
   vec3 inv=1.0/(ray+vec3(1.e-7));
   vec3 front=(-halfSize-eye)*inv, back=(halfSize-eye)*inv;
   vec3 t0=min(front,back), t1=max(front,back);
   float start=max(max(t0.x,t0.y),max(t0.z,0.0)), end=min(min(t1.x,t1.y),t1.z);
   vec3 bg=vec3(.004,.009,.022);
   if(end<=start){gl_FragColor=vec4(bg,1.);return;}
   float ds=(end-start)/float(samples);
   float shift=jitter(gl_FragCoord.xy);
   vec3 light=vec3(0.);
   float transmission=1.;
   bool disc=model<=1;
   float interior=1.-smoothstep(.65,1.65,length(eye));
   for(int i=0;i<138;++i){
    if(i>=samples||transmission<.004)break;
    vec3 p=eye+ray*(start+(float(i)+shift)*ds);
    vec2 q=p.xy/halfSize.xy;
    float z=p.z;
    // Two independent noise scales vary the cross-section in all directions.
    vec4 tex=texture(cloud,p*.63+vec3(.32,.47,.26))-.5;
    vec4 fine=texture(cloud,p*3.03+tex.xyz*.13)-.5;
    vec4 f=tex+fine*.37;
    float profile=0., absorption=.15,dust=0.;
    vec2 uv=q;
    if(disc){
     float side=model==1?smoothstep(.27,.66,q.x+.1*q.y):0.;
     vec2 rel=q-mix(vec2(model==1?-.225:0.,0.),vec2(.69,.32),side);
     float r=length(rel*halfSize.xy);
     float core=bell(r/(.135-.05*side));
     float mid=.024*sin(q.x*4.)*q.y+.11*side+.011*f.z;
     float thickness=.016+.064*core+.014*side;
     float h=(z-mid)/thickness;
     profile=bell(h)*.565/thickness;
     profile*=exp(f.z*1.5-0.05);
     profile+=.32*bell((z-mid)/.085)*bell(r/.85);
     absorption=.18+.62*bell((z-mid-.008)/.012);
     // Cool dusty midplane between luminous stellar populations.
     dust=14.*bell((z-mid-.004+f.w*.016)/.008)*exp(4.8*f.x-0.4)*bell(r/.74);
     dust*=1.+3.*interior;
     // Resolve patchy star-forming knots when flying across a spiral arm.
     // Nearby diffuse gas emits very little along a short line of sight.
     if(interior>0.){
      vec3 knots=texture(cloud,p*8.6+fine.wyz*.23).rgb-.5;
      float path=length(p-eye);
      float arm=.1+.92*smoothstep(.06,.34,path);
      float clumps=.24+.63*exp(3.7*f.w+1.8*knots.g-.36);
      profile*=mix(1.,arm*clumps,interior);
      dust+=interior*28.*bell(h/.93)*bell((f.y+knots.x*.36)/.088)*exp(3.*f.z);
     }
     uv+=f.xy*(.002+.005*min(3.,abs(h)));
    }else if(model==2){
     // Edge-on Sombrero. Fill a rotating disc along the unobserved axis.
     float chord=sqrt(max(.005,1.-q.x*q.x));
     float h=p.y+.093*p.x+.076*z;
     float r=length(p.xz);
     // M104's inclined ring of dark dust sits in front of its bright bulge.
     float ring=bell((r-.61)/.102);
     profile=.96*bell(z/(.51*chord))/chord+1.6*bell(h/.026)*ring;
     uv.x+=.05*f.x*abs(z);
     uv.y+=z*(.07+.05*f.y);
     dust=15.*ring*bell((h+.008*f.w)/.015)*exp(2.4*f.y);
     absorption=.48;
    }else{
     float thickness=.29,mid=0.;
     float shell=0.;
     if(model==3){
      // Crab. A filamentary outer shell surrounds a diffuse pulsar wind.
      float r=length(vec3(q.x-.19*q.y,q.y,z*1.17))+.16*f.z;
      shell=bell((r-.68)/.053)*3.45;
      profile=.97*bell(r/.54);
     }else if(model==4){
      // Red Spider. Limb-brightened walls of two bipolar lobes.
      float x=abs(q.x), rim=.12+.52*x+.09*f.z;
      float r=length(vec2((q.y+.16*q.x)*.59,z+.22*q.x));
      shell=bell((r-rim*.71)/.048)*6.5;
      profile=1.18*bell(r/.31);
     }else{
      if(model==5){
       // Trifid's blue reflection cloud sits behind the emission region.
       mid=.19-.46*smoothstep(-.19,.24,q.y)+.19*f.z;
       thickness=.14+.04*f.x;
      }else{
       // Orion. Open cavity around the Trapezium in a corrugated cloud.
       mid=.22*sin(3.6*q.x+q.y)+.2*f.z-.34*bell(length(q)/.4);
       thickness=.14+.08*f.w;
      }
      profile=.565*bell((z-mid)/thickness)/thickness;
     }
     profile+=shell;
     // Thin folded fronts trace the boundary of the ionised gas. Darker,
     // colder material has a different distribution and blocks the light.
     float wall=bell((f.z+.33*fine.x-.085)/.068);
     profile*=(.22+3.4*wall)*exp(2.15*f.w+.84*f.z-.23);
     absorption=.48+.72*max(0.,f.x+.2);
     dust=2.9*bell((f.x+.32*fine.w+.14)/.075)*exp(3.2*f.y);
     dust*=min(1.,profile)*(.6+3.4*interior);
     if(interior>0.){
      vec3 lace=texture(cloud,p*11.6+fine.xyz*.23).rgb-.5;
      float filaments=bell((fine.y+.32*lace.x)/.058);
      profile*=mix(1.,(.44+1.96*filaments)*exp(2.4*fine.z+.8*lace.z),interior);
      dust+=interior*24.*bell((fine.x+.36*lace.y-.12)/.069)*min(1.,profile);
     }
     uv+=(f.xy*.105+fine.zw*.041)*(.065+abs(z));
     uv.x+=z*(model==4?.028:.05);
    }
    if(profile<.002)continue;
    vec2 b=abs(uv);
    float r=mix(length(b),sqrt(length(b*b)),.72);
    float vignette=1.-smoothstep(disc?.66:.49,1.,r);
    vignette*=1.-smoothstep(.77,1.,abs(z)/halfSize.z);
    vec3 c=textureLod(photo,.5+.5*uv,0.).rgb;
    float peak=max(max(c.r,c.g),c.b);
    vignette*=smoothstep(.018,.16,peak);
    float mass=vignette*profile*ds;
    // Integrate emission front to back. Added extinction preserves the dust
    // lane through the midplane in grazing views.
    float density=absorption*(.42+peak)+.42*max(0.,f.w);
    float tau=mass*density+dust*ds*vignette;
    float energy=mass*transmission*(1.-.4*min(1.,tau));
    if(disc)c*=mix(vec3(1.),vec3(.61,.76,1.14),interior*smoothstep(.09,.42,length(p.xy-vec2(model==1?-.225:0.,0.))));
    light+=energy*(c*c+.04*c)*(1.+.34*f.y);
    transmission*=exp(-tau);
   }
   float intensity=model==3?1.+.32*interior:1.-.32*interior;
   vec3 film=sqrt(1.-exp(-light*exposure*intensity));
   film=mix(vec3(dot(film,vec3(.2126,.7152,.0722))),film,1.2);
   film=pow(max(film,vec3(0.)),vec3(1.12+.16*interior));
   gl_FragColor=vec4(bg+film,transmission);
  }`
 });
}
