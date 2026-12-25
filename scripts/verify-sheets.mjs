/** Compare successive renders of the exact same simulation state and
 * camera. Only substitute the named textures. Lighting, draw order,
 * visibility, shadow maps and resolution remain fixed during each pair. */
import {inspect} from './view.mjs'
import {views,move} from './survey.mjs'
import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'

const {LABEL='texels',WAIT=1273}=process.env
const samples={
  dawn:'offices homes window-bays roofs',
  scTerrace:'grass_path_2 woodcuts sprays cortex meadow',
  labOrbits:'orbits experiments interiors',
  labDam:'experiments joinery interiors',
  dmOrbit:'orbits',
  marketRoad:'merchandise shops asphalt_01 setts',
  hTeak:'interiors joinery',
  bunaA:'neighbors residents wardrobe tailors groom',
}
const rows=[]
await inspect(async(page,shot)=>{
  await page.keyboard.press('h')
  await page.evaluate(()=>{
    const {budget,settings,climate}=window.mirage
    const update=climate.update.bind(climate)
    climate.update=(_,snap)=>update(0,snap)
    climate.elapsed=21
    Object.assign(settings,{adaptive:false,resolution:100,upscale:0,detail:1,contacts:1})
    budget.resize(true)
  })
  for(const name of process.argv.length>2?process.argv.slice(2):Object.keys(samples)){
    await move(page,views[name])
    await page.waitForTimeout(+WAIT)
    await page.waitForFunction(()=>!window.mirage.city.streaming&&!window.mirage.venues.loading)
    const pair=await page.evaluate(async ids=>{
      const {scene,renderer,drone,optics}=window.mirage
      const {texture}=await import('/src/world/assets.ts')
      const slots=new Map(),images=new Map()
      const group=new Set(ids)
      scene.traverse(o=>{
        for(const u of Object.values(o.material?.uniforms??{})){
          const img=u.value
          if(!img?.isCompressedTexture||!img.userData.source)continue
          const key=img.name.split('/').at(-1).slice(0,-4)
          if(group.has(key))slots.set(u,img)
        }
      })
      for(const t of new Set(slots.values())){
        const raw=await texture(t.userData.source,t.wrapS===1000,t.anisotropy)
        renderer.initTexture(raw)
        images.set(t,raw)
      }
      function choose(source){for(const [u,t] of slots)u.value=source?images.get(t):t}
      window.pairSheet=choose
      window.restoreSheet=()=>{
        choose(false)
        for(const t of images.values()){t.dispose();t.image?.close?.()}
        slots.clear();images.clear()
      }
      const before=renderer.getRenderTarget(),dest=optics.color.clone()
      const {width:w,height:h}=dest
      function pixels(source){
        choose(source)
        renderer.setRenderTarget(dest)
        renderer.clear()
        renderer.render(scene,drone.camera)
        const data=new Uint8Array(w*h*4)
        renderer.readRenderTargetPixels(dest,0,0,w,h,data)
        return data
      }
      try{
        const raw=pixels(true),compressed=pixels(false)
        let abs=0,square=0,peak=0,over=0
        for(let i=0;i<raw.length;i++){
          if((i&3)===3)continue
          const d=Math.abs(raw[i]-compressed[i])
          abs+=d;square+=d*d;peak=Math.max(d,peak)
          if(d>8)over++
        }
        const n=w*h*3
        return {w,h,images:[...images.keys()].map(t=>t.name),peak,over:+(over*100/n).toFixed(3),
          mean:+(abs/n).toFixed(4),db:+(10*Math.log10(n*255*255/Math.max(square,1))).toFixed(2),
          error:renderer.getContext().getError()}
      }finally{renderer.setRenderTarget(before);dest.dispose();choose(false)}
    },samples[name].split(' '))
    console.log(name,JSON.stringify(pair))
    assert.equal(pair.error,0)
    assert.ok(pair.images.length>0)
    if(process.env.CAPTURE){
      await shot(LABEL+'-'+name+'-bc',231)
      await page.evaluate(()=>window.pairSheet(true))
      await shot(LABEL+'-'+name+'-raw',330)
    }
    await page.evaluate(()=>window.restoreSheet())
    rows.push({name,...pair})
    await writeFile('.cache/'+LABEL+'.json',JSON.stringify(rows,null,2)+'\n')
  }
})
