// Short terminal flight exercises. Distances in m, seconds, kg/m³.
// Full orbital manoeuvres and high-altitude entry use cinematic transitions.
const KestrelPilot=(()=>{
 const sites={
  moon:[1.62,0,100],mars:[3.73,.015,300],mercury:[3.70,0,200],earth:[9.81,1.20,400],
  titan:[1.352,5.3,1000],europa:[1.315,0,150],enceladus:[.113,0,50],pluto:[.616,.00002,150],venus:[8.87,65,300]
 };
 const clamp=(n,a,b)=>Math.max(a,Math.min(n,b));
 function create(id,fuel=100,region=''){
  const [g,air,orbitKm]=sites[id]||[0,0,0];
  const robot=id==='venus',hot=['earth','venus','titan','mars'].includes(id);
  const rho=id==='mars'&&region==='olympus'?.002:air;
  const chute=hot&&!robot&&id!=='earth',a=id==='titan'?.92:id==='enceladus'?.75:1.45;
  const height=robot?115:chute?254:id==='enceladus'?115:222;
  const vmax=robot?7.4:Math.sqrt(.36+2*a*height);
  // Lumped ballistic coefficient m/(Cd A). The robotic Venus probe falls
  // unpowered through dense gas after releasing its chute high above ground.
  const beta=robot?rho*vmax*vmax/(2*g):id==='titan'?460:780;
  const limit=g+6, massFlowDv=525;
  let s;
  function reset(){
   s={h:height,v:-vmax,x:0,z:0,vx:0,vz:0,fuel,thrust:0,gear:0,chute:chute?1:0,time:0,manual:false,failed:'',landed:false};
   return s;
  }
  reset();
  function step(dt,axes={}){
   if(s.failed||s.landed)return;
   const h=s.h,v=s.v;
   s.time+=dt;
   s.gear=robot?1:clamp((94-h)/40,0,1);
   s.chute=chute?clamp((h-112)/44,0,1):0;
   const k=rho/(2*beta)+s.chute*(rho/air||0)*g*.00135;
   const drag=-k*v*Math.abs(v);
   // h = (v² - v_touch²)/(2 a). Track a constant deceleration
   // profile, with feedback for disturbances and varying parachute drag.
   const target=-Math.sqrt(.36+2*a*h);
   const guided=clamp(g+a-drag+2.25*(target-v),0,limit);
   const vertical=robot?0:s.manual?(axes.burn?limit:0):guided;
   const steer=(x,dx,input)=>robot?0:clamp(s.manual?(input||0)*2.3-.75*dx:-1.9*x-2.65*dx,-4,4);
   const ax=steer(s.x,s.vx,axes.x),az=steer(s.z,s.vz,axes.z);
   s.thrust=vertical/limit;
   s.fuel=Math.max(0,s.fuel-Math.hypot(vertical,ax,az)*dt*100/massFlowDv);
   const acc=vertical+drag-g;
   s.h=Math.max(0,h+v*dt+.5*acc*dt*dt);s.v+=acc*dt;
   s.vx+=ax*dt;s.vz+=az*dt;s.x+=s.vx*dt;s.z+=s.vz*dt;
   if(s.fuel<=0&&!robot)s.failed='Propellant depleted';
   else if(!robot&&Math.hypot(s.x,s.z)>5.8)s.failed='Outside the landing corridor';
   else if(!s.h){
    if(!robot&&(Math.abs(s.v)>2.4||Math.hypot(s.vx,s.vz)>1.25))s.failed='Impact speed above the safe limit';
    else if(Math.hypot(s.x,s.z)>1.8)s.failed='Missed the landing pad';
    else{s.landed=true;s.thrust=0;s.gear=1}
   }
  }
  return {g,rho,orbitKm,robot,hot,height,reset,get state(){return s},advance(dt,input){
   while(dt>1e-8&&!s.failed&&!s.landed){const d=Math.min(dt,1/100);step(d,input);dt-=d}
   return s;
  }};
 }
 return {sites,create};
})();
if(typeof module!=='undefined')module.exports=KestrelPilot;
