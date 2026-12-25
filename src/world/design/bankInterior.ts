import {Fabric,brass,metal,paint,stone,light,timber,screen,TAU,rounded,type Surface,type Vec} from './fabric.ts'
import type {Tower} from '../towerPlan.ts'
import {floorPlate} from '../venues.ts'
import {officeRow,levelNumber,soft,dark,spot,counter,hangingSign} from './offices.ts'
import {parlourPlant} from './furnishings.ts'
import {chair,table,softSeat} from './joinery.ts'
import {swatch,mat,sectional,cloth,walnut,travertine,carrara,oak,cove,lightTray,nestingTables,battens,ringLamp,flax,print,opal,graphite} from './contemporary.ts'
import {towerFinish,floorBounds,rest,meeting,workFloor,paper} from './towerStorey.ts'
import {annexInterior,concourse} from './annexInterior.ts'
import {ticketStand,teller} from './bankMachines.ts'
import {crystal} from './exhibition.ts'

const half=Math.PI*.5
type Station=[x:number,z:number,a:number]
export const reception:Record<string,Station>={
  nib:[-5.01,2.053,0],zemen:[0,.126,0],wegagen:[4.22,.22,-half],
  dashen:[21.26,.51,0],
  awash:[-2.72,.174,half],sengatera:[10,1.114,0],
  'cbe-galleria':[7.898,4.28,0],'cbe-centre':[-7.487,4.439,0],
}

function honeycomb(m:Fabric,x:number,y:number,z:number,r:number,finish:Surface){
  const p=(j:number,d:number):Vec=>[x+d*Math.cos(j*TAU/6),y+d*Math.sin(j*TAU/6),z]
  for(let j=0;j<6;j++){
    m.quad(p(j,r),p(j+1,r),p(j+1,r-.048),p(j,r-.048),finish)
    m.rod(p(j,r),p(j+1,r),.031,finish)
  }
}

function welcome(m:Fabric,v:Tower,h:number){
  const i=m.data.length,{seed,metal:edge,accent,sign}=v.tower
  const [x,z,a]=reception[v.key],trim=metal(edge,.618),colour=paint(accent)
  const compact=h<3.868,w=compact?6.144:8.816,board=compact?3.757:4.848
  const light=compact?2.094:h*.567
  m.box(0,0,-2.182,w-.033,h,.495,seed===2?paper:graphite)
  for(const side of [-1,1]){
    m.box((w*.5-.067)*side,0,-2.092,.145,h,.453,trim)
    m.box((w*.5-.147)*side,.051,-1.846,.046,h-.162,.051,cove)
  }
  if(!seed){
    m.box(0,0,-1.882,w-.452,h,.103,walnut)
    for(let k=-4;k<=4;k++)for(let j=0;j<5;j++){
      const b=.662+j*1.048+(k%2===0?.496:0)
      if(b+.46<h)honeycomb(m,k*.916,b,-1.792,.585,(j+k)%4===0?cove:trim)
    }
    for(let j=-2;j<=2;j++){
      m.ring(j*1.341,h-.48+.104*(j%2),1.96,1.017,.073,.101,6,trim)
      m.ring(j*1.341,h-.509+.104*(j%2),1.96,1.001,.062,.032,6,opal)
    }
  }else if(seed===1){
    for(let j=-20;j<=20;j++){
      const u=j*.199
      m.box(u,0,-1.892,.142,h,.223+.216*Math.cos(j*.328),j%7===0?cove:colour,.157)
    }
    // Zemen's overhead baffles echo the rising silver fins outside.
    for(let j=-12;j<=12;j++){
      const u=j*.55,d=.232+.151*Math.sin(j*.584)
      m.box(u,h-d,2.118,.216,d,9.182,paper,0,true)
      m.box(u,h-d-.023,2.158,.067,.027,9.069,j%4===0?opal:trim,0,true)
    }
  }else if(seed===2){
    for(let i=-14;i<=14;i++){
      const a=i*.089
      const p=(r:number):Vec=>[Math.sin(a)*r,1.52+r*Math.cos(a),-1.817]
      m.rod(p(1.477),p(3.853),i%2?.082:.145,i%4===0?cove:trim,4,.239)
    }
    for(const r of [1.497,1.661,1.843])for(let i=-10;i<10;i++){
      const u=(j:number):Vec=>[Math.sin(j*.152)*r,1.524+r*Math.cos(j*.152),-1.793]
      m.rod(u(i),u(i+1),.059,colour)
    }
    ringLamp(m,0,h-.883,2.236,2.163,h,trim)
    ringLamp(m,0,h-.572,2.236,1.637,h,trim)
  }else if(seed===7){
    m.box(0,.009,-1.901,w-.367,h-.012,.149,colour)
    for(let j=-13;j<=13;j++){
      const x=j*.289,t=Math.cos(.388*j)*.628+.188*Math.sin(.913*j)
      const y=h-.571+t*.599
      m.box(x,0,-1.776,.135,y,.067,j%5===1?opal:paint(j%3===0?0x3269a4:0x26629c))
      m.box(x,y,-1.781,.135,h-y,.073,trim)
    }
    // Interlocking suspended fins over the blue granite counter.
    for(let j=-9;j<=9;j++){
      const q=h-.515-.562*Math.cos(j*.47)
      m.box(j*.531,q,2.184,.096,h-q,5.491,trim,0,true)
      m.box(j*.531,q-.037,2.184,.072,.038,5.481,opal,0,true)
    }
  }else if(seed===3){
    m.box(0,0,-1.884,w-.459,h,.16,colour)
    for(let j=0;j<5;j++)for(let b=0;b<19;b++){
      const point=(k:number):Vec=>[-2.806+.295*k,.307+.134*j+.184*Math.sin(.35*k+j*.58),-1.764]
      m.rod(point(b),point(b+1),.057,j===1?cove:trim)
    }
    lightTray(m,0,h,1.23,6.279,6.116,opal)
  }else{
    battens(m,0,.016,-1.855,w-.383,h-.017,0,seed%2?walnut:oak)
    lightTray(m,0,h,1.24,w+1.057,6.951)
  }
  m.box(0,light-board/8-.066,-1.584,board+.12,board/4+.12,.167,trim,0,true)
  m.sign(0,light-board/8,-1.497,board,board/4,screen(sign,.652))
  counter(m,0,.021,.373,w*.723,0,carrara,seed%2?graphite:walnut)
  m.box(0,.325,.829,w*.634,.403,.054,colour)
  m.sign(0,.336,.861,1.512,.378,screen(283,.571))
  if(v.tower.use==='bank'){
    const side=seed%2?-1:1
    ticketStand(m,side*(w*.371+.548),.439,.152*side,colour)
    m.box(0,.209,.864,w*.635,.026,.041,cove)
    for(let j=0;j<3;j++)teller(m,(j-1)*w*.218+.435,1.052,.657,j,trim)
  }
  for(const s of [-1,1]){
    parlourPlant(m,(w*.5+.798)*s,.021,-1.63,.397)
    m.box(s*(w*.371),.015,.371,.182,1.085,.969,trim)
  }
  m.place(x,0,z,a,1,i)
}

function service(m:Fabric,x:number,z:number,h:number,n:number,a:number,accent:Surface,slot=284){
  const k=m.data.length,w=n*2.318
  m.box(0,.022,-1.591,w+.329,h-.017,.171,accent)
  m.box(0,1.44,-1.494,w-.215,.741,.065,walnut)
  m.sign(0,1.482,-1.458,2.631,.659,screen(slot,.507))
  counter(m,0,.021,0,w,0,walnut,carrara)
  for(let j=0;j<n;j++){
    const u=(j-(n-1)*.5)*2.318
    if(j!==0)m.box(u-1.158,1.054,0,.043,.461,.819,crystal)
    levelNumber(m,u,.504,.468,j+1,0,.678)
    teller(m,u+.503,1.052,.233,j,accent)
    lightTray(m,u,h,-.459,1.984,2.019)
  }
  if(h>3.539&&n>3)hangingSign(m,-w*.257,2.483,.081,h,2.18,slot===296?404:412)
  for(const s of [-1,1])m.box((w/2+.053)*s,.023,-.662,.095,h-.022,2.071,graphite)
  m.place(x,0,z,a,1,k)
}

function hall(m:Fabric,v:Tower,h:number){
  const {seed,accent,metal:edge}=v.tower,body=paint(accent),trim=metal(edge,.524)
  const wait=(x:number,z:number,w=5.86,d=5.67)=>rest(m,{x,z,w,d},h,accent,seed)
  welcome(m,v,h)
  if(v.key==='nib'){
    service(m,-29.061,-1.02,h,7,-half,body)
    service(m,25.439,-1.028,h,7,half,body,296)
    for(const z of [-10.139,10.171]){
      wait(-18.784,z,7.111)
      wait(13.927,z,7.011)
      meeting(m,{x:35.131,z:z*.638,w:8.191,d:6.194},h,cloth(0x874729),true)
    }
    for(let j=0;j<3;j++)hangingSign(m,-24.18,2.982,j*6.471-1.013,h,2.918,j===1?284:287,-half)
  }else if(v.key==='zemen'){
    for(const s of [-1,1]){
      service(m,s*18.293,0,h,6,s*half,body)
      for(const z of [-15.002,12.852])wait(s*10.688,z)
      print(m,s*23.298,1.14,10.644,2.086,1.312,s*half,s===1?13:12)
    }
  }else if(v.key==='wegagen'){
    service(m,-18.689,11.126,h,5,Math.PI,body)
    service(m,12.632,-10.989,h,5,0,body,299)
    wait(-6.542,8.927,7.167)
    wait(18.187,7.971,6.078)
  }else if(v.key==='awash'){
    service(m,10.283,9.936,h,5,Math.PI,body)
    service(m,-12.896,-10.074,h,6,0,body,296)
    wait(-11.022,9.214)
    wait(16.863,-7.89,5.787)
    wait(6.144,-8.7,5.797)
  }else if(v.key==='dashen'){
    service(m,39.682,.512,h,6,0,body)
    service(m,27.328,-14.684,h,7,0,body,296)
    service(m,-16.897,2.198,h,5,-half,body,299)
    wait(41.046,8.309,7.911,4.71)
    wait(-3.07,11.964,7.936)
    wait(51.221,-4.016,6.373)
    wait(-10.046,-9.009,7.943)
    for(const x of [8.643,37.86,48.473])
      meeting(m,{x,z:-10.768-(x>30?3.016:0),w:8.249,d:4.664},h,cloth(accent),true)
    for(const x of [11.513,30.693,43.32]){
      ringLamp(m,x,h-1.316,5.788,1.692,h,trim)
      ringLamp(m,x,h-.916,5.788,1.031,h,trim)
    }
  }else if(v.key==='sengatera'){
    service(m,-24.268,-1.192,h,5,-half,body,294)
    wait(-8.211,7.971)
    wait(22.489,8.116)
    for(const z of [-12.087,-3.968])meeting(m,{x:-9.114,z,w:11.19,d:5.886},h,cloth(accent),true)
  }else{
    concourse(m,v,h)
    for(const s of [-1,1]){
      wait(s*15.384,12.341,7.929)
      service(m,s*21.949,7.169,h,3,s*half,body,seed===5?319:288)
    }
  }
  const bounds=floorBounds(v.perimeter)
  for(let j=-3;j<=3;j++)for(const s of [-1,1]){
    const x=bounds.x+bounds.w*j*.131,z=bounds.z+bounds.d*.401*s
    spot(m,x,h,z,.129)
    if(j===0||Math.abs(j)===3||Math.abs(v.car.x-x)<v.car.w*.5+.11||Math.abs(v.stair.x-x)<v.stair.w*.5+.11)continue
    m.box(x,h-.12,z*.44,.103,.115,bounds.d*.366,opal,0,true)
  }
  for(const s of [-1,1])for(const k of [-1,1]){
    const x=bounds.x+bounds.w*.397*s,z=bounds.z+bounds.d*.342*k
    if(v.key==='dashen'&&(s>0||k<0))continue
    m.cylinder(x,.021,z,.378,h,14,seed%2===0?carrara:paper)
    m.cylinder(x,.021,z,.418,.127,14,trim)
    m.ring(x,h-.358,z,.462,.094,.071,14,cove)
  }
}

export function bankInterior(m:Fabric,v:Tower,i:number){
  const h=towerFinish(m,v,i)
  if(!i)hall(m,v,h)
  else if(v.tower.use==='mall'||v.tower.use==='conference')annexInterior(m,v,i,h)
  else workFloor(m,v,i,h)
}
