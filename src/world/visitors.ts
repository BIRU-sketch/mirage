import {wingStart,wingSpan} from './unionCampus.ts'
import {bays,position as inBay} from './labPlan.ts'
import {rotundaZ} from './sciencePark.ts'
import {plenary} from './delegations.ts'
import {belts,checkIn,jetways,gateDesk,queueZ} from './terminalPlan.ts'
import {auditoriumAt} from './venues.ts'
import {seatAt,type Auditorium} from './auditorium.ts'
import {random,routeFromPoints} from './movement.ts'
import {Way,positionAlong,type Route} from './network.ts'
import type {XZ} from './mesh.ts'
import type {Venue} from './venues.ts'

type Guest={u:number,v:number,dir:number,model:number,id:number,chance:number,rise:number,path?:Route}
export type Visit=(type:number,id:number,x:number,y:number,z:number,dx:number,dz:number,phase:number,motion:number)=>void
const guests=new Map<string,Guest[]>()

/** Visitor positions are local to the room, never inferred from real
 * identities. Activity, clothes and routes remain stable while circling. */
function programme(key:string,base:number,rise=0){
  const list:Guest[]=guests.get(key)??[]
  guests.set(key,list)
  return {
    pause(u:number,v:number,dir:number,model=1,chance=.82){
      list.push({u,v,dir:dir*Math.PI/180,id:base+list.length*193,model,rise,chance})
    },
    walk(points:XZ[],model:number,chance=.816){
      list.push({u:0,v:0,dir:0,id:base+list.length*193,model,rise,chance,path:routeFromPoints(points,Way.Path)})
    },
  }
}
const giorgisVisitors=programme('giorgis@0',83298217)
giorgisVisitors.pause(-8.241,-2.947,114,2,.713)
giorgisVisitors.pause(4.256,8.321,201,2,.633)
giorgisVisitors.pause(5.081,8.851,207,1,.553)
giorgisVisitors.pause(3.747,-14.938,0,-1,.688)
giorgisVisitors.walk([[-10.99,-3.131],[-9.548,-6.761],[-5.313,-10.676],[2.547,-11.262]],2,.711)
giorgisVisitors.walk([[6.419,9.61],[8.741,6.933],[9.212,1.82],[9.14,-5.411]],2,.513)
const piassaBooks=programme('arada@0',1984023191)
piassaBooks.pause(-9.41,6.264,0,-1,.934)
piassaBooks.pause(-9.216,8.128,177,1,.82)
for(const s of [-1,1]){
  piassaBooks.pause(16.988+s*.713,-.019*s,-s*90,-1,.883)
  piassaBooks.pause(12.141+s*.713,8.08,-s*90,-1,.617)
  piassaBooks.walk([[s*2.23,-10.546],[s*2.23,10.881]],s<0?3:4,.714)
  piassaBooks.walk([[-19.944,1.194*s],[-14.238,1.612*s]],s<0?1:4,.944)
}
piassaBooks.pause(21.13,1.349,266,3,.979)
const aradaArt=programme('arada@1',1985013804)
aradaArt.pause(2.393,-1.463,17,4,.946)
aradaArt.walk([[-6.532,1.72],[-1.487,1.379],[4.664,1.632]],5,.822)
for(let j=2;j<=13;j++){
  const staff=programme('arada@'+j,1984327431+3921*j)
  if(j%3!==0)for(const s of [-1,1])for(const u of [-2,0,2])staff.pause(.591+u*2.092,-3.441+1.171*s,s>0?180:0,-3,.553)
}
const museumLobby=programme('negari@0',1617715530)
museumLobby.pause(2.748,2.917,-132,4,.974)
museumLobby.pause(3.611,2.423,-108,2,.854)
museumLobby.pause(-2.49,.206,97,1,.749)
for(const s of [-1,1]){
  museumLobby.pause(5.368*s,-3.569,173,3,.887)
  museumLobby.pause(6.612*s,-20.717,0,-1,.851)
  museumLobby.pause(5.591*s,-18.813,183,1,.741)
  museumLobby.walk([[3.019*s,22.365],[3.114*s,15.541],[5.711*s,11.35],[7.416*s,5.863],[6.319*s,-1.883]],s<0?3:5,.827)
  museumLobby.walk([[3.045*s,-15.569],[3.139*s,-7.581],[3.127*s,-4.228]],s<0?1:4,.84)
}
const upperExhibit=programme('negari@0',1617915530,4.688)
upperExhibit.pause(1.924,-10.655,4,1,.953)
upperExhibit.walk([[-8.254,-19.251],[-4.6,-19.551],[0,-19.62],[6.731,-19.359]],4,.877)
const counters=programme('municipal@0',1245095861)
for(const x of [-3.504,-1.168,1.168,3.504])counters.pause(x,-5.022,0,-3,.911)
for(const x of [-3.388,1.351,3.514])counters.pause(x,-3.091,182,3,.803)
for(const s of [-1,1]){
  counters.pause(s*20.798,1.395,-s*90,-1,.851)
  counters.pause(s*18.736,1.378,s*90,5,.922)
  counters.walk([[s*10.914,15.069],[s*10.779,11.772],[s*15.289,11.77],[s*22.132,11.739]],1,.861)
  counters.walk([[s*3.638,14.811],[s*3.604,8.793],[s*4.327,3.965],[s*3.443,.066]],s===1?5:3,.928)
  counters.walk([[s*12.191,5.45],[s*11.49,-.244],[s*10.021,-5.977],[s*7.822,-9.998],[s*8.006,-14.947]],1,.637)
}
const chamber=programme('municipal@3',1245195861,.041)
for(const s of [-1,1])for(let j=-5;j<=5;j++){
  chamber.pause(j*1.163,-5.121+s*2.716,s>0?180:0,-3,.533)
}
for(const sign of [-1,1]){
  const building=sign<0?'civic-library':'civic-studio'
  for(let i=0;i<5;i++){
    const floor=programme(building+'@'+i,1267954297+i*9184+sign*45037)
    for(let j=-3;j<=3;j+=2){
      floor.pause(4.347,3.368+j*1.706,90,-1,.486)
      if(sign<0||i%2)floor.pause(-4.347,3.368+j*1.706,-90,-1,.374)
    }
    if(!i){
      floor.pause(sign*4.288,20.588,-sign*90,-3,.891)
      floor.pause(sign*2.377,20.588,sign*90,2,.679)
      floor.walk([[0,26.971],[0,16.011],[sign*1.989,13.938]],3,.777)
      if(sign>0)for(let j=0;j<4;j++)for(const s of [-1,1])floor.pause(8.342+3.55*j+s*.713,-42.382-.019*s,90*-s,-1,.719)
    }
    floor.walk([[-3.414,10.41],[-3.416,5.71],[-3.381,-3.911]],i%2?4:1,.763)
    if(sign<0&&i)floor.pause(-3.076,18.888,5,3,.631)
  }
}
const commission=programme('union-tower@0',1358173901)
for(let j=-1;j<=1;j++)commission.pause(2.693+j*2.598,-2.438,0,-3,.944)
commission.pause(1.971,-.395,191,1)
commission.pause(3.622,-.445,162,3)
for(let i=1;i<20;i++){
  const staff=programme('union-tower@'+i,1358181401+i*17481)
  for(const s of [-1,1])for(let k=-2;k<=2;k++){
    const x=i===19?1.589+k*1.143:2.152+k*1.9176
    staff.pause(x,i===19?s*1.48-.316:-6.974+s*1.171,s===1?180:0,-3,.538)
  }
}
const press=programme('summit-wing@0',1358140591)
const az=wingStart+wingSpan*1.5
for(const side of [-1,1])for(let j=0;j<2;j++)for(let k=-2;k<=2;k++){
  const u=side*5.067+k*1.378,v=54.077-5.032+3.54*j
  press.pause(u*Math.cos(az)+v*Math.sin(az),v*Math.cos(az)-u*Math.sin(az),az*180/Math.PI,-3,.482)
}
const summitVisitors=programme('au-lobby@0',1227712513)
summitVisitors.pause(-38.529,20.498,0,3)
summitVisitors.pause(-39.614,22.724,183,5)
summitVisitors.pause(17.649,29.221,-96,1)
summitVisitors.pause(16.634,29.117,79,3)
summitVisitors.walk([[-54.018,29.432],[-29.147,29.615],[-18.223,29.496],[-12.178,33.184],[-2.109,34.885]],1)
summitVisitors.walk([[46.312,29.856],[39.549,31.229],[31.623,33.214],[17.211,34.444],[7.319,34.571]],5)
summitVisitors.walk([[-43.938,24.883],[-47.61,18.193],[-47.989,5.62],[-47.316,1.72]],4)
const assemblyFloor=programme('mandela@0',1751313254)
for(const s of [-1,1]){
  assemblyFloor.pause(s*1.489,-7.018,0,-3,.832)
  assemblyFloor.walk([[s*9.567,26.29],[s*17.891,19.288],[s*22.161,13.886],[s*24.688,5.309]],3,.912)
  assemblyFloor.pause(s*15.679,-11.813,142*s,5,.716)
}
// Staff and clients use the signed counters. Walkers stay in the
// public aisles and never cross the service core or the moving lift.
const halls=[
  ['nib',-5.01,2.053,0,34],['zemen',0,.126,0,32],['wegagen',4.22,.22,-90,23],
  ['awash',-2.72,.174,90,18],['sengatera',10,1.114,0,24],
  ['dashen',21.26,.51,0,21],
  ['cbe-galleria',7.898,4.28,0,7],['cbe-centre',-7.487,4.439,0,5],
] as const
for(const [j,[key,x,z,degrees]] of halls.entries()){
  const guest=programme(key+'@0',18901730+j*135711)
  const a=degrees*Math.PI/180,c=Math.cos(a),s=Math.sin(a)
  const local=(u:number,v:number):XZ=>[x+u*c-v*s,z+u*s+v*c]
  for(const sign of [-1,1]){
    const u=sign*(key==='awash'?1.111:1.061)
    guest.pause(...local(u,-.447),-degrees,-1,.963)
    guest.pause(...local(u,1.512),180-degrees,sign>0?3:4,.745)
  }
  if(key==='nib'){
    guest.walk([[-8.439,15.463],[-8.439,7.232],[-13.971,5.785],[-21.937,3.816],[-26.509,3.816]],1,.94)
    guest.walk([[.271,8.793],[6.638,5.218],[19.224,5.218]],3,.817)
    guest.pause(-26.891,-.475,-98,4,.978)
    guest.pause(23.761,2.764,90,1,.895)
  }else if(key==='zemen'){
    guest.walk([[2.18,18.918],[2.18,7.702],[5.79,5.234],[15.587,5.234]],1,.91)
    guest.walk([[-2.414,-17.986],[-2.414,-6.977],[-4.834,-2.512]],3,.732)
    guest.pause(16.315,-2.826,90,4)
    guest.pause(-16.79,1.023,-90,1)
  }else if(key==='wegagen'){
    guest.walk([[27.426,-2.641],[15.285,-2.641],[15.285,-8.621]],4,.833)
    guest.walk([[9.078,13.966],[9.078,4.302],[7.277,3.131]],3,.947)
    guest.pause(10.489,-9.388,185,1)
  }else if(key==='awash'){
    guest.walk([[-22.867,1.257],[-16.485,1.257],[-16.485,-8.338]],3,.948)
    guest.pause(10.179,8.188,0,1)
    guest.pause(9.653,7.379,13,4)
  }else if(key==='dashen'){
    guest.walk([[23.647,10.929],[23.647,6.214],[34.717,5.435],[39.272,2.813]],4,.941)
    guest.walk([[8.818,9.813],[15.721,8.177],[18.698,4.529]],1,.864)
    guest.pause(41.156,1.686,184,3)
    guest.pause(27.371,-12.58,174,4)
  }else if(key==='sengatera'){
    guest.walk([[6.821,14.92],[6.821,5.116],[-4.464,1.078],[-21.168,1.026]],1,.963)
    guest.walk([[13.959,15.553],[13.959,5.837],[18.693,2.576],[22.568,-4.427]],4)
  }else{
    guest.walk([[1.206,19.75],[1.206,1.992],[1.206,-14.373]],4,.916)
    guest.walk([[-1.064,-18.641],[-1.064,-3.641],[-1.064,10.07]],1,.823)
  }
}
// Service aisles and seating follow the new first-floor bridge and the
// two stepped theatres. Avoid paths across service counters and lift wells.
for(let i=1;i<=3;i++){
  const shop=programme('cbe-galleria@'+i,10410844+i*52141)
  for(let j=0;j<4;j++){
    const x=(j-1.5)*9.81
    shop.pause(x-.918,16.814,-17,(j+i)%4,.823)
    shop.pause(x+2.424,13.265,93,(j+i+3)%5,.743)
    shop.walk([[x,12.74],[x,8.23],[x+2.162,7.724]],(j+i+1)%4,.723)
  }
  shop.walk([[-18.39,9.41],[-11.38,9.3],[13.311,9.302],[19.62,8.69]],4,.974)
  shop.walk([[-17.12,-1.46],[-2.513,-1.387],[-2.18,-11.524],[8.633,-11.677]],1,.941)
  shop.walk([[26.916,3.05],[16.041,3.05],[15.748,-3.724],[10.768,-5.127]],3,i===1?.921:0)
  for(const s of [-1,1]){
    shop.pause(9.214*s+.942,-19.263,157,i,.993)
    shop.pause(s*8.149,5.584,180,-2,.688)
    shop.pause(s*22.723,-6.991,s*104,4,.819)
  }
  shop.pause(-.67,-17.063,14,1,.839)
}
function cafeStaff(key:string,base:number,z:number){
  const team=programme(key,base)
  team.pause(-1.717,z+1.23,3,1,1)
  team.pause(1.293,z+1.226,179,3,.933)
  team.pause(-2.183,z+2.964,178,4,.929)
  team.pause(-2.067,z+3.883,165,1,.789)
  team.pause(.537,z+2.998,209,3,.922)
  team.walk([[2.361,z+3.307],[2.498,z+5.897],[4.999,z+7.384]],4,.856)
  return team
}
for(const i of [2,4,5]){
  const cafe=cafeStaff((i===2?'cbe-centre':'cbe-galleria')+'@'+i,15983447+i*13391,-15.123)
  for(const s of [-1,1])for(let k=0;k<4;k++){
    const x=(k*4.116+2.207)*s,a=k%2?0:.236*s
    for(const z of [8.914,14.871])for(const u of [-1,1]){
      const dx=u*(.713*Math.cos(a)+.019*Math.sin(a)),dz=u*(.713*Math.sin(a)-.019*Math.cos(a))
      cafe.pause(x+dx,z+dz,-u*90-57.29578*a,-1,.578)
    }
  }
  cafe.walk([[-13.786,12.774],[.124,12.664],[.143,-6.724]],3,.914)
  cafe.walk([[15.791,-6.866],[17.679,-5.911],[17.631,11.138]],1,.872)
}
for(const i of [1,3,4]){
  const staff=programme('cbe-centre@'+i,184740126+i*7481)
  for(const s of [-1,1])for(const j of [-1,0,1]){
    for(const u of [-1,1])staff.pause(11.521*j+u*1.229,s*15.503+.941,180,-3,.627)
  }
  staff.walk([[-19.191,.58],[-12.648,.541],[-9.418,-1.126],[13.872,-1.214]],1,i===4?0:.979)
  staff.walk([[14.607,-5.919],[15.691,-2.177],[15.672,8.318],[11.499,10.445]],3,.919)
  if(i!==4)staff.pause(.142,-4.443,0,-1,.981)
  else for(const x of [-3.78,-1.26,0,1.26,5.04])staff.pause(x,3.053,180,-3,.833)
}
for(let i=7;i<=8;i++){
  const box=programme('cbe-galleria@'+i,139771123+i*9847)
  for(const s of [-1,1]){
    box.pause(2.58*s,-12.751,0,-1,.91)
    box.pause(2.574*s,-11.084,179,i-4,.961)
    box.pause(2.289*s,-10.102,171,1,.806)
    box.walk([[2.284*s,-5.742],[9.19*s,-3.271],[9.21*s,4.468]],s>0?1:4,.948)
  }
}
const study=programme('headquarters@1',31603868)
study.pause(0,-2.61,180,-1,.944)
study.pause(1.275,-4.567,6,4,.918)
study.walk([[-5.388,5.388],[1.914,5.389],[1.94,12.942]],1,.852)
const highCafe=cafeStaff('headquarters@47',11614831,-4.962)
for(const s of [-1,1]){
  for(let j=0;j<3;j++)for(const a of [-1,1])study.pause(s*20.921,-7.157+j*4.643+1.122*a,a<0?0:180,-2,.647)
  for(let k=0;k<5;k++)for(const u of [-1,1]){
    const a=(k%2?.164:-.136)*s
    highCafe.pause((k*3.982+2.311)*s+u*.713*Math.cos(a),14.632+u*.713*Math.sin(a),-u*90-a*57.29578,-1,.708)
  }
}
highCafe.walk([[-9.348,11.846],[-1.653,11.718],[.749,7.973],[1.282,.844]],4,.868)
const welcome=programme('headquarters@0',1738116487)
welcome.pause(-2.695,2.002,0,-1,.87)
welcome.pause(0,2.002,0,-1,.995)
welcome.pause(2.696,2.002,0,-1,.77)
welcome.pause(2.578,4.163,194,3,.82)
welcome.pause(3.351,4.263,214,1,.58)
welcome.pause(-3.416,4.738,137,2,.684)
for(const s of [-1,1]){
  welcome.pause(15.704*s,7.91,-s*90,-1,.681)
  welcome.pause(15.704*s,8.619,-s*90,-1,.507)
  welcome.pause(15.704*s,11.48,-s*90,-1,.711)
}
welcome.walk([[2.417,16.915],[6.171,13.581],[9.119,8.431],[9.339,-4.823],[10.621,-10.753]],1)
welcome.walk([[12.69,-10.577],[12.49,1.21],[10.97,11.23],[5.17,16.56]],3,.686)
welcome.walk([[-3.235,13.971],[-8.122,10.782],[-8.314,-6.174],[-4.672,-10.432]],5,.637)
const deck=programme('headquarters@48',1738416428)
for(const s of [-1,1]){
  deck.pause(s*10.442,16.286,7,3,.841)
  deck.pause(s*11.167,16.261,28,1,.725)
  deck.pause(s*22.662,6.597,s*90,5,.898)
  deck.pause(-6.217*s,-16.263,179,3,.816)
  deck.pause(s*17.443,4.34,s*90,-1,.463)
}
deck.pause(-2.712,4.482,97,0,.67)
deck.pause(-2.783,3.523,63,2,.772)
deck.walk([[-10.551,11.126],[-5.831,9.022],[3.722,9.117],[11.671,10.815]],4)
deck.walk([[11.709,-12.687],[7.043,-7.114],[6.632,9.634]],3)
const origin=programme('national-museum@0',1881728344)
origin.pause(-1.07,-.386,90,0,.896)
origin.pause(-1.182,.194,79,5,.781)
origin.pause(2.674,-3.459,167,2,.936)
origin.walk([[-4.287,2.819],[-2.674,4.616],[2.215,3.846],[5.142,.76],[6.226,-2.998]],4,.627)
const history=programme('national-museum@1',1883728384)
history.pause(-1.964,.901,160,5,.794)
history.pause(-1.343,1.088,194,3,.793)
history.pause(-3.891,-4.582,176,1,.712)
history.walk([[-4.445,4.939],[-5.034,2.792],[-5.067,-2.724],[-2.651,-6.339],[3.045,-6.893]],0,.884)
history.pause(5.838,6.264,0,-1,.998)
const paintings=programme('national-museum@2',1884933421)
paintings.pause(-3.761,-8.241,196,0,.851)
paintings.pause(-2.965,-8.001,201,3,.902)
paintings.pause(7.787,2.735,71,5,.984)
paintings.pause(-.876,6.61,0,-1,.884)
paintings.walk([[6.081,7.185],[7.123,5.88],[6.871,-1.882],[4.924,-5.982]],1,.886)
const arts=programme('national-museum@3',1885773286)
arts.pause(.587,-7.071,180,5,.884)
arts.pause(3.962,6.771,-11,1,.889)
arts.pause(-.781,3.671,164,2,.841)
const gare=programme('legehar@0',1371391667)
gare.pause(15.984,-5.163,-10,0,.993)
gare.pause(11.957,-5.127,15,3,.944)
gare.pause(12.729,-3.251,199,1,.884)
gare.pause(15.777,-3.158,173,5,.893)
gare.pause(15.194,-2.689,123,2,.799)
gare.pause(5.219,-4.956,212,0,.732)
gare.pause(4.497,-4.912,175,4,.637)
for(const u of [10.056,17.737,21.906,26.41,-30.42])for(const s of [-1,1]){
  gare.pause(u+.713*s,Math.abs(u)>24?2.802:4.43,-90*s,-1,.776)
}
for(const u of [-10.063,-21.755,-4.479,4.479]){
  gare.pause(u-.571,Math.abs(u)>7?5.108:4.982,179,-1,.697)
  gare.pause(u+.177,Math.abs(u)>7?5.091:4.982,201,-1,.591)
}
for(const u of [-29.117,-21.053,-10.094,-3.233,3.642,8.971,17.593,26.625])for(const s of [-1,1]){
  gare.pause(u+.874*s,Math.abs(u)<8?9.267:9.061,-90*s,-1,.676)
}
gare.pause(-3.879,16.434,11,1,.87)
gare.pause(-3.121,16.468,-47,4,.81)
gare.pause(10.891,13.537,-57,0,.85)
gare.walk([[-28.661,14.043],[-6.926,13.752],[9.772,14.621],[19.226,14.223]],2,.872)
gare.walk([[3.207,12.128],[12.093,11.736],[28.92,12.176]],5,.832)
gare.walk([[-2.937,-5.425],[-.811,-3.266],[-.744,4.782],[-.62,8.977],[-6.557,11.006],[-17.887,10.974]],4,.846)
gare.walk([[5.233,1.172],[10.248,1.281],[14.053,.762],[14.263,9.827],[22.708,11.094]],3,.876)
gare.walk([[-5.539,1.283],[-10.226,1.314],[-11.927,4.381],[-12.266,5.008],[-16.443,5.056],[-18.228,3.027]],2,.694)
const flyers=programme('terminal-2@1',1912742663)
const reclaim=programme('terminal-2@0',1913495780)
for(const [i,x] of checkIn.entries()){
  for(let j=-5;j<5;j++){
    const u=x+(j+.5)*4.439
    for(const s of [-1,1]){
      const desk=u+s*1.18
      flyers.pause(desk,queueZ+.609,175+s*14,i%2===0?2:0,.947)
      flyers.pause(desk,queueZ-1.289,3*s,Math.abs(j+i)%6,.627)
    }
  }
  for(const s of [-1,1]){
    const q=x+s*11.662
    for(let j=-2;j<=2;j++){
      const lane=q+(j+.5)*1.387
      for(let row=0;row<4;row++){
        const u=lane+.319*(random(i*613+row*591+j+5523)-.5)
        const v=queueZ-3.274-row*1.318-.2*random(u*156)
        flyers.pause(u,v,Math.round(21*Math.sin(i+u+row)),Math.abs(5*j+row+i)%6,.591-row*.055)
      }
      flyers.pause(x+s*11.152+1.726*j,-43.584,-2,Math.abs(j+i*5)%6,.59)
    }
    flyers.walk([[x+4.07*s,-48.557],[x+4.409*s,-39.321],[x+4.479*s,-33.556]],1+i,.953)
    flyers.walk([[x+s*9.33,-56.815],[x+s*8.075,-49.039],[x+s*2.467,-44.917],[x+s*2.308,-32.151]],4-i,.751)
  }
}
for(const s of [-1,1]){
  for(let j=0;j<6;j++){
    const u=(23.844+2.559*j)*s
    flyers.walk([[u,-47.115],[u,-33.252],[u,-15.542],[34*s,-5.493]],j,.697)
  }
  for(let j=0;j<4;j++){
    flyers.walk([[-85,s*1.061+j*1.433-10.549],[-23,j*1.385-11.35],[25,j*1.118-11.665],[82,j*1.447-10.917]],j,.847)
    flyers.walk([[-81,32.43+j*.396],[-5.715,32.782+j*.411],[65,32.262+j*.49]],j+1,.921)
    flyers.walk([[-72,49.123+j*.632],[10.353,49.814+j*.37],[78.419,49.843+j*.436]],j+1,.954)
    flyers.walk([[10.144*s,-7.969],[s*(9.463+j*2.024),-1.996],[s*(9.463+j*2.024),24.776],[s*6.141,31.736],[s*6.083,48.372]],j,.942)
  }
  for(const u of [27.817,52.718,75.234]){
    flyers.pause(u*s,2.048,177,3,.981)
    flyers.pause(u*s+2.3,2.061,171,5,.883)
    flyers.pause(u*s,-.09,3,4,.783)
  }
  for(const u of [32.62,59.812,84.812]){
    for(let j=-3;j<=3;j++){
      reclaim.pause(u*s+j*.916,-24.395,178,-1,.613)
      reclaim.pause(u*s+j*.747,-6.531,-2,-1,.611)
    }
  }
  for(let j=0;j<5;j++){
    const x=s*(6.265+j*1.421)
    reclaim.walk([[28.8*s,-57.913],[s*32.368,-48.502],[s*26.163,-35.617],[23.097*s,-28.667],[x,-27.615],[x,-13.714],[x,9.421]],j,.987)
    reclaim.walk([[x,-10.025],[s*25.73,-11.077],[s*38,-9.133],[s*75.317,-11.321]],5-j,.693)
  }
}
for(const [i,u] of jetways.entries()){
  const desk=gateDesk(i)
  flyers.pause(desk,54.421,178,0,.998)
  flyers.pause(desk-1.169,54.411,189,5,.869)
  for(let j=0;j<5;j++)flyers.pause(desk+Math.sin(j),52.192-j*.775,0,j,.671)
  flyers.pause(u,56.081,-144,2,.984)
}
for(const x of belts){
  for(let j=-6;j<=6;j++){
    const u=x+j*1.874
    reclaim.pause(u,13.656,1,Math.abs(j+1)%6,.767)
    reclaim.pause(u+.111,22.047,182,Math.abs(j*7+2)%6,.553)
  }
  for(let j=0;j<4;j++){
    const z=28.45-j*.746
    reclaim.walk([[x-14.821,z],[x+4.791,z+.54],[x+12.712,z+.417]],j,.817)
  }
}
const registry=programme('secretariat@0',1588123941)
registry.pause(-3.366,-2.598,2,-1,.993)
registry.pause(1.116,-2.596,-4,-1,.938)
registry.pause(3.352,-2.596,4,-1,.998)
registry.pause(-2.736,-.693,191,1,.891)
registry.pause(-1.982,-.747,186,3,.861)
registry.pause(9.874,7.236,5,-1,.692)
registry.pause(9.411,10.562,179,-1,.804)
registry.pause(18.602,-1.234,179,3,.891)
registry.pause(19.19,-1.098,191,1,.751)
registry.pause(35.112,-.841,154,2,.743)
registry.pause(36.812,-.472,181,1,.689)
registry.walk([[3.93,11.323],[4.826,7.804],[5.87,4.989],[10.761,1.914],[15.261,1.729]],1,.881)
registry.walk([[16.454,1.977],[31.883,1.882],[44.813,2.347],[53.872,2.266]],5,.957)
for(let i=1;i<=8;i++){
  const research=programme('secretariat@'+i,1441962741+i*130473)
  research.pause(8.645,-2.982,193,1,.453)
  for(const s of [-1,1]){
    research.walk([[s*12.963,1.519],[s*32.281,3.218],[s*52.811,3.312]],s===1?1:3)
    for(let k=-2;k<=2;k++){
      const x=6.184*k
      const meet=i===8||i===3||i===1
      if(i===1&&s===1){
        research.pause(34.741+x+.873,6.463+x*.044,-177,-2,.817)
      }else if(meet){
        const a=s*8.84+k*1.184
        research.pause(34.741*s+a+s*.216,1.927-4.953+.044*s*a,-2.52*s,-3,.682)
        research.pause(34.741*s+a+s*.102,1.927-2.341+.044*s*a,180-2.52*s,-3,.801)
      }else{
        const a=x*2.106+(s===1?.5:-.5)*2.357
        if(Math.abs(k)>1)continue
        for(const z of [-6.065,-3.723]){
          research.pause(34.741*s+a-s*.044*z,1.927+z+.044*s*a,(z< -4?0:180)-s*2.521,-3,.764)
        }
      }
    }
  }
}
const embassy=programme('assembly@0',1222088931)
for(const s of [-1,1]){
  embassy.pause(s*1.276,-1.111,0,-1,.926)
  embassy.pause(s*1.039,.836,183,s===1?1:5,.861)
  embassy.pause(s*5.226,-8.472,184,s===1?4:2,.811)
  embassy.pause(s*5.931,-8.229,193,3,.648)
}
embassy.walk([[2.35,11.818],[1.973,7.973],[4.448,3.563],[9.919,2.472],[15.124,4.398]],1)
embassy.walk([[-.442,-5.087],[-1.219,-10.317],[-1.729,-14.962]],3)
embassy.pause(12.976,-14.785,0,3,.984)
embassy.pause(16.232,-12.671,181,1,.814)
for(let i=-1;i<=1;i++)for(const s of [-1,1])embassy.pause(14.418+2.792*i+.177*s,-7.162+.769*s,s===1?180:0,-1,.673)
const council=programme('assembly@0',1223751451,plenary)
council.pause(8.449,9.018,-41,3,.957)
council.pause(7.63,9.271,65,1,.911)
council.pause(-6.688,10.568,12,2,.855)
council.pause(-5.928,10.264,-7,4,.72)
council.walk([[-15.462,11.387],[-11.333,11.905],[-7.311,11.262],[-3.864,10.348]],5,.797)
council.walk([[13.216,1.739],[13.169,7.283],[13.813,10.692],[16.594,10.972]],1,.665)
// Public centenary exhibition. Keep cameras, queues and staff away from
// the central stair, lift, openings and protected furniture.
const protocols=programme('palace@1',183728001)
protocols.pause(-31.614,10.432,96,3,.733)
protocols.pause(-31.066,10.135,-68,2,.843)
protocols.pause(-45.938,7.334,36,1,.614)
protocols.pause(-59.016,9.884,-84,4,.473)
protocols.pause(-60.316,-.482,163,1,.673)
protocols.walk([[-38.744,3.262],[-44.027,3.521],[-59.151,3.881],[-67.366,3.592]],3,.75)
protocols.walk([[-82.684,3.773],[-76.627,4.312],[-71.139,3.928]],2,.936)
protocols.pause(12.946,8.929,-63,3,.84)
protocols.pause(8.811,10.417,-165,2,.874)
protocols.pause(8.254,10.771,-166,5,.823)
protocols.walk([[-9.012,3.784],[.982,3.147],[12.014,3.51],[16.956,3.517],[20.628,3.878]],4,.74)
protocols.pause(27.715,-4.989,123,3,.79)
protocols.pause(42.12,6.782,-11,5,.815)
protocols.pause(41.337,6.413,6,1,.875)
protocols.pause(53.538,7.965,23,2,.83)
protocols.pause(57.31,2.176,-162,4,.92)
protocols.pause(64.557,7.344,-17,1,.953)
protocols.walk([[28.192,2.479],[34.813,3.413],[45.238,3.764],[51.325,4.787],[60.913,5.272]],3)
protocols.walk([[56.112,-15.149],[55.934,-9.792],[55.944,-5.378],[55.984,1.322]],1)
const honours=programme('palace@0',182782339)
honours.pause(59.827,-21.211,-34,3,.732)
honours.pause(60.246,-21.626,-19,2,.813)
honours.walk([[50.221,-27.176],[55.632,-26.881],[59.324,-24.574],[65.573,-23.226]],5,.749)
const tour=programme('palace@2',189129940)
tour.pause(-49.992,11.793,-124,2,.678)
tour.pause(-39.327,3.993,83,4,.752)
tour.pause(52.193,7.667,13,1,.824)
tour.walk([[10.717,4.472],[15.774,6.067],[18.326,5.155],[25.996,3.882],[32.027,4.157]],3)
tour.walk([[-43.993,3.137],[-37.923,3.862],[-34.764,3.719],[-32.741,4.977],[-27.147,5.478]],5,.918)

// Science Museum. The lowest walkway and the first gallery use the
// same offsets as the exhibits so groups can stand beside a display
// without getting in the way of the central aisle.
const science=programme('science@0',205701147)
const upper=programme('science@1',205745070)
const roof=programme('science@2',205793407)
const polar=(a:number,r:number):XZ=>[r*Math.sin(a),r*Math.cos(a)]
const turn=(a:number,r:number):XZ=>[r*Math.sin(a),rotundaZ+r*Math.cos(a)]
for(const side of [-1,1]){
  const a=side*.748
  science.pause(...turn(a,3.449),a*180/Math.PI,0,.991)
  science.pause(...turn(a,5.751),180+a*180/Math.PI,side===1?1:2,.818)
  science.pause(...turn(a+.113*side,5.847),180+a*180/Math.PI-side*36,3,.681)
  science.walk(Array.from({length:15},(_,i)=>turn(side*(.076+.211*i),7.855)),side>0?4:1,.878)
  upper.pause(...turn(.682*side,11.326),180+39*side,3,.809)
  upper.pause(...turn(2.476*side,11.433),180+142*side,1,.922)
  roof.pause(...turn(2.768*side,11.274),180+158*side,4,.792)
}
for(const [i,a] of bays.entries()){
  for(const [floor,person] of [[0,science],[1,upper]] as const){
    const k=93*i+floor*4129
    for(const [side,inner] of [[-1,true],[1,false]] as const){
      const x=side*(.972+2.113*random(k+1265+side))
      const facing=a*180/Math.PI+(inner?180:0)
      person.pause(...inBay(i,inner,x,inner?4.467:4.338),facing+side*26,(i+floor+2)%6,.953)
      person.pause(...inBay(i,inner,x-.787,.14+(inner?4.467:4.338)),facing+side*12,(i+floor+4)%6,.653)
    }
    person.walk(Array.from({length:13},(_,j)=>polar(a-.242+j*.043,49.698)),(i+floor)%6,.832)
    if(i%2===floor){
      person.walk(Array.from({length:14},(_,j)=>polar(a-.265+j*.038,35.92)),(i+floor+1)%6,.726)
    }
  }
}
const foyer=programme('planetarium@0',205790035)
foyer.pause(4.421,7.214,0,-1,.993)
foyer.pause(4.329,9.211,178,3,.976)
foyer.pause(5.087,9.367,211,4,.873)
foyer.walk([[-7.174,10.028],[-4.582,11.487],[-3.191,12.377],[-1.267,14.203]],5,.682)

type Ticket={x:number,y:number,z:number,dx:number,dz:number,id:number,admission:number}
const ticketHolders=new WeakMap<Auditorium,Ticket[]>()
function audience(site:Venue,seating:Auditorium,hour:number,time:number,pop:number,draw:Visit){
  if(pop<=0)return
  const pan=seating.style==='pan'
  const dome=seating.style==='dome',waiting=seating.style==='gate',conference=seating.style==='delegate',summit=seating.style==='summit'
  if((conference||summit)&&hour>18.58)return
  if(!waiting&&(hour<9.25||hour>21.45))return
  let guests=ticketHolders.get(seating)
  if(!guests){
    guests=[]
    let id=1888781540
    for(const row of seating.rows)for(let i=0;i<row.n;i++){
      id+=41
      const admission=random(id+1143)
      if(admission>(pan?.219:summit?.174:dome?.32:conference?.314:.166))continue
      const {x,z,a,y}=seatAt(site.frame,row,i)
      guests.push({x,y:y+site.base+site.levels[seating.floor??0]+.04,z,dx:Math.sin(a),dz:-Math.cos(a),id,admission})
    }
    ticketHolders.set(seating,guests)
  }
  const inSession=(hour>9.742&&hour<12.384)||(hour>14.329&&hour<17.621)
  const fraction=pan?(inSession?.216:.019):summit?(hour<10?.039:hour<12.25?.168:hour<13.75?.028:hour<16.87?.141:.044):dome?(hour<11?.158:hour<17?.247:.302):conference?(hour<10.25?.104:hour<12.25?.312:hour<13.64?.036:hour<16.913?.238:.051):waiting?(hour<6?.079:.131):hour<11.5?.023:hour<16.33?.047:hour<18?.068:.107
  for(const {x,y,z,dx,dz,id,admission} of guests){
    if(admission<fraction*Math.sqrt(pop))draw(conference||summit||pan?-3:-1,id,x,y,z,dx,dz,time+id%17,.026)
  }
  if(pan&&inSession&&pop>0){
    const [x,z]=site.frame.at(0,7.368)
    draw(3,114223,x,site.base+1.104,z,-site.frame.s,site.frame.c,time,.093)
  }
  if(summit&&hour>9.793&&hour<16.974&&(hour<12.25||hour>13.629)){
    const [x,z]=site.frame.at(4.011,-13.027)
    draw(1,221941,x,site.base+1.164,z,-site.frame.s,site.frame.c,time,.096)
    for(let j=-6;j<=6;j++){
      const a=j*.0769,[u,v]=site.frame.at(18.21*Math.sin(a),-18.21*Math.cos(a))
      draw(-3,184497+53*j,u,site.base+1.491,v,-Math.sin(site.frame.a+a),Math.cos(site.frame.a+a),time+j,.033)
    }
  }
  if(conference&&hour>10.25&&hour<16.92&&(hour<12.25||hour>13.64)){
    const [x,z]=site.frame.at(5.365,3.954)
    draw(hour<12.25?1:3,187489,x,site.base+plenary+.189,z,site.frame.s,-site.frame.c,time,.095)
  }
  if(site.key==='mazegaja'&&hour>=18.5&&hour<21.22&&pop>0){
    const [x,z]=site.frame.at(0,7.613)
    draw(3,173318,x,site.base+1.142,z,-site.frame.s,site.frame.c,time,.113)
  }
  if(site.key==='beherawi'){
    for(const [id,u,v,model] of [[180771,0,-15.352,2],[180822,2.37,-15.37,4],[180898,-2.398,-15.397,1],[180942,4.152,-18.109,-1],[180986,-4.651,-18.141,-1]]){
      if(random(id)>Math.min(1,2*pop))continue
      const [a,b]=site.frame.at(u,v)
      draw(model,id,a,site.base+2.732,b,-site.frame.s,site.frame.c,time+id%12,.11)
    }
  }
}
export function indoorVisitors(site:Venue,index:number,time:number,hour:number,pop:number,draw:Visit){
  if(site.key==='negari'&&(hour<8.558||hour>=17.58))return
  if(site.key==='science'&&(hour<8||hour>=18.76))return
  if(site.key==='palace'&&(hour<7.67||hour>=18.34))return
  if(site.key==='secretariat'&&(hour<7.33||hour>=18.62))return
  if((hour<6||hour>=22.67)&&site.key!=='terminal-2'||site.key==='national-museum'&&(hour<8||hour>18.06))return
  const seating=auditoriumAt(site,index)
  if(seating)audience(site,seating,hour,time,pop,draw)
  const list=guests.get(site.key+'@'+index)
  if(!list)return
  const {frame:f}=site,base=site.base+site.levels[index]+.035
  const weight=hour<7.5||hour>18.42?.443:1
  for(const {u,v,dir,id,model,chance,rise,path} of list){
    const y=base+rise
    if(pop<=0||random(id*3353+819)>chance*Math.sqrt(pop)*weight)continue
    if(path){
      const d=time*(.786+random(id*383+7)*.596)+random(id*582+92)*path.length*2
      const p=d%(2*path.length),sign=p<path.length?1:-1
      const point=positionAlong(path,sign>0?p:2*path.length-p,sign*.258)
      const [x,z]=f.at(point.x,point.z)
      const dx=(f.c*point.dx-f.s*point.dz)*sign,dz=(f.s*point.dx+f.c*point.dz)*sign
      draw(model,id,x,y,z,dx,dz,d,1)
    }else{
      const [x,z]=f.at(u,v)
      draw(model,id,x,y,z,Math.sin(dir-f.a),Math.cos(dir-f.a),time+id%11,.052)
    }
  }
}
