import {libraryCourt} from './library.ts'
import type {Basins} from './basins.ts'
import {type Relief} from './geo.ts'
import {random} from './movement.ts'
import {reservedHall} from './africaHall.ts'
import {scienceGrounds} from './sciencePark.ts'
import {clearPalace} from './jubilee.ts'
import {reservedGarden} from './gardens.ts'
import {stadiumGrounds} from './arenasite.ts'
import {riversideWalk} from './promenade.ts'
import {replaced} from './parcels.ts'
import {marketZone} from './trades.ts'
import {landmarkGarden} from './churchill.ts'

export type Understory={x:number,z:number,size:number,span:number,occupied:Uint8Array}
export type Scatter={patch:number,x:number,z:number,points:Float32Array,bed:Uint8Array}
export const meadowRange=56
export const meadowStep=16

function preserved(x:number,z:number){
  if(Math.max(Math.abs(x),Math.abs(z))>20479)return true
  if(libraryCourt(x,z)||scienceGrounds(x,z)||clearPalace(x,z)||reservedHall(x,z)||replaced(x,z)||marketZone(x,z)||reservedGarden(x,z)||stadiumGrounds(x,z)||riversideWalk(x,z)||landmarkGarden(x,z))return true
  // Airport apron, Meskel's event floor and the fenced national museum.
  if(x>2560&&x<5480&&z> -716&&z<380)return true
  if(x> -128&&x<426&&z> -3532&&z< -3244)return true
  if(x>102&&x<317&&z> -6586&&z< -6335)return true
  return false
}

// Fixed jittered lattice in world space. A shift of the streamed patch
// never reseeds the overlapping area. The mask includes both sides of
// a road, its footpaths, buildings, water and hand-drawn public sites.
export function seedMeadow(terrain:Relief,mask:Understory,x:number,z:number,basins?:Basins){
  const inv=mask.size/mask.span
  const left=mask.x-.5*mask.span,top=mask.z-.5*mask.span
  const rows:number[]=[]
  const r=meadowRange
  const lakes=basins?.overlap(x,z,r+5)
  for(let b=z-r;b<z+r;b++)for(let a=x-r;a<x+r;a++){
    if((x-a-.5)**2+(z-b-.5)**2>r*r)continue
    const seed=98491*a+b*75601
    const u=a+.061+random(seed)*.878,v=b+.061+random(seed+307)*.878
    const col=Math.floor((u-left)*inv),row=Math.floor((v-top)*inv)
    if(col<0||col>=mask.size||row<0||row>=mask.size||mask.occupied[col+row*mask.size])continue
    if(preserved(u,v)||lakes&&basins!.floor(u,v,3.37)!==undefined)continue
    const sx=terrain.at(u+.5,v)-terrain.at(u-.5,v)
    const sz=terrain.at(u,v+.5)-terrain.at(u,v-.5)
    rows.push(u,terrain.at(u,v),v,random(seed+7543),sx,sz)
  }
  return new Float32Array(rows)
}

// A compact contact field follows the roots instead of the player.
// Each pair of tufts leaves a closer, darker centre on the soil. The
// marks have a soft falloff, so thinning the blades doesn't leave dots.
export const bedSize=meadowRange*8
export const stride=6
export function impressions(x:number,z:number,points:Float32Array){
  const out=new Uint8Array(bedSize*bedSize)
  for(let i=0;i<points.length;i+=stride){
    const s=points[i+3]
    const t=s*6.2831853
    const cos=Math.cos(t),sin=Math.sin(t)
    const dx=(points[i]-x)*4+bedSize*.5-.5,dz=(points[i+2]-z)*4+bedSize*.5-.5
    const fraction=s*97.817%1
    const weight=255*(1-fraction*fraction*.84)
    for(let card=0;card<2;card++){
      const cx=dx+(card?-cos*.873:sin*.802),cz=dz-(card?sin*.873:cos*.802)
      const u=cx|0,v=cz|0
      if(u<2||u>=bedSize-3||v<2||v>=bedSize-3)continue
      for(let b=v-2;b<=v+3;b++){
        const row=1-(b-cz)*(b-cz)*.137
        if(row<=0)continue
        for(let a=u-2;a<=u+3;a++){
          const w=row-(a-cx)*(a-cx)*.137
          if(w<=0)continue
          const k=b*bedSize+a
          out[k]=Math.max(out[k],weight*w*w)
        }
      }
    }
  }
  return out
}

