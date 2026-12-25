import {inspect} from '../view.mjs'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
const {LABEL='preview',GALLERY,COMPACT}=process.env
await inspect(async(page,shot)=>{
  const key=k=>page.keyboard.press(k)
  const capture=(name,wait=565)=>shot(LABEL+'-'+name,wait)
  const save=async name=>{
    const dl=page.waitForEvent('download')
    await key('k')
    const file=await dl
    assert(!await file.failure())
    await mkdir('.cache/vale/photos',{recursive:true})
    await file.saveAs('.cache/vale/photos/'+LABEL+'-'+name+'.png')
  }
  await key('o')
  await page.waitForSelector('#vale-studio:not([hidden])')
  await capture('portrait',1322)
  if(GALLERY){
    await key('Space')
    await save('portrait')
    await key('h')
    for(const id of [2,3,4,5,6]){
      await key(String(id))
      await page.waitForTimeout(1269)
      await save(['','','full','lapel','watch','shoes','eyes'][id])
      if(id===2){
        await key('h')
        await capture('full',348)
        await key('h')
      }
    }
    await key('1')
    await key(']')
    await page.waitForTimeout(1217)
    await save('gold')
    await key(']')
    await page.waitForTimeout(309)
    await save('blue')
    await key('[')
    await key('[')
    await key('h')
    await key('Space')
  }
  const points=['Walk','Jog','Run','Sprint','Crouch','Jump','Run jump','Sidestep','Idle']
  const get=()=>page.evaluate(()=>{
    const s=window.mirage.adrian.studio,p=s.pose
    return [s.rehearsal.name,s.rehearsal.rate,p.time,p.stride.speed,s.rehearsal.elevation,p.blink]
  })
  for(const id of points){
    await key('m')
    if(id==='Sprint')await page.waitForFunction(()=>window.mirage.adrian.studio.pose.stride.speed>6.8)
    else if(id==='Jump'||id==='Run jump'){
      // A switch in midair belongs to the previous preview. Wait
      // for a new takeoff in the requested gait.
      await page.waitForFunction(()=>window.mirage.adrian.studio.rehearsal.elevation===0)
      await page.waitForFunction(()=>window.mirage.adrian.studio.rehearsal.elevation>.756)
    }
    else if(id==='Sidestep')await page.waitForFunction(()=>{
      const s=window.mirage.adrian.studio
      return s.rehearsal.elevation===0&&Math.abs(s.pose.stride.speed-1.91)<.04
    })
    else await page.waitForTimeout(id==='Walk'?1043:651)
    await key('Space')
    const state=await get()
    console.log(id,...state)
    assert.equal(state[0],id)
    if(id==='Sprint')assert(state[3]>5.4)
    if(id==='Jump'||id==='Run jump'){
      assert(state[4]>.043)
      assert(id==='Jump'?state[3]<.03:state[3]>4)
    }
    if(id==='Walk'||id==='Sprint'||id==='Crouch'||id==='Jump'||id==='Run jump'||id==='Idle')await capture(id.replace(' ','-'))
    if(GALLERY&&id==='Sprint'){
      await key('h')
      await page.mouse.move(534,308)
      await page.mouse.down()
      await page.mouse.move(750,354,{steps:10})
      await page.mouse.up()
      await page.waitForTimeout(651)
      await save('sprint')
      await key('h')
    }
  }
  await key('Shift+m')
  await key('l')
  await key('l')
  await page.waitForTimeout(700)
  await key('Space')
  await page.waitForTimeout(68)
  const [name,rate,t]=await get()
  assert.equal(rate,.25)
  assert.equal(name,'Sidestep')
  await key('.')
  await page.waitForTimeout(193)
  assert(Math.abs((await get())[2]-t-1/60)<.0001)
  await capture('frame')
  await key('r')
  await capture('rotate',2111)
  await key('r')
  if(COMPACT){
    for(const [width,height] of [[1366,768],[1104,613],[824,530],[614,390],[390,792]]){
      await page.setViewportSize({width,height})
      await key('1')
      await capture('size'+width,851)
    }
  }
  await key('o')
  await page.waitForFunction(()=>!window.mirage.adrian.inspecting)
  await capture('returned')
})
