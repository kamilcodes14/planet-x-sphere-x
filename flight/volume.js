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
  float jitter(vec2 pixel){
   // Scramble ray origins without repeating diagonal screen-space bands.
   vec3 q=fract(pixel.xyx*vec3(.1031,.11369,.13787));
   q+=dot(q,q.yzx+23.97);
   return fract((q.x+q.y)*q.z);
  }
  // Spectral tint and inverse-square falloff of a compact stellar group.
  vec3 illuminant(vec3 v, vec3 tint, float area){
   return tint*(area/(area+dot(v,v)));
  }
  // Photoevaporation columns widen into the surrounding cold cloud. A
  // negative field denotes obscuring dust, with a thin ionised outer skin.
  float column(vec3 p,vec3 head,vec3 root,float w,vec4 n){
   vec3 axis=root-head, v=p-head;
   float u=clamp(dot(axis,v)/dot(axis,axis),0.,1.);
   vec3 d=v-u*axis;
   d+=w*(n.yzw*1.5+.63*n.xyz);
   return length(d)/w-(.53+.92*u+.9*n.x)+smoothstep(.64,1.,u)*.86;
  }
  void main(){
   vec3 ray=viewAxes*normalize(vec3(screenXY*fovScale,-1.0));
   vec3 inv=1.0/(ray+vec3(1.e-7));
   // Clip to the emitting slab. The thin spiral discs in particular
   // benefit from concentrating the samples nearer the midplane.
   bool disc=model<=1;
   vec3 lo=-halfSize, hi=halfSize;
   if(disc){
    lo.z=max(lo.z,-.19);
    hi.z=min(hi.z,model==1 ? .30:.19);
   }else if(model>=5){
    lo.z=max(lo.z,-.78);
    hi.z=min(hi.z,.63);
   }
   vec3 front=(lo-eye)*inv, back=(hi-eye)*inv;
   vec3 t0=min(front,back), t1=max(front,back);
   float start=max(max(t0.x,t0.y),max(t0.z,0.0)), end=min(min(t1.x,t1.y),t1.z);
   vec3 bg=vec3(.004,.009,.022);
   if(end<=start){gl_FragColor=vec4(bg,1.);return;}
   float interior=1.-smoothstep(.65,1.65,length(eye));
   // Fewer integration steps when a whole object is visible. Preserve
   // the full ray budget for the finest close-up filaments.
   float economy=smoothstep(54.,96.,float(samples))*(1.-interior);
   int steps=clamp(int(ceil(float(samples)*(1.-.22*economy))),1,138);
   float ds=(end-start)/float(steps);
   float shift=mix(.5,jitter(gl_FragCoord.xy),.87-.42*smoothstep(50.,110.,float(samples)));
   vec3 light=vec3(0.);
   float transmission=1.;

   // Illustrative light positions in the same local coordinates as the
   // embedded stellar groups. The second lamp lights the reflection cloud.
   vec3 lamp=model==3?vec3(.06,.04,.008):
             model==4?vec3(.077,-.012,-.016):
             model==5?vec3(-.091,-.467,.188):vec3(-.106,.099,-.097);
   vec3 satellite=model==5?vec3(-.262,.187,-.213):vec3(-.342,.582,.025);
   for(int i=0;i<138;++i){
    if(i>=steps||transmission<.004)break;
    float path=start+(float(i)+shift)*ds;
    vec3 p=eye+ray*path;
    vec2 q=p.xy/halfSize.xy;
    float z=p.z;
    // Discard empty parts of the box before sampling the 3D noise.
    if(dot(q,q)>1.33)continue;
    vec3 shellPoint=vec3(q.x-.19*q.y,q.y,z*1.17);
    if(model==3&&dot(shellPoint,shellPoint)>1.08)continue;
    float side=model==1?smoothstep(.27,.66,q.x+.1*q.y):0.;
    if(disc&&abs(z-.11*side)>.19)continue;
    vec3 scattering=vec3(0.);
    vec3 colour=vec3(1.);
    // Two independent noise scales vary the cross-section in all directions.
    vec4 tex=texture(cloud,p*.63+vec3(.32,.47,.26))-.5;
    vec4 fine=texture(cloud,p*3.03+tex.xyz*.13)-.5;
    vec4 f=tex+fine*.37;
    float profile=0., absorption=.15,dust=0.;
    vec2 uv=q;
    if(disc){
     vec2 rel=q-mix(vec2(model==1?-.225:0.,0.),vec2(.69,.32),side);
     float r=length(rel*halfSize.xy);
     float core=bell(r/(.135-.05*side));
     float mid=.024*sin(q.x*4.)*q.y+.11*side+.011*f.z;
     float thickness=.016+.064*core+.014*side;
     float h=(z-mid)/thickness;
     float halo=bell((z-mid)/.105)*bell(r/.068);
     scattering=vec3(1.4,.95,.6)*halo;
     colour=mix(vec3(1.),vec3(1.09,1.,.92),core);
     profile=bell(h)*.565/thickness;
     profile*=exp(f.z*1.5-0.05);
     profile+=.32*bell((z-mid)/.085)*bell(r/.85);
     absorption=.18+.62*bell((z-mid-.008)/.012);
     // Cool dusty midplane between luminous stellar populations.
     dust=14.*bell((z-mid-.004+f.w*.016)/.008)*exp(4.8*f.x-0.4)*bell(r/.74);
     // A colder secondary band flares with the galactic warp.
     float lane=bell((z-mid-.01*f.w-.006*fine.y)/.013);
     float tendril=bell((f.y-.06+.3*fine.w)/.085);
     dust+=lane*(8.+32.*tendril)*(1.-core)*exp(2.6*f.z-.3);
     dust*=1.+2.*interior;
     // Resolve patchy star-forming knots when flying across a spiral arm.
     // Nearby diffuse gas emits very little along a short line of sight.
     if(interior>0.){
      // Match the large-scale brightness when motion reduces the
      // sample budget, and restore fine knots on the settled view.
      vec3 knots=samples>42?texture(cloud,p*8.6+fine.wyz*.23).rgb-.5:fine.xyz;
      float arm=.12+.95*smoothstep(.035,.28,path);
      float clumps=.24+.63*exp(3.7*f.w+1.8*knots.g-.36);
      profile*=mix(1.,arm*clumps,interior);
      scattering+=interior*lane*bell((f.x+.3*knots.g-.21)/.058)*vec3(.73,.052,.106);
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
     float plane=bell((h+.012*f.w)/.024);
     float spiral=exp(3.2*f.z+.7*fine.x-.3);
     dust+=plane*(.7+interior*23.)*spiral*smoothstep(.08,.24,r);
     dust+=interior*bell((h-.03*f.w)/.059)*bell((f.y+.34*fine.z)/.08)*12.;
     profile*=1.-.5*interior;
     profile*=mix(1.,(.11+.72*smoothstep(.04,.24,path))*(.14+.59*spiral),interior);
     colour=mix(vec3(.96,.98,1.04),vec3(1.14,1.,.87),bell(r/.23));
     scattering=bell(r/.085)*bell(h/.095)*vec3(2.8,2.3,1.48)+plane*ring*vec3(.68,.42,.15);
    }else{
     float thickness=.29,mid=0.;
     float shell=0.;
     vec3 v=p-lamp;
     float cavity=dot(v,v);
     if(model==3){
      // Crab. A filamentary outer shell surrounds a diffuse pulsar wind.
      float r=length(shellPoint)+.16*f.z;
      shell=bell((r-.68)/.053)*3.45;
      profile=.88*bell(r/.54);
      // The synchrotron interior lights up cool blue, below a web of
      // warmer optical filaments on the ejecta shell.
      float threads=bell((f.x+.21*fine.w-.02)/.049);
      float shock=bell((r-.65-.14*f.x)/.095);
      scattering=shock*threads*vec3(1.28,.43,.091)+
          illuminant(v,vec3(.034,.18,.59),.005);
      colour=mix(vec3(.73,1.12,1.2),vec3(1.07,.97,.85),smoothstep(.21,.64,r));
     }else if(model==4){
      // Red Spider. Limb-brightened walls of two bipolar lobes.
      float x=abs(q.x), rim=.12+.52*x+.09*f.z;
      float r=length(vec2((q.y+.16*q.x)*.59,z+.22*q.x));
      shell=bell((r-rim*.71)/.048)*6.5;
      profile=1.18*bell(r/.31);
      float ripple=bell((r-.73*rim-.14*f.y-.027*fine.x)/.016);
      scattering=vec3(1.19,.43,.08)*ripple+
          illuminant(v,vec3(1.6,.92,1.68),.003);
      dust+=22.*bell((p.x-.076+p.y*.35)/.042)*bell((r-.112)/.046);
     }else{
      float edge;
      if(model==5){
       // Trifid's blue reflection cloud sits behind the emission region.
       mid=.19-.46*smoothstep(-.19,.24,q.y)+.19*f.z;
       thickness=.14+.04*f.x;
       edge=min(column(p,vec3(-.104,.048,.021),vec3(-.39,-.1,.042),.054,f),
                column(p,vec3(.074,-.352,.24),vec3(.13,-.059,.209),.046,f));
      }else{
       // Orion. Open cavity around the Trapezium in a corrugated cloud.
       mid=.22*sin(3.6*q.x+q.y)+.2*f.z-.34*bell(length(q)/.4);
       thickness=.14+.08*f.w;
       edge=min(column(p,vec3(-.044,-.032,.044),vec3(-.62,-.51,.184),.065,f),
                column(p,vec3(.061,.112,-.124),vec3(.42,.18,-.45),.046,f));
      }
      profile=.565*bell((z-mid)/thickness)/thickness;
      vec3 lampA=illuminant(v,vec3(1.52,1.21,1.4),.0056);
      vec3 lampB=illuminant(p-satellite,vec3(.38,.59,1.54),.003);
      float skin=bell((edge-.126)/.21);
      float cold=1.-smoothstep(-.4,.38,edge);
      profile*=(1.-.88*cold)*(.36+.64*smoothstep(.003,.042,cavity));
      dust=21.*cold*exp(1.8*f.y+.89*fine.w);
      scattering=(lampA+lampB)*(.092+.6*profile)+skin*
             (lampA*1.7+lampB+vec3(.43,.17,.079));
     }
     profile+=shell;
     // Thin folded fronts trace the boundary of the ionised gas. Darker,
     // colder material has a different distribution and blocks the light.
     float wall=bell((f.z+.33*fine.x-.085)/.068);
     profile*=(.22+3.4*wall)*exp(2.15*f.w+.84*f.z-.23);
     absorption=.48+.72*max(0.,f.x+.2);
     dust+=2.9*bell((f.x+.32*fine.w+.14)/.075)*exp(3.2*f.y)*min(1.,profile)*(.6+3.4*interior);
     scattering*=.12+exp(3.86*f.z+.98*fine.y-.86);
     if(model>=5){
      // Dust sheets cut across the cavities, scattering the blue optical
      // light from the embedded stars into narrow flame-like fronts.
      float wisps=bell((f.w+.35*fine.z+.44*f.x)/.054);
      float litEdge=bell((f.w+.35*fine.z+.44*f.x-.086)/.044);
      float fade=bell((z-mid)/.32);
      dust+=wisps*(2.+interior*16.)*fade;
      scattering+=litEdge*fade*(.11+interior*.51)*vec3(.19,.17,.41);
     }
     if(interior>0.){
      vec3 lace=samples>42?texture(cloud,p*11.6+fine.xyz*.23).rgb-.5:fine.wzx;
      float filaments=bell((fine.y+.32*lace.x)/.058);
      profile*=mix(1.,(.44+1.96*filaments)*exp(2.4*fine.z+.8*lace.z),interior);
      dust+=interior*24.*bell((fine.x+.36*lace.y-.12)/.069)*min(1.,profile);
     }
     uv+=(f.xy*.079+fine.zw*.021)*(.032+abs(z));
     uv.x+=z*(model==4?.028:.05);
    }
    if(profile+dust+scattering.g<.002)continue;
    vec2 b=abs(uv);
    float r=mix(length(b),sqrt(length(b*b)),.72);
    float vignette=1.-smoothstep(disc ? .66:.49,1.,r);
    if(vignette<.001)continue;
    vignette*=1.-smoothstep(.77,1.,abs(z)/halfSize.z);
    vec3 c=textureLod(photo,.5+.5*uv,0.).rgb;
    float peak=max(max(c.r,c.g),c.b);
    vignette*=smoothstep(.018,.16,peak);
    float mass=vignette*profile*ds;
    // Integrate emission front to back. Added extinction preserves the dust
    // lane through the midplane in grazing views.
    float density=absorption*(.42+peak)+.42*max(0.,f.w);
    float tau=mass*density+dust*ds*vignette;
    // Average source contribution over the sample. This prevents bright
    // clumps from glowing through optically thick foreground dust.
    float attenuation=exp(-tau);
    float energy=ds*vignette*transmission*(tau<.002?1.-.5*tau:(1.-attenuation)/tau);
    if(disc)c*=mix(vec3(1.),vec3(.61,.76,1.14),interior*smoothstep(.09,.42,length(p.xy-vec2(model==1?-.225:0.,0.))));
    c*=colour;
    light+=energy*(profile*(c*c+.04*c)*(1.+.34*f.y)+scattering);
    transmission*=attenuation;
   }
   float intensity=model==3?1.+.25*interior:1.-.32*interior;
   vec3 film=sqrt(1.-exp(-light*exposure*intensity));
   film=mix(vec3(dot(film,vec3(.2126,.7152,.0722))),film,1.2);
   film=pow(max(film,vec3(0.)),vec3(1.12+.16*interior));
   gl_FragColor=vec4(bg+film,transmission);
  }`
 });
}
