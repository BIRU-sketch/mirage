import {inspect} from './view.mjs'
import {move} from './survey.mjs'
const {PREFIX='home',COUNT='2'}=process.env
await inspect(async (page,shot)=>{
  await page.keyboard.press('h')
  await page.evaluate(()=>{
    const {settings,budget}=window.mirage
    Object.assign(settings,{adaptive:false,resolution:99,upscale:0,contacts:1})
    budget.resize(true)
  })
  const views={Aware:[1746.066,-5281.22],Kirkos:[-1144.71,-2534.43],Ayat:[9605.01,-5037.74]}
  for(const name of process.argv.length>2?process.argv.slice(2):Object.keys(views)){
    await move(page,[...views[name],1.91,0,0,10.03,'clear'])
    await page.waitForTimeout(1333)
    await page.waitForFunction(()=>window.mirage.residences.active.size>0,null,{timeout:12400})
    await page.waitForTimeout(962)
    const list=await page.evaluate(()=>{
      const {residences:r,drone}=window.mirage
      return [...r.active.values()].map(({id,plan:p,lift})=>{
        const {frame:f,depth,left,right,base,pitch,floors,b,porch}=p
        const route=[2.47,.82,-.2,-1.32,-2.15].map(z=>[...f.at(0,z),Math.max(base+1.616,drone.terrain.at(...f.at(0,z))+1.35),90+f.angle-90,-4])
        const to=(point)=>drone.velocity.clone().set(point[0],point[2],point[1])
        const v=to(route[0]),end=to(route.at(-1))
        drone.space.move(v,end,drone.velocity.clone())
        const entry=+f.v(end.x,end.z).toFixed(3)
        return {id,entry,route,frame:[f.x,f.z,f.angle],data:[left,right,depth,base,pitch,floors,b.kind,+porch],lift:lift?.levels}
      }).sort((a,b)=>Number(!!b.lift)-Number(!!a.lift)||a.entry-b.entry)
    })
    console.log(name,JSON.stringify(list.map(({route,...rest})=>rest)))
    for(const [i,row] of list.slice(0,+COUNT).entries()){
      for(const [step,id] of [[0,'street'],[3,'inside']]){
        const p=row.route[step]
        const check=await page.evaluate(([x,z,y,heading,pitch])=>{
          const {drone}=window.mirage
          drone.set({x,y,z,heading,pitch})
          drone.setFov(73)
        },p)
        await shot(PREFIX+name+i+id,545)
        console.log(name,i,id,await page.evaluate(()=>{
          const {residences,drone}=window.mirage
          return [residences.current?.id,drone.position.toArray().map(n=>+n.toFixed(2)),drone.space.contacts]
        }))
      }
    }
  }
})
