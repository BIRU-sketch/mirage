import {Fabric,TAU,paint,metal,light,screen,stone,silver,tile,timber,type Surface} from './fabric.ts'
import {crystal} from './exhibition.ts'
import {floorFinish,hangingSign,levelNumber,spot,soft,dark,task} from './offices.ts'
import {floorPlate,type Venue} from '../venues.ts'
import {scienceArts} from './scienceArts.ts'
import {workshops} from './scienceWorkshop.ts'
import {experiments} from './experiments.ts'
import {lantern} from './lantern.ts'
import {carve} from './openings.ts'
import {arc,pol,radial} from './radial.ts'
import {decor} from './furnishings.ts'
import {rotundaZ} from '../sciencePark.ts'
import {courtRadius,hallRadius,crownRadius} from '../observatory.ts'
import {planter} from './planting.ts'

const graphite=metal(0x333841,.32),quartz=stone(0xfcfaf3),tread=tile(0xddd3c4,1.34)
const basalt=tile(0x766a61,.828),brass=metal(0xc49467,.48)
const glow=light(0xf9f1e2,1.739,.807)
const pi=Math.PI

function glazing(m:Fabric,v:Venue,i:number,h:number){
  // The city-facing skin is one-sided. The transparent reverse skin
  // provides a full view out of the gallery towards the amphitheatre.
  const k=m.indices.length
  m.walls(floorPlate(v,i).slice().reverse(),0,h,crystal)
  if(i<2)m.walls(v.court!.ring,0,h,crystal)
  for(const [radius,n,z] of (i<2?[[courtRadius,80,0],[hallRadius,96,0]]:[[crownRadius,64,rotundaZ]])){
    m.ring(0,.018,z,radius+.076,.184,.166,n,graphite,silver)
    m.ring(0,h-.312,z,radius+.092,.217,.314,n,silver)
    m.ring(0,3.42,z,radius+.068,.141,.122,n,graphite,silver)
    for(let j=0;j<n;j++){
      const a=TAU*j/n
      const [x,b]=radial(radius,a)
      m.box(x,0,b+z,.103,h,.172,graphite,-a)
      if(i!==2&&j%4===2){
        const [x,b]=radial(radius+(radius===courtRadius?.687:-.691),a)
        m.cylinder(x,.014,b,.291,h,12,graphite)
        m.cylinder(x,.011,b,.327,.227,12,silver)
        m.cylinder(x,h-.347,b,.312,.086,12,glow)
      }
    }
  }
  for(const door of v.entries){
    if((door.y??0)!==v.levels[i])continue
    carve(m,{x:door.x,y:-.09,z:door.z,w:door.w,d:door.d+.638,h:door.h+.089,a:door.a??0},k)
  }
}

function perimeter(m:Fabric,i:number,h:number){
  // Three continuous promenades. Light reveals and contrasting stone
  // bands are interrupted only by the main lobby.
  for(const [r,w] of [[35.321,.179],[38.115,.14],[47.55,.351],[51.697,.351],[61.119,.14],[63.972,.179]]){
    const a=Math.abs(r-50)<4?.298:.236
    arc(m,.018,.011,r,w,a,TAU-a,basalt,111,brass)
  }
  for(const r of [36.274,49.523,62.298]){
    const a=r===49.523?.286:.202
    arc(m,h-.092,.094,r,.24,a,TAU-a,graphite,96,graphite,true)
    arc(m,h-.113,.068,r,.13,a,TAU-a,glow,96,glow,true)
    const n=Math.round(r*1.47)
    for(let j=0;j<n;j++){
      const q=(TAU-a*2)*(j+.5)/n+a
      const [x,z]=radial(r+(j%2===1?1.256:-1.256),q)
      spot(m,x,h,z,.099)
    }
  }
  for(const a of [.319,.91,1.477,2.061,2.638,pi-.101,pi+.101,3.697,4.31,4.944,5.553,5.966]){
    for(const r of [38.746,60.275]){
      const [x,z]=radial(r,a)
      m.cylinder(x,0,z,.358,h,12,graphite)
      m.cylinder(x,.019,z,.41,.213,12,silver)
      m.cylinder(x,h-.443,z,.394,.102,12,task)
      m.cylinder(x,h-.362,z,.413,.372,12,dark)
    }
  }
}

export function scienceGallery(m:Fabric,v:Venue,i:number){
  const h=floorFinish(m,v,i,i===0?decor(13,2.661,0xffead7):tread,i===2?dark:stone(0xf4f2ee,1.107))
  glazing(m,v,i,h)
  lantern(m,i,h)
  if(i!==2)perimeter(m,i,h)
  if(i===0)experiments(m,h)
  if(i===1){scienceArts(m,h);workshops(m,h)}
  const car=v.car!
  levelNumber(m,car.x,2.801,car.z+car.d/2+.181,i,0,1.372)
  if(i===2){
    hangingSign(m,0,3.02,rotundaZ-13.622,h,3.87,222)
  }
}
