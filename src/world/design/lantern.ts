import {Fabric,TAU,paint,metal,stone,light,brass,timber,screen,circle,silver,type Surface} from './fabric.ts'
import {arc,panorama,pol,radial} from './radial.ts'
import {rotundaZ,capY,galleryY} from '../sciencePark.ts'
import {suspended} from '../observatory.ts'
import {chair,notebooks} from './joinery.ts'
import {crystal} from './exhibition.ts'
import {spot,task,deskKit,dark,soft} from './offices.ts'
import {decor} from './furnishings.ts'
import {planter} from './planting.ts'

export const illustration=(index:number,gain=.705):Surface=>[5,0xffffff,-64-index,gain]
const black=metal(0x191d21,.289),white=stone(0xf8f6f3)
const travertine=decor(13,1.729,0xe3c9ad),espresso=stone(0x70544b,.917)
const siding=timber(0xa85c31,true),bronze=metal(0xaa795a)
const milk=light(0xfff7e9,1.463,1.086),amber=light(0xffce85,1.51,.772)
const pi=Math.PI

function reception(m:Fabric){
  // The two openings in the information desk are aligned with the two
  // doorways so the court remains visible from the approach.
  const w=.858
  for(const s of [-1,1]){
    const a=pi*(s<0?1:0)+.329,b=a+pi-.658
    arc(m,.02,.23,4.517,w-.158,a,b,espresso,28)
    arc(m,.174,.899,4.517,w,a,b,siding,28,white,true)
    arc(m,.907,.187,4.517,1.144,a-.01,b+.01,white,28,white,true)
    arc(m,.879,.047,4.961,.056,a,b,milk,28)
    arc(m,.144,.048,4.838,.09,a,b,amber,28)
    for(let i=0;i<46;i++){
      const q=a+(b-a)*(i+.5)/46
      m.rod(pol(4.96,q,.178),pol(4.96,q,.862),.04,bronze)
    }
    for(let j=0;j<3;j++){
      const q=a+.417+.825*j
      deskKit(m,...pol(4.451,q,1.095),pi-q,j)
      if(j>0)chair(m,...pol(3.533,q,.023),-q,black)
      notebooks(m,...pol(4.554,q+.135,1.095),49+j)
    }
  }
  const n=96
  m.cylinder(0,.019,0,3.943,.01,n,travertine)
  for(const [r,w] of [[3.791,.045],[5.983,.107],[8.968,.693],[10.374,.216],[10.791,.078]]){
    m.ring(0,.016,0,r,w,.017,n,espresso)
    m.ring(0,.022,0,r+.044,.032,.011,n,brass)
  }
  // Walnut cladding around the inward-facing arc. The lightboxes are
  // actual curved surfaces with a separate image across each bay.
  for(const side of [-1,1]){
    const start=side===1?.433:pi+.355
    for(const q of [start,start+(side<0?1.821:1.604)]){
      const end=q+(side<0?(q>5?.531:.574):.738)
      arc(m,.011,3.884,11.811,.319,q,end,siding,18)
      arc(m,.013,.204,11.819,.406,q,end,black,18)
      arc(m,3.73,.199,11.785,.486,q,end,bronze,18,black,true)
      arc(m,3.671,.059,11.531,.065,q,end,amber,18)
      const index=q===start?side===1?1:2:side===1?0:3
      const label=index===2
      panorama(m,label?1.072:.431,label?1.711:2.938,11.624,q+.051,end-.051,label?screen(210,.741):illustration(index),16)
      for(let j=0;j<=8;j++)m.rod(pol(11.641,q+j*(end-q)/8,.227),pol(11.641,q+j*(end-q)/8,3.696),.02,bronze)
      const a=q+.041
      const [x,z]=radial(10.967,a)
      planter(m,x,.021,z,.339,white)
    }
  }
}

function balustrade(m:Fabric,h:number){
  const r=10.614
  m.ring(0,-.369,0,r+.057,.353,.516,80,white,silver)
  m.ring(0,-.376,0,r-.001,.337,.096,80,milk)
  m.walls(circle(0,0,r,r,80),.094,1.112,crystal)
  m.ring(0,1.11,0,r+.068,.136,.113,80,black,silver)
  for(let i=0;i<40;i++){
    const [x,z]=radial(r,i*TAU/40)
    m.cylinder(x,.079,z,.037,1.064,6,silver)
  }
  for(const r of [10.925,11.04]){
    m.ring(0,.018,0,r,.062,.012,80,espresso)
  }
  m.ring(0,h-.048,0,11.016,.183,.043,80,task)
}

function planets(m:Fabric){
  const height=capY-galleryY-.419
  const fallback=[0xff8925,0x9c8559,0xedb784,0x218cef,0xb85415,0xda9751,0xeeb375,0x41c6cd,0x1846bf]
  for(const [i,[x,y,z,r]] of suspended.entries()){
    // An inscribed solid is also the fallback if image decoding fails.
    m.dome(x,y,z,r*.971,r*.971,light(fallback[i],1.352,1.35),16,7,true)
    m.rod([x,y+r*.949,z],[x,height+.329,z],i?.018:.044,silver)
    m.cylinder(x,y+r*.977,z,r*.088,.089,8,black)
    if(i===6){
      // A second, tilted annular sculpture around Saturn.
      const k=m.data.length
      for(const [rad,width,s] of [[1.265,.206,0x765843],[1.514,.239,0xe6c196],[1.653,.098,0x9b7047],[1.804,.138,0xe5c6a2]]){
        m.ring(0,-.023,0,rad,width,.046,48,metal(s,.34))
      }
      const v=m.data,c=Math.cos(.333),t=Math.sin(.333)
      for(let j=k;j<m.data.length;j+=12){
        for(const a of [j,j+3]){
          const u=v[a],b=v[a+1]
          v[a]=c*u-t*b;v[a+1]=t*u+c*b
        }
      }
      m.place(x,y,z,.567,1,k)
    }
  }
}

function skylight(m:Fabric,h:number){
  const r=14.993
  m.cap(circle(0,0,r,r,80),h-.043,black,true)
  m.ring(0,h-.406,0,2.434,2.426,.379,48,black)
  m.cap(circle(0,0,2.333,2.333,48),h-.41,paint(0xbcbcb9),true)
  for(const [r,n] of [[3.137,16],[5.387,23],[7.814,34],[10.261,46],[13.813,52]]){
    m.ring(0,h-.128,0,r+.084,.233,.085,80,black)
    m.ring(0,h-.144,0,r,.102,.087,80,milk)
    const radius=r+(r>13?-1.731:1.184)
    for(let i=0;i<n;i++){
      const [x,z]=radial(radius,TAU*(i+.5)/n)
      spot(m,x,h-.064,z,.112)
    }
  }
}

/** The axis of the three-storey lobby is offset almost to the outside
 * of the ring. Everything in this function uses the lobby's own centre. */
export function lantern(m:Fabric,i:number,h:number){
  const k=m.data.length
  if(i===0)reception(m)
  else{
    balustrade(m,h)
    if(i===1)planets(m)
    else skylight(m,h)
  }
  if(i<2)m.ring(0,h-.146,0,10.934,.239,.157,80,white,white)
  for(const s of [-1,1])for(const b of [.363,.987,2.129,2.688]){
    const q=b*s,r=i===2?14.27:13.223
    const [x,z]=radial(r,q)
    m.cylinder(x,0,z,.373,h,18,black)
    m.cylinder(x,0,z,.429,.228,18,silver)
    m.cylinder(x,h-.379,z,.391,.137,18,soft)
    m.cylinder(x,h-.273,z,.462,.273,18,black)
  }
  m.place(0,0,rotundaZ,0,1,k)
}
