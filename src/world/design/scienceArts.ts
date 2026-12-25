import {Fabric,metal,stone,timber,paint,ivory,TAU,iron,brass,light,screen,silver,type Vec} from './fabric.ts'
import {canvas,crystal} from './exhibition.ts'
import {arc,pol,radial} from './radial.ts'
import {bays} from '../labPlan.ts'
import {hangingSign,spot,task} from './offices.ts'
import {inBay,ink,plinth,steel,graphite,plaster} from './exhibitBay.ts'
import {decor,exhibit,parquet} from './furnishings.ts'
import {random} from '../movement.ts'

const pi=Math.PI
const garnet=paint(0x602435),blue=metal(0x114762,.581)
const glow=light(0xffbd5b,1.676,.68),rim=light(0xc6ddff,1.295,.527)
const foil=metal(0xc38846,.547)
const dyes=[0xaa302a,0xef7636,0xefbc37,0xffe78e,0xace192,0x27a985,0x1a8192,0x29578c,0x734582,0xbe4276]

/** Two pleated silk banners illuminated from below. The weave is
 * visible from both faces. The artist's imaginary landscape is made
 * of the undulating selvedges of the two cloths. */
function warp(m:Fabric){
  plinth(m,0,0,14.899,4.147,.246,parquet,graphite)
  for(let j=0;j<2;j++){
    const position=(t:number,f:number):Vec=>{
      const wave=Math.sin(t*24+.384*j),fold=Math.sin(t*187)
      const pick=j===0?t:1-t
      const rise=1.21+1.02*Math.sin(pick*7.07+.67)+.401*Math.cos(13*t)
      const height=(j?3.33:.503)+rise*.443
      const y=j?height*(1-f)+5.222*f:.251+f*(height+.694)
      return [-6.995+13.99*t,y,-.72+j*1.311+.588*wave+.278*Math.cos(15*t+f)+.045*fold]
    }
    for(let i=0;i<144;i++){
      const a=i/144,b=(i+1)/144
      const dye=dyes[Math.min(9,Math.floor(10*(j?1-a:a)))]
      for(let k=0;k<4;k++){
        const q=k/4,p=(k+1)/4,A=position(a,q),B=position(a,p),C=position(b,p),D=position(b,q)
        const s=k===(j?0:3)?decor(1):decor(12,.33,dye)
        m.quad(A,B,C,D,s,.112,1/4,a,q)
        m.quad(D,C,B,A,s,-.112,1/4,b,q)
      }
      m.rod(position(a,j?0:1),position(b,j?0:1),.024,i%3?brass:glow)
    }
  }
  for(const s of [-1,1]){
    m.box(0,.248,s*1.96,14.096,.018,.06,glow)
    m.box(s*7.133,.033,0,.067,5.231,3.341,graphite)
  }
}

function colour(m:Fabric){
  // An array of individual dichroic fins in the light court.
  m.cylinder(0,.019,0,3.562,.137,48,graphite,ink)
  m.ring(0,.128,0,3.496,.087,.064,48,task)
  for(let i=0;i<64;i++){
    const a=i*TAU/64
    const x=2.956*Math.sin(a),z=2.287*Math.cos(a)
    const k=m.data.length
    const h=1.151+1.329*(1+Math.sin(3*a))+.44*Math.sin(a)
    const hue=dyes[Math.floor(i*10/64)]
    m.box(0,.136,0,.181,h,.647,metal(hue,.667))
    m.box(0,h+.151,0,.180,.024,.651,light(hue,1.361,.911))
    m.box(.071,.172,.327,.036,h-.02,.035,light(hue,1.67,.851))
    m.place(x,0,z,.288-a*.5,1,k)
  }
}

function branches(m:Fabric){
  // An original brass canopy, with lamps at the tips.
  m.cylinder(0,.021,0,2.73,.321,36,ink,plaster)
  m.ring(0,.282,0,2.667,.11,.127,36,foil,glow)
  m.lathe(0,0,[[.815,.301],[.419,.572],[.237,1.524],[.156,2.454],[.068,3.261]],14,foil)
  for(let i=0;i<13;i++){
    const a=i*2.4,h=1.625+i*.103
    const seed=139*i+232
    const r=3.489-random(seed+162)
    const pos=(l:number,y:number,w:number):Vec=>[l*Math.sin(a)+w*Math.cos(a),y,l*Math.cos(a)-w*Math.sin(a)]
    const elbow=pos(r*.461,h+.623,0)
    m.rod([0,h,0],elbow,.164,foil,6,.104)
    for(const side of [-1,1]){
      const point=pos(r*.756,h+1.187,side*.512)
      m.rod(elbow,point,.103,foil,6,.079)
      for(let j=0;j<3;j++){
        const tip=pos(r+(j-1)*.454,h+1.554+random(seed+853+j*side)*.638,side*(.262+j*.446))
        m.rod(point,tip,.077,foil,5,.029)
        const y=tip[1]-.341-.765*random(seed+j*41)
        m.rod(tip,[tip[0],y,tip[2]],.018,steel)
        m.dome(tip[0],y,tip[2],.077,.133,i%5?glow:rim,6,3,true)
      }
    }
  }
}

/** An open exhibition on the upper ring. A long, two-sided display
 * of painting, craft and illustration around three sculptural works. */
export function scienceArts(m:Fabric,h:number){
  for(const [index,work] of [colour,warp,branches].entries()){
    const a=bays[index]
    inBay(m,index,false,work)
    const title=[229,231,223][index]
    const p=radial(53.499,a-.117)
    hangingSign(m,p[0],3.562,p[1],h,4.341,title,pi/2-a)
    for(const k of [-1,1]){
      const q=a+k*.138
      const [x,z]=radial(56.437,q)
      m.cylinder(x,.018,z,.268,h,14,graphite)
      m.cylinder(x,.216,z,.329,.084,14,brass)
    }
    const wall=index===1?garnet:index===2?blue:ink
    arc(m,.018,3.497,42.051,.351,a-.216,a+.216,wall,14)
    arc(m,.021,.222,42.051,.502,a-.216,a+.216,graphite,14)
    for(const side of [-1,1]){
      const dir=side>0?0:pi
      for(let k=-1;k<=1;k++){
        const q=a+.134*k
        const [x,z]=radial(42.051+.218*side,q)
        const image=(4+index*5+k+(side>0?1:4))%12
        canvas(m,x,.513,z,4.183,2.362,image,dir-q,brass)
        const r=42.051+1.536*side
        for(let j=-1;j<=1;j++){
          const [u,v]=radial(r,q+j*.046)
          spot(m,u,h,v,.116)
        }
        if(k===0){
          const [u,v]=radial(45.707+.109*side,q)
          if(side>0){
            m.box(u,.013,v,4.971,.442,.747,graphite,-q)
            m.box(u,.443,v,5.068,.086,.846,timber(0xb77b52),-q)
          }
        }
      }
      const r=42.051+.271*side
      arc(m,3.223,.064,r,.061,a-.208,a+.208,glow,14)
    }
  }
}
