// Reproducible inspection of clothing, facial registration, posture and
// contact points at real focal lengths. All overrides live in this test.
import {inspect} from './view.mjs'
import {sampleColor} from './sample-color.mjs'
import assert from 'node:assert/strict'

const {LABEL='portrait',MS=0,SCALE=99,TURN='012',HOUR=9.13,FOV=33,LEVEL=0,WAIT=460,WEATHER='broken',TIME=38.2,ROAD=16002,AT=71,SIDE=1.575,FLIP=0,STEP=0,CYCLE='',GAIT=.04,FORM=.46}=process.env
const choices=process.argv.slice(2)
await inspect(async(page,shot)=>{
  await page.keyboard.press('h')
  await page.evaluate(async([hour,preset,scale,time,fov,road,at,side,turn,step,gait,form])=>{
    const {traffic,people,climate,drone,settings,budget}=window.mirage
    const {positionAlong}=await import('/src/world/network.ts')
    Object.assign(settings,{adaptive:false,resolution:scale,upscale:0,contacts:1,reflections:2})
    budget.resize(true)
    const update=climate.update.bind(climate)
    climate.update=(_,snap)=>update(0,snap)
    climate.hour=hour;climate.preset=preset;climate.elapsed=time
    update(0,true)
    const r=traffic.network.routes[road]
    const {x,z,dx:a,dz:b}=positionAlong(r,at,side)
    const co=Math.cos(turn),si=Math.sin(turn)
    const dx=co*a-si*b,dz=si*a+co*b
    const surface=(x,z)=>drone.terrain.at(x,z)
    const y=surface(x,z)+.089+r.kind*.022
    drone.setFov(fov)
    const marker={batch:people.walk[0],type:0,id:0}
    traffic.group.visible=false
    const choose=(type,level)=>type===5?people.seat:type===6?people.runners[level]:type===7?people.carts[level]:type===9?people.stock[level]:people.walk[level*(people.walk.length/4)+(type===8?5:type)]
    people.update=()=>{
      const {type,id,batch}=marker
      const color=[0x657f9b,0x474651,0xece6db,0x933626,0x3f6d77,0x465673,0x246453,0xad9268,0x645993,0x754853][type]
      const other=type===3?0x347159:0x283344
      batch.put(x,y,z,dx,dz,0,1,color,other,id+form,step,type===6?2:gait)
      people.shadows.put(x,y+.032,z,dx,dz,0,1,.39,.28)
      for(const b of [...people.walk,...people.carts,...people.stock,...people.runners,people.seat,people.shadows])b.commit()
    }
    window.focusResident=([i,id,j,level,phase])=>{
      step=phase
      marker.batch=choose(i,level)
      marker.type=i;marker.id=id
      const angles=[.08,.63,1.44,2.59,-1.12,.24,.71,-.07,-.41,.31]
      const c=Math.cos(angles[j]),s=Math.sin(angles[j])
      const d=[3.53,.79,.88,2.34,3.49,.76,1.48,.543,1.12,2.11][j]
      const a=d*(c*dx-s*dz),b=d*(c*dz+s*dx)
      const alt=[1.47,1.59,1.566,1.64,1.551,1.41,1.52,1.592,1.392,1.396][j]
      const height=surface(x+a,z+b)+alt+(i===5?-.43:0)
      const target=y+[.91,1.578,1.553,1.193,.9,.864,1.348,1.608,.419,1.213][j]+(i===5?-.43:0)
      drone.set({x:x+a,y:height,z:z+b,heading:Math.atan2(-a,b)*180/Math.PI,pitch:Math.atan2(target-height,d)*180/Math.PI})
      return {x,z,name:marker.batch.mesh.name}
    }
    window.currentResident=()=>[marker.batch.mesh.geometry.index.count/3,marker.batch.mesh.visible,budget.triangles,window.mirage.renderer.getContext().getError()]
  },[+HOUR,WEATHER,+SCALE,+TIME,+FOV,+ROAD,+AT,+SIDE,+FLIP,+STEP,+GAIT,+FORM])
  let first=true
  for(const value of choices.length?choices:['0','1','2','3','4']){
    const [i,face=[0,1,8,12,10,2,4,9,13,9][i]]=value.split('.').map(Number)
    for(const angle of [...TURN].map(Number))for(const digit of CYCLE?[...CYCLE]:['']){
      const phase=digit?Number.parseInt(digit,16)*Math.PI/8:+STEP
      const placement=await page.evaluate(args=>window.focusResident(args),[i,face,angle,+LEVEL,phase])
      if(first){
        console.log(placement)
        await page.waitForTimeout(1500)
        await page.waitForFunction(()=>!window.mirage.city.streaming)
        first=false
      }
      const code=LABEL+'-'+value+'-'+angle+digit
      await shot(code,+WAIT)
      const desc=await page.evaluate(()=>window.currentResident())
      console.log(code,desc)
      assert.ok(desc[1]&&desc[3]===0)
      if(+MS)console.log(await page.evaluate(sampleColor,+MS))
    }
  }
})
