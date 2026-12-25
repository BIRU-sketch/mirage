import {inspect} from './view.mjs'
import {move} from './survey.mjs'
import {runnerAt} from '../src/world/arena.ts'
const {PREFIX='training'}=process.env
await inspect(async (page,shot)=>{
  await page.keyboard.press('h')
  await page.evaluate(()=>{
    const {budget,settings,climate}=window.mirage
    Object.assign(settings,{adaptive:false,resolution:100,contacts:1,upscale:0,population:1.27})
    budget.resize(true)
    const update=climate.update.bind(climate)
    climate.update=(_,snap)=>update(0,snap)
    climate.elapsed=0
    update(0,true)
  })
  const {x,y,z,dx,dz}=runnerAt(5,0)
  for(const [index,[along,cross,time]] of [[6,-2,.4],[0,4.8,.05],[0,4.8,.2],[0,4.8,.34],[0,4.8,.5],[0,4.8,.65],[15,-5,1]].entries()){
    const X=x+along*dx-cross*dz,Z=z+along*dz+cross*dx
    const altitude=await page.evaluate(([X,Z,y,time])=>{
      window.mirage.climate.elapsed=time
      return y+1.19-window.mirage.drone.terrain.at(X,Z)
    },[X,Z,y,time])
    const heading=Math.atan2(x+.9*dx-X,Z-z-.9*dz)*180/Math.PI
    await move(page,[X,Z,altitude,heading,-5.2,8.13])
    await shot(PREFIX+index,index?465:1690)
  }
})
