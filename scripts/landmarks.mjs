import {inspect} from './view.mjs'
import {move} from './survey.mjs'
import {writeFile} from 'node:fs/promises'
const {PREFIX='visit',WAIT='800',HOUR='10',WEATHER='broken',START='0',END='100'}=process.env
await inspect(async (page,shot)=>{
  const places=await page.evaluate(()=>window.mirage.chart.gaz.featured)
  await page.keyboard.press('h')
  const samples=[]
  for(let i=+START;i<Math.min(+END,places.length);i++){
    const item=places[i]
    const filename=PREFIX+String(i).padStart(2,'0')
    await move(page,[...item.view,+HOUR,WEATHER])
    await page.waitForTimeout(650)
    await page.waitForFunction(()=>!window.mirage.city.streaming,null,{timeout:13000})
    await shot(filename,+WAIT)
    const snapshot=await page.evaluate(()=>{
      const {drone,chart,budget,renderer,people,traffic}=window.mirage
      return {
        district:chart.gaz.district(drone.position)?.name,
        visible:chart.gaz.nearby(drone.position)?.name,
        scale:budget.ratio,heap:Math.ceil(performance.memory.usedJSHeapSize/1048576),
        faces:budget.triangles,residents:people.residents,cars:traffic.vehicles,
        geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures,
      }
    })
    samples.push({filename,name:item.name,...snapshot})
    console.log(filename,item.name,snapshot.district,snapshot.faces,snapshot.heap)
    await writeFile('.cache/'+PREFIX+'.json',JSON.stringify(samples,null,2))
  }
})

