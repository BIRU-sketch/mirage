/** Corridor clearances for painted apartment plans. Work in local
 * metres and use the same rotor and clipped jambs as in a flight. */
import {Vector3} from 'three'
import {apartment} from '../../src/world/apartment.ts'
import {Fabric,rectangle} from '../../src/world/design/fabric.ts'
import {homeStyle} from '../../src/world/design/homeStyle.ts'
import {surround} from '../../src/world/design/homeDoor.ts'
import {apartmentShell,furnishApartment} from '../../src/world/design/apartment.ts'
import {carve} from '../../src/world/design/openings.ts'
import {hull} from '../../src/flight/hull.ts'
import {Airspace} from '../../src/flight/airspace.ts'
import {random} from '../../src/world/movement.ts'

const stats={},issues={},samples=[],start=performance.now()
let tests=0,checks=0,doors=0
function test(seed,w,d,l,h){
  const right=l+w,bounds={left:l,right,depth:d}
  const layout=apartment(bounds,seed)
  const {type,rooms,hall}=layout
  stats[type]=(stats[type]??0)+1
  const style=homeStyle(seed),world=new Airspace()
  const m=new Fabric(),ring=rectangle(l+w*.5,-d*.5,w,d,0)
  const windows=apartmentShell(m,ring,h,style,layout,2,true)
  const width=Math.min(1.28,2*Math.min(-l,right)-.27),height=Math.min(h-.17,2.339)
  carve(m,{x:0,y:-.011,z:0,a:0,w:width,h:height,d:.32})
  surround(m,width,height,style,right)
  furnishApartment(m,h,style,layout,windows)
  const mesh=m.packet()
  if(!mesh.data.every(Number.isFinite))throw Error('Invalid '+seed)
  world.add(hull(mesh))
  const round=a=>Math.round(a*100)/100
  function check(kind,line){
    for(let j=1;j<line.length;j++){
      const u=line[j-1],v=line[j]
      const x=new Vector3(u[0],1.307,u[1]),q=new Vector3(v[0],1.307,v[1]),reached=q.clone()
      world.move(x,reached,q.clone().sub(x))
      checks++
      if(q.distanceTo(reached)>.025){
        const key=type+'-'+kind
        if((issues[key]??0)<2)samples.push([key,seed,...[w,d,l,h].map(round),u.map(round),v.map(round),[reached.x,reached.z].map(round)])
        issues[key]=(issues[key]??0)+1
        return false
      }
    }
    return true
  }
  const v=-Math.min(.916,Math.max(.481,hall*.561))
  check('entry',[[0,1.316],[0,v]])
  if(hall>.93)check('hall',[[l+.532,v],[right-.529,v]])
  for(const r of rooms){
    if(r.door===undefined)continue
    const {x,z,w,d,door}=r,b=Math.min(1.262,w*.571),t=x+(w*.5-b*.5-.197)*door,s=z+d*.5
    const q=[[t,s+.475],[t,s-.691]]
    check('pass-'+r.kind,q);check('return-'+r.kind,q.slice().reverse())
    doors++
  }
  tests++
}
const count=Number(process.env.COUNT??450)
for(let i=0;i<count;i++){
  const seed=Math.imul(72891,i+1)
  const width=2.911+random(seed)*19,depth=2.271+random(seed+321)*13.923
  const left=-1.021-random(seed+99)*(width-2.042)
  test(seed,width,depth,left,2.406+1.151*random(seed+296))
}
for(const row of samples.slice(0,32))console.log('Hit',JSON.stringify(row))
console.log({tests,checks,doors,stats,issues,seconds:(performance.now()-start)/1000})
if(samples.length)process.exitCode=1
