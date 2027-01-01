// Schwarzschild null trajectories, c = Rs = 1. The accretion flow and
// radiative transfer are illustrative, with a bright skin and a diffuse,
// vertically extended atmosphere tracing the same circular orbits.
uniform vec3 uC;
uniform float uRs,uTime,uPixel,uExtent;
uniform mat3 uBasis;
uniform sampler2D uNoise,uSky;
varying vec3 vWorld;
const float PI=3.14159265;
const float CRITICAL=2.59807621;
float observerFactor;
float sq(float x){return x*x;}
vec3 gaussian(float d,vec3 color){return color*exp(-d*d);}
vec3 stars(vec3 ray){
 vec2 uv=vec2(atan(ray.z,ray.x),asin(clamp(ray.y,-1.,1.)))/vec2(2.*PI,PI)+.5;
 vec3 c=texture2D(uSky,uv).rgb;
 float lat=ray.y+.48*ray.x;
 vec2 p=ray.xz*vec2(1.,2.)+vec2(lat,-lat)*.62;
 float grain=texture2D(uNoise,p*.17).r*.55+texture2D(uNoise,p*.54).g*.25+texture2D(uNoise,p*1.7).b*.20;
 float gas=exp(-sq((lat+.29+.2*grain)/.18))*grain*grain;
 return c+gas*vec3(.17,.124,.135)+vec3(.013,.024,.041)*grain;
}
// Shift from a circular emitter to a static observer at finite radius.
// The projected conserved angular momentum gives the Doppler term.
// Spectral intensity scales as g^3 while the observed spectrum shifts by g.
float shift(float r,float angular){
 return observerFactor*sqrt(1.-1.5/r)/max(.38,1.+angular*inversesqrt(2.*r*r*r));
}
vec2 rotate(vec2 q,float a){
 float c=cos(a),s=sin(a);
 return mat2(c,s,-s,c)*q;
}
// Two overlapping advections reset before differential rotation can stretch
// the filaments indefinitely. Circular coordinates prevent an azimuth seam.
float threads(vec2 axis,float r,float flow){
 float phase=3.18*log(r)+flow*4.1*pow(3./r,1.5);
 vec2 q=rotate(axis,phase);
 vec3 swirl=texture2D(uNoise,q*.052+vec2(r*.014,r*.003)).rgb-.5;
 float radial=r+swirl.x*.185+.082*swirl.z;
 vec2 t=vec2(radial*.063,0.)+q*.028;
 vec3 wisps=texture2D(uNoise,t).rgb-.5;
 vec3 fine=texture2D(uNoise,t*3.75+.004*wisps.xy).rgb-.5;
 return .98*swirl.y+1.04*wisps.y+.93*fine.z+.48*fine.x;
}
vec3 emission(float heat){
 vec3 tint=mix(vec3(.54,.048,.013),vec3(1.,.32,.082),smoothstep(.18,.66,heat));
 tint=mix(tint,vec3(1.,.78,.45),smoothstep(.56,1.02,heat));
 return mix(tint,vec3(.65,.84,1.),smoothstep(.96,1.32,heat));
}
vec3 plasma(vec3 hit,float r,float angular,out float depth){
 float g=shift(r,angular);
 vec2 axis=rotate(hit.xz/r,uTime*.063);
 float age=fract(uTime*.11);
 float fib=mix(threads(axis,r,age-.5),threads(axis,r,fract(age+.5)-.5),
               smoothstep(0.,1.,abs(age-.5)*2.));
 float band=exp(fib*1.26);
 depth=smoothstep(3.,3.5,r)*(1.-smoothstep(7.,13.,r))*mix(.69,1.,smoothstep(.25,1.25,band));
 float heat=pow(3.18/r,.75)*g*(.98+.11*fib);
 return emission(heat)*(g*g*g)*pow(3.6/r,2.25)*band*1.98;
}
// Integrate a finite flared atmosphere over each ray segment. Clip to the
// intersected vertical chord so grazing incidence has a continuous column.
void atmosphere(vec3 p,vec3 pn,float r,float dt,float angular,inout vec3 light,inout float transmission){
 float h=.116*r,dy=pn.y-p.y;
 if(abs(p.y+pn.y)>2.*h+abs(dy))return;
 float inv=1./(abs(dy)<1.e-7?1.e-7:dy);
 vec2 clip=clamp((vec2(-h,h)-p.y)*inv,0.,1.);
 float a=min(clip.x,clip.y),b=max(clip.x,clip.y);
 if(b<=a)return;
 vec3 hit=mix(p,pn,.5*(a+b));
 float rr=length(hit.xz);
 if(rr<=2.95||rr>=13.4)return;
 vec2 uv=rotate(hit.xz/rr,2.8*log(rr)+uTime*.124)*.018+vec2(.013*rr,.0);
 vec3 cloud=texture2D(uNoise,uv).xyz-.5;
 float z=hit.y/h+.41*cloud.z;
 float filaments=texture2D(uNoise,uv*3.5+vec2(.005*z,.005*cloud.y+.016*z)).g-.5;
 float puff=exp(1.46*cloud.x+1.73*filaments-3.6*z*z);
 float gate=smoothstep(2.95,3.7,rr)*(1.-smoothstep(7.2,13.4,rr));
 float tau=.238*dt*(b-a)*gate*puff/h;
 float g=shift(rr,angular);
 float heat=(3.18/rr)*g*(.94+.13*cloud.y);
 vec3 tint=emission(heat);
 float power=1.91*g*sq(3.5*g/rr)*(.89+.58*cloud.y);
 float opacity=1.-exp(-tau);
 light+=transmission*opacity*power*tint;
 transmission*=1.-opacity;
}
// For the weak-field approach to the outer sphere, integrate
// d(phi)/du = (1-u*u+u^3/b)^(-1/2), u=b/r. Three-point quadrature
// avoids wasting dozens of steps outside the luminous region.
float slope(float u,float b){
 return inversesqrt(1.-u*u*(1.-u/max(.001,b)));
}
void main(){
 vec3 ro=uBasis*((cameraPosition-uC)/uRs);
 vec3 rd=uBasis*normalize(vWorld-cameraPosition);
 float r0=length(ro);
 if(r0<=1.001){gl_FragColor=vec4(0.,0.,0.,1.);return;}
 vec3 radial=normalize(ro);
 float cosine=dot(rd,radial);
 observerFactor=inversesqrt(1.-1./r0);
 vec3 v=radial*cosine+(rd-cosine*radial)*observerFactor;
 vec3 momentum=cross(ro,v);
 float b2=dot(momentum,momentum),b=sqrt(b2);
 float edge=length(vWorld-uC)/uRs;
 float opacity=1.-smoothstep(uExtent*.64,uExtent*.987,edge);
 if(opacity<.002)discard;
 vec3 p=ro;
 vec3 radiance=vec3(0.);
 float transmission=1.,foreground=1.;
 if(b<14.2){
  if(r0>18.){
   float start=b/r0,end=b/18.;
   float mid=.5*(start+end),delta=.387298335*(end-start);
   float sweep=(end-start)*(5.*(slope(mid-delta,b)+slope(mid+delta,b))+8.*slope(mid,b))/18.;
   vec3 axis=momentum/max(b,1.e-6);
   vec3 n=radial*cos(sweep)+cross(axis,radial)*sin(sweep);
   p=18.*n;
   v=cross(axis,n)*end-n*sqrt(1.-end*end*(17./18.));
  }
  bool escaped=false;
  float r=length(p);
  vec3 acceleration=-1.5*b2*p/(r*r*r*r*r);
  for(int i=0;i<140;i++){
   float dt=r*(.092+.102*smoothstep(4.7,14.,r));
   vec3 pn=p+dt*(v+.5*dt*acceleration);
   float rn=length(pn);
   if(rn<1.)break;
   vec3 next=-1.5*b2*pn/(rn*rn*rn*rn*rn);
   vec3 vn=v+.5*dt*(acceleration+next);
   if(max(r,rn)>2.94&&min(r,rn)<13.5){
    if(p.y*pn.y<=0.&&p.y!=pn.y){
     float k=p.y/(p.y-pn.y);
     vec3 hit=mix(p,pn,k);
     float rr=length(hit.xz);
     if(rr>3.&&rr<13.){
      float alpha;
      vec3 light=plasma(hit,rr,momentum.y,alpha);
      radiance+=transmission*light*alpha;
      transmission*=1.-alpha;
     }
    }
    atmosphere(p,pn,.5*(r+rn),dt,momentum.y,radiance,transmission);
    if(dot(p,v)<0.)foreground=transmission;
    if(transmission<.002)break;
   }
   p=pn;r=rn;v=vn;acceleration=next;
   if(r>18.1&&dot(p,v)>0.){escaped=true;break;}
  }
  if(!escaped)transmission=0.;
 }else{
  v=rd+normalize(cross(momentum,rd))*(2./b+2.945/b2);
 }
 // Deflected background fades into the surrounding, independently rendered
 // star field. Keep emissive gas distinct even in the weak-lensing zone.
 float distortion=1.-smoothstep(5.,15.,b);
 if(transmission>.001)radiance+=stars(normalize(v))*transmission*distortion;
 opacity*=1.-(1.-distortion)*transmission;
 float width=max(.016,r0*uPixel*.68);
 float delta=b-CRITICAL;
 vec3 ring=vec3(1.,.62,.26);
 float visible=.21+.79*foreground;
 radiance+=gaussian(delta/width,ring*visible*min(1.42,.031/width));
 radiance+=gaussian(delta/(width+.084),ring*.112);
 radiance+=vec3(.105,.042,.01)*smoothstep(2.34,2.93,b)*exp(-sq((b-4.)/2.8));
 vec3 display=(radiance*1.34)/(radiance+.93);
 gl_FragColor=vec4(display,opacity);
}
