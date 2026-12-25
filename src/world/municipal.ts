import {SiteFrame} from './siteFrame.ts'
import {rectangle,type XZ} from './mesh.ts'
import {row,type Auditorium,type SeatRow} from './auditorium.ts'
import {smooth,type Relief} from './geo.ts'
import type {Venue,Entry} from './venues.ts'

/** Flight routes share these transforms with both skins of the facade.
 * Refine the centreline and the back wings against OSM way 40162501.
 * Local Z points down the public steps toward the historic district. */
export const mairie=new SiteFrame(-1000.04,-6086.126,-4.85)
export const courtY=267.2
export const cityFloors=[0,4.614,9.234,13.735,18.345]
export const middle=[0,...cityFloors.slice(2)]
export const citySpan=23.85,cityEntrance=16.24
export const porticoHeight=4.31
export const centralBody=rectangle(0,.12,citySpan*2,32.24,0)
export const topFloor=rectangle(0,-4.641,citySpan*2,22.718,0)
export const playhouse=new SiteFrame(...mairie.at(0,-16),mairie.angle+180)

export const theatreGap=8.047
const doubleDoors={w:2.462,h:3.132,d:2.089}
const corePass={w:2.551,h:3.309,d:1.927}
export function civicHall():Venue{
  return {key:'municipal',site:'City Hall',title:'Addis Ababa City Hall',frame:mairie,
    levels:middle,base:courtY,radius:30.661,ceiling:23.071,perimeter:centralBody,
    footprint:{3:topFloor},entryGlazing:true,
    entries:[
      ...[-10.914,-3.638,3.638,10.914].map(x=>({x,z:cityEntrance,w:3.154,h:3.487,d:2.507})),
      ...[-1,1].flatMap(s=>[
        {x:theatreGap*s,z:-16,a:Math.PI,...doubleDoors},
        ...[-8.763,11.772].map(z=>({x:citySpan*s,z,a:-s*Math.PI/2,...corePass})),
      ]),
    ],
    stair:{x:-17.023,z:-2.831,w:2.582,d:15.967},
    car:{x:17.164,z:-6.132,w:3.124,d:3.009,h:2.382}}
}

export const east=new SiteFrame(36.66,32.25,-21.65)
export const splay=(s:number)=>new SiteFrame(...mairie.at(s*east.x,east.z),mairie.angle+s*east.angle)
export function wingPlan(s:number):XZ[]{
  const local:XZ[]=[[citySpan,-16],[39.002,-22.278],[44.178,-9.781],[25.813,-1.418],
    [28.139,5.556],[31.9065,4.01165],[52.56693,56.06112],[41.41347,60.48835],[citySpan,cityEntrance]]
  const line=local.map(([x,z]):XZ=>[east.u(x,z)*s,east.v(x,z)])
  return s>0?line:line.reverse()
}
export function civicWing(s:number):Venue{
  const entries:Entry[]=[-8.763,11.772].map(z=>({x:east.u(citySpan,z)*s,z:east.v(citySpan,z),shared:true,a:s*(90-east.angle)*Math.PI/180,...corePass}))
  entries.push({x:0,z:28,w:3.251,h:3.322,d:1.937})
  return {key:s<0?'civic-library':'civic-studio',site:'City Hall',title:s<0?'Municipal Library':'City Design Studio',
    frame:splay(s),levels:cityFloors,perimeter:wingPlan(s),base:courtY,ceiling:22.081,radius:57.872,
    entryGlazing:true,entries,atrium:{first:1,ring:rectangle(0,3.352,3.661,15.376,0)},
    stair:{x:s*3.491,z:-14.183,w:1.912,d:8.116},
    car:{x:s*3.731,z:-7.387,w:2.693,d:2.673,a:Math.PI*s/2,h:2.358}}
}

/** A wedge in plan, with the narrow end at the stage. The 850 places
 * include the suspended balcony. Seat pitch and aisles are inferred. */
export function fanWidth(z:number){return 10.137+z*.209}
export const fanDepth=41.019
export const rearArc=(j:number):XZ=>{
  const u=j/30*2-1
  return [u*fanWidth(fanDepth),fanDepth+3.021*(1-u*u)]
}
export const stagePlan:XZ[]=[[-fanWidth(0),0],[fanWidth(0),0],
  ...Array.from({length:31},(_,i)=>rearArc(30-i))]
export const circleDeck=8.364
export function seatLine(upper:boolean,j:number){
  const z=upper?28.784+j*1.014:11.976+j*.978+(j>=10?1.067:0)
  const y=upper?circleDeck-(7-j)*.323:.087+.114*j
  const n=upper?(j===0?17:18):j<6?12:j<11?13:j<16?14:15
  return {z,y,n}
}
export const countLines=(upper:boolean)=>upper?8:21
export const cityPitch=.593
export function blueSeats():Auditorium{
  const rows:SeatRow[]=[]
  for(const upper of [false,true])for(let i=0;i<countLines(upper);i++){
    const {n,y,z}=seatLine(upper,i)
    for(const s of [-1,1]){
      rows.push(row(s*(.771+cityPitch*3.5),y,z,7,cityPitch))
      rows.push(row(s*(1.799+(n+7)*.5*cityPitch),y,z,n-7,cityPitch))
    }
  }
  return {rows,hue:0x344361,style:'velvet'}
}
export function cityTheatre():Venue{
  return {key:'mazegaja',site:'City Hall',title:'City Hall Theatre',frame:playhouse,base:courtY,radius:48.687,
    levels:[0,circleDeck],perimeter:stagePlan,ceiling:15.714,enclosed:true,hall:true,entryGlazing:true,
    entries:[...[-1,1].map(s=>({x:theatreGap*s,z:0,a:Math.PI,shared:true,...doubleDoors})),
      {x:0,z:44.04,w:3.711,h:2.978,d:2.823}],
    stair:{x:-13.934,z:33.784,w:1.991,d:12.872},
    car:{x:14.307,z:35.196,w:2.752,d:2.811,h:2.356},
    seating:blueSeats()}
}

export function cityLot(x:number,z:number){
  if(x< -1066||x> -928||z< -6158||z> -5990)return false
  const u=mairie.u(x,z),w=mairie.v(x,z)
  return Math.abs(u)<(w< -25?23:w<1?47:w<68?36+w*.392:39)&&w> -64&&w<88
}

/** A small northern cut into the hill keeps the rising road outside
 * the loading apron and both returns, clear of the occupied floors. */
export function gradeMunicipality(terrain:Relief){
  for(let x=-1088;x<=-928;x+=32)for(let z=-6176;z<=-6048;z+=32){
    const i=(z/32+768)*1537+x/32+768
    const u=mairie.u(x,z),w=mairie.v(x,z)
    const d=Math.min(Math.max(Math.abs(u)-48,Math.abs(w+11)-19),
      Math.max(Math.abs(u)-24,Math.abs(w+42)-24))
    const target=courtY-.753
    if(terrain.samples[i]>target)terrain.samples[i]+=(target-terrain.samples[i])*(1-smooth(7,35,d))
  }
}
