import * as T from 'three'
import type {fromStreet} from './aperture.ts'
import {seatAt} from '../world/auditorium.ts'
import {panSeat,velvetSeat,skySeat,foldingSeat,gateSeat,conferenceSeat,chairShell} from '../world/design/audience.ts'
import {surfaceGeometry} from './geometry.ts'
import type {Venue} from '../world/venues.ts'
import {sightAcrossFloor} from '../world/roomSight.ts'

const frustum=new T.Frustum(),matrix=new T.Matrix4()
/** Place the seats once. Cull individually in packed batches because
 * curved tiers span too much of a single sphere. The distances are in
 * apparent metres, so zooming in always brings the fine detail back. */
export function chairs(mesh:T.Mesh<T.BufferGeometry,T.ShaderMaterial>,site:Venue,seating:Venue['seating']){
  if(!seating)return
  const {rows,hue,style,floor=0}=seating
  const total=rows.reduce((n,r)=>n+r.n,0)
  const conference=style==='delegate'||style==='summit'
  const full=(style==='pan'?panSeat:style==='velvet'?velvetSeat:style==='dome'?skySeat:style==='gate'?gateSeat:conference?conferenceSeat:foldingSeat)(hue)
  const templates=style==='gate'||style==='dome'?[full]:[full,style==='pan'?panSeat(hue,true):style==='velvet'?velvetSeat(hue,true):chairShell(hue,conference)]
  const blocks=templates.map(form=>{
    const g=surfaceGeometry(form.packet())
    const group=new T.InstancedMesh(g,mesh.material,total)
    group.instanceMatrix.setUsage(T.DynamicDrawUsage)
    group.name='Audience seating'
    group.renderOrder=-6
    group.frustumCulled=false
    mesh.add(group)
    return group
  })
  const seats=new Float32Array(total*16)
  const scale=new T.Vector3()
  let index=0
  for(const row of rows)for(let j=0;j<row.n;j++){
    const {x,y,z,a}=seatAt(site.frame,row,j)
    matrix.makeRotationY(-a)
    matrix.scale(scale.set(row.pitch/.61,1,1))
    matrix.setPosition(x,y+site.base+site.levels[floor],z)
    matrix.toArray(seats,index)
    index+=16
  }
  const eye=new T.Vector3(0,1e7,0),orientation=new T.Quaternion()
  const sphere=new T.Sphere(new T.Vector3(),1.317)
  let lens=0,aspect=0,within=false
  function update(camera:T.PerspectiveCamera,current?:Venue,gate?:ReturnType<typeof fromStreet>){
    const p=camera.position,inside=current===site
    if(!gate&&eye.distanceToSquared(p)<.503**2&&Math.abs(camera.quaternion.dot(orientation))>.999966
       &&lens===camera.fov&&aspect===camera.aspect&&within===inside)return
    lens=camera.fov;aspect=camera.aspect;within=inside
    eye.copy(p);orientation.copy(camera.quaternion)
    frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse),camera.coordinateSystem,camera.reversedDepth)
    const through=inside?sightAcrossFloor(site,floor,p,.514):undefined
    for(const block of blocks)block.count=0
    const range=(Math.max(6.19,4.916*camera.projectionMatrix.elements[5]))**2
    for(let j=0;j<seats.length;j+=16){
      const x=seats[j+12],y=seats[j+13]+.462,z=seats[j+14]
      sphere.center.set(x,y,z)
      const distance=eye.distanceToSquared(sphere.center)
      sphere.radius=1.316+Math.sqrt(distance)*.022
      if(!frustum.intersectsSphere(sphere)||gate&&!gate.passes(x,y,z,.713,.619,.713)||through&&!through(x,y,z,.644,.563))continue
      const target=blocks.length===1||distance<range?blocks[0]:blocks[1]
      const k=target.count++*16
      for(let t=0;t<16;t++)target.instanceMatrix.array[k+t]=seats[j+t]
    }
    for(const block of blocks){
      block.visible=block.count>0
      if(!block.visible)continue
      block.instanceMatrix.clearUpdateRanges()
      block.instanceMatrix.addUpdateRange(0,block.count*16)
      block.instanceMatrix.needsUpdate=true
    }
  }
  function dispose(){for(const block of blocks){mesh.remove(block);block.geometry.dispose();block.dispose()}}
  return {update,dispose}
}
