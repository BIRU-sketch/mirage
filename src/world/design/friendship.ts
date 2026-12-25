import {rosette} from './planting.ts'
import {inside,type Relief} from '../geo.ts'
import {random} from '../movement.ts'
import {drape,path} from './landscape.ts'
import {parkZ as z,stage,lakeY,seats,steps,upperDeck as top} from '../gardens.ts'
import {Fabric,type Draft,type XZ,type Vec,type Surface,circle,stone,light,paint,pool,
  tile,metal,grass,slate,ivory,pearl,iron,brass,silver,amber,pane,screen,TAU,rounded} from './fabric.ts'

const paving=tile(0xc0b3a1,.895),cladding=stone(0x9e927c,.32)
const dark=tile(0x564f45,.62),edge=stone(0xc9a774)
const garden=grass(0x484e26)
const arc=(x:number,r:number,h:number,offset=0,n=36):XZ[]=>
  Array.from({length:n+1},(_,i)=>{
    const a=offset+h*(i*2/n-1)
    return [x+r*Math.cos(a),z+r*Math.sin(a)]
  })

// Smooth a shoreline drawn as a closed sequence of control points.
export function shore(p:XZ[],steps=5){
  const out:XZ[]=[],n=p.length
  for(let i=0;i<n;i++){
    const a=p[(i+n-1)%n],b=p[i],c=p[(i+1)%n],d=p[(i+2)%n]
    for(let s=0;s<steps;s++){
      const t=s/steps
      const xy=(k:number)=>b[k]+.5*t*(c[k]-a[k]+t*(2*a[k]-5*b[k]+4*c[k]-d[k]+t*(3*(b[k]-c[k])+d[k]-a[k])))
      out.push([xy(0),xy(1)])
    }
  }
  return out
}

function lake(m:Fabric,t:Fabric,f:Fabric){
  const a=shore([[-228,-5011],[-206,-5021],[-164,-5006],[-140,-4978],[-133,-4932],
    [-139,-4887],[-153,-4863],[-181,-4846],[-218,-4835],[-238,-4854],
    [-238,-4882],[-223,-4921],[-225,-4955],[-236,-4984]])
  const rim=(d:number):XZ[]=>a.map(([x,v],i)=>{
    const [l,b]=a[(i+a.length-1)%a.length],[r,g]=a[(i+1)%a.length]
    const scale=d/Math.hypot(r-l,g-b)
    return [x+(g-b)*scale,v-(r-l)*scale]
  })
  const wall=rim(.84),walk=rim(4.9)
  m.prism(a,lakeY-3,3,slate,[8,0x155752,1,0])
  m.link(a,stage,a,lakeY,cladding)
  m.link(wall,stage,a,stage,ivory)
  m.link(walk,stage,wall,stage,paving)
  m.link(walk,165,walk,stage,cladding)
  t.link(rim(.09),stage-.28,rim(.09),stage-.07,amber)
  t.link(rim(4.65),stage+.023,rim(4.24),stage+.023,light(0xffc87c,1.35))
  // A broad oval performance island and two tiers of wide steps.
  m.cylinder(-144,stage-1.85,z,13.9,2.1,48,cladding,paving,34)
  t.cylinder(-144,stage+.247,z,12, .12,48,edge,paving,29)
  t.ring(-144,stage+.369,z,11.6,.4,.022,48,dark,dark,28)
  for(let j=0;j<a.length;j++){
    const [x,u]=wall[j],[xx,uu]=wall[(j+1)%wall.length]
    if(x> -167)continue
    const n=Math.ceil(Math.hypot(xx-x,uu-u)/3.71)
    for(let i=0;i<n;i++){
      const px=x+(xx-x)*i/n,pz=u+(uu-u)*i/n
      f.rod([px,stage,pz],[px,stage+1.06,pz],.098,iron,5)
    }
    for(const h of [.45,.79,1.07])f.rod([x,stage+h,u],[xx,stage+h,uu],h>1?.118:.049,iron)
    if(j%3===0){
      const [x1,z1]=walk[j]
      t.cylinder(x1,stage-.1,z1,.108,5,6,iron)
      t.cylinder(x1,stage+4.78,z1,.38,.24,8,pearl)
    }
  }
}

// Amphitheatre, east steps and the show fountain are set out from the two
// arcuate pedestrian ways 906864455 and 906864445. Keep the higher plaza
// concentric with the flagpole for near and far views.
function amphitheatre(m:Fabric,t:Fabric,f:Fabric){
  const arc1=(r:number)=>arc(-339,r,.277)
  let previous=arc1(201)
  for(let i=0;i<seats;i++){
    const y=stage+i*.274,r=201+(i+1)*41/seats,next=arc1(r)
    m.link(previous,y+.274,previous,y-(i===0?3:0),cladding,0,true,false)
    m.link(next,y+.274,previous,y+.274,i%5===4?dark:paving,0,true,false)
    if(i%3===1)t.link(arc1(r-41/seats-.02),y+.175,arc1(r-41/seats-.02),y+.263,pearl,0,true,false)
    for(const k of [0,previous.length-1]){
      const a=previous[k],b=next[k]
      const edge=k===0?[a,b]:[b,a]
      m.link(edge,165,edge,y+.274,cladding,0,true,false)
    }
    if(i%5!==4){
      for(const sign of [-1,1]){
        for(const center of [.063,.2]){
          const rail=arc(-339,r-.69,.048,sign*center,5)
          const front=arc(-339,r-1.15,.048,sign*center,5)
          f.link(rail,y+.42,front,y+.42,paint(0xb88752,2),0,true,false)
          f.link(front,y+.42,front,y+.269,paint(0x855839),0,true,false)
        }
      }
    }
    previous=next
  }
  const deck=stage+seats*.274
  m.link(arc1(248),deck,previous,deck,paving,0,true,false)
  m.link(arc1(248),167,arc1(248),deck,cladding,0,true,false)
  for(const sign of [-1,1]){
    for(let j=0;j<4;j++){
      const u=sign*(18+j*14.2)
      const x=-339+Math.sqrt(245*245-u*u)
      t.cylinder(x,deck,z+u,.162,8,7,iron)
      t.cylinder(x,deck+7.75,z+u,.58,.32,8,pearl)
    }
  }
}

function eastCourt(m:Fabric,t:Fabric,f:Fabric){
  const s=(r:number)=>arc(60,r,.74,Math.PI,42)
  const h=.438
  let previous=s(131)
  for(let i=0;i<steps;i++){
    const y=top-(steps-i-1)*h,r=131-2.8*(i+1)
    const next=s(r)
    m.link(previous,y-(i===0?5:h),previous,y,cladding,0,true,false)
    m.link(previous,y,next,y,paving,0,true,false)
    if(i%4===0){
      const under=s(r+2.83)
      t.link(under,y-.18,under,y-.08,amber,0,true,false)
      t.link(under,y+.012,s(r+2.47),y+.012,dark,0,true,false)
    }
    for(const side of [-1,1]){
      const end=side===1?42:0
      const a=next[end],b=previous[end]
      const p=side===1?[b,a]:[a,b]
      m.link(p,y-9,p,y,edge,0,true,false)
    }
    // Fine intermediate stair flights at each main aisle.
    for(const a of [-.59,-.305,0,.305,.59]){
      const angle=Math.PI+a
      const path=(k:number)=>arc(60,k,1.47/r,angle,1)
      for(let j=1;j<=2;j++){
        const p=path(r+2.81+.48*j)
        f.link(p,y-h*(j+1)/3,p,y-h*j/3,edge,0,true,false)
        f.link(p,y-h*j/3,path(r+2.81+.48*(j-1)),y-h*j/3,paving,0,true,false)
      }
    }
    previous=next
  }
  m.cylinder(60,top-5,z,31.2,5.06,56,cladding,paving)
  m.cylinder(60,top+.05,z,26,.42,56,slate,[8,0x227876,2,0])
  m.ring(60,top+.27,z,26.5,.66,.38,56,ivory)
  t.ring(60,top+.65,z,26.36,.27,.027,56,pearl)
  for(let j=0;j<3;j++)m.cylinder(60,top+.48+j*.33,z,6-j*1.32,.335,32,j===2?slate:ivory)
  m.rod([60,top,z],[60,top+64,z],.924,silver,12,.295)
  m.flag(60,top+54,z,18.8)
  t.dome(60,top+64,z,.32,.46,brass,10)
  for(let j=0;j<18;j++){
    const a=j*TAU/18
    const x=60+Math.cos(a)*19,u=z+Math.sin(a)*19
    t.cylinder(x,top+.36,u,.41,.24,8,j%2?amber:pearl)
  }
}

function flowerBeds(terrain:Relief){
  const beds=[]
  for(const sign of [-1,1]){
    const g=(u:number,v:number):XZ=>[8+.93*u+.4*v,z+sign*(76-.43*u+.93*v)]
    const sample=(u:number,v:number):Vec=>{
      const [x,b]=g(u,v)
      return [x,terrain.at(x,b)+.23,b]
    }
    for(let i=-3;i<4;i++){
      const v=i*10.67
      for(let j=0;j<18;j++){
        const start=(v<0?32:0)+j*5.82
        const [cx,cz]=g(start+2.91,v)
        if(Math.hypot(cx-60,cz-z)<37||Math.abs(cz-z)<29||cx>121)continue
        const base=sample(start,v)
        const y=base[1]
        const next=sample(start+5.82,v)
        const left=sample(start, v-4.21),right=sample(start,v+4.21)
        const corners=[g(start,v-4.21),g(start+5.84,v-4.21),g(start+5.84,v+4.21),g(start,v+4.21)]
        if(sign<0)corners.reverse()
        const height=Math.max(y,left[1],right[1],next[1])+.53
        const a=sample(start,v-4.21),b=sample(start+5.82,v-4.21)
        const c=sample(start,v-6.47),d=sample(start+5.82,v-6.47)
        const aisle=[a,b,d,c].map(([x,,z]):XZ=>[x,z])
        beds.push({sign,i,j,v,g,start,height,corners,y,a,b,c,d,aisle})
      }
    }
  }
  return beds
}

function walkStrips(){
  const strips:{outline:XZ[],finish:Surface,lift:number,holes:XZ[][]}[]=[]
  const lamps:XZ[]=[]
  const granite=tile(0xaa9983,1.13)
  strips.push({outline:path(arc(-339,258,.315,0,18),19.2),finish:granite,lift:.114,holes:[]})
  for(const side of [-1,1]){
    const pts=shore([[-135,102],[-102,75],[-70,70],[-30,95],[-21,119],[-54,144],[-102,133]].map(([x,b]):XZ=>[x,z+side*b]),3)
    const inside=pts.map(([x,b]):XZ=>[-81+(x+81)*.90,z+side*109+(b-z-side*109)*.87])
    strips.push({outline:pts,finish:paving,lift:.106,holes:[inside]})
    for(const route of [
      [[-124,56],[-93,59],[-57,70],[-10,96],[36,118],[90,134]],
      [[-141,79],[-118,124],[-98,137],[-78,150]],
      [[-148,79],[-115,64],[-83,45],[-64,32]],
    ]){
      strips.push({outline:path(route.map(([x,v])=>[x,z+v*side]),4.8),finish:granite,lift:.153,holes:[]})
    }
    for(let j=0;j<pts.length;j+=3)lamps.push(pts[j])
  }
  return {strips,lamps}
}

function borders(m:Fabric,t:Fabric,f:Fabric,terrain:Relief){
  // Paired walks flank the upper stairs. Bands of flowers are cut into
  // short level beds retained by stone and lit from under the coping.
  const flowers:Surface[]=[0xb0432b,0xecab39,0xbe395a,0x526325].map(rgb=>[4,rgb,1,0])
  for(const {sign,i,j,v,g,start,height,corners,y,a,b,c,d} of flowerBeds(terrain)){
    m.prism(corners,height-4,4,stone(0x696553,.22),j%6===1||i%3!==1?garden:flowers[(i+5+Math.floor(j/5))%4])
    if(sign===1)m.quad(c,a,b,d,paving)
    else m.quad(a,c,d,b,paving)
    if(j%4===1){
      t.rod(a,[a[0],y+1.2,a[2]],.139,iron)
      t.cylinder(a[0],y+1.15,a[2],.19,.28,6,pearl)
    }
    for(let k=0;k<3;k++){
      const [x,u]=g(start+3.4,v+2.4*(k-1))
      f.dome(x,height,u,1.08,.31+random(j*47+i)*.45,k===1||j%3?garden:flowers[Math.abs(i+j+k)%4],6,2)
    }
  }
  const lawn=grass(0x526130)
  // Let the two great lawns roll down the slope to the riverfront.
  // Clip paths against the same triangles used by the flight controller.
  drape(t,terrain,shore([[-170,-5085],[-99,-5120],[35,-5113],[102,-5025],[138,-4901],
    [99,-4793],[-12,-4772],[-96,-4776],[-164,-4791],[-200,-4831],[-161,-4931],[-206,-5030]]),lawn,.035)
  const {strips,lamps}=walkStrips()
  for(const item of strips)drape(t,terrain,item.outline,item.finish,item.lift,item.holes)
  for(const [x,b] of lamps){
    const y=terrain.at(x,b)
    t.cylinder(x,y,b,.114,5.27,5,iron)
    t.cylinder(x,y+5.1,b,.42,.34,7,pearl)
  }
  const soil=grass(0x54422a)
  for(const [x,y,b,r] of plantingPlan(terrain).pots){
    // Raised coping keeps a level soil pocket on the sloping granite walk.
    t.cylinder(x,y-.69,b,r,.673,10,edge,soil)
    t.ring(x,y-.049,b,r+.036,.121,.116,10,stone(0x968775),paving)
    for(let k=0;k<3;k++){
      const seed=Math.round(192*x+719*b)+k*31
      const a=k*TAU/3+random(seed)*.57
      const px=x+.67*r*Math.cos(a),pz=b+.67*r*Math.sin(a)
      rosette(f,px,y-.026,pz,.16+.124*random(seed+7),.21+.13*random(seed+37),7,.53)
    }
  }
}

function pavilions(m:Fabric,t:Fabric){
  for(const side of [-1,1]){
    const x=-149,u=z+side*92
    const b=new Fabric(),c=new Fabric()
    const loop=rounded(0,0,32,19,5,4)
    b.prism(loop,164,6.65,cladding,paving)
    b.prism(rounded(0,0,25,14,4.2),170.65,5.65,pane(0x23454a,5.42),garden)
    b.prism(loop,176.13,.69,ivory,garden,true)
    for(const [x0,z0] of loop)c.cylinder(x0,170.5,z0,.147,5.69,6,metal(0x785135))
    c.edging(loop,176.25,.16,.18,amber)
    c.sign(0,174,7.14,7,1.8,screen(59))
    m.copy(b,x,0,u,side*.53+(side>0?Math.PI:0))
    t.copy(c,x,0,u,side*.53+(side>0?Math.PI:0))
  }
}

export const friendship=(terrain:Relief):Draft=>(m,t,f)=>{
  lake(m,t,f)
  amphitheatre(m,t,f)
  eastCourt(m,t,f)
  borders(m,t,f,terrain)
  pavilions(m,t)
}

export const parkPaths=[
  ...[53.4,92.6,119.4].map(r=>arc(60,r,.63,Math.PI,28)),
  ...[.34,-.4,.02].map(a=>[39,126].map(r=>[60-Math.cos(a)*r,z+Math.sin(a)*r])),
  ...[203.73,212.6,227.,239.36].map(r=>arc(-339,r,.245,0,18)),
]

type PlantingPlan={trees:Float32Array,pots:[number,number,number,number][]}
const plans=new WeakMap<Relief,PlantingPlan>()

// Place trees on the terraces and flower beds that are actually drawn.
// A root on a walkway gets a dedicated bed with a raised stone edge.
function plantingPlan(terrain:Relief):PlantingPlan{
  const cached=plans.get(terrain)
  if(cached)return cached
  const trees:number[]=[],pots:[number,number,number,number][]=[]
  const beds=flowerBeds(terrain)
  const {strips,lamps}=walkStrips()
  const plant=(x:number,b:number,h:number,k:number,terrace?:number)=>{
    const v=b-z,side=Math.sign(v),c=Math.cos(.53),s=side*Math.sin(.53)
    const u=c*(x+149)+s*(v-side*92),w=c*(v-side*92)-s*(x+149)
    const edge=Math.hypot(Math.max(0,Math.abs(u)-16),Math.max(0,Math.abs(w)-9.5))
    const clearance=.56*h-edge
    if(clearance>0){
      x+=clearance*c
      b+=clearance*s
    }
    for(let i=0;i<trees.length;i+=4)if((trees[i]-x)**2+(trees[i+2]-b)**2<2.19**2)return
    if(lamps.some(([a,d])=>(x-a)**2+(b-d)**2<1.28**2))return
    let y=terrace??terrain.at(x,b)
    if(beds.some(item=>inside(x,b,item.aisle)))return
    const bed=beds.find(item=>inside(x,b,item.corners))
    if(bed)y=Math.max(y,bed.height-.033)
    else if(terrace!==undefined||strips.some(p=>inside(x,b,p.outline)&&!p.holes.some(hole=>inside(x,b,hole)))){
      const r=k===3?.728:Math.min(1.056,.63+.024*h)
      if(terrace!==undefined)y+=.27
      else{
        for(let j=0;j<8;j++)y=Math.max(y,terrain.at(x+Math.cos(j*TAU/8)*r,b+Math.sin(j*TAU/8)*r))
        y+=.324
      }
      pots.push([x,y,b,r])
    }
    trees.push(x,y,b,Math.round(h*2)*4+k)
  }
  for(const s of [-1,1]){
    for(let j=0;j<12;j++){
      const u=j*8.1+1
      plant(-136+.84*u,z+s*(104+.45*u),6+random(j+21)*3.2,1)
      plant(-133+.84*u,z+s*(119+.45*u),12+random(j+66)*3.2,0)
      const [x,p]=arc(60,129.57,.624,Math.PI,11)[j]
      if(s>0)plant(x,2*z-p,6+random(j+5)*1.8,2,top-(steps-1)*.438)
    }
    for(const x of [-180,-197,-215])for(let i=0;i<4;i++){
      plant(x+random(i-x)*4,z+s*(104+i*6.6),4+random(i*7-x)*5,1)
    }
    for(let j=0;j<17;j++){
      const r=33.8+4.72*j
      plant(60-r*.71,z+s*(r*.78+4),3.1+random(j+854)*3,3)
    }
    for(let j=0;j<29;j++){
      const u=j*.2166
      const x=-83+Math.cos(u)*52
      const v=109+Math.sin(u)*38
      if(j%5===1)plant(x,z+s*v,6+random(j+90)*5,1)
      if(j%2)plant(x+2,z+s*(v+2),3+random(j+53)*2.7,2)
    }
    for(let j=0;j<13;j++){
      const u=s*(16+j*4.1)
      plant(-339+Math.sqrt(260**2-u**2),z+u,3.6+random(j+301)*2.6,3)
    }
  }
  for(let i=0;i<15;i++){
    const a=i*.22-1.54
    plant(60+36*Math.cos(a),z+36*Math.sin(a),9+random(i+876)*5,0)
  }
  const layout={trees:new Float32Array(trees),pots}
  plans.set(terrain,layout)
  return layout
}
export function parkTrees(terrain:Relief){
  return plantingPlan(terrain).trees
}

