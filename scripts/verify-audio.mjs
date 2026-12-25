// Unlock with a trusted browser gesture, then test the real graph against
// survey poses independently of GPU frame rate. No microphone is involved.
import assert from 'node:assert/strict'
import {inspect} from './view.mjs'
import {views,move} from './survey.mjs'

await inspect(async page=>{
  const chosen=['arterial','gums','merkato','tin','akaki']
  assert.equal(await page.evaluate(()=>!!window.mirage.sound.mix),false)
  await page.keyboard.press('h')
  await page.waitForFunction(()=>window.mirage.sound.mix?.ctx.state==='running')
  await page.evaluate(()=>{
    const {sound,renderer,settings}=window.mirage
    renderer.setAnimationLoop(null)
    settings.volume=.48
    const {ctx,master}=sound.mix
    const scope=ctx.createAnalyser()
    scope.fftSize=2048
    master.connect(scope)
    const data=new Float32Array(scope.fftSize)
    window.listen=screen=>{
      const {drone,traffic,climate}=window.mirage
      sound.update(.15,drone,climate,traffic,screen)
      scope.getFloatTimeDomainData(data)
      return {
        clock:ctx.currentTime,
        peak:Math.max(...data.map(Math.abs)),
        layers:Object.fromEntries(sound.mix.ambience.layers.map(t=>[t.name,{
          playing:!!t.source,samples:t.buffer?.length,rate:t.buffer?.sampleRate,
          gain:t.level.gain.value,pan:t.stereo.pan.value,failed:t.failed,
        }])),
      }
    }
  })
  const played=new Set()
  const pause=ms=>page.waitForTimeout(ms)
  async function listen(screen='flight',ms=810) {
    const until=Date.now()+ms
    let r
    do{
      r=await page.evaluate(s=>window.listen(s),screen)
      assert.ok(r.peak<1)
      assert.ok(!Object.values(r.layers).some(x=>x.failed),'Decoding a packaged loop failed')
      if(Date.now()>=until)break
      await pause(120)
    }while(true)
    return r
  }
  for(const [pose,required] of [['dawn','arterial'],['ridgeWalk','gums'],['marketRoad','merkato'],['wetMarket','tin'],['quayFoot','akaki']]){
    await move(page,views[pose])
    let r=await listen()
    if(!r.layers[required].playing||r.layers[required].gain<.02)r=await listen('flight',1540)
    const item=r.layers[required]
    console.log(pose,required,+(item.samples/item.rate).toFixed(2),'+',+item.gain.toFixed(3),'pan',+item.pan.toFixed(2),'peak',+r.peak.toFixed(4))
    assert.ok(item.playing&&item.samples>item.rate*12&&item.gain>.02)
    assert.ok(r.peak>.00003&&r.peak<.8)
    played.add(required)
  }
  assert.deepEqual([...played],chosen)
  const map=await listen('map',1750)
  assert.ok(map.peak<.0001)
  assert.ok(Object.values(map.layers).every(x=>!x.playing))
  await page.evaluate(()=>window.mirage.settings.volume=0)
  const quiet=await listen('flight',275)
  assert.ok(quiet.peak<.0001)
  console.log('Audio checks passed')
})
