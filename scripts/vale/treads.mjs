/** Analyse the body and each support transfer on a full nine-step flight. */
import {course} from './contacts.mjs'
import {Performance} from '../../src/vale/pose.ts'
import {sample} from './gait.mjs'

export function treads(tag,run=.29,rise=.176,hz=60,pace='walk',timeline=false){
  const {walker,cmd}=course(tag,run,rise),perf=new Performance()
  const n=1/hz
  const km=[]
  const steps=[]
  const data=[]
  let time=0
  for(let i=0;i<13*hz;i++){
    const t=i*n
    walker.update(n,{...cmd(t),forward:Number(t>.11),slow:pace==='walk',fast:pace==='run'})
    const m=walker.motion
    perf.update(m,n)
    const st=perf.stride
    const {left,right}=st
    const hip=perf.hip.y+m.y
    if(!m.grounded)throw Error('lost ground')
    const lead=st.phase<.5?left:right
    const trail=lead===left?right:left
    const at=(pt)=>Math.round(pt.y/rise)
    const floor=at(lead)
    if(lead.phase<st.cycle*n&&lead.stance)steps.push(floor)
    const other=sample(perf,trail.sign)
    const previous=data.at(-1)
    const row={t,hip,phase:st.phase,step:floor,prior:at(trail),position:Math.abs(walker.position.z),
      root:m.y,ankle:trail.ankle.y+m.y,knee:other.knee,lift:other.lift,
      support:sample(perf,lead.sign).knee,
      leftY:left.ankle.y+m.y,rightY:right.ankle.y+m.y,
      z:trail.ankle.z,sole:trail.sole.y+m.y,
      rate:previous?(hip-previous.hip)*hz:0,who:lead.sign}
    data.push(row)
    if((tag==='stairs'? -m.z>1.63+9*run:m.z>.01)){time=t;break}
  }
  const region=data.filter(r=>r.position>.7&&r.position<.96+9*run)
  const active=region.filter(r=>r.step>1&&r.step<8)
  const peak=(rows,k)=>Math.max(0,...rows.map(r=>Math.abs(r[k])))
  const back=region.filter(r=>r.rate*(tag==='stairs'?1:-1)<-.18).length
  const max=(rows,k)=>Math.round(peak(rows,k)*100)/100
  const maxChange=key=>Math.max(...active.slice(1).map((row,i)=>Math.abs(row[key]-active[i][key])))
  const result={tag,hz,run,rise,pace,steps:steps.join(','),time:+time.toFixed(2),
    speed:max(region,'rate'),mid:max(active,'rate'),back:Math.round(back/hz*1000),
    knee:max(active,'knee'),support:max(active,'support'),footSpeed:+(hz*Math.max(maxChange('leftY'),maxChange('rightY'))).toFixed(2)}
  if(timeline){
    const fmt=(v,k)=>String(Math.round(v*(k==='step'||k==='prior'||k==='who'||k==='knee'||k==='support'?1:1000))).padStart(6)
    console.log(Object.keys(data[0]).map(k=>k.padStart(6)).join(' '))
    const trim=data.filter(r=>r.t>=+(process.env.FROM??0)&&r.t<=+(process.env.TO??14))
    for(const [i,r] of trim.entries()){
      if(i%+(process.env.N??1)===0)
        console.log(Object.entries(r).map(([k,v])=>fmt(v,k)).join(' '))
    }
  }
  return result
}
if(import.meta.main){
  for(const [run,rise] of [[.29,.176],[.34,.158],[.26,.176],[.38,.14]]){
    for(const tag of ['stairs','down']){
      if(process.argv[2]&&process.argv[2]!==tag)continue
      console.log(JSON.stringify(treads(tag,run,rise,+(process.env.HZ??60),process.env.PACE,!!process.argv[2])))
    }
    if(process.argv[2])break
  }
}
