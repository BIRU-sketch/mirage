import assert from 'node:assert/strict'
import {inspect} from './view.mjs'
import {move,views} from './survey.mjs'

const {LABEL='showers',EXTRA=1,LOCK}=process.env
await inspect(async(page,shot)=>{
  await page.keyboard.press('h')
  await page.evaluate((lock)=>{
    const {climate,settings,budget}=window.mirage
    if(lock){
      Object.assign(settings,{adaptive:false,resolution:lock,upscale:0,contacts:0})
      budget.resize(true)
    }
    const update=climate.update.bind(climate)
    climate.update=(_,snap)=>update(0,snap)
    climate.elapsed=52
    update(0,true)
  },+LOCK)
  async function at(id,pose,delay=1080){
    await move(page,pose)
    await page.waitForTimeout(474)
    await page.waitForFunction(()=>window.mirage.city.ready&&!window.mirage.city.streaming&&window.mirage.streets.waiting.size===0,null,{timeout:14000})
    await shot(LABEL+'-'+id,delay)
    const data=await page.evaluate(()=>{
      const {people,traffic,streets,budget,renderer,drone}=window.mirage
      const b=people.parasols
      const points=[]
      const key=a=>[a[0],a[2],a[7],a[10]].join('/')
      const instances=b=>Array.from({length:b.mesh.geometry.instanceCount},(_,i)=>b.array.subarray(i*b.layout,(i+1)*b.layout))
      const hands=new Set(people.walk.flatMap(instances).filter(p=>p[10]%64>=32).map(key))
      let miss=0
      for(const p of b.flatMap(instances)){
        if(!hands.has(key(p)))miss++
        const forward=[p[4],p[5]]
        const d=Math.hypot(p[0]-drone.position.x,p[2]-drone.position.z)
        if(d<24)points.push({d,x:p[0],z:p[2],forward})
      }
      return {seated:people.seatedInGardens,people:people.residents,umb:people.umbrellas,missing:miss,visible:b.map(v=>v.mesh.geometry.instanceCount),
        parked:traffic.parked,lots:streets.lots.size,t:budget.triangles,error:renderer.getContext().getError(),
        points:points.sort((a,b)=>a.d-b.d).slice(0,4)}
    })
    const {points,...rest}=data
    console.log(id,JSON.stringify(rest))
    assert.equal(data.error,0)
    assert.equal(data.missing,0)
    assert.equal(data.umb,data.visible.reduce((a,b)=>a+b))
    return data
  }
  const original=views.wetMarket
  const market=await at('rain',original,1454)
  assert.ok(market.umb>3)
  assert.ok(market.umb<market.people)
  const people=market.points
  assert.ok(people.length>1)
  for(const [i,[forward,side,alt,ang]] of [[1.92,1.25,1.5,-4],[.34,2.87,1.61,-8],[1.35,-.59,1.62,0],[-1.91,2.34,2.76,-26]].entries()){
    const {x,z,forward:[u,v]}=people[i%people.length]
    const dx=forward*u-side*v,dz=forward*v+side*u
    await at('walker'+i,[x+dx,z+dz,alt,Math.atan2(-dx,dz)*180/Math.PI,ang,13.78,'shower'],683)
  }
  assert.equal((await at('dry',views.marketRoad)).umb,0)
  if(+EXTRA){
    const lot=await at('blueAir',views.blueAir)
    assert.ok(lot.parked>6&&lot.lots>0)
    assert.equal(lot.umb,0)
    await at('bankMarch',views.bankMarch)
    await at('bankSeat',views.bankSeat)
    const a=await at('reader',views.reader)
    assert.ok(a.seated>0)
    const b=await at('readerWet',[...views.reader,'shower'])
    assert.ok(b.seated<a.seated)
    await at('book',views.book)
    const meeting=await at('meeting',views.meeting)
    assert.ok(meeting.seated>1)
    await at('meeting2',views.meeting2)
    await at('boleAir',views.boleAir,1840)
    await at('boleMarch',views.boleMarch)
    await at('boleRain',[...views.boleMarch.slice(0,5),11.77,'shower'])
  }
})
