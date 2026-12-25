import {Fabric,screen,metal,timber,stone,paint,light,brass,rounded,type Surface,TAU} from './fabric.ts'
import {arc,panorama,pol,radial} from './radial.ts'
import {illustration} from './lantern.ts'
import {soft,dark,spot,hangingSign} from './offices.ts'
import {bays,topic,experiment,position} from '../labPlan.ts'
import {caption} from './exhibition.ts'

export const plaster=stone(0xf4f2e9)
export const steel=metal(0xb3b7bb,.51)
export const graphite=metal(0x272e36,.32)
export const honey=timber(0xb5804e,true)
export const cool=light(0xb9eaff,1.783,.624)
export const ink=paint(0x11151d)
const accents=[0x162640,0x262934,0x164245,0x284037,0x415636,0x543626,0x103045,0x0e2940,0x562110,0x131c34]
const glow=[0x82cfff,0xffca77,0x77e5db,0xa6cb6d,0xffffbc,0xffc789,0x65d1f1,0x91cdff,0xff9040,0x65b9ff]
const pi=Math.PI
/** Rotate drafting space about the visitor's line of sight. Local +Z
 * becomes the front of the display on both sides of the aisle. */
export function inBay(m:Fabric,index:number,inner:boolean,build:(m:Fabric)=>void){
  const first=m.data.length
  build(m)
  const [x,z]=position(index,inner)
  m.place(x,0,z,(inner?0:pi)-bays[index],1,first)
}

/** A luminous floor reveal surrounds a durable plinth. */
export function plinth(m:Fabric,x:number,z:number,w:number,d:number,h:number,top:Surface=plaster,side=graphite){
  m.prism(rounded(x,z,w-.24,d-.24,.201),.018,.197,side)
  m.prism(rounded(x,z,w-.09,d-.09,.246),.123,.057,soft)
  m.prism(rounded(x,z,w,d,.267),.166,h-.201,side,top,true)
  m.prism(rounded(x,z,w+.021,d+.021,.281),h-.065,.065,top)
}
export function interfaceStand(m:Fabric,x:number,z:number,id:number,a=0){
  const k=m.data.length
  m.box(0,.019,0,.633,.043,.431,dark)
  m.box(0,.047,0,.339,1.09,.122,steel)
  m.box(0,.166,.065,.068,.874,.009,cool)
  const p=m.data.length
  m.box(0,-.272,0,.856,.557,.071,ink,0,true)
  m.sign(-.122,-.213,.036,.482,.431,illustration(id,.852))
  m.sign(.226,-.177,.037,.124,.144,illustration((id+1)%16,.617))
  for(let j=0;j<5;j++)m.box(.222,.151-j*.034,.038,.164-.044*(j%3),.009,.004,cool)
  const v=m.data
  for(let j=p;j<m.data.length;j+=12)for(const a of [j+1,j+4]){
    const y=v[a],z=v[a+1]
    v[a]=y*.56+z*.82849;v[a+1]=z*.56-y*.82849
  }
  m.place(0,1.167,.043,0,1,p)
  m.place(x,0,z,a,1,k)
}
export function exhibitBay(m:Fabric,index:number,h:number){
  const a=bays[index],label=topic[index],image=experiment[index]
  const hue=paint(accents[index]),lamp=light(glow[index],1.342,.61)
  const b=index===4||index===5?.189:.214
  // A pair of segmented walls provides backdrops without closing the
  // peripheral views onto the landscaped courtyard and the city.
  for(const inner of [true,false]){
    const r=inner?38.253:60.886
    const span=inner?b:b*.856
    const from=a-span,to=a+span,s=inner?1:-1
    const length=index%2===0?h:4.198
    arc(m,.009,length,r,.373,from,to,hue,14)
    arc(m,.036,.281,r,.527,from,to,graphite,14)
    for(const y of [.317,length-.244]){
      arc(m,y,.052,r,.462,from,to,lamp,14)
    }
    arc(m,length-.113,.133,r,1.274,from,to,dark,14,steel,true)
    const facing=r+.209*s
    // Place the title onto the central section, with matching wall
    // photography outside it. Repeat the image on the outer face as
    // a cue for visitors coming from the glass walkway.
    if(inner){
      panorama(m,1.342,1.817,facing,a-.095,a+.095,screen(index===7?224:label,.698),10,false)
      for(const side of [-1,1]){
        const start=a+side*.114
        const end=a+side*(span-.012)
        panorama(m,.634,3.106,facing,Math.min(start,end),Math.max(start,end),illustration(side===1?image:experiment[index^1],.551),5,false)
      }
    }else{
      panorama(m,.487,length-.963,facing,a-.073,a+.073,illustration(image,.646),12,true)
      for(const sign of [-1,1]){
        for(let j=0;j<15;j++){
          const q=a+(.081+(span-.09)*j/14)*sign
          m.rod(pol(r-.271,q,.038),pol(r-.271,q,length-.13),.117,index%2?honey:steel)
        }
      }
    }
    const rear=r-.215*s
    panorama(m,1.193,1.628,rear,a-3.23/r,a+3.23/r,screen(label,.255),10,inner)
    for(let j=0;j<5;j++){
      const q=a+(j-2)*span*.37,p=radial(r+1.31*s,q)
      spot(m,p[0],h,p[1],.111)
    }
    for(const edge of [from,to]){
      const p=radial(r+s*1.873,edge)
      m.cylinder(p[0],.01,p[1],.136,h,9,graphite)
      m.cylinder(p[0],.417,p[1],.141,2.941,9,lamp)
      m.rod(pol(r,edge,3.783),pol(r+s*1.902,edge,3.783),.114,graphite)
    }
  }
  const middle=a-.182
  const [x,z]=radial(49.56,middle)
  hangingSign(m,x,3.442,z,h,4.997,label,pi/2-middle)
  for(const [r,q] of [[47.792,a-.113],[51.631,a+.154]]){
    arc(m,.027,.013,r,.122,a-b,a+b,hue,19)
    const [x,z]=radial(r,q)
    interfaceStand(m,x,z,image,(r>49?pi:0)-q)
  }
  for(const r of [43.414,56.146]){
    const [x,z]=radial(r,a)
    m.ring(x,h-.148,z,4.358,.179,.149,36,graphite)
    m.ring(x,h-.164,z,4.317,.078,.111,36,lamp)
    for(let k=0;k<8;k++){
      const q=k*TAU/8
      spot(m,x+3.713*Math.sin(q),h,z+3.713*Math.cos(q),.112)
    }
  }
}
