import {Fabric,metal,paint,brass,light,ivory,silver,screen,rectangle,rounded,type Surface} from './fabric.ts'
import {dark,task,soft} from './offices.ts'
import {random} from '../movement.ts'
import {checkIn,queueZ} from '../terminalPlan.ts'

const blue=paint(0x125f90),lightBlue=paint(0x49a1c0),green=paint(0x598420)
const enamel=metal(0xe1e1de,.29),bright=light(0xe2f9ff,1.477,.929)
const cherry=paint(0xb52d2b),body=paint(0x373330)
const luggage=[0xb03524,0x324359,0x564136,0x222023,0x968972,0x396572,0xb38142].map(v=>paint(v))
const metalEdge=metal(0x737f80,.466)
export function suitcase(m:Fabric,x:number,y:number,z:number,id:number,a:number,up=true){
  const k=m.data.length,h=.462+random(id+325)*.304
  const colour=luggage[Math.floor(random(id+89)*luggage.length)]
  m.prism(rounded(0,0,.417,.292,.037,1),.039,h,colour,colour,true)
  for(const s of [-1,1]){
    for(const v of [-1,1])m.box(.147*s,0,.093*v,.048,.077,.042,dark)
    m.box(.211*s,.068,0,.023,h-.03,.026,dark)
    if(up)m.box(.068*s,h,.081,.021,1.013-h,.021,metalEdge)
  }
  m.box(0,(up?1.009:h+.056),.081,.164,.031,.032,dark)
  for(let j=-1;j<=1;j++)m.box(.091*j,.144,-.147,.033,h*.734,.017,colour)
  m.box(.079,h*.876,.152,.067,.092,.015,ivory,.13)
  m.place(x,y,z,a,1,k)
}
function monitor(m:Fabric,x:number,y:number,z:number,slot:number,w:number){
  m.box(x,y,z,w+.056,w*.52,.132,dark,0,true)
  m.box(x,y+.023,z-.065,w,w*.456,.011,blue)
  m.sign(x,y+w*.095,z-.078,w,w*.258,screen(slot,.994),Math.PI)
  m.box(x,y+w*.029,z-.081,w,.042,.014,bright)
}
function pair(m:Fabric,x:number,z:number,slot:number){
  const start=m.data.length
  // Back-to-back lines of check-in desks share the angled white hoods
  // that carry the monitors in expanded T2.
  m.box(0,.02,1.371,.787,2.433,1.204,enamel)
  const a=rectangle(0,1,1.363,1.923,0)
  const b=rectangle(0,.499,4.283,3.126,0)
  m.link(a,2.411,b,4.117,enamel)
  m.cap(b,4.117,enamel)
  m.cap(a,2.411,enamel,true)
  for(const s of [-1,1]){
    const u=s*1.18
    m.box(u,.014,-.203,1.174,1.148,.902,blue)
    m.box(u,.331,-.659,1.174,.062,.026,lightBlue)
    m.box(u,1.107,-.198,1.257,.079,.998,metalEdge,0,true)
    m.box(u,1.185,-.166,.081,.344,.076,silver)
    m.box(u,1.311,-.164,.488,.282,.057,dark)
    m.box(u,1.324,-.126,.453,.246,.023,blue)
    m.box(u,1.185,.106,.391,.027,.167,body)
    m.box(u,.821,-.676,.881,.13,.026,lightBlue)
    m.box(u,3.294,-.981,.061,.843,.074,metalEdge)
    monitor(m,u,3.298,-1.057,slot,1.451)
    m.box(u,3.096,-.733,.611,.044,.09,task,0,true)
    m.box(s*1.977,.144,.095,.404,.121,3.272,body,0,true)
    m.box(s*1.977,.268,-1.513,.404,.056,.081,metalEdge)
  }
  m.box(0,.083,-.153,1.214,.129,2.832,metalEdge)
  m.box(0,.21,-.153,1.094,.055,2.781,dark)
  if(Math.abs(x)%5.72<3.74)suitcase(m,.011,.267,-.569,Math.round(Math.abs(x)*71),.13,false)
  m.place(x,.018,z,0,1,start)
}
export function queue(m:Fabric,x:number,z:number,n:number,length:number,colour:Surface=blue){
  for(let j=0;j<=n;j++){
    const u=x+(j-n*.5)*1.387
    for(let k=0;k<4;k++){
      const v=z+k*length/3
      m.cylinder(u,.025,v,.136,.04,6,metalEdge)
      m.cylinder(u,.062,v,.029,.866,5,silver)
      m.cylinder(u,.886,v,.049,.142,6,metalEdge)
    }
    m.box(u,.925,z+length/2,.019,.069,length,colour)
  }
}
function kiosk(m:Fabric,x:number,z:number,slot:number){
  const k=m.data.length
  m.box(0,.026,0,.812,.047,.71,dark)
  m.box(0,.059,0,.629,1.315,.462,green)
  m.box(0,.427,-.218,.548,.049,.143,dark)
  m.box(0,.814,-.24,.467,.073,.159,dark)
  m.box(0,.881,-.274,.284,.027,.128,silver)
  m.box(0,1.086,-.076,.729,.473,.439,dark)
  m.sign(0,1.199,-.297,.709,.254,screen(slot,.993),Math.PI)
  m.box(0,1.568,0,.429,.032,.087,bright)
  for(const s of [-1,1])m.box(s*.365,1.069,-.064,.034,.476,.46,green)
  m.place(x,0,z,0,1,k)
}
export function panelGroup(m:Fabric,x:number,y:number,z:number,width:number,a:number){
  const k=m.data.length
  m.box(0,0,0,width+.171,width*1.186,.236,dark,0,true)
  for(let j=0;j<4;j++){
    m.sign(0,.054+(3-j)*width*.25,.121,width,width*.25+.001,screen(180+j,1.22))
  }
  m.sign(0,.054+width,.121,width,width*.156,screen(160,.88))
  m.box(0,-.031,0,width+.19,.064,.296,silver)
  m.place(x,y,z,a,1,k)
}
export function registration(m:Fabric){
  checkIn.forEach((u,index)=>{
    const z=queueZ
    for(let j=-5;j<5;j++)pair(m,u+(j+.5)*4.439,z,162+index)
    m.box(u,.078,z+2.043,44.193,.612,.656,metalEdge)
    m.box(u,.63,z+2.043,44.295,.096,.549,dark)
    for(const s of [-1,1]){
      const q=u+s*11.662,red=index===0
      if(red)m.box(q,.027,z-5.969,9.12,.014,6.611,cherry)
      queue(m,q,z-9.232,6,6.466,red?cherry:blue)
      for(let j=-2;j<=2;j++)kiosk(m,u+s*11.152+1.726*j,-42.892,162+index)
    }
  })
  for(const s of [-1,1])for(let j=-2;j<=2;j++){
    const u=s*61.13+2.167*j
    kiosk(m,u,-36.217,175)
    m.box(u-.867,.019,-36.122,.941,.367,2.034,silver)
    m.box(u-.867,.388,-36.122,.836,.026,2.011,dark)
    m.box(u-.867,.415,-37.124,.798,.037,.036,soft)
    if(j%2===0)suitcase(m,u-.881,.417,-36.362,j+50,.317,false)
  }
  for(const u of [-30.565,30.565]){
    panelGroup(m,u,2.638,-25.195,5.561,Math.PI)
    for(const s of [-1,1])m.cylinder(u+2.431*s,.028,-25.216,.139,3.058,7,silver)
    m.box(u,1.57,-25.223,1.324,.399,.204,brass)
  }
}
