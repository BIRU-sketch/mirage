import {radialRows,type Auditorium} from './auditorium.ts'
import {SiteFrame} from './siteFrame.ts'
import {smooth,type Relief} from './geo.ts'
import type {XZ} from './mesh.ts'
import type {Venue} from './venues.ts'

/** Adwa Victory Memorial. Use the skylight as a fixed point on the
 * hill and the narrow edge of the fan roof for the assembly alignment.
 * The row of fin walls follows the curve of the public colonnade. */
export const crest=new SiteFrame(-829.767,-6086.537,0)
export const crestLevel=265.842,upperWalk=4.688
export const drumPlan:XZ[]=[[-11.055,-24.26],[10.884,-24.26],[26.227,12.703],[17.048,20.099],
  [8.171,24.187],[-8.171,24.187],[-16.914,21.543],[-25.418,17.374]]
export const stairStart=.734,stairEnd=1.989
export const stairInside=9.645,stairOutside=12.682
export const vista='/art/procession.webp'
export function daybreak():Venue{
  return {key:'negari',site:'Adwa Victory Memorial',title:'Adwa · Hall of the Drum',
    frame:crest,base:crestLevel,levels:[0,upperWalk],perimeter:drumPlan,
    ceiling:13.336,hall:true,radius:33.421,artwork:vista,entryGlazing:true,enclosed:true,
    entries:[
      ...[-3.019,3.019].map(x=>({x,z:24.187,w:3.414,h:3.468,d:3.058})),
      {x:0,z:-24.26,a:Math.PI,w:3.715,h:3.203,d:3.067},
    ],
    car:{x:8.994,z:-14.125,w:2.783,d:2.817,h:2.381}}
}
export function gradeVictory(t:Relief){
  for(let z=-6144;z<=-6048;z+=32)for(let x=-896;x<=-768;x+=32){
    const i=(z/32+768)*1537+x/32+768
    const cut=Math.max(Math.abs(x+830)-30,Math.abs(z+6089)-27)
    const top=crestLevel-.894
    if(t.samples[i]>top)t.samples[i]+=(top-t.samples[i])*(1-smooth(3,33,cut))
  }
}

export const panFrame=new SiteFrame(-828.818,-6039.626,.215)
export const panY=260.72,focus=-24.375,panLanding=9.535
export const fanHalfAngle=.475,backRadius=81.311
export const fanPoint=(r:number,a:number):XZ=>[r*Math.sin(a),focus+r*Math.cos(a)]
export const widthAt=(z:number)=>(z-focus)*Math.tan(fanHalfAngle)
export const fanBack=(n=42)=>Array.from({length:n+1},(_,j)=>fanPoint(backRadius,fanHalfAngle*(1-2*j/n)))
export const fanPlan:XZ[]=[[-widthAt(0),0],[widthAt(0),0],...fanBack()]

export const sectors=[
  {n:1514,rows:28,angle:.38,first:36.496,pitch:.953,rise:.102},
  {n:700,rows:10,angle:.367,first:59.11,pitch:1.032,rise:.349},
]
export function distanceOf(i:number,j:number){
  const t=sectors[i]
  return t.first+j*t.pitch+(i===0&&j>=14?1.29:0)
}
export function ascent(i:number,j:number){
  return i===0?.09+j*.102:panLanding+(j-9)*.349
}
/** The venue's service catalogue specifies 2,214 fixed seats. The
 * split between floor and balcony is inferred from event photography. */
export function panAfricanSeats():Auditorium{
  const rows=radialRows(sectors,{groups:4,gap:[1.274,1.244],radius:distanceOf,elevation:ascent,origin:focus})
  return {rows,hue:0x634339,style:'pan'}
}
export function panAfrican():Venue{
  return {key:'pan-african',site:'Adwa Victory Memorial',title:'Pan-African Hall',
    frame:panFrame,base:panY,levels:[0,panLanding],perimeter:fanPlan,ceiling:15.329,
    hall:true,enclosed:true,entryGlazing:true,radius:64.727,artwork:vista,
    entries:[...[-1,1].map(s=>({x:10.037*s,z:0,w:2.287,h:3.063,d:2.001,a:Math.PI})),
      ...[-.145,0,.145].map(a=>{const [x,z]=fanPoint(backRadius,a);return {x,z,w:3.386,h:3.553,d:3.752,a:-a}})],
    stair:{x:-26.188,z:39.121,d:13.659,w:2.258},
    car:{x:27.483,z:42.786,w:2.921,d:2.812,h:2.358},
    seating:panAfricanSeats()}
}
