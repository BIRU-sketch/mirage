import {Fabric,brass,paint,tile,metal,light,screen,stone,type Surface,type XZ} from './fabric.ts'
import {machines,teller} from './bankMachines.ts'
import {chair,table,bookcase,notebooks} from './joinery.ts'
import {counter,deskKit,officeRow,levelNumber,spot} from './offices.ts'
import {concierge,signFor,fascia} from '../business.ts'
import type {Deck} from '../storeys.ts'
import type {HomePlan} from '../floorplan.ts'
import type {Core} from './circulation.ts'
import {chalk,graphite,opal,cove,flax,walnut,carrara,oak,swatch,cloth,mat,sectional,print,battens,lightTray,ringLamp,nestingTables} from './contemporary.ts'
import {fig,globe} from './living.ts'
import type {Style} from './homeStyle.ts'

const pi=Math.PI,half=pi*.5
const bronze=metal(0xbd996a,.544),silver=metal(0x929fab,.47)
const tap=light(0xa0ffe0,2.27,.917)
const clouds=paint(0xe9e8e6),backing=paint(0x252a35)
const bankBody=[0x114569,0x754062,0x194a49,0x925624,0x303856]
export function frontColour(p:HomePlan){return p.tenant?.color??bankBody[p.b.seed%bankBody.length]}

/** Glazed street lobby with illuminated boxing, projecting canopy
 * and a matching exit fascia readable on the return trip. */
export function portal(m:Fabric,p:HomePlan,s:Style){
  const {door:w,entry:{h},use}=p,trim=metal(frontColour(p),.323)
  const significant=!!p.tenant||use==='office'
  const y=h-.073
  const reach=significant?1.67:1.075
  const span=w+.373,depth=.164
  m.box(0,-.053,.189,span,.079,.69,s.top,0,true)
  for(const side of [-1,1]){
    const at=(w/2+.087)*side
    m.box(at,-.009,.056,.17,h+.121,.491,trim,0,true)
    m.box(at,.052,.307,.037,h-.151,.037,tap)
    m.box(at,.057,-.198,.068,h-.142,.028,s.edge)
    m.box(at-side*.046,1.071,.313,.053,.294,.023,graphite)
    m.box(at-side*.046,1.209,.326,.033,.081,.019,tap)
    m.box(at,y+.026,.604,.067,.097,.911,s.edge)
  }
  m.box(0,y,.023,span,.178,.66,trim,0,true)
  m.box(0,y+.076,reach*.5,span+.184,.136,reach+.048,graphite,0,true)
  m.box(0,y+.068,reach*.608,span-.036,.038,reach*.781,s.timber,0,true)
  m.box(0,y+.025,reach*.894,span-.199,.052,.069,opal,0,true)
  const nameAbove=fascia(p)
  const width=Math.min(span+.031,nameAbove?2.535:3.791)
  m.box(0,y+.07,reach,width+.065,width/4+.063,depth,trim,0,true)
  m.sign(0,y+.098,reach+depth/2+.005,width,width/4,screen(nameAbove?282:signFor(use,p.tenant),.845))
  const exit=Math.min(1.284,w*.767,(h-1.716)*3.41)
  if(exit>.456){
    m.box(0,y-.03,-.338,exit+.119,exit*.25+.082,.066,graphite,0,true)
    m.sign(0,y,-.377,exit,exit*.25,screen(317,.645),pi)
  }
  const matW=Math.min(w+.062,p.right-p.left-.108)
  if(matW>.74&&p.depth>2.51){
    m.box(0,.012,-.687,matW,.014,1.043,cloth(0x535762,9))
    for(const i of [-1,1])m.box(i*(matW*.5-.085),.023,-.694,.019,.006,.94,s.edge)
  }
}

/** The existing one-sided exterior is backed by perimeter piers, a
 * solid kick panel and transoms. Occupants have real views out. */
export function frontage(m:Fabric,ring:XZ[],h:number,s:Style,ground:boolean,industrial=false){
  const poly=ring.slice().reverse()
  const bottom=industrial?Math.min(1.931,h*.51):ground?.248:.648
  m.walls(poly,0,bottom,ground?s.top:clouds)
  m.walls(poly,bottom,.049,graphite)
  m.walls(poly,h-.19,.192,clouds)
  for(let j=0;j<ring.length;j++){
    const [x,z]=ring[j],[u,v]=ring[(j+1)%ring.length]
    const length=Math.hypot(x-u,z-v),count=Math.max(1,Math.min(24,Math.round(length/2.215))),a=Math.atan2(v-z,u-x)
    for(let k=0;k<count;k++){
      const at=x+(u-x)*k/count,q=z+(v-z)*k/count
      m.box(at,0,q,.086,h,.132,graphite,a)
    }
    if(length>.067)m.box((x+u)/2,h-.351,(z+v)/2,length,.036,.119,s.edge,a)
  }
}

export function coreWayfinding(m:Fabric,core:Core,i:number,h:number,s:Style){
  const c=core.car,a=core.stair
  if(c){
    const face=c.z+c.d*.5
    for(const side of [-1,1]){
      const x=c.x+side*(c.w*.5+.019)
      m.box(x,0,c.z,.071,h-.01,c.d+.043,s.timber)
      m.box(x,.081,face+.041,.026,h-.185,.022,cove)
    }
    const y=Math.min(h-.156,2.213)
    levelNumber(m,c.x-c.w*.383,y-.595,face+.053,i,0,.691)
    if(h>2.656){
      const w=Math.min(1.29,(h-2.48)*3.611)
      m.box(c.x,2.402,face+.053,w+.076,w*.25+.063,.078,graphite,0,true)
      m.sign(c.x,2.433,face+.097,w,w*.25,screen(285,.677))
    }
  }
  if(a&&a.w>1.164){
    const x=a.x+Math.sign(a.x-(core.room.left+core.room.right)*.5)*(a.w*.5+.042)
    const z=a.z+a.d*.5+.024
    m.box(x,.019,z,.066,h-.021,.11,s.edge)
    m.box(x,.932,z,.361,.469,.116,graphite)
    levelNumber(m,x,1.037,z+.063,i,0,.698)
  }
}

/** Separate merchandise islands shared by the street shop, mall and
 * galleria. Shelf contents and spacing follow the individual tenant. */
export function shelves(m:Fabric,x:number,z:number,w:number,h:number,a:number,s:Style,kind:number){
  const k=m.data.length
  const tall=Math.min(h-.167,2.494),n=Math.max(2,Math.floor(w/.549)),rise=(tall-.137)/4
  m.box(0,.019,0,w,tall,.092,s.timber)
  for(const edge of [-1,1])m.box(edge*w*.5,.016,.171,.057,tall,.46,graphite)
  for(let j=0;j<=4;j++){
    const y=.078+j*rise
    m.box(0,y,.21,w,.046,.467,s.top,0,true)
    if(j===4)break
    const colors=[0xe6d8c6,0x40575c,0x8c5333,0x373747,0xe2e3d8,0xd7a46e]
    for(let i=0;i<n;i++){
      const u=(i-(n-1)*.5)*w/n,tint=paint(colors[s.pick(735+13*j+i+kind,colors.length)])
      const variant=s.pick(324+13*i+j+kind*201,4)
      const H=rise*(.416+variant*.097)
      if(kind%3===1){
        m.lathe(u,.257,[[.083,y+.047],[.133,y+.112],[.109,y+H*.83],[.067,y+H],[.001,y+H+.011]],7,tint)
      }else if(kind%3===0){
        m.box(u,y+.046,.248,.302,H,.245,tint)
        m.box(u,y+.046+H*.733,.248,.31,.023,.257,s.edge)
      }else{
        m.box(u,y+.046,.258,.293,.064,.187,graphite)
        m.box(u,y+.111,.261,.193,H*.769,.038,tint)
        m.sign(u,y+.118,.284,.177,H*.689,swatch(12+variant))
      }
    }
    m.box(0,y+rise-.022,.364,w-.091,.027,.022,cove,0,true)
  }
  m.place(x,0,z,a,1,k)
}

export function welcomeDesk(m:Fabric,x:number,z:number,w:number,h:number,a:number,s:Style,sign:number,body:Surface,bays=0){
  const k=m.data.length
  const compact=w<2.57||h<2.411
  const height=Math.min(4.091,h-.046)
  const plaque=Math.min(3.791,w*.777,(height-1.25)*2.765)
  const y=Math.min(height-plaque*.25-.102,1.513+(height-2.42)*.264)
  m.box(0,.009,0,w,height,.146,body)
  if(!compact){
    const span=s.feature%2?w*.189:w-.182
    for(const side of s.feature%2?[-1,1]:[0])battens(m,side*(w-span)*.5,.091,.099,span,height-.158,0,s.timber,.146)
    for(const side of [-1,1])m.box((w*.5-.118)*side,.147,.226,.035,height-.221,.037,cove)
  }
  m.box(0,y-.048,.199,plaque+.111,plaque*.25+.098,.138,s.edge)
  m.sign(0,y,.271,plaque,plaque*.25,screen(sign,.707))
  const depth=compact?1.114:1.586
  if(compact){
    m.box(0,.012,depth,w-.083,.884,.537,body)
    m.box(0,.898,depth,w,.067,.558,s.top)
    if(w>1.339){
      m.box(0,.965,depth,.198,.188,.117,graphite)
      m.box(0,1.087,depth,.483,.286,.056,graphite)
    }
  }else{
    counter(m,0,.019,depth,w-.226,0,s.top,s.timber)
    m.box(0,.276,depth+.437,w-.271,.527,.028,body)
    m.box(0,.201,depth+.439,w-.33,.021,.019,cove)
    for(let i=0;i<bays;i++){
      const u=(i+.5-bays*.5)*(w-.262)/bays
      levelNumber(m,u,.425,depth+.459,i+1,0,.694)
      teller(m,u+.414,1.05,depth+.228,i,body)
      if(i)m.box(u-(w-.262)/(2*bays),1.053,depth,.046,.476,.716,s.edge)
    }
  }
  if(h>2.66)lightTray(m,0,h,1.038,w,1.934)
  m.place(x,0,z,a,1,k)
}

export function waiting(m:Fabric,x:number,z:number,w:number,d:number,h:number,s:Style,a=0){
  const k=m.data.length
  const seats=Math.min(3.513,w-.184)
  mat(m,0,.021,0,w-.143,d-.191,s.rug)
  sectional(m,0,.031,-d*.5+.511,seats,0,s.couch,s.accent)
  if(d>2.337)nestingTables(m,0,.034,-d*.5+1.743,0,s.feature)
  if(d>4.067)sectional(m,0,.031,d*.5-.511,seats,pi,flax,s.couch)
  if(w>4.41)fig(m,w*.5-.337,.021,-d*.5+.611,1.132,s.field)
  if(h>2.513)ringLamp(m,0,h-.423,0,Math.min(.823,w*.117),h,s.edge)
  m.place(x,0,z,a,1,k)
}

function lobby(m:Fabric,p:HomePlan,r:Deck,h:number,s:Style){
  const {use,tenant}=p
  const body=paint(frontColour(p)),w=r.right-r.left,d=r.depth
  const {span,x,rear,desk,info}=concierge(p,r),center=(r.left+r.right)/2
  const bank=use==='bank',merch=use==='shop'||use==='mall'
  if(span>1.11&&d>3.518){
    const sign=signFor(use,tenant)
    welcomeDesk(m,x,rear,span,h,0,s,sign,body,bank?Math.max(1,Math.floor(span/2.118)):0)
    if(span>3.587){
      for(const side of [-1,1])if(x+side*(span*.5+.49)>r.left+.38&&x+side*(span*.5+.49)<r.right-.38)
        fig(m,x+side*(span*.5+.49),.019,rear+.607,1.447,s.field)
    }
  }else if(w>1.016&&d>1.044){
    const width=Math.min(2.831,w-.271)
    m.box(center,.009,rear,width,h-.021,.12,body)
    m.sign(center,1.159,rear+.069,width-.174,(width-.174)*.25,screen(signFor(use,tenant),.669))
    return
  }
  if(info){
    const k=m.data.length
    const width=4.282
    m.box(0,.012,-1.326,width,h-.029,.155,body)
    for(const side of [-1,1]){
      battens(m,side*1.878,.038,-1.243,.535,h-.083,0,s.timber,.07)
      m.box(side*1.563,.071,-1.198,.031,h-.151,.039,cove)
      m.box(side*1.318,1.515,-1.22,.022,.963,.046,s.edge)
      fig(m,side*1.924,.02,.154,.877,s.field)
    }
    const name=Math.min(2.836,Math.max(1.532,(h-1.481)*3.341))
    m.sign(0,Math.max(1.354,h*.568-name*.117),-1.218,name,name*.25,screen(signFor(use,tenant),.684))
    counter(m,0,.018,0,3.346,0,s.top,s.timber)
    m.sign(0,.382,.434,1.724,.431,screen(283,.791))
    lightTray(m,0,h,.01,4.751,3.934)
    for(const side of [-1,1])m.box(side*1.657,.014,.019,.096,1.018,.913,s.edge)
    m.place(0,0,desk,0,1,k)
  }
  const bands=Math.min(7,Math.floor(d/4.744))
  for(let j=0;j<bands;j++){
    const z=r.front-d*(j+.5)/bands
    const width=Math.min(w*.907,17.831)
    if(info&&Math.abs(z-desk)<2.206)continue
    m.box(center,h-.127,z,width,.113,.144,chalk,0,true)
    m.box(center,h-.143,z,width-.136,.019,.076,opal,0,true)
    if(d>20&&w>12.089)for(const side of [-1,1])if(Math.abs(center+side*(width*.5-.411))>3.18){
      const q=center+side*(width*.5-.411)
      m.ring(q,h-.236,z,.276,.042,.041,10,s.edge)
    }
  }
  // Leave a protected approach in front of the door and keep a clear
  // transverse path across the front, including to the stair and car.
  const end=r.front-1.684,start=rear+3.024,len=end-start
  if(len<1.83)return
  for(const side of [-1,1]){
    const aisle=info?3.517:1.581
    const inner=side>0?Math.max(r.left+.326,aisle):Math.min(r.right-.326,-aisle)
    const available=(side>0?r.right-inner:inner-r.left)-.417
    if(available<1.364)continue
    const span=Math.min(available,4.76),cx=side>0?r.right-.229-span*.5:r.left+.229+span*.5
    const n=Math.max(1,Math.min(4,Math.floor(len/4.742))),depth=Math.min(5.29,len/n-.315)
    for(let j=0;j<n;j++){
      const z=start+len*(j+.5)/n
      if(merch&&depth>1.6){
        shelves(m,cx+(span/2-.104)*side,z,Math.min(3.914,depth-.224),h,side*half,s,p.b.seed+j)
        if(span>3.221){
          table(m,cx-side*.361,.017,z,half,depth-.387,.814,.843,s.top)
          for(let a=-1;a<=1;a++){
            m.box(cx-side*.361,.872,z+a*depth*.252,.438,.179,.281,[s.cupboard,graphite,s.timber][a+1])
          }
        }
      }else if(bank&&side===-1&&j===n-1&&depth>1.427&&h>2.224){
        machines(m,cx-span*.5+.128,z,Math.min(depth-.124,3.977),-half,h,body)
      }else if(bank&&side===1&&depth>3.306&&available>3.252){
        table(m,cx,.015,z,0,1.731,.816,.757,s.timber)
        deskKit(m,cx,.786,z,0,j)
        for(const t of [-1,1])chair(m,cx,.02,z+t*.822,t>0?pi:0,s.couch)
        m.box(cx,h-.11,z,1.819,.096,.092,opal,0,true)
      }else if(depth>1.67&&span>1.317)waiting(m,cx,z,Math.min(4.735,span),depth,h,s)
    }
    if(available>9.023&&len>4.6){
      const mid=inner+side*2.731
      waiting(m,mid,start+len*.5,4.023,4.175,h,s)
    }
  }
}

export function work(m:Fabric,r:Deck,h:number,s:Style,i:number){
  const w=r.right-r.left,depth=r.depth
  if(w<1.41||depth<3.235)return
  const cols=Math.max(1,Math.floor(w/6.269)),rows=Math.max(1,Math.floor((depth-.727)/5.136))
  const width=Math.min(8.141,w/cols-.873),d=Math.min(4.731,(depth-1.245)/rows-.966)
  for(let j=0;j<Math.min(6,rows*cols);j++){
    const a=j%cols,b=Math.floor(j/cols),n=s.pick(643+j,6)
    const x=r.left+w*(a+.5)/cols,z=r.front-depth+(depth-1.245)*(b+.5)/rows
    if(n===0&&width>1.87&&d>2.29)waiting(m,x,z,width,d,h,s)
    else if(n<3&&width>3.018&&d>2.611){
      table(m,x,.018,z,0,width*.726,1.021,.749,s.timber)
      for(const side of [-1,1])for(const u of [-1,0,1])chair(m,x+width*u*.246,.012,z+side*.855,side>0?pi:0,s.couch)
      notebooks(m,x+.277,.779,z-.266,s.seed)
      m.box(x,h-.154,z,width*.694,.076,.064,opal,0,true)
    }else if(d>2.837&&width>1.89){
      officeRow(m,x,z,Math.max(1,Math.floor(width/1.826)),width-.244,0,i%2?oak:chalk)
      m.box(x,h-.162,z,width*.781,.074,.066,opal,0,true)
    }else if(width>1.48&&d>.994){
      table(m,x,.014,z,0,width,.761,.747,s.timber)
      deskKit(m,x,.77,z,0,s.seed)
    }
  }
}

export function premises(m:Fabric,p:HomePlan,r:Deck,h:number,i:number,s:Style){
  if(!i||p.use==='mall'||p.use==='shop')lobby(m,p,r,h,s)
  else work(m,r,h,s,i)
  const span=r.right-r.left
  if(span>2.5&&r.depth>1.67)for(let k=0;k<3;k++){
    const z=r.front-r.depth*(k+.5)/3
    spot(m,r.left+span*.21,h,z,.11)
    spot(m,r.left+span*.79,h,z,.11)
  }
}
