import * as T from 'three'
import type {Part} from './asset.ts'
import type {ValeUniforms} from './surface.ts'

/** Split the large inspection suit by attachment, sharing every vertex
 * stream. Most close camera angles see only one or two of these regions.
 * Normal play keeps a single suit draw. */
export function regions(parts:Part[]){
  const result:Part[]=[]
  for(const item of parts){
    if(item.name!=='suit'){result.push(item);continue}
    const src=item.geometry
    const j=src.attributes.joints
    const batches=Array.from({length:6},()=>[] as number[])
    const indices=src.index!.array
    for(let i=0;i<indices.length;i+=3){
      const k=indices[i],primary=j.getX(k),secondary=j.getY(k)
      const slot=primary===8||primary===7?1:primary===12?2:
        primary>=13||primary===0&&(secondary===13||secondary===17)?3:
        primary===5?4:primary===9?5:0
      batches[slot].push(k,indices[i+1],indices[i+2])
    }
    for(const batch of batches){
      if(!batch.length)continue
      const g=new T.BufferGeometry()
      g.attributes=src.attributes
      g.setIndex(batch)
      g.name=src.name
      result.push({name:item.name,geometry:g})
    }
  }
  return result
}

const temp=new T.Box3(),point=new T.Vector3()
const storage=new WeakMap<T.BufferGeometry,[number,T.Box3][]>()
function byBone(g:T.BufferGeometry){
  const found=storage.get(g)
  if(found)return found
  const box=new Map<number,T.Box3>()
  const {position:p,joints:j,weights:w}=g.attributes
  const seen=new Uint8Array(p.count)
  for(const i of g.index!.array){
    if(seen[i])continue
    seen[i]=1
    point.fromBufferAttribute(p,i)
    for(let k=i*4;k<i*4+4;k++){
      if(!w.array[k])continue
      const joint=j.array[k]
      let bound=box.get(joint)
      if(!bound)box.set(joint,bound=new T.Box3())
      bound.expandByPoint(point)
    }
  }
  for(const [id,bound] of box){
    // A convex blend of weighted joint positions lies in their union
    // bounds. Reserve additional room for secondary movement and blink.
    bound.expandByScalar(id===4?.028:.012)
    if(id===0&&g.name==='suit')bound.expandByVector(new T.Vector3(.113,.077,.186))
  }
  const pairs=[...box.entries()]
  storage.set(g,pairs)
  return pairs
}

export class Crop {
  private items:{o:T.Mesh,parts:[number,T.Box3][]}[]=[]
  private frame=new T.Frustum()
  private clip=new T.Matrix4()
  private bounds=new T.Box3()
  constructor(root:T.Object3D){
    for(const o of root.children)if(o instanceof T.Mesh)this.items.push({o,parts:byBone(o.geometry)})
  }
  /** Inspection objects inhabit an identity root so no city transforms
   * are needed. Apply separately to the key light and viewing lens. */
  set(camera:T.Camera,u:ValeUniforms){
    this.clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    this.frame.setFromProjectionMatrix(this.clip,camera.coordinateSystem,camera.reversedDepth)
    for(const {o,parts} of this.items){
      this.bounds.makeEmpty()
      for(const [joint,b] of parts){
        this.bounds.union(temp.copy(b).applyMatrix4(u.uBind.value[joint]))
      }
      o.visible=this.frame.intersectsBox(this.bounds)
    }
  }
}

/** At full length a strand of stubble is a fraction of one pixel.
 * Reuse the intermediate city mesh during playback on slower hardware.
 * The skeleton, materials and animation clock stay on the original rig. */
export class PlaybackDetail {
  private meshes:T.Mesh[]
  private close:T.BufferGeometry[]
  private wide?:T.BufferGeometry[]
  private request?:()=>Promise<Part[]>
  private usingWide=false
  constructor(group:T.Group,load:()=>Promise<Part[]>){
    this.meshes=group.children.filter((m):m is T.Mesh=>m instanceof T.Mesh)
    this.close=this.meshes.map(m=>m.geometry)
    this.request=load
  }
  update(adaptive:boolean,pixelsPerMetre:number){
    const wanted=adaptive&&pixelsPerMetre<(this.usingWide?534:463)
    if(wanted&&this.request){
      const load=this.request
      this.request=undefined
      load().then(parts=>{
        const wide=regions(parts).map(p=>p.geometry)
        if(wide.length!==this.close.length||wide.some((g,i)=>g.name!==this.close[i].name))return
        this.wide=wide
      }).catch(e=>console.warn('Vale playback detail',e))
    }
    if(wanted===this.usingWide||!this.wide)return false
    const parts=wanted?this.wide:this.close
    this.meshes.forEach((m,i)=>m.geometry=parts[i])
    this.usingWide=wanted
    return true
  }
}
