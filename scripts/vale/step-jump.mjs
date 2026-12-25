/** Keyboard jumps on the actual CBE entrance, ascending and descending.
 * Save pose samples and screenshots under .cache. Run with Vite active. */
import {inspect} from '../view.mjs'
import assert from 'node:assert/strict'
import {writeFile} from 'node:fs/promises'
const {LABEL='cbe-jump'}=process.env
await inspect(async(page,shot)=>{
  page.setDefaultTimeout(30000)
  const pose=await page.evaluate(async()=>{
    const {climate,drone:d}=window.mirage
    const g=d.doors.gates.find(g=>g.key==='headquarters'&&g.first)
    const view=d.doors.pose(g)
    d.set(view)
    climate.hour=16.17
    climate.preset='clear'
    climate.update(0,true)
    return view
  })
  await page.waitForFunction(()=>{
    const d=window.mirage.drone
    const g=d.doors.gates.find(g=>g.key==='headquarters'&&g.first)
    return d.doors.ready(g)
  })
  await page.waitForTimeout(2100)
  await page.keyboard.press('j')
  await page.waitForFunction(()=>!!window.mirage.drone.pilot)
  await page.waitForTimeout(1180)
  const origin=await page.evaluate(heading=>{
    const {adrian:a,drone:d}=window.mirage
    a.lens.distance=3.22
    d.setFov(56);d.aim(heading,-10)
    const pose=a.pose
    const update=pose.update.bind(pose)
    window.footReports=[]
    pose.update=function(f,dt){
      update(f,dt)
      const ankle=sign=>a.position.clone().set(.107*sign,.086,-.002).applyMatrix4(pose.bones[sign>0?15:19]).y+f.y
      window.footReports.push([f.x,f.y,f.z,f.load,f.leap,ankle(1),ankle(-1),pose.hip.y+f.y,f.stairs,dt])
    }
    return a.walker.position.toArray()
  },pose.heading)
  console.log('Start',origin,pose.heading)
  await page.waitForTimeout(320)
  const key=page.keyboard
  const record=async direction=>{
    const up=direction==='up'
    const start=await page.evaluate(()=>window.mirage.adrian.walker.position.y)
    if(!up){
      await page.evaluate(heading=>window.mirage.drone.aim(heading+180,-14),pose.heading)
      await page.waitForTimeout(515)
    }
    await key.down('w')
    await page.waitForFunction(([level,sign])=>{
      const a=window.mirage.adrian
      return (a.walker.position.y-level)*sign>.125&&a.walker.motion.stairs>.45
    },[start,up?1:-1],{timeout:11200})
    await key.down('Space')
    await page.waitForFunction(()=>!!window.mirage.adrian.walker.motion.load,undefined,{timeout:3500})
    await key.up('Space')
    await page.waitForFunction(()=>window.mirage.adrian.walker.motion.leap>.26,undefined,{timeout:5500})
    await shot(LABEL+'-'+direction+'-apex',50)
    await page.waitForFunction(()=>window.mirage.adrian.walker.motion.grounded)
    await shot(LABEL+'-'+direction+'-land',55)
    await page.waitForFunction(([level,sign])=>{
      const w=window.mirage.adrian.walker
      return sign*(w.position.y-level)>.992
    },[start,up?1:-1],{timeout:9500})
    await page.waitForTimeout(664)
    await key.up('w')
    await page.waitForTimeout(730)
    const report=await page.evaluate(()=>{
      const rows=window.footReports
      window.footReports=[]
      const a=window.mirage.adrian
      return {position:a.walker.position.toArray(),pace:a.pace,rows}
    })
    await writeFile('.cache/'+LABEL+'-'+direction+'.json',JSON.stringify(report))
    const {rows}=report
    const launch=rows.findIndex(r=>r[4]>0)
    const landing=rows.findIndex((r,i)=>i>launch&&!r[4])
    const duration=rows.slice(launch,landing).reduce((s,r)=>s+r[9],0)
    const mismatch=Math.max(...rows.slice(launch,landing).map(r=>Math.abs(r[5]-r[6])))
    const shift=(i,k)=>Math.abs(rows[i][k]-rows[i-1][k])
    const height=Math.max(...[launch,landing].flatMap(i=>[shift(i,5),shift(i,6)]))
    console.log(direction,JSON.stringify({frames:rows.length,position:report.position,pace:report.pace,flight:duration,mismatch,shift:height,tread:rows[launch][8]}))
    assert(landing>launch&&launch>0&&rows[launch][8]>.4)
    assert(duration>.52&&duration<1.15)
    assert.equal(report.pace,'STANDING')
    assert(mismatch<.012&&height<.112)
  }
  await record('up')
  await record('down')
})
