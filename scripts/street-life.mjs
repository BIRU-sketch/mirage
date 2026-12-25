// Measure the same crowd at fixed simulation instants across renderer revisions.
import {inspect} from './view.mjs'
import {move,views} from './survey.mjs'
import {writeFile} from 'node:fs/promises'
const {LABEL='street',TIMES='0,5.4,17,37.2',WAIT=760,RES=97,DETAIL=.91,POP=.84,UPSCALE=0,LENS=59,FRAMES}=process.env
const data={}
await inspect(async(page,shot)=>{
  await page.keyboard.press('h')
  await page.evaluate(([resolution,detail,population,upscale,lens])=>{
    const {settings,budget,people}=window.mirage
    Object.assign(settings,{adaptive:false,resolution,detail,population,upscale,lens})
    budget.resize(true)
    const old=people.update.bind(people)
    const advance=people.climate
    people.climate=new Proxy(advance,{get(target,prop){return prop==='elapsed'?window.observation:Reflect.get(target,prop)}})
    window.observation=0
    window.follow=[]
    people.update=(...args)=>{window.follow.length=0;old(...args);window.walked=window.observation}
    const walk=people.person.bind(people)
    people.marketPeople=people.person=(type,id,pos,x,y,z,dx,dz,phase,motion,...rest)=>{
      const distance=Math.hypot(pos.x-x,pos.y-(y+1),pos.z-z)
      if(distance<25)window.follow.push({type,id,x,y,z,dx,dz,phase,motion,d:distance})
      return walk(type,id,pos,x,y,z,dx,dz,phase,motion,...rest)
    }
  },[+RES,+DETAIL,+POP,+UPSCALE,+LENS])
  for(const place of (process.argv.length>2?process.argv.slice(2):['marketRoad'])){
    await move(page,views[place])
    await page.waitForTimeout(400)
    await page.waitForFunction(()=>window.mirage.city.ready&&!window.mirage.city.streaming,null,{timeout:14000}).catch(()=>console.warn('stream timeout'))
    data[place]=[]
    for(const [j,t] of TIMES.split(',').map(Number).entries()){
      await page.evaluate(t=>{window.walked=null;window.observation=t},t)
      await page.waitForFunction(t=>window.walked===t,t)
      if(!FRAMES||j<+FRAMES)await shot(LABEL+'-'+place+j,+WAIT)
      const result=await page.evaluate(()=>{
        const {people,budget}=window.mirage
        const residents=window.follow.slice().sort((a,b)=>a.d-b.d)
        const near=[],types={},busy=[]
        const clothes=[]
        for(const mesh of people.group.children){
          if(!mesh.visible||!mesh.geometry?.attributes?.inks)continue
          const {placement:p,inks:g}=mesh.geometry.attributes
          if(!mesh.name.startsWith('Walker'))continue
          for(let i=0;i<mesh.geometry.instanceCount;i++){
            const who=residents.find(a=>Math.abs(a.x-p.getX(i))<.001&&Math.abs(a.z-p.getZ(i))<.001)
            if(!who)continue
            who.tone=Math.floor(g.getZ(i))%32
            who.variant=Math.floor(g.getZ(i)/64)
            who.facing=!!(people.view.visible(who.x,who.y+1,who.z,.41))
            if(who.facing)clothes.push(who.type+'-'+who.variant)
          }
        }
        for(const [i,a] of residents.entries()){
          if(!a.facing||a.d>18)continue
          const t=a.motion>=.5?'onFoot':'standing'
          types[t]=(types[t]||0)+1
          for(let j=i+1;j<residents.length;j++){
            const b=residents[j],r=Math.hypot(a.x-b.x,a.z-b.z)
            if(r<.545&&Math.abs(a.y-b.y)<.5)near.push([a.id,b.id,+r.toFixed(3),Math.round(a.motion),Math.round(b.motion)])
          }
        }
        for(const m of people.walk)if(m.mesh.geometry.instanceCount===m.maximum)busy.push(m.mesh.name)
        return {types,near,clothes,busy,persons:people.residents,tris:budget.triangles,calls:budget.calls,residents}
      })
      console.log(place,t,result.types,result.near.length+' pairs',new Set(result.clothes).size+'/'+result.clothes.length,'full',result.busy,result.tris,result.calls)
      data[place].push({time:t,...result})
    }
  }
})
await writeFile('.cache/'+LABEL+'.json',JSON.stringify(data))
