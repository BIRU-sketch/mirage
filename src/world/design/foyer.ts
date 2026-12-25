import {Fabric,brass,metal,timber,iron,ivory,paint,stone,screen,rectangle,light,type Surface} from './fabric.ts'
import {stairs,type StairFinish} from './stairs.ts'
import {carve} from './openings.ts'
import {slab} from './circulation.ts'
import {mahogany,caption,barrier} from './exhibition.ts'
import {decor,walnut,parlourPlant} from './furnishings.ts'
import {bronze,spot,dark,soft,levelNumber,hangingSign} from './offices.ts'
import type {Venue} from '../venues.ts'

const verde=decor(14,1.941,0xbcc6b6),pale=decor(13,1.36,0xbcb6ad),bronzed=metal(0x744d37,.63)
const runner=paint(0x932730),slate=paint(0x172634)
const hallSteps:StairFinish={tread:pale,soffit:stone(0xc7bca5),nosing:bronzed,posts:bronze,rail:mahogany}
function disc(m:Fabric,x:number,y:number,z:number,r:number,colour:Surface){
  const start=m.data.length
  m.cylinder(0,0,0,r,.063,16,bronze,colour)
  m.ring(0,.052,0,r+.047,.064,.031,16,bronze)
  for(let i=start;i<m.data.length;i+=12){
    const v=m.data,p=v[i+1],n=v[i+4]
    v[i+1]=-v[i+2]
    v[i+2]=p
    v[i+4]=-v[i+5]
    v[i+5]=n
  }
  m.place(x,y,z,0,1,start)
}

/** East foyer after a concert tour photograph showing the wide flight,
 * four dark stone piers and the round openings in the portal wall. */
export function foyer(m:Fabric,v:Venue){
  const partition=m.indices.length
  const gate=26.347,low=2.962
  m.box(0,-.143,31.342,29.027,.166,10.778,pale)
  m.box(0,1.691,24.962,29.004,1.27,6.954,verde)
  m.box(0,2.944,25.068,28.809,.03,6.732,pale)
  const width=12.401
  stairs(m,{from:[0,34.216],to:[0,28.398],base:.026,rise:low-.026,width,steps:17,handrails:0},hallSteps)
  for(let j=0;j<17;j++){
    const y=.026+(j+1)*(low-.026)/17
    m.box(0,y-.169,34.216-(j+.5)*5.818/17+.018,1.378,.187,.374,runner)
  }
  m.box(0,low+.002,27.041,1.378,.019,2.812,runner)
  for(const s of [-1,1]){
    // Monumental fluted display piers at the sides of the doors.
    for(const [u,z] of [[2.379,30.231],[6.731,31.154]]){
      const x=u*s
      m.box(x,.038,z,1.064,3.96,1.035,verde)
      m.box(x,3.934,z,1.138,.216,1.147,bronze)
      m.box(x,4.129,z,.681,4.043,.667,verde)
      for(let j=-2;j<=2;j++)m.box(x+j*.132,4.224,z+.356,.056,3.942,.067,bronzed)
      m.box(x,7.911,z,.799,.368,.824,verde)
      m.box(x,3.29,z+.548,.696,.291,.044,bronzed)
      m.sign(x,3.354,z+.574,.636,.158,screen(150,.38))
      disc(m,x,4.527,z+.369,.285,bronzed)
    }
    m.box(s*4.787,low,gate,.081,3.936,.522,mahogany)
    // Side door leaves are folded against the inside of the jamb.
    for(const u of [1.786,3.063,6.671])m.box(s*u,low,gate-.468,.113,3.595,1.709,walnut)
    for(const [x,w] of [[2.417,1.368],[10.54,7.914]])m.box(x*s,low,gate,w,3.829,.589,stone(0x846b53,1.117))
    for(const u of [1.829,3.025,6.675])m.box(s*u,low,gate+.347,.179,3.921,.202,bronze)
    for(let j=0;j<3;j++){
      m.box(s*(1.853+j*4.97),.017,36.571,.136,4.405,.093,bronzed)
      m.box(s*(3.761+j*4.97),.017,36.571,.136,4.405,.093,bronzed)
    }
  }
  m.box(0,6.791,gate,29.034,11.487,.614,stone(0x776350,1.256),0,true)
  m.box(0,6.699,gate+.337,16.041,.18,.168,bronze)
  for(let i=-3;i<=3;i++){
    disc(m,i*2.454,9.299,gate+.323,.634,slate)
    disc(m,i*2.454,11.673,gate+.323,.651,slate)
  }
  for(const stage of [5.723,11.221])for(const side of [-1,1]){
    const x=side*11.943
    carve(m,{x,y:stage-.071,z:gate,w:2.673,h:3.028,d:1.733,a:0},partition)
    for(const u of [x-1.376,x+1.376])m.box(u,stage,gate,.125,3.085,.805,mahogany)
    m.box(x,stage+3.013,gate,2.897,.119,.744,bronze)
  }
  m.sign(0,7.226,gate+.326,4.93,1.229,screen(151,.349))
  for(let i=1;i<v.levels.length;i++){
    const floor=v.levels[i],top=v.levels[i+1]??v.ceiling
    // Stack the accessible galleries along the two sides of the stair.
    for(const side of [-1,1]){
      const outline=rectangle(11.148*side,31.545,6.614,10.012,0)
      const holes=side>0?[rectangle(v.car!.x,v.car!.z,2.773,2.771,0)]:[]
      if(i>1)holes.push(rectangle(8.798*side,31.45,1.539,6.006,0))
      slab(m,outline,holes,floor,pale)
      slab(m,outline,holes,floor-.244,ivory,true)
      m.box(side*7.913,floor-.293,31.533,.191,.407,10.118,mahogany)
      m.box(side*7.917,floor+.952,31.533,.12,.083,10.058,bronze)
      for(let j=0;j<17;j++)m.box(side*7.918,floor,26.626+j*.61,.061,.975,.061,bronzed)
      if(i<3)stairs(m,{from:[side*8.798,34.453],to:[side*8.798,28.447],base:floor,rise:top-floor,width:1.521},hallSteps)
      if(i===1)m.box(side*6.938,0,27.519,1.986,low,2.092,pale)
      for(const z of [27.784,35.572])spot(m,11.266*side,top-.259,z,.121)
    }
  }
  const car=v.car!
  for(const [j,y] of v.levels.entries())levelNumber(m,car.x-1.424,y+1.513,car.z-1.058,j,Math.PI/2,1.109)
  // Lower box office faces into the lobby.
  m.box(-12.87,.032,31.739,3.171,3.577,6.255,walnut)
  m.box(-11.188,1.054,31.739,.272,1.989,5.142,dark)
  for(let j=-1;j<=1;j++)m.box(-10.959,1.022,31.739+j*1.673,.129,1.783,1.409,metal(0x283331,.67))
  m.box(-10.891,.996,31.739,.719,.134,5.943,bronze)
  m.sign(-10.938,2.237,31.739,2.674,.676,screen(152,.442),-Math.PI/2)
  for(const s of [-1,1]){
    parlourPlant(m,s*7.462,.041,35.099,.43)
    m.box(s*11.093,1.294,36.331,1.659,2.453,.136,bronze)
    m.sign(s*11.093,1.315,36.249,1.593,2.387,screen(s>0?123:124,.443),Math.PI,true)
  }
  hangingSign(m,0,10.94,33.59,18.26,6.944,150)
}
