import {Fabric,metal,paint,screen,brass,light,rounded,type Surface} from './fabric.ts'
import {graphite,opal,cove,walnut,cloth,swatch,lightTray,ringLamp,print} from './contemporary.ts'
import {parlourPlant} from './furnishings.ts'
import {cafePair,coffeeBar} from './cafe.ts'
import {boutique} from './showrooms.ts'
import {spot,hangingSign,deskKit,levelNumber} from './offices.ts'
import {galleryEdge} from './hospitality.ts'
import {stairs} from './stairs.ts'
import {shelves,work} from './premises.ts'
import type {Core} from './circulation.ts'
import {mallLevel,shopApproach,retailFlight,type Lobby} from '../buildingLayout.ts'
import type {Deck} from '../storeys.ts'
import type {HomePlan} from '../floorplan.ts'
import type {Style} from './homeStyle.ts'

const half=Math.PI/2
const steel=metal(0xb7babe,.59),indigo=paint(0x392041),ink=paint(0x1b3841)
const citrus=light(0xffba67,1.983,.526)
const jade=paint(0x204841),claret=cloth(0x782738),stone=swatch(6,1.376,0xd7d5da)

/** Cut back the sales floors across from the public stair. The same
 * opening is marked in the plan and reserved for people in clients.ts. */
function stairCourt(m:Fabric,a:Lobby){
  const flight=retailFlight(a)
  if(!flight)return
  const {x,low,high,rise,w}=flight
  stairs(m,{from:[x,low],to:[x,high],width:w,base:.022,rise:rise-.022},
    {tread:steel,nosing:citrus,rail:graphite,posts:steel,soffit:graphite})
  for(const side of [-1,1]){
    const u=x+side*(w*.5+.044)
    m.rod([u,.046,low],[u,rise+.014,high],.079,cove)
    for(let j=0;j<4;j++){
      const z=low+(high-low)*j/4,v=z+(high-low)/4-.009,y=rise*j/4,h=y+rise/4
      m.quad([u,y+.061,z],[u,y+.922,z],[u,h+.923,v],[u,h+.061,v],steel,1.82,1)
      m.quad([u,h+.061,v],[u,h+.923,v],[u,y+.922,z],[u,y+.061,z],steel,1.82,1)
    }
  }
}
function badge(m:Fabric,x:number,z:number,h:number,w:number,sign:number,colour:Surface){
  const t=w/4
  m.box(x,h-.049,z,w+.124,t+.105,.153,colour,0,true)
  m.sign(x,h,z+.084,w,t,screen(sign,.681))
  m.box(x,h-.061,z+.029,w+.136,.026,.173,cove,0,true)
}
function centre(m:Fabric,a:Lobby,p:HomePlan){
  const {x,top:h,z,d,w,sign,counter}=a
  const edna=sign===387,lideta=sign===395,dembel=sign===388
  const face=edna?indigo:lideta?walnut:dembel?ink:paint(p.tenant!.color)
  const post=edna?brass:steel,desk=Math.min(w-4.17,4.251),q=counter+.278
  m.prism(rounded(x,q,desk,.973,.285,4),.021,.937,face)
  m.prism(rounded(x,q,desk+.092,1.016,.295,4),.919,.091,stone)
  m.prism(rounded(x,q,desk+.063,.996,.286,4),.854,.046,cove)
  const count=Math.max(1,Math.floor(desk/2.13))
  for(let i=0;i<count;i++)deskKit(m,x+desk*((i+.5)/count-.5),1.017,q,Math.PI,i)
  badge(m,x,q+.492,.264,1.916,398,graphite)
  const v=counter-1.513
  for(const side of [-1,1]){
    m.box(x+side*(desk*.5-.071),.05,v,.141,h-.042,.154,post)
    parlourPlant(m,x+side*(desk*.5-.315),.013,v+.412,.235)
  }
  m.box(x,.021,v,desk,.071,.173,face)
  for(let j=0;j<17;j++){
    const u=x+desk*((j+.5)/17-.5)
    m.box(u,.056,v,desk/24,h-.072,.182,j%4===0?post:face)
  }
  badge(m,x,v+.201,2.114,Math.min(w-3.73,5.188),sign,face)
  const start=a.front-1.137,end=a.rear+1.154,n=Math.max(2,Math.floor(d/6.748))
  for(const side of [-1,1]){
    const u=x+side*(w/2+.288)
    for(let j=0;j<n;j++){
      const q=start+(end-start)*j/(n-1)
      m.cylinder(u,.032,q,.312,a.lip-.036,14,dembel?steel:stone)
      for(const y of [.024,.136,a.lip-.56])m.cylinder(u,y,q,.347,.103,14,post)
      m.cylinder(u,a.lip-.433,q,.425,.057,14,opal)
    }
    m.box(x+side*(w/2-.228),.024,z,.064,.008,d,post)
    m.box(x+side*(w/2-.376),.024,z,.029,.009,d,face)
  }
  if(lideta){
    // Offset coloured light wells recall the warm openings at Lideta.
    const sun=[0xffd98d,0x6ad5be,0xff8955,0x7da6c9,0xd78450]
    for(let j=-2;j<=2;j++)for(let k=-4;k<=4;k++){
      const u=x+j*(w-.852)/5+.263*Math.sin(k*.56),q=z+k*(d-.674)/9
      const i=Math.abs(13*j+3*k+2)
      const b=[.424,.714,1.241,.926][i%4]
      m.box(u,h-.198,q,b+.143,.211,b+.133,walnut,0,true)
      m.box(u,h-.213,q,b,.033,b,light(sun[i%5],1.631,.62),0,true)
    }
  }else if(edna){
    const pink=light(0xffacbc,1.929,.623)
    for(let j=0;j<23;j++){
      const a=j/22*Math.PI*2.231
      const u=x+Math.cos(a)*2.14,q=z+Math.sin(a)*4.72
      const y=h-1.226-Math.sin(a*.87)*.754
      m.box(u,y,q,.312,h-y,.521,j%2?indigo:brass,a)
      m.box(u,y-.026,q,.29,.034,.511,j%3?cove:pink,a,true)
    }
    for(let j=-1;j<=1;j++)ringLamp(m,x,h-.971,z+j*d*.267,1.862,h,brass)
  }else{
    for(let j=-1;j<=1;j++)for(const k of [1,2,3]){
      ringLamp(m,x-.11*j*k,h-.718-.313*k,z+j*d*.271,k*.726,h,k===2?post:face)
    }
    for(let j=0;j<7;j++){
      const u=x+(j-3)*w/7
      m.box(u,h-.244,z,.096,.25,d-.216,face,0,true)
      m.box(u,h-.252,z,.033,.021,d-.271,opal,0,true)
    }
  }
}

/** Free-standing shopfronts follow the edges of the inscribed plate.
 * Keep a continuous cross-aisle clear between door, stairs and lift. */
function shops(m:Fabric,r:Deck,h:number,i:number,s:Style,p:HomePlan,a?:Lobby){
  const span=r.right-r.left,sign=p.tenant?.sign??319,d=r.depth
  const width=span>13.46?4.393:span>9?3.081:2.137
  const mid=(r.left+r.right)*.5
  const x=a?.x??(i===0?Math.max(r.left+width*.5,Math.min(0,r.right-width*.5)):mid)
  const w=a?.w??width
  const start=a?.front??r.front-2.162,end=r.front-d+.345
  const run=start-end,n=Math.max(1,Math.min(5,Math.floor(run/5.451)))
  const bay=run/n
  for(const side of [-1,1]){
    const boundary=side<0?r.left:r.right
    const spare=(boundary-x)*side-w*.5
    const aisle=a?1.715:0
    const depth=Math.min(spare-aisle-.224,9.839)
    const front=x+side*(w*.5+aisle)
    const angle=side*half
    if(depth>=2.768&&bay>5.235){
      const q=front+side*depth*.5
      // The back of each shop is visible from a lift, bypass or landing.
      // Use these surfaces as lit gallery walls rather than dead ends.
      for(let k=0;k<n;k++){
        const z=start-(k+.5)*bay,id=(3*sign+5*k+i*3+(side<0?0:1))%11
        const b=Math.min(10.644,bay-.132)
        boutique(m,q,z,angle,b,depth,h,id)
        if(spare-depth-aisle>4.797){
          const wall=q+side*(depth*.5+.169)
          print(m,wall,.697,z,Math.min(3.113,b*.632),Math.min(h-1.091,1.732),-angle,12+(i+k)%4)
          spot(m,wall+side*.567,h,z)
        }
      }
      if(spare-depth-aisle>4.797){
        for(let j=0;j<n;j++){
          const u=boundary-side*2.25,v=start-bay*(j+.5)
          cafePair(m,u,.028,v,0,j%2)
          lightTray(m,u,h,v,2.716,1.541)
        }
      }
    }else if(spare>1.197){
      const q=boundary-side*.537
      for(let k=0;k<n;k++){
        const v=start-bay*(k+.5)
        if(a&&i===0&&spare<2.023)continue
        shelves(m,q,v,Math.min(bay-.64,5.143),h,angle,s,(sign+k+i)%3)
        spot(m,q-side*.582,h,v)
      }
    }
    if(!a){
      m.box(x+side*w*.372,h-.135,start-run*.5,.062,.107,run,opal,0,true)
      m.box(x+side*w*.381,.018,start-run*.5,.056,.011,run,steel)
    }
  }
  if(!a){
    const room=Math.min(3.882,w-.511)
    badge(m,x,end,.987,room,i?409:sign,ink)
    if(h>2.814)hangingSign(m,x,h-.603,start-.652,h,2.063,i?409:398,0)
    for(let k=0;k<n;k++)lightTray(m,x,h,start-bay*(k+.5),w*.417,1.729)
  }
}

function food(m:Fabric,r:Deck,h:number){
  const w=r.right-r.left,d=r.depth,x=(r.left+r.right)*.5,z=r.front-d
  const bars=Math.min(3,Math.floor(w/7.858))
  for(let i=0;i<bars;i++){
    const u=x+((i+.5)/bars-.5)*w
    const sign=[401,403,402][i]
    m.box(u,0,z+.117,w/bars-.347,h,.184,i===1?walnut:jade)
    coffeeBar(m,u,.019,z+.359,0,sign)
    if(h>2.782)hangingSign(m,u,h-.664,z+2.594,h,2.124,sign,0)
    lightTray(m,u,h,z+1.508,6.582,1.931)
  }
  const rows=Math.max(1,Math.min(5,Math.floor((d-7.341)/3.073)))
  const n=Math.max(1,Math.min(4,Math.floor((w-1.67)/6.126)))
  for(let i=0;i<rows;i++){
    const q=z+5.134+(i+.5)*(d-7.341)/rows
    for(let j=0;j<n;j++)for(const side of [-1,1]){
      const u=x+side*(((j+.5)/n)*(w-1.668)+1.668)*.5
      cafePair(m,u,.02,q,0,(i+j)%3===0?0:1,side>0?cloth(0xb67845):cloth(0x335047))
      if(i%2===0)ringLamp(m,u,h-.396,q,.47,h,brass)
    }
    if(w>15)m.box(x,.018,q,.045,.017,(d-7.341)/rows,brass)
  }
  if(d>22.2)for(const side of [-1,1])parlourPlant(m,x+side*(w*.5-.713),.029,r.front-2.831,.362)
}

/** Twin screening lounges. A cross-aisle leads from both stair and car
 * to the ticket island, then to either of the two split seating bays. */
function screening(m:Fabric,r:Deck,h:number){
  const x=(r.left+r.right)/2,w=Math.min(12.832,(r.right-r.left-5.657)/2)
  for(const side of [-1,1]){
    const u=x+side*(w*.5+2.417)
    const start=m.data.length
    const z=r.front-r.depth+.251,d=Math.min(15.65,r.depth-5.388)
    m.box(0,0,0,w,h,.185,indigo)
    m.box(0,.121,.159,w-.632,h-.238,.119,graphite)
    const height=Math.min(h-.554,2.583)
    m.sign(0,.274,.228,Math.min(7.788,w-.723),height,swatch(side>0?15:12))
    m.box(0,.002,d/2,w,.047,d,cloth(0x251d30,9))
    m.box(0,h-.048,d*.5,w,.071,d,graphite,0,true)
    for(const sign of [-1,1]){
      const q=sign*w*.5
      m.box(q,.026,d*.5,.141,h,d,indigo)
      m.box(q-sign*.078,.059,d*.5,.021,.037,d,citrus)
      for(let j=0;j<6;j++){
        const v=d*(j+.5)/6
        m.box(q-sign*.082,.053,v,.056,h-.112,d/6-.42,claret)
        m.box(q-sign*.094,.224,v-1.157,.131,h-.526,.035,cove)
      }
    }
    for(let j=0;j<5;j++){
      const v=d-1.654-j*1.56
      for(const k of [-1,1])for(let i=0;i<4;i++){
        const q=k*(i*.984+1.089)
        m.box(q,.071,v,.92,.403,.719,claret)
        m.box(q,.279,v+.336,.97,.887,.151,claret,0,true)
        m.box(q,.432,v-.056,.787,.116,.658,cloth(0x963545))
        m.box(q+.423,.297,v,.119,.414,.684,graphite)
        m.cylinder(q+.423,.704,v-.196,.056,.024,8,steel)
      }
    }
    m.box(0,.02,d,w-4.193,h-.023,.209,indigo)
    badge(m,0,d+.117,1.102,3.964,400,graphite)
    m.place(u,0,z,0,1,start)
  }
  const q=r.front-4.137
  m.box(x,0,q,3.934,1.016,.784,walnut)
  m.box(x,1.011,q,4.046,.091,.832,stone)
  deskKit(m,x,1.107,q,Math.PI,0)
  badge(m,x,q+.421,.224,2.119,399,indigo)
  for(const side of [-1,1]){
    const u=x+side*2.115
    m.box(u,.033,r.front-10.617,.049,.026,12.674,cove)
    m.box(u,h-.079,r.front-10.617,.049,.087,12.674,opal,0,true)
  }
}


function gallerySignage(m:Fabric,r:Deck,core:Core,h:number,i:number,face:Surface,slot:number){
  const layout=shopApproach(r,core,i)
  if(!layout)return
  const {x,z,c,stop,side}=layout
  const distance=z-stop,mid=(z+stop)*.5
  const length=Math.abs(x-c.x),w=Math.min(2.236,h>2.954?2.236:1.872)
  // Parallel strips wrap the last shop. Low brass inlays end at
  // matching full-height markers on either side of the car.
  m.box(c.x,h-.151,mid,.107,.078,distance,opal,0,true)
  m.box((x+c.x)*.5,h-.151,z,length,.078,.106,opal,0,true)
  for(const s of [-1,1]){
    m.box(c.x+s*.442,.024,mid,.042,.011,distance,brass)
    m.box((x+c.x)*.5,.024,z+s*.392,length,.011,.041,brass)
  }
  const y=Math.min(h-.138-w*.25,2.545)
  if(h>2.778){
    hangingSign(m,c.x,y,stop+2.39,h,1.813,slot,Math.PI)
    hangingSign(m,c.x-side*1.893,y,z,h,w,285,-side*half)
    hangingSign(m,c.x,y,z-1.614,h,1.782,285)
  }
  const width=r.right-r.left,fromLift=side<0?r.left:r.right
  const stock=slot===409||slot===398
  if(!stock||width<8.277||distance<4.073)return
  const centre=stop+.197,panelWidth=Math.min(2.481,distance-.493)
  const wall=fromLift-side*.118
  const start=m.data.length
  m.box(0,.021,0,panelWidth,h-.042,.103,face)
  m.box(0,.086,.052,panelWidth,.052,.047,brass)
  m.box(0,h-.165,.054,panelWidth,.035,.052,opal)
  levelNumber(m,0,1.652,.073,i,0,1.378)
  m.sign(0,.891,.071,panelWidth-.172,(panelWidth-.172)*.25,screen(409,.75))
  m.box(0,.659,.094,.766,.037,.027,opal)
  for(const sign of [-1,1])m.rod([-.389*side,.682,.104],[-.224*side,.679+sign*.135,.104],.055,opal,6)
  m.place(wall,0,centre,-side*half,1,start)
  for(let j=0;j<Math.floor((distance-4.327)/3.468);j++){
    const v=stop+3.741+j*3.468
    print(m,wall,1.008,v,2.136,1.241,-side*half,12+(j+i)%4)
  }
}

export function shopping(m:Fabric,p:HomePlan,r:Deck,h:number,i:number,s:Style,core:Core,a?:Lobby){
  const level=mallLevel(p,r,i)
  const slot=level==='welcome'?398:level==='cinema'?400:level==='dining'?401:level==='offices'?406:409
  gallerySignage(m,r,core,h,i,p.tenant?.sign===387?indigo:ink,slot)
  if(a){
    if(i===0){centre(m,a,p);stairCourt(m,a)}
    else galleryEdge(m,a,s,h)
    shops(m,r,h,i,s,p,a)
    return
  }
  const kind=level
  if(kind==='offices'){work(m,r,h,s,i);return}
  if(kind==='dining'){food(m,r,h);return}
  if(kind==='cinema'){screening(m,r,h);return}
  shops(m,r,h,i,s,p)
}
