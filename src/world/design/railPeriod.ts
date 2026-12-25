import {Fabric,paint,metal,brass,iron,ivory,screen,silver,light,type XZ,type Surface} from './fabric.ts'
import {vitrine} from './exhibition.ts'
import {dark} from './offices.ts'
import {walnut} from './furnishings.ts'

const old=metal(0x775337,.58),buff=metal(0xb08043,.58)
const boiler=metal(0x594036,.52)
const verdigris=metal(0x425550,.41)
/** Fretwork of a roof bay. The top chord follows both roof slopes. */
export function truss(m:Fabric,x:number,y:number,z:number,d:number,h:number,c:Surface=verdigris){
  const k=m.data.length
  const head=(z:number)=>h*(1-Math.abs(z)/d)
  m.box(0,-.069,0,.133,.142,d*2,c,0,true)
  m.box(0,0,0,.117,h,.095,c)
  for(const s of [-1,1]){
    m.rod([0,0,d*s],[0,h,0],.216,c)
    for(let i=0;i<4;i++){
      const v=d*i*.25*s,b=d*(i+1)*.25*s
      if(i>0)m.box(0,.004,v,.059,head(v),.075,c)
      m.rod([0,head(v),v],[0,0,b],.076,c)
      m.box(0,-.078,v,.146,.234,.126,c,0,true)
    }
    m.rod([0,-1.416,s*(d-.171)],[0,-.018,s*(d-1.925)],.133,c)
    m.rod([0,-.877,s*(d-.171)],[0,-.013,s*(d-.686)],.088,c)
  }
  m.place(x,y,z,0,1,k)
}
export function stationClock(m:Fabric,x:number,y:number,z:number,a=0,r=1){
  const start=m.data.length
  m.rod([0,0,-.127],[0,0,.131],2,verdigris,32,2,true)
  m.rod([0,0,.124],[0,0,.15],1.834,brass,32,1.83,true)
  m.rod([0,0,.15],[0,0,.158],1.75,light(0xfff1cc,1.019,.68),32,1.75,true)
  for(let j=0;j<60;j++){
    const angle=j*Math.PI/30,wide=j%5===0
    const p=(r:number):[number,number,number]=>[Math.cos(angle)*r,Math.sin(angle)*r,.167]
    m.rod(p(wide?.624:.764),p(.826),wide?.076:.026,dark)
  }
  m.rod([.136,-.067,.181],[-.488,.291,.181],.087,dark,6,.053)
  m.rod([-.062,-.079,.22],[.46,.591,.22],.061,dark,6,.037)
  m.rod([0,0,.181],[0,0,.271],.135,old,8,.135,true)
  m.place(x,y,z,a,r,start)
}
/** The small brass engine photographed by the ticket grating. */
export function modelEngine(m:Fabric,x:number,z:number,a:number){
  const k=m.data.length
  vitrine(m,0,0,0,2.683,.773,1.81,.835,walnut,ivory,false)
  m.box(0,.853,0,2.492,.06,.648,walnut)
  for(const s of [-1,1])m.box(0,.917,s*.147,2.404,.028,.028,buff)
  for(let i=-12;i<=12;i++)m.box(.093*i,.911,0,.048,.018,.471,old)
  for(const u of [.189,.471,.753,-.373,-.761,-1.022]){
    const r=u>0?.133:.091
    for(const s of [-1,1]){
      const v=.147*s,h=.944+r
      m.rod([u,h,v-.023],[u,h,v+.023],r*2,boiler,12,r*2,true)
      m.rod([u,h,v],[u,h,s*.188],r*1.53,buff,10,r*1.53,true)
      m.rod([u,h,v],[u,h,s*.199],r*.517,old,9,r*.517,true)
    }
  }
  m.box(.366,1.131,0,1.396,.082,.378,old)
  m.box(-.839,1.117,0,.531,.277,.384,boiler)
  m.box(-.844,1.367,0,.578,.069,.439,buff)
  m.rod([-.073,1.313,0],[.969,1.313,0],.298,buff,14,.298,true)
  for(const u of [.224,.538,.863])m.rod([u,1.313,0],[u+.021,1.313,0],.311,boiler,14)
  m.rod([.956,1.313,0],[1.006,1.313,0],.246,boiler,14,.217,true)
  m.box(-.198,1.184,0,.349,.306,.385,boiler)
  for(const s of [-1,1]){
    m.box(-.205,1.423,s*.162,.375,.055,.031,old)
    for(const u of [-.365,-.049])m.box(u,1.439,.168*s,.042,.223,.044,old)
    m.rod([.124,1.033,s*.208],[.857,1.04,s*.208],.029,buff,5)
  }
  m.box(-.212,1.624,0,.453,.041,.487,old)
  const profile:XZ[]=[[.069,1.411],[.077,1.477],[.055,1.533],[.068,1.599],[.081,1.617],[.075,1.637],[.063,1.637]]
  m.lathe(.791,0,profile,9,old)
  m.cylinder(.217,1.433,0,.079,.083,9,boiler)
  m.dome(.217,1.519,0,.076,.045,buff,8,3)
  m.box(-.735,.521,.333,.825,.227,.039,iron)
  m.sign(-.735,.543,.354,.779,.188,screen(159,.42))
  m.place(x,.027,z,a,1,k)
}

const milk=light(0xfff4de,1.23,.837),pale=paint(0xe3dece)
export function fanlight(m:Fabric,x:number,y:number,z:number,r:number,h:number,a:number){
  const k=m.data.length
  if(h>0){
    m.box(0,-h,-.06,r*2,h,.068,milk)
    for(let j=-4;j<=4;j++)m.box(j*r*.211,-h,.043,.044,h,.06,pale)
    for(const s of [-1,1])m.box(s*r,-h,0,.127,h,.168,silver)
    m.box(0,-h,.046,r*2+.17,.114,.167,pale)
    m.box(0,-h*.482,.044,r*2,.057,.073,silver)
  }
  m.box(0,-.049,.019,r*2+.16,.11,.168,pale)
  const p=(i:number):[number,number,number]=>[Math.cos(i*Math.PI/16)*r,Math.sin(i*Math.PI/16)*r,.015]
  for(let j=0;j<16;j++){
    const a=p(j),b=p(j+1)
    m.triangle([0,0,.015],a,b,milk)
    m.rod(a,b,.149,pale)
    if(!(j%2))m.rod([0,0,.041],[b[0],b[1],.044],.054,iron)
  }
  m.place(x,y,z,a,1,k)
}
