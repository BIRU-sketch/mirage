import {Fabric,metal,paint,light,stone,timber,screen,type XZ} from './fabric.ts'
import {focus,panLanding,backRadius,fanHalfAngle,fanPoint,fanPlan,ascent,distanceOf,sectors} from '../victory.ts'
import {arc,sector,radial} from './radial.ts'
import {seatingRails} from './audience.ts'
import {skin,clearRail} from './glazing.ts'
import {openings} from './access.ts'
import {coreStairs,slab} from './circulation.ts'
import {dark,spot,hangingSign,levelNumber} from './offices.ts'
import {decor} from './furnishings.ts'
import {stairs} from './stairs.ts'
import {portrait} from './unionArt.ts'
import type {Venue} from '../venues.ts'

const veneer=timber(0xb26d40,true),oak=timber(0xd59656,true),gold=metal(0x9a623c,.511)
const ceiling=stone(0xe1c199),soffit=stone(0xddbe9c),ash=timber(0xbc8756)
const wool=decor(5,.449,0x514141),black=paint(0x18181c)
const amber=light(0xffc45d,1.149,.769),strip=light(0xffead4,1.521,.974)
const edge=fanHalfAngle,slot=.3685,lip=56.716,soffitY=5.946
const canopy=(z:number)=>soffitY+(z-lip)*.108
function rake(m:Fabric,i:number){
  const {rows,pitch,angle}=sectors[i],offset=m.data.length
  for(let j=0;j<rows;j++){
    const r=distanceOf(i,j)-pitch*.5,b=distanceOf(i,j+1)-pitch*.5,d=b-r,y=ascent(i,j)
    const bottom=i?canopy(b)+.057:.014
    arc(m,bottom,y-bottom,r+d*.5,d+.005,i?-slot:-.391,i?slot:.391,wool,51,wool)
    for(const a of [-angle*.5,0,angle*.5]){
      const [x,z]=radial(r-.012,a)
      m.box(x,y-.034,z,.917,.024,.036,amber,-a)
      if(i&&j){
        const [x,z]=radial(r-.163,a)
        m.box(x,y-.349,z,.961,.175,.34,wool,-a)
        const [u,v]=radial(r-.329,a)
        m.box(u,y-.209,v,.844,.026,.043,amber,-a)
      }
    }
  }
  m.place(0,0,focus,0,1,offset)
}

function gallery(m:Fabric,v:Venue){
  const y=panLanding,start=m.data.length
  const last=distanceOf(1,10)-sectors[1].pitch*.5
  const gaps=openings(v,1).map(r=>r.map(([x,z]):XZ=>[x,z-focus]))
  const lower=sector(lip,backRadius,-edge,edge,63)
  slab(m,lower,gaps,soffitY,soffit,true)
  for(const gap of gaps)m.walls(gap.slice().reverse(),soffitY,y-soffitY,soffit)
  // The top plate wraps around the descending tiers and meets the
  // first row from the back. Corner landings continue to the front.
  const top:XZ[]=[]
  for(const [start,end,r,n] of [[-edge,-slot,lip,7],[-slot,slot,last,43],[slot,edge,lip,7],[edge,-edge,backRadius,64]]){
    for(let j=0;j<=n;j++)top.push(radial(r,start+(end-start)*j/n))
  }
  slab(m,top,gaps,y,wool)
  const front=ascent(1,0),depth=distanceOf(1,0)-sectors[1].pitch*.5-lip
  arc(m,soffitY,front-soffitY,lip+depth/2,depth+.006,-slot,slot,wool,51)
  arc(m,soffitY-.067,front-soffitY+.357,lip+.091,.293,-slot,slot,soffit,56)
  arc(m,front+.261,.079,lip+.077,.399,-slot,slot,ash,56)
  for(let j=0;j<26;j++){
    const [x,z]=radial(lip+.19,slot*(j/13-1)),[u,b]=radial(lip+.19,slot*((j+1)/13-1))
    clearRail(m,x,z,u,b,front+.357,.621,gold)
  }
  for(const s of [-1,1]){
    const a=slot*s
    const [x,z]=radial(lip,a),[u,b]=radial(last,a)
    m.box((x+u)/2,soffitY,(z+b)/2,.071,y-soffitY,last-lip,ash,-a)
    clearRail(m,x,z,u,b,y,1.068,gold)
    arc(m,soffitY-.024,y-soffitY+.887,lip+.068,.351,a,edge*s,soffit,9)
    arc(m,y+.856,.094,lip+.072,.395,a,edge*s,ash,9)
    for(const r of [66.301,74.334]){
      for(let j=1;j<=6;j++){
        const [x,z]=radial(r,s*j*.049)
        spot(m,x,canopy(z),z,.106)
      }
    }
  }
  // Rake the soffit toward the listening area. Use one plane across
  // the openings, nose and underside to prevent cracks at the joints.
  for(let p=start;p<m.data.length;p+=12){
    const v=m.data
    if(v[p+1]<=soffitY+.001){
      v[p+1]+=canopy(v[p+2])-soffitY
      if(v[p+4]<-.999){v[p+4]=-.99422;v[p+5]=.10737}
    }
  }
  for(let j=0;j<5;j++){
    const r=60.719+j*4.614
    for(let i=-9;i<9;i++){
      const [x,z]=radial(r,i*.034),[u,v]=radial(r,(i+1)*.034)
      const a:[number,number,number]=[x,canopy(z)-.048,z],b:[number,number,number]=[u,canopy(v)-.048,v]
      m.rod(a,b,.124,veneer,4)
      if(i%3===0)m.rod([x,a[1]-.056,z],[u,b[1]-.056,v],.053,strip,4)
    }
  }
  const back=distanceOf(0,28)-sectors[0].pitch/2
  for(let j=0;j<18;j++){
    const r=back+.383*j,y=ascent(0,27)*(1-j/18)
    arc(m,.016,y-.016,r+.191,.386,-.391,.391,wool,44)
    for(const a of [-.19,0,.19]){
      const [x,z]=radial(r+.389,a)
      m.box(x,y-.035,z,1.14,.027,.046,amber,-a)
    }
  }
  m.place(0,0,focus,0,1,start)
  coreStairs(m,v.stair!,.019,y,true)
  for(const k of [0,y])levelNumber(m,28.669,k+1.476,44.279,k?1:0)
  // The upper interpretation windows sit under the stepped roof.
  for(let j=-5;j<=5;j++){
    const a=j*.065,k=m.data.length
    m.box(0,0,0,5.182,4.314,.229,veneer)
    m.box(0,.796,-.168,4.489,1.471,.119,black)
    for(const x of [-1.392,0,1.392])m.box(x,.853,-.237,1.311,1.364,.027,metal(0x334343,.693))
    m.box(0,.727,-.293,4.574,.092,.511,ash)
    const [x,z]=fanPoint(78.864,a)
    m.place(x,y,z,-a,1,k)
  }
  for(const s of [-1,1])hangingSign(m,s*11.476,3.681,53.128,canopy(53.128-focus),3.174,276,-s*.145)
}

function platform(m:Fabric){
  const y=1.092
  const stage:XZ[]=[[-8.895,.071],[8.895,.071],[8.895,8.877],[4.21,9.455],[-4.21,9.455],[-8.895,8.877]]
  m.prism(stage,.017,y-.017,veneer,ash)
  m.edging(stage,y-.093,.084,.071,gold)
  m.edging(stage,.262,.05,.071,strip)
  m.box(0,y,.812,17.621,13.942,1.319,oak)
  m.box(0,1.348,1.685,16.217,10.681,.477,veneer)
  for(let i=-9;i<=9;i++)m.box(i*.859,y,1.961,.06,10.894,.091,gold)
  // The facilities catalogue lists a 41 square metre LED wall.
  const w=Math.sqrt(41*16/9),d=w*9/16
  m.box(0,3.011,2.194,w+.187,d+.19,.34,dark,0,true)
  m.sign(0,3.106,2.367,w,d,[5,0xffffff,-76,1.032])
  for(let j=m.data.length-48+7;j<m.data.length;j+=12)m.data[j]=.174+.5625*m.data[j]
  m.box(0,8.697,2.158,9.32,2.474,.257,black,0,true)
  m.sign(0,8.793,2.291,9.077,2.269,screen(276,1.243))
  for(const s of [-1,1]){
    stairs(m,{from:[6.928*s,11.227],to:[6.928*s,9.005],base:.024,rise:y-.024,width:2.144,handrails:0})
    m.box(s*9.007,3.418,1.282,6.885,11.376,1.776,oak)
    m.box(s*8.669,y,3.117,.391,10.772,5.095,veneer)
    m.box(s*8.269,2.569,5.218,.084,9.714,.149,strip)
    m.box(s*8.408,y,5.613,.809,10.932,.494,oak)
    m.box(s*6.858,2.117,2.629,1.764,8.433,.346,black)
    for(let i=0;i<3;i++)portrait(m,s*6.858,2.937+i*2.425,2.872,1.416,1.721,8+(i+(s>0?0:2))%4,0,.371)
    for(let i=0;i<8;i++){
      const a=s*(10.263-.011*i*i)
      m.box(a,6.942+i*.489,8.447,.981,.481,.711,black,0,true)
      m.box(a,6.966+i*.489,8.821,.845,.419,.052,dark)
    }
    m.rod([s*9.857,10.824,8.474],[s*9.857,14.769,8.474],.073,dark)
    for(let j=0;j<4;j++)m.box(s*(1.842+j*1.225),y,8.889,.539,.181,.356,dark)
  }
  m.box(0,y,7.802,.831,.097,.721,black)
  m.box(0,1.184,7.779,.683,1.007,.456,veneer)
  m.box(0,2.171,7.791,.892,.103,.612,black)
  m.sign(0,1.601,8.013,.612,.153,screen(281,1.121))
  m.rod([-.247,2.267,7.879],[.029,2.574,7.693],.028,dark)
  m.rod([.026,2.572,7.691],[.056,2.607,7.646],.068,black,7)
  for(const y of [10.823,11.251])m.rod([-10.221,y,7.772],[10.221,y,7.772],.071,dark)
  for(let j=-11;j<=11;j++){
    const x=j*.876
    m.box(x,10.778,7.759,.091,.621,.222,dark)
    m.rod([x,10.779,7.739],[x,10.476,7.508],.335,black,9,.337,true)
    m.dome(x,10.456,7.511,.114,.084,strip,7,2,true)
  }
}

function acoustics(m:Fabric){
  const start=m.data.length
  for(let j=0;j<10;j++){
    const r=27.336+j*5.455,h=14.208+j*.041
    arc(m,h,1.067,r+.36,.681,-edge,edge,oak,j*2+13,oak,true)
    arc(m,h+.271,1.047,r+3.067,4.802,-edge,edge,ceiling,j*2+21,ceiling,true)
    arc(m,h-.055,.062,r+.55,.068,-edge,edge,strip,31,strip,true)
    for(const s of [-1,1]){
      const a=s*edge
      const [x,z]=radial(r,a)
      m.box(x,.021,z,1.368,h+.03,1.194,oak,-a)
      const [u,v]=radial(r+2.574,a-s*.689/r)
      m.box(u,.019,v,.305,h,4.362,veneer,-a)
      m.box(u,3.226,v,.349,.161,4.496,ash,-a)
      if(j!==1&&j!==8){
        m.box(u,.026,v,.366,3.128,2.619,dark,-a)
        m.box(u,3.324,v,.443,.398,.989,amber,-a)
      }
      for(let k=0;k<4;k++){
        const [px,pz]=radial(r+2.57,s*(k+.569)*.112)
        spot(m,px,h+.269,pz,.113)
      }
    }
  }
  m.place(0,0,focus,0,1,start)
}

export function panRoom(m:Fabric,v:Venue){
  skin(m,v,0,v.ceiling,dark,veneer)
  m.cap(fanPlan,.017,wool)
  m.cap(fanPlan,v.ceiling-.009,ceiling,true)
  platform(m)
  gallery(m,v)
  acoustics(m)
  rake(m,0)
  rake(m,1)
  seatingRails(m,v.seating!)
}
