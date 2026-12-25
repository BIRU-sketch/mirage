import * as T from 'three'
import type {Climate} from '../render/climate.ts'
import {look,valeUniforms,type ValeUniforms} from './surface.ts'
import {loadParts,loadPlates,type Part} from './asset.ts'
import {regions} from './crop.ts'
import {mix} from './stride.ts'

const names=['vale','valeSide','back','iris','rest','crown','hands','tailoring','rearSuit']

/** Single texture residency across inspection and the city. Don't touch any
 * of the character's vertex or image data during an ordinary drone flight. */
export class Wardrobe {
  private atlas?:Promise<Record<string,T.Texture>>
  private models=new Map<number,Promise<Part[]>>()
  geometry(detail:number){
    let model=this.models.get(detail)
    if(!model){
      model=loadParts(detail<0?'street':'study'+detail).catch(e=>{this.models.delete(detail);throw e})
      this.models.set(detail,model)
    }
    return model
  }
  async suit(detail:number){
    const atlas=this.atlas??=loadPlates(names).catch(e=>{this.atlas=undefined;throw e})
    const [parts,plates]=await Promise.all([this.geometry(detail),atlas])
    const u=valeUniforms(plates)
    return {parts,u,group:look(detail===1?regions(parts):parts,u)}
  }
}
export type Suit=Awaited<ReturnType<Wardrobe['suit']>>

const copper=new T.Vector3(.79,.527,.341)
const lamp=new T.Vector3(-.46,.696,.533).normalize()
const fill=new T.Vector3(.274,.216,.158)
const bounce=new T.Vector3(.164,.217,.30)
export function light(u:ValeUniforms,c:Climate,indoors:boolean,occlusion:number,wet:number){
  const air=c.uniforms,day=air.uDay.value
  u.uWatchHour.value=c.hour
  u.uWetness.value=wet
  u.uKey.value.copy(air.uSun.value)
  u.uKeyRGB.value.copy(air.uLight.value).multiplyScalar(.817*occlusion)
  u.uFill.value.copy(air.uAmbient.value).multiplyScalar(1.05)
  u.uEdge.value.set(-u.uKey.value.x,.459,-u.uKey.value.z).normalize()
  u.uEdgeRGB.value.copy(air.uHorizon.value).multiplyScalar(.54).addScaledVector(bounce,.28)
  if(indoors){
    u.uKey.value.copy(lamp)
    u.uKeyRGB.value.copy(copper).multiplyScalar(.81)
    u.uFill.value.multiplyScalar(.385).add(fill)
    u.uEdgeRGB.value.addScaledVector(bounce,.66)
  }else{
    // The occlusion probe hides direct sun, while open sky and warm
    // pavement still bounce light onto the dark wool. Reuse the two
    // existing lobes so walking under a canopy costs no extra pass.
    const shade=day*(1-occlusion)
    u.uKeyRGB.value.addScaledVector(air.uHorizon.value,.787*shade)
    u.uFill.value.addScaledVector(air.uAmbient.value,.634*shade).addScaledVector(copper,.087*shade)
    u.uEdgeRGB.value.addScaledVector(air.uHorizon.value,.41*shade)
    const night=1-day
    if(night>.65)u.uKey.value.copy(lamp)
    u.uKeyRGB.value.addScaledVector(copper,night*.485)
    u.uFill.value.addScaledVector(bounce,mix(.24,.45,night))
    u.uEdgeRGB.value.addScaledVector(bounce,1.29*night+.191*day)
  }
}
