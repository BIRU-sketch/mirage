import {Fabric,circle,stone,paint,tile,timber,ivory,screen,metal,TAU,type XZ} from './fabric.ts'
import {openings} from './access.ts'
import {slab,coreStairs} from './circulation.ts'
import {seatingRails} from './audience.ts'
import {coffeeBar,cup} from './cafe.ts'
import {chair,table,notebooks} from './joinery.ts'
import {colonnade} from '../commission.ts'
import {carve} from './openings.ts'
import {crystal,canvas,caption,vitrine} from './exhibition.ts'
import {settee,parlourPlant,decor,exhibit} from './furnishings.ts'
import {counter,spot,dark,soft,hangingSign,rail,levelNumber} from './offices.ts'
import {unityChamber,rim,carpet} from './unityChamber.ts'
import {rotunda,foyer,star} from './rotunda.ts'
import {observers,plenary} from '../delegations.ts'
import type {Venue} from '../venues.ts'

const terrazzo=tile(0xe7dfcf,1.471),bronze=metal(0xaa8451,.587)
const slate=stone(0x3f4747),silk=paint(0x496d78)
const film=paint(0x373738)
const oak=timber(0xbc8d61,true)
const pi=Math.PI

function filmRoom(m:Fabric){
  const start=m.data.length
  m.box(0,.011,0,9.944,.027,8.114,film)
  m.box(0,0,-4.131,10.147,4.314,.234,film)
  m.box(0,0,4.058,10.142,4.314,.191,film)
  m.sign(0,1.087,4.161,4.826,1.218,screen(191,.75))
  m.box(4.986,0,-1.151,.144,4.304,6.139,film)
  m.box(4.981,2.654,2.974,.153,1.652,2.175,film)
  m.sign(5.063,2.793,2.866,2.102,.542,screen(191,.537),-pi/2)
  for(const side of [-1,1]){
    for(let i=0;i<9;i++)m.box(side*4.803,.186,-3.732+i*.656,.192,3.968,.166,oak)
    m.box(side*4.667,.131,-1.061,.052,.046,6.055,soft,0,true)
  }
  m.box(0,.722,-3.965,5.546,3.124,.192,dark)
  m.sign(0,.773,-3.862,5.425,3.014,exhibit(15))
  for(let j=0;j<4;j++)for(let i=-2;i<=2;i++){
    const u=i*.897,v=-1.204+j*1.162
    chair(m,u,.039,v,pi,silk)
    m.box(u,.492,v+.231,.514,.571,.094,silk)
    m.box(u+.338,.039,v,.057,.548,.346,dark)
  }
  m.place(-14.856,0,-8.417,0,1,start)
}

function exhibition(m:Fabric){
  // A visitor crosses the rotunda between the timeline and the café.
  m.ring(0,.019,3.571,6.683,.089,.014,56,bronze)
  m.ring(0,.019,3.571,6.547,.024,.016,56,slate)
  for(let i=0;i<24;i++){
    const a=(i+.5)*TAU/24
    const u=(r:number)=>r*Math.sin(a),v=(r:number)=>3.571-r*Math.cos(a)
    spot(m,u(5.512),4.294,v(5.512),.123)
    if(i%6===0||i%6===5)continue
    m.box(u(6.491),.02,v(6.491),.114,4.317,.12,oak,a)
    m.box(u(6.803),.02,v(6.803),.093,4.317,.104,bronze,a)
  }
  m.ring(0,3.936,3.571,6.659,.408,.257,56,ivory)
  m.ring(0,3.914,3.571,6.502,.104,.052,56,soft)
  m.box(0,0,-2.346,8.193,4.299,.254,ivory)
  m.sign(0,1.929,-2.204,4.161,1.057,screen(184,.473))
  counter(m,0,.019,-.287,5.432,0,oak,ivory)
  for(const side of [-1,1]){
    star(m,side*8.231,.019,9.574,4.299)
    parlourPlant(m,side*3.449,.021,-.741,.356)
    for(let i=0;i<3;i++){
      const x=side*(6.431+i*5.92)
      m.box(x,0,13.856,5.076,4.31,.213,ivory)
      for(let j=-1;j<=1;j++)m.sign(x+j*1.574,.613,13.739,1.501,3.339,decor(9),pi)
    }
  }
  for(const s of [-1,1]){
    m.box(7.536*s,0,-16.814,15.08,4.328,.294,ivory)
    m.box(18.766*s,0,-16.814,2.297,4.328,.294,ivory)
    m.box(16.349*s,2.859,-16.814,2.552,1.446,.297,ivory,0,true)
  }
  m.box(0,0,-16.523,15.779,3.872,.376,slate)
  m.sign(0,1.459,-16.326,5.744,1.397,screen(187,.536))
  for(const side of [-1,1]){
    for(let i=-1;i<=1;i++){
      const x=side*(5.579+1.391*i)
      canvas(m,x,1.109,-16.314,1.315,2.148,[4,6,15,8,11,13][i+(side>0?4:1)],0,oak,false)
    }
    for(let j=0;j<3;j++){
      const x=side*4.947,z=-13.761+j*3.784
      vitrine(m,x,.021,z,3.92,1.312,1.446,.896,slate,ivory,false)
      for(let index=-2;index<=2;index++){
        const u=x+index*.651
        if(j===0)notebooks(m,u,.955,z,21+index)
        else if(j===1){
          m.box(u,.948,z,.537,.057,.898,oak)
          m.box(u,1.006,z,.491,.017,.831,ivory)
          for(let n=0;n<17;n++)m.box(u,1.025,z-.287+n*.029,.364-.012*((index+n)%4),.004,.006,dark)
        }else{
          m.cylinder(u,.959,z,.208,.092,16,bronze)
          m.lathe(u,z,[[.103,1.032],[.167,1.138],[.087,1.232],[.06,1.301],[.116,1.318]],9,side===1?bronze:oak)
        }
      }
      caption(m,x,.426,z+.673,1.398,j===1?187:undefined)
    }
    m.box(side*8.913,0,-8.387,.186,4.264,11.117,ivory)
    for(let i=0;i<3;i++){
      canvas(m,side*8.813,.851,-11.767+i*3.433,2.381,2.321,side===1?i+4:13+i,pi/2*side,bronze)
      spot(m,side*7.735,4.289,-11.766+i*3.433)
    }
  }
  filmRoom(m)
  m.box(14.275,0,-16.167,10.61,4.311,.283,oak)
  coffeeBar(m,14.284,.022,-16.006,0,173)
  for(let i=-1;i<=1;i++)for(let k=0;k<3;k++){
    const x=14.418+i*2.792,z=-10.373+3.211*k
    table(m,x,.021,z,.07*i,1.206,.933)
    for(const s of [-1,1])chair(m,x+.177*s,.02,z+.769*s,pi/2+s*pi/2,silk)
    if((k+i)%2===0)cup(m,x,.779,z)
    spot(m,x,4.276,z,.107)
  }
  hangingSign(m,14.462,2.974,-2.119,4.311,3.541,173)
  // Rear perimeter is broken into quieter bays overlooking the grounds.
  for(let j=-3;j<=3;j++){
    const x=j*6.232
    m.box(x,0,-25.277,6.24,12.961,.169,ivory)
    for(let i=0;i<3;i++)for(const k of [-1,0,1])m.sign(x+1.928*k,.877+[0,plenary,observers][i],-25.182,1.861,2.603,decor(9))
    for(const y of [0,plenary,observers]){
      if(y===plenary&&Math.abs(x-colonnade.u)<4.917)continue
      settee(m,x,y+.032,-23.419,2.307,0,silk)
      parlourPlant(m,x+1.867,y+.023,-23.632)
      spot(m,x,y===0?4.284:y===plenary?8.279:12.845,-22.68,.13)
    }
  }
}

function plates(m:Fabric,v:Venue){
  const holes=openings(v)
  m.cap(v.perimeter,.019,terrazzo)
  // The front of the observers' gallery follows the horseshoe itself.
  const p=rim(10.615).reverse()
  const [rx,rz]=p[0]
  const balcony:XZ[]=[...v.perimeter.slice(0,7),[14.716,15.948],[14.716,rz],[rx+.137,rz],...p,
    [-rx-.137,rz],[-14.716,rz],[-14.716,15.948],[-19.91,15.948]]
  for(const h of [plenary,observers]){
    const ring=h===plenary?v.perimeter:balcony
    slab(m,ring,holes,h+.019,terrazzo)
    slab(m,ring,holes,h-.286,ivory,true)
    for(const cut of holes)m.walls(cut.slice().reverse(),h-.286,.305,ivory)
    const base=h===plenary?0:plenary
    coreStairs(m,v.stair!,base+.019,h-base,h===observers)
  }
  const panel:XZ[]=[...rim(12.338),[12.323,8.18],[-12.323,8.18]]
  m.cap(panel,plenary+.034,carpet)
  slab(m,v.perimeter,[circle(0,-3.478,10.07,10.07,60)],14.11,ivory,true)
  const back=v.perimeter.slice(0,6).reverse()
  m.link(back,0,back,13.072,ivory,0,true,false)
  for(const s of [-1,1]){
    m.box(s*19.89,0,-16.928,.21,13.974,2.128,ivory)
    m.box(s*16.88,0,15.844,6.221,14.116,.156,ivory)
    m.box(s*16.71,4.541,13.989,6.518,9.586,.234,ivory)
  }
  m.box(0,12.858,-21.782,54.2,.215,7.593,ivory,0,true)
  for(const side of [-1,1]){
    m.box(17.556*side,13.956,-.412,4.859,.214,34.861,ivory,0,true)
    m.box(14.716*side,observers-.281,8.123,.111,.319,15.972,ivory)
    rail(m,14.716*side,.18,14.716*side,15.744,observers+.017)
    rail(m,rx*side,rz,14.716*side,rz,observers+.017)
    for(const y of [0,plenary,observers]){
      const h=y===0?4.282:y===plenary?8.276:13.948
      const u=side*18.652
      for(let i=-4;i<=3;i++)spot(m,u,h,i*4.025,.107)
      m.box(side*19.894,y,-.793,.151,h-y,32.213,ivory)
      for(let j=-2;j<=2;j++)canvas(m,side*19.796,y+1.151,j*5.42,1.913,1.733,4+((j+3+y*2)|0)%8,pi/2*side,oak)
      if(side===1){
        levelNumber(m,17.973,y+1.714,8.182,y===0?0:y===plenary?1:2)
        hangingSign(m,u-1.728,y+2.727,10.347,h,2.156,y===0?184:y===plenary?185:186)
      }else if(y!==observers)hangingSign(m,-16.5,y+2.773,9.231,h,2.296,y===0?185:186)
    }
  }
}

export function passageGlass(m:Fabric){
  const {u,high,low,rise,top,z0,z1}=colonnade
  const bottom=top-rise
  for(const s of [-1,1]){
    const x=u+2.982*s
    for(const [a,b,lo,hi] of [[low,z0,bottom,bottom],[z0,z1,bottom,top],[z1,high,top,top]]){
      m.quad([x,lo,a],[x,top+3.221,a],[x,top+3.221,b],[x,hi,b],crystal)
    }
  }
  m.sign(u,top+2.916,high+.063,2.188,.489,screen(189,.179))
}


export function assemblyInterior(m:Fabric,v:Venue){
  plates(m,v)
  exhibition(m)
  rotunda(m)
  foyer(m,v)
  unityChamber(m)
  seatingRails(m,v.seating!)
  const e=colonnade.hallGate
  carve(m,{x:e.x,y:e.y+.033,z:e.z,w:e.w,h:e.h-.033,d:1.518,a:e.a})
  passageGlass(m)
}
