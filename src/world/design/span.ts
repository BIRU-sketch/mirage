import {Fabric,metal,light,stone,tile,pane,type Surface} from './fabric.ts'
import type {Crossing} from '../spans.ts'
import {hangingSign} from './offices.ts'

const spine=metal(0x293846,.38),silver=metal(0xaeb6bc,.45),shade=pane(0x416679,3.514,2)
const low=light(0xffd894,1.716,.716),high=light(0xffebcf,2.09,.804)

/** The floor and balustrades track the actual difference in landing
 * heights. Exterior glazing is single sided so the city remains visible. */
export function skywalk(m:Fabric,span:Crossing){
  const {gate:{x,z,y=0,a=0,w,h},length:d,rise}=span,k=m.data.length
  const half=w*.5+.096,deck=tile(0xa6a4a1,1.179)
  const sheet=(start:number,end:number,t:number,s:Surface,reverse=false)=>{
    if(reverse)[start,end]=[end,start]
    m.quad([start,t,0],[start,t+rise,d],[end,t+rise,d],[end,t,0],s,Math.abs(end-start),d)
  }
  sheet(-half,half,.024,deck)
  sheet(-half,half,-.452,spine,true)
  sheet(-half,half,h+.037,stone(0xcac8c6),true)
  sheet(-half,half,h+.413,silver)
  const n=Math.max(3,Math.round(d/1.581))
  for(const s of [-1,1]){
    const u=s*half
    sheet(s*(half-.323),s*(half-.261),.032,low,s<0)
    sheet(s*(half-.556),s*(half-.451),h+.019,high,s>0)
    const outer=(bottom:number,top:number,surface:Surface)=>{
      const b=s>0?0:1,e=1-b
      m.quad([u,bottom+rise*b,d*b],[u,top+rise*b,d*b],[u,top+rise*e,d*e],[u,bottom+rise*e,d*e],surface,d,top-bottom)
    }
    outer(-.46,.203,spine)
    outer(.2,h-.08,shade)
    outer(h-.081,h+.426,silver)
    m.rod([u,.021,0],[u,.021+rise,d],.382,spine)
    m.rod([u,h-.031,0],[u,h-.031+rise,d],.197,silver)
    m.rod([u-s*.155,1.074,0],[u-s*.155,1.074+rise,d],.084,silver,6)
    m.rod([u,.741,0],[u,.741+rise,d],.057,spine)
    for(let i=0;i<=n;i++){
      const b=i/n
      m.box(u,rise*b-.415,d*b,.183,h+.831,.128,silver)
      m.box(u-s*.09,rise*b+.138,d*b,.073,h-.229,.048,spine)
    }
  }
  for(let i=0;i<=n;i+=2)m.box(0,i/n*rise+h-.097,d*i/n,w+.13,.142,.129,spine,0,true)
  for(const b of [0,1]){
    hangingSign(m,0,h+rise*b-.732,(d+.793)*b-.396,h+.072+rise*b,2.286,318)
    for(const s of [-1,1])m.box((w*.5-.075)*s,rise*b+.103,d*b,.064,h-.16,.063,low)
  }
  m.place(x,y,z,a,1,k)
}
