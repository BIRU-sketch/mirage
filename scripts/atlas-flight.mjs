/** Go from a search query to an actual indoor floor via the public UI. */
import {createServer} from 'vite'
import assert from 'node:assert/strict'
const server=await createServer({cacheDir:'.cache/test-flight',server:{port:5179,host:'127.0.0.1',hmr:false,watch:null}})
await server.listen()
process.env.URL=server.resolvedUrls.local[0]
process.env.W??='1096'
process.env.H??='616'
const {LABEL='atlas-flight',SCREEN}=process.env
const {inspect}=await import('./view.mjs')
const args=process.argv.slice(2)
const defaults=['Commercial Bank of Ethiopia','Dashen Bank Headquarters','Nib Bank','Awash Tower','Zemen Bank','Wegagen Tower','Commercial Bank of Ethiopia (Finfine Branch)','Hilton Addis Ababa','Ethiopian Skylight Hotel','Edna Mall','Abrehot Library']
const failed=[]
try{
  await inspect(async(page,shot)=>{
    await page.evaluate(()=>{
      const {climate,settings,budget,drone:d,renderer}=window.mirage
      climate.hour=10.42;climate.preset='clear';climate.update(0,true)
      Object.assign(settings,{adaptive:false,resolution:95,detail:1.024,density:1})
      budget.resize(true)
      window.here=()=>({inside:d.interior,level:d.levelIndex,section:d.section?.label,entering:d.entering,hint:d.doors.nearest?.key,gl:renderer.getContext().getError()})
    })
    const state=()=>page.evaluate(()=>window.here())
    for(const [i,name] of (args.length?args:defaults).entries()){
      const id=LABEL+'-'+i
      await page.keyboard.press('m')
      const box=page.locator('.atlas-search input')
      await box.waitFor({state:'visible'})
      await box.fill(name)
      const a=page.locator('.destination[data-result]').filter({hasText:name}).first()
      if(!await a.count()){
        console.log('No result',name,(await page.locator('.destination[data-result]').allTextContents()).slice(0,3))
        failed.push(name+' search');await box.press('Escape');await box.blur();await page.keyboard.press('m');continue
      }
      await a.click()
      const visit=page.locator('[data-act="visit"]')
      if(SCREEN||!i)await shot(id+'-card',550)
      if(!await visit.isVisible()){
        console.log('Missing visit',name,await page.locator('.map-target').innerText())
        failed.push(name+' action');await page.keyboard.press('m');continue
      }
      const expected=await page.evaluate(()=>window.mirage.deck?.atlas?.selected?.visit?.id)
      if(i%2)await page.keyboard.press('v')
      else await visit.click()
      await page.waitForTimeout(240)
      await page.waitForFunction(()=>!window.mirage.drone.entering&&!!window.mirage.drone.interior,null,{timeout:35800}).catch(()=>{})
      const next=await state()
      const correct=expected?await page.evaluate(id=>window.mirage.residences.current?.id===id,expected):true
      const ok=correct&&!next.entering&&next.inside&&!next.gl
      if(SCREEN||!ok||!i)await shot(id+'-inside',548)
      console.log(ok?'PASS':'FAIL',i,name,JSON.stringify(next))
      if(!ok)failed.push(name)
    }
  })
}finally{await server.close()}
assert.deepEqual(failed,[])
