import {inside,radians} from './geo.ts'
import type {XZ} from './mesh.ts'

export const anwarSite=[-2091.38,246.6,-5870,3.42] as const
export const churchSite=[-2209.84,252.89,-5775.44,-.63] as const
export const anwarEnclosure:XZ[]=[[-2171,-5892],[-2121,-5902],[-2049,-5896],[-2057,-5779],[-2092,-5778],[-2126,-5761],[-2129,-5772],[-2150,-5766]]
export const raguelEnclosure:XZ[]=[[-2261,-5787],[-2208,-5825],[-2161,-5754],[-2212,-5718]]

export function sanctuary(x:number,z:number){
  if(x< -2261||x> -2049||z< -5902||z> -5718)return false
  return inside(x,z,anwarEnclosure)||inside(x,z,raguelEnclosure)
}

const a=anwarSite[3]*radians,c=Math.cos(a),s=Math.sin(a)
export function mosquePoint(u:number,v:number):XZ{
  return [anwarSite[0]+c*u-s*v,anwarSite[2]+s*u+c*v]
}
export function mosqueFloor(x:number,z:number){
  if(x< -2131||x> -2056||z< -5899||z> -5829)return -Infinity
  const dx=x-anwarSite[0],dz=z-anwarSite[2]
  const u=dx*c+dz*s,v=dz*c-dx*s
  if(u< -35||u>24||v< -20)return -Infinity
  if(v<26.6)return anwarSite[1]
  if(v<32.12)return anwarSite[1]-.18*(Math.floor((v-26.6)/.46)+1)
  return -Infinity
}
export const anwarPaths=[
  [[-62,-2],[-53,23],[-36,50],[-16,61],[4,65]],
  [[-39,85],[-36,62],[-22,44],[-16,35]],
  [[-34,36],[-11,39],[6,42],[3,74]],
].map(row=>row.map(([x,z])=>mosquePoint(x,z)))

