import {Fabric,iron,metal,paint,light,silver,type Surface,type Vec} from './fabric.ts'
import {stripe,detail} from './vehicles.ts'
import {random} from '../movement.ts'
import {awningBulb} from '../stallLamps.ts'

const timber=paint(0x9a6b47),clay=paint(0x944523),dark=paint(0x39281c),linen=paint(0xeedeb9)
const shade:Surface=[20,0,-1,0],curtain:Surface=[21,0,-1,0]
const print=(patch:number,wrapping=0,tint=0xffffff):Surface=>[20,tint,patch,wrapping]
const jute=print(5,1),pot=metal(0xadafa8,.54),stripeTin=metal(0xa39c87)
const weave:Surface=[22,0xcf893d,0,0]
const copper:Surface=[22,0x976c42,1,0]
const rear=paint(0x3c302c)
const shopBack=[0,0,0,1,2,2,0]

// Model a real sagging sheet. The outer edge of the pitch is its front,
// facing into the street. A cord and a rolled flap sit just under the lip.
function sheet(m:Fabric,trade:number,close:boolean){
  const n=close?9:2,depth=close?4:1
  const point=(i:number,j:number):Vec=>{
    const u=i/n,v=j/depth
    return [(u-.5)*4.134,3.23-.487*v-.182*4*u*(1-u)+.093*(u-.5)
      -.08*Math.sin(Math.PI*v)+.055*Math.sin(Math.PI*u*5+v*1.8+trade),-1.72+3.69*v]
  }
  for(let i=0;i<n;i++){
    for(let j=0;j<depth;j++){
      const a=point(i,j),b=point(i,j+1),c=point(i+1,j+1),d=point(i+1,j)
      m.quad(a,b,c,d,shade,1/n,1/depth,i/n,j/depth)
      m.quad(b,a,d,c,shade,1/n,-1/depth,i/n,(j+1)/depth)
    }
    const a=point(i,depth),b=point(i+1,depth)
    m.quad(a,[a[0],a[1]-.15,1.934],[b[0],b[1]-.148,1.91],b,shade,1/n,.122,i/n,.81)
  }
  for(const x of [-1.835,1.835]){
    m.box(x,-.29,-1.36,.098,3.249,.099,timber)
    m.box(x,-.288,1.254,.062,2.88,.066,dark)
    if(close){
      m.rod([x,2.969,-1.56],[x,2.493,1.898],.066,timber)
      m.rod([x,1.799,1.258],[x,2.648,.63],.047,timber)
      for(let j=0;j<4;j++)m.box(x,2.397+j*.021,1.259,.101,.018,.096,j%2?linen:iron)
    }
  }
  // Drop fabric across the front after business hours. Columns stay put.
  m.quad([1.84,-.094,1.336],[1.84,2.401,1.336],[-1.84,2.401,1.336],[-1.84,-.094,1.336],curtain,1,1)
  const b=awningBulb
  const bulb=light(0xffdb90,2.1,.3)
  if(close){
    m.rod([-1.939,2.439,1.31],[1.94,2.439,1.31],.072,dark)
    m.rod([b.x,2.422,b.z],[b.x,b.y+.056,b.z],.022,iron)
    m.dome(b.x,b.y,b.z,.058,.083,bulb,6,3,true)
  }else m.sign(b.x,b.y-.068,b.z,.132,.136,bulb)
}

function provisions(m:Fabric,trade:number){
  // Produce crates, spice sacks, green coffee. The small piles have their
  // own silhouettes and planar projections across the lathed geometry.
  const goods=[0xb33315,0xcc8720,0x8b2815,0xb16924,0x8e742a]
  for(let j=0;j<5;j++){
    const x=(j-2)*.65,z=.761+.036*Math.cos(7*j+trade)
    const base=.627,h=.28+random(j+42)*.18
    const crop=trade===0?(j===0||j===3?print(6,2):j===1?print(6,2,0xfecf4e):print(7,2,0xa3c35e)):
      trade===2?print(7,2,j%3===2?0x946344:0xffffff):j%3===0?print(8,2):paint(goods[j])
    if(trade===0){
      m.box(x,base,z,.603,h*.61,.705,timber)
      for(let i=0;i<3;i++)m.box(x,base+i*h*.197,z+.356,.61,.023,.023,dark)
      m.dome(x,base+h*.569,z,.294,.185,crop,9,2)
      if(j%3===0)for(let a=0;a<7;a++)
        m.dome(x+.201*Math.sin(a*2.094),base+h*.573+.064+.021*a,z+.142*Math.cos(a*3.3),.067,.059,paint(0xb53a1f),6,2,true)
    }else{
      const y=base+h
      m.lathe(x,z,[[.248,base],[.308,base+.086],[.281,y-.056],[.302,y],[.252,y+.016]],9,jute)
      m.lathe(x,z,[[.264,y+.012],[.156,y+.154],[.035,y+.258],[.001,y+.262]],10,crop)
    }
  }
  for(let i=0;i<3;i++){
    const x=i===0?1.49:-1.49,z=-.32+i*.428,h=.91-.072*i
    m.lathe(x,z,[[.254,-.122],[.351,.26],[.292,h-.15],[.129,h],[.163,h+.11],[.001,h+.092]],8,jute)
    m.cylinder(x,h-.017,z,.144,.043,8,stripe)
  }
}

function textiles(m:Fabric){
  for(let k=0;k<5;k++){
    const x=(k-2)*.636
    for(let j=0;j<4+(k%3);j++){
      const z=.67+.042*Math.cos(k*3.14+j)
      const height=.63+j*.094
      m.box(x,height,z,.632,.09,.735,[stripe,linen,detail,print(1,1)][(j+k)%4],.022*Math.sin(k+j))
      m.box(x,height+.027,z+.366,.61,.032,.015,j%2?copper:weave)
    }
    const l=.63+.34*random(k+123)
    m.box(x,2.638-l,-.882,.375,l,.049,k%2?linen:detail)
    for(let j=0;j<3;j++)m.box(x,2.655-l+j*.04,-.848,.374,.033,.016,j===1?stripe:copper)
  }
}
function baskets(m:Fabric){
  for(let j=0;j<4;j++){
    const x=(j-1.5)*.772,z=.727
    const y=.621,h=.34+random(j+62)*.244
    const mat=j%2?copper:weave
    m.lathe(x,z,[[.207,y],[.081,y+h*.346],[.164,y+h*.484],[.377,y+h*.774],[.337,y+h],[.368,y+h+.041],
      [.175,y+h+.263],[.042,y+h+.323],[.041,y+h+.395],[.0003,y+h+.415]],11,mat)
    m.cylinder(x,y+h+.008,z,.371,.031,11,j%2?stripe:detail)
    if(j<3)m.rod([x+.214,1.816-.235*(j%2),-.71],[x+.214,1.816-.235*(j%2),-.551],.704,mat,12,.648,true)
  }
}
function pottery(m:Fabric,metalware:boolean){
  for(let j=0;j<6;j++){
    const x=(j%3-1)*.948+(j>=3?.18:-.19),z=j<3?.48:.926
    const y=j<3?.976:.626
    if(j<3)m.box(x,.628,z,.95,.351,.45,jute)
    const r=.278+.073*random(j+2),h=.341+random(j+87)*.29
    if(metalware){
      m.lathe(x,z,[[r*.74,y],[r,y+.085],[r,y+h],[r+.031,y+h+.028],[r*.287,y+h+.122],[.001,y+h+.127]],12,pot)
      m.cylinder(x,y+h+.118,z,.072,.06,7,dark)
      for(const side of [-1,1])m.box(x+side*(r+.057),y+h*.74,z,.173,.051,.114,iron)
    }else{
      const mat=j%2===1?clay:paint(0x492a1d)
      m.lathe(x,z,[[r*.48,y],[r,y+h*.43],[r*.887,y+h*.751],[r*.288,y+h],[r*.24,y+h+.146],
        [r*.39,y+h+.189],[r*.224,y+h+.191],[.001,y+h+.123]],10,mat)
      m.rod([x+.096,y+h*.527,z],[x+r+.071,y+h+.093,z],.11,mat,6,.065,true)
      m.rod([x-r*.715,y+h*.66,z],[x-r-.074,y+h,z],.058,mat)
      m.rod([x-r-.074,y+h,z],[x,y+h+.075,z],.053,mat)
    }
  }
}
export function pitchModel(trade:number,lod=0){
  const m=new Fabric(),close=lod===0
  if(lod===2){
    m.quad([-2.07,3.16,-1.72],[-2.07,2.61,1.97],[2.07,2.61,1.97],[2.07,3.16,-1.72],shade)
    m.box(0,-.11,-.551,3.69,2.59,1.648,rear)
    m.sign(0,.082,.302,3.66,2.255,print(0))
    return m
  }
  sheet(m,trade,close)
  const bg=print(shopBack[trade],0,0xd7cebd)
  m.box(0,-.233,-1.141,3.735,2.909,.38,rear)
  for(let j=0;j<2;j++)m.sign((j-.5)*1.769,.193,-.937,1.754,2.41,bg)
  m.box(0,-.179,.752,3.358,.789,.792,timber)
  m.box(0,.072,1.151,3.381,.49,.037,stripe)
  if(close){
    m.box(0,.583,.746,3.408,.045,.904,stripeTin)
    m.box(0,1.29,-.831,3.49,.057,.253,timber)
    if(trade<=2)provisions(m,trade)
    else if(trade===3)textiles(m)
    else if(trade===4)baskets(m)
    else pottery(m,trade===6)
    m.box(1.34,1.96,1.234,.846,.298,.051,dark)
    m.sign(1.339,1.971,1.272,.817,.282,[7,0,[18,126,16,31,127,27,30][trade],.12])
  }else{
    m.box(0,.609,.623,3.29,.56,.812,trade===6?silver:trade===5?clay:trade===4?weave:trade===3?linen:jute)
    m.sign(0,.62,1.036,3.29,.551,print([6,8,7,1,2,2,0][trade]))
  }
  return m
}
