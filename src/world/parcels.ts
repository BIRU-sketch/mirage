import {unionGround} from './unionCampus.ts'
import {scienceGrounds} from './sciencePark.ts'
import {sportsGrounds,overTrack} from './sportPark.ts'
import {practiceLot} from './arenasite.ts'
import {reservedArena} from './arena.ts'
import {reservedAdwa} from './arada.ts'
import {sanctuary} from './merkato.ts'
// Runtime overrides keep the source database intact. Replace a parcel when
// its centroid falls in a hand-drafted site, across all visual LODs.
export type Parcel={x:number,z:number,w:number,d:number,a:number}
const parcels:Parcel[]=[]
const grid=new Map<number,Parcel[]>()
const code=(x:number,z:number)=>(Math.floor(z/128)+192)*384+Math.floor(x/128)+192
function plot(x:number,z:number,w:number,d:number,degrees:number){
  const a=degrees*Math.PI/180,region={x,z,w,d,a}
  const r=.5*Math.hypot(w,d)
  for(let i=Math.floor((x-r)/128);i<=Math.floor((x+r)/128);i++){
    for(let j=Math.floor((z-r)/128);j<=Math.floor((z+r)/128);j++){
      const id=code(i*128,j*128)
      const list=grid.get(id)??[]
      list.push(region)
      grid.set(id,list)
    }
  }
  parcels.push(region)
}
export function replaced(x:number,z:number,w=0,d=0,a=0){
  // Older low roofs still occupy the new museum gardens, including
  // the walkway to the theatre and the east gate off Menelik II.
  if(unionGround(x,z))return true
  if(z< -4524&&scienceGrounds(x,z))return true
  if(sportsGrounds(x,z)||overTrack(x,z,w,d,a)||practiceLot(x,z)||reservedArena(x,z)||reservedAdwa(x,z)||sanctuary(x,z))return true
  const list=grid.get(code(x,z))
  if(!list)return false
  for(const p of list){
    const dx=x-p.x,dz=z-p.z,c=Math.cos(p.a),s=Math.sin(p.a)
    if(Math.abs(dx*c+dz*s)<=p.w*.5&&Math.abs(dz*c-dx*s)<=p.d*.5)return true
  }
  return false
}
export const mappedParcels:readonly Parcel[]=parcels
const a=-16.28*Math.PI/180
for(const [u,w,front] of [[-216,148,-55],[-46,192,-102],[128,156,-72],[238,64,-42]]){
  const v=(18+front)*.5
  plot(4070+Math.cos(a)*u-Math.sin(a)*v,-320+Math.sin(a)*u+Math.cos(a)*v,w+1,18-front,-16.28)
}
// Parts of the old terminal buildings overlap the international extension.
plot(3915.69,-338.56,82.9,41.3,-16.22)
plot(4084.56,-391.06,227.4,111.7,-16.14)
// UNECA and Africa Hall. Retain the separate conference centre east
// of the offices, plus the original drive around the terraced gardens.
plot(499.69,-3834.41,115.8,26.4,99.54)
plot(451.06,-3838.38,47.2,44.67,99.54)
plot(412.72,-3849.56,26.62,19.05,1.84)
// Jubilee Palace, overlapping low-resolution observations on the drive,
// service wing, the two axial walks and the round garden pavilion.
plot(41,-4040,151,58,-84.73)
plot(37,-3954,36,54,-84.73)
plot(76,-4040,160,24,-84.73)
plot(104,-4009,37,38,-84.73)
plot(101,-4064,33,35,-84.73)
// The two curved lakeside pavilions of Friendship Square.
plot(-155,-5020,49,31,62)
plot(-156,-4821,49,31,-67)
plot(-103.8,-5014.8,35.4,8,66.34)
plot(-103,-4841,35.1,9.4,-66.1)
plot(204.16,-6417.03,23.2,22.7,-5.29)
plot(197.81,-6442.72,32.1,17.6,-3.97)
plot(167.19,-6458.09,22,23,0)
plot(187.25,-6473.88,38.2,12.1,56.6)
// Mezzedimi's town hall, the theatre at the rear and the stepped terrace.
plot(-1000,-6086,94,68,-4.85)
plot(-1004,-6132,43,34,-4.85)
plot(-996,-6037,108,39,-4.85)
// OSM 712667226 and 51001227. Keep adjacent shops outside the override.
plot(-432.16,-3487.56,61.2,31.9,-87.34)
plot(-963.56,-3830,58.8,32.3,84.33)

plot(-997.38,-3935.78,73.7,45.1,-59.11)
// Dashen head office with its adjacent low banking hall.
plot(-1148.92,-4051.175,83.01,36.02,-5.2)
// Theatre garden, including the monument on node 622357088.
plot(-840.41,-4032.31,13.4,11.6,87.87)
plot(-860.97,-3988.09,81.7,30.9,-5.19)
plot(-879,-3940.28,125.1,62,-4.08)
plot(-874.6,-4016,22,15,-16)
// La Gare, way 27436703. The east and west waiting rooms extend
// beyond the 31-metre disc used in the source export.
plot(-746,-3258,68.2,17.3,7)
// Survey way 1049534695 and the four public galleries.
plot(270.31,-5566.03,66.46,65.12,-89.88)
