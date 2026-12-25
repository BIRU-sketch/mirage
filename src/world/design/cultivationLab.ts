import {Fabric,light,paint,metal,stone,timber,iron,TAU,ivory,brass,type Surface,type Vec} from './fabric.ts'
import {ink,plinth,plaster,steel,honey,cool,graphite} from './exhibitBay.ts'
import {worldModel} from '../labPlan.ts'
import {crystal,caption} from './exhibition.ts'
import {random} from '../movement.ts'
import {rosette} from './planting.ts'
import {buna,jebena} from './buna.ts'
import {mesob,decor} from './furnishings.ts'

const green=paint(0x41622b),leaf=paint(0x528443),midrib=paint(0x86a052),stem=timber(0x63382b)
const soil=stone(0x4a301b),ripe=paint(0xcb2421),cherry=paint(0x86201e)
const straw=paint(0xe2ba63),teff=paint(0xc78f36),olive=paint(0x778446)
const blue=metal(0x356179,.356),cloud=light(0xdcf6ff,1.247,.748)

/** A luminous Earth is shared with the orrery. Its shell is a solid
 * display with a white base and a latitude scale embedded in the floor. */
export function climateSphere(m:Fabric){
  const {x,y,r}=worldModel
  m.cylinder(0,.018,0,3.365,.132,56,graphite,plaster)
  m.ring(0,.151,0,3.207,.064,.021,56,cool)
  m.cylinder(0,.149,0,1.419,.421,32,plaster)
  m.lathe(0,0,[[1.32,.554],[1.296,.616],[1.223,.664],[.911,.698],[.826,.782],[.547,.879]],28,plaster)
  m.ring(0,.791,0,.74,.116,.069,32,cool)
  m.dome(x,y,0,r*.979,r*.979,blue,24,12,true)
  for(let k=0;k<72;k++){
    const a=TAU*k/72
    m.box(Math.sin(a)*2.99,.148,Math.cos(a)*2.99,.026,.016,k%3?.116:.312,blue,-a)
  }
  for(const s of [-1,1]){
    for(let i=0;i<15;i++){
      const x=(4.183+i*.204)*s
      const y=.561+(i*.088+.38*Math.sin(i*5.39+s)+.19*Math.cos(i*8.71))*(s===1?1.58:.942)
      m.box(x,.016,-1.14,.18,y,.491,i<6?blue:i<11?olive:cherry)
      m.box(x,y+.026,-1.14,.18,.023,.491,cloud)
    }
  }
}

export function orchard(m:Fabric){
  plinth(m,0,0,12.416,4.13,.578,soil,honey)
  for(let i=0;i<5;i++){
    const x=(i-2)*2.196,z=i%2?.593:-.49
    const h=1.695+random(i*971+981)*1.1
    m.rod([x,.567,z],[x+.051,.611+h,z],.194,stem,7,.059)
    for(let j=0;j<6;j++){
      const a=j*2.401+i*53.48,r=1.241-.109*j
      const y=.817+(j+1)*(h-.173)/7
      const point=(u:number,v=0):Vec=>[x+Math.cos(a)*u+v*Math.sin(a),y+u*.353,z+Math.sin(a)*u-v*Math.cos(a)]
      m.rod(point(0),point(r),.063,stem,5,.019)
      rosette(m,...point(r),r*.612,.524,9,.747)
      rosette(m,...point(r*.62),r*.438,.398,6,.642)
    }
  }
  for(let j=0;j<14;j++){
    const x=(j-6.5)*.772
    rosette(m,x,.551,1.524,.415,.423+(j%3)*.13,9)
  }
}

export function coffeePlant(m:Fabric){
  plinth(m,0,0,6.457,4.211,.543,soil,honey)
  // Wavy opposite leaves, branches with clustered cherries and small
  // unripe fruit, on enlarged botanical models.
  for(const s of [-1,1,0]){
    const begin=m.data.length
    m.rod([0,0,0],[.064,3.27,0],.124,stem,8,.037)
    for(let j=0;j<9;j++){
      const a=j*2.362+s*.321
      const point=(u:number,b:number,h=0):Vec=>[.049+Math.cos(a)*u+Math.sin(a)*b,.569+j*.294+h+.249*u,Math.sin(a)*u-Math.cos(a)*b]
      const len=1.264-.068*j
      m.rod(point(0,0),point(len,0),.043,green,5,.021)
      for(let t=0;t<3;t++){
        const r=len*(.333+.289*t)
        for(const side of [-1,1]){
          const key=side*721+j*409+t*187+s*41
          const length=.684+.207*random(key)
          const reach=.454+.439*random(key+3)
          const width=.272+.146*random(key+14),roll=.237*(random(key+31)-.5)
          const tilt=.47*(random(key+12)-.51)
          const section=(f:number,b=0):Vec=>{
            const sin=Math.sin(f*Math.PI)
            const w=width*.5*(sin**.81)*b*(1+.102*Math.sin(f*21+key))
            return point(r+f*length*reach+w*.79,side*(f*length*.624-w*reach),
              .136*sin-f*f*.157+tilt*f+roll*sin*b-.052*Math.abs(b)*sin)
          }
          for(let i=0;i<6;i++){
            const u=i/6,v=(i+1)/6
            const a=section(u),e=section(v)
            for(const b of [-1,1]){
              const c=section(u,b),d=section(v,b)
              const mat=b===1?(j>5?leaf:green):paint(j>5?0x73973b:0x385b23)
              if(i!==0){m.triangle(a,c,e,mat);m.triangle(e,c,a,mat)}
              if(i!==5){m.triangle(e,c,d,mat);m.triangle(d,c,e,mat)}
            }
            if(i>0&&i<5)m.quad(section(u,-.024),section(u,.024),section(v,.024),section(v,-.024),midrib)
          }
          if(t===2)continue
          const [px,py,pz]=point(r+.038,.059*side,-.081)
          m.dome(px,py,pz,.079,.106,j>6?olive:side>0?ripe:cherry,7,3,true)
        }
      }
    }
    m.place(s*1.916,.543,s?-.472:.701,.43*s,s?.763:1,begin)
  }
}

export function grainField(m:Fabric){
  // Slender stalks with arching sprays of seed and paired leaf blades.
  plinth(m,0,0,12.669,4.094,.531,soil,honey)
  for(let i=-6;i<=6;i++){
    for(let j=0;j<19;j++){
      const seed=i*442+j*139,x=i*.926+j%3*.214,z=(j-9)*.201
      const a=random(seed)*TAU,k=.522+random(seed+9)*.583,h=1.518*k
      const p=(r:number,y:number,b=0):Vec=>[x+Math.sin(a)*r+b*Math.cos(a),.531+y,z+Math.cos(a)*r-b*Math.sin(a)]
      const hue=i< -1?green:i===-1?olive:j%3?teff:straw
      m.rod(p(0,-.01),p(.144,h),.036,hue,4,.021)
      for(const s of [-1,1]){
        const A=p(.033,h*.224,s*.02),B=p(.154,h*.589,.176*s),C=p(.105,h*.784,.23*s)
        m.triangle(A,B,C,olive)
        m.triangle(A,C,B,olive)
        const t=p(.187,h+.177*k,.171*s)
        m.rod(p(.145,h-.04),t,.024,hue)
        m.rod(t,p(.364,h+.134*k,.318*s),.057,hue,4,.013)
      }
      m.rod(p(.145,h),p(.249,h+.31*k),.043,hue,4,.011)
    }
  }
}

export function treeNursery(m:Fabric){
  // Vertical nursery under three grow-light rows and a pair of
  // illuminated translucent rainwater stores.
  for(const s of [-1,1]){
    const x=s*3.991
    plinth(m,x,0,4.726,2.19,.279,graphite)
    for(const a of [-1,1])for(const b of [-1,1])m.box(x+2.142*a,.172,b*.901,.089,3.396,.097,steel)
    for(let i=0;i<3;i++){
      const y=.374+i*1.049
      m.box(x,y,0,4.381,.14,1.871,ivory)
      m.box(x,y+.127,0,4.277,.042,1.616,soil)
      for(const a of [-1,1])m.box(x,y+.946,a*.796,4.274,.071,.061,cloud,0,true)
      for(let j=0;j<7;j++)for(const a of [-1,1]){
        rosette(m,x+(j-3)*.577,y+.14,a*.436,.329,.537+random(a*43+j*15+i)*.216,9)
      }
    }
    m.box(x,3.529,0,4.373,.119,1.829,graphite,0,true)
    const u=s*.731
    m.cylinder(u,.017,-1.295,.631,.369,16,graphite)
    m.cylinder(u,.368,-1.295,.48,1.839,16,blue)
    m.ring(u,.377,-1.295,.569,.025,2.44,16,crystal)
    m.cylinder(u,2.813,-1.295,.601,.18,16,graphite)
    m.rod([u,2.929,-1.295],[x,2.929,-1.295],.139,steel,8)
  }
}

export function coffeeCeremony(m:Fabric){
  plinth(m,0,0,9.913,4.811,.321,decor(4,1.113))
  const service=buna(true)
  for(let j=8;j<service.data.length;j+=12)if(service.data[j]===10){
    service.data[j]=0;service.data[j+1]=0x7c4f36;service.data[j+2]=-1
  }
  m.copy(service,0,.329,.026,0,2.023)
  for(const s of [-1,1]){
    const k=m.data.length
    mesob(m,0,0,0)
    m.place(3.343*s,.324,-.208,0,1.592,k)
  }
  for(const x of [-.657,-.194,.262,.697]){
    jebena(m,x,.333,1.664)
    caption(m,x,.093,2.415,.312)
  }
}
