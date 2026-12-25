import {inspect} from '../view.mjs'
import {move,views} from '../survey.mjs'
import assert from 'node:assert/strict'
const {LABEL='Vale',MODE='all'}=process.env
await inspect(async(page,shot)=>{
  page.setDefaultTimeout(28000)
  const key=k=>page.keyboard.press(k)
  const shotAt=async(k,delay=505)=>{
    await shot(LABEL+'-'+k,delay)
    console.log(k,await page.evaluate(()=>{
      const {adrian:a,drone:d,budget:b,climate:c}=window.mirage
      const p=a?.walker.position,cam=d.camera
      return JSON.stringify({fps:Math.round(b.fps),mode:a?.inspecting?'inspect':a?.onFoot?a.pace:'free',hour:c.hour,at:p?.toArray().map(x=>+x.toFixed(3)),close:a?.lens.close.toFixed(2),lens:cam.fov.toFixed(1),
        lod:a?.lod,ground:d.ground.toFixed(2),indoor:d.interior,toward:d.doors.nearest?.key,auto:d.entering})
    }))
  }
  const deploy=async()=>{
    await key('j')
    await page.waitForFunction(()=>!!window.mirage.drone.pilot)
  }
  await page.waitForTimeout(1850)
  await shotAt('live')
  if(MODE==='all'||MODE==='flight'){
    await deploy()
    await shotAt('initial',1890)
    await key('j')
    await page.waitForFunction(()=>!window.mirage.drone.pilot)
    await move(page,views.headquartersVeranda)
    await page.evaluate(()=>{
      const d=window.mirage.drone
      const g=d.doors.gates.find(g=>g.key==='headquarters'&&g.first)
      d.set(d.doors.pose(g))
    })
    await page.waitForTimeout(2600)
    await page.locator('[data-ui="deploy"]').click()
    await page.waitForFunction(()=>!!window.mirage.drone.pilot)
    await shotAt('bank',1530)
    await key('v')
    await page.waitForTimeout(1327)
    await shotAt('steps')
    await page.waitForFunction(()=>!window.mirage.drone.entering)
    await page.waitForTimeout(510)
    assert(await page.evaluate(()=>!!window.mirage.drone.interior))
    await shotAt('lobby')
  }
  if(MODE==='all'||MODE==='studio'){
    await key('o')
    await page.waitForSelector('#vale-studio:not([hidden])')
    await shotAt('portrait',1421)
    await key('Space')
    await key('2')
    await shotAt('body',890)
    await key('4')
    await shotAt('watch',930)
    await key('6')
    await shotAt('eyes',960)
    await key('1')
    await key(']')
    await shotAt('gold',920)
    await key(']')
    await shotAt('blue')
    await key('h')
    await shotAt('clear')
    const save=page.waitForEvent('download')
    await key('k')
    const file=await save
    console.log('Photo',file.suggestedFilename())
    assert(!await file.failure())
    await key('Escape')
    await page.waitForFunction(()=>!window.mirage.adrian?.inspecting)
    await shotAt('restored',602)
  }
  if(MODE==='all'||MODE==='flight'){
    await key('c')
    await shotAt('crouch',660)
    assert(await page.evaluate(()=>window.mirage.adrian.walker.motion.crouch>.77))
    await key('c')
    await key('j')
    await page.waitForFunction(()=>!window.mirage.drone.pilot)
    await shotAt('drone')
  }
})
