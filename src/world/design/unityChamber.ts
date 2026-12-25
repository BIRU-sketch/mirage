import {arcZ,sectors,horseshoe,legs,plenary as floor,observers} from '../delegations.ts'
import {Fabric,ivory,stone,timber,brass,metal,screen,light,paint,TAU,type Vec,type Surface,type XZ} from './fabric.ts'
import {exhibit} from './furnishings.ts'
import {soft,bronze,dark} from './offices.ts'
import {carve} from './openings.ts'
import {stairs} from './stairs.ts'

const white=stone(0xf6f0e3),sapele=timber(0xb07141,true)
const blond=timber(0xd2a071),skirt=paint(0x1d3049)
const ebony=metal(0x1b2128,.207),blue=metal(0x2f575a,.283)
const silver=metal(0xe4e0da,.249),ink=metal(0x2c2424,.361)
export const carpet=paint(0xc7b7a4)
const pi=Math.PI

/** One continuous veneer sheet on each face. The work surface passes
 * through the tangent point to the parallel legs without end seams. */
function desk(m:Fabric,r:number){
  const path=(offset:number)=>{
    const list:XZ[]=[[-(r+offset),arcZ+legs]]
    for(let i=-24;i<=24;i++){
      const a=i*pi/48
      list.push([(r+offset)*Math.sin(a),arcZ-(r+offset)*Math.cos(a)])
    }
    list.push([r+offset,arcZ+legs])
    return list
  }
  const out=path(.289),inside=path(-.352),lip=path(-.29)
  const wall=(a:XZ[],y:number,b:XZ[],h:number,material:Surface)=>{
    m.link(a,floor+y,b,floor+h,material,0,true,false)
  }
  wall(inside,.788,inside,.071,sapele)
  wall(inside,.071,lip,.04,ink)
  wall(lip,.04,lip,.692,sapele)
  wall(lip,.692,out,.692,blond)
  wall(out,.692,out,.788,blond)
  wall(out,.788,inside,.788,blond)
  wall(path(.261),.792,path(-.288),.792,white)
  wall(path(-.315),.798,path(-.349),.798,brass)
  for(const s of [-1,1]){
    m.box(s*(r-.029),floor+.038,arcZ+legs-.035,.643,.748,.085,sapele)
    for(let j=0;j<4;j++)m.box(s*(r-.031),floor+.039,arcZ+j*legs/4,.597,.674,.074,blond)
  }
  for(let i=-9;i<=9;i++){
    const a=i*pi/18
    m.box(r*Math.sin(a),floor+.049,arcZ-r*Math.cos(a),.067,.666,.563,sapele,a)
  }
}

function microphone(m:Fabric,x:number,y:number,z:number,a:number,index:number){
  const from=m.data.length
  m.box(0,0,-.015,.314,.032,.148,ebony)
  m.box(0,.031,-.053,.302,.184,.042,ink,0,true)
  m.sign(0,.045,-.03,.275,.155,screen(index%7?190:189,.72))
  m.box(-.192,0,-.015,.063,.026,.083,ebony)
  m.rod([-.192,.021,-.036],[-.197,.225,-.045],.016,ebony)
  m.rod([-.197,.225,-.045],[-.184,.325,.132],.017,ebony)
  m.rod([-.184,.325,.13],[-.182,.345,.176],.035,dark,5,.032,true)
  m.box(.098,.032,.023,.023,.008,.016,index%17?soft:light(0xcd4922))
  m.place(x,y,z,a,1,from)
}

function dais(m:Fabric){
  const start=m.data.length
  m.box(0,0,6.102,11.846,.674,4.408,ivory)
  m.box(0,.638,6.11,11.861,.053,4.433,carpet)
  m.box(0,.688,7.271,11.303,.302,2.028,carpet)
  m.box(0,.636,4.992,9.842,.778,.687,sapele)
  m.box(0,1.398,4.989,9.89,.071,.741,blond)
  m.box(0,1.456,4.987,9.803,.019,.673,white)
  m.box(0,.711,4.641,9.692,.041,.027,brass)
  m.box(0,1.303,4.642,9.776,.032,.022,brass)
  for(let j=-3;j<=3;j++){
    microphone(m,j*1.331,1.475,4.975,0,j)
    m.box(j*1.331,1.473,4.663,.398,.081,.043,white)
    m.box(j*1.331,1.513,4.639,.216,.012,.006,dark)
    m.box(j*1.331+.461,1.47,5.163,.245,.012,.299,white,.061*j)
  }
  for(const s of [-1,1])stairs(m,{from:[s*7.132,6.581],to:[s*5.901,6.581],base:.039,rise:.652,steps:4,width:1.453})
  // A shallow tambour wall below the 10.77 × 2.115 metre display.
  m.box(0,0,8.343,11.944,6.515,.449,blond)
  for(let j=-28;j<=28;j++)m.box(j*.203,1.048,8.104,.023,3.022,.039,bronze)
  for(let j=-7;j<=7;j++){
    const x=j*.337,q=(1-Math.abs(j/8)**2)
    m.box(x,1.018,8.018,.316,1.31+q*1.181,.181,blue)
    m.box(x-.071,1.024,7.913,.056,1.351+q*1.07,.046,metal(0x488681,.367))
  }
  // Patinated relief, with a brass sun and two branches above the dais.
  m.rod([0,2.77,7.932],[0,2.77,7.801],1.116,bronze,29,1.116,true)
  m.rod([0,2.77,7.796],[0,2.77,7.771],.972,blue,29,.972,true)
  for(let j=0;j<21;j++){
    const a=j*TAU/21
    const v=(r:number):Vec=>[r*Math.sin(a),2.77+r*Math.cos(a),7.738]
    m.rod(v(.166),v(.465),.069,brass,3,.022)
  }
  for(const s of [-1,1])for(let j=0;j<13;j++){
    const a=pi*(j/19-.048)
    const point=(b:number,r:number):Vec=>[s*r*Math.sin(b),2.74-r*Math.cos(b),7.794]
    m.rod(point(a,.684),point(a+.179,.684),.041,brass)
    m.rod(point(a,.677),point(a+.192,.877),.145,bronze,5,.014)
  }
  m.box(0,3.782,7.841,11.112,2.459,.642,ebony,0,true)
  for(let k=-2;k<=2;k++){
    const x=-2.154*k
    m.sign(x,3.962,7.503,2.153,2.115,exhibit([5,10,8,9,4][k+2]),pi)
    m.box(x-1.068,3.927,7.486,.018,2.166,.046,dark)
  }
  m.box(0,3.888,7.498,10.841,.031,.061,soft,0,true)
  for(const s of [-1,1])m.box(s*5.842,0,8.187,.422,6.811,.89,white)
  m.box(0,6.511,8.293,12.11,.26,.971,white,0,true)
  // Lectern offset from the president's desk.
  m.box(5.351,.033,3.443,1.462,.151,1.3,ebony)
  m.box(5.351,.175,3.388,.857,1.113,.384,sapele)
  m.box(5.351,1.256,3.413,1.103,.113,.61,ebony,0,true)
  m.sign(5.351,.867,3.186,.843,.213,screen(14,.41),pi)
  microphone(m,5.351,1.37,3.396,0,2)
  m.place(0,floor,0,0,1,start)
}

const sweep=1.921
export function rim(r:number,count=68,angle=sweep){
  const arc:XZ[]=[]
  for(let i=0;i<=count;i++){
    const a=angle*(2*i/count-1)
    arc.push([r*Math.sin(a),arcZ-r*Math.cos(a)])
  }
  return arc
}
function arcSection(m:Fabric,points:XZ[],mat:Surface,n=68,span=sweep){
  for(let j=1;j<points.length;j++){
    const [r,y]=points[j-1],[q,t]=points[j]
    m.link(rim(r,n,span),y,rim(q,n,span),t,mat,0,true,false)
  }
}
function galleries(m:Fabric){
  const y=observers,start=m.indices.length
  arcSection(m,[[11.942,y],[11.942,y+.386],[12.921,y+.386],[12.921,y]],skirt)
  arcSection(m,[[13.571,y],[13.571,y+.797],[14.778,y+.797],[14.778,y]],carpet,36,.793)
  // Inner balcony edge. The rear interpreter strip follows a wider arc.
  arcSection(m,[[10.586,y+.561],[10.586,y-.364],[12.404,y-.364],[12.404,floor]],white)
  arcSection(m,[[12.542,floor],[12.542,y-.226]],ivory)
  arcSection(m,[[15.078,y],[15.078,12.477]],white)
  arcSection(m,[[10.554,y+.362],[10.554,y+.043]],skirt)
  arcSection(m,[[10.518,y+.561],[10.663,y+.561]],white)
  arcSection(m,[[10.518,y+1.015],[10.518,y+.949],[10.688,y+.949]],blond)
  arcSection(m,[[12.367,floor+3.23],[12.367,floor+1.803]],ink)
  arcSection(m,[[12.296,floor+1.829],[12.296,floor+1.751]],blond)
  arcSection(m,[[14.951,12.508],[14.951,y]],ivory)
  arcSection(m,[[14.93,12.591],[14.93,12.494]],soft)
  for(let i=-51;i<=51;i++){
    const a=i*sweep/51,k=m.data.length
    m.box(0,y-.043,-10.545,.041,.931,.065,i%5?white:bronze)
    m.box(0,y+.883,-10.537,.052,.125,.095,ink)
    m.box(0,y+.981,-10.571,.424,.063,.085,metal(0x875235,.435))
    m.box(0,floor,-12.32,.067,1.812,.157,blond)
    m.box(0,floor+3.156,-12.32,.065,.532,.147,blond)
    if(i%14===0)m.box(0,floor+1.79,-12.308,.324,1.513,.211,blond)
    else if(i%4===0)m.box(0,floor+1.812,-12.318,.078,1.402,.157,silver)
    if(i%4===2)m.box(0,floor+2.232,-12.355,.411,.228,.071,metal(0x436370,.42))
    m.box(0,y,-14.83,.079,3.861,.301,blond)
    m.box(.246,y,-14.83,.053,3.861,.301,silver)
    m.place(0,0,arcZ,a,1,k)
  }
  for(const s of [-1,1]){
    const a=.397*s
    const xx=12.452*Math.sin(a),zz=arcZ-12.452*Math.cos(a)
    carve(m,{x:xx,y:floor+.038,z:zz,a,w:1.958,h:2.433,d:1.152},start)
    const gate=m.data.length
    for(const j of [-1,1])m.box(j*.984,0,0,.124,2.47,.448,sapele)
    m.box(0,2.387,0,2.121,.173,.446,sapele,0,true)
    m.box(0,2.364,0,1.962,.034,.046,soft,0,true)
    m.sign(0,2.74,-.12,2.291,.561,screen(185,.347),pi)
    m.place(xx,floor+.025,zz,a,1,gate)
    const x=14.894*s,z=-2.53
    carve(m,{x,y,z,a:pi/2,w:2.173,h:2.496,d:1.311},start)
    for(const k of [-1,1])m.box(x,y,z+k*1.113,.411,2.517,.146,sapele)
    m.box(x,y+2.452,z,.413,.151,2.391,sapele,0,true)
    m.box(x,y+2.434,z,.061,.034,1.992,soft,0,true)
    m.sign(x+s*.236,y+2.679,z,1.909,.492,screen(186,.441),-s*pi/2)
    // Short rises between the flanks of the two banks.
    const k=m.data.length
    stairs(m,{from:[0,-12.907],to:[0,-14.332],base:y,rise:.797,steps:5,width:1.273})
    m.place(0,0,arcZ,s*.849,1,k)
  }
}

export function unityChamber(m:Fabric){
  for(const {r,front,straight} of sectors){
    desk(m,r)
    const seats=horseshoe(r,front,straight,0)
    for(const [index,p] of seats.entries())microphone(m,p.x,floor+.792,p.z,p.a,index)
  }
  dais(m)
  galleries(m)
}
