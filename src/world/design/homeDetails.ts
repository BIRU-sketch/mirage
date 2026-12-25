import {Fabric,paint,metal,light,rounded,type Surface} from './fabric.ts'
import {cove,opal,flax,graphite,ringLamp,sectional,tableTop} from './contemporary.ts'
import {cushion} from './furnishings.ts'
import {notebooks} from './joinery.ts'
import type {Style} from './homeStyle.ts'

const tau=Math.PI*2
const amber=light(0xffd68e,1.94,1.45),porcelain=light(0xfff5de,1.619,1.39)
const dark=metal(0x24242b,.218)

function bulb(m:Fabric,x:number,y:number,z:number,r:number,casework:Surface,lit=porcelain){
  m.cylinder(x,y+r*.773,z,r*.374,r*.609,8,casework)
  const loft=[[-.945,.31],[-.685,.731],[-.279,.957],[.323,.942],[.702,.726],[.941,.332]]
  m.lathe(x,z,loft.map(([v,u])=>[r*u,y+r*v]),8,lit)
  m.cylinder(x,y-r*.953,z,r*.312,.011,7,lit)
}

/** Centrepiece for a recessed plaster tray, with the drop limited by the
 * available headroom. The small luminous faces also feed the room light. */
export function pendant(m:Fabric,x:number,y:number,z:number,r:number,h:number,s:Style){
  const collection=s.pick(71,5),casework=s.edge
  const high=h-.146
  if(collection===0){
    // Asymmetrical mobile. Each arm carries an opal globe.
    const center=Math.max(y+.149,high-.313)
    m.cylinder(x,center,z,.028,high-center+.074,7,casework)
    m.cylinder(x,high-.032,z,.166,.044,10,graphite)
    for(let j=0;j<6;j++){
      const a=tau*(j+.21)/6,t=center-.041+.026*j
      const k=r*(j%2?.694:1.078),u=x+Math.cos(a)*k,v=z+Math.sin(a)*k
      m.rod([x,t,z],[u,t-.059,v],.032,casework,6)
      bulb(m,u,t-.125,v,.112,casework,j%3?porcelain:amber)
    }
  }else if(collection===1){
    const n=h>2.985?7:4
    m.cylinder(x,high-.059,z,r*.829,.077,15,dark)
    for(let j=0;j<n;j++){
      const u=x+Math.sin(j*2.39)*r*.777,v=z+Math.cos(j*2.39)*r*.777
      const t=high-.241-(high-y-.229)*((j+1)/n)
      m.rod([u,t+.066,v],[u,high,v],.011,casework,4)
      m.cylinder(u,t+.137,v,.046,.066,8,casework)
      m.cylinder(u,t-.004,v,.038,.144,8,j%2?porcelain:amber)
    }
  }else if(collection===2){
    // Crossing linear pendants. Keep wiring vertical and anchored.
    for(let i=0;i<3;i++){
      const angle=i*1.031+.224,v=y+.076*i
      for(const b of [-1,1]){
        const u=x+b*Math.cos(angle)*r*.853,q=z+b*Math.sin(angle)*r*.853
        m.rod([u,v,q],[u,high,q],.011,dark,4)
      }
      m.box(x,v,z,r*2.437,.055,.089,casework,angle,true)
      m.box(x,v-.021,z,r*2.383,.021,.06,opal,angle,true)
    }
  }else{
    ringLamp(m,x,y,z,r,h,casework)
    if(collection===4&&y>2.257)ringLamp(m,x+.153,y-.155,z+.069,r*.614,h,graphite)
  }
}

/** A two-seat timber frame with a continuous curved upholstered back.
 * Local +Z is the front and the lounge camera stays behind the sofa. */
function sofa(m:Fabric,w:number,s:Style){
  const half=w*.5
  for(const side of [-1,1])for(const end of [-1,1]){
    const u=(half-.245)*side
    m.rod([u,.148,end*.34],[u+side*.047,0,end*.377],.061,s.edge,6,.039,true)
  }
  m.prism(rounded(0,0,w-.045,.856,.128,4),.111,.094,s.timber)
  cushion(m,0,.187,.043,w-.231,.296,.798,s.couch,.117)
  const rim=rounded(0,0,w,.901,.209,5)
  const high=rounded(0,-.051,w-.06,.863,.192,5)
  for(let j=0;j<rim.length;j++){
    const k=(j+1)%rim.length,[u,v]=rim[j],[a,b]=rim[k]
    if(v>.417&&b>.417)continue
    const [x,z]=high[j],[p,q]=high[k]
    const level=(v:number)=>.603-.174*Math.tanh(v*6)
    const y=level(v),l=level(b)
    const width=Math.hypot(b-v,a-u)
    m.quad([u,.164,v],[x,y,z],[p,l,q],[a,.164,b],s.couch,width,.618)
    m.quad([a,.164,b],[p,l,q],[x,y,z],[u,.164,v],s.couch,width,.618)
    m.rod([x,y,z],[p,l,q],.036,s.timber,5)
  }
  const n=w>2.767?3:2,span=(w-.365)/n
  for(let j=0;j<n;j++){
    const u=span*((j+.5)-n*.5)
    cushion(m,u,.384,-.242,span-.018,.511,.265,s.couch,.129)
    if(j===0||j===n-1)cushion(m,u+.152*(j?1:-1),.459,-.027,.423,.362,.213,j?flax:s.accent,.079)
  }
}

/** One chaise, a low timber frame, or paired pieces around an end table. */
export function seating(m:Fabric,z:number,w:number,s:Style,chaise:number,upholstery:Surface){
  const start=m.data.length
  if(s.sofa===2&&w>1.994)sofa(m,w,s)
  else if(s.sofa===3&&w>2.861){
    const width=(w-.42)*.5
    for(const sign of [-1,1])sectional(m,sign*(width+.42)*.5,0,.035,width,.134*sign,upholstery,sign>0?flax:s.accent)
    m.box(0,.027,0,.409,.412,.669,s.timber)
    m.box(0,.431,0,.413,.036,.682,s.top)
    m.box(0,.466,-.151,.159,.017,.298,dark,.148)
    m.box(0,.482,-.151,.142,.006,.278,metal(0x263543,.571),.148)
    m.cylinder(0,.466,.167,.081,.106,9,s.field)
  }else sectional(m,0,0,0,w,0,upholstery,s.accent,chaise)
  m.place(0,.012,z,Math.PI,1,start)
}

/** Place a shallow entry console against the real front wall only.
 * The open leaf parks on the other side, outside this span. */
export function entryConsole(m:Fabric,wall:number,door:number,h:number,hall:number,s:Style){
  if(wall>-door*.5-1.812||h<2.252||hall<1.068)return
  const w=Math.min(2.051,-wall-door*.5-.517)
  const x=-door*.5-.327-w*.5
  const k=m.data.length
  const arm=s.pick(216,2)
  if(arm===0){
    m.box(0,.154,.174,w,.458,.291,s.timber)
    for(const side of [-1,1])m.box(side*w*.248,.168,.327,w*.491,.429,.032,s.cupboard)
    m.box(0,.612,.172,w+.019,.032,.339,tableTop)
    notebooks(m,-w*.25,.645,.179,s.seed)
    m.lathe(w*.314,.176,[[.081,.643],[.123,.811],[.051,.926],[.058,1.046]],9,s.colour)
  }else{
    m.box(0,.114,.131,w,.316,.254,s.timber)
    cushion(m,0,.43,.193,w,.103,.348,s.couch,.049)
    for(const side of [-1,1])m.box(side*w*.483,.025,.154,.036,.411,.327,s.edge)
    for(let i=0;i<4;i++)m.box(w*(i-1.5)*.236,.182,.262,.156,.013,.025,s.edge)
  }
  const y=1.518,r=Math.min(.412,w*.29)
  const circle=m.data.length
  m.cylinder(0,.041,0,r,.05,28,s.edge)
  m.cylinder(0,.088,0,r-.038,.011,28,metal(0x97a3a9,.843))
  m.ring(0,.028,0,r+.018,.023,.019,28,cove)
  // Rotate the mirror and normals into the vertical plane.
  const v=m.data
  for(let i=circle;i<v.length;i+=12){
    const dy=v[i+1],dz=v[i+2],ny=v[i+4],nz=v[i+5]
    v[i+1]=y-dz;v[i+2]=dy;v[i+4]=-nz;v[i+5]=ny
  }
  m.box(w*.418,1.262,.058,.116,.193,.053,graphite)
  m.box(w*.418,1.284,.089,.099,.143,.011,paint(0x162833))
  m.box(w*.418,1.355,.097,.051,.023,.011,opal)
  m.place(x,.015,-.01,Math.PI,1,k)
}
