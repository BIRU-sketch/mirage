// Rest coordinates in the resident model, in metres. A cycle is two steps.
// Spline targets and the two-link inverse kinematics are evaluated once on
// loading. All walkers sample the resulting small cyclic palette by distance.
const tau=2*Math.PI
export const stepRate=4.81
export const runningRate=tau/2.38
const hip=.886,knee=.455,ankle=.095
const upper=Math.hypot(.014,hip-knee),lower=Math.hypot(.022,knee-ankle)
const upRest=Math.atan2(.014,hip-knee),lowRest=Math.atan2(-.022,knee-ankle)
const clamp=(x:number)=>Math.min(1,Math.max(-1,x))
function ease(q:number,a:number,b:number){
  const u=Math.min(1,Math.max(0,(q-a)/(b-a)))
  return u*u*(3-2*u)
}

function path(q:number,jog:boolean){
  const span=jog?.313:.604
  const stride=tau/(jog?runningRate:stepRate)
  const touchdown=jog?.148:.241
  // Lock the heel during loading, the whole sole in mid-stance and then
  // the ball of the foot. The supporting point of the sole stays fixed.
  const positive=(jog?.141:.231)*(1-ease(q,0,jog?.058:.094)+ease(q,jog?.784:.838,.974))
  const negative=(jog?1.126:.994)*(ease(q,jog?.167:.399,jog?.402:.676)-ease(q,jog?.465:.669,jog?.873:.891))
  const rot=positive-negative
  const anchor=rot>0?-.078:.159
  const ca=Math.cos(rot),sa=Math.sin(rot)
  const t=Math.max(0,(q-span)/(1-span))
  const lift=jog?.306:.071
  const peak=t<.362?ease(t,0,.362):1-ease(t,.362,1)
  const extra=jog?.22:.045
  const retract=extra*peak*(1-ease(t,.36,.74))
  const extend=jog?ease(t,.62,.844)*(1-ease(t,.91,1)):0
  const x=(touchdown-q+ease(t,0,1))*stride+anchor*(1-ca)-.089*sa-.008-retract-.028*extend
  const y=.006+.089*ca-anchor*sa+lift*peak+.047*extend
  return {x,y,rot}
}
type Foot=ReturnType<typeof path>
function limit(p:Foot){
  return p.y+Math.sqrt(Math.max(0,(upper+lower-.0016)**2-p.x*p.x))
}
function solve(target:Foot,root:number,output:Float32Array,k:number){
  const drop=root-target.y
  const d=Math.hypot(target.x,drop)
  const a=Math.atan2(target.x,drop)+Math.acos(clamp((upper**2+d*d-lower**2)/(2*upper*d)))
  const b=a-Math.acos(clamp((d*d-upper**2-lower**2)/(2*upper*lower)))
  output[k]=a-upRest
  output[k+1]=b-lowRest-output[k]
  output[k+2]=target.rot-(b-lowRest)
}
const samples=192
function palette(jog:boolean){
  const a=new Float32Array(8*(samples+1))
  for(let i=0;i<samples;i++){
    const q=i/samples,k=i*8
    const left=path(q,jog),right=path((q+.5)%1,jog)
    const dy=jog?.844-.058*Math.cos(tau*(q-.151))**2:.882-.043*Math.cos(tau*(q-.038))**2
    const root=Math.min(dy,limit(left),limit(right))
    solve(left,root,a,k)
    solve(right,root,a,k+4)
    a[k+3]=root-hip
    a[k+7]=Math.cos((q-(jog?.014:.013))*tau)
  }
  a.copyWithin(samples*8,0,8)
  return a
}
const walking=palette(false),running=palette(true)

export function stride(dst:Float32Array,offset:number,angle:number,weight:number){
  const src=weight>1.5?running:walking
  const v=angle/tau,t=(v-Math.floor(v))*samples
  const a=Math.floor(t),f=t-a
  const scale=weight>=.5?1:0
  for(let i=0;i<8;i++){
    const k=a*8+i
    dst[offset+i]=(src[k]+f*(src[k+8]-src[k]))*scale
  }
}

// Project a shorter, softer contact onto the surface while a shoe lifts.
// Values are the forward centre and contact strength for both feet.
function footfalls(jog:boolean){
  const out=new Float32Array((samples+1)*4)
  for(let i=0;i<samples;i++){
    for(let k=0;k<2;k++){
      const {x,y,rot}=path((i/samples+.5*k)%1,jog)
      const a=Math.sin(rot),b=Math.cos(rot)
      const first=4*i+2*k
      const lift=y+.04*a-.089*b
      const lowest=lift-.118*Math.abs(a)
      out[first]=x+.04*b+.089*a-.084*clamp(4*a)
      out[first+1]=Math.max(0,1-8*lowest-1.75*lift)
    }
  }
  out.copyWithin(4*samples,0,4)
  return out
}
const prints=[footfalls(false),footfalls(true)]
export function printStrength(dst:Float32Array,angle:number,weight:number){
  if(weight<.5){
    dst[0]=dst[2]=.032
    dst[1]=dst[3]=.93
    return
  }
  const src=prints[weight>1.5?1:0]
  const v=angle/tau,t=(v-Math.floor(v))*samples
  const a=Math.floor(t),f=t-a
  for(let i=0;i<4;i++){
    const k=a*4+i
    dst[i]=src[k]+f*(src[k+4]-src[k])
  }
}
