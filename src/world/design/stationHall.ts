import type {Venue} from '../venues.ts'
import {Fabric,iron,ivory,metal,tile,screen,timber,stone,light,rectangle} from './fabric.ts'
import {carve} from './openings.ts'
import {slab,coreStairs} from './circulation.ts'
import {openings} from './access.ts'
import {decor,walnut,plaster,parlourPlant,settee,pendant,parquet} from './furnishings.ts'
import {bronze,hangingSign,soft,spot} from './offices.ts'
import {canvas,caption} from './exhibition.ts'
import {bookcase,notebooks,table,readingLamp,chair} from './joinery.ts'
import {cafePair,coffeeBar} from './cafe.ts'
import {modelEngine,fanlight,stationClock,truss} from './railPeriod.ts'

const pi=Math.PI,pale=metal(0xd3d4c5,.211),inlay=tile(0x5d4935,.273)
const marble=tile(0xc0b5a1,.473),oak=timber(0x724b32,true),plinth=stone(0xc8b697,.27)
const brassRail=metal(0x7d633d,.43)

function railing(m:Fabric,x:number,z:number,d:number,a:number,y:number){
  const begin=m.data.length
  m.box(0,.038,0,d,.109,.067,pale)
  m.box(0,.937,0,d,.091,.084,walnut,0,true)
  const n=Math.ceil(d/.195)
  for(let i=0;i<=n;i++){
    const u=d*(i/n-.5)
    m.box(u,0,0,.031,.972,.031,i%6===0?brassRail:pale)
    if(i%6===0)m.box(u,.944,0,.104,.182,.108,bronze)
  }
  m.place(x,y,z,a,1,begin)
}
function longBench(m:Fabric,x:number,z:number,w:number,a:number){
  const begin=m.data.length
  for(const side of [-1,1]){
    const u=(w*.5-.223)*side
    m.box(u,.01,0,.121,.373,.473,iron)
    m.box(u,.354,0,.11,.077,.587,iron)
    m.box(u,.334,-.241,.072,.628,.045,iron)
    m.box(u,.435,.146,.051,.219,.055,iron)
    m.box(u,.634,.012,.078,.054,.532,walnut)
  }
  for(let j=0;j<4;j++)m.box(0,.418,-.204+j*.131,w,.054,.12,walnut)
  for(let j=0;j<3;j++)m.box(0,.527+j*.14,-.208,w,.124,.048,walnut)
  m.place(x,.02,z,a,1,begin)
}
function gallery(m:Fabric,v:Venue,s:number){
  const y=v.levels[1]
  const upper=rectangle(s*16.162,0,16.416,12.936,0)
  const cutouts=openings(v).filter(o=>o[0][0]*s>0)
  slab(m,upper,cutouts,y,parquet)
  slab(m,upper,cutouts,y-.328,ivory,true)
  for(const ring of cutouts)m.walls(ring.slice().reverse(),y-.328,.328,ivory)
  m.box(7.98*s,y-.383,0,.169,.421,12.93,oak,0,true)
  railing(m,7.968*s,1.123,10.497,pi*.5,y)
  // The upper gallery is a 2057 conversion of the former offices.
  for(let i=0;i<4;i++){
    const u=s*(10+4*i)
    for(const side of [-1,1]){
      if(side===1||i<3)fanlight(m,u,7.812,6.337*side,.857,1.761,side===1?pi:0)
      spot(m,u,9.291,side*4.764)
      spot(m,u,5.098,side*3.629)
    }
    spot(m,u,5.098,0)
    pendant(m,u,9.283,0,.615,.255)
  }
  for(const t of [-1,1]){
    bookcase(m,23.826*s,y,t*1.919,3.578,s*pi*.5,t+3)
    table(m,s*17.454,y,t*2.537,0,2.764,.989,.761,walnut)
    for(let i=-1;i<2;i++){
      const u=17.454*s+i*.883
      chair(m,u,y,t*1.739,t===1?0:pi)
      notebooks(m,u,y+.762,t*2.511,t+27+i*53)
      readingLamp(m,u,y+.763,t*2.906,t===1?pi:0)
    }
    settee(m,10.18*s,y,t*4.591,2.895,t===1?pi:0,decor(3,.781))
  }
  if(s>0)bookcase(m,13.527,y,0,5.112,pi*.5,56)
  parlourPlant(m,22.763*s,y,5.105,.342)
  caption(m,7.878*s,y-.362,.822,1.238,157,s*pi*.5)
  m.cap(upper,9.285,plaster,true)
  m.box(7.968*s,9.114,0,.451,.297,13.012,ivory,0,true)
  m.box(16.124*s,9.096,0,16.387,.082,.137,ivory)
}
function sideRooms(m:Fabric,s:number){
  for(const v of [-1,1]){
    m.box(28.623*s,5.211,v*3.021,8.553,.097,.112,soft,0,true)
    fanlight(m,28.191*s,3.811,v*4.646,1.096,2.986,v===1?pi:0)
    cafePair(m,26.41*s,.026,2.802*v,0,1)
    cafePair(m,30.42*s,.026,2.802*v,0,v>0?2:0)
    parlourPlant(m,s*32,.03,v*3.927,.251)
    pendant(m,s*28.716,5.24,v*2.778,1.177,.326)
  }
  canvas(m,32.831*s,1.18,0,3.598,2.4,s>0?7:15,s*pi*.5)
  m.cap(rectangle(28.64*s,0,8.54,9.53,0),5.311,plaster,true)
  m.box(24.323*s,5.207,0,.343,4.137,12.921,plaster)
  m.box(24.107*s,8.726,0,.102,.137,12.86,soft)
}
/** Axial passage from the public square through to the metre-gauge tracks. */
export function stationHall(m:Fabric,v:Venue){
  const perimeter=v.perimeter.slice().reverse()
  m.walls(perimeter,0,5.333,plaster)
  m.walls(perimeter,.01,.895,plinth)
  m.walls(perimeter,0,.178,walnut)
  // Only the outside walls of the wings rise to the gallery ceiling.
  for(const s of [-1,1]){
    for(const end of [-1,1]){
      m.box(16.103*s,5.245,end*6.423,16.378,4.122,.084,plaster)
      m.box(7.903*s,5.271,end*6.882,.121,4.08,.915,plaster)
    }
    m.box(0,5.175,s*7.307,15.837,8.127,.086,plaster)
    m.box(s*7.896,9.268,0,.146,4.051,14.622,ivory)
  }
  for(const e of v.entries)carve(m,{x:e.x,z:e.z,w:e.w,h:e.h+.087,d:e.d,a:e.a??0,y:-.063})
  m.cap(v.perimeter,.019,marble)
  const y=v.levels[1]
  m.box(0,y-.322,-5.714,15.939,.322,2.959,parquet,0,true)
  m.box(0,y-.349,-4.204,15.948,.378,.119,oak,0,true)
  railing(m,0,-4.244,15.864,0,y)
  for(const s of [-1,1]){
    gallery(m,v,s)
    sideRooms(m,s)
    m.box(s*2.173,.02,0,.119,.006,14.643,inlay)
    m.box(0,.023,1.477*s,65.642,.006,.102,inlay)
    for(const z of [-4.159,0,4.226]){
      const x=s*7.981
      m.cylinder(x,.02,z,.328,.411,8,bronze)
      m.cylinder(x,.431,z,.214,4.497,9,oak)
      m.cylinder(x,4.783,z,.26,.18,9,bronze)
      m.box(x,4.96,z,.639,.184,.624,walnut,0,true)
    }
    for(let j=-1;j<=1;j++){
      fanlight(m,j*4.514,8.123,7.15*s,.847,1.552,s>0?pi:0)
      if(!j)continue
      if(s>0||j<0)fanlight(m,j*4.514,3.63,7.182*s,1.371,2.683,s>0?pi:0)
    }
    for(let i=0;i<4;i++){
      const u=s*(10+i*4)
      if(u<0)fanlight(m,u,3.482,-6.353,1.255,2.491,0)
      if(u!==14&&u!==-18)fanlight(m,u,3.482,6.353,1.255,2.491,pi)
    }
    m.box(s*3.884,12.971,0,7.918,.197,14.636,ivory,0,true)
    m.box(0,9.68,s*7.109,15.813,.168,.268,ivory,0,true)
    m.box(0,9.835,s*7.041,15.784,.086,.095,soft)
    stationClock(m,0,8.168,s*6.935,s>0?pi:0,.997)
    m.sign(0,4.143,7.082*s,3.153,.789,screen(s>0?155:158,.383),s>0?pi:0)
    hangingSign(m,2.986*s,3.526,-4.041,y-.216,1.725,s>0?154:157)
    m.box(s*6.574,9.625,0,.179,.318,14.496,pale,0,true)
    for(const j of [-1,1]){
      m.box(s*6.887,5.116,j*7.07,.173,4.556,.277,pale)
      m.box(0,11.574,7.173*s,5.304,1.304,.114,light(0xffefd1,1.429,.622))
    }
  }
  for(let j=-2;j<=2;j++){
    truss(m,j*3.478,9.824,0,7.203,2.78,pale)
    if(j)pendant(m,3.478*j,9.806,1.671,2.723,.447)
  }
  coreStairs(m,v.stair!,0,y,true)
  coffeeBar(m,14.236,.029,-6.377)
  hangingSign(m,14.201,3.212,-4.507,5.115,3.245,154)
  for(const u of [10.056,17.737,21.906])cafePair(m,u,.025,4.43,0,u===10.056?2:1)
  for(const u of [-10.063,-21.755])longBench(m,u,5.118,3.161,pi)
  longBench(m,-19.897,-4.321,4.361,0)
  longBench(m,-4.479,5.002,3.231,pi)
  longBench(m,4.479,5.002,3.231,pi)
  hangingSign(m,-18.106,3.669,3.713,5.112,2.811,153)
  // Historic barred ticket office and preserved brass model.
  const x=4.623
  m.box(x,.054,-6.917,3.881,.984,.596,plinth)
  m.box(x,1.026,-6.846,3.956,.112,.803,walnut)
  m.box(x,1.135,-7.143,3.811,2.252,.216,light(0xffe2a4,1.221,.716))
  for(let j=-16;j<=16;j++)m.box(x+j*.116,1.097,-6.906,.047,2.297,.063,pale)
  m.box(x,3.379,-6.839,3.97,.236,.782,walnut,0,true)
  m.box(x,3.337,-6.568,3.885,.045,.042,soft,0,true)
  modelEngine(m,x,-6.003,0)
  caption(m,x,3.708,-6.909,2.213,159)
  for(const [u,z] of [[-2.426,-6.74],[-7.421,6.656],[7.178,6.583],[-16.024,5.874],[15.936,5.82],[23.511,-5.314]])parlourPlant(m,u,.031,z,.271)
  hangingSign(m,0,5.137,5.977,9.723,4.146,156)
}
