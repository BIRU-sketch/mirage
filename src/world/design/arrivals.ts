import {Fabric,metal,paint,silver,ivory,light,screen,tile,rounded,type Surface} from './fabric.ts'
import {baggageZ,belts,beltHalf,beltRadius,beltLength,baggageAt,deck} from '../terminalPlan.ts'
import {parlourPlant,walnut} from './furnishings.ts'
import {stairs} from './stairs.ts'
import {dark,hangingSign,counter,soft} from './offices.ts'
import {canvas,crystal} from './exhibition.ts'
import {suitcase} from './checkIn.ts'

const bright=light(0xfff4d8,1.621,.839),chrome=metal(0xa4aaaa,.613),rubber=paint(0x323537)
const jet=tile(0x2b3031,.719),ochre=metal(0xb6904f,.39)
const spine=metal(0x8e9090,.411),blue=paint(0x1c3c63)
function carousel(m:Fabric,x:number,z:number,i:number){
  const k=m.data.length
  const rim=(r:number)=>rounded(0,0,2*(beltHalf+r),2*r,r,7)
  const outer=rim(beltRadius+.719),inner=rim(beltRadius-.713),core=rim(beltRadius-1.049)
  m.prism(outer,.023,.581,chrome)
  m.prism(core,.579,.216,spine,chrome)
  m.link(outer,.592,rim(beltRadius+.602),.696,silver)
  m.link(rim(beltRadius+.602),.696,inner,.697,rubber)
  m.link(inner,.695,core,.783,silver)
  m.link(rim(beltRadius+.732),.089,rim(beltRadius+.732),.166,dark)
  for(let j=0;j<200;j++){
    const p=baggageAt(j*beltLength/200)
    m.box(p.x,.697,p.z,.017,.005,1.282,spine,p.a)
  }
  for(const s of [-1,1]){
    m.box(6.97*s,.777,0,.123,1.497,.111,dark)
    m.box(6.97*s,1.976,0,2.181,.626,.163,dark)
    for(const v of [-1,1])m.sign(6.97*s,2.008,.086*v,2.13,.556,screen(176+i,.733),v===1?0:Math.PI)
  }
  m.place(x,0,z,0,1,k)
}
function transfer(m:Fabric){
  const h=deck
  const base=.031
  const finish={tread:metal(0x81857d,.364),nosing:ochre,soffit:chrome,rail:rubber,posts:spine}
  for(const s of [-1,1]){
    const x=s*2.421
    stairs(m,{from:[x,8.965],to:[x,21.693],base,rise:h-base+.014,width:3.517,steps:27},finish)
    for(const i of [-1,1]){
      const u=x+i*1.772
      m.quad([u,.012,8.965],[u,1.027,8.965],[u,h+1.012,21.693],[u,h-.094,21.693],crystal,12.952,1.107)
      m.rod([u,1.021,8.963],[u,h+1.021,21.693],.112,rubber)
      m.rod([u,.921,8.963],[u,h+.921,21.693],.044,bright)
    }
  }
  for(const u of [-6.08,6.08])parlourPlant(m,u,.028,8.023,.453)
}
function waiting(m:Fabric,x:number,z:number,w:number,a:number,material:Surface){
  const k=m.data.length
  m.box(0,.02,0,w,.31,.772,walnut)
  for(let j=0;j<6;j++)m.box(0,.325,-.331+.133*j,w,.113,.103,material)
  for(const s of [-1,1]){
    m.cylinder(s*(w/2+.49),.019,0,.483,.486,8,ivory)
    parlourPlant(m,s*(w/2+.49),.488,0,.274)
  }
  m.place(x,.013,z,a,1,k)
}
/** Meet-and-greet lobby and low, illuminated return hall. */
export function arrivals(m:Fabric){
  const h=deck-.316
  for(let i=-4;i<=4;i++){
    const x=i*19.2
    for(const v of [-46,-18,9,32,52]){
      if(!i&&v===9)continue
      m.cylinder(x,.024,v,.507,h,12,ivory)
      m.cylinder(x,.028,v,.538,.327,12,chrome)
      m.cylinder(x,h-.322,v,.547,.291,12,silver)
      m.cylinder(x,h-.312,v,.552,.047,12,soft)
    }
  }
  for(let j=-11;j<=11;j++){
    const x=j*7.952
    for(const z of [-50,-30,-10,10,30,50]){
      if(z===10&&Math.abs(x)<8.13)continue
      if(z===-30&&Math.abs(Math.abs(x)-17)<2.2)continue
      m.box(x,h-.042,z,.173,.092,17.632,chrome,0,true)
      m.box(x,h-.052,z,.125,.032,17.519,bright,0,true)
    }
  }
  for(const x of [-84,-43.017,-12.18,12.18,43.017,84])m.box(x,.022,0,.431,.008,119.613,jet)
  for(const z of [-52.113,-23.051,-.828,31.174])m.box(0,.023,z,191.455,.009,.462,jet)
  for(const [i,u] of belts.entries())carousel(m,u,baggageZ,i)
  transfer(m)
  for(const s of [-1,1]){
    m.box(55.478*s,.031,-20.617,78.134,h-.032,.469,ivory)
    m.box(55.478*s,.041,-20.352,78.163,.296,.077,chrome)
    for(let j=0;j<6;j++){
      canvas(m,(23.917+j*12.413)*s,.411,-20.369,3.92,2.036,[15,8,4,11,6,13][j],0,walnut,false)
    }
    for(const x of [32.62,59.812,84.812]){
      waiting(m,x*s,-24.221,6.977,0,blue)
      waiting(m,x*s,-6.623,5.741,0,walnut)
      suitcase(m,(x+.181)*s,.033,-7.461,Math.round(x),.17)
      waiting(m,x*s,36.817,6.232,0,blue)
    }
    for(const x of [47.118,72.964]){
      counter(m,x*s,.031,-40.986,9.649,Math.PI,ivory,chrome)
      hangingSign(m,x*s,1.974,-39.118,h,2.782,171,Math.PI)
    }
    hangingSign(m,28.8*s,2.262,-56.004,h,2.196,167)
    hangingSign(m,8.021*s,2.247,-17.943,h,2.101,166)
    hangingSign(m,8.021*s,2.247,31.416,h,2.101,161)
    hangingSign(m,21.221*s,2.215,-32.215,h,2.121,160)
    for(let j=0;j<4;j++){
      const x=(14+j*21.964)*s
      m.box(x,.017,53.753,17.923,2.796,9.768,ivory)
      m.box(x,.055,48.792,17.875,2.515,.127,blue)
      m.sign(x,1.109,48.721,5.736,1.338,screen(j%2?172:161,.633),Math.PI)
      m.box(x,2.717,48.651,17.841,.071,.168,bright,0,true)
    }
  }
}
