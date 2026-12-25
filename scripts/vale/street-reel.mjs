/** Film an ordinary V walk-in, or two jumps at the stadium with ATHLETICS=1. Use the renderer's animation callback,
 * the production follow camera and the full street and interior stream.
 * Usage: W=1280 H=720 node scripts/vale/street-reel.mjs */
import assert from 'node:assert/strict'
import {inspect} from '../view.mjs'
import {video} from './video.mjs'

const athletics=process.env.ATHLETICS==='1'
const {FPS=60,HOUR=athletics?7.82:16.17,SECONDS_MAX=athletics?8.2:23,SITE='headquarters',
  OUTPUT=athletics?'docs/previews/adrian-stadium.mp4':'docs/previews/adrian-street.mp4'}=process.env
const fps=+FPS
assert(fps>=15&&fps<=120)
await inspect(async page=>{
  const pose=await page.evaluate(async([id,hour,stadium])=>{
    const {drone:d,settings,budget,climate}=window.mirage
    const gate=d.doors.gates.find(g=>g.key===id&&g.first)
    const pose=stadium?{heading:d.heading}:d.doors.pose(gate)
    if(!stadium)d.set(pose)
    climate.hour=hour
    climate.preset='clear'
    climate.update(0,true)
    const {presets}=await import('/src/flight/settings.ts')
    Object.assign(settings,presets.high,{preset:'high',adaptive:false,resolution:100})
    budget.resize(true)
    return pose
  },[SITE,+HOUR,athletics])
  if(!athletics)await page.waitForFunction(id=>{
    const d=window.mirage.drone
    const gate=d.doors.gates.find(g=>g.key===id&&g.first)
    return d.doors.ready(gate)
  },SITE,{timeout:35000})
  await page.waitForTimeout(athletics?2190:1305)
  await page.keyboard.press('j')
  await page.waitForFunction(()=>!!window.mirage.drone.pilot)
  await page.evaluate(stadium=>{
    const {drone:d,adrian:a}=window.mirage
    d.aim(d.heading,stadium?-6.25:-6)
    d.setFov(54)
    a.lens.distance=stadium?3.47:3.08
  },athletics)
  await page.waitForTimeout(1863)
  await page.evaluate(async()=>{
    const c=window.capture
    if(!c.latest)throw new Error('Could not find the WebGL frame clock')
    c.hold=true
    await new Promise(r=>setTimeout(r,67))
  })
  await video(OUTPUT,fps,async frame=>{
    let stopped=Infinity
    const flights=[]
    let inAir=false
    const input=[[.4,'Space',true],[.52,'Space',false],[2.03,'w',true],[3.38,'Shift',true],
      [5.28,'Space',true],[5.4,'Space',false],[6.49,'Shift',false],[6.49,'w',false]]
    for(let i=0;i<fps*(+SECONDS_MAX);i++){
      if(athletics){
        for(const [time,key,down] of input)if(i===Math.round(time*fps)){
          if(down)await page.keyboard.down(key)
          else await page.keyboard.up(key)
        }
      }else if(i===Math.round(.55*fps)){
        await page.keyboard.press('v')
        if(!await page.evaluate(()=>window.mirage.drone.entering))await page.keyboard.press('v')
        assert(await page.evaluate(()=>window.mirage.drone.entering),'entrance has not started')
      }
      const row=await page.evaluate(([i,fps,heading,stadium])=>{
        const {adrian:a,renderer,budget,drone:d}=window.mirage
        const t=i/fps,clock=window.capture
        const ease=(a,b)=>{const f=Math.max(0,Math.min(1,(t-a)/(b-a)));return f*f*(3-2*f)}
        // A gentle orbit leaves steering to the same entrance assist
        // available to a player. Re-centre the boom before the doorway.
        const angle=ease(.74,4.21)-ease(5.51,8.97)
        if(!stadium)d.aim(heading+69*angle,-6.9+angle*4.13)
        const initial=budget.submissions.serial
        clock.time+=1000/fps
        clock.latest(clock.time)
        if(budget.submissions.serial===initial)throw Error('Skipped frame at '+i)
        const ankle=sign=>a.walker.position.clone().set(.107*sign,.086,-.002)
          .applyMatrix4(a.pose.bones[sign>0?15:19]).y
        return {
          airborne:!!a.walker.motion.leap,speed:a.walker.speed,delta:Math.abs(ankle(1)-ankle(-1)),
          jpg:renderer.domElement.toDataURL('image/jpeg',.966).split(',')[1],
          position:a.walker.position.toArray().map(q=>q.toFixed(2)),
          steps:a.walker.motion.stairs.toFixed(3),interior:d.interior,
          approach:d.entering,pace:a.pace,arm:a.lens.close.toFixed(2)
        }
      },[i,fps,pose.heading,athletics])
      await frame(row.jpg)
      if(i%fps===0)console.log(i/fps,row.position.join(' '),row.pace,row.steps,row.arm,row.interior)
      if(athletics){
        if(row.airborne){
          if(!inAir)flights.push({takeoff:i/fps,speed:row.speed,frames:0,delta:0})
          const f=flights.at(-1)
          f.frames++
          f.delta=Math.max(f.delta,row.delta)
        }
        inAir=row.airborne
        if(i+1>=fps*(+SECONDS_MAX)){
          console.log('Flights',JSON.stringify(flights))
          assert.equal(flights.length,2)
          assert(flights[0].speed<.01&&flights[1].speed>7)
          assert(flights.every(f=>f.frames>.7*fps&&f.delta<.004))
          assert.equal(row.pace,'STANDING')
          return
        }
        continue
      }
      if(i>fps&&!row.approach)stopped=Math.min(stopped,i)
      if(i>stopped+fps*1.24){
        assert(row.interior,'stopped outside')
        assert.equal(row.pace,'STANDING')
        console.log('Arrived in',row.interior,'at frame',i)
        return
      }
    }
    throw Error('Entrance took too long')
  })
},{},async page=>{
  await page.addInitScript(()=>{
    const schedule=window.requestAnimationFrame.bind(window)
    // Hand the same callback one exact timestamp at a time. No speed
    // multiplier or dropped frames when the encoder is busy.
    const c={time:0,hold:false,latest:null}
    window.capture=c
    window.requestAnimationFrame=callback=>{
      if(!callback.name.startsWith('onAnimationFrame'))return schedule(callback)
      c.latest=callback
      if(c.hold)return 0
      return schedule(now=>{
        if(c.hold)return
        c.time=now
        callback(now)
      })
    }
  })
})
