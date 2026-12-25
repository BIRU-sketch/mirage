import {Fabric,metal,stone,paint,light,screen,TAU,circle,brass,type Vec} from './fabric.ts'
import {domeRise,domeStep,domeRows,domeRowZ,domePitch,domeFloor,domeSeam,domeRadius} from '../observatory.ts'
import {stairs} from './stairs.ts'
import {seatingRails} from './audience.ts'
import {carve} from './openings.ts'
import {counter,rail,hangingSign,spot} from './offices.ts'
import {arc,pol,panorama} from './radial.ts'
import type {Venue} from '../venues.ts'

const graphite=metal(0x28303a,.28),cap=metal(0x666568,.33),coal=paint(0x110f18)
const navy=paint(0x202a40),wool=paint(0x353046),umber=stone(0x693e23)
const gold=light(0xffb772,1.376,.492),ice=light(0x86cdfc,1.171,.548)
const emergency=light(0x6dfbad,1.599,.48)
const pi=Math.PI,half=.5*pi

function constellations(m:Fabric){
  const r=domeFloor
  const k=m.indices.length
  m.walls(circle(0,0,r,r,96).reverse(),0,domeSeam+.057,graphite)
  for(let j=0;j<56;j++){
    const a=j*TAU/56,b=(j+1)*TAU/56
    arc(m,.096,domeSeam-.151,r-.102,.148,a+.002,b-.002,navy,3)
    for(let i=0;i<6;i++){
      const q=a+(i+.5)*(b-a)/6
      m.rod(pol(r-.225,q,.097),pol(r-.225,q,domeSeam-.133),.111,umber,4)
    }
    if(j%2===1){
      const q=.5*(a+b)
      const first=m.data.length
      m.box(0,5.164,0,.712,1.142,.51,coal,0,true)
      m.box(0,5.189,-.27,.581,1.058,.054,graphite)
      for(let i=0;i<2;i++)m.rod([0,5.483+i*.498,-.31],[0,5.483+i*.498,-.389],.407,coal,12,.406,true)
      m.place(15.351*Math.sin(q),0,15.351*Math.cos(q),-q,1,first)
    }
    if(j%4===0)m.rod(pol(15.599,b,.232),pol(15.599,b,4.564),.069,ice,5)
  }
  m.ring(0,domeSeam-.375,0,domeRadius+.207,1.411,.328,96,graphite)
  m.ring(0,domeSeam-.124,0,15.511,.433,.079,96,ice)
  m.ring(0,domeSeam-.536,0,15.616,.203,.066,96,cap)
  m.ring(0,domeSeam-.081,0,16.686,1.309,.102,96,navy)
  carve(m,{x:0,z:15.836,w:4.713,d:2.298,a:0,y:-.04,h:3.674},k)
  // Physical fabric behind the projection. Inward-facing sections
  // stop the drone from crossing the curved screen at any incidence.
  const start=m.indices.length
  m.dome(0,domeSeam,0,domeRadius+.073,domeRadius+.073,coal,76,24)
  for(let j=start;j<m.indices.length;j+=3){
    const q=m.indices[j+1];m.indices[j+1]=m.indices[j+2];m.indices[j+2]=q
  }
  for(const s of [-1,1]){
    const x=s*2.174
    m.box(x,0,15.756,.299,3.734,.673,graphite)
    m.box(x,.156,15.357,.087,3.167,.079,gold)
    m.box(x*1.794,4.553,14.517,.829,.288,.173,graphite,-.258*s)
    m.sign(x*1.794,4.604,14.415,.707,.181,emergency,pi-.258*s)
  }
  m.box(0,3.493,15.614,4.843,.999,.568,graphite,0,true)
  m.sign(0,3.535,15.322,3.711,.912,screen(208,.609),pi)
}

function rakedHouse(m:Fabric,v:Venue){
  for(let i=0;i<domeRows;i++){
    const z=domeRowZ(i),y=domeStep(i)
    const span=18.625
    m.box(0,.011,z,span,y-.015,domePitch+.001,navy)
    m.box(0,y-.054,z,span+.025,.067,domePitch+.004,wool)
    m.box(0,y-.064,z-.57,span,.063,.041,graphite)
    for(const x of [-8.599,0,8.599]){
      m.box(x,y-.348,z-.86,1.306,.196,.57,wool)
      for(const s of [-1,1])for(let j=0;j<2;j++){
        const u=x+s*.517
        m.box(u,y+.007-j*.162,z-.534-j*.556,.178,.017,.098,gold)
        m.box(u,y-.055-j*.162,z-.567-j*.578,.093,.089,.033,gold)
      }
    }
  }
  seatingRails(m,v.seating!)
  // The upper cross aisle spans the full seating block. Both sides
  // have a ground route beneath for access from the lift or foyer.
  m.box(0,domeRise-.278,6.648,18.681,.302,1.257,wool,0,true)
  for(const s of [-1,1]){
    const x=5.298*s
    m.box(x,domeRise-.273,8.646,7.033,.298,2.902,wool,0,true)
    m.box(x,domeRise-.288,10.122,7.143,.274,.081,graphite)
    m.box(x,domeRise-.327,10.139,6.923,.036,.031,ice)
    rail(m,1.781*s,10.029,8.793*s,10.029,domeRise+.023)
    rail(m,s*9.263,7.18,s*9.263,6.104,domeRise)
    if(s>0)rail(m,s*8.754,10.012,s*8.754,7.177,domeRise)
    for(const u of [2.214,7.738])m.cylinder(s*u,.019,9.641,.184,domeRise-.274,12,cap)
    for(let j=0;j<3;j++)spot(m,(3.18+1.962*j)*s,domeRise-.292,8.412,.097)
    for(const z of [3.597,.913,-1.771,-4.455]){
      const y=domeRise-(5.473-z)*.2865
      m.box(s*9.337,.038,z,.079,y+.042,2.539,graphite)
      m.box(s*9.395,y-.031,z,.04,.071,2.176,ice)
    }
    m.rod([s*9.02,.549,-6.202],[s*9.02,3.814,6.07],.107,graphite,5)
    m.rod([s*9.02,1.416,-6.202],[s*9.02,4.748,6.07],.067,brass,6)
    for(let j=0;j<domeRows;j++){
      m.box(s*9.02,domeStep(j),domeRowZ(j),.044,1.028,.043,cap)
    }
  }
  const {x,z,w,d}=v.stair!
  stairs(m,{from:[x,z+d/2],to:[x,z-d/2],base:.021,rise:domeRise,width:w,steps:22},
    {tread:wool,nosing:ice,soffit:graphite,rail:brass,posts:cap})
}

export function domeHouse(m:Fabric,v:Venue){
  m.cap(v.perimeter,.011,paint(0x252436))
  constellations(m)
  rakedHouse(m,v)
  // A pair of low fulldome projectors and a floor exhibit.
  m.cylinder(0,.013,-10.847,1.317,.189,36,graphite)
  m.ring(0,.183,-10.847,1.15,.041,.056,36,ice)
  m.lathe(0,-10.847,[[.846,.187],[.779,.28],[.438,.41],[.326,1.367],[.532,1.477],[.47,1.703],[.249,1.835]],24,cap)
  m.dome(0,2.017,-10.847,.485,.485,graphite,16,9,true)
  for(let j=0;j<8;j++){
    const a=j*TAU/8
    m.rod([.409*Math.sin(a),2.027,-10.847+.409*Math.cos(a)],[.511*Math.sin(a),2.061,-10.847+.511*Math.cos(a)],.193,ice,8,.192,true)
  }
  for(const s of [-1,1]){
    const x=s*10.369
    m.box(x,0,-7.83,1.291,1.237,1.264,coal)
    m.box(x,1.203,-7.83,1.419,.658,1.643,graphite)
    m.rod([x,1.53,-8.558],[x,1.53,-8.934],.492,coal,16,.519,true)
    m.rod([x,1.53,-8.94],[x,1.53,-8.983],.36,ice,16,.308,true)
  }
  counter(m,5.403,.022,8.056,4.119,0,cap,graphite)
  m.box(5.483,1.73,6.522,4.796,1.206,.113,coal)
  m.sign(5.483,1.756,6.58,4.594,1.152,screen(209,.673))
  m.box(-5.445,.699,6.222,5.181,1.434,.07,graphite)
  m.sign(-5.445,.776,6.278,5.02,1.242,screen(220,.485))
  for(let i=0;i<6;i++)m.cylinder(-2.736-i*.86,.016,6.222,.039,.715,7,cap)
  m.box(0,.026,14.786,4.098,.017,1.234,navy)
}
