import {Fabric,brass,stone,metal,timber,paint,light,screen,circle,TAU,type Vec,type XZ,type Surface} from './fabric.ts'
import {slab} from './circulation.ts'
import {openings} from './access.ts'
import {clearRail,skin} from './glazing.ts'
import {decor} from './furnishings.ts'
import {portrait} from './unionArt.ts'
import {vitrine,caption} from './exhibition.ts'
import {dark,counter,spot,levelNumber} from './offices.ts'
import {stairStart,stairEnd,stairInside,stairOutside,upperWalk,drumPlan} from '../victory.ts'
import type {Venue} from '../venues.ts'

const limestone=stone(0xf2cc8f),alabaster=stone(0xffe9cc)
const stonework=decor(13,1.327,0xd1beab),cedar=timber(0x8b4527,true)
const hide=paint(0x99512b),rim=metal(0x603320,.45),strap=timber(0x4a281d,true)
const green=metal(0x337377,.359),bronze=metal(0x936137,.64)
const linen=light(0xffeac1,1.322,.986),sunny=light(0xfffae8,1.893,1.412)
const face=(index:number):Surface=>[5,0xffffff,-29,index]

/** Central kettle drum on a discreet dark mount. */
function negarit(m:Fabric){
  const r=1.488
  m.cylinder(0,.018,0,1.197,.131,39,dark)
  m.lathe(0,0,[[.771,.148],[1.062,.268],[1.376,.936],[r,1.641],[r,1.866]],58,cedar)
  for(let i=0;i<52;i++){
    const a=TAU*i/52
    const p=(r:number,y:number,u=0):Vec=>[r*Math.sin(a+u),y,r*Math.cos(a+u)]
    m.rod(p(1.072,.247),p(1.395,.944,.037),.043,strap,4)
    m.rod(p(1.395,.944,.037),p(r+.027,1.712,.073),.041,strap,4)
    m.rod(p(r+.025,1.698,.068),p(r+.02,1.856,.076),.036,rim)
    m.dome(...p(r+.04,1.721,.068),.034,.045,brass,6,2,true)
  }
  m.ring(0,1.571,0,r+.042,.074,.071,58,rim)
  m.cylinder(0,1.748,0,r+.038,.119,58,hide,paint(0xb4784b))
  m.ring(0,1.821,0,r+.056,.057,.056,58,rim)
  m.box(1.646,.024,.761,1.002,.499,1.458,cedar)
  for(let i=0;i<3;i++)m.box(2.323-.311*i,.024,1.819,.34,.163*(i+1),.688,cedar)
  caption(m,-.031,.416,1.548,1.232,273)
  m.rod([0,.022,1.521],[0,.611,1.521],.073,bronze)
}

export const stepPoint=(r:number,a:number):XZ=>[r*Math.sin(a),-r*Math.cos(a)]
const point=(r:number,a:number,y:number):Vec=>[r*Math.sin(a),y,-r*Math.cos(a)]
const inner=stairInside,outer=stairOutside,n=31
const h=upperWalk,alpha=stairStart,beta=stairEnd

/** The central frieze is a continuous arc. Its returns follow each
 * ramp as a separate strip, starting and ending at a bronze slip. */
function frieze(m:Fabric,from:number,to:number,base:number,end:number,slot:number,count:number){
  for(let j=0;j<count;j++){
    const t=j/count,p=(j+1)/count,a=from+(to-from)*t,b=from+(to-from)*p
    const y=base+(end-base)*t,v=base+(end-base)*p
    const r=inner-.139
    const panel=[point(r,b,v-.786),point(r,b,v+1.075),point(r,a,y+1.075),point(r,a,y-.786)] as const
    m.quad(...panel,face(slot),t-p,-1,p,1)
    m.quad(panel[3],panel[2],panel[1],panel[0],green)
    for(const [rise,size] of [[-.812,.097],[1.085,.107],[1.326,.048]]){
      m.rod(point(r,a,y+rise),point(r,b,v+rise),size,bronze)
    }
    if(j%3===1)m.rod(point(r,a,y+1.052),point(r,a,y+1.326),.046,brass)
    if(j%5===0)m.rod(point(r+.026,a,y-.714),point(r+.026,a,y+1.013),.071,green)
  }
}

/** Two radial staircases, with a broad midway step around each
 * return. The stone tread is solid and the underside has its own normal. */
function stairsAndBalcony(m:Fabric,v:Venue){
  const edge:XZ[]=[[-10.943,-24.219],[10.798,-24.219],[16.713,-outer*Math.cos(alpha)],
    stepPoint(outer,alpha)]
  for(let j=0;j<=36;j++)edge.push(stepPoint(inner,alpha*(1-j/18)))
  edge.push(stepPoint(outer,-alpha),[-16.112,-outer*Math.cos(alpha)])
  const holes=openings(v,1)
  slab(m,edge,holes,h,stonework)
  slab(m,edge,holes,h-.559,alabaster,true)
  m.walls(edge,h-.559,.559,limestone)
  for(const cut of holes)m.walls(cut.slice().reverse(),h-.559,.559,alabaster)
  frieze(m,-alpha,alpha,h,h,0,48)
  for(const s of [-1,1]){
    const height=(i:number)=>h*(1-i/n)
    for(let j=0;j<n;j++){
      const a=s*(alpha+(beta-alpha)*j/n),b=s*(alpha+(beta-alpha)*(j+1)/n)
      const top=height(j),next=height(j+1)
      const path=[stepPoint(inner,a),stepPoint(outer,a),stepPoint(outer,b),stepPoint(inner,b)]
      if(s<0)path.reverse()
      m.prism(path,top-.574,.574,limestone,stonework,true)
      m.rod(point(inner,b,top-.027),point(outer,b,top-.027),.043,brass)
      m.rod(point(outer,a,top+1.088),point(outer,b,next+1.088),.071,bronze)
      m.rod(point(outer,a,top+.549),point(outer,b,next+.549),.037,bronze)
      if(j%2===0)m.rod(point(outer,a,top-.097),point(outer,a,top+1.088),.049,bronze)
      m.rod(point(inner-.064,a,top-.413),point(inner-.064,b,next-.413),.114,green)
    }
    if(s===1)frieze(m,alpha,beta,h,.023,1,37)
    else frieze(m,-beta,-alpha,.023,h,1,37)
    clearRail(m,s*9.483,-outer*Math.cos(alpha),s*15.901,-outer*Math.cos(alpha),h,1.087,bronze)
    const x=s*13.744,z=-12.471
    spot(m,x,h-.56,z,.126)
    levelNumber(m,10.068,1.509+(s>0?h:0),-12.652,s>0?1:0)
  }
  for(let j=-3;j<=3;j++){
    spot(m,j*2.361,h-.556,-11.072,.1)
    spot(m,j*2.361,h-.557,-18.394,.1)
  }
}

/** The oculus is recessed above nested, irregular contour bands.
 * A luminous diffuser over a real spoke wheel lights the drum below. */
function oculus(m:Fabric){
  const y=9.721
  const hole=circle(0,0,13.061,13.061,96)
  slab(m,drumPlan,[hole],y,alabaster,true)
  const tiers=[13.061,12.714,11.511,10.393,9.278,8.243,7.178,6.403]
  const bands=[0xc3e1eb,0x86b8b9,0xe9d1a6,0xd8c8ae,0xfbe9d0,0xffefda,0xfffff2]
  function curve(i:number):XZ[]{
    const q:XZ[]=[]
    for(let j=0;j<96;j++){
      const a=TAU*j/96
      const r=tiers[i]+(i<2||i>6?0:.261*Math.sin(a*7+i)+.132*Math.cos(a*13)+.177*Math.sin(a*23-i*.21))
      q.push([r*Math.cos(a),r*Math.sin(a)])
    }
    return q
  }
  let last=hole,base=y
  for(let i=1;i<tiers.length;i++){
    const edge=curve(i),up=base+.368,mat=light(bands[i-1],.894,.529+i*.084)
    m.link(last,base,edge,up,mat)
    m.link(edge,up,last,base,mat)
    last=edge;base=up
  }
  m.cap(last,base,sunny,true)
  m.ring(0,base-.147,0,6.453,.109,.23,48,bronze)
  m.ring(0,base-.694,0,3.649,.036,.061,32,bronze)
  for(let j=0;j<24;j++){
    const a=j*TAU/24
    m.rod([0,base-.795,0],point(6.397,a,base-.039),.072,bronze,4)
    if(j%3===0)m.rod(point(3.613,a,base-.663),point(6.403,a+.262,base-.056),.046,brass)
    const [x,z]=stepPoint(13.938,a)
    spot(m,x,y,z,.109)
  }
  m.cylinder(0,base-.892,0,.583,.16,24,bronze)
  m.cap(circle(0,0,.555,.555,24),base-.896,brass,true)
}

/** A convex leather shield with a raised boss and concentric studs.
 * This exhibit stands clear of its support, behind low-reflection glass. */
function shield(m:Fabric,x:number,z:number,a:number){
  const start=m.data.length
  const point=(r:number,t:number):Vec=>[r*Math.cos(t),1.473+r*Math.sin(t),.025+.264*(1-r*r/.348)]
  for(let j=0;j<3;j++){
    const lo=.009+j*.19,hi=lo+.19
    for(let k=0;k<24;k++){
      const q=TAU*k/24,p=TAU*(k+1)/24
      m.quad(point(lo,q),point(hi,q),point(hi,p),point(lo,p),j===0?hide:strap)
      m.rod(point(hi,q),point(hi,p),.024,brass)
      if((k+j)%2===0)m.dome(...point(hi-.049,q),.034,.034,brass,6,2,true)
    }
  }
  m.dome(0,1.473,.27,.123,.123,brass,10,4,true)
  m.rod([0,.561,-.148],[0,1.51,-.148],.043,dark)
  m.rod([0,1.504,-.148],[0,1.504,.25],.039,brass)
  m.place(x,0,z,a,1,start)
}

function exhibits(m:Fabric){
  for(const s of [-1,1]){
    for(let k=0;k<3;k++){
      const a=s*(1.249+k*.262)
      const [x,z]=stepPoint(14.252,a)
      m.cylinder(x,.013,z,.422,9.719,16,limestone)
      m.cylinder(x,9.165,z,.494,.561,16,alabaster)
    }
    // Small evening-lit cases beneath the curving stair. A second
    // exhibition runs along the return wall of the upper walk.
    const near=s*5.804
    vitrine(m,near,.024,-4.675,2.189,1.033,2.161,.591,alabaster,green,false)
    const startCase=m.data.length
    shield(m,0,-.083,.041*s)
    m.place(near,.105,-4.761,0,.856,startCase)
    caption(m,near,.227,-4.151,1.036,s<0?275:281)
    const label=7.773*s
    m.box(label,.016,-6.579,1.216,2.991,.182,dark)
    m.sign(label,2.134,-6.481,1.195,.298,screen(s>0?274:275,.823))
    for(let k=0;k<11;k++)m.box(label-(k%4===0?.081:0),1.873-k*.091,-6.476,k%4===0?.728:.891,.019,.014,k%4?limestone:brass)
    m.box(label,.166,-6.481,.931,.5,.028,green)
    for(let j=0;j<2;j++){
      const px=s*(2.995+j*3.197)
      vitrine(m,px,h+.019,-16.481,2.362,1.545,1.576,.716,cedar,alabaster,false)
      if(j===0){
        const mark=m.data.length
        negarit(m)
        m.place(px,h+.802,-16.358,0,.31,mark)
      }else{
        for(let q=-2;q<=2;q++)m.cylinder(px+q*.361,h+.768,-16.617,.138,.336+.087*(q%2),10,bronze)
        m.box(px,h+.76,-15.971,1.774,.024,.454,hide)
      }
    }
    const x=s*14.813
    vitrine(m,x,.021,5.539,2.387,1.432,2.439,.674,alabaster,dark,false)
    shield(m,x,5.542,s*.684)
    caption(m,x,.378,6.262,.352)
    const start=m.data.length
    m.box(0,.013,0,3.746,3.041,.323,dark)
    portrait(m,0,.534,.172,3.276,2.292,s>0?12:13,0,.344)
    caption(m,0,.161,.186,1.242,s>0?274:275)
    m.place(11.11*s,.025,13.07,s*2.413,1,start)
  }
}

export function drumHall(m:Fabric,v:Venue){
  skin(m,v,0,9.728,bronze,limestone)
  m.cap(drumPlan,.018,stonework)
  oculus(m)
  negarit(m)
  stairsAndBalcony(m,v)
  exhibits(m)
  for(const s of [-1,1]){
    m.box(s*6.273,.017,-23.987,8.563,9.731,.352,alabaster)
    for(let j=0;j<2;j++){
      portrait(m,s*(4.008+4.18*j),.77,-23.782,3.12,2.261,j+(s>0?8:10),0,.217)
      portrait(m,s*(3.573+4.427*j),h+.574,-23.77,3.616,3.213,j+(s>0?13:11),0,.261)
    }
    counter(m,s*6.464,.023,-19.862,5.891,0,cedar,dark)
    for(let j=0;j<3;j++){
      const w=j*3.954-1.34,x=s*(16.803+.44*w)
      m.box(x,.009,w,1.398,9.713,.698,alabaster,-.357*s)
      m.box(x-s*.817,.057,w,.342,8.981,.124,linen,-.357*s)
    }
    const x=8.97*s
    m.box(x,.012,-9.529,.43,h,.673,bronze)
    m.box(s*7.409,0,23.667,.55,9.684,.56,alabaster)
  }
  m.box(0,4.628,-24.023,4.283,5.123,.398,alabaster)
  m.sign(0,h+1.677,-23.787,3.886,.972,screen(281,.717))
  m.sign(0,5.329,23.973,12.263,3.066,screen(272,.719),Math.PI)
  for(let j=-4;j<=4;j++)spot(m,j*2.541,9.728,17.954,.16)
  for(const r of [2.839,3.012,6.631,8.664])m.ring(0,.019,0,r,.033,.005,64,brass)
}
