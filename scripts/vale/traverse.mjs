/** Walk the streamed city under real keyboard input and report what shows up on screen. */
import {inspect} from '../view.mjs'
import {move,views} from '../survey.mjs'
import assert from 'node:assert/strict'
import {writeFile} from 'node:fs/promises'
const {LABEL='traverse',PLACES='headquartersVeranda birhanClear nibLobby',MODES='walk jog run',WARM=2048}=process.env
const data=[]
await inspect(async (page,shot)=>{
  page.setDefaultTimeout(50000)
  const key=k=>page.keyboard.press(k)
  for(const place of PLACES.split(' ')){
    if(place!=='spawn')await move(page,views[place])
    await page.waitForTimeout(+WARM)
    await key(place==='spawn'?'j':'Shift+j')
    await page.waitForFunction(()=>!!window.mirage.drone.pilot)
    await page.waitForTimeout(1604)
    await page.evaluate(()=>{
      const a=window.mirage.adrian
      a.lens.distance=2.96
      if(a.tracking)return
      a.tracking=true
      const fn=a.draw.bind(a)
      a.draw=function(dt,h){
        fn(dt,h)
        if(!window.sampleTrack)return
        const f=a.walker.motion,s=a.pose.stride,b=a.pose.bones
        const world=(x,y,z,k)=>a.position.clone().set(x,y,z).applyMatrix4(b[k]).applyQuaternion(a.street.group.quaternion)
        const pts=[1,-1].map(s=>{
          const k=s>0?15:19
          const p=world(.107*s,.086,-.002,k)
          const toe=world(.114*s,.009,.199,k+1),heel=world(.102*s,0,-.068,k)
          const d=q=>q.y+f.y-a.ground.sole(q.x+f.x,q.z+f.z,f.datum)
          return [p.x+f.x,p.z+f.z,p.y+f.y,d(heel),d(toe)]
        })
        window.sampleTrack.push([dt,f.x,f.y,f.z,f.stairs,f.yaw,s.speed,s.phase,f.y+a.pose.hip.y,...pts.flat()])
      }
    })
    for(const pace of MODES.split(' ')){
      console.log(place,pace)
      const id=LABEL+'-'+place+'-'+pace
      await page.evaluate(()=>window.sampleTrack=[])
      const extra=pace==='jog'?'z':pace==='run'?'Shift':null
      if(extra)await page.keyboard.down(extra)
      await page.keyboard.down(pace==='back'?'s':pace==='side'?'d':'w')
      await shot(id,pace==='run'?1743:1143)
      await page.waitForTimeout(1243)
      await page.keyboard.up(pace==='back'?'s':pace==='side'?'d':'w')
      if(extra)await page.keyboard.up(extra)
      await page.waitForTimeout(588)
      const report=await page.evaluate(()=>{
        const a=window.mirage.adrian
        const rows=window.sampleTrack
        window.sampleTrack=null
        return {rows,indoor:window.mirage.drone.interior,walk:a.pace,flow:a.street.u.uFlowAspect.value,detail:a.lod}
      })
      data.push({place,pace,...report})
      const cols=report.rows[0].map((_,i)=>report.rows.map(r=>r[i]))
      const span=([a,...b])=>Math.round((Math.max(a,...b)-Math.min(a,...b))*1000)
      const peak=a=>Math.round(Math.max(...a)*1000)
      const dist=a=>Math.max(...a.slice(1).map((v,i)=>Math.round(Math.abs(v-a[i])*1000)))
      console.log(report.rows.length,'frames',peak(cols[6]),'mm/s',span(cols[1]),span(cols[3]),'height',span(cols[2]),'hip',span(cols[8]),'jolt',dist(cols[8]),'stairs',peak(cols[4]),'flow',report.flow,'detail',report.detail,'indoor',report.indoor)
      await writeFile('.cache/'+LABEL+'.json',JSON.stringify(data)+'\n')
      if(process.env.CHECK)assert(peak(cols[6])>=1250&&peak(cols[6])<1350)
    }
    await key('j')
    await page.waitForFunction(()=>!window.mirage.drone.pilot)
  }
})
