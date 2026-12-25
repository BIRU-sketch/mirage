import type {Building} from '../massing.ts'
import {paint,metal,tile} from './fabric.ts'
import {swatch,cloth,styleAt,oak,walnut,carrara,travertine} from './contemporary.ts'

/** Main paint, feature paint, joinery, upholstery, contrast cushion,
 * curtain, fittings. Pigments are pairs so the joinery can change
 * without randomising every piece in the room. */
const collection=[
  ['Eucalyptus',0xe3e8df,0x507262,0x9ba89b,0xf5ede0,0xb67942,0xd3cdbf,0xb7915f],
  ['Ink',0xe4e8ef,0x263d57,0x35475a,0xc4ced4,0x254667,0x8190a0,0xc4b395],
  ['Papaya',0xf4e6dc,0xbc6c4c,0xeee6dc,0xe7cdaf,0x7d4236,0xe4d3c6,0xcd9561],
  ['Arctic',0xecf0ed,0x90abae,0x799497,0x4a7175,0xf9ecd4,0xf1eee7,0x444c50],
  ['Aubergine',0xede6e9,0x72445c,0x87617a,0xe2cfca,0x743762,0xb6a0a7,0xc49c72],
  ['Carbon',0xe3e2e0,0x3b4147,0x25292d,0xd4d2cb,0x99572e,0xb1bdc3,0x81868a],
  ['Sisal',0xf3ecdf,0xb7a484,0xb3a28d,0xaca496,0x53644d,0xf4eada,0x9b734f],
  ['Juniper',0xe2e8e4,0x1d5556,0x1a4040,0xc17b45,0x1e474b,0xb3c1ba,0xcc9b58],
  ['Saffron',0xf7eddd,0xd2a24c,0x6a695f,0x3b515c,0xf2ba53,0xede8db,0x454342],
  ['Cornflower',0xdce5f2,0x5c769c,0xdce2eb,0x304567,0xc4baad,0xb3bece,0xb4b9bf],
  ['Rose',0xf1e3e1,0xae7b78,0xd4b6ab,0xf2eae0,0xab6e61,0xe0c7c3,0xbd8866],
  ['Limestone',0xf3f1eb,0x8f9189,0xe0ded7,0x6f736c,0xe2ddcf,0xd6d3c5,0x373a3c],
] as const
export const styleCount=collection.length

// The source style byte repeats frequently. Hash the parcel position as
// well so adjacent flats rarely share a scheme and revisits are stable.
export function homeSeed(b:Pick<Building,'x'|'z'|'seed'>,floor:number){
  return Math.imul(Math.round(b.x*32),73856093)^Math.imul(Math.round(b.z*32),19349663)^
    Math.imul(b.seed,83492791)^Math.imul(floor,4609913)
}

export function homeStyle(seed:number){
  const pick=(salt:number,count:number)=>styleAt(seed^Math.imul(salt,0x9e3779b1),count)
  const palette=pick(1,styleCount)
  const [name,field,colour,cupboard,couch,pillow,drape,edge]=collection[palette]
  const timber=pick(2,2)?walnut:oak
  const material=pick(3,7)
  const floor=[oak,oak,swatch(5,2.794,0xf6f4f4),travertine,carrara,tile(0xc6c0b7,.924),swatch(4,2.364,0xc8c1b7)][material]
  return {
    name,palette,seed,pick,field:paint(field),colour:paint(colour),cupboard:paint(cupboard),
    timber,floor,couch:cloth(couch),accent:cloth(pillow),drape:swatch(11,0,drape),
    edge:metal(edge,.513),rug:pick(4,4),art:12+pick(5,4),
    top:pick(6,3)?carrara:travertine,feature:pick(7,4),sofa:pick(8,4),
    side:pick(9,2)?1:-1,task:pick(10,3),
  }
}
export type Style=ReturnType<typeof homeStyle>
