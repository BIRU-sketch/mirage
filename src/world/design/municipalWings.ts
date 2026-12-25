import {Fabric,metal,stone,paint,timber,light,screen,brass,rounded} from './fabric.ts'
import {floorFinish,hangingSign,spot,levelNumber,counter,officeRow,dark} from './offices.ts'
import {skin,clearRail} from './glazing.ts'
import {chair,bookcase,table,notebooks,readingLamp} from './joinery.ts'
import {settee,coffeeTable,decor,parlourPlant} from './furnishings.ts'
import {coffeeBar,cafePair} from './cafe.ts'
import {canvas} from './exhibition.ts'
import {random} from '../movement.ts'
import type {Venue} from '../venues.ts'

const white=stone(0xf4efe8),night=metal(0x212126,.167),grey=paint(0x666469)
const top=decor(13,1.46,0xc1b8b1),chalk=paint(0xd3cbc1),felt=paint(0x2d3437)
const glow=light(0xfff7e8,1.57,.981),day=light(0xcfe4ff,1.198,.883)
const ash=timber(0xaa7548),glass=metal(0x759e9f,.69)

/** Long white atria, with the black linear luminaires and transparent
 * side rails of the renovated offices. */
function lightCourt(m:Fabric,v:Venue,i:number,h:number){
  const edge=v.atrium!.ring
  if(i)for(let j=0;j<4;j++)clearRail(m,...edge[j],...edge[(j+1)%4],.019,1.026,night)
  if(i+1===v.levels.length){
    m.box(0,h-.16,3.352,3.612,.164,15.341,day,0,true)
    for(let j=0;j<11;j++)m.box(0,h-.245,3.352+(j-5)*1.499,3.61,.11,.066,night,0,true)
  }
  for(const s of [-1,1]){
    for(let j=0;j<4;j++){
      const z=3.352+(j-1.5)*5.16
      m.box(s*2.236,0,z,.789,h+.301,.564,white)
      m.box(s*1.776,h-.101,z,.137,.114,.133,night)
      m.box(s*1.176,h-.163,z,1.217,.084,.081,night)
      m.box(s*1.175,h-.181,z,1.196,.022,.054,glow,0,true)
    }
    for(const z of [3.352,19.382,-21.493]){
      const d=z===3.352?15.412:z<0?7.757:13.769
      const x=s*(z===3.352?3.794:2.619)
      m.box(x,h-.137,z,.128,.137,d,night,0,true)
      for(let j=0;j<9;j++)m.box(x,h-.143,z+(j-4)*d*.108,.077,.011,.184,glow,0,true)
    }
    for(let j=0;j<15;j++){
      const z=26.461-j*3.114
      m.box(s*5.843,0,z,.239,h,.181,white)
    }
    m.box(s*5.777,.021,1.812,.378,.328,47.014,white)
    m.box(s*5.721,.337,1.812,.447,.032,47.012,night)
  }
}

function study(m:Fabric,x:number,z:number,n:number){
  const k=m.data.length
  table(m,0,.023,0,0,1.289,4.463,.753,white)
  for(const s of [-1,1]){
    for(let j=-1;j<=1;j++){
      chair(m,s*.884,.021,j*1.44,Math.PI*.5*s+.068*j,j?grey:felt)
      notebooks(m,s*.424,.778,j*1.417,n+j+s*8)
    }
    readingLamp(m,0,.778,s*1.096,Math.PI)
  }
  m.place(x,0,z,0,1,k)
}

function stacks(m:Fabric,x:number,z:number,n:number){
  for(let j=0;j<4;j++)bookcase(m,x,.021,z+j*2.163,4.618,0,n*9+j,6+n%2)
}

function windowSeat(m:Fabric,s:number){
  const x=s*5.032
  table(m,x,.019,3.368,0,.687,12.537,.836,ash)
  for(let j=-3;j<=3;j++){
    const z=3.368+j*1.706
    chair(m,s*4.347,.019,z,-s*1.571,grey)
    if(j%2===0)notebooks(m,x,.857,z,598+j)
    else readingLamp(m,x,.857,z,-s*1.571)
  }
}

/** A set of small unbuilt city proposals in basswood and bronze.
 * Open a pair of avenues through the model and follow the river below. */
function scheme(m:Fabric,x:number,z:number,seed:number){
  const start=m.data.length
  m.prism(rounded(0,0,3.726,5.953,.152),.022,.693,night,ash)
  m.box(0,.715,0,3.666,.052,5.852,white)
  m.box(0,.767,0,3.587,.018,5.767,stone(0xada495))
  for(let j=-6;j<=6;j++){
    const u=Math.sin(j*.486+seed)*.69
    m.box(u,.785,j*.425,.339,.011,.539,glass,-.586*Math.cos(j*.486+seed))
    for(let i=-3;i<=3;i++){
      if(Math.abs(i*.485-u)<.392||j===1||i===2)continue
      const k=i*491+j*743+seed*71,r=random(k+34901)
      const tall=r>.787,h=.049+(tall?.383+r*r*.566:r*.243)
      const a=tall?brass:white
      m.box(i*.486,.786,j*.417,.318,h*.413,.326,white)
      m.box(i*.486-.023,.786+h*.41,j*.417,.203,h*.59,.247,a)
      if(tall)m.cylinder(i*.486,.782+h,j*.417,.026,.167,6,brass)
    }
  }
  m.sign(0,.164,2.982,1.787,.446,screen(270,.716))
  m.place(x,0,z,0,1,start)
}
function returns(m:Fabric,i:number,s:number,h:number){
  const slot=s<0?268:269
  const x=13.667*s
  for(let j=-1;j<=1;j++)for(const w of [-47.133,-42.692,-37.098])spot(m,x+j*4.727,h,w,.103)
  m.box(x,0,-49.213,14.675,h,.503,white,-.014*s)
  m.box(s*22.061,.018,-42.94,.383,1.01,13.347,white)
  m.box(s*22.044,h-.684,-42.94,.329,.69,13.35,white)
  for(let j=0;j<7;j++){
    const z=-48.936+2.031*j
    m.box(s*22.147,0,z,.429,h,.09,dark)
    m.box(s*(6.297+2.567*j),.013,-35.831-j*.137,.164,h,.311,dark)
  }
  m.box(s*13.572,.028,-36.209,16.168,.602,.366,white,-.05*s)
  if(s>0&&i===0){
    for(const j of [-1,1]){
      const x=14.477+j*5.849
      canvas(m,x,1.067,-48.912,2.371,1.834,j+6,0,ash,false)
      parlourPlant(m,x,.025,-47.833,.372)
    }
    m.box(14.357,2.667,-48.394,8.036,.309,1.434,ash,0,true)
    for(let j=-4;j<=4;j++)spot(m,14.357+j*.815,2.663,-47.881)
    coffeeBar(m,14.417,.02,-48.904,0,173)
    for(let j=0;j<4;j++)for(let k=0;k<2;k++)cafePair(m,8.342+3.55*j,.025,-42.382+3.764*k,.107*k,1+j%2,grey)
  }else if(s<0){
    stacks(m,-18.624,-46.391,68+i)
    bookcase(m,-13.056,.021,-48.349,9.455,0,121+i,8)
    study(m,-11.631,-43.004,i)
    settee(m,-7.934,.019,-38.172,3.464,Math.PI,grey)
    coffeeTable(m,-7.958,.022,-39.573,0)
  }else{
    for(let j=-1;j<=1;j++)canvas(m,x+j*4.166,.861,-48.844,3.362,2.084,(4*i+j+16)%16)
    officeRow(m,15.747,-39.132,4,7.533,0)
    if(i%2)scheme(m,8.674,-42.791,21+i)
    else study(m,8.611,-42.537,48+i)
  }
  hangingSign(m,s*6.134,2.649,-42.113,h,3.214,slot,1.572*s)
  parlourPlant(m,s*21.379,.019,-47.574,.421)
}

export function municipalWing(m:Fabric,v:Venue,i:number){
  const s=v.key==='civic-library'?-1:1
  const h=floorFinish(m,v,i,decor(13,1.523,0xe7e0d4),white)
  skin(m,v,i,h,night)
  lightCourt(m,v,i,h)
  returns(m,i,s,h)
  levelNumber(m,2.285*s,1.428,-8.464,i,Math.PI*.5*s)
  if(i===0){
    hangingSign(m,0,2.957,13.459,h,3.761,s<0?268:269)
    counter(m,3.473*s,.021,20.588,5.976,s*Math.PI*.5,top,dark)
    parlourPlant(m,3.522*s,.019,24.319,.403)
    if(s===1)scheme(m,-2.468,19.57,2)
    else{
      settee(m,4.578,.024,18.712,3.403,1.571,grey)
      coffeeTable(m,3.006,.019,18.779,1.571)
      bookcase(m,5.069,.022,23.123,3.621,1.571,163,5)
    }
    m.box(3.281*s,.021,14.149,4.764,h,.268,white)
    m.sign(3.281*s,1.453,14.287,3.562,.89,screen(s<0?268:270,.772))
  }else{
    for(const k of [-1,1]){
      const x=k*3.334
      if(k===-1&&s<0)stacks(m,x,15.837,122+i)
      else if(k===-1&&i%2===1)scheme(m,x,19.819,i+6)
      else if(s>0&&i%2===0)officeRow(m,x,19.523,4,7.516,1.571)
      else study(m,x,19.157,i*91+k+2)
      parlourPlant(m,k*4.75,.021,25.997,.428)
    }
  }
  if(s<0||i%2)windowSeat(m,-1)
  else{
    settee(m,-4.439,.024,3.384,3.551,-1.571,chalk)
    coffeeTable(m,-3.205,.021,3.352,-1.571)
  }
  windowSeat(m,1)
  for(const w of [-45.437,-34.949,-29.574,-24.531,-14.321,-7.727])spot(m,w< -35?s*5.779:w< -26?.744*s:0,h,w,.106)
  for(let j=-1;j<=1;j++)m.box(s*(-2.213),h-.112,-14.668+j*2.097,3.49,.115,.075,glow,0,true)
  settee(m,4.348*s,.021,-23.776,3.273,Math.PI*.5*s,grey)
  coffeeTable(m,s*2.976,.022,-23.756,1.571)
  parlourPlant(m,s*4.244,.02,-26.087,.453)
}
