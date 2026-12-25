import {SiteFrame} from './siteFrame.ts'
import {circle} from './mesh.ts'
import type {Venue} from './venues.ts'

export const giorgis=new SiteFrame(-952,-6282,0)
export const giorgisY=280.303
export const octagon=(r:number)=>circle(0,0,r,r,8,0,Math.PI/8)
export const apothem=17*Math.cos(Math.PI/8)
export function stGeorge():Venue{
  return {key:'giorgis',site:'Giorgis',title:'St George Cathedral',frame:giorgis,
    base:giorgisY,levels:[0],ceiling:10.737,perimeter:octagon(17),radius:17.23,
    enclosed:true,entryGlazing:true,artwork:'/art/giorgis.webp',
    entries:[0,Math.PI*.5,Math.PI].map(a=>({a,x:-apothem*Math.sin(a),z:apothem*Math.cos(a),w:2.199,h:4.854,d:2.103,shared:true}))}
}
