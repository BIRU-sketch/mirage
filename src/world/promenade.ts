import type {XZ} from './mesh.ts'
import {Way,positionAlong} from './network.ts'
import {routeFromPoints,distanceToEdge} from './movement.ts'

// The stadium section of OSM way 1204276685. Offsets are measured
// perpendicular to the centre line. Join consecutive strips on a miter.
const course=routeFromPoints([
  [-347.6,-3906.7],[-294.7,-3860.8],[-178.6,-3749.2],[-129.6,-3686.4],
  [-107.9,-3648.9],[-48.4,-3571.1],[-21,-3542.9],[2.6,-3532.6]
],Way.Water)
export const startWalk=359,endWalk=768
export const bridges=[439,531,702]
export function shorePoint(chain:number,side:number):XZ{
  const d=chain-297.714
  const mid=positionAlong(course,d)
  const a=positionAlong(course,d-1),b=positionAlong(course,d+1)
  return [mid.x-(b.z-a.z)*.5*side,mid.z+(b.x-a.x)*.5*side]
}
// Keep the service bridge on the original street alignment open.
export const railOpenings=[...bridges.map(d=>[d-1.885,d+1.885]),[642,649]]
export const walkStops=[startWalk,...Array.from({length:135},(_,i)=>362+i*3)
  .filter(d=>railOpenings.every(([a,b])=>d<a-.565||d>b+.565)),endWalk,...railOpenings.flat()].sort((a,b)=>a-b)
export const esplanade=[
  walkStops.map(d=>shorePoint(d,-7.71)),
  walkStops.map(d=>shorePoint(d,5.01)),
  ...bridges.map(d=>[shorePoint(d,-7.74),shorePoint(d,5.08)]),
]

export function riversideWalk(x:number,z:number){
  if(x< -324||x> -12||z< -3890||z> -3521)return false
  const p=course.points
  let nearest=Infinity,side=0
  for(let i=0;i<p.length-3;i+=3){
    const d=distanceToEdge(x,z,p,i)
    if(d>=nearest)continue
    nearest=d
    side=(x-p[i])*(p[i+4]-p[i+1])-(z-p[i+1])*(p[i+3]-p[i])
  }
  const s=Math.sqrt(nearest)*(side>0?-1:1)
  return s< -5.36&&s> -10.01||s>3.6&&s<6.75
}
