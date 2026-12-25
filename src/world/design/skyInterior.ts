import {Fabric,brass,metal,light,paint,screen,rounded,TAU,type Vec,type Surface} from './fabric.ts'
import type {Tower} from '../towerPlan.ts'
import {projects} from '../verticalPlan.ts'
import {floorPlate} from '../venues.ts'
import {inside} from '../geo.ts'
import {towerFinish,workFloor,meeting,rest,bays,floorBounds,paper,type Suite} from './towerStorey.ts'
import {residential} from './suites.ts'
import {swatch,mat,sectional,nestingTables,ringLamp,lightTray,cloth,flax,oak,walnut,cove,travertine,carrara,opal,graphite,battens,print} from './contemporary.ts'
import {parlourPlant} from './furnishings.ts'
import {bookcase,table,chair,notebooks,curvedSofa} from './joinery.ts'
import {counter,deskKit,spot,hangingSign} from './offices.ts'
import {cup,cafePair} from './cafe.ts'
import {boutique} from './showrooms.ts'
import {fig} from './living.ts'
import {crystal} from './exhibition.ts'

const half=Math.PI*.5,pi=Math.PI
const warm=light(0xffce83,2.012,.758)
function blossom(m:Fabric,y:number,gold:Surface){
  // Six slender doubly-curved blades suspended over the desk.
  for(let k=0;k<6;k++){
    const a=k*TAU/6
    const point=(j:number,s:number):Vec=>{
      const t=j/14,b=a+s*.31*Math.sin(t*pi),r=.34+3.147*t
      return [r*Math.cos(b),y+.467*t-.344*Math.sin(t*pi),3.135+.674*r*Math.sin(b)]
    }
    for(let j=0;j<14;j++){
      const a=point(j,1),b=point(j,-1),c=point(j+1,-1),d=point(j+1,1)
      m.quad(a,b,c,d,k%2?gold:warm)
      m.quad(a,d,c,b,k%2?gold:warm)
      m.rod(a,d,.037,opal)
      m.rod(b,c,.037,gold)
    }
  }
  m.ring(0,y-.049,3.135,.364,.143,.091,20,opal)
}
function weave(m:Fabric,x:number,z:number,w:number,h:number,one:Surface,two:Surface,phase:number){
  for(let i=0;i<13;i++){
    const path=(j:number,offset:number):Vec=>{
      const f=j/21,q=phase+f*TAU+(i%2)*pi
      const dx=(i-6)*w/13+.213*Math.sin(q)
      return [x+dx+offset*w/35,f*h,z+.093*Math.cos(q)]
    }
    for(let j=0;j<21;j++){
      const l=path(j,-1),u=path(j+1,-1),r=path(j+1,1),v=path(j,1)
      m.quad(l,v,r,u,i%2?one:two)
      m.rod(l,u,.023,i%3?two:warm)
    }
  }
}

function welcome(m:Fabric,v:Tower,h:number){
  const t=v.tower,id=t.project!,brand=paint(t.accent),gold=metal(t.metal,.637),hotel=t.use==='hotel'
  const width=hotel?6.441:5.845
  m.box(0,.018,.239,6.821,h,.188,brand)
  m.box(0,.018,.109,6.865,h,.093,walnut)
  m.sign(0,1.583,.056,3.725,.928,screen(t.sign,.605),pi)
  for(const side of [-1,1]){
    m.box(3.431*side,.019,.279,.129,h,.311,gold)
    m.box(3.379*side,.084,.464,.041,h-.218,.065,opal)
  }
  if(id<3){
    weave(m,0,.459,6.448,h,id===2?paper:gold,id===0?walnut:brand,id)
    if(!id)blossom(m,h-.916,gold)
    else for(let j=-7;j<=7;j++){
      const x=j*.484,r=.086*j
      m.rod([x,h-.227-r,1.048],[x,h-.884+r,4.728],.122,j%2?gold:opal,4)
    }
  }else if(id%3===0){
    battens(m,0,.028,.379,6.764,h,0,id%2?walnut:oak)
    for(let j=0;j<3;j++)ringLamp(m,0,h-.853+j*.262,2.692,1.854-j*.451,h,gold)
  }else if(id%3===1){
    for(let j=-14;j<=14;j++)m.box(.227*j,0,.352,.201,h,.141+.174*Math.cos(j*.961),j%3?brand:gold,.341)
    lightTray(m,0,h,2.773,8.477,5.561,cove,walnut)
  }else{
    m.box(0,.045,.357,6.737,h-.046,.083,travertine)
    for(const s of [-1,1])for(let j=0;j<5;j++){
      m.box(s*(3.127-.186*j),.036,.425,.094,h-.041,.074,j%2?brand:gold)
    }
    for(let j=-3;j<=3;j++)ringLamp(m,.978*j,h-.664-.111*Math.cos(j*2.353),3.278,.387,h,gold)
  }
  const name=Math.min(4.317,(h-1.953)*2.54)
  m.box(0,1.639,.706,name+.124,name*.25+.125,.136,gold)
  m.sign(0,1.699,.782,name,name*.25,screen(t.sign,.756))
  counter(m,0,.021,2.478,width,0,id%2?walnut:carrara,id%2?carrara:graphite)
  m.box(0,.382,2.938,width-.456,.406,.042,brand)
  m.sign(0,.391,2.965,1.594,.393,screen(hotel?343:283,.537))
  for(const s of [-1,1]){
    m.box(s*(width/2-.026),.027,2.486,.163,1.073,1.073,gold)
    parlourPlant(m,s*4.346,.03,2.473,.314)
  }
}

/** Scale model exhibit shared by the design studio and the summit
 * lounge. All visitors can walk round the table on any side. */
function study(m:Fabric,x:number,z:number,h:number,id:number,fill:Surface){
  m.prism(rounded(x,z,4.074,2.888,.677,3),.023,.748,walnut)
  m.prism(rounded(x,z,4.262,3.099,.728,3),.768,.096,travertine)
  for(let i=-3;i<=3;i++)for(let j=-2;j<=2;j++){
    const t=id+47*i+83*j
    if(Math.cos(t*.936)>.718)continue
    const height=.091+.304*(1+Math.sin(t*17.83))
    const u=x+i*.495,v=z+j*.532
    m.box(u,.869,v,.217,height,.29,(i+j)%2?fill:paper,t)
    m.box(u,.871+height,v,.181,.02,.205,brass,t)
  }
  m.box(x,1.247,z,3.733,.819,2.627,crystal)
  ringLamp(m,x,h-.564,z,1.318,h)
}

function reception(m:Fabric,v:Tower,h:number){
  const t=v.tower,{r}=projects.get(v.key)!,id=t.project!
  const gold=metal(t.metal,.56),depth=.73*r,hotel=t.use==='hotel'
  welcome(m,v,h)
  // Approaches run along z=6.06 and x=±7.94. A separate cross
  // corridor passes behind the core, leading to the rear flight.
  for(const s of [-1,1]){
    const x=s*r*.608
    const wide=r>27.5
    if(t.use==='studio')study(m,x,.003,h,id,paint(t.accent))
    else if(id%3===1){
      curvedSofa(m,x,.025,-.51,s*half,1.919,cloth(t.accent))
      m.cylinder(x,.03,-.486,.708,.407,18,oak,carrara)
      cup(m,x,.441,-.387)
      ringLamp(m,x,h-.928,-.541,1.906,h,gold)
    }else if((s>0&&v.entries.some(e=>e.x>r*.97&&e.z<0))||
             (s<0&&v.entries.some(e=>e.x< -r*.97&&e.z<2))){
      rest(m,{x,z:8.16,w:6.849,d:5.143},h,t.accent,id)
    }else rest(m,{x,z:-.846,w:6.249,d:4.831},h,t.accent,id)
    const hasRear=v.entries.some(e=>Math.abs(e.x-x)<5.111&&e.z<0)
    const hasFront=v.entries.some(e=>Math.abs(e.x-x)<5.111&&e.z>depth-.6)
    for(const a of [-1,1]){
      const u=s*r*.756,z=a*depth*.572
      m.cylinder(u,.021,z,.472,h,14,id%2?carrara:travertine)
      m.cylinder(u,.021,z,.526,.214,14,gold)
      m.ring(u,h-.283,z,.567,.093,.1,14,cove)
      if(wide)fig(m,u-s*1.296,.028,z+a*.151,1.819,graphite)
    }
    if(wide&&!hasRear){
      const d=depth-14.135
      if(d>7.03)boutique(m,s*r*.45,-depth+5.191,0,Math.min(r*.347,11.927),7.333,h,(id+s+8)%11)
      else if(d>4.483)meeting(m,{x:s*r*.449,z:-depth+4.16,w:r*.31,d:5.459},h,cloth(t.accent),true)
    }
    if(!hasFront){
      const dz=depth*.685,cx=s*r*.469
      if(wide){
        const u=r*.316
        mat(m,cx,.024,dz,u,6.559,id%4)
        sectional(m,cx,.031,dz-2.487,4.168,0,flax,cloth(t.accent),s)
        sectional(m,cx,.031,dz+2.369,3.691,pi,cloth(t.accent),flax)
        nestingTables(m,cx,.039,dz,.231,id)
        lightTray(m,cx,h,dz,u,6.671,opal)
      }else if(!v.entries.some(e=>Math.abs(e.x-cx)<5&&e.z>depth*.9))cafePair(m,cx,.024,dz,s*.37,1,flax)
    }
    m.box(s*8.743,h-.122,.345,.134,.121,depth*1.843,opal,0,true)
    m.box(s*4.243,h-.128,depth*.612,.089,.127,depth*.641,cove,0,true)
    for(let k=-2;k<=2;k++){
      const x=s*r*.479,z=k*depth*.426
      spot(m,x,h,z,.156)
    }
  }
  hangingSign(m,4.239,2.637,-.84,h,2.961,285)
  if(r>32){
    for(const s of [-1,1])for(const a of [-1,1]){
      const x=4.218*s,z=depth*.733*a
      m.prism(rounded(x,z,1.097,4.831,.319,3),.023,.462,travertine)
      for(let j=-2;j<=2;j++)parlourPlant(m,x,.492,z+j*.875,.281+.092*Math.cos(j*47+id))
    }
  }
}

function gallery(m:Fabric,v:Tower,index:number,h:number){
  const t=v.tower
  const {x,z,w,d}=floorBounds(floorPlate(v,index))
  // Select locations throughout the plate instead of taking only
  // the first band along the north edge.
  const free=bays(v,index,true).filter(({x,z,w,d})=>Math.abs(z)>d/2+3.694&&Math.abs(x)>w/2+1.828)
  const stride=Math.max(1,Math.ceil(free.length/6))
  for(let i=0;i<free.length;i+=stride){
    const q=free[i]
    if(i%2===0||q.w<4.516)rest(m,q,h,t.accent,i+t.seed)
    else study(m,q.x,q.z,h,i,metal(t.metal))
  }
  const s=v.key==='weavers'?1:-1
  hangingSign(m,s*7.621,2.484,2.186,h,2.997,318,-s*half)
  m.box(0,h-.107,2.558,11.332,.102,.157,opal,0,true)
  for(let j=-2;j<=2;j++)for(let k=-1;k<=1;k++){
    const u=x+w*j*.146,q=z+d*k*.347
    if(inside(u,q,floorPlate(v,index)))spot(m,u,h,q,.126)
  }
}

function summit(m:Fabric,v:Tower,i:number,h:number){
  const t=v.tower
  const places=bays(v,i,true)
  const skip=Math.max(1,Math.ceil(places.length/9))
  for(let j=0;j<places.length;j+=skip){
    const r=places[j]
    if(j%3===0&&r.w>4.91&&r.d>4.273)rest(m,r,h,t.accent,t.seed+j)
    else if((j+t.seed)%4===0&&r.w>4.52&&r.d>3.92)study(m,r.x,r.z,h,j,metal(t.metal))
    else{
      cafePair(m,r.x,.026,r.z,.43*((j%3)-1),1,cloth(t.accent))
      ringLamp(m,r.x,h-.754,r.z,.515,h)
    }
  }
  ringLamp(m,.13,h-.652,-2.522,1.769,h,metal(t.metal))
  hangingSign(m,4.386,2.437,-1.463,h,2.959,292,pi)
}

export function skyInterior(m:Fabric,v:Tower,i:number){
  const h=towerFinish(m,v,i)
  if(!i)reception(m,v,h)
  else if(v.crossings?.some(s=>s.index===i))gallery(m,v,i,h)
  else if(i===v.levels.length-1)summit(m,v,i,h)
  else if(i>=v.tower.podium&&['hotel','apartment'].includes(v.tower.use))residential(m,v,i,h)
  else workFloor(m,v,i,h)
}
