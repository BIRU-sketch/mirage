import {Fabric,metal,paint,brass,screen,rounded,type Surface} from './fabric.ts'
import {graphite,opal,oak,walnut,cloth,cove,travertine,tableTop,flax,ringLamp,print,sectional,nestingTables,mat} from './contemporary.ts'
import {spot} from './offices.ts'
import {crystal} from './exhibition.ts'
import {bookcase,table,notebooks,readingLamp} from './joinery.ts'
import {parlourPlant} from './furnishings.ts'

const palette=[0x334443,0xcac5b8,0x594444,0x464a50,0xf1ebe6,0xdbd3bf,0xc6a693,0x46434c,0x7a9295,0xebdfcd,0xcfc0c4]
const hides=[0x663e2f,0x8e6044,0x312d32,0xaca69b,0x4b3e35,0x73483e]
const back=metal(0x242424,.352),silver=metal(0xc0c2ca,.587)
const white=paint(0xf8f6ed)

function bag(m:Fabric,x:number,y:number,z:number,id:number){
  const body=paint(hides[id%hides.length])
  m.prism(rounded(x,z,.363,.162,.054,2),y,.245,body)
  m.box(x,y+.157,z+.08,.297,.072,.021,body)
  m.box(x,y+.149,z+.096,.049,.036,.017,brass)
  for(const side of [-1,1]){
    m.rod([x+side*.112,y+.203,z],[x+.069*side,y+.364,z],.02,body,5)
    m.box(x+.114*side,y+.193,z+.084,.025,.039,.018,brass)
  }
  m.box(x,y+.356,z,.151,.017,.02,body)
}
function trainers(m:Fabric,x:number,y:number,z:number,id:number){
  const weave=cloth(hides[id%hides.length])
  for(const side of [-1,1]){
    const a=x+side*.067
    m.prism(rounded(a,z,.115,.297,.057,2),y,.036,white)
    m.link(rounded(a,z,.113,.297,.056,2),y+.03,rounded(a,z-.082,.104,.132,.051,2),y+.121,weave)
    m.prism(rounded(a,z-.082,.104,.132,.051,2),y+.117,.012,graphite)
    m.box(a,y+.097,z-.003,.081,.015,.056,white)
  }
}
function folded(m:Fabric,x:number,y:number,z:number,id:number){
  for(let i=0;i<3;i++){
    const dy=y+.061*i
    m.prism(rounded(x+.008*i,z,.364,.285,.03,1),dy,.063,cloth(hides[(id+i)%6]))
    m.box(x-.081,dy+.013,z+.143,.038,.035,.003,white)
  }
}
function shelves(m:Fabric,w:number,z:number,type:number,n:number,finish:Surface){
  for(let k=0;k<3;k++){
    const y=.529+k*.533
    m.box(0,y-.044,z,w,.046,.459,finish,0,true)
    m.box(0,y-.058,z+.185,w-.043,.018,.036,cove,0,true)
    for(let j=0;j<n;j++){
      const x=w*((j+.5)/n-.5)
      const id=j+2*k+type
      if(type===6)bag(m,x,y,z,id)
      if(type===5)trainers(m,x,y,z,id)
      if(type===10)folded(m,x,y,z,id)
      if(type===8)notebooks(m,x,y,z,id*1017)
      if(type===7){
        m.cylinder(x,y,z,.094,.041,8,brass)
        m.cylinder(x,y+.021,z,.019,.172,6,back)
        m.lathe(x,z,[[.146,y+.18],[.099,y+.34],[.052,y+.361]],9,id%2?opal:cove)
      }
    }
  }
}

/** A different line of merchandise for each storefront. All leave the
 * centre clear from the gallery to the back counter. Local +Z faces out. */
export function boutique(m:Fabric,x:number,z:number,a:number,w:number,d:number,h:number,id:number){
  const start=m.data.length
  const type=id%11,sign=357+type,accent=paint(palette[type])
  const frame=type%3===2?brass:type%3===1?silver:graphite
  const y=Math.min(Math.max(3.103,h-.118),3.613),front=d/2,wall=-d/2,side=w/2
  const opening=Math.min(2.912,w*.389),wing=(w-opening)*.5,post=opening/2
  const veneer=type%2===0?walnut:oak
  m.box(0,.021,0,w,.019,d,type===2||type===4?travertine:veneer)
  m.box(0,.023,wall,w,h-.025,.157,accent)
  m.box(0,.029,wall+.121,w-.31,.123,.098,frame)
  m.box(0,y-.926,front,w,h-y+.946,.142,accent)
  m.box(0,y-.938,front+.074,w,.033,.047,frame)
  const b=Math.min(3.36,w-.42,Math.max(.94,(h-y+.852)*4))
  m.sign(0,y-.901,front+.081,b,b*.25,screen(sign,.582))
  m.box(0,y-.964,front-.158,w-.375,.027,.053,opal,0,true)
  for(const s of [-1,1]){
    const u=(side-wing*.5)*s
    m.box(s*side,.025,0,.126,h-.025,d,accent)
    m.box(s*side,.027,front,.158,h-.027,.211,frame)
    m.box(s*post,.031,front,.094,y-.924,.122,frame)
    m.box(u,.091,front,wing,y-1.022,.041,crystal)
    m.box(u,.026,front,wing,.088,.127,frame)
    m.box(u,.917,front+.024,wing,.027,.02,white)
    const shelf=(side-.812)*s
    m.box(shelf,.043,front-.816,1.277,.412,.899,veneer)
    m.box(shelf,.455,front-.816,1.283,.038,.912,tableTop)
    m.box(shelf,.433,front-.364,1.247,.025,.016,cove)
    if(type===5||type===10)trainers(m,shelf,.493,front-.741,id+(s+1))
    else if(type===6)bag(m,shelf,.493,front-.741,id+(s+1))
    else if(type===3||type===7)readingLamp(m,shelf,.493,front-.814,0)
    else parlourPlant(m,shelf,.493,front-.829,.178)
    m.box(side*.519*s,h-.163,0,.077,.097,d-.369,frame,0,true)
    for(let j=-1;j<=1;j++)spot(m,side*.517*s,h-.176,j*d*.318,.129)
  }
  const content=wall+.386
  if(type===0){
    bookcase(m,0,.048,content,w-.411,0,id)
    for(const s of [-1,1])bookcase(m,s*(side-.516),.053,-.182,d*.538,s*Math.PI/2,id+s,4)
  }else if(type===1){
    for(let k=0;k<7;k++){
      const u=(k-3)*(w-.688)/7,v=.44+.248*(k%3)
      m.cylinder(u,.043,content+.241,.341,v,9,oak)
      parlourPlant(m,u,v+.041,content+.241,.257+.063*(k%2))
    }
  }else if(type===2){
    for(let j=-2;j<=2;j++){
      const u=j*(w-.957)/5
      m.box(u,.048,content+.302,.824,.981,.688,frame)
      m.box(u,1.03,content+.302,.823,.607,.687,crystal)
      m.dome(u,1.028,content+.296,.13,.293,cloth(0x392b39),8,3,true)
      m.ring(u,1.158,content+.296,.133,.029,.041,12,brass)
    }
  }else if(type===3){
    table(m,0,.047,content+.597,0,w-.993,1.281,.807,white)
    for(let j=-2;j<=2;j++){
      const u=j*(w-1.103)/5
      m.box(u,.86,content+.903,.768,.028,.478,back)
      m.box(u,.875,content+.682,.765,.472,.036,back)
      m.sign(u,.901,content+.705,.715,.423,[5,0xffffff,76+(j+2)%4,0])
    }
  }else if(type===4){
    for(let j=-1;j<=1;j++)print(m,j*w*.279,.645,wall+.147,w*.237,1.954,0,13+j,veneer)
    for(const s of [-1,1])print(m,s*(side-.096),.811,-.916,d*.342,1.317,s*Math.PI/2,s<0?15:14)
  }else if(type===9){
    mat(m,0,.051,-.416,Math.min(w-.884,4.183),d*.665,2)
    sectional(m,0,.057,wall+.714,3.48,0,flax,cloth(0x913b2e),-1)
    nestingTables(m,.27,.06,wall+2.018,0,id)
    print(m,0,1.291,wall+.147,2.138,1.129,0,14)
  }else shelves(m,w-.356,content,type,Math.max(3,Math.floor(w/.906)),veneer)
  if(w>7.241&&d>6.519){
    // A till and a low display, with a clear route between them.
    m.box(-1.938,.05,.386,1.458,.886,.679,veneer)
    m.box(-1.938,.936,.386,1.492,.074,.721,tableTop)
    m.box(-1.938,.838,.742,1.425,.041,.047,cove)
    m.box(-1.853,1.011,.312,.178,.173,.079,back)
    m.box(-1.853,1.146,.312,.462,.255,.046,back)
    m.sign(-1.853,1.181,.339,.391,.098,screen(sign,.418))
    m.box(1.913,.048,.619,1.336,.476,.876,frame)
    m.box(1.913,.51,.619,1.379,.052,.905,tableTop)
    if(type===0||type===8)for(const u of [1.617,2.232])notebooks(m,u,.569,.641,Math.round(id*44+u))
    else if(type===5)trainers(m,1.918,.562,.713,id)
    else if(type===6)bag(m,1.928,.562,.693,id)
    else if(type===10)folded(m,1.923,.562,.688,id)
    else if(type===7||type===3)readingLamp(m,1.884,.565,.728,0)
    else parlourPlant(m,1.938,.561,.541,.182)
  }
  ringLamp(m,0,y-.37,-.404,.631,h,frame)
  m.place(x,0,z,a,1,start)
}
