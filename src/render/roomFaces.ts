import * as T from 'three'
import {selectFaces,packFaces,planeStride} from '../world/facing.ts'
import type {Room} from '../world/venue.worker.ts'
import type {Venue} from '../world/venues.ts'
import {sightAcrossFloor} from '../world/roomSight.ts'
import {Occlusion} from '../world/occluders.ts'
import {fromStreet,type Facade} from './aperture.ts'
import {primeDepth} from './shadows.ts'

type Source=T.Mesh<T.BufferGeometry,T.ShaderMaterial>
const frustum=new T.Frustum(),matrix=new T.Matrix4()
const movement=.449,angle=.031

/** Keep the complete room for planar reflections and contact tests.
 * The camera and depth pass share a short list of visible triangles. */
export function roomFaces(site:Venue|Facade,room:Pick<Room,'compass'|'panels'|'packet'|'opaque'|'index'>,mesh:Source,shared:T.ShaderMaterial){
  if(!room.compass){
    primeDepth(mesh,shared).renderOrder=-15
    return
  }
  const {cuts,ids}=room.compass
  const occlusion=new Occlusion()
  const geometry=new T.BufferGeometry()
  geometry.attributes={...mesh.geometry.attributes}
  geometry.boundingSphere=mesh.geometry.boundingSphere
  const mask=new Uint8Array(1+cuts.length/planeStride)
  const source=room.packet.indices.subarray(0,room.opaque)
  const packed=source.slice()
  const list=new T.BufferAttribute(packed,1).setUsage(T.DynamicDrawUsage)
  geometry.setIndex(list)
  const face=new T.Mesh(geometry,mesh.material)
  face.name=mesh.name
  face.renderOrder=mesh.renderOrder
  mesh.layers.set(1)
  mesh.add(face)
  primeDepth(face,shared).renderOrder=-15
  const eye=new T.Vector3(0,99999,0),rotation=new T.Quaternion()
  let lens=0,aspect=0,within=false
  let gate:ReturnType<typeof fromStreet>
  function update(camera:T.PerspectiveCamera,current?:Facade){
    const p=camera.position,inside=current===site
    if(eye.distanceToSquared(p)<movement**2&&Math.abs(camera.quaternion.dot(rotation))>.99996&&
      lens===camera.fov&&aspect===camera.aspect&&inside===within)return
    eye.copy(p);rotation.copy(camera.quaternion)
    lens=camera.fov;aspect=camera.aspect;within=inside
    frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse),camera.coordinateSystem,camera.reversedDepth)
    gate=inside?undefined:fromStreet(site,p,frustum.planes,movement,angle)
    mesh.visible=!gate?.closed
    if(!mesh.visible)return
    const through=inside&&'perimeter' in site?sightAcrossFloor(site,room.index,p,movement):undefined
    const changed=selectFaces(cuts,mask,p,frustum.planes,movement+.13,angle)
    const panels=inside&&room.panels.length>0
    if(!changed&&!through&&!panels&&!gate)return
    if(panels)occlusion.set(p,room.panels,movement)
    if(through||panels||gate)for(let k=0,i=1;k<cuts.length;k+=planeStride,i++){
      if(!mask[i])continue
      if(gate&&!gate.passes(cuts[k],cuts[k+1],cuts[k+2],cuts[k+3],cuts[k+4],cuts[k+5])||
        through&&!through(cuts[k],cuts[k+1],cuts[k+2],cuts[k+3]+cuts[k+5],cuts[k+4])||
        panels&&occlusion.hides(cuts[k],cuts[k+1],cuts[k+2],cuts[k+3],cuts[k+4],cuts[k+5]))mask[i]=0
    }
    const count=packFaces(packed,source,ids,mask)
    face.visible=count>0
    geometry.setDrawRange(0,count)
    list.clearUpdateRanges()
    if(count){list.addUpdateRange(0,count);list.needsUpdate=true}
  }
  return {update,occlusion,get gate(){return gate},dispose:()=>geometry.dispose()}
}
