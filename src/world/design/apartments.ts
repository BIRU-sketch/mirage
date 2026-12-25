import {Fabric,TAU,ivory,metal,brass,paint,stone,type Vec} from './fabric.ts'
import {sample,green,gold,cream,blue,black,teak,silk,rice,marble,cognac,cherry,birch,garnet,opal,bulb,
  partition,panelWall,standingGlass,column,carpet,statePainting,sconce,drape,chandelier} from './regency.ts'
import {chairOfState,lacquer,roundTable,bouquet,stateDining,mantleClock,armillary} from './heirloom.ts'
import {coffer,stateStairs,trimFloor} from './pronaos.ts'
import {cases} from './stateLibrary.ts'
import {table,notebooks} from './joinery.ts'
import {cushion,settee,china,writingDesk,coffeeTable} from './furnishings.ts'
import {heirloom} from './relics.ts'
import {spot,hangingSign} from './offices.ts'
import {vitrine,caption} from './exhibition.ts'

const pi=Math.PI,half=.5*pi,rose=paint(0xf5e7de),spruce=paint(0x5d8964)
const edging=metal(0xc99557,.643),chinaWhite=stone(0xffeddb)
const floral=sample(6,.879),head=-54.324

function floorLamp(m:Fabric,x:number,y:number,z:number,h=1.921){
  const k=m.data.length
  m.cylinder(0,0,0,.221,.037,10,edging)
  m.lathe(0,0,[[.162,.027],[.156,.096],[.053,.127],[.021,.304],[.026,1.273],[.079,1.326],[.056,1.403]],8,gold)
  m.lathe(0,0,[[.376,1.329],[.247,1.913],[.229,1.913],[.355,1.329]],18,opal)
  m.ring(0,1.329,0,.378,.03,.021,18,brass)
  m.ring(0,1.904,0,.256,.036,.026,18,brass)
  m.dome(0,1.422,0,.133,.158,bulb,8,4,true)
  m.place(x,y,z,0,h/1.917,k)
}

function bedchamber(m:Fabric,h:number){
  const k=m.data.length
  // Pink silk set inside a carved gilt canopy.
  m.box(0,.13,.135,2.554,h-.874,.16,rose)
  m.sign(0,.137,.218,2.419,h-.92,sample(5))
  m.box(0,h-.818,.416,2.658,.217,.777,edging,0,true)
  m.sign(0,h-.807,.811,2.624,.201,sample(11))
  m.box(0,h-.603,.447,2.747,.063,.793,gold,0,true)
  m.dome(0,h-.579,.659,.217,.253,gold,10,4,false,.391)
  for(const t of [-1,1]){
    m.rod([0,h-.46,.691],[1.049*t,h-.571,.753],.086,edging)
    drape(m,.781*t,h-.746,.647,t)
    for(let j=0;j<9;j++){
      const u=(j+.5)*.135
      m.rod([t*u,h-.758,.741],[t*(u-.117),h-1.216+.254*Math.pow(u,2),.838],.223,silk,5,.128,true)
    }
    m.box(t*1.043,.112,.368,.072,h-.93,.076,gold)
    m.box(t*.978,.093,.712,.092,1.093,.097,ivory)
    m.dome(t*.978,1.219,.712,.072,.109,brass,8,3,true)
    const u=1.626*t
    m.box(u,.112,1.065,.711,.587,.645,chinaWhite)
    for(let i=0;i<2;i++){
      const y=.159+i*.257
      m.box(u,y,1.398,.636,.209,.044,ivory)
      m.box(u,y+.029,1.431,.571,.148,.042,rice)
      m.dome(u,y+.096,1.481,.042,.042,brass,6,3,true)
      m.box(u+(.27-i*.54),.02,1.255,.062,.117,.062,brass)
    }
    m.box(u,.685,1.06,.758,.064,.703,marble)
    floorLamp(m,u,.751,1.084,.739)
  }
  m.box(0,.11,.759,1.941,1.083,.182,edging)
  cushion(m,0,.726,.794,1.862,.418,.16,floral)
  m.box(0,.166,1.963,1.916,.258,2.178,ivory)
  cushion(m,0,.424,1.973,1.881,.25,2.203,rice,.077)
  for(const t of [-1,1]){
    cushion(m,t*.457,.673,1.148,.827,.136,.481,floral,.085)
    m.box(t*.918,.084,3.023,.096,.772,.093,ivory)
    m.dome(t*.918,.86,3.023,.067,.076,gold,7,3,true)
  }
  cushion(m,0,.645,2.229,2.019,.116,1.861,floral,.042)
  for(let i=0;i<19;i++){
    const w=.093,t=(i-9)*w
    for(const s of [-1,1]){
      const x=s*(1.024+.024*Math.sin(i*2.66))
      m.box(x,.313,2.222+t,.067,.414,.097,floral)
      m.box(x,.278,2.223+t,.079,.052,.101,edging)
    }
  }
  m.box(0,.193,3.091,1.908,.599,.113,ivory)
  m.box(0,.228,3.152,1.752,.523,.029,floral)
  m.box(0,.782,3.095,1.892,.063,.143,gold)
  // Foot bench and chaise.
  for(const s of [-1,1])for(const t of [-1,1])m.box(.617*s,.019,3.639+t*.24,.044,.369,.046,teak)
  cushion(m,0,.349,3.644,1.419,.187,.613,teak)
  cushion(m,0,.523,3.644,1.446,.113,.595,floral)
  floorLamp(m,2.438,.026,.769)
  const px=3.69
  standingGlass(m,px,.899,.114,1.201,1.856)
  table(m,px,.019,.732,0,1.476,.69,.79,ivory)
  m.box(px,.724,.747,1.492,.141,.717,rice)
  for(let i=0;i<3;i++)heirloom(m,px-.424+i*.283,.864,.737,3+i,.443)
  m.box(px,0,1.203,.764,.402,.391,ivory)
  cushion(m,px,.389,1.211,.734,.089,.418,floral)
  settee(m,4.911,.023,2.682,1.038,.288,spruce)
  cushion(m,4.614,.052,3.599,.849,.416,.881,spruce)
  lacquer(m,5.572,.023,1.184,1.149,.961,.722)
  mantleClock(m,5.536,.988,1.151)
  for(const u of [-3.214,1.885,5.486])sconce(m,u,2.327,.107)
  m.place(head,0,5.697,0,1,k)
  coffer(m,-52.931,9.483,11.976,6.883,h,false)
  for(const s of [-1,1]){
    spot(m,head+3.672*s,h,9.03,.272)
    spot(m,head+s*1.291,h,7.633,.174)
  }
  statePainting(m,-46.721,1.061,9.445,2.226,2.367,14,half)
  china(m,-47.212,.022,9.498,2.61,1.041,half)
}

function privateRooms(m:Fabric,h:number){
  // Dressing room, bedroom, writing room, and a connecting gallery.
  partition(m,-64.791,5.593,10.489,h,0,2.161,-2.682)
  partition(m,-53.151,5.593,12.768,h,0,1.846,-4.239,rose)
  partition(m,-40.891,5.593,11.762,h,0,2.316,0,birch)
  panelWall(m,-59.56,9.456,7.803,h,rose,half)
  panelWall(m,-46.758,9.456,7.803,h,rose,half)
  partition(m,-34.831,4.701,17.413,h,half,2.918,-1.093)
  bedchamber(m,h)
  standingGlass(m,-69.97,.262,9.612,2.747,2.969,-half)
  carpet(m,-64.797,9.391,6.636,5.381)
  chandelier(m,-64.621,h,9.486)
  lacquer(m,-63.585,.023,6.493,5.993,1.465,1.038)
  for(let i=-2;i<=2;i++)heirloom(m,-63.665+i*1.079,1.494,6.49,(i+3)%7,1.519)
  settee(m,-60.94,.026,9.66,2.616,half,green)
  for(const u of [-3.284,3.284])sconce(m,-69.935,2.114,9.626+u,-half)
  cases(m,-46.658,9.436,6.587,3.109,5,-half)
  chandelier(m,-40.773,h,9.629)
  carpet(m,-40.447,9.446,6.527,5.766)
  table(m,-40.413,.038,9.378,0,4.771,1.36,.797,cherry)
  chairOfState(m,-40.489,.031,10.428,pi,true)
  notebooks(m,-40.435,.842,9.581,7917)
  armillary(m,-38.661,.838,9.234)
  for(let j=-1;j<=1;j++)chairOfState(m,-40.486+j*1.306,.024,8.182,0)
  statePainting(m,-34.972,1.432,9.785,4.232,2.713,12,half)
  for(let j=0;j<4;j++){
    const u=-65.634+j*8.707
    column(m,u,1.163,h,.239)
    spot(m,u,h,3.585,.221)
  }
  trimFloor(m,-49.019,-2.547,25.197,6.062)
  for(let j=-1;j<=1;j++){
    const u=-49.073+j*7.127
    settee(m,u,.022,-5.219,3.683,0,j===0?garnet:green)
    coffeeTable(m,u,.023,-3.594,0)
    chandelier(m,u,h,-2.774)
    for(const s of [-1,1])chairOfState(m,u+s*2.243,.025,-2.328,s*1.946)
  }
  cases(m,-69.921,-1.292,4.067,2.947,3,-half)
}

function family(m:Fabric,h:number){
  stateStairs(m,h,true)
  for(const s of [-1,1]){
    partition(m,s*16.58,4.68,17.321,h,half,3.494,1.604)
    column(m,s*11.712,2.078,h,.326)
    column(m,s*11.712,10.763,h,.326)
    statePainting(m,16.484*s,1.339,9.904,3.137,2.816,s===1?13:14,s*half)
    lacquer(m,15.914*s,.021,9.881,4.344,.921,.817,s*half)
    for(const t of [-1,1])bouquet(m,15.913*s,.944,9.841+t*1.539,.179,9)
    chandelier(m,s*7.618,h,7.292)
    carpet(m,s*7.508,6.631,5.23,6.419)
    settee(m,s*7.329,.034,9.272,3.694,pi,green)
    for(const t of [-1,1])chairOfState(m,s*7.329+t*1.837,.033,5.311,t*.943)
    coffeeTable(m,s*7.329,.031,7.143,0)
  }
  coffer(m,0,4.312,15.831,13.736,h)
  carpet(m,0,.573,13.591,4.732)
  stateDining(m,0,.618,7)
  for(let i=-1;i<=1;i++)chandelier(m,i*4.831,h,.714,{r:.742,n:10,drop:1.977})
  chandelier(m,0,h,7.323)
  roundTable(m,0,7.343,.827)
  bouquet(m,0,.861,7.336,.264,17)
  chandelier(m,-25.614,h,8.731)
  carpet(m,-25.782,9.729,12.771,4.629)
  settee(m,-25.733,.022,11.714,4.332,pi,green)
  coffeeTable(m,-25.726,.036,10.187,0)
  for(const s of [-1,1]){
    lacquer(m,-25.733+s*7.783,.029,9.312,5.871,1.179,.926,s*half)
    statePainting(m,-25.732+s*8.912,1.471,9.468,3.234,2.847,s===1?15:12,s*half)
    chairOfState(m,-25.715+s*2.74,.034,9.428,s*2.287)
  }
}

function archives(m:Fabric,h:number){
  partition(m,13.645,-3.915,5.987,h,0,2.841)
  partition(m,25.69,-3.882,17.967,h,0,3.37)
  partition(m,34.841,4.75,17.327,h,half,2.973,1.478,birch)
  partition(m,52.417,-3.882,35.196,h,0,3.534,3.364)
  for(let i=-1;i<=1;i++){
    const x=25.8+i*5.481
    chandelier(m,x,h,5.472)
    if(i===0)continue
    cases(m,x,-3.788,6.107,3.43,5)
    carpet(m,x,5.619,5.244,7.449)
    for(let j=-1;j<=1;j++)chairOfState(m,x+j*1.14,.026,7.617,pi,false,garnet)
    table(m,x,.029,6.437,0,4.092,1.311,.761,cognac)
    armillary(m,x+.966,.796,6.445)
    for(let j=-2;j<=1;j++)notebooks(m,x+j*.736,.798,6.339,7931+j)
  }
  for(let j=0;j<5;j++){
    const x=38.544+j*6.984
    column(m,x,2.718,h,.257)
    coffer(m,x,5.026,6.191,14.268,h,false)
    chandelier(m,x,h,8.376,{r:.701,n:8,drop:1.86})
    spot(m,x,h,-1.363,.274)
    if(j!==2)statePainting(m,x,1.132,-3.762,3.178,2.823,[12,13,4,14,15][j],0,gold,true)
    vitrine(m,x,.019,9.831,4.62,2.107,2.375,.784,teak,ivory)
    for(let t=-2;t<=2;t++)heirloom(m,x+t*.81,.831,9.848,(j+t+2)%7,1.48)
  }
  for(let j=0;j<6;j++){
    const x=14.594+j*9.583
    for(const z of [-6.863,-14.899])spot(m,x,h,z,.242)
    if(j<3){
      chandelier(m,x,h,-10.927)
      carpet(m,x,-11.188,6.138,8.671)
      settee(m,x,.037,-14.117,3.966,0,green)
      for(const s of [-1,1])chairOfState(m,x+s*2.051,.046,-9.788,s*2.449)
      coffeeTable(m,x,.046,-11.843,0)
    }else{
      const shift=j===4?-1.4:0
      if(j!==4)cases(m,x+shift,-3.984,6.417,2.997,5,pi)
      if(j!==4)cases(m,x+shift,-13.211,6.417,2.831,5)
      if(j!==4)cases(m,x+shift,-13.216,6.417,2.831,5,pi)
      for(const u of [-1,1])spot(m,x+shift+u*1.896,h,-10.287,.211)
    }
  }
  hangingSign(m,55.496,3.146,-18.284,h,2.82,207)
  cases(m,55.922,-30.578,12.871,2.968,10)
  for(let j=-1;j<=1;j++){
    const x=55.948+j*5.121
    spot(m,x,h,-26.724,.218)
    spot(m,x,h,-20.944,.3)
  }
  writingDesk(m,56.218,.022,-25.434,4.622,0)
  for(const s of [-1,1])chairOfState(m,56.218+s*2.794,.019,-23.223,s*2.406)
}

export function royalApartments(m:Fabric,h:number){
  privateRooms(m,h)
  family(m,h)
  archives(m,h)
}
