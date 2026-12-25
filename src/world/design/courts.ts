import type {Relief} from '../geo.ts'
import {random} from '../movement.ts'
import {Court,cellSeed,center,charger,hasBench,halfDepth,moduleWidth,parking,planted,spot,type Row,type Lot} from '../courts.ts'
import {Fabric,type Surface,paint,metal,stone,slate,iron,light,grass,tile,rectangle} from './fabric.ts'
import {drape,path} from './landscape.ts'
import {rosette} from './planting.ts'

const terraces=[0xc4afa0,0xc1b39e,0xb7ac9d,0xb5a48d,0xad9987,0xbbb6ac]
const granite=stone(0x7d756c,.246),travertine=stone(0xd4c7b1)
const concrete=stone(0xada290),cream=paint(0xeadfbf),yellow=paint(0xe1ae41)
const ivory=metal(0xe5e1d5,.31),cobalt=metal(0x2c5aa0,.29)
const basalt=stone(0x504b47),wood=stone(0x865330),soil=grass(0x443a24)
const shades=[grass(0x435a22),grass(0x3f591f),grass(0x55642b),grass(0x385327)]
const emerald=light(0x6effc8,.73,.85)
const port=(()=>{
  const f=new Fabric()
  f.box(0,-.1,0,.51,.22,.42,slate)
  f.box(0,.115,0,.376,1.066,.265,ivory)
  f.box(0,.689,.137,.343,.459,.021,iron)
  f.box(0,.959,.152,.164,.135,.009,metal(0x345050))
  f.box(0,1.105,.15,.31,.022,.015,emerald)
  f.box(.165,.496,.05,.102,.313,.104,basalt)
  f.rod([.185,.712,.044],[.289,.253,.039],.032,iron,4)
  f.rod([.289,.253,.039],[.411,.181,.074],.032,iron,4)
  f.rod([.411,.181,.074],[.247,.85,.066],.032,iron,4)
  return f
})()
const seat=(()=>{
  const f=new Fabric()
  for(const side of [-.79,.79])f.box(side,-.094,0,.16,.504,.476,basalt)
  for(let j=0;j<4;j++)f.box(0,.404,j*.129-.193,2.018,.071,.116,wood,0,true)
  f.box(0,.415,-.226,2.012,.336,.066,wood)
  return f
})()
const bollard=(()=>{
  const f=new Fabric()
  f.rod([0,-.096,0],[0,.537,0],.185,ivory,6)
  f.rod([0,.535,0],[0,.636,0],.187,cobalt,6,.186,true)
  return f
})()

/** One layer of draped pavement and low street furniture. Tall foliage
 * belongs to the canopy renderer so the same plant LODs and wind apply. */
export function forecourt(m:Fabric,terrain:Relief,row:Row){
  const {a,count,seed,type}=row
  const width=count*moduleWidth,d=halfDepth(type),car=parking(type)
  const formal=type===Court.Terrace
  const flags=tile(terraces[seed%terraces.length],formal?.81:.58)
  const slab=formal?travertine:granite
  const stripe=(u:number,v:number,w:number,h:number,s:Surface,offset:number)=>{
    const [x,z]=spot(row,u,v)
    drape(m,terrain,rectangle(x,z,w,h,a),s,offset)
  }
  if(car){
    stripe(0,0,width,d*2,tile(seed%2===0?0x686360:0x686a6b,-1.31),.095)
    // Opposing rows share a drive strip. Keep all strips below marked
    // bays and streets to avoid painting over the transport network.
    stripe(0,4.216,width,2.89,tile(0x585658,-2.14),.057)
    stripe(0,-d+.33,width,.69,flags,.138)
    stripe(0,-d+.706,width,.122,cream,.151)
    for(let i=0;i<=count;i++)stripe((i-.5*count)*moduleWidth,0,.088,4.365,cream,.146)
  }else{
    stripe(0,0,width,d*2,flags,.079)
    stripe(0,d-.115,width,.194,basalt,.105)
    stripe(0,-d+.253,width,.342,tile(0x6e6258,.336),.099)
    if(formal)stripe(0,d-.482,width,.141,tile(0xe0d0aa,.14),.103)
  }
  for(let i=0;i<count;i++){
    const id=cellSeed(row,i),u=center(row,i)
    if(planted(row,i)){
      const [x,z]=spot(row,u,car?-.87:-.16)
      const y=terrain.at(x,z),h=.35+.05*(seed%4)
      const b=car?2.055:1.86
      m.box(x,y-.179,z,b,.179+h,b,slab,a)
      m.box(x,y+h-.031,z,b+.094,.081,b+.094,concrete,a)
      m.box(x,y+h+.047,z,b-.27,.026,b-.27,soil,a)
      // Ground cover is clipped to the raised bed. Leave the central
      // stem and the pedestrian side of a bench clear.
      for(let j=0;j<4;j++){
        const p=u+(j%2?-.438:.438),q=(car?-.87:-.16)+(j<2?-.468:.468)
        const [xx,zz]=spot(row,p,q)
        if(formal&&j===2)rosette(m,xx,y+h+.076,zz,.465,.64,9)
        else m.dome(xx,y+h+.081,zz,.411+.076*random(id+j),.22+.36*random(id+17*j),shades[(seed+j)%4],6,2)
      }
      if(car){
        const [xx,zz]=spot(row,u,1.32)
        m.copy(bollard,xx,terrain.at(xx,zz)+.106,zz,a)
      }
    }else if(car){
      const [x,z]=spot(row,u,-1.928)
      const y=terrain.at(x,z)
      m.box(x,y+.08,z,1.53,.147,.196,basalt,a)
      for(const offset of [-.476,.476]){
        const [xx,zz]=spot(row,u+offset,-1.928)
        m.box(xx,y+.081,zz,.271,.15,.198,yellow,a)
      }
      if(charger(row,i)){
        const [xx,zz]=spot(row,u-.71,-2.434)
        m.copy(port,xx,terrain.at(xx,zz)+.132,zz,a)
        stripe(u,2.047,1.91,.187,paint(0x479b86),.148)
      }
    }else{
      if(i===Math.floor(count*.5))continue
      if(hasBench(row,i)){
        const [x,z]=spot(row,u,-.82)
        m.copy(seat,x,terrain.at(x,z)+.076,z,a)
      }else if(formal||id%3===1){
        for(const q of [-.713,.713]){
          const [x,z]=spot(row,u+q,1.47)
          m.copy(bollard,x,terrain.at(x,z)+.079,z,a)
        }
      }
    }
  }
}

/** Keep draped infill below paths, drive lines and raised bays. */
export function apron(m:Fabric,terrain:Relief,lot:Lot){
  drape(m,terrain,lot.ring,tile(0x605e5b,-1.73),.037)
  if(!lot.entry)return
  drape(m,terrain,path(lot.entry,5.54),tile(0x6e6b65,-2.06),.046)
  drape(m,terrain,path(lot.entry,4.98),tile(0x5a5755,-2.06),.055)
  const [[x,z],[u,v]]=lot.entry
  const angle=Math.atan2(v-z,u-x)
  for(const side of [-1,1]){
    const a=x+2.79*Math.cos(angle)-side*2.56*Math.sin(angle)
    const b=z+2.79*Math.sin(angle)+side*2.56*Math.cos(angle)
    m.copy(bollard,a,terrain.at(a,b)+.052,b,angle)
  }
}
