/** National Palace (Jubilee Palace), south of the Arat Kilo compound.
 * Centreline and angle follow OSM way 120776245. Local +Z looks down
 * the garden axis to the east. Local +X runs north along the facade. */
import {smooth,radians,type Relief} from './geo.ts'
import type {XZ} from './mesh.ts'

export const court=[41,-4040,-84.73] as const
const c=Math.cos(court[2]*radians),s=Math.sin(court[2]*radians)
export const plinth=164.36
export function onSite(u:number,v:number):XZ{
  return [court[0]+c*u-s*v,court[1]+s*u+c*v]
}
export function palaceGround(terrain:Relief,u:number,v:number){
  return terrain.at(...onSite(u,v))-plinth
}
export function clearPalace(x:number,z:number){
  if(x< -105||x>278||z< -4164||z> -3914)return false
  const u=(x-court[0])*c+(z-court[1])*s
  const v=(z-court[1])*c-(x-court[0])*s
  return u> -102&&u<84&&v> -35&&v<18||
    u> -74&&u<72&&v>=18&&v<37||
    Math.abs(u-axis)<21.6&&v>=37&&v<183||
    Math.abs(u-axis)<5.02&&v>=183&&v<206||
    Math.abs(u-28)<12.8&&v>34&&v<83||
    u> -6&&u<70&&v> -59&&v<= -35||
    u>19&&u<65&&v> -66&&v<= -59
}

export const axis=-25.74
export const pools=[
  {u:axis,v:106.4,w:8.94,d:5.17,y:163.291,heads:[0]},
  {u:axis,v:147.35,w:5.83,d:44.9,y:164.043,heads:[-14,0,14]},
]

/** The DEM smooths the drop at the west retaining walls across both
 * entrances. Restore the level forecourt then blend out into the park
 * well before reaching Menelik II Avenue. Apply before worker startup. */
export function gradePalace(terrain:Relief){
  for(let z=-4160;z<=-3904;z+=32)for(let x=-32;x<=288;x+=32){
    const i=(z/32+768)*1537+x/32+768
    const u=(x-court[0])*c+(z-court[1])*s
    const v=(z-court[1])*c-(x-court[0])*s
    const drive=(1-smooth(52,108,Math.abs(u)))*smooth(-31,9,v)*(1-smooth(39,96,v))
    const lawn=(1-smooth(17,60,Math.abs(u-axis)))*smooth(30,94,v)*(1-smooth(166,231,v))
    const base=terrain.samples[i]
    const entry=base+(162.873+.0042*u-base)*drive
    terrain.samples[i]=entry+(162.851+smooth(108,165,v)*.595-entry)*lawn
  }
}

/** Timed public garden visits in the fictional city. Each itinerary is
 * either a walking circuit or a through path ending at an entrance. The
 * narrow west edges stay clear of the lamps and fountain coping. */
export const palaceWalks=([
  [[axis,24],[axis,79],[axis,98],[axis+8,102],[axis+18.1,106],[axis+18.1,173.5],
    [axis,175],[axis-18.1,173.5],[axis-18.1,106],[axis-9,102],[axis,98],[axis,25]],
  [[axis-15,112],[axis-4.6,112],[axis-4.6,173.91],[axis+4.6,173.91],
    [axis+4.6,112],[axis+15,112],[axis+16.96,106],[axis+7,102],[axis-7,102],[axis-16.96,106],[axis-15,112]],
  [[-68,25.94],[-4,25.94],[58,25.94],[58,27.2],[-68,27.2]],
] as XZ[][]).map(path=>path.map(([u,v])=>onSite(u,v)))

export function publicVisit(hour:number){
  return hour>=7.67&&hour<18.34
}
export function gardenRise(x:number,z:number){
  const u=(x-court[0])*c+(z-court[1])*s-axis
  const v=(z-court[1])*c-(x-court[0])*s
  if(v<28.03)return .085
  if(v<36.23||v>79.51&&v<87)return .121
  if(Math.abs(u)>16.76&&v>97&&v<172)return .157
  if(v>171)return .203
  if(v>113.48&&Math.abs(u)<5.21)return .191
  return .16
}

/** Keep the inspection camera above the elevated courts, pavilion
 * plinth and water. The open air and buildings remain free flight. */
export function palaceFloor(x:number,z:number,terrain:Relief){
  if(x< -40||x>240||z< -4156||z> -3916)return -Infinity
  const u=(x-court[0])*c+(z-court[1])*s
  const v=(z-court[1])*c-(x-court[0])*s
  if(u> -5.1&&u<69.1&&v> -38.36&&v< -17.2)return plinth-3.073
  if(u>28.4&&u<58.3&&v>=-56.24&&v<= -38.36){
    return plinth-4.06-Math.floor((-v-38.36)/4.46)*.821
  }
  for(const p of pools)if(Math.abs(u-p.u)<p.w*.5+.44&&Math.abs(v-p.v)<p.d*.5+.44)return p.y+.09
  if((u-28)**2+(v-57)**2<8.72**2)return terrain.at(...onSite(28,57))+.557
  if(Math.abs(Math.abs(u)-25.74)<7&&v>=13.31&&v<24){
    if(v<19.9)return plinth+.273
    const start=plinth+.26
    const base=terrain.at(...onSite(Math.sign(u)*25.74,26))
    const treads=Math.ceil((start-base)/.193)
    return Math.max(base,start-(v-19.9)*(start-base)/(treads*.36))
  }
  return -Infinity
}
