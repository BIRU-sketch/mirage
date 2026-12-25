import {Fabric,metal,stone,light,ivory,silver,paint,screen,tile,rectangle,type Vec} from './fabric.ts'
import {glazing,balcony} from './terminalGlass.ts'
import {seatingRails} from './audience.ts'
import {floorFinish,hangingSign,counter,soft} from './offices.ts'
import {parlourPlant,walnut} from './furnishings.ts'
import {registration,panelGroup} from './checkIn.ts'
import {arrivals} from './arrivals.ts'
import {jetways,gateDesk} from '../terminalPlan.ts'
import {cafePair,coffeeBar} from './cafe.ts'
import type {Venue} from '../venues.ts'

const pi=Math.PI,stove=metal(0xe2e3df,.175),pearl=light(0xfff8e9,2.086,.838)
const black=tile(0x252828,.612),green=paint(0x0d6650),blue=paint(0x134e83)
const rim=metal(0x858984,.336),ceiling=stone(0xdfdfd8)
const runway=light(0xe6f1fb,1.151,.883)
/** Open two-way space frame with a suspended row of bell lights. */
function lattice(m:Fabric,top:number){
  const y=top-2.926,h=top-.349
  for(let j=-12;j<=12;j++){
    const x=j*7.918
    m.rod([x,y,-59.794],[x,y,59.794],.217,stove)
    m.rod([x,h,-59.794],[x,h,59.794],.231,rim)
    if(j%3===0){
      m.box(x,top-.198,0,2.069,.15,119.273,runway,0,true)
      for(const s of [-1,1])m.box(x+s*1.064,top-.253,0,.127,.164,119.511,stove)
    }
    for(let k=-7;k<=7;k++){
      const z=k*7.877
      if(k<7&&j<12){
        const head:Vec=[x+3.959,h,z+3.939]
        for(const u of [x,x+7.918])for(const v of [z,z+7.877])m.rod([u,y,v],head,.186,stove)
      }
      if(j%2===0&&k%2===0){
        m.cylinder(x,y-1.536,z,.052,1.573,5,rim)
        m.lathe(x,z,[[.565,y-1.961],[.529,y-1.773],[.247,y-1.471],[.193,y-1.423]],7,stove)
        m.cylinder(x,y-1.983,z,.549,.052,7,pearl)
        m.cap(rectangle(x,z,.756,.762,0),y-1.994,pearl,true)
      }
    }
  }
  for(let k=-7;k<=7;k++){
    const z=k*7.877
    m.rod([-95.633,y,z],[95.633,y,z],.226,stove)
    m.rod([-95.633,h,z+3.939],[95.633,h,z+3.939],.23,stove)
  }
  for(let j=-4;j<=4;j++)for(const z of [-49.087,-12.721,26.916,53.617]){
    const x=j*19.2
    // Keep the broad central arrival and transfer aisles open.
    if(Math.abs(x)<2||z>50&&j===2)continue
    m.cylinder(x,.02,z,.661,y-.41,12,stove)
    m.cylinder(x,.027,z,.69,.76,12,rim)
    m.cylinder(x,.721,z,.726,.069,12,silver)
    for(const a of [-1,1])for(const b of [-1,1]){
      m.rod([x,y-4.096,z],[x+4.317*a,y,z+4.331*b],.441,stove,6,.249)
    }
    m.cylinder(x,y-3.954,z,.728,.582,10,stove)
    if(z>-2){
      m.cylinder(x,.846,z,.674,5.626,12,green)
      m.sign(x,3.434,z-.684,1.246,.415,screen(165,.467),pi)
    }
  }
}
function concessions(m:Fabric,s:number){
  const k=m.data.length
  m.box(0,0,-.206,16.442,6.367,.398,ivory)
  m.box(0,4.122,1.551,16.542,.191,3.831,walnut,0,true)
  m.box(0,4.284,3.314,16.539,1.627,.181,walnut,0,true)
  m.box(0,4.048,3.223,16.329,.073,.121,soft,0,true)
  m.sign(0,4.49,3.414,4.417,1.242,screen(173,.611))
  coffeeBar(m,0,0,.031)
  for(const u of [-6.434,-3.342,.026,3.374,6.513])for(const z of [6.315,10.07]){
    cafePair(m,u,.029,z,pi/2,Math.abs(u)<1?2:1)
  }
  for(const u of [-7.821,7.821,-4.534,4.534]){
    m.box(u,.029,3.236,.377,4.087,.45,walnut)
    parlourPlant(m,u,.052,3.936,.314)
  }
  m.place(s*95.028,.02,4.24,s*pi/2,1,k)
}
function gates(m:Fabric,site:Venue){
  seatingRails(m,site.seating!)
  for(const [j,u] of jetways.entries()){
    const desk=gateDesk(j)
    counter(m,desk,.031,53.562,4.997,pi,blue,ivory)
    hangingSign(m,desk,3.722,53.326,14.969,4.723,51+j,pi)
    m.box(u,0,59.383,5.745,3.956,.886,stove)
    m.box(u,.061,58.883,4.916,3.219,.187,rim)
    for(const side of [-1,1]){
      m.box(u+side*1.191,.077,58.763,2.328,3.152,.17,metal(0x416478,.433))
      m.box(u+side*.227,.711,58.655,.055,1.502,.129,silver)
      m.box(u+side*2.496,.136,58.682,.047,3.178,.082,runway)
    }
    m.sign(u,3.363,58.906,2.331,.538,screen(51+j,.676),pi)
  }
  for(const s of [-1,1]){
    for(const u of [21.969,61.393]){
      panelGroup(m,s*u,3.315,30.204,4.444,pi)
      panelGroup(m,s*u,3.315,30.487,4.444,0)
      for(const i of [-1,1])m.box(s*u+i*1.936,0,30.351,.181,8.634,.227,silver)
    }
    concessions(m,s)
    for(const x of [27.817,52.718,75.234]){
      counter(m,x*s,.038,1.237,7.103,pi,stove,green)
      hangingSign(m,x*s,3.818,.213,14.977,4.649,171,pi)
    }
    for(const x of [15,42.44,71.28]){
      parlourPlant(m,x*s,.033,24.618,.426)
      parlourPlant(m,x*s,.033,31.356,.487)
      hangingSign(m,x*s,5.707,20.418,14.832,5.727,168,pi)
    }
    hangingSign(m,s*10.401,5.381,-49.314,14.886,5.274,160,pi)
    hangingSign(m,s*49.937,5.476,-49.314,14.886,5.661,160,pi)
    hangingSign(m,s*14.645,4.726,-7.156,14.835,4.183,166)
  }
}
function concourse(m:Fabric,site:Venue,top:number){
  lattice(m,top)
  for(const x of [-89.263,-43.942,-26.12,26.12,43.942,89.263]){
    m.box(x,.021,0,.513,.008,119.476,black)
    m.box(x+.543,.021,0,.124,.008,119.476,black)
  }
  for(const z of [-53.972,-33.858,-6.192,29.637,50.284]){
    m.box(0,.021,z,191.238,.009,.57,black)
    m.box(0,.021,z+.531,191.238,.009,.094,black)
  }
  balcony(m)
  registration(m)
  gates(m,site)
}
export function terminalInterior(m:Fabric,site:Venue,i:number){
  const top=floorFinish(m,site,i,tile(0xddd9cb,.77),ceiling)
  glazing(m,site,i,top)
  if(i)concourse(m,site,top)
  else arrivals(m)
}
