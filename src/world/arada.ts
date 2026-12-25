import {inside,radians} from './geo.ts'
import type {XZ} from './mesh.ts'

// Street-side edges of the two Adwa precincts. Keep the through road and
// the footways outside the building mask. Points are in city coordinates.
export const adwaBlock:XZ[]=[[-844,-6117],[-818,-6119],[-692,-5872],[-704,-5848],[-713,-5844],[-866,-5890],[-906,-5904],[-920,-5916],[-925,-5936],[-922,-5951]]
export const adwaCourt:XZ[]=[[-1001,-5916],[-942,-5898],[-862,-5869],[-801,-5851],[-715,-5834],[-713,-5813],[-797,-5813],[-902,-5823],[-982,-5832],[-1019,-5891]]
export const innerPlaza:XZ[]=[[-72,-13],[-61,-13],[-35,-9],[12,-6.5],[70,-5],[58,10],[35,13],[16,24],[13,27],[-18,27],[-29,13],[-49,10],[-71,9]]
export const podiumY=254.36
export const axis=18*radians
export const terraces=[
  // Centre, step width, front edge of the landing, run and number of risers.
  [-60,21,9,1.06,17],[-42.25,14.5,11,1.03,18],[-27,16,18,.82,22],
  [27,16,18,.72,21],[43,16,11,.83,20],[59,16,7,.78,19],
]
const cos=Math.cos(axis),sin=Math.sin(axis)
export function reservedAdwa(x:number,z:number){
  return x>=-1020&&x<=-692&&z>=-6120&&z<=-5813&&(inside(x,z,adwaBlock)||inside(x,z,adwaCourt))
}
export function adwaFloor(x:number,z:number){
  if(x< -1021||x> -805||z< -5921||z> -5810)return -Infinity
  const u=(x+936)*cos+(z+5880)*sin,v=(z+5880)*cos-(x+936)*sin
  for(const [cx,w,a,d,n] of terraces){
    if(Math.abs(u-cx)>w*.5)continue
    if(v>=a&&v<a+d*n)return podiumY-.194*(Math.floor((v-a)/d)+1)
    if(v>=0&&v<a)return podiumY
  }
  if(inside(u,v,innerPlaza))return podiumY
  if(u>=-16&&u<=13&&v>26.48&&v<=32.7)return 250.67
  return -Infinity
}


// Audience circulation along the landing and down both banks of stairs.
export const victoryWalks=([
  [[-68,6],[-44,6],[-22,2],[10,-2],[38,1],[60,4]],
  [[-27,34],[-27,6],[-21,2],[-7,-2]],
  [[26,31],[26,9],[18,2],[4,-1]],
  [[-62,21],[-62,3],[-56,-4]],
  [[43,24],[43,7],[29,2]],
] as XZ[][]).map(row=>row.map(([u,v]):XZ=>[-936+u*cos-v*sin,-5880+u*sin+v*cos]))

// A pedestrian ring outside the colonnade, with clearance to the fan of
// planting beds. Avoid the two open vehicle entrances.
const bend=(r:number,from:number,to:number,n:number):XZ[]=>Array.from({length:n+1},(_,i)=>{
  const a=(from+(to-from)*i/n)*radians
  return [-751+r*Math.cos(a),-5900+r*Math.sin(a)]
})
export const museumWalks:XZ[][]=[
  [[-762,-6006],...bend(40.85,-27.35,106.55,14),[-905,-5899]],
  [[-715,-5901],...bend(44.81,2,90,11),[-809,-5866]],
  [[-987,-5839],[-942,-5834],[-910,-5829],[-871,-5820]],
]
