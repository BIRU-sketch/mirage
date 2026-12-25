import {Fabric,type Draft,type Surface,type Vec,TAU,grass,stone,pool,metal,light,tile} from './fabric.ts'
import {hedge,palm,rosette} from './planting.ts'
import {flight,cascades,level,end,foot,hall} from '../africaHall.ts'
import type {Relief} from '../geo.ts'

const white=stone(0xe5dcca),basalt=stone(0x706458,.412),granite=stone(0x7f776b,.26)
const court=tile(0x847f74,.74),stair=tile(0xb5afa4,.584)
const green=grass(0x416529),chrome=metal(0xb8b5a7,.67),steel=metal(0x553b2a,.43)
const water:Surface=[8,0x569197,5,0],spill:Surface=[8,0x88b7b1,3,0],ribbon=light(0xffce88,1.421,.052)
const {stairs,rise,start,run,tread}=flight

function channel(m:Fabric,t:Fabric,f:Fabric,v:number,high:number,low:number,k:number){
  const a=v+.356,b=v+run+(k===cascades-1?-.131:.094)
  m.box(0,-12,(a+b)*.5,8.058,12+low+.097,b-a+.17,basalt)
  t.box(0,low+.069,(a+b)*.5,7.841,.197,b-a+.135,water)
  // Falling sheet over the pale sill at the top of the basin.
  const edge:Vec[]=[[-3.88,high+.266,v-.38],[-3.88,high+.269,v+.166],
    [-3.88,high+.16,v+.346],[-3.88,high-.12,v+.447],[-3.88,low+.19,v+.66]]
  const across=([x,y,z]:Vec):Vec=>[-x,y,z]
  for(let j=1;j<edge.length;j++){
    const a=edge[j-1],b=edge[j]
    t.quad(across(b),across(a),a,b,spill,7.76,a[1]-b[1],0,b[1]-low-1.041)
  }
  m.box(0,low-.23,v-.142,8.312,high-low+.418,.63,granite)
  if(!k)t.box(0,high+.031,v-.411,8.22,.39,.227,white)
  for(const s of [-1,1]){
    m.box(s*4.094,low-1.457,v+run*.5,.49,1.823,run+.179,granite)
    t.box(s*4.094,high-.047,v+.028,.479,.437,.563,white)
    const rail=(x:number,h:number,y:number,width:number,material:Surface)=>{
      const z=v-.143,w=v+stairs*tread
      const face=(x:number,dir:number)=>{
        const a:Vec=[x,high+h,z],b:Vec=[x,high+y,z],c:Vec=[x,low+y,w],d:Vec=[x,low+h,w]
        if(dir>0)t.quad(a,b,c,d,material,run,1)
        else t.quad(d,c,b,a,material,run,1)
      }
      face(x+width*.5,1)
      face(x-width*.5,-1)
      t.quad([x+width*.5,low+y,w],[x+width*.5,high+y,z],[x-width*.5,high+y,z],[x-width*.5,low+y,w],material,width,run)
      t.box(x,low+h,(w+v+run)*.5,width,y-h,v+run-w+.04,material)
    }
    rail(s*4.171,-.547,.276,.415,white)
    rail(s*9.139,-.528,.148,.347,white)
    for(let j=0;j<stairs;j++){
      const z=v+(j+.5)*tread,y=high-(j+1)*rise
      t.box(6.806*s,y-1.71,z,4.928,1.71,tread+.011,stair)
      f.box(6.806*s,y-.059,z+tread*.5,4.901,.061,.074,white)
      if(j===0||j===4){
        f.box(s*8.488,y,z,.048,.95,.051,chrome)
        f.box(s*4.568,y,z,.048,.95,.051,chrome)
      }
    }
    for(const x of [4.568*s,8.488*s]){
      f.rod([x,high+.86,v],[x,low+.86,v+stairs*tread],.061,chrome,6)
      f.rod([x,low+.86,v+stairs*tread],[x,low+.86,v+run],.061,chrome,6)
      f.box(x,low,v+stairs*tread,.047,.865,.051,chrome)
    }
    const gap=run-stairs*tread
    m.box(s*6.794,-12,v+.5*run,4.972,low+11.94,run+.019,basalt)
    t.box(s*6.8,low-.632,v+run-gap*.5,4.886,.632,gap+.032,stair)
    if(k%2===0)f.box(s*9.324,low+.011,v+run-.135,.102,.071,.472,ribbon)
  }
}

export const hallSteps=(terrain:Relief):Draft=>(m,t,f)=>{
  // The circular chamber rises from a continuous plinth. Five stepped
  // beds follow the front of the site inside the two service drives.
  m.box(-1.32,-12,.067,60.12,11.89,56.996,granite)
  m.box(-1.32,-.123,.072,60.143,.123,57.007,court)
  m.box(0,-.157,26.021,51.218,.163,5.306,court)
  for(let i=0;i<cascades;i++){
    const v=start+run*i,high=-i*stairs*rise,low=high-stairs*rise
    channel(m,t,f,v,high,low,i)
    for(const sign of [-1,1]){
      const extra=sign<0?1.671:-1.17
      const w=16.947+extra-i*3.49,h=low+.229
      const u=sign*(9.291+w*.5)
      m.box(u,-12,v+run*.5,w,12+h-.131,run+.139,basalt)
      m.box(u,h-.172,v+run*.5,w,.174,run,green)
      t.box(u,h-.21,v+run,w+.172,.329,.289,white)
      t.box(u,h-.243,v+.21,w+.172,.357,.261,white)
      t.box(sign*(9.291+w),h-1.833,v+run*.5,.245,1.936,run+.181,white)
      t.box(u,h+.02,v+run-.186,w*.972,.139,.091,ribbon)
      // Return the cut face into the side gardens, tapering the stair.
      const edge=sign*(9.29+w),extent=sign*2.612
      m.box(edge+extent*.52,-12,v+run*.46,Math.abs(extent)*1.07,12+h-.369,run*.93,basalt)
      m.box(edge+extent*.52,h-.476,v+run*.46,Math.abs(extent)*1.07,.131,run*.93,green)
      for(let q=0;q<3;q++){
        const z=v+1.038+q*1.49
        t.dome(edge+extent*.517,h-.073,z,1.074,.874,grass(q%2?0x5f7533:0x485c24),8,3,true)
        rosette(f,edge+extent*.609,h-.385,z,.979,1.648,14)
      }
      for(let j=0;j<2;j++){
        const x=sign*9.94,z=v+1.113+j*2.77
        if(w>1.44)hedge(t,[x,h,z],[x+sign*(w-1.273),h,z],1.14,.794,i*143+j+sign,j?0x53702c:i%2?0xbb8523:0x8c4142)
      }
      const n=Math.floor(w/1.7)
      for(let j=0;j<n;j++)rosette(f,sign*(10.13+(w-1.68)*((j+.5)/n)),h-.096,v+2.491,.864,1.173,10)
    }
  }
  m.box(0,-12,end+1.246,18.77,12+foot-level-.11,2.51,basalt)
  m.box(0,foot-level-.112,end+1.24,18.804,.113,2.527,stair)
  t.box(0,foot-level,end+.034,8.14,.481,.376,white)
  t.box(0,foot-level+.487,end+.034,8.21,.083,.457,granite)
  // Blend the final landing into the avenue sidewalk. The mitred stair
  // edges have independent ground heights on the cross slope.
  for(let j=0;j<9;j++){
    const v=end+2.745+j*.429
    for(const s of [-1,1]){
      const x=s*4.481
      const ground=Math.max(
        hall.ground(terrain,x-4.44,v),
        hall.ground(terrain,x+4.44,v),
      )-level+.043
      const y=Math.max(ground,foot-level-(j+1)*.166)
      t.box(x,y-1.36,v,8.998,1.36,.444,stair)
      t.box(s*9.169,y-.771,v,.33,1.29,.468,white)
    }
  }
  for(const s of [-1,1]){
    for(let j=0;j<3;j++){
      const z=-2.161+j*9.531
      const x=s*27.31
      t.cylinder(x,-.128,z,1.734,.592,16,basalt,green)
      palm(t,x,.421,z,8.11+1.016*(j%2))
      for(let k=0;k<7;k++)rosette(f,x+Math.cos(k*TAU/7)*1.077,.43,z+Math.sin(k*TAU/7)*1.077,.778,.911,11)
    }
    for(let j=0;j<10;j++){
      const x=s*(10.047+j*1.801)
      f.box(x,-.11,28.35,.072,1.011,.072,chrome)
      if(j%3===0)f.box(x,.906,28.35,.203,.117,.201,ribbon)
    }
    t.box(s*18.13,.889,28.35,16.52,.058,.061,chrome)
    t.box(s*18.13,.397,28.35,16.52,.038,.038,chrome)
    t.box(s*29.72,0,12.188,.961,.85,31.365,granite)
    t.box(s*29.72,.844,12.193,1.05,.168,31.359,white)
  }
}
