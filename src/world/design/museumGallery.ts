import {Fabric,brass,paint,stone,light,screen,metal,ivory,rectangle,timber} from './fabric.ts'
import {floorFinish,levelNumber,soft,spot,hangingSign,dark} from './offices.ts'
import {balustrade,mahogany} from './exhibition.ts'
import {decor,parquet,plaster} from './furnishings.ts'
import {history,paintingRoom,culture} from './museumObjects.ts'
import {hadar} from './hadar.ts'
import type {Venue} from '../venues.ts'

const dado=timber(0x935536)
const sandstone=stone(0xc4b6a2,.579)
const cream=stone(0xe0dbcf)
const strip=light(0xffeecf,1.596,.732)

function gallery(m:Fabric,h:number,i:number){
  const cols=[-3.558,3.558]
  for(const u of cols)for(const z of [-4.048,3.435]){
    m.box(u,.016,z,.574,h,.574,sandstone)
    m.box(u,.031,z,.63,h-.061,.623,decor(6,1.298,0xf1c298))
    for(const s of [-1,1]){
      m.box(u+s*.318,.027,z,.047,h-.061,.672,mahogany)
      m.box(u,.061,z+s*.32,.569,h-.113,.033,dado)
    }
    m.box(u,.013,z,.694,.354,.688,mahogany)
    m.box(u,h-.276,z,.798,.268,.784,mahogany,0,true)
    m.box(u,h-.292,z,.721,.054,.728,brass,0,true)
  }
  if(i>=2){
    for(let j=0;j<4;j++){
      const k=m.data.length
      const d=j%2===0?3.724:3.571,w=j%2===0?7.177:7.535
      m.box(0,-.302,d,w,.313,.165,mahogany,0,true)
      m.box(0,-.087,d,w+.039,.042,.214,brass,0,true)
      m.box(0,-.324,d+.172,w-.49,.023,.059,strip,0,true)
      m.place(0,0,-.31,j*Math.PI/2,1,k)
    }
    balustrade(m,rectangle(0,-.31,7.239,7.561,0))
  }
  if(i===3){
    m.box(0,h-.181,-.31,6.886,.16,7.261,dark,0,true)
    m.box(0,h-.192,-.31,6.712,.057,7.049,light(0xfff5db,2.192,1.428),0,true)
    for(let j=-3;j<=3;j++){
      m.box(j*.862,h-.273,-.31,.054,.132,7.059,mahogany,0,true)
      m.box(0,h-.268,-.31+j*.913,6.756,.126,.059,mahogany,0,true)
    }
  }
}

export function museumGallery(m:Fabric,v:Venue,i:number){
  const finishes=[decor(5,1.621,0xab9c89),stone(0xeee9dd,.877),parquet,decor(4,1.825)]
  const h=floorFinish(m,v,i,finishes[i],i===0?stone(0x817b6f):cream)
  // Leads and lamps around the perimeter preserve the central light well.
  for(let j=0;j<4;j++){
    const start=m.data.length
    // No track or lamp may cross a stair or lift opening.
    if(j===3&&i<3){
      m.box(-5.237,h-.081,-7.618,4.409,.079,.092,dark,0,true)
      m.box(5.998,h-.081,-7.618,2.814,.079,.092,dark,0,true)
    }else m.box(0,h-.081,-7.618,j<2?13.475:14.908,.079,.092,dark,0,true)
    for(const u of [-4.176,4.176,-1.985,1.985,-6.531,6.531]){
      if(j===3&&i<3&&u>-3.02&&u<4.57)continue
      spot(m,u,h-.084,-7.618,.09)
    }
    m.box(0,h-.118,-10.317,20.944,.13,.227,mahogany,0,true)
    m.box(0,h-.126,-10.212,20.87,.038,.041,strip,0,true)
    m.place(0,0,0,j*Math.PI/2,1,start)
  }
  const wall=i===0?paint(0x52605b):i===2?stone(0xf9f1e7):plaster
  // The east vestibule remains open, with daylight through narrow panes.
  if(i===1){
    for(let j=0;j<4;j++){
      const k=m.data.length
      for(const side of [-1,1]){
        m.box(side*6.161,0,10.394,8.727,.462,.161,dado)
        for(let p=0;p<4;p++)m.box(side*(2.291+p*2.393),0,10.378,.123,h,.193,dark)
      }
      if(j)m.box(0,.04,10.41,4.02,h-.048,.146,mahogany)
      m.place(0,0,0,j*Math.PI/2,1,k)
    }
  }else{
    m.walls(v.perimeter.slice().reverse(),.016,h,wall)
    m.walls(rectangle(0,0,21.14,20.761,0).reverse(),.017,.159,mahogany)
  }
  if(i)gallery(m,h,i)
  const car=v.car!,face=car.z+car.d*.5+.102
  levelNumber(m,car.x+car.w*.379,1.614,face,Math.abs(i-1),0,1.207)
  const heading=i===0?145:145+i
  hangingSign(m,-7.591,h-.769,3.785,h,2.217,heading)
  if(i===0)hadar(m)
  if(i===1)history(m)
  if(i===2)paintingRoom(m)
  if(i===3)culture(m)
}
