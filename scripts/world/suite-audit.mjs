/** Exercise all the authored tower storeys without retaining hundreds of
 * detailed rooms in RAM. Keep the actual shell, structure and shaft for
 * each building. Include the stair volume directly beneath every room. */
import {walkthrough} from '../../tests/tour.ts'
import {towers} from '../../src/world/verticalPlan.ts'
import {skyInterior} from '../../src/world/design/skyInterior.ts'
import {verticalStreet} from '../../src/world/design/verticalStreet.ts'
import {Fabric} from '../../src/world/design/fabric.ts'
import {suiteSites} from '../../src/world/suites.ts'
import {relief} from './sample.mjs'

const names=process.argv.slice(2)
const start=performance.now(),errors=[]
let count=0,units=0,triangles=0,biggest=0,largest=''
for(const v of towers){
  if(names.length&&!names.includes(v.key))continue
  const t=performance.now()
  const {frame:f,levels:l,tower:{datum},car:c,stair:s}=v
  const {fly,insert}=walkthrough(v,skyInterior,verticalStreet(v,relief),[f.x,datum,f.z,f.a],[])
  let previous
  for(const [i,height] of l.entries()){
    const room=new Fabric()
    skyInterior(room,v,i)
    const gone=insert(room.place(f.x,v.base+height,f.z,f.a))
    const n=room.indices.length/3
    if(n>biggest){biggest=n;largest=v.key+'@'+i}
    triangles+=n
    function check(kind,fn){
      try{fn()}catch(e){
        const label=[v.key,i,kind,e.message.split('\n')[0]]
        if(errors.length<40)console.log(...label)
        errors.push(label)
      }
    }
    const y=height+1.411
    check('lift',()=>fly([c.x,c.z+c.d/2+1.38,y],[c.x,c.z,y]))
    if(i)check('tread',()=>fly([s.x,s.z+s.d/2+.617,l[i-1]+1.311],[s.x,s.z+s.d/2,l[i-1]+1.311],[s.x,s.z-s.d/2,y],[s.x,s.z-s.d/2-.614,y]))
    if(['hotel','apartment'].includes(v.tower.use)&&i>=v.tower.podium&&i<l.length-1&&!v.crossings?.some(j=>j.index===i)){
      const entries=suiteSites(v,i)
      if(!entries.length)throw Error('No apartments at '+v.key+'/'+i)
      for(const [k,entry] of entries.entries()){
        const {x,z,a}=entry,dx=-Math.sin(a),dz=Math.cos(a)
        const approach=[x+dx*1.023,z+dz*1.023,y],inside=[x-dx*.983,z-dz*.983,y]
        check('door '+k,()=>{fly(approach,inside);fly(inside,approach)})
        const central=a===0?[0,-7.993,y]:a===Math.PI?[0,2.663,y]:[x+dx*1.023,2.663,y]
        const plan=[[c.x,c.z+2.995,y]]
        if(a===0)plan.push([0,c.z+2.995,y])
        else plan.push([c.x,2.663,y])
        check('route '+k,()=>fly(...plan,central,approach))
        units++
      }
    }
    previous?.()
    previous=gone
    count++
  }
  console.log('Checked',v.key,l.length,'levels in',Math.round(performance.now()-t),'ms')
}
console.log({count,units,triangles,biggest,largest,seconds:(performance.now()-start)/1000,failures:errors.length})
if(errors.length)process.exitCode=1
