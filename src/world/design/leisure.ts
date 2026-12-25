import {Fabric,metal,paint,light,screen,silver,brass,rounded,type Surface} from './fabric.ts'
import type {Tower} from '../towerPlan.ts'
import {cinemaRooms,cinemaOffset} from '../annex.ts'
import {seatingRails} from './audience.ts'
import {levelNumber,spot,counter,hangingSign} from './offices.ts'
import {graphite,cove,opal,walnut,oak,cloth,swatch,battens,carrara,lightTray} from './contemporary.ts'
import {rest} from './towerStorey.ts'
import {parlourPlant} from './furnishings.ts'

const rubber=paint(0x191c21),cork=cloth(0x20242d,9),steel=metal(0x51565e,.349),track=metal(0x2c3136,.128)
const ice=light(0x87e9fa,1.69,.715),lime=paint(0xafda47),red=paint(0xc73924)
function runner(m:Fabric,x:number,z:number,a:number,k:number){
  const i=m.data.length
  m.prism(rounded(0,0,.915,2.103,.089,1),.043,.117,track)
  m.box(0,.134,0,.742,.062,2.046,rubber)
  for(const s of [-1,1]){
    m.rod([s*.427,.051,-.796],[s*.427,1.21,-.592],.074,steel,6)
    m.rod([s*.427,1.067,-.623],[s*.427,1.019,-.039],.061,rubber,6,.061,true)
    m.box(s*.397,.173,.019,.061,.021,1.687,silver)
    m.box(s*.384,.199,.522,.023,.007,.639,lime)
  }
  m.cylinder(0,.179,-.782,.154,.075,9,steel)
  m.box(0,1.04,-.592,.921,.144,.26,track,0,true)
  m.box(0,1.141,-.591,.587,.344,.112,rubber)
  m.sign(0,1.177,-.528,.536,.286,swatch(12+k%4))
  m.box(0,1.066,-.453,.119,.076,.032,red)
  m.place(x,0,z,a,1,i)
}

function weight(m:Fabric,x:number,y:number,z:number,w:number,r:number){
  const part=(a:number,b:number,d:number,c:Surface)=>m.rod([x+a*w,y,z],[x+b*w,y,z],d,c,8,d,true)
  part(-.5,.5,.034,silver)
  for(const s of [-1,1])part(.291*s,.469*s,r,steel)
}
function bench(m:Fabric,x:number,z:number,a:number){
  const mark=m.data.length
  for(const s of [-1,1]){
    m.box(s*.596,.042,-.572,.092,1.157,.096,steel)
    m.box(s*.596,.027,-.537,.161,.115,.723,steel)
    m.box(s*.596,1.111,-.486,.112,.092,.133,lime)
    m.box(0,.047,s*.512,.084,.469,.076,steel)
  }
  m.box(0,.203,-.572,1.179,.077,.084,steel)
  m.prism(rounded(0,.019,.389,1.573,.081,2),.464,.098,rubber)
  weight(m,0,1.217,-.476,1.941,.387)
  m.place(x,0,z,a,1,mark)
}

export function club(m:Fabric,h:number){
  hangingSign(m,12.967,2.867,-4.374,h,3.559,354,Math.PI)
  for(const s of [-1,1]){
    for(let j=0;j<6;j++)runner(m,s*(j*2.094+2.766),19.11,Math.PI,j)
    m.box(14.733*s,.02,7.227,11.916,.036,10.957,cork)
    for(let k=-1;k<=1;k++){
      bench(m,(14.82+k*3.517)*s,5.072,0)
      bench(m,(14.82+k*3.517)*s,9.847,Math.PI)
    }
    m.box(16.44*s,.073,12.928,7.433,.174,.719,steel)
    for(const j of [.461,.832]){
      m.box(16.44*s,j-.071,12.928,7.424,.069,.606,track)
      for(let k=-4;k<=4;k++)weight(m,16.44*s+k*.777,j+.085,12.931,.434,.164)
    }
    for(const k of [-1,1])m.box(16.44*s+k*3.649,.073,12.928,.093,.826,.554,steel)
    lightTray(m,14.733*s,h,7.227,11.737,10.987,opal)
    lightTray(m,7.963*s,h,19.11,13.391,4.67,opal)
    m.box(8.373*s,.035,-9.518,.214,h,14.341,steel)
    for(let i=-2;i<=2;i++){
      const y=-9.513+2.823*i
      m.box(8.246*s,.239,y,.062,h-.604,2.733,metal(0xb1c6cf,.926))
      m.box(8.212*s,h-.512,y,.041,.071,2.724,ice)
    }
    if(s>0)continue
    for(let i=-2;i<=2;i++)for(const j of [-1,1]){
      const x=i*2.952,z=-9.677+3.794*j
      m.prism(rounded(x,z,.843,2.012,.099,2),.026,.03,(i+j)%2?paint(0x315a5c):paint(0x6a565a))
      m.cylinder(x+.612,.036,z+.741,.081,.326,7,(i+j)%2?steel:lime)
    }
    for(let i=-2;i<=2;i++)m.box(i*2.952,h-.126,-9.677,.09,.123,11.313,opal,0,true)
  }
  counter(m,0,.026,4.182,6.913,0,walnut,carrara)
  hangingSign(m,0,2.451,3.171,h,3.726,354)
  for(const s of [-1,1])parlourPlant(m,4.243*s,.035,4.713,.417)
}

/** Three screening rooms per level. Doors open to a single transverse
 * foyer. Platforms, aisle markers and seat proxies have the same heights. */
export function multiplex(m:Fabric,v:Tower,index:number,h:number){
  const upper=index===8
  const wall=cloth(upper?0x1d3044:0x472332,9),marker=light(0xfbb16a,1.831,.883)
  const first=m.data.length
  const seats=v.auditoria![index]
  for(const [j,x] of cinemaRooms.entries()){
    const room=j+1+(upper?3:0)
    m.box(x,.021,9.505,13.84,.03,19.341,cork)
    m.box(x,.039,18.367,13.826,h,.244,wall)
    m.box(x,.039,-.269,9.474,h,.191,wall)
    m.box(x,.04,-.371,8.793,h-.187,.052,walnut)
    m.box(x,.742,-.414,6.721,1.788,.081,graphite)
    m.sign(x,.828,-.461,6.526,1.631,screen(352,.806),Math.PI)
    m.box(x,.206,-.091,8.428,2.841,.173,graphite)
    m.sign(x,.315,.006,8.154,2.613,swatch(12+(j+index)%4))
    m.box(x,h-.056,9.04,13.634,.059,18.647,graphite,0,true)
    for(const side of [-1,1]){
      const u=x+6.866*side
      m.box(u,.037,9.028,.193,h,18.796,wall)
      m.box(x+5.781*side,2.325,-.258,2.169,h-2.309,.203,wall)
      levelNumber(m,x+5.781*side,2.447,-.367,room,Math.PI,1.8)
      m.sign(x+5.781*side,2.43,-.148,1.863,.461,screen(317,.712))
      for(let i=0;i<7;i++){
        const z=1.033+i*2.706
        m.box(u-.14*side,.073,z,.183,h-.161,1.791,wall)
        m.box(u-.215*side,1.879,z,.117,.097,.628,marker)
        m.box(x+5.973*side,h-.143,z,.062,.091,2.092,marker,0,true)
      }
    }
    for(let r=0;r<10;r++){
      const {y,z}=seats.rows[j*20+r*2]
      m.box(x,.031,z-cinemaOffset,11.496,y-.031,1.195,cork)
      for(const s of [-1,1]){
        m.box(x+s*5.719,y-.023,z-cinemaOffset,.041,.023,.996,marker)
        m.box(x+s*.656,y-.021,z-cinemaOffset-.557,.128,.023,.046,marker)
      }
    }
  }
  m.place(0,0,cinemaOffset,0,1,first)
  seatingRails(m,seats)
  m.box(0,.02,-15.926,14.211,h,.178,walnut)
  for(let i=-2;i<=2;i++){
    const x=2.748*i
    m.box(x,.486,-15.773,2.326,2.457,.155,graphite)
    m.sign(x,.611,-15.685,2.119,2.239,swatch(12+(i+2)%4))
    spot(m,x,h,-14.913,.133)
  }
  for(const s of [-1,1]){
    rest(m,{x:21.394*s,z:-7.752,w:5.869,d:6.529},h,upper?0x384b73:0xa7454a,index)
    m.box(s*7.63,h-.172,-3.685,14.126,.123,.145,cove,0,true)
  }
  counter(m,0,.027,-11.944,7.889,0,wall,graphite)
  hangingSign(m,0,2.368,-11.671,h,2.528,353)
  hangingSign(m,13.711,2.371,-4.076,h,2.526,352,Math.PI)
}
