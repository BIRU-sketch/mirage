import {Fabric,metal,stone,paint,light,brass,iron,timber,ivory,screen,rectangle,rounded,TAU,type Surface} from './fabric.ts'
import {seatingRails} from './audience.ts'
import {stallsAt,stallsStep,upperStep,boxStart,seatPitch,galleryPitch} from '../auditorium.ts'
import {foyer} from './foyer.ts'
import {stage} from './playhouse.ts'
import {rail,dark,bronze,soft,spot} from './offices.ts'
import {stairs} from './stairs.ts'
import {walnut,decor,parquet,cushion} from './furnishings.ts'
import {mahogany,barrier} from './exhibition.ts'
import type {Venue} from '../venues.ts'

const stonework=stone(0xb6a997,.424),bay=stone(0x988674),plaster=stone(0xe8d8bb)
const cord=paint(0x632327),carpet=paint(0x87382c)
const cove=light(0xffedba,2.854,1.291),trim=metal(0x715940,.414)

function tiers(m:Fabric){
  m.box(0,.114,-11.168,28.997,1.255,3.91,dark)
  for(let j=0;j<30;j++){
    const z=stallsAt(j),y=stallsStep(j),stretch=j===15?1.22:0
    m.box(0,y-.342,z+stretch*.5,29.002,.342,seatPitch+.009+stretch,dark)
    for(const x of [-5.72,5.72,-12.661,12.661]){
      const width=Math.abs(x)>11?2.451:1.481
      m.box(x,y-.03,z+stretch*.5,width,.037,seatPitch+.008+stretch,carpet)
      if(j%2===0)m.box(x+Math.sign(x)*.612,y+.014,z-.413,.057,.028,.126,soft)
    }
  }
  // Balcony sightline and stair aisles. The two sides leave a central box.
  for(const s of [-1,1]){
    const x=s*8.361
    m.box(x,7.981,19.417,12.241,.594,13.736,stonework,0,true)
    for(let i=0;i<9;i++){
      const y=upperStep(i),z=boxStart+i*galleryPitch
      m.box(x,8.164,z,12.131,y-8.164,galleryPitch+.005,cord)
      for(const u of [2.664,13.207]){
        const w=u<3?.754:1.543
        m.box(s*u,y-.089,z,w,.121,galleryPitch,carpet)
        m.box(s*u,y+.012,z+.406,w,.159,.33,stonework)
        m.box(s*u,y+.16,z+.253,w,.034,.034,cove)
      }
    }
    m.box(x,8.21,24.291,12.256,3.011,4.227,stonework)
    m.box(x,7.931,12.583,12.267,1.573,.349,bay,0,true)
    m.box(x,9.493,12.535,12.305,.098,.444,mahogany)
    for(let j=0;j<4;j++)m.box(x,8.167+.32*j,12.382,12.183,.022,.067,trim)
    for(const z of [14.019,19.929,24.111]){
      m.box(s*12.836,2.374,z,.662,5.653,.648,stonework)
      m.box(s*12.836,7.763,z,.751,.227,.715,bronze)
      m.box(s*8.016,7.846,z,5.653,.064,.166,soft,0,true)
    }
  }
}

function boxes(m:Fabric){
  // Preserved central box. Framed opening on the long axis of the hall.
  // The front cantilevers over the rear stalls, leaving the aisle open.
  m.box(0,5.917,24.791,4.432,.246,2.437,walnut,0,true)
  m.box(0,6.002,19.424,4.685,1.702,13.225,mahogany,0,true)
  for(const s of [-1,1]){
    m.box(s*2.226,6.81,18.508,.257,7.521,11.461,walnut)
    m.box(s*2.111,6.773,12.759,.772,7.617,.348,mahogany)
    m.box(s*1.841,7.064,12.45,.071,7.132,.379,brass)
    m.box(s*2.445,7.059,12.851,.171,7.39,.064,trim)
    m.box(s*1.232,7.748,14.016,.812,1.24,.817,cord)
    m.box(s*1.231,8.831,14.066,.84,.629,.337,walnut)
  }
  m.box(0,7.685,12.923,3.921,.794,.36,cord)
  m.box(0,8.422,12.932,3.962,.139,.46,bronze)
  m.box(0,13.243,12.844,4.883,1.328,.429,mahogany,0,true)
  m.box(0,13.211,12.583,4.87,.096,.119,bronze)
  m.box(0,7.684,15.926,4.286,6.14,.187,cord)
  m.sign(0,13.457,12.608,3.129,.771,screen(150,.093),Math.PI)
  // Decorative chair separate from the public seating inventory.
  m.box(0,7.701,14.316,1.224,.558,1.067,mahogany)
  cushion(m,0,8.247,14.268,1.18,.123,.923,cord)
  m.box(0,8.272,14.83,1.14,1.342,.133,walnut)
  m.sign(0,8.342,14.757,.992,1.113,decor(15),Math.PI)
  for(let i=-2;i<=2;i++)m.box(i*.165,9.572,14.79,.106,.19-.04*Math.abs(i),.208,brass)
}

function flanks(m:Fabric){
  for(const s of [-1,1]){
    const x=s*12.763
    m.box(x,5.228,11.732,3.314,.495,29.093,stonework,0,true)
    m.box(s*11.127,5.022,11.789,.284,1.528,29.071,bay,0,true)
    for(let j=0;j<3;j++)m.box(s*10.971,5.159+j*.386,11.823,.059,.029,29.073,trim)
    rail(m,s*11.121,-2.624,s*11.121,25.313,6.281,.729)
    for(let i=0;i<4;i++){
      const z=i*3.494-2.671
      m.box(x,5.051,z,3.274,5.483,.249,stonework)
      m.box(s*11.061,6.558,z,.137,3.948,.151,mahogany)
      for(let j=0;j<4;j++)m.box(s*14.229,7.283,z+.495+j*.768,.104,3.04,.721,walnut)
    }
    // Upper escape corridor and balcony access.
    m.box(s*12.832,10.334,4.983,3.299,.551,15.369,bay,0,true)
    for(let i=0;i<20;i++){
      const z=23.921-i*1.924
      m.box(s*14.278,1.043,z,.272,14.723,1.86,stonework)
      m.box(s*14.171,11.33,z,.184,3.591,1.838,bay)
      m.box(s*14.029,12.479,z,.251,.764,.746,bronze)
      m.rod([s*13.886,12.879,z],[s*13.767,12.879,z],.709,i%2?soft:bronze,12,.702,true)
      if(i<12)m.box(s*14.037,3.531,z,.128,1.928,1.135,decor(15,1.42))
    }
    for(let j=0;j<7;j++)m.box(s*13.972,10.875+.549*j,5.929,.106,.071,39.719,plaster)
    m.box(s*12.678,15.447,5.947,3.474,.289,42.415,cove,0,true)
    m.box(s*10.864,15.437,5.947,.188,.737,42.411,trim,0,true)
    m.box(s*13.902,6.922,-8.768,.819,2.955,4.971,walnut,0,true)
  }
}
export function mainHouse(m:Fabric,v:Venue){
  m.cap(v.perimeter,18.297,plaster,true)
  const walls=v.perimeter
  for(let i=0;i<3;i++){
    const j=[0,1,3][i]
    m.link([walls[(j+1)%4],walls[j]],0,[walls[(j+1)%4],walls[j]],18.337,bay,0,true,false)
  }
  m.box(0,15.041,6.531,21.441,2.983,39.328,stone(0xb8a086),0,true)
  for(let j=0;j<9;j++){
    const z=22.49-4.089*j
    m.box(0,14.943,z,21.427,.191,.215,walnut,0,true)
    for(const x of [-8.114,-4.126,0,4.126,8.114])spot(m,x,14.963,z,.118)
  }
  tiers(m)
  boxes(m)
  flanks(m)
  stage(m)
  foyer(m,v)
  seatingRails(m,v.seating!)
}
