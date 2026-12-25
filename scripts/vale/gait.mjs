/** Measure actual posed joints against the gait cycle, including the
 * ground solver. Use node scripts/vale/gait.mjs [speed] [samples]. */
import {Vector3 as V} from 'three'
import {Performance} from '../../src/vale/pose.ts'
import {rest} from '../../src/vale/stride.ts'
export function sample(pose,sign=1){
  const B=pose.bones,base=sign>0?13:17,arm=sign>0?6:10
  const at=(i,x,y,z)=>new V(sign*x,y,z).applyMatrix4(B[i])
  const hip=at(base,.097,1,-.008),knee=at(base+1,.099,.530,.023)
  const ankle=at(base+2,.107,.086,-.002)
  const shoulder=at(arm,.232,1.541,-.004),elbow=at(arm+1,.277,1.212,-.023),wrist=at(arm+2,.289,.924,.034)
  const foot=sign>0?pose.stride.left:pose.stride.right
  const pitch=(a,b)=>Math.atan2(b.z-a.z,a.y-b.y)*180/Math.PI
  return {phase:foot.phase,height:pose.hip.y,x:pose.hip.x,thigh:pitch(hip,knee),knee:pitch(hip,knee)-pitch(knee,ankle),
    shin:pitch(knee,ankle),toe:foot.pitch*180/Math.PI,upper:pitch(shoulder,elbow),fore:pitch(elbow,wrist),arm:wrist.z,
    ankle:ankle.z,lift:ankle.y,heel:at(base+2,.102,0,-.068).y,waist:hip.y,eye:pose.eye.y}
}
export function cycle(speed=1.34,count=40,hz=600){
  const sim=new Performance(),m=rest()
  m.vz=speed
  const out=[]
  for(let i=0;i<4*hz;i++){
    m.z+=speed/hz
    sim.update(m,1/hz)
    if(i<hz)continue
    const k=Math.round(sim.stride.phase*count)%count
    if(Math.abs(sim.stride.phase-Math.round(sim.stride.phase*count)/count)<.51*sim.stride.cycle/hz)out[k]=sample(sim)
    if(out.filter(Boolean).length===count)break
  }
  return out
}
if(import.meta.main){
  const rows=cycle(Number(process.argv[2])||1.34,Number(process.argv[3])||40)
  console.log(Object.keys(rows[0]).map(s=>s.padStart(6)).join(''))
  for(const row of rows)console.log(Object.entries(row).map(([k,v],i)=>String(Math.round(v*(i>=3&&i<=8?1:1000))).padStart(6)).join(''))
}
