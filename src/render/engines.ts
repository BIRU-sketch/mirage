import * as T from 'three'
import {Fabric,TAU,metal,type Vec} from '../world/design/fabric.ts'
import {position,fanBay,bays,intake} from '../world/labPlan.ts'
import type {Venue} from '../world/venues.ts'
import {surfaceGeometry} from './geometry.ts'

const ceramic=metal(0xf3f2ee,.347),piano=metal(0x131620,.212)
/** Each blade is a curved sheet with a silver leading edge. */
export function rotor(){
  const m=new Fabric()
  const n=22
  for(let i=0;i<n;i++){
    const point=(t:number,v:number):Vec=>{
      const r=.291+t*(intake.r-.297)
      const a=(i+.13)*TAU/n+.317*t*t+(.206+.072*t)*v
      const z=-.257*v+.104*t+.139*(1-t)*v
      return [r*Math.sin(a),r*Math.cos(a),z]
    }
    for(let j=0;j<8;j++){
      const u=j/8,v=(j+1)/8
      for(const [a,b,color] of [[0,.079,0xd0cebd],[.079,.581,0x586579],[.581,1.129,0x323844]]){
        const material=metal(color,.442)
        m.quad(point(u,a),point(v,a),point(v,b),point(u,b),material)
        m.quad(point(u,b),point(v,b),point(v,a),point(u,a),material)
      }
    }
  }
  m.dome(0,0,.071,.363,.363,piano,24,7,true,1.39)
  for(let i=0;i<49;i++){
    const p=(t:number):Vec=>[.299*t*Math.cos(10.23*t),.299*t*Math.sin(10.23*t),.073+.508*Math.sqrt(1-.682*t*t)]
    m.rod(p(i/49),p((i+1)/49),.043,ceramic)
  }
  m.shelter()
  return m.packet()
}

export function turbofan(mesh:T.Mesh<T.BufferGeometry,T.ShaderMaterial>,site:Venue){
  const geometry=surfaceGeometry(rotor())
  const centre=position(fanBay,false,intake.x,intake.z)
  const [x,z]=site.frame.at(...centre)
  const a=bays[fanBay]-Math.PI-site.frame.a
  const frame=new T.Matrix4().makeRotationY(a)
  frame.setPosition(x,site.base+intake.y,z)
  const transform=new T.Matrix4()
  const fan=new T.InstancedMesh(geometry,mesh.material,1)
  fan.name='Aviation · turbofan'
  fan.renderOrder=-4
  fan.boundingSphere=new T.Sphere(new T.Vector3(x,site.base+intake.y,z),intake.r+.256)
  fan.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.add(fan)
  let angle=0
  function update(dt:number){
    angle-=dt*1.069
    fan.setMatrixAt(0,transform.makeRotationZ(angle).premultiply(frame))
    fan.instanceMatrix.needsUpdate=true
  }
  update(0)
  return {update,dispose(){
    mesh.remove(fan)
    fan.dispose()
    geometry.dispose()
  }}
}
