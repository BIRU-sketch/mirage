import {Fabric,ivory,paint,metal,brass,screen} from './fabric.ts'
import {notebooks,table} from './joinery.ts'
import {crystal,vitrine} from './exhibition.ts'
import {garnet,cherry,cognac,teak,marble,cream,gold,opal,rice,birch,carpet,sample,black,partition,panelWall,
  stateWindow,column,chandelier,sconce,statePainting} from './regency.ts'
import {chairOfState,roundTable,lacquer,bouquet,armillary,mantleClock} from './heirloom.ts'
import {coffer,trimFloor} from './pronaos.ts'
import {heirloom} from './relics.ts'
import {spot,hangingSign} from './offices.ts'
import {settee,china} from './furnishings.ts'
import {jebena} from './buna.ts'

const pi=Math.PI,half=pi/2,alabaster=paint(0xe5dfd2)
const mahogany=metal(0x5c3822,.173),edge=paint(0x392818),paper=paint(0xe6d2af)
const fabric=sample(6,.461,0xe4dcc8)

/** Four shelves of leather volumes behind a real glazed door. */
export function cases(m:Fabric,x:number,z:number,w:number,h:number,n:number,a=0,base=.427,glaze=true){
  const k=m.data.length
  m.box(0,0,.211,w,h,.408,cherry)
  m.box(0,.019,.226,w+.038,.142,.492,teak)
  m.box(0,h-.129,.243,w+.081,.146,.572,cognac,0,true)
  m.box(0,h-.171,.241,w+.045,.046,.493,brass)
  const span=(w-.111)/n
  for(let j=0;j<n;j++){
    const u=span*(j-(n-1)*.5),height=h-base-.193
    m.box(u,.15,.419,span-.131,base-.253,.034,cognac)
    m.sign(u,base,.422,span-.092,height,sample(10))
    for(let i=0;i<=4;i++){
      const y=base+height*i/4
      m.box(u,y-.027,.437,span,.047,.063,teak)
      m.box(u,y-.024,.474,span,.012,.016,brass)
    }
    if(glaze)m.sign(u,base,.491,span-.081,height,crystal)
    m.box(u-.5*span,.052,.472,.083,h-.192,.083,cognac)
    m.box(u+.41*span,.5*height+base,.526,.028,.191,.042,brass)
  }
  m.box(.5*span*n,.052,.472,.083,h-.143,.083,cognac)
  m.place(x,0,z,a,1,k)
}

function mapRoom(m:Fabric,h:number){
  // The paired gilt chairs, brass spheres and high wall map face the
  // viewer together as in photographs of the restored reception room.
  const start=m.data.length
  panelWall(m,0,0,7.821,h,cream)
  cases(m,0,.084,4.263,1.39,3,0,.264,false)
  statePainting(m,0,1.451,.083,4.136,3.821,4)
  coffer(m,0,6.955,6.813,12.684,h,false)
  chandelier(m,0,h,5.787,{r:.898,n:10,drop:1.786})
  for(const s of [-1,1]){
    column(m,s*2.311,.795,h,.32)
    chairOfState(m,s*1.11,.021,2.403,s*.254,false,fabric)
    const x=s*2.516
    table(m,x,.023,2.479,0,.963,.632,.681,marble)
    for(const u of [-1,1])m.box(x+.394*u,.021,2.739,.034,.696,.036,gold)
    armillary(m,x,.709,2.498)
    sconce(m,s*3.36,2.044,.096)
    sconce(m,s*3.739,2.112,4.057,s*half)
    sconce(m,s*3.747,2.112,11.373,s*half)
  }
  table(m,0,.031,2.41,0,.876,.616,.566,marble)
  lacquer(m,2.992,.029,6.844,2.671,.979,.633,half)
  mantleClock(m,2.992,1.013,6.81,half)
  statePainting(m,3.788,1.832,6.131,2.416,2.076,12,half)
  m.box(0,h-.393,.91,5.639,.419,1.856,ivory,0,true)
  m.sign(0,h-.374,1.848,5.491,.264,sample(11))
  m.place(-69.921,0,9.483,-half,1,start)
}

function books(m:Fabric,h:number){
  const x=-44.532,z=9.474
  // Tall, coffered walnut room. Narrow glazing above the low cases
  // leaves a horizontal ribbon of light across the polished floor.
  m.box(x,.018,13.282,18.479,h-.312,.097,cherry)
  for(let j=0;j<11;j++){
    const u=x+(j-5)*1.667
    m.box(u,.168,13.216,1.568,h-.544,.066,cognac)
    m.box(u,.242,13.177,1.446,h-.701,.059,cherry)
  }
  for(let i=-1;i<=1;i++){
    const u=x+i*4.394
    stateWindow(m,u,13.106,1.481,h,pi)
  }
  for(const s of [-1,1]){
    sconce(m,x+s*2.143,2.323,13.109,pi)
    const u=x+s*9.141
    m.box(u,.015,z,.231,h-.137,7.648,cherry)
    cases(m,u-s*.129,z,6.777,s===1?2.855:3.82,s===1?5:6,s*half)
    for(let j=-2;j<=2;j++){
      const b=s===1?3.021:3.993
      m.box(u-.156*s,b,z+j*1.317,.097,h-b-.409,1.256,teak)
      m.box(u-.216*s,b+.052,z+j*1.317,.063,h-b-.488,1.178,cherry)
    }
    cases(m,x+s*5.418,5.683,6.149,2.849,5)
    chandelier(m,x+s*3.817,h,z,{r:.771,n:10,drop:1.954})
    coffer(m,x+s*4.264,z,7.866,6.971,h,false)
    spot(m,x+s*7.221,h,z,.161)
  }
  hangingSign(m,x,3.747,5.311,h,2.683,207,pi)
  trimFloor(m,x,z,15.612,6.248,teak)
  table(m,x,.021,z,0,4.19,1.391,.794,cherry)
  m.box(x,.818,z,3.661,.037,1.082,edge)
  for(let i=-1;i<=1;i++){
    notebooks(m,x+i*1.197,.86,z-.267,1489+i)
    chairOfState(m,x+i*1.254,.024,z+.976,pi,false,garnet)
  }
  // Open folio and bookmarks on the reading table.
  for(const side of [-1,1]){
    m.box(x+side*.183,.861,z+.29,.36,.048,.433,paper,side*.018)
    for(let j=-4;j<=4;j++)m.box(x+side*.183,.912,z+.287+j*.033,.213,.004,.008,teak)
  }
}

function teaGallery(m:Fabric,h:number){
  for(let j=-4;j<=4;j++){
    const x=-85.59+j*3.018
    stateWindow(m,x,9.416,1.644,h,pi)
    stateWindow(m,x,-.903,1.631,h)
    if(j%2===0){
      spot(m,x,h,4.219,.242)
      m.box(x,h-.306,4.271,.412,.319,10.376,ivory,0,true)
      m.box(x,h-.312,4.271,.182,.033,8.453,opal,0,true)
    }
  }
  m.box(-85.113,h,4.252,30.181,.106,10.588,cream,0,true)
  m.box(-99.874,0,4.294,.364,h,8.652,birch)
  statePainting(m,-99.614,1.062,4.319,5.137,3.099,15,-half)
  lacquer(m,-99.023,.023,4.317,5.469,.922,.846,-half)
  bouquet(m,-98.931,.951,4.327,.271)
  trimFloor(m,-85.107,4.212,26.397,8.377)
  for(let j=0;j<4;j++){
    const x=-95.379+j*6.656
    chandelier(m,x,h,4.116,{r:.639,n:8,drop:1.781})
    for(const s of [-1,1]){
      const z=4.216+2.491*s
      settee(m,x,.022,z+1.012*s,2.688,s===1?pi:0,fabric)
      roundTable(m,x,z,.586)
      for(const t of [-1,1])chairOfState(m,x+t*1.224,.026,z,t*half-s*.146,false,fabric)
      if(j%2)bouquet(m,x,.865,z,.154,7)
      else{
        const k=m.data.length
        jebena(m,0,0,0)
        m.place(x,.879,z,0,.808,k)
      }
    }
  }
  hangingSign(m,-71.418,3.641,4.372,h,2.521,201,half)
}
export function southWing(m:Fabric,h:number){
  partition(m,-34.717,4.724,17.421,h,half,3.087,-1.12,birch)
  partition(m,-62.568,5.611,14.902,h,0,2.477,2.62)
  panelWall(m,-55.117,9.451,7.827,h,cream,half)
  partition(m,-44.941,5.611,20.322,h,0,2.739,.409,cherry)
  mapRoom(m,h)
  books(m,h)
  // Open promenade, with a reading gallery on its garden side.
  for(let i=0;i<5;i++){
    const x=-66.481+i*6.888
    column(m,x,1.147,h,.241)
    spot(m,x,h,3.714,.152)
    m.box(x,h-.332,3.362,.479,.334,4.527,cream,0,true)
    m.box(x,h-.336,3.362,.073,.019,4.378,gold,0,true)
    if(i<1)continue
    vitrine(m,x,.022,-2.094,4.373,1.902,1.333,.861,mahogany,ivory,false)
    for(let j=-1;j<=1;j++){
      if(j===0)heirloom(m,x,.92,-2.081,i,.69)
      else notebooks(m,x+j*1.258,.918,-2.091,9209+i*7+j)
    }
    spot(m,x,h,-2.093,.284)
  }
  for(let j=0;j<5;j++){
    const u=-60.482+j*5.764
    settee(m,u,.021,-5.3,2.768,0,garnet)
  }
  teaGallery(m,5.133)
}
