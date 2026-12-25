import {inside} from './geo.ts'
import type {XZ} from './mesh.ts'

// Paving follows the inside kerb of the two traffic islands. All heights
// here stay within 20 cm of the DEM so the same walks work at both sites.
export const theatreGround:XZ[]=[
  [-900.9,-3992.1],[-901.8,-4001],[-877.1,-4051.1],[-824.3,-4051.4],
  [-819.38,-4010.47],[-823.44,-4001.63],
]
export const stationGround:XZ[]=[
  [-760.5,-3450],[-748.97,-3449.7],[-743.05,-3422],[-737.08,-3401.44],
  [-736.61,-3393.58],[-744.85,-3396.47],[-755.89,-3404.08],[-763.15,-3413.56],[-765,-3426.62],
]

export function landmarkGarden(x:number,z:number){
  if(x< -902||x> -736||z< -4052||z> -3393)return false
  if(z< -3992)return inside(x,z,theatreGround)
  return z>=-3451&&inside(x,z,stationGround)
}

export const theatreWalks:XZ[][]=[
  [[-897,-4002],[-878,-4007],[-857,-4010],[-837,-4012],[-822,-4014]],
  [[-868,-4051],[-868,-4036],[-868,-4010]],
  [[-887.9,-4024],[-868,-4023],[-851,-4022]],
  [[-850,-4050],[-850,-4038],[-848,-4022],[-848,-4011]],
  [[-849,-4035],[-828,-4037],[-824,-4037]],
  [[-825,-4049],[-828,-4032],[-826,-4014]],
]
export const stationWalks:XZ[][]=[
  [[-756,-3406],[-745,-3405],[-739,-3406]],
  [[-747,-3447],[-747.5,-3431],[-746.1,-3423],[-745,-3405],[-742,-3397]],
  [[-748,-3424],[-761,-3425]],
]
export const courtWalks=theatreWalks.concat(stationWalks)

