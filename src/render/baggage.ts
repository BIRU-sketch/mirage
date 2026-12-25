import * as T from 'three'
import {Fabric} from '../world/design/fabric.ts'
import {suitcase} from '../world/design/checkIn.ts'
import {baggageAt,belts,baggageZ,beltLength} from '../world/terminalPlan.ts'
import type {Venue} from '../world/venues.ts'
import {random} from '../world/movement.ts'
import {surfaceGeometry} from './geometry.ts'
import {hull} from '../flight/hull.ts'
import type {Airspace} from '../flight/airspace.ts'

const height=.703
const prototypes=[716,107,449,26,735,945]
/** Twelve triangles per moving case. These leaves only change pose,
 * so update the root box instead of rebuilding a hierarchy every tick. */
function contact(space:Airspace,y:number,h:number){
  const m=new Fabric()
  m.box(0,y,0,.422,h,.305,[0,0,0,0],0,true)
  const solid=hull(m.packet()),{data:p,bounds:r}=solid
  const original=p.slice(),release=space.add(solid)
  function move(x:number,z:number,a:number){
    const c=Math.cos(a),s=Math.sin(a)
    for(let j=0;j<p.length;j+=12){
      const u=original[j],v=original[j+2]
      p[j]=x+c*u-s*v
      p[j+2]=z+c*v+s*u
    }
    r[0]=x-.299;r[2]=z-.299
    r[3]=x+.299;r[5]=z+.299
  }
  return {move,release}
}
export function luggage(mesh:T.Mesh<T.BufferGeometry,T.ShaderMaterial>,site:Venue,space:Airspace){
  const matrix=new T.Matrix4(),f=site.frame,y=site.base+height
  const batches=prototypes.map((seed,j)=>{
    const m=new Fabric()
    suitcase(m,0,0,0,seed,0,false)
    m.shelter()
    const geo=surfaceGeometry(m.packet())
    const count=belts.length*3
    const batch=new T.InstancedMesh(geo,mesh.material,count)
    batch.name='Luggage on T2 arrivals belt'
    batch.instanceMatrix.setUsage(T.DynamicDrawUsage)
    batch.frustumCulled=false
    batch.renderOrder=-6
    mesh.add(batch)
    const items=Array.from({length:count},(_,i)=>{
      const index=Math.floor(i/belts.length)*prototypes.length+j
      const id=i*227+j*711
      const offset=(index+.61*random(id+187))*beltLength/18
      const belt=i%belts.length
      return {belt,offset,spin:(random(id+96)-.5)*1.947,body:contact(space,y,.534+random(seed+325)*.304)}
    })
    return {batch,items}
  })
  let time=0
  function update(dt:number){
    time+=dt
    for(const {batch,items} of batches){
      for(let i=0;i<items.length;i++){
        const {belt,offset,spin,body}=items[i]
        const p=baggageAt(offset+time*(belt%2?.386:.457))
        const [x,z]=f.at(belts[belt]+p.x,baggageZ+p.z)
        const a=f.a+p.a+spin
        body.move(x,z,a)
        matrix.makeRotationY(-a)
        matrix.setPosition(x,y,z)
        batch.setMatrixAt(i,matrix)
      }
      batch.instanceMatrix.needsUpdate=true
    }
  }
  update(0)
  return {update,dispose(){
    for(const {batch,items} of batches){
      for(const {body} of items)body.release()
      mesh.remove(batch)
      batch.geometry.dispose()
      batch.dispose()
    }
  }}
}
