import {Form,point,type Threshold} from './yards.ts'
import type {Relief} from './geo.ts'
import {random} from './movement.ts'

export type Gathering={x:number,y:number,z:number,c:number,s:number,key:number}
export function gathering(q:Threshold,door:number|undefined,terrain:Relief){
  if(q.form!==Form.Shared||q.depth<3.35||q.width<6||random(q.seed+450)>.66)return
  const path=door??0
  const side=path>0?-1:1
  const length=q.width*.5+Math.abs(path)-1.52
  if(length<2.92)return
  const u=side*(q.width*.5-1.68),v=q.depth*.551
  const [x,z]=point(q,u,v)
  const y=terrain.at(x,z)
  // Axis-aligned to the wall, short enough that the mat and stools can
  // share one plane. Place feet consistently on the two seating spots.
  for(const a of [-1,1])for(const b of [-1,1]){
    const [i,j]=point(q,u+a*1.26,v+b*.664)
    if(Math.abs(terrain.at(i,j)-y)>.044)return
  }
  return {x,y:y+.038,z,c:q.c,s:q.s,key:q.seed%46000000}
}
export function gatheringUse(key:number,h:number,rain:number,pop:number){
  if(h<6.32||h>18.92||rain>.4||pop<=0)return 0
  const part=h<10.5?0:h<14.82?1:2
  const active=random(key+1322+part*367)
  const chance=Math.min(1,pop*([.71,.54,.87][part])*(1-rain*1.73))
  if(active>=chance)return 0
  if(h>8.3&&h<16.52&&rain<.065&&random(key+7)<.31)return 2
  return 1
}
export const seat=1.016
