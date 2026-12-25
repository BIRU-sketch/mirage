import {random} from './movement.ts'

/** Six silhouettes share one linked, skinned material at all distances.
 * The first 32 slots in each bank hold the portrait and body shape.
 * Two more six-bit fields choose the upper and lower panels. Zero selects
 * the original three-by-three sheet. Swatches are 0-based here so the
 * index corresponds to the physical order of the stacked four-wide sheets. */
export const silhouettes=6
const faces=[[0,7,1,10,16,9],[1,2,7,9,10,11],[3,5,6,8,12,13,15,17],[3,4,5,6,12,13,14,15,17],[0,1,7,9,10,16],[3,4,5,6,12,13,14,17]]
export const shopperType=(id:number)=>Math.floor(random(id+73)*silhouettes)
const cuts=[
  [-1,0,1,16,18,28,20,25],          // crew neck, polo or sports shirt
  [-1,4,5,20,21,22,23,25],          // collar, formal jacket, field jacket
  [-1,7,10,24],                      // neckline under a shawl
  [-1,6,7,24,26,28,16,20],          // blouses, plain jersey or handloom
  [-1,2,3,17,19,21,23,27],          // zipped jacket
  [-1,2,5,17,22,24,26,27],          // long sleeves and sling
]
const wraps=[-1,8,9,10,11,30],skirts=[-1,12,13,14,15,29,30]
const tailors=[0x272f41,0x605e66,0x485268,0x374857,0x446168,0x756056]
const mint=[0xf8efda,0xded9c6,0xc8cfd6,0xf4ead8]
// Match the simpler distant sleeves, hats and bags to the featured cloth.
const dye=[0,0xdaad22,0,0,0x626f8c,0x6886a1,0xb28279,0xc6a26f,0,0,0,0,0,0,0,0,
  0xb63336,0x353339,0xe3a522,0x293451,0xb09676,0x52533a,0x603939,0x593e2e,
  0x2f3650,0x923d35,0x1e535d,0xc8c5c2,0,0,0,0]
function pick(list:number[],key:number,avoid?:number){
  const i=Math.floor(random(key)*list.length)
  if(list[i]!==avoid)return list[i]
  // A second deterministic draw from the remaining entries.
  return list[(i+1+Math.floor(random(key+6619)*(list.length-1)))%list.length]
}
export function portrait(id:number,type:number,beside=false){
  const other=beside?pick(faces[shopperType(id-1)],id-1+192):undefined
  return pick(faces[type],id+192,other)
}
export function wardrobe(id:number,type:number,beside=false){
  if(type<0||type>=silhouettes)return 0
  const partner=beside?shopperType(id-1):-1
  const other=beside?pick(cuts[partner],id-1+19478):undefined
  const upper=pick(cuts[type],id+19478,other)
  const cloth=type===2?wraps:type===3?skirts:null
  const lower=cloth?pick(cloth,id+1137,partner===type?pick(cloth,id-1+1137):undefined):
    random(id+993)<.42&&upper!==-1?31:-1
  return (upper+1)+(lower+1)*64
}
export function garment(variant:number,id:number,type:number,original:number){
  const upper=variant%64-1
  if(type===1&&upper===-1)return pick(tailors,id+820)
  if(type===2)return pick(mint,id+99)
  return dye[upper]||original
}
export function figure(id:number,portrait:number,variant:number,cover:boolean){
  // The upper bound leaves > two float32 steps of headroom at 134k.
  return portrait+random(id+803)*.959+(cover?32:0)+variant*64
}
