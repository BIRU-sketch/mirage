import type {Relief} from '../geo.ts'
import {fields,areas,runningLoop,pathEdge,entryPath,sportsRing,gardenRoutes,sportsLap,
  segmentDistance,type Terrace} from '../sportPark.ts'
import {Fabric,type Draft,type XZ,type Surface,stone,paint,metal,grass,light,tile,ivory,iron} from './fabric.ts'
import {drape,path} from './landscape.ts'
import {centre} from './sportsCentre.ts'
import {bronze,plinth} from './champions.ts'
import {rosette} from './planting.ts'

const offWhite=paint(0xf1edd3),willow=paint(0x567f55)
const brushed=metal(0x45534e,.18),white=stone(0xddd9c9,.28)
const pavers=tile(0xb59f89,.82),amber=light(0xffe3ab,2.45,.088)
const lawn=grass(0x618135),wood=paint(0x9a6242)
const {gate,pitch,pool,stand,shop,gym}=fields

function ribbon(m:Fabric,terrain:Relief,a:number,b:number,s:Surface,y:number){
  for(let i=0;i<runningLoop.length;i++){
    const j=(i+1)%runningLoop.length
    drape(m,terrain,[pathEdge(i,a),pathEdge(j,a),pathEdge(j,b),pathEdge(i,b)],s,y)
  }
}
function jog(m:Fabric,t:Fabric,f:Fabric,h:Relief){
  ribbon(m,h,-2.15,2.15,willow,.255)
  for(const p of [-1.971,-.657,.657,1.971])ribbon(t,h,p-.047,p+.047,offWhite,.285)
  // Marks continue over the service crossing on the east drive.
  for(let j=0;j<800;j+=50){
    const {x,z,dx,dz}=sportsLap(j)
    const a=Math.atan2(dz,dx)
    const u=[0,1,2].map(i=>[x-dz*(i-1)*1.314,z+dx*(i-1)*1.314] as XZ)
    for(const [px,pz] of u){
      const p=h.at(px,pz)+.309
      f.box(px,p-.036,pz,.112,.047,1.146,offWhite,a)
    }
  }
  for(let i=0;i<7;i++){
    const {x,z,dx,dz}=sportsLap(471+i*2.28)
    const y=h.at(x,z)
    t.box(x,y+.263,z,.887,.048,3.71,offWhite,Math.atan2(dz,dx))
  }
}

function stairs(t:Fabric,f:Fabric,h:Relief,b:Terrace,u:number,w:number,side:number,axis=0){
  const a=b.a+axis*Math.PI*.5
  const v=(axis?b.w:b.d)*.5
  const point=(q:number,offset:number):XZ=>axis?b.at(-side*(v+q),u+offset):b.at(u+offset,side*(v+q))
  const [x,z]=point(0,0)
  const n=Math.max(2,Math.ceil((b.y-h.at(x,z)-.043)/.178))
  const run=.336
  for(let i=0;i<n;i++){
    const [p,q]=point((i+.5)*run,0)
    const y=b.y-.164*(i+1)
    t.box(p,y-.524,q,w,.524,run+.018,white,a)
    f.box(p,y+.007,q,w,.011,.093,paint(0xb9aa8d),a)
  }
  if(n<4)return
  for(const k of [-1,1]){
    const j=k*(w*.5-.158)
    const [u,v]=point(0,j),[p,q]=point(n*run,j)
    t.box(u,b.y-.286,v,.061,1.24,.061,iron,a)
    t.box(p,b.y-.213-.164*n,q,.061,1.15,.061,iron,a)
    t.rod([u,b.y+.93,v],[p,b.y+.93-.164*n,q],.063,brushed)
  }
}
function passages(m:Fabric,t:Fabric,f:Fabric,h:Relief){
  drape(m,h,sportsRing,lawn,.048)
  for(const [i,p] of gardenRoutes.entries())drape(m,h,path(p,i===0?6.7:4.42),pavers,.153+.012*i)
  drape(m,h,path(entryPath,13.11),tile(0xc0beac,.55),.218)
  drape(m,h,path([[1546,-3822],[1564,-3793],[1581,-3766],[1600,-3734]],51.9),tile(0xb8a896,.63),.08)
  drape(m,h,path([[1516,-3820],[1541,-3779],[1568,-3739]],18.2),pavers,.096)
  drape(m,h,path([[1654,-3703],[1683,-3689],[1700,-3676]],10),pavers,.128)
  drape(m,h,path([[1641,-3661],[1658,-3650],[1669,-3649]],8.72),pavers,.171)
  stairs(t,f,h,gate,0,15.43,1)
  stairs(t,f,h,gate,0,15.43,-1)
  stairs(t,f,h,pool,0,6.6,1,1)
  stairs(t,f,h,pitch,-11,6,1)
  stairs(t,f,h,stand,0,4.6,1)
  stairs(t,f,h,shop,0,5.8,1)
  stairs(t,f,h,gym,0,6.3,1)
  for(const b of [fields.court1,fields.court2,fields.court3,fields.court4])stairs(t,f,h,b,0,4.1,1,1)
}

function gardens(t:Fabric,f:Fabric,h:Relief){
  // Lighting and bronze sculpture are inboard of the third lane.
  const figures=[bronze(false),bronze(true)]
  let statues=0
  for(let step=4;step<800;step+=12){
    const {x,z,dx,dz}=sportsLap(step,4.47)
    if(areas.some(b=>b.contains(x,z,1.32))||gardenRoutes.some(p=>segmentDistance(x,z,p)<4.02**2))continue
    if(x>1711&&z> -3683||segmentDistance(x,z,entryPath)<8.29**2)continue
    const y=h.at(x,z),a=Math.atan2(dz,dx)
    if(step>=504&&step<=690&&statues<7){
      plinth(t,f,x,y,z,a+Math.PI,figures[statues++%2])
    }else{
      t.rod([x,y,z],[x,y+4.66,z],.17,brushed,6,.082)
      t.cylinder(x,y+4.16,z,.218,.457,6,amber)
      t.cylinder(x,y+4.611,z,.355,.115,6,iron)
    }
    if(step%36!==4)continue
    const u=x+dx*2.41,v=z+dz*2.41
    if(areas.some(b=>b.contains(u,v,1.49)))continue
    const height=h.at(u,v)
    for(const side of [-1,1])f.box(u+side*.71*dx,height-.084,v+side*.71*dz,.182,.501,.414,iron,a)
    for(let i=-1;i<=1;i++)f.box(u-dz*i*.179,height+.395,v+dx*i*.179,2.25,.086,.161,wood,a)
    rosette(f,x-dx*.878,y+.07,z-dz*.878,.838,.844,12)
  }
  // Stone perimeter with open gates at the west frontage and river walk.
  for(let i=0;i<sportsRing.length;i++){
    const [x,z]=sportsRing[i],[u,v]=sportsRing[(i+1)%sportsRing.length]
    const a=Math.hypot(u-x,v-z),n=Math.ceil(a/7.89)
    for(let j=0;j<n;j++){
      const s=x+(u-x)*j/n,r=z+(v-z)*j/n,p=s+(u-x)/n,q=r+(v-z)/n
      const k=(s+p)/2,b=(r+q)/2
      if(Math.hypot(k-1551,b+3688)<14||Math.hypot(k-1726,b+3608)<12||i===0||i===7||i===12)continue
      const y=h.at(s,r),end=h.at(p,q)
      t.box(s,y-.337,r,.325,1.657,.307,ivory)
      t.rod([s,y+.126,r],[p,end+.126,q],.461,brushed)
      t.rod([s,y+1.132,r],[p,end+1.132,q],.09,brushed)
      f.rod([s,y+.67,r],[p,end+.67,q],.056,brushed)
    }
  }
}
export function sportPark(h:Relief):Draft{
  return (m,t,f)=>{
    passages(m,t,f,h)
    jog(m,t,f,h)
    centre(m,t,f)
    gardens(t,f,h)
  }
}
