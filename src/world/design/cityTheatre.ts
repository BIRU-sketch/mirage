import {Fabric,metal,light,paint,timber,type XZ} from './fabric.ts'
import {fanWidth,seatLine,countLines,circleDeck,stagePlan} from '../municipal.ts'
import {mic} from './playhouse.ts'
import {seatingRails} from './audience.ts'
import {openings} from './access.ts'
import {slab,coreStairs} from './circulation.ts'
import {stairs} from './stairs.ts'
import {skin,clearRail} from './glazing.ts'
import {spot,dark,hangingSign} from './offices.ts'
import {decor} from './furnishings.ts'
import type {Venue} from '../venues.ts'

const oak=timber(0xb68561,true),mahogany=timber(0x80533f,true),planks=timber(0x885f48)
const black=metal(0x171618,.19),ink=paint(0x14131b),navy=paint(0x212338)
const wool=decor(5,.636,0x5c5860),strip=light(0xe7efff,1.603,1.261)
const aisle=light(0xffc66c,1.501,.713),mask=paint(0x25242c)

function proscenium(m:Fabric){
  const y=1.133
  // A matte reveal between the foyer glazing and the drapes shields
  // the side entries without intruding on the direct route to the stalls.
  m.box(0,3.268,1.264,20.567,12.521,1.733,ink,0,true)
  for(const s of [-1,1]){
    m.box(s*8.814,3.209,6.81,4.224,11.652,.867,mask,0,true)
    m.box(s*8.841,3.158,7.246,4.398,.12,.097,black,0,true)
    m.box(s*7.168,3.119,7.253,.122,.027,.137,strip,0,true)
    m.box(s*6.628,.021,3.627,.182,10.519,7.086,ink)
    m.box(s*8.147,3.153,2.711,2.783,.073,.093,strip,0,true)
  }
  const stage:XZ[]=[[-6.476,.12],[6.476,.12],[6.598,8.86],[4.296,9.488],[0,9.79],[-4.296,9.488],[-6.598,8.86]]
  m.prism(stage,0,y,mahogany,planks)
  m.edging(stage,y-.132,.111,.087,oak)
  m.edging(stage,.137,.045,.063,aisle)
  for(let j=0;j<26;j++)m.box(0,y+.001,.512+j*.321,12.91,.003,.008,mahogany)
  for(const s of [-1,1]){
    stairs(m,{from:[s*5.758,11.3],to:[s*5.758,9.006],base:.018,rise:y-.015,width:1.487,handrails:0})
    m.box(s*6.331,y,3.47,.359,8.447,6.527,ink)
    m.box(s*6.173,y,6.777,.691,8.653,.466,black)
    m.box(s*6.123,y,7.096,.612,8.431,.171,navy)
    for(let j=0;j<7;j++){
      const x=s*(6.015+j*.026)
      m.box(x,5.047+j*.411,7.363,.729,.39,.494,black,0,true)
      m.box(x,5.061+j*.411,7.617,.674,.326,.019,mask)
    }
  }
  m.box(0,9.369,6.71,13.375,4.571,1.052,black,0,true)
  m.box(0,8.929,6.337,12.697,.53,.589,ink,0,true)
  for(let i=-6;i<=6;i++){
    const x=i*.876
    m.rod([x,9.61,7.496],[x,9.38,7.496],.049,dark)
    m.rod([x,9.39,7.496],[x,9.137,7.321],.312,black,10,.344,true)
    m.dome(x,9.102,7.301,.111,.103,strip,7,2,true)
  }
  // The folds narrow at their suspension points and nearly brush the boards.
  const top:XZ[]=[],hem:XZ[]=[]
  for(let k=0;k<=216;k++){
    const x=6.19*(1-k/108),wave=Math.sin(x*18.487+.133*Math.cos(x*4.3))
    top.push([x,2.712+.105*wave])
    hem.push([x*1.016,3.106+.143*wave+.028*Math.cos(x*3.065)])
  }
  // Use projected metres across the curtain instead of arc length so
  // that a single spotlight covers many folds of varying depth.
  for(let j=1;j<top.length;j++){
    const def=(p:XZ,h:number):[number,number,number]=>[p[0],h,p[1]]
    m.quad(def(hem[j-1],y+.017),def(top[j-1],9.84),def(top[j],9.84),def(hem[j],y+.017),
      paint(0x383853,-28),12.38/216,8.69,(j-1)*12.38/216-6.19)
  }
  const foot=m.data.length
  mic(m,0,0,1.536)
  m.place(0,y-2.707,7.87,0,1,foot)
  for(let i=-3;i<=3;i++){
    m.box(i*1.444,y,8.771,.432,.117,.217,dark)
    m.box(i*1.444,y+.107,8.748,.366,.052,.076,aisle)
  }
  m.link(top,9.84,hem,y+.017,ink,0,true,false)
  m.box(0,y,1.677,12.864,9.118,.312,ink)
}

function tiers(m:Fabric,upper:boolean){
  const length=countLines(upper)
  let back=0
  for(let j=0;j<length;j++){
    const {z,y}=seatLine(upper,j)
    const next=seatLine(upper,j+1).z
    const front=z-(upper?.507:.489),end=next-(upper?.507:.489)
    const bottom=upper?5.494:.016
    const w=upper?25.321:Math.min(24.76,2*fanWidth(front)-2.791)
    m.box(0,bottom,(front+end)/2,w,y-bottom,end-front+.001,wool)
    for(const x of [-5.446,0,5.446]){
      m.box(x,y-.029,front-.009,.814,.024,.025,aisle)
      if(upper&&j){
        m.box(x,y-.323,front-.143,.903,.162,.292,wool)
        m.box(x,y-.19,front-.297,.779,.021,.027,aisle)
      }
    }
    back=end
  }
  if(!upper){
    for(let j=0;j<15;j++){
      const y=2.369-j*.155,z=back+.168+j*.336
      m.box(0,.014,z,24.761,y-.014,.338,wool)
      for(const x of [-5.446,0,5.446])m.box(x,y-.024,z+.169,.723,.019,.028,aisle)
    }
  }
}

function gallery(m:Fabric,v:Venue){
  const front=25.921,wide=fanWidth(front)
  const rim:XZ[]=[[-wide,front],[wide,front],...stagePlan.slice(2)]
  const gaps=openings(v,1),y=circleDeck
  const lip=28.278
  slab(m,rim,gaps,5.492,mask,true)
  const saddle:XZ[]=[[-wide,front],[-12.677,front],[-12.677,36.389],[12.677,36.389],[12.677,front],[wide,front],...rim.slice(2)]
  slab(m,saddle,gaps,y,wool)
  m.box(0,5.496,(lip+front)/2,25.317,.607,lip-front,wool)
  for(const ring of gaps)m.walls(ring.slice().reverse(),5.492,y-5.492,black)
  // A saddle-shaped balcony. Sides reach the landing height, the middle
  // steps back down towards a low timber fascia overlooking the stalls.
  m.box(0,5.492,front+.331,wide*2,.853,.663,oak)
  for(let j=-38;j<=38;j++)m.box(j*.398,5.444,front-.038,.098,.919,.114,mahogany)
  m.box(0,6.346,front+.291,wide*2,.092,.897,dark)
  clearRail(m,-12.658,front+.631,12.658,front+.631,6.43,.654,dark)
  for(const s of [-1,1]){
    m.box(13.912*s,5.493,front+.333,2.566,2.879,.663,oak)
    m.box(12.677*s,5.514,(front+36.389)/2,.063,y-5.514,36.389-front,mahogany)
    clearRail(m,12.714*s,front,15.209*s,front,y,.988)
    clearRail(m,12.706*s,front,12.706*s,36.39,y,.988)
  }
  coreStairs(m,v.stair!,.02,circleDeck,true)
  for(let i=-3;i<=3;i++)spot(m,i*4.039,5.492,39.998,.126)
  hangingSign(m,0,3.254,42.932,5.492,3.912,267)
  tiers(m,true)
}

/** Faceted acoustic boxes over the two side aisles. */
function boxes(m:Fabric){
  for(const s of [-1,1]){
    for(let j=0;j<6;j++){
      const z=4.7+j*3.62,x=s*(fanWidth(z)-1.141)
      const a=-s*(.121+(j%2)*.163),start=m.data.length
      const y=4.126+.249*j
      m.box(0,y,0,1.813,2.282,3.654,oak,0,true)
      for(let k=-9;k<=9;k++)m.box(-s*.926,y-.011,k*.188,.059,2.312,.057,mahogany)
      m.box(0,y+2.281,0,1.939,.111,3.706,black)
      m.box(.421*s,y+2.39,0,.987,8.129,3.693,mask)
      m.box(-.816*s,y-.016,0,.087,.021,3.578,aisle,0,true)
      m.box(.406*s,0,0,.929,y,3.656,mahogany)
      m.box(.359*s,.236,.027,1.077,2.759,1.71,black)
      spot(m,-.483*s,y,.091,.139)
      m.place(x,0,z,a,1,start)
    }
    for(let j=0;j<9;j++){
      const z=3.074+j*4.607,x=s*(fanWidth(z)-.183),a=-s*.206
      m.box(x,0,z,.247,15.644,.242,black,a)
    }
  }
  // The fixtures are inset in transverse ribs, high enough to clear
  // the rear seats, and fall away on each side of the auditorium.
  for(let j=0;j<10;j++){
    const z=4.52+j*3.89,w=fanWidth(z)-.217,h=14.031+.062*j
    m.box(0,h,z,2*(w-3.373),.58,.452,mask,0,true)
    for(const s of [-1,1]){
      m.rod([s*(w-3.378),h+.236,z],[s*w,h-3.935,z],.643,mask,4,.643,true)
      m.rod([s*(w-2.318),h-.917,z+.286],[s*(w-.883),h-3.011,z+.286],.137,strip,5,.137,true)
      m.box(s*w,h-4.13,z,.491,4.339,.512,mask)
      spot(m,s*3.972,h-.003,z,.112)
    }
  }
}

export function mazegaja(m:Fabric,v:Venue){
  skin(m,v,0,v.ceiling,dark,ink)
  m.cap(stagePlan,.017,wool)
  m.cap(stagePlan,v.ceiling-.012,ink,true)
  proscenium(m)
  boxes(m)
  gallery(m,v)
  tiers(m,false)
  seatingRails(m,v.seating!)
}
