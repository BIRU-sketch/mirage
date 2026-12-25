import * as T from 'three'
import {packFaces,planeStride,selectFaces} from '../world/facing.ts'
import {Occlusion} from '../world/occluders.ts'
import type {Room} from '../world/walkable.ts'

/** The reflection has a different frustum from the main view. Share
 * positions and materials. Allocate its scratch index only on first use,
 * then reuse it across each reflection of this room. */
export function captureView(room:Room,source:T.Mesh){
  const occlusion=new Occlusion()
  let scene:T.Scene|undefined,scratch:T.BufferGeometry|undefined
  const frustum=new T.Frustum(),matrix=new T.Matrix4()
  const compass=room.compass
  const mask=compass?new Uint8Array(1+compass.cuts.length/planeStride):undefined
  const full=room.packet.indices.subarray(0,room.opaque)
  function view(camera:T.PerspectiveCamera,plane?:number){
    if(!scene){
      scene=new T.Scene()
      if(compass){
        scratch=new T.BufferGeometry()
        scratch.attributes={...source.geometry.attributes}
        scratch.setIndex(new T.BufferAttribute(full.slice(),1).setUsage(T.DynamicDrawUsage))
      }
      const mesh=new T.Mesh(scratch??source.geometry,source.material)
      mesh.frustumCulled=false
      scene.add(mesh)
    }
    if(scratch&&compass&&mask){
      const {cuts,ids}=compass
      frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse),camera.coordinateSystem,camera.reversedDepth)
      selectFaces(cuts,mask,camera.position,frustum.planes,.027,0)
      if(plane!==undefined){
        occlusion.set(camera.position,room.panels,0)
        for(let k=0,i=1;k<cuts.length;k+=planeStride,i++){
          if(mask[i]&&(cuts[k+1]+cuts[k+4]<plane||
            occlusion.hides(cuts[k],cuts[k+1],cuts[k+2],cuts[k+3],cuts[k+4],cuts[k+5])))mask[i]=0
        }
      }
      const index=scratch.index!
      const count=packFaces(index.array as typeof full,full,ids,mask)
      scratch.setDrawRange(0,count)
      index.clearUpdateRanges()
      if(count){index.addUpdateRange(0,count);index.needsUpdate=true}
    }
    return scene
  }
  return {view,glass:room.glass,dispose(){scratch?.dispose();scene?.clear()}}
}
export type Capture=ReturnType<typeof captureView>
