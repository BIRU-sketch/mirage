/** Render a silent walk or athletics reel with the game's inspection
 * renderer and the player's own movement code. Requires FFmpeg.
 * W=800 H=960 ACTION=1 node scripts/vale/reel.mjs */
import {inspect} from '../view.mjs'
import {video} from './video.mjs'
const fps=60
const action=process.env.ACTION==='1'
const title=action?'action':'walk'
await inspect(async page=>{
  await page.keyboard.press('o')
  await page.waitForSelector('#vale-studio:not([hidden])')
  await page.waitForTimeout(1411)
  await page.evaluate(()=>{
    const s=window.mirage.adrian.studio
    s.root.classList.add('clean')
    s.held=true;s.framing(1,true)
    s.rehearsal.reset()
    s.rehearsal.advance(.25)
    s.aim.set(0,.948,.031);s.pitch=.054
    s.size=2.22;s.camera.fov=17
  })
  await video(process.env.OUTPUT??'docs/previews/adrian-'+title+'.mp4',fps,async frame=>{
    for(let i=0;i<fps*(action?13.65:9);i++){
      const jpg=await page.evaluate(([i,fps,action])=>{
        const {adrian:a,renderer:r}=window.mirage,s=a.studio
        const actor=s.rehearsal
        const t=i/fps
        const ease=(first,last)=>{const x=Math.min(1,Math.max(0,(t-first)/(last-first)));return x*x*(3-2*x)}
        let speed=1
        if(!action){
          if(i===30)actor.select(1)
          if(i===472)actor.select(-1)
          s.yaw=(166-76*ease(1.65,3.76)-68*ease(5.6,7.54))*Math.PI/180
        }else if(t<6){
          if(i===12)actor.select(4)
          if(i===301)actor.select(-4)
          speed=1-.54*ease(2.27,2.74)+.54*ease(4.22,4.66)
          s.aim.set(0,.922,.051)
          s.yaw=(56+34*ease(.42,1.98)+77*ease(3.07,4.99))*Math.PI/180
          s.size=2.336;s.pitch=.069
        }else if(t<8.25){
          if(i===360){
            actor.reset()
            actor.advance(.27)
            actor.select(6)
          }
          s.yaw=1.063;s.pitch=.091;s.size=3.239
        }else if(t<11){
          if(i===495){
            actor.reset()
            actor.select(4)
            actor.advance(2.24)
            actor.select(3)
          }
          speed=1-.412*ease(8.25,8.78)+.412*ease(10.3,10.85)
          s.yaw=(91+38*ease(9,11))*Math.PI/180
          s.pitch=.065;s.size=3.264
        }else{
          // Keep the camera on the same side of the street while the
          // player brakes, changes direction and accelerates again.
          if(i===660){
            actor.reset()
            actor.select(3)
            actor.advance(1.231)
          }
          if(i===684)actor.intent.heading=0
          speed=1-.46*ease(11.12,11.56)+.46*ease(12.729,13.319)
          s.pitch=.083;s.size=2.369;s.aim.set(0,.926,.034)
        }
        actor.advance(speed/fps)
        if(action&&t>=11)s.yaw=79*Math.PI/180-actor.actor.motion.yaw
        if(action&&t>=6&&t<11)s.aim.set(0,1.32-actor.elevation,.068)
        s.held=true;s.dirty=true;s.step=0
        s.draw(0)
        s.dirty=false
        return r.domElement.toDataURL('image/jpeg',.97).split(',')[1]
      },[i,fps,action])
      await frame(jpg)
      if(i%fps===0)console.log('Rendered',i/fps,'s')
    }
  })
  console.log('Finished',title,'preview')
})
