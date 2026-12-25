import type {XZ} from './mesh.ts'

/** A pair of bays for each theme. Visitors can pass on either side or
 * follow one continuous path down the middle of the gallery. Angles are
 * measured from the lobby toward the right-hand wing, in radians. */
export const bays=[.619,1.179,1.743,2.299,2.803,3.482,3.987,4.534,5.093,5.663]
export const topic=[212,221,213,218,214,219,217,215,216,220]
export const experiment=[4,5,7,6,9,8,10,11,12,14]
export const innerBay=43.41,outerBay=56.144
export const fanBay=8,globeBay=2
export function position(index:number,inner:boolean,x=0,z=0):XZ{
  const a=bays[index],r=inner?innerBay+z:outerBay-z
  const u=inner?x:-x
  return [Math.sin(a)*r+Math.cos(a)*u,Math.cos(a)*r-Math.sin(a)*u]
}
export const worldModel={x:0,y:2.311,r:1.527}
export const intake={x:0,y:2.264,z:.637,r:1.529}
