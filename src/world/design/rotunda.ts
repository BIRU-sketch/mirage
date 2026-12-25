import {arcZ,plenary as floor} from '../delegations.ts'
import {Fabric,ivory,stone,metal,timber,light,paint,brass,TAU,type Vec} from './fabric.ts'
import {bronze,dark,soft,spot} from './offices.ts'
import {decor,cushion} from './furnishings.ts'
import type {Venue} from '../venues.ts'

const grille=timber(0xbe8e5d,true)
const shadow=metal(0x46403b,.239)
const milk=stone(0xfffdf8)
const porcelain=metal(0xe8e6d9,.476),steel=metal(0xb1c2bf,.523)
const pearl=light(0xffedd8,1.464,.812)
const woven=paint(0x246175)

/** Shallow inverted diffuser, radial battens and annular clerestory.
 * The shell sits wholly inside the surviving exterior concrete drum. */
export function rotunda(m:Fabric){
  const z=arcZ
  m.lathe(0,z,[[.001,16.63],[6.462,16.638],[9.894,14.024],[14.929,13.925]],60,milk)
  m.lathe(0,z,[[.001,13.481],[2.718,13.501],[2.782,13.591],[2.816,13.743]],48,ivory)
  m.lathe(0,z,[[2.749,13.633],[5.413,13.793],[5.646,14.039],[5.732,14.289],[5.712,14.464],[2.594,16.876]],60,milk)
  m.ring(0,13.714,z,3.08,.32,.059,48,pearl)
  m.ring(0,13.759,z,5.639,.294,.094,60,pearl)
  m.ring(0,13.794,z,5.753,.112,.237,60,porcelain)
  m.ring(0,13.851,z,14.884,.271,.064,72,soft)
  m.ring(0,12.377,z,15.196,.687,.184,72,ivory)
  m.ring(0,12.555,z,15.006,.333,.039,72,pearl)
  const glow=light(0xd4e1ef,1.456,.52)
  m.lathe(0,z,[[14.988,13.986],[14.988,12.55]],72,glow)
  for(let i=0;i<72;i++){
    const a=i*TAU/72
    const p=(r:number,y:number):Vec=>[r*Math.sin(a),y,z-r*Math.cos(a)]
    m.box(...p(14.863,12.507),.061,1.444,.152,porcelain,a)
    if(i%3!==0)continue
    m.rod(p(5.246,14.106),p(14.972,13.818),.147,steel)
    if(i%6===0){
      m.rod(p(5.245,14.03),p(14.976,13.753),.061,bronze)
      if(i%12===0)m.box(...p(13.318,13.196),.357,.556,.426,shadow,a,true)
    }
    for(const r of [7.316,10.09,12.897]){
      const b=a+TAU/48
      spot(m,r*Math.sin(b),r>10?13.916:14.061,z-r*Math.cos(b),.136)
    }
  }
}

/** Modular radial banquette. The seats are arranged back to back around
 * the support, with a lamp below the rebated terrazzo plinth. */
export function star(m:Fabric,x:number,y:number,z:number,h:number){
  m.cylinder(x,y,z,.329,h,18,steel)
  m.cylinder(x,y,z,.358,.161,18,bronze)
  m.cylinder(x,y+h-.323,z,.413,.311,18,porcelain)
  for(let j=0;j<4;j++){
    const k=m.data.length
    m.box(0,0,1.011,1.162,.213,1.304,porcelain)
    m.box(0,.159,1.048,1.236,.064,1.532,soft,0,true)
    cushion(m,0,.223,1.077,1.324,.226,1.596,woven,.106)
    cushion(m,0,.418,1.055,1.309,.069,1.641,woven)
    cushion(m,0,.431,.662,1.244,.444,.516,woven,.132)
    m.box(.676,.128,1.121,.054,.322,1.378,porcelain)
    m.box(.673,.434,1.116,.086,.031,1.431,ivory)
    m.place(x,y,z,TAU*(j/4+.125),1,k)
  }
}

export function foyer(m:Fabric,v:Venue){
  const {x,y,z,w,h}=v.window!
  const base=y-h*.5,hi=y+h*.5
  m.box(x,floor,z+.221,w+.452,hi+.436-floor,.387,ivory,0,true)
  m.box(x,floor+.063,z-.025,w+.339,base-floor-.061,.331,porcelain)
  m.box(x,hi,z,w+.247,.466,.314,ivory)
  m.box(x,hi+.041,z-.249,w+.193,.033,.119,pearl,0,true)
  for(let i=-1;i<=1;i++){
    const cx=x+i*w/3
    m.sign(cx,base,z,w/3,h,[5,0xffffff,-23,1-i],Math.PI)
    for(let j=-3;j<=3;j++){
      const u=cx+w/3*j/7
      m.box(u,base,z-.029,.044,h,.053,shadow)
      m.box(u+.013,base,z-.048,.009,h,.017,bronze)
    }
  }
  for(let i=-2;i<=2;i++){
    const q=y+h*i/5
    m.box(x,q,z-.049,w,.034,.052,shadow)
    m.box(x,q+.006,z-.081,w,.008,.022,bronze)
  }
  for(const side of [-1,1]){
    for(const position of [1,3]){
      const cx=x+side*position*w/6
      m.box(cx,floor,z-.157,.367,hi+.331-floor,.426,ivory)
      m.box(cx,floor,z-.401,.163,hi+.196-floor,.061,milk)
      for(const d of [-.18,.18])m.box(cx+d,base-.112,z-.374,.043,h+.238,.056,brass)
    }
    star(m,10.997*side,floor+.022,8.775,9.336)
    // A perforated screen at each flank allows glimpses of the Hall
    // when approaching the art from the guest entrance.
    for(let j=0;j<13;j++){
      const u=side*(10.521+j*.166)
      m.box(u,floor,5.716,.044,7.897,.161,grille,side*.476)
    }
    m.box(11.51*side,floor+.021,5.716,2.173,.22,.253,porcelain)
    m.box(11.51*side,12.446,5.716,2.173,.137,.249,ivory)
    m.box(side*12.762,floor,13.794,6.336,9.849,.346,porcelain)
    for(let j=-1;j<=1;j++)m.sign(side*12.707+j*1.817,5.293,13.571,1.756,7.679,decor(9),Math.PI)
    for(let j=-3;j<=3;j++)m.box(side*12.707+j*.91,5.166,13.516,.067,7.887,.092,porcelain)
  }
  // Low title plaque recessed in the solid back of the presidential desk.
  m.box(0,floor,8.657,11.573,6.254,.189,ivory)
  m.box(0,floor+.918,8.763,2.162,.579,.067,dark)
  m.sign(0,floor+.936,8.799,2.106,.541,[7,0,188,.391])
  for(let j=-15;j<=15;j++){
    const px=j*.694
    if(Math.abs(j)>1)m.box(px,13.746,11.834,.046,.191,4.401,porcelain)
  }
  for(let j=-3;j<=3;j++)spot(m,j*2.696,13.742,10.718,.138)
}
