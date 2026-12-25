import {track,racingLine} from '../arena.ts'
import {Fabric,type Draft,type Vec,type XZ,at,rounded,metal,paint,stone,light,screen,slate,iron,silver,brass,teal,ivory,pearl} from './fabric.ts'

const g=track.deck
const rail=metal(0x819195,.47),sand=stone(0xb7a887,.34),edge=metal(0xdee0d8,.28)
const lamp=light(0xfff6da,7.1,.04)
const line=paint(0xece8d4)
const white=metal(0xece5d2,.19)
const seats=paint(0x2861a6,5),chairs=paint(0x1b4586,5)
const shadow=paint(0x161f25)
const oval=(r:number)=>rounded(0,0,r*2,r*2+90,r-.015,13)

function turf(m:Fabric,t:Fabric,f:Fabric){
  m.prism(oval(68.6),-3,g+3,slate,stone(0x898377))
  // The cap retains local x,z as UVs. At altitude this also keeps the
  // eight lane markings steady, without hundreds of coplanar ribbons.
  m.cap(oval(49.93),g+.032,paint(0xa1473b,6))
  m.quad([-34.4,g+.098,-53],[-34.4,g+.098,53],[34.4,g+.098,53],[34.4,g+.098,-53],paint(0x37672d,1),68.8,106,-34.4,-53)
  const half=track.straight*.5
  for(let i=0;i<8;i++){
    const r=track.radius+track.width*i
    const stagger=i>0?Math.PI*2*(track.width*i-.1):0
    const start=racingLine(stagger,r)
    const end=racingLine(stagger*(r+track.width)/r,r+track.width)
    t.rod(at(start,g+.056),at(end,g+.056),.089,line)
    for(const side of [-1,1]){
      const a=-half+side*.5
      t.box(-r-track.width*.5,g+.039,a,track.width,.024,.075,line)
    }
    if(i){
      t.box(-r-.39,g+.041,-half+3.35,.125,.024,.77,line)
      t.box(-r-.72,g+.041,-half+3.35,.12,.024,.81,line)
    }
  }
  for(const side of [-1,1]){
    const z=side*52.5
    const posts=new Fabric()
    for(const x of [-3.66,3.66]){
      posts.rod([x,g+.1,z],[x,g+2.54,z],.131,white,8)
      posts.rod([x,g+.15,z+side*1.93],[x,g+.15,z],.088,white)
      posts.rod([x,g+.15,z+side*1.93],[x,g+2.54,z+side*.83],.058,silver)
      posts.rod([x,g+2.54,z],[x,g+2.54,z+side*.83],.072,silver)
    }
    posts.rod([-3.72,g+2.54,z],[3.72,g+2.54,z],.131,white,8)
    t.copy(posts,0,0,0)
    for(let i=0;i<=32;i++){
      const x=-3.66+i*7.32/32
      f.rod([x,g+2.518,z+.79*side],[x,g+.15,z+side*1.91],.014,edge,3)
    }
    for(let i=0;i<=11;i++){
      const y=g+.15+i*2.368/11,v=z+side*(1.91-1.12*i/11)
      f.rod([-3.66,y,v],[3.66,y,v],.016,edge,3)
    }
    for(const x of [-33.96,33.96]){
      t.box(x,g+.1,z,.06,1.61,.06,edge)
      t.box(x-.185,g+1.41,z,.37,.31,.032,paint(0xeab637))
    }
    t.box(0,g+.045,side*71,13.4,.028,6.31,paint(0xa64d3b))
    t.box(0,g+.07,side*72,8,.042,3.54,stone(0xcbb69a))
    // Coaches' benches beside the home straight.
    t.box(-48.37,g+.082,13.45*side,1.83,.46,11.3,chairs)
    t.box(-49.22,g+.19,13.45*side,.19,1.97,11.42,slate)
    t.box(-48.39,g+2.09,13.45*side,1.91,.19,11.53,edge,0,true)
    for(const v of [-5.52,0,5.52])t.box(-47.58,g+.12,13.45*side+v,.092,2.05,.11,silver)
  }
}

// Half circles close into 90 m tangents. The outside facade faces out,
// but the seat risers and painted treads must face the pitch and sky.
function bowl(m:Fabric,t:Fabric,f:Fabric){
  const outside=oval(68.63),lip=oval(68.17)
  m.link(outside,-.52,outside,14.89,sand)
  m.link(outside,14.89,lip,14.89,white)
  m.link(lip,14.89,lip,14.45,cream)
  m.link(lip,14.45,oval(50.44),3.51,chairs)
  m.link(oval(50.44),4.15,oval(50.44),g,slate)
  m.link(oval(50.4),4.08,oval(50.4),g+.21,paint(0x10272f))
  let prev=oval(50.4),y=4.14
  for(let i=0;i<23;i++){
    const next=oval(50.4+(i+1)*.762)
    const surface=i===11||i===0?ivory:i%6===3?chairs:seats
    t.link(prev,y+.448,prev,y-.018,surface,0)
    t.link(next,y+.448,prev,y+.448,surface,0)
    y+=.448
    prev=next
  }
  t.link(lip,y,prev,y,white)
  const bay=(r:number,phi:number,side:number):XZ=>[r*Math.sin(phi),side*(45+r*Math.cos(phi))]
  const aisle=(base:XZ,tip:XZ,door:boolean,hasAd:boolean)=>{
    const [x,z]=tip,[u,v]=base,a=Math.atan2(z-v,x-u),dx=Math.cos(a),dz=Math.sin(a)
    t.rod(at(base,4.82),at(tip,14.98),1.33,cream)
    const run=17.86
    // The shaft is parallel to the tangent. The steps run radially.
    if(door){
      const bx=u+dx*9.09,bz=v+dz*9.09
      t.box(bx,8.07,bz,2.7,2.9,2.66,shadow,a)
      t.box(bx,10.86,bz,2.98,.225,3.26,edge,a,true)
      for(const s of [-1,1])t.box(bx-s*dz*1.47,8.01,bz+s*dx*1.47,3.15,2.89,.277,cream,a)
    }
    t.rod([x,-.07,z],[x,14.87,z],1.37,cream,4,1.12)
    if(hasAd){
      const k=6+Math.abs(Math.floor(x*2+z))%4
      t.sign(u-dx*.22,2.99,v-dz*.22,6.7,1.08,screen(k,.66),a+Math.PI*.5)
    }
    const lower=[u+dx*.2,5.1,v+dz*.2] as Vec
    for(const d of [0,run*.5,run]){
      if(door&&d===run*.5)continue
      const h=lower[1]+10.15*d/run
      f.rod([lower[0]+dx*d,h-.52,lower[2]+dz*d],[lower[0]+dx*d,h+.65,lower[2]+dz*d],.089,silver)
    }
    f.rod([lower[0],lower[1]+.65,lower[2]],[x,15.84,z],.088,rail)
  }
  for(const side of [-1,1]){
    for(let j=-5;j<=5;j++){
      const phi=Math.PI*j/10
      aisle(bay(50.38,phi,side),bay(68.69,phi,side),j%2===0,true)
    }
    for(let j=-3;j<=3;j++)aisle([side*50.38,j*11.25],[side*68.69,j*11.25],j%2===0,side>0)
  }
}
const cream=stone(0xd3c8ac,.28)

function pavilion(m:Fabric,t:Fabric,f:Fabric){
  const roof=metal(0x5b6970,.38)
  m.box(-71,-2,0,6,17.8,87,sand)
  m.box(-73.88,5.54,0,.66,9.31,86,teal)
  m.box(-68.45,14.8,0,9.9,3.46,83,teal)
  m.box(-69.52,14.57,0,13.1,.39,85.7,slate,0,true)
  m.box(-68.62,18.15,0,11.1,.46,84.64,cream,0,true)
  t.box(-74.82,7.8,0,1.38,5.81,31.22,iron)
  t.sign(-75.54,8.09,0,30.36,5.27,screen(6),Math.PI*.5)
  for(const j of [-1,1]){
    t.box(-74.4,1.33,j*25,.64,4.88,22.6,teal)
    t.sign(-74.75,6.64,j*29,12.47,1.79,screen(107,.89),Math.PI*.5)
  }
  m.box(-61.55,19.66,0,29.32,.78,94.48,roof,0,true)
  t.box(-47,19.72,0,.42,.74,94.9,cream)
  t.box(-46.75,19.94,0,.21,.126,94.88,pearl)
  t.box(-78.22,5.74,0,8,.54,89.3,white,0,true)
  t.box(-82.19,5.59,0,.22,.67,89.42,brass,0,true)
  for(let i=-5;i<=5;i++){
    const z=i*8.7
    t.box(-74.62,.06,z,1.19,15.21,.78,ivory)
    t.rod([-75,1,z],[-71,23.75,z],1.54,silver,5,.64)
    t.rod([-75.35,2,z],[-81.26,5.88,z],.44,silver)
    t.rod([-71,23.74,z],[-49.26,20.72,z],.273,white)
    t.rod([-71,23.74,z],[-76,20.54,z],.279,white)
    t.box(-61.35,19.29,z,29,.41,.42,iron,0,true)
    for(let j=0;j<2;j++){
      t.box(-68.27,20.43,z-2.22+4.43*j,9.04,.24,4.1,paint(0x192f40,4))
      t.box(-57.48,20.43,z-2.22+4.43*j,10.45,.24,4.1,paint(0x213e4e,4))
    }
    f.box(-80.31,5.49,z,.24,.18,6.24,pearl,0,true)
    for(const k of [-1,1]){
      f.box(-75.1,2.05,z+k*1.55,.63,3.52,.11,silver)
      f.box(-77.3,.94,z+k*1.55,.15,2.04,.17,rail)
      f.box(-77.29,2.79,z+k*1.55,2.05,.12,.23,rail)
    }
  }
  // Entrances terminate the main stand. A shallow apron carries the flight
  // camera around the west side without a break at the stand's wall.
  m.box(-75.93,-1.94,0,14.75,4.26,89.87,stone(0x897d6b))
  for(let i=0;i<4;i++){
    const width=7.45-i*.57
    t.box(-74-width*.5,2.31+i*.171,0,width,.177,82.62,cream)
  }
}

function shell(m:Fabric,t:Fabric,f:Fabric){
  const stripBegin=t.data.length
  const route=oval(69.01)
  m.link(oval(68.71),9.97,oval(68.71),13.7,teal)
  m.link(oval(68.83),9.7,oval(68.83),10.01,brass)
  m.link(oval(68.83),13.69,oval(68.83),14.42,edge)
  for(let j=0;j<route.length;j++){
    const [u,v]=route[j],[x,z]=route[(j+1)%route.length]
    const l=Math.hypot(x-u,z-v)
    if(l<1)continue
    const sectors=l>80?10:1
    const a=Math.atan2(z-v,x-u),length=l/sectors
    for(let i=0;i<sectors;i++){
      const p=(i+.5)/sectors
      const X=u+(x-u)*p,Z=v+(z-v)*p
      if(X< -67&&Math.abs(Z)<44)continue
      const door=new Fabric()
      const opening=(i+j)%3===0
      door.box(0,-1,0,length*.85,8.16,.44,opening?iron:teal)
      door.box(length*.46,-1,.16,.84,10.74,1.11,cream)
      door.box(0,7.09,.62,length,.33,2.27,white,0,true)
      if(opening){
        door.sign(0,7.73,-.03,length*.8,1.42,screen(107,.75))
        for(const s of [-1,1])door.box(s*length*.209,1.16,.28,.085,5.83,.125,silver)
      }
      if((i+j)%2)door.box(0,6.86,1.49,length*.83,.137,.26,pearl)
      t.copy(door,X,0,Z,a+Math.PI)
    }
  }
  t.wash(stripBegin,2)
  const sign=screen(6,.87)
  for(const side of [-1,1]){
    m.box(0,11.05,side*110.96,22.68,8.28,1.38,slate,0,true)
    t.sign(0,11.59,side*110.19,21.61,7.11,screen(side>0?7:6,1.27),side<0?0:Math.PI)
    t.sign(0,12.96,side*111.68,20.05,5.5,sign,side>0?0:Math.PI)
    for(const s of [-1,1])t.box(s*8,8.64,side*111.96,.55,10.85,.84,iron)
  }
  for(const x of [-1,1])for(const z of [-1,1]){
    const px=x*50.15,pz=z*91.81
    const a=Math.atan2(px,-pz)
    const topX=px-x*4,topZ=pz-z*6
    m.rod([px,-1,pz],[topX,40.33,topZ],1.56,rail,7,.73)
    const bank=new Fabric()
    bank.box(0,36.56,0,12.86,5.16,1.09,iron,0,true)
    bank.sign(0,36.78,.56,12.28,4.69,lamp)
    m.copy(bank,topX,0,topZ,a)
    const cage=new Fabric()
    for(let i=-5;i<=5;i++)cage.box(i*1.08,36.47,.6,.088,5.37,.15,iron)
    for(let j=-1;j<=1;j++)cage.box(0,39.03+j*1.15,.64,12.72,.14,.19,slate)
    for(const side of [-1,1]){
      cage.rod([0,33,-.25],[side*5.3,36.64,0],.27,silver)
      cage.rod([side*5.3,36.64,-.71],[0,41.52,-.71],.25,rail)
    }
    t.copy(cage,topX,0,topZ,a)
    f.box(topX,41.72,topZ,.17,.24,.17,light(0xfe3c29,2.7,0))
  }
}

export const stadiumBowl:Draft=(m,t,f)=>{
  turf(m,t,f)
  bowl(m,t,f)
  m.wash(0,3)
  t.wash(0,3)
  pavilion(m,t,f)
  shell(m,t,f)
}
