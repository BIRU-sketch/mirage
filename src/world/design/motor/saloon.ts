import {Fabric,type Vec,type Surface,metal,paint} from '../fabric.ts'
import {smooth} from '../../geo.ts'
import {coachwork,type Body,type Side,type End} from './coachwork.ts'
import {commuter} from './commuter.ts'
import {greenhouse,mirror,type House} from './glasshouse.ts'
import {blend,grid,seq,trim,shell,gasket,groove,satin,chrome,vents,main,low,stop,reflex,amber,plate} from './surface.ts'

// A tapered fastback and a taller electric crossover share a platform.
// The axle, windscreen, overhangs and greenhouse profiles are independent.
export function saloon(ev=false,mid=false){
  const m=new Fabric()
  const l=ev?2.341:2.238,span=ev?1.966:1.872,roof=ev?1.656:1.438
  const axles:[number,number]=ev?[-1.458,1.476]:[-1.377,1.408]
  const deck=(x:number)=>(ev?1.031:.919)-.032*x-.126*smooth(.981,l+.021,x)+.041*smooth(-l,-1.83,x)
  const body:Body={length:l*2,width:span,axles,radius:ev?.378:.338,clearance:ev?.216:.167,
    corner:ev?.294:.323,style:ev?1:0,clad:ev,deck}
  const columns=ev?[0,.108,.266,.294,.533,.578,.921,.936,1]:[0,.157,.205,.224,.482,.527,.915,.937,1]
  const glass:House={
    span:v=>[
      ev?-2.068+.362*v-.084*Math.sin(v*Math.PI):-1.845+.768*v-.101*Math.sin(v*Math.PI),
      ev?1.288-.66*v+.053*Math.sin(v*Math.PI):1.213-.836*v+.063*Math.sin(v*Math.PI)],
    edge:v=>(ev?.873:.816)-.139*v+.024*Math.sin(v*Math.PI),
    frontBow:.168,rearBow:.136,
    y:(x,v)=>blend(deck(x)+.023,roof-.065-.035*(x+.345)**2,v),
    pillars:columns,slots:[-1,6,-2,6,-2,1,-2,-1],panorama:ev,
  }
  if(mid)return commuter(m,body,glass)
  const {side,end}=coachwork(m,body),h=greenhouse(m,glass)
  for(const k of [-1,1]){
    mirror(m,h.side(k,.856,.132),k,shell,ev?1.08:1)
    const a=h.side(k,columns[1],0)[0],b=h.side(k,columns[5],0)[0],c=h.side(k,columns[6],0)[0]
    const foot=ev?.283:.227
    for(const [i,x] of [a,b,c].entries()){
      const hem=i===0?(ev?-.996:-.922):i===2?(ev?.962:.937):x+.035
      const line=seq(8).map(t=>side(blend(hem,x,t)-.053*Math.sin(t*Math.PI),blend(foot,deck(x),t),k,.0042))
      if(i===0){
        // The rear door closes into the top of the wheel arch.
        line.splice(0,4,side(hem,foot,k,.009),side(hem-.005,.451,k,.009),side(hem-.085,.65,k,.009))
      }
      trim(m,line,.006,paint(0x363132),3)
      if(i===2)continue
      const u=x+.18,y=deck(u)-.129,body=side(u,y,k,.014)
      m.box(u,y-.016,body[2],.186,.034,.009,paint(0x4c4949))
      m.box(u+.014,y-.009,body[2]+k*.009,.174,.023,.015,chrome)
    }
    trim(m,seq(9,-1.2,1.304).map(x=>side(x,deck(x)-.072,k,.004)),.011,ev?chrome:shell)
    trim(m,seq(6,1.262,l-.158).map(x=>[x,deck(x)+.047,k*(.626-.103*(x-1.26))]),.006,groove)
    if(ev){
      const p=side(-1.576,.917,k,.018)
      m.sign(p[0],p[1]-.047,p[2],.133,.088,satin,k>0?0:Math.PI)
    }
  }
  const aerial=h.cap(.136,0,.004)
  m.rod(aerial,[aerial[0]-.079,aerial[1]+.076,0],.074,groove,6,.014,true)
  fascia(m,l,ev,end,side)
  return m
}

function fascia(m:Fabric,l:number,ev:boolean,end:End,side:Side){
  const high=ev?.121:0
  for(const k of [-1,1]){
    // A continuous trim follows the bumper, including its rounded ends.
    const across=(z0:number,z1:number,y:(t:number)=>number,height:(t:number)=>number,
      offset:number,paint:Surface,n=8)=>{
      const at=(t:number,v:number)=>end(blend(z0,z1,t),y(t)+v*height(t),k,offset)
      grid(m,seq(n),[0,1],at,paint,(z0<z1)===(k>0))
    }
    const rear=k<0
    const belt=(rear?.747:.612)+high
    const lower=(rear?.21:.203)+high*.44
    const lip=ev?.905:.846
    across(-lip,lip,()=>lower-.063,()=>.101,.031,groove,24)
    across(-lip*.84,lip*.84,()=>lower-.054,()=>.018,.036,ev?satin:chrome,16)
    if(!rear){
      across(-.53,.53,t=>lower-.015+.09*Math.abs(t*2-1)**7,t=>.251-.077*Math.abs(t*2-1)**4,.022,vents,16)
      across(-.684,.684,t=>belt-.05+.049*(t*2-1)**2,()=>.083,.028,gasket,14)
      across(-.67,.67,t=>belt-.021+.047*(t*2-1)**2,()=>.016,.032,main,14)
      for(let i=-2;i<=2;i++){
        const yy=lower+.122+i*.046
        across(-.393,.393,t=>yy-.012*Math.sin(Math.PI*t),()=>.009,.029,satin)
      }
    }else{
      across(-.799,.799,t=>belt-.037+.047*(t*2-1)**2,()=>.088,.027,groove,22)
      across(-.787,.787,t=>belt-.024+.046*(t*2-1)**2,()=>.034,.036,reflex,22)
      across(-.667,.667,t=>belt+.009+.046*(t*2-1)**2,()=>.012,.043,stop,16)
      across(-.564,.564,t=>belt-.209+.031*(t*2-1)**2,()=>.017,.027,chrome)
      across(-.424,.424,()=>lower-.004,()=>.078,.038,vents)
    }
    for(const s of [-1,1]){
      const z0=(rear?.483:.461)*s,z1=lip*s
      const y=(t:number)=>belt-.067+.069*t*t
      across(z0-.017*s,z1,t=>y(t)-.013,t=>.151-.046*t,.041,gasket)
      across(z0,z1,y,t=>.131-.052*t,.048,rear?reflex:metal(0x64717a,.85))
      for(let i=0;i<3;i++){
        const start=blend(z0,z1,i*.206+.067)
        const h=y(i*.206+.131)
        across(start,start+.044*s,t=>h+.023+.014*t,()=>.038,.056,rear?stop:low,2)
      }
      across(z0,z1,t=>y(t)+.107-.048*t,()=>.018,.063,rear?stop:main)
      across(z1-.079*s,z1,t=>y(.81+t*.19)+.012,()=>.031,.056,rear?stop:amber,3)
      if(rear){
        across(s*.529,s*.766,t=>lower+.094+.019*t,()=>.036,.023,reflex)
      }else{
        across(s*.598,s*.784,t=>lower+.004+.108*t,t=>.219-.083*t,.023,vents)
        across(s*.708,s*.802,t=>lower+.078+.095*t,()=>.021,.039,main)
      }
      const fin=side(k*(l-.367),belt+.08,s,.009)
      trim(m,[end(z1,belt+.048,k,.042),fin],.026,rear?reflex:chrome)
    }
    for(const s of [-1,1]){
      const tip=k*(l+.078)
      m.rod([tip,belt+.069,0],[tip,belt+.017,s*.05],.018,chrome,6)
      m.rod([tip,belt-.028,0],[tip,belt+.017,s*.05],.018,chrome,6)
    }
    plate(m,k,k*(l+.056),rear?belt-.373:lower+.063)
  }
}
