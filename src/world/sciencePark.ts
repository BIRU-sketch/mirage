import {SiteFrame} from './siteFrame.ts'
import {smooth,inside,type Relief} from './geo.ts'
import type {XZ} from './mesh.ts'

/** The round lantern on OSM way 1049518606 fixes the axis of the
 * museum. The theatre is way 1049518607. Elevations are local metres. */
export const disc=new SiteFrame(265,-4587,-130.37)
export const orrery=new SiteFrame(142,-4636,-67.619)
export const ringY=194.664,domeY=189.729
export const innerRadius=32.643,outerRadius=65.861,rotundaZ=50.632
export const galleryY=5.561,roofY=11.145,capY=15.792

/** Grade the building pads without flattening the ridge between the
 * museum and the city. Blend back into the road approaches. */
export function gradeScience(terrain:Relief){
  for(let x=64;x<=384;x+=32)for(let z=-4736;z<=-4448;z+=32){
    const i=(z/32+768)*1537+x/32+768
    const front=disc.v(x,z)
    const r=Math.hypot(x-disc.x,z-disc.z)
    const t=Math.hypot(x-orrery.x,z-orrery.z)
    const factor=1-smooth(82,117,r)
    const hill=terrain.samples[i],terrace=193.259+Math.max(-3.36,Math.min(.439,front*.055))
    const surface=hill+(terrace-hill)*factor
    terrain.samples[i]=surface+(188.843-surface)*(1-smooth(34,56,t))
  }
}

/** Garden inside OSM campus way 51001239. Keep the two mapped public
 * footpaths, including the diagonal across the south apron, clear. */
export const scienceLawn:XZ[]=[
  [211,-4731],[257,-4704],[296,-4692],[335,-4684],[355,-4666],[372,-4644],[378,-4621],
  [370,-4540],[333,-4532],[288,-4519],[233,-4506],[217,-4501],[192,-4501],[137,-4524],
  [85,-4658],[92,-4681],[115,-4684],[133,-4677],[157,-4674],[189,-4686],[204,-4710],
]
export function scienceGrounds(x:number,z:number){
  if(x<83||x>380||z< -4733||z> -4499)return false
  return inside(x,z,scienceLawn)
}
export const orbitWalk=(r:number,first:number,last:number,n:number):XZ[]=>Array.from({length:n+1},(_,i)=>{
  const a=first+i*(last-first)/n
  return disc.at(r*Math.sin(a),r*Math.cos(a))
})
export const toDome:XZ[]=[orrery.at(0,23.012),[175.318,-4622.504],[184.713,-4619.445],[200.184,-4614.62]]
export const scienceWalks:XZ[][]=[
  toDome,orbitWalk(72.681,.204,1.959,28),orbitWalk(72.477,2.089,2.937,17),
  orbitWalk(72.232,-1.419,-.207,19),
  [[324.54,-4637.419],[345.572,-4650.112],[359.411,-4658.73]],
]
