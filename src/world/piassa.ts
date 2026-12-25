import {SiteFrame} from './siteFrame.ts'
import {rectangle} from './mesh.ts'
import type {Venue} from './venues.ts'

/** Way 50833548 covers the podium. The narrower office slab starts on
 * level two. Upper landings share a 3.3 m pitch up to the roof. */
export const aradaOffice=new SiteFrame(-830.59,-5835.25,4.97)
export const aradaY=252.106
export const officePlinth=rectangle(0,0,46,24.1,0)
export const archiveLevel=rectangle(0,0,32,17.1,0)
export const slabOutline=rectangle(0,0,24.4,13.6,0)
export const officeTop=301.9
export const officeShell=[officePlinth,archiveLevel,slabOutline]
export const officeYards=[aradaY,255.632,259,officeTop]
export function aradaTower():Venue{
  return {key:'arada',site:'Adwa Victory Memorial',title:'Arada Building',frame:aradaOffice,
    levels:[0,255.632-aradaY,...Array.from({length:13},(_,j)=>259+j*3.3-aradaY)],base:aradaY,ceiling:officeTop-aradaY,
    radius:27.044,artwork:'/art/voices.webp',entryGlazing:true,perimeter:officePlinth,
    footprint:Object.fromEntries(Array.from({length:14},(_,j)=>[j+1,j===0?archiveLevel:slabOutline])),
    entries:[-1,1].flatMap(s=>[-2.23,2.23].map(x=>({x,z:s*12.05,w:2.721,h:2.767,d:2.419,a:s===1?0:Math.PI}))),
    stair:{x:-9.214,z:-.414,w:1.981,d:7.824},car:{x:9.696,z:-3.386,w:2.741,d:2.748,h:2.318}}
}
