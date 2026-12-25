import {SiteFrame} from './siteFrame.ts'
import {clamp,degrees,smooth,type Relief} from './geo.ts'
import {circle,type XZ} from './mesh.ts'
import {sector,radial} from './design/radial.ts'
import {assemblySeating,ringLandings} from './summit.ts'
import type {Venue,Entry} from './venues.ts'

/** OSM 1409395227 is the newer conference centre on the eastern
 * round drive. The older office at 148082748 remains a separate site.
 * Local +X runs north along the low portico, +Z looks onto the plaza. */
export const congress=new SiteFrame(-1738.3,-2220.36,-96.08)
export const congressY=109.967
export const mandelaRise=1.019
export const rotundaR=30.397
export const lobbyFace=35.873
export const porticoY=6.65
export const officeAngle=1.343,officeArc=.318,centre=53.258
export const officeInner=42.997,officeOuter=63.519
export const baseAngle=officeAngle-officeArc
const half=Math.PI/2
export const headquarters=new SiteFrame(...congress.at(...radial(centre,officeAngle)),congress.angle-officeAngle*degrees)
export const stack=[0,...Array.from({length:19},(_,i)=>porticoY+4.816*i)]
export const auLift={x:11.477,z:-1.916,w:2.958,d:2.991,h:2.41}
export const auStair={x:-9.593,z:-1.092,w:2.453,d:9.162}
export function officeOutline(pad=0){
  return sector(officeInner-pad,officeOuter+pad,-officeArc-pad/centre,officeArc+pad/centre,24).map(([x,z]):XZ=>[x,z-centre])
}
export function enfilade(r=rotundaR,front=lobbyFace){
  const p:XZ[]=[[-71.13,0]]
  for(let j=0;j<=48;j++)p.push(radial(r,-half+Math.PI*j/48))
  for(let j=0;j<=12;j++)p.push(radial(officeInner,half-(half-baseAngle)*j/12))
  p.push(radial(officeOuter,baseAngle),[55.286,front],[-71.13,front])
  return p
}
export const crossing=.3153
export const chamberGates:Entry[]=[-1,1].map(s=>{
  const [x,z]=radial(rotundaR,s*crossing)
  return {x,z,y:0,a:-s*crossing,w:3.538,h:3.009,d:2.543}
})
const towerGap={w:3.821,h:3.788,d:2.084}
export function officeTower():Venue{
  const [x,z]=radial(centre,-officeArc)
  return {key:'union-tower',title:'AU Commission Tower',site:'AU',
    entryGlazing:true,artwork:'/art/voices.webp',frame:headquarters,base:congressY,levels:stack,ceiling:98.058,radius:25.61,
    perimeter:officeOutline(-.176),
    entries:[{x,z:z-centre,a:half+officeArc,...towerGap}],
    stair:auStair,car:auLift}
}
export function atriumHall():Venue{
  const [x,z]=radial(centre,baseAngle)
  return {key:'au-lobby',title:'AU Conference Centre',site:'AU Lobby',
    entryGlazing:true,artwork:'/art/voices.webp',frame:congress,base:congressY,levels:[0],ceiling:porticoY-.237,radius:81.38,
    perimeter:enfilade(),entries:[
      ...[-4.663,0,4.663].map(x=>({x,z:lobbyFace,w:3.276,h:3.579,d:2.319})),
      {x,z,a:-half-baseAngle,...towerGap},
      ...chamberGates.map(g=>({...g,a:g.a!+Math.PI,y:mandelaRise})),
      {...wingGate,a:Math.PI},
      {x:-71.132,z:16.494,a:half,w:4.193,h:3.176,d:2.174},
    ]}
}
export function mandelaHall():Venue{
  return {key:'mandela',title:'Nelson Mandela Hall',site:'AU hall',
    entryGlazing:true,artwork:'/art/voices.webp',frame:congress,base:congressY+mandelaRise,levels:ringLandings,ceiling:24.516,radius:31.838,
    perimeter:circle(0,0,30.282,30.282,96),entries:chamberGates,
    hall:true,enclosed:true,seating:assemblySeating(),
    stair:{x:-26.406,z:.317,w:2.057,d:13.889},
    car:{x:27.551,z:0,w:2.874,d:2.968,a:half,h:2.445}}
}

export const apron=congressY-.727
/** Flatten the occupied floor and the ceremonial walk. Give back the
 * natural grade on both sides of the ring drive and to the west. */
export function gradeCongress(terrain:Relief){
  for(let x=-1952;x<=-1536;x+=32)for(let z=-2432;z<=-2016;z+=32){
    const u=congress.u(x,z),v=congress.v(x,z)
    const d=Math.max(Math.abs(u)-81,Math.abs(v-16)-89,Math.hypot(u,v)-111)
    if(d>39)continue
    const i=(z/32+768)*1537+x/32+768
    const behind=clamp((-v-6)/83,0,1)
    const target=apron-.369-behind*4.815
    terrain.samples[i]+=(target-terrain.samples[i])*(1-smooth(-3,39,d))
  }
}
export function unionGround(x:number,z:number){
  if(Math.abs(x-congress.x)>140||Math.abs(z-congress.z)>140)return false
  const u=congress.u(x,z),v=congress.v(x,z)
  return Math.hypot(u,v)<99||u> -76&&u<68&&v>8&&v<112||u< -77&&u> -131&&v> -16&&v<46
}

export const wingStart=officeAngle+officeArc
export const wingEnd=Math.PI*1.5
export const wingSpan=(wingEnd-wingStart)/5
export const wingOuter=66.428
export const wingGate:Entry={x:-47.254,z:0,w:3.797,h:3.461,d:2.353}
export const wingDecks=[0,5.794,11.479]
export const wingRing=(pad=0)=>sector(32.594-pad,wingOuter+pad,wingStart,wingEnd,75)

export function meetingWing():Venue{
  return {key:'summit-wing',title:'AU Meeting Rooms',site:'AU Wing',
    entryGlazing:true,artwork:'/art/voices.webp',frame:congress,base:congressY,levels:wingDecks,ceiling:16.582,radius:67.39,
    perimeter:wingRing(-.124),entries:[wingGate,{x:0,z:-wingOuter,w:3.951,h:3.251,d:2.076,a:Math.PI}],
    stair:{x:-38.052,z:-9.248,w:2.492,d:10.619},
    car:{x:-34.642,z:-5.819,w:3.184,d:3.022,h:2.452}}
}

export const legacy=new SiteFrame(-1988,-2317,26.87)
export const archivesY=113.746
/** The older rain-screen building, way 148082748. The archive
 * exhibition and reading rooms imagine a future public use. */
export const legacyPlan:XZ[]=[
  [-27.13,28.32],[-27.21,12.67],[-.38,12.52],[1.27,-12.98],
  [-43.01,-14.08],[-42.64,-28.84],[34.73,-28.81],[35.27,-12.26],
  [42.92,-1.57],[42.98,9.61],[34.97,15.91],[34.59,28.44],
]
export function archiveHouse():Venue{
  return {key:'au-archives',title:'House of African Memory',site:'AU old',
    entryGlazing:true,artwork:'/art/voices.webp',frame:legacy,base:archivesY,levels:[0,4.924,9.185,13.446,17.707],ceiling:21.546,radius:53.82,
    perimeter:legacyPlan,entries:[{x:-42.808,z:-21.453,w:3.035,h:3.189,d:2.578,a:half},
      {x:9.72,z:28.393,w:4.327,h:3.364,d:2.389}],
    stair:{x:17.58,z:1.935,w:2.447,d:8.891},car:{x:12.997,z:4.197,w:2.944,d:3.142,h:2.471}}
}
