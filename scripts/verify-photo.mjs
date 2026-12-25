import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {inspect} from './view.mjs'
import {move,views} from './survey.mjs'
import {printSize} from '../src/flight/photo.ts'
const {LABEL='print',SIZES='1920,2560,3840',POSES='backlit,wetMarket,dawn'}=process.env
await inspect(async(page,shot)=>{
  const state=()=>page.evaluate(()=>{
    const {deck,settings,renderer,drone,climate,budget}=window.mirage
    const gl=renderer.getContext()
    return {size:settings.photo,screen:deck.screen,on:deck.exposing,working:deck.encoding,notice:deck.notice.innerText,
      x:drone.position.x,z:drone.position.z,enabled:drone.enabled,w:renderer.domElement.width,h:renderer.domElement.height,
      aspect:drone.camera.aspect,projection:drone.camera.projectionMatrix.elements.slice(8,10),
      textures:renderer.info.memory.textures,serial:budget.submissions.serial,flow:climate.uniforms.uFlow.value,
      error:gl.getError(),lost:gl.isContextLost()}
  })
  const key=key=>page.keyboard.press(key)
  const capture=async(name,large)=>{
    const before=await state()
    const event=page.waitForEvent('download',{timeout:41000})
    const start=Date.now()
    await key(large?'Shift+k':'k')
    const download=await event
    const file='.cache/shots/'+LABEL+'-'+name+'.png'
    assert.match(download.suggestedFilename(),/^MIRAGE-.*\.png$/)
    await download.saveAs(file)
    const bytes=await readFile(file)
    assert.equal(bytes.readUInt32BE(0),0x89504e47)
    const size=[bytes.readUInt32BE(16),bytes.readUInt32BE(20)]
    if(large)assert.deepEqual(size,Object.values(printSize(before.size,before.aspect)))
    const after=await state()
    assert.equal(after.error,0)
    assert.equal(after.lost,false)
    assert.equal(after.enabled,true)
    assert.equal(after.on,false)
    assert.equal(after.screen,'flight')
    assert.equal(after.working,false)
    assert.equal(after.x,before.x)
    assert.equal(after.z,before.z)
    assert.deepEqual(after.projection,before.projection)
    assert.ok(bytes.length>size[0]*size[1]*.1)
    console.log(name,size.join('x'),bytes.length,Date.now()-start+'ms',before.textures,after.textures,after.notice)
    await page.waitForFunction(k=>window.mirage.budget.submissions.serial>k+4,after.serial,{timeout:8000})
  }
  await page.waitForTimeout(2010)
  await capture('quick',false)
  for(const [i,edge] of SIZES.split(',').map(Number).entries()){
    await move(page,views[POSES.split(',')[i]||'backlit'])
    await page.waitForTimeout(1480)
    await page.waitForFunction(()=>window.mirage.city.ready&&!window.mirage.city.streaming,null,{timeout:23600})
    await key('Escape')
    await page.locator('[data-page="camera"]').click()
    await page.locator('[data-choice="photo"][data-value="'+edge+'"]').click()
    if(i===0)await shot(LABEL+'-selection',254)
    assert.equal((await state()).size,edge)
    await key('Escape')
    await page.waitForTimeout(962)
    await capture(edge,true)
  }
  // Cancel when rendering has actually begun, avoiding timing assumptions.
  await page.evaluate(()=>{
    const d=window.mirage.deck
    const toast=d.toast.bind(d)
    d.toast=s=>{
      toast(s)
      if(d.exposing&&s.includes('1 / 4')){
        d.toast=toast
        window.dispatchEvent(new KeyboardEvent('keydown',{code:'Escape'}))
      }
    }
  })
  await key('Shift+k')
  await page.waitForFunction(()=>window.mirage.deck.notice.textContent==='Photo cancelled',null,{timeout:8100})
  const cancelled=await state()
  assert.equal(cancelled.on,false)
  assert.ok(cancelled.enabled&&!cancelled.lost&&!cancelled.error)
  console.log(cancelled.notice)
  await capture('resumed',false)
},{acceptDownloads:true})
