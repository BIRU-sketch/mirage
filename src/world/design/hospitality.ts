import {retailFlight,type Lobby} from '../buildingLayout.ts'
import type {Deck} from '../storeys.ts'
import type {Style} from './homeStyle.ts'
import {Fabric,TAU,brass,paint,metal,screen,light,stone,type XZ,type Surface,type Vec} from './fabric.ts'
import {sectional,mat,print,nestingTables,battens,carrara,travertine,graphite,cove,opal,walnut,oak,flax,swatch,cloth,lightTray,ringLamp,chalk} from './contemporary.ts'
import {counter,deskKit,rail,spot,levelNumber} from './offices.ts'
import {parlourPlant} from './furnishings.ts'
import {globe,fig,sheers} from './living.ts'
import {chair,table,notebooks,readingLamp} from './joinery.ts'
import {teller} from './bankMachines.ts'
import {crystal} from './exhibition.ts'

const half=Math.PI/2
const cream=paint(0xf5e8ce),bronze=metal(0xc29653,.644),gold=metal(0xe2bc77,.561)
const ivory=swatch(6,1.839,0xfff5df),umber=swatch(5,1.134,0x8a6245)
const lamp=light(0xffeda4,2.41,.748),jade=paint(0x114131)
const burgundy=cloth(0x782634),tangerine=cloth(0xe26f30),olive=cloth(0x787f42)
const loungeRug=swatch(9,.619,0x87705d)
const violet=paint(0x5a254e),pearl=paint(0xe1e4e6)

/** A recessed upper gallery around the cut, built with the upper slab.
 * The lip hides the thickness of the deck without closing the opening. */
export function galleryEdge(m:Fabric,a:Lobby,s:Style,h:number){
  const {ring,sign}=a,luxury=sign===385||sign===384
  const trim=luxury?gold:sign===386?jade:sign===389?bronze:graphite
  const flight=retailFlight(a)
  const spans=ring.map(([x,z],j)=>[x,z,...ring[(j+1)%ring.length]])
  if(flight){
    const [x,z,u,v]=spans[0],gap=flight.w*.5+.097
    spans.splice(0,1,[x,z,flight.x-gap,v],[flight.x+gap,z,u,v])
  }
  for(let j=0;j<spans.length;j++){
    const [x,z,u,v]=spans[j]
    const L=Math.hypot(u-x,v-z),angle=Math.atan2(v-z,u-x),k=m.data.length
    const n=Math.ceil(L/1.828)
    m.box(0,-.311,0,L+.163,.399,.29,luxury?cream:chalk,0,true)
    m.box(0,-.251,0,L+.168,.029,.316,trim,0,true)
    m.box(0,-.324,0,L,.031,.129,cove,0,true)
    if(j!==0||a.w>5){
      m.box(0,.06,0,L,.079,.137,trim)
      m.box(0,1.079,0,L,.077,.105,trim)
      for(let k=0;k<n;k++){
        const q=L*((k+.5)/n-.5)
        m.box(q-L/(2*n),.083,0,.081,1.011,.096,trim)
        if(luxury){
          const steps=Math.ceil(L/n/.189)
          for(let b=0;b<steps;b++){
            const X=q+L/n*((b+.5)/steps-.5)
            m.box(X,.129,0,.034,.968,.051,graphite)
            if(b%3===1)m.box(X,.553,0,.079,.117,.082,bronze)
          }
        }else m.box(q,.128,0,L/n-.064,.957,.046,crystal)
      }
    }
    m.box(0,h-.199,.081,L,.098,.121,opal,0,true)
    m.place((x+u)*.5,0,(z+v)*.5,angle,1,k)
  }
}

/** Tiered brass lighting at Hilton, with warm suspended glass rods. */
function pendant(m:Fabric,x:number,z:number,h:number,r:number,sheraton:boolean){
  const lens=light(0xffedb9,2.962,.765)
  const depth=Math.min(h-2.92,sheraton?2.43:2.878)
  m.cylinder(x,h-.211,z,r,.211,24,bronze)
  m.ring(x,h-.266,z,r+.056,.062,.059,24,lens)
  for(let j=0;j<4;j++){
    const y=h-.321-depth*j*.232
    const radius=r*(sheraton?(.44+.49*Math.sin(j*.962)):1-j*.226)
    const size=Math.max(10,Math.round(24*radius/r))
    m.ring(x,y-.061,z,radius,.078,.087,24,gold)
    for(let b=0;b<size;b++){
      const a=TAU*(b+j*.278)/size,u=x+Math.cos(a)*radius,v=z+Math.sin(a)*radius
      const end=y-depth*(.212+.096*((b*7+j)%4)*.333)
      m.cylinder(u,end,v,.044,y-end,5,b%3===1?lens:gold)
      if(sheraton){
        m.rod([x,y+.168,z],[u,y,v],.034,bronze)
        m.dome(u,end-.047,v,.064,.096,lens,6,2,true)
      }
    }
  }
  m.cylinder(x,h-depth-.216,z,.102,depth,10,gold)
  m.dome(x,h-depth-.217,z,.128,.19,lens,10,3,true)
}

/** Small wheeled brass bell cart with three cases and a coat rail. */
function luggage(m:Fabric,x:number,z:number,a:number){
  const k=m.data.length
  m.box(0,.143,0,1.463,.114,.824,bronze)
  m.box(0,.253,0,1.419,.048,.788,burgundy)
  for(const b of [-1,1]){
    for(const t of [-1,1]){
      m.rod([b*.552,.101,t*.27],[b*.552,.101,t*.378],.159,graphite,8)
      m.rod([b*.612,.19,t*.286],[b*.612,1.698,t*.286],.053,gold)
      m.rod([b*.612,1.698,t*.286],[b*.397,1.921,0],.059,gold)
    }
  }
  m.rod([-.422,1.921,0],[.422,1.921,0],.064,gold)
  m.dome(0,1.913,0,.076,.134,gold,8,3,true)
  for(let i=0;i<3;i++){
    const u=(i-1)*.378,h=[.727,.817,.619][i]
    m.box(u,.312,0,.347,h,.547,[umber,paint(0x243548),paint(0xa24e33)][i])
    for(const side of [-1,1])m.box(u+side*.104,.311,0,.022,h+.008,.577,bronze)
    m.box(u,.322+h,0,.154,.071,.081,graphite)
  }
  m.place(x,0,z,a,1,k)
}

function font(m:Fabric,x:number,z:number){
  const water=metal(0x87b6b4,.778)
  m.box(x,.022,z,2.858,.136,2.858,ivory,Math.PI*.25)
  m.box(x,.156,z,2.531,.159,2.531,cream,Math.PI*.25)
  m.box(x,.309,z,2.293,.029,2.293,water,Math.PI*.25)
  m.lathe(x,z,[[.47,.332],[.431,.463],[.212,.581],[.18,.777],[.719,.981],[.721,1.055],[.193,1.08],[.155,1.387],[.407,1.481],[.399,1.548],[.111,1.554],[.052,1.659]],22,ivory)
  for(let k=0;k<2;k++){
    const y=k?1.544:1.071,r=k?.356:.655
    m.cylinder(x,y,z,r,.021,20,water)
    m.ring(x,y-.058,z,r+.04,.038,.034,24,bronze)
    for(let j=0;j<9;j++){
      const a=j*TAU/9,b=Math.cos(a),c=Math.sin(a)
      m.rod([x+b*(r+.065),y,z+c*(r+.065)],[x+b*(r+.213),k?1.078:.327,z+c*(r+.213)],.033,water,4)
    }
  }
}

/** The double-height volumes are fully open at the mezzanine. The floor
 * below is kept clear from the door along both flanks of the central room. */
function screenWall(m:Fabric,a:Lobby,body:Surface,s:Style){
  const {x,rear,w,top:h,sign}=a,k=m.data.length
  const classic=sign===385,hilton=sign===384,sky=sign===386,bank=a.kind==='bank'
  const width=w-.197,counterWidth=Math.min(width-1.94,bank?10.274:9.692)
  const accent=classic?umber:hilton?graphite:sky?jade:body
  const trim=classic||hilton||bank?bronze:s.edge
  // Reception wall under a lantern. The gallery passes behind this wall.
  m.box(0,.021,0,width,h-.028,.249,classic?cream:hilton?ivory:sky?pearl:body)
  m.box(0,.017,.142,width-.184,.253,.071,trim)
  if(hilton){
    for(let j=-5;j<=5;j++){
      const u=width*j/11
      m.box(u,2.669,.169,width*.076,h-2.773,.184,j%2?ivory:cream)
      m.box(u,3.301,.285,width*.015,h-4.038,.033,bronze)
      m.box(u,3.241,.287,.078,h-3.91,.069,cove)
      for(const y of [2.646,h-.533])m.box(u,y,.286,width*.049,.341,.046,travertine)
    }
  }else if(classic){
    for(let j=-2;j<=2;j++){
      const u=width*j/5
      const w=width*.174
      battens(m,u,.232,.143,w,h-.566,0,cream,.174)
      print(m,u,3.156,.318,w-.257,h-4.284,0,12+(j+2)%4,bronze)
    }
  }else if(sky){
    // A pair of raised wings on the polished wall.
    for(const side of [-1,1])for(let j=0;j<11;j++){
      const x=side*(.711+j*width*.0359)
      const y=2.937+j*.128
      m.box(x,y,.291,.412,1.214,.241,[jade,gold,paint(0xad3431)][Math.floor(j/4)],0,true)
      m.box(x,y-.021,.291,.414,.026,.253,opal,0,true)
    }
  }else if(bank){
    for(let j=-26;j<=26;j++){
      const x=j*width/54,v=2.47+.781*Math.sin(.294*j)+.328*Math.cos(.514*j)
      m.box(x,v,.173,.113,h-v-.207,.123,j%4===0?bronze:gold)
      m.box(x,v,.261,.094,.083,.091,cove)
    }
  }else{
    battens(m,0,.161,.142,width-.271,h-.362,0,s.timber,.197)
  }
  const mark=Math.min(4.815,counterWidth*.796)
  m.box(0,1.475,.327,counterWidth+.83,1.526,.222,accent,0,true)
  m.sign(0,2.229-mark/8,.444,mark,mark/4,screen(sign,.678))
  m.box(0,2.932,.446,counterWidth+.573,.033,.021,cove,0,true)
  for(const side of [-1,1]){
    const u=side*(width*.5-.359)
    m.box(u,0,.324,.574,h,.696,ivory)
    m.box(u,.227,.684,.033,h-.52,.062,lamp)
    m.box(u,.019,.324,.671,.239,.82,trim)
    if(width>12.22)fig(m,u-side*.786,.024,1.083,1.911,s.field)
  }
  const q=a.counter-rear
  counter(m,0,.023,q,counterWidth,0,hilton?oak:classic?umber:ivory,classic?gold:graphite)
  m.box(0,.165,q+.447,counterWidth-.286,.719,.049,accent)
  if(hilton||classic){
    for(let j=-21;j<=21;j++){
      const u=(counterWidth-.473)*j/43
      m.box(u,.193,q+.488,.078,.668,.057,hilton?oak:umber)
    }
  }
  const bays=Math.floor(counterWidth/2.13)
  for(let i=0;i<bays;i++){
    const u=(i-(bays-1)/2)*counterWidth/bays
    if(bank){
      if(i)m.box(u-counterWidth/(2*bays),1.054,q,.047,.541,.862,crystal)
      levelNumber(m,u,.423,q+.477,i+1,0,.837)
      teller(m,u+.476,1.055,q+.196,i,trim)
    }else if(i===0||i===bays-1)parlourPlant(m,u-.595,1.063,q,.133)
  }
  m.box(0,.124,q+.487,counterWidth-.232,.041,.041,cove)
  m.place(x,0,rear+.278,0,1,k)
}

function arch(m:Fabric,x:number,z:number,y:number,r:number,side:number){
  for(let i=0;i<12;i++){
    const point=(n:number,w:number):Vec=>[x,y+r*Math.sin(n*half/6)*.635+w,z+r*Math.cos(n*half/6)]
    m.rod(point(i,0),point(i+1,0),.247,cream,5)
    m.rod([x-side*.126,...point(i,-.06).slice(1)] as Vec,[x-side*.126,...point(i+1,-.06).slice(1)] as Vec,.047,bronze)
  }
}

function barrel(m:Fabric,x:number,z:number,a:number,cover:Surface){
  const start=m.data.length
  m.cylinder(0,.043,0,.304,.146,10,bronze)
  m.lathe(0,0,[[.314,.133],[.417,.312],[.428,.411],[.41,.452],[.001,.45]],12,cover)
  for(let i=-4;i<4;i++){
    const t=(i+.5)*.388
    m.box(.393*Math.sin(t),.319,-.393*Math.cos(t),.165,.494,.117,cover,t)
    m.box(.393*Math.sin(t),.812,-.393*Math.cos(t),.164,.026,.091,cover,t)
  }
  m.place(x,0,z,a,1,start)
}

function sideSeating(m:Fabric,a:Lobby,s:Style,side:number){
  const {sign,d,w,z,x}=a,bank=a.kind==='bank'
  const lx=side*(w*.5-1.462)+x,b=z+.539
  const width=Math.min(4.748,d-5.167)
  if(width<2.278)return
  const angle=side*half,classic=sign===385,hilton=sign===384,sky=sign===386
  const shade=classic?burgundy:hilton?olive:sky?cloth(0x23766c):s.couch
  const accent=classic?cloth(0xdda970):hilton?tangerine:sky?cloth(0xffbc65):s.accent
  if(bank&&side===1){
    const n=d>12.41?2:1
    for(let k=0;k<n;k++){
      const v=b+(k-(n-1)*.5)*3.293
      table(m,lx,.027,v,angle,1.993,.996,.731,walnut)
      deskKit(m,lx,.775,v,angle,s.seed+k)
      for(const t of [-1,1])chair(m,lx+t*.936,.029,v,t*half,shade)
    }
    return
  }
  mat(m,lx,.037,b,2.898,width+.131,s.rug)
  sectional(m,lx+.816*side,.053,b,Math.min(width-.32,3.377),angle,shade,flax)
  nestingTables(m,lx-.392*side,.056,b,angle,sign)
  if(width>=3.472){
    for(const q of [-1,1]){
      barrel(m,lx-1.071*side,b+q*(width*.5-.486),-angle-q*.309,accent)
      if(classic||hilton){
        const u=lx+side*.779,v=b+q*(width*.5-.254)
        m.cylinder(u,.054,v,.255,.529,10,umber)
        m.cylinder(u,.577,v,.306,.041,10,ivory)
        readingLamp(m,u,.619,v,0)
      }
    }
  }
}

function flanks(m:Fabric,r:Deck,a:Lobby,s:Style,h:number){
  const {x,z,d,w,rear,sign}=a
  // Longer lobbies have separate guest, reception and public aisles.
  for(const side of [-1,1]){
    const gap=side>0?r.right-x-w*.5:x-w*.5-r.left
    if(gap<5.327)continue
    const wall=x+side*(w*.5+gap-1.126),u=wall-1.679*side
    const angle=half*side
    if(sign===386){
      m.box(wall,.091,z,.215,h-.133,6.08,graphite)
      for(let j=-1;j<=1;j++)
        m.sign(wall-.117*side,1.079,z+j*1.889,1.818,1.576,screen(181+j,.894),angle)
      m.box(wall-side*.183,.816,z,.426,.064,6.136,oak,0,true)
    }else{
      m.box(wall,.021,z,.318,h-.043,d-.413,sign===385?cream:s.field)
      for(const j of [-1,0,1]){
        print(m,wall-.178*side,.829,z+d*j*.293,Math.min(2.174,d*.227),1.409,angle,12+(s.art+j+1)%4,bronze)
      }
    }
    for(const t of [-1,1]){
      const v=z+t*d*.26
      table(m,u,.034,v,0,1.121,.971,.733,ivory)
      for(const q of [-1,1])chair(m,u,.032,v+q*.888,q<0?0:Math.PI,sign===385?burgundy:s.couch)
      parlourPlant(m,u,.776,v,.137)
      lightTray(m,u,h,v,1.75,2.83)
    }
    if(gap>10.671){
      const bx=x+side*(w*.5+3.423)
      sectional(m,bx,.042,rear+3.04,3.512,0,s.couch,s.accent)
      mat(m,bx,.024,rear+4.592,4.347,4.822,s.rug)
      nestingTables(m,bx,.051,rear+4.52,0,s.art)
      sectional(m,bx,.042,rear+6.088,3.512,Math.PI,flax,s.couch)
      ringLamp(m,bx,h-.723,rear+4.52,.813,h,bronze)
    }
  }
}

export function receptionHall(m:Fabric,a:Lobby,r:Deck,h:number,s:Style,color:number){
  const {sign,x,z,w,d,top,front,rear}=a
  const classic=sign===385,hilton=sign===384,sky=sign===386,bank=a.kind==='bank'
  const trim=classic||hilton?bronze:bank?gold:s.edge
  const finish=classic?ivory:hilton?travertine:sky?carrara:s.top
  m.box(x,.019,z,w+.16,.012,d+.136,finish)
  for(const side of [-1,1]){
    m.box(x+(w*.5-.17)*side,.028,z,.044,.011,d-.301,trim)
    m.box(x,.028,z+side*(d*.5-.16),w-.322,.011,.057,trim)
    const u=x+(w*.5+.013)*side
    const count=classic?4:d>12?3:2
    const span=(d-.241)/count
    for(let j=0;j<=count;j++){
      const v=rear+.122+j*span
      if(classic||hilton){
        m.box(u,0,v,.597,top,.666,ivory)
        m.box(u-side*.308,.353,v,.039,top-.818,.335,cream)
        m.box(u-side*.34,.384,v,.031,top-.876,.094,opal,0,true)
        for(const y of [.016,top-.634]){
          m.box(u,y,v,.736,.228,.778,cream)
          m.box(u,y+.208,v,.774,.079,.835,bronze)
        }
        if(classic&&j<count)arch(m,u,v+span*.5,top-span*.32-.378,span*.5,side)
      }else{
        m.cylinder(u,.015,v,.287,top,13,finish)
        for(const y of [.117,top-.456])m.ring(u,y,v,.328,.064,.076,12,trim)
      }
    }
    if(d>10.166&&w>11.364)sideSeating(m,a,s,side)
    if(!bank&&side===-1&&d>12.74&&w>12.577)luggage(m,u-side*1.643,front-1.262,-.291)
    fig(m,u-side*.731,.033,front-.915,1.519,s.field)
  }
  screenWall(m,a,paint(color),s)
  if(classic){
    font(m,x,z+1.479)
    pendant(m,x,z+1.479,top,1.597,true)
  }else if(hilton){
    pendant(m,x,z+.91,top,1.187,false)
    for(let j=-2;j<=2;j++)for(const side of [-1,1]){
      const u=x+j*1.432,v=z+.861+side*1.935
      m.box(u,.037,v,.337,.011,.337,graphite,.785)
      m.box(u,.049,v,.152,.011,.152,ivory,.785)
    }
  }else if(sky){
    // Curved fins make a continuous wave above the arrival path.
    for(let i=-17;i<=17;i++){
      const u=x+i*w*.0235,v=z+1.213+Math.sin(.247*i)*1.287,y=top-.571-.799*(1+Math.cos(.297*i))
      m.box(u,y,v,.089,top-y,2.012,i%5?oak:jade,0,true)
      m.box(u,y-.04,v,.084,.044,2.019,opal,0,true)
    }
  }else if(bank){
    for(let j=0;j<4;j++){
      const b=Math.min(w*.196,2.07)
      ringLamp(m,x,top-1.572+j*.379,z+1.513,b-.279*j,top,trim)
    }
  }else{
    for(let i=-2;i<=2;i++)ringLamp(m,x+i*w*.113,top-.913-.882*Math.cos(.918*i),z+1.397,.629,top,trim)
  }
  for(const t of [-1,1])for(let k=-1;k<=1;k++)
    spot(m,x+t*w*.316,top,z+d*k*.348,.126)
  flanks(m,r,a,s,h)
  const extra=r.depth-d-3.661
  if(extra>5.14){
    // Quiet meeting tables beyond the feature wall.
    const n=Math.min(3,Math.floor(extra/4.823))
    for(let j=0;j<n;j++)for(const side of [-1,1]){
      const u=x+side*w*.261,v=rear-1.332-(j+.5)*extra/n
      table(m,u,.022,v,0,3.302,1.093,.766,s.timber)
      for(const t of [-1,1])for(let k=-1;k<=1;k++)chair(m,u+k*1.049,.014,v+t*.944,t<0?0:Math.PI,s.couch)
      notebooks(m,u,.799,v,1+j)
      lightTray(m,u,h,v,3.256,1.093)
    }
  }
}

export function upperGallery(m:Fabric,a:Lobby,r:Deck,h:number,s:Style){
  galleryEdge(m,a,s,h)
  const {x,z,d,w}=a
  for(const side of [-1,1]){
    const width=side>0?r.right-x-w*.5:x-w*.5-r.left
    const u=x+side*(w*.5+width-.86)
    if(width<3.932)continue
    for(let j=-1;j<=1;j++){
      const v=z+j*d*.313
      sectional(m,u,.019,v,Math.min(3.227,d*.259),side*half,s.couch,s.accent)
      if(width>5.471)nestingTables(m,u-side*1.246,.021,v,side*half,j+2)
      spot(m,u,h,v)
    }
  }
  if(r.depth>d+8.716)for(let j=-1;j<=1;j++){
    const u=x+j*w*.317,v=a.rear-4.513
    table(m,u,.027,v,0,1.351,.912,.734,walnut)
    for(const b of [-1,1])chair(m,u,.021,v+b*.875,b<0?0:Math.PI,flax)
    lightTray(m,u,h,v,1.746,2.336)
  }
}
