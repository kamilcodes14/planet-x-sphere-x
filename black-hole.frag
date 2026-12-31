// Schwarzschild null trajectories in the ray's orbital plane. Units c = Rs = 1.
uniform vec3 uC;
uniform float uRs,uTime,uPixel,uExtent;
uniform mat3 uBasis;
uniform sampler2D uNoise,uSky;
varying vec3 vWorld;
const float PI=3.14159265;
const float CRITICAL=2.59807621;
float sq(float x){return x*x;}
vec3 gaussian(float d,vec3 color){return color*exp(-d*d);}
vec3 stars(vec3 ray){
 vec2 uv=vec2(atan(ray.z,ray.x),asin(clamp(ray.y,-1.,1.)))/vec2(2.*PI,PI)+.5;
 vec3 c=texture2D(uSky,uv).rgb;
 float lat=ray.y+.48*ray.x;
 vec2 p=ray.xz*vec2(1.,2.)+vec2(lat,-lat)*.62;
 float grain=texture2D(uNoise,p*.17).r*.55+texture2D(uNoise,p*.54).g*.25+texture2D(uNoise,p*1.7).b*.20;
 float gas=exp(-sq((lat+.29+.2*grain)/.18))*grain*grain;
 c+=gas*vec3(.17,.124,.135)+vec3(.013,.024,.041)*grain;
 return c;
}
// Temperature proxy with an infrared-to-blue palette. Losses and Doppler
// frequency shifts are applied independently of the illustrative gas pattern.
vec3 plasma(vec3 hit,vec3 v,float r,out float depth){
 float speed=sqrt(.5/(r-1.));
 vec3 tangential=vec3(hit.z,0.,-hit.x)/r;
 float g=sqrt((1.-1./r)*(1.-speed*speed))/(1.+speed*dot(tangential,v));
 // Keplerian shear, advected knots and spiral turbulence. Use a circular
 // domain to make the texture continuous across the azimuth seam.
 vec2 axis=hit.xz/r;
 float phase=3.2*log(r)+uTime*(.14+.46*pow(3./r,1.5));
 vec2 q=mat2(cos(phase),sin(phase),-sin(phase),cos(phase))*axis;
 vec3 swirl=texture2D(uNoise,q*.052+vec2(r*.014,r*.003)).rgb-.5;
 float radial=r+swirl.x*.165+.09*swirl.z;
 vec2 t=vec2(radial*.065,0.)+q*.029;
 vec3 wisps=texture2D(uNoise,t).rgb-.5;
 vec3 threads=texture2D(uNoise,t*3.75+.004*wisps.xy).rgb-.5;
 vec3 fine=texture2D(uNoise,t*9.2).rgb-.5;
 float fib=.88*swirl.y+1.14*wisps.y+.84*threads.z+.52*fine.x;
 float band=exp(fib*1.1);
 float inner=smoothstep(3.,3.48,r);
 float outer=1.-smoothstep(7.,13.,r);
 float tau=inner*outer*mix(.68,1.,smoothstep(.25,1.25,band));
 depth=tau;
 float heat=pow(3.3/r,.78)*pow(g,.87)*(.98+.11*fib);
 vec3 tint=mix(vec3(.62,.064,.016),vec3(1.,.36,.105),smoothstep(.18,.66,heat));
 tint=mix(tint,vec3(1.,.78,.45),smoothstep(.56,1.02,heat));
 tint=mix(tint,vec3(.82,.91,1.),smoothstep(1.,1.4,heat));
 return tint*pow(g,2.45)*pow(3.6/r,2.25)*band*1.95;
}
void main(){
 vec3 ro=uBasis*((cameraPosition-uC)/uRs);
 vec3 rd=uBasis*normalize(vWorld-cameraPosition);
 float r0=length(ro);
 // Resolve the exactly edge-on degeneracy of the thin disk.
 if(abs(ro.y)<.004*r0)ro.y=(ro.y<0.?-1.:1.)*.004*r0;
 vec3 radial=normalize(ro);
 float cosine=dot(rd,radial);
 // Local static observer to Schwarzschild radial and tangential velocities.
 vec3 v=radial*cosine+(rd-cosine*radial)*inversesqrt(1.-1./r0);
 vec3 momentum=cross(ro,v);
 float b2=dot(momentum,momentum),b=sqrt(b2);
 float edge=length(vWorld-uC)/uRs;
 float opacity=1.-smoothstep(uExtent*.65,uExtent*.985,edge);
 if(opacity<.002)discard;
 vec3 p=ro;
 vec3 radiance=vec3(0.);
 float transmission=1.;
 if(b<14.1){
  if(r0>18.){
   p=ro+rd*(-dot(ro,rd)-sqrt(max(0.,18.*18.-sq(length(cross(ro,rd))))));
   v=rd;
  }
  bool escaped=false;
  float r=length(p);
  vec3 acceleration=-1.5*b2*p/(r*r*r*r*r);
  for(int i=0;i<142;i++){
   float dt=.097*r;
   vec3 pn=p+dt*(v+.5*dt*acceleration);
   float rn=length(pn);
   if(rn<1.)break;
   vec3 next=-1.5*b2*pn/(rn*rn*rn*rn*rn);
   vec3 vn=v+.5*dt*(acceleration+next);
   if(p.y*pn.y<=0.&&p.y!=pn.y){
    float t=p.y/(p.y-pn.y);
    vec3 hit=mix(p,pn,t);
    float rr=length(hit.xz);
    if(rr>3.&&rr<13.){
     float tau;
     vec3 light=plasma(hit,normalize(mix(v,vn,t)),rr,tau);
     radiance+=transmission*light*tau;
     transmission*=1.-tau;
    }
   }
   p=pn;r=rn;v=vn;acceleration=next;
   if(r>18.1&&dot(p,v)>0.){escaped=true;break;}
  }
  if(!escaped)transmission=0.;
 }else{
  v=rd+normalize(cross(momentum,rd))*(2./b+2.945/b2);
 }
 if(transmission>.001)radiance+=stars(normalize(v))*transmission;
 float width=max(.017,r0*uPixel*.69);
 float delta=b-CRITICAL;
 vec3 ring=vec3(1.,.6,.24);
 radiance+=gaussian(delta/width,ring*min(1.44,.033/width));
 radiance+=gaussian(delta/(width+.095),ring*.128);
 // Slight veiling glare from the optically brightest region, confined to
 // the image exterior. Schlick-like shoulder retains colour through bloom.
 radiance+=vec3(.105,.042,.01)*smoothstep(2.4,2.95,b)*exp(-sq((b-4.)/2.8));
 vec3 display=(radiance*1.34)/(radiance+.93);
 gl_FragColor=vec4(display,opacity);
}
