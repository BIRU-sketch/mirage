import {Geometry,type Vec} from '../mesh.ts'
import {plus,cross,unit,TAU} from './fabric.ts'
import {random} from '../movement.ts'

// One metre high prototypes. The same branch junctions, pad centres and
// trunk profile are used at both resolutions. Only the tessellation and
// the number of terminal sprays change.
export const TreeKind={Gum:0,Fig:1,Jacaranda:2,Palm:3} as const
export type TreeKind=(typeof TreeKind)[keyof typeof TreeKind]

type Joint=[Vec,number]
const up:Vec=[0,1,0]
const point=(a:number,r:number,h:number):Vec=>[r*Math.cos(a),h,r*Math.sin(a)]
const blend=(a:Vec,b:Vec,t:number)=>plus(a,plus(b,a,-1),t)
const delta=(a:Vec,b:Vec)=>plus(b,a,-1)

function strip(m:Geometry,a:number,b:number,n:number){
  for(let i=0;i<n;i++){
    m.indices.push(a+i,a+i+1,b+i+1,b+i+1,b+i,a+i)
  }
}

/** Tapered, bark-wrapped stem. Transport the first ring normal along
 * the spine to keep the grain continuous when the branch turns. */
function stem(m:Geometry,joints:Joint[],sides:number,seed:number,relief=.09){
  const axes=unit(delta(joints[0][0],joints[1][0]))
  let tangent=unit(cross(Math.abs(axes[1])<.88?up:[0,0,1],axes))
  const circumference=joints[0][1]*TAU
  let t=0,last=-1
  for(let j=0;j<joints.length;j++){
    const [center,radius]=joints[j]
    const p=joints[Math.max(0,j-1)][0],q=joints[Math.min(j+1,joints.length-1)][0]
    const axis=unit(delta(p,q))
    const lateral=unit(cross(axis,tangent))
    tangent=cross(lateral,axis)
    const ring=m.data.length/12
    t+=Math.hypot(...delta(p,center))/Math.max(.049,circumference*.89)
    const occ=.61+.23*Math.min(1,center[1]*13)+Math.min(.16,radius*8)
    for(let i=0;i<=sides;i++){
      const u=i/sides,k=i%sides
      const angle=TAU*u
      const n=plus(plus([0,0,0],tangent,Math.cos(angle)),lateral,Math.sin(angle))
      const swell=1+relief*(random(seed+k*5)-.5)*(1+Math.max(0,.061-center[1])*24)
      const pos=plus(center,n,radius*swell)
      m.push(pos,n,u,t,[0,0,seed*.137,occ])
    }
    if(last>=0)strip(m,last,ring,sides)
    last=ring
  }
}

/** A branching twig on a folded sheet. Bending the highlights away
 * from the base of its cluster hides the seam between adjacent twigs. */
function spray(m:Geometry,kind:TreeKind,base:Vec,aim:Vec,length:number,width:number,twist:number,
  index:number,sky:number,fine:boolean){
  const d=unit(aim)
  const e=unit(cross(d,Math.abs(d[1])>.91?[1,0,0]:up))
  const r=plus(plus([0,0,0],e,Math.cos(twist)),cross(d,e),Math.sin(twist))
  const front=cross(r,d)
  const cols=fine?2:1
  const start=m.data.length/12
  const tint=.83+random(index+76)*.33
  const hand=random(index+196)>.5?1:-1
  const response=length*(.53+.39*random(index*31))
  for(let j=0;j<2;j++)for(let i=0;i<=cols;i++){
    const offset=i/cols-.5
    let p=plus(plus(base,d,length*j),r,offset*width)
    if(fine)p=plus(p,front,Math.abs(offset)*width*(.13+.12*j))
    const n=unit(plus(plus(plus(d,up,.41),r,offset*1.61),front,.21*(2*j-1)))
    m.push(p,n,.5+offset*hand,1-j,[1+kind,response*j,index*.171,
      sky*tint*(.78+.27*j)])
  }
  strip(m,start,start+cols+1,cols)
}

function roots(m:Geometry,p:Vec,r:number,kind:TreeKind){
  const count=kind===TreeKind.Fig?8:5
  for(let i=0;i<count;i++){
    const a=TAU*(i+.27*random(i+872))/count
    const reach=1.63+random(25+i)*1.86
    stem(m,[
      [plus(p,point(a,.58*r,r*2.88)),.39*r],
      [plus(p,point(a,1.04*r,r*.33)),.53*r],
      [plus(p,point(a+.22,reach*r,-r*.19)),.27*r],
      [plus(p,point(a+.27,(reach+.9)*r,-r*.64)),.11*r],
    ],5,i+440,.25)
  }
}

function palm(m:Geometry,fine:boolean){
  const hub:Vec=[.032,.747,-.006]
  stem(m,[
    [[0,-.086,0],.027],[[0,.006,0],.024],[[.002,.048,0],.0195],
    [[.005,.277,0],.018],[[.018,.467,-.004],.016],[[.029,.644,-.007],.0176],
    [[.03,.714,-.006],.029],[hub,.037],[[.032,.77,0],.026],
  ],fine?13:6,821,.054)
  const count=fine?32:20
  const steps=fine?7:4
  for(let k=0;k<count;k++){
    const a=k*2.39996
    const age=(k+.42)/count,seed=random(k+241)
    const length=.234+age*.117+.037*seed
    const yaw=.12*(seed-.5)
    const width=length*(.407-.077*age)
    const row=fine?2:1
    let center=plus(hub,point(a,.008,.015-age*.039))
    let previous=-1
    for(let j=0;j<=steps;j++){
      const u=j/steps
      const theta=.11+age*1.16+u*(.75+age*1.021)
      const d=point(a+yaw*u,Math.sin(theta),Math.cos(theta))
      if(j)center=plus(center,d,length/steps)
      const w=point(a+Math.PI*.5,.96,(seed-.5)*.4)
      const top=unit(cross(w,d))
      const start=m.data.length/12
      for(let i=0;i<=row;i++){
        const edge=i/row-.5
        let p=plus(center,w,width*edge)
        if(fine)p=plus(p,top,width*Math.abs(edge)*.28)
        const n=unit(plus(plus(top,w,edge*.89),up,.5))
        m.push(p,n,.5+edge,1-u,[4,u*u*.14,a,(.69+.32*u)*(1.17-.42*age)])
      }
      if(j)strip(m,previous,start,row)
      previous=start
    }
    if(fine&&age>.8){
      const stub=plus(hub,point(a,.025,-.02))
      stem(m,[[stub,.006],[plus(stub,point(a,.039,.01)),.004],[plus(stub,point(a,.05,-.024)),.0016]],5,k+418)
    }
  }
}

function broadleaf(m:Geometry,kind:TreeKind,fine:boolean){
  const gum=kind===TreeKind.Gum,fig=kind===TreeKind.Fig
  const r=gum?.016:fig?.027:.021
  const spread=gum?.212:fig?.407:.365
  const rise=gum?.44:.367
  const axis=(u:number):Vec=>[
    .042*Math.sin(u*7.48)*u+(gum?.005:fig?.014:-.075)*Math.sin(u*9.7)*Math.min(1,u*3),
    u,.019*Math.sin(u*8.05)*u,
  ]
  const root=axis(0)
  const joints:Joint[]=[
    [[0,-.079,0],r*1.43],[root,r*1.34],[axis(.057),r*1.034],[axis(.151),r*.921],
    [axis(.263),r*.846],[axis(.35),r*.753],[axis(.439),r*.581],
    [axis(.56),r*.471],[axis(.661),r*.335],[axis(.728),r*.195],[axis(.823),r*.092],
  ]
  stem(m,joints,fine?12:5,6)
  if(fine)roots(m,root,r,kind)
  const count=gum?13:fig?17:14
  const leaf=gum?.119:fig?.129:.143
  for(let j=0;j<count;j++){
    // Lower forks first, then shorter leaders at the top of the crown.
    const seed=(kind+1)*923+j*397
    const tier=(j+random(seed)*.84)/count
    const a=j*2.39996+random(seed+17)*.38
    const amplitude=spread*(.832+.24*random(seed+23))*Math.pow(1-tier**2,.72)
    const y=.89-rise*(1-tier)+.065*(random(seed+45)-.55)
    const hub=plus(point(a,amplitude,y),axis(.34),.1)
    const index=Math.min(9,4+Math.floor(tier*5)+(gum?1:0))
    const [start,thickness]=joints[index]
    const knee=plus(blend(start,hub,.38),point(a-1.54,amplitude*.13,.055*(random(seed+8)-.69)))
    const fork=plus(blend(knee,hub,.43),point(a+1.56,amplitude*.11,.067*(random(seed+4)-.55)))
    const width=thickness*(.494+random(seed+32)*.229)
    const arm:Joint[]=[[start,width],[knee,width*.716],[fork,width*.491],[hub,width*.171]]
    stem(m,arm,fine?6:3,seed+271)
    // Outer pads share an exposed side and a sheltered, darker underside.
    const branches=fine?(gum?6:5):3
    for(let k=0;k<branches;k++){
      const hash=seed+169*k
      const side=k===0?0:k&1?1:-1
      const angle=a+side*(1.07+.51*random(hash+41))
      const out=point(angle,.86,.21+.64*random(hash+13))
      const emerge=k===0?hub:k<=2?fork:k<=4?blend(fork,hub,.56):knee
      const twig=k===0?hub:plus(emerge,out,leaf*(.55+random(hash+37)*.55))
      if(fine&&k){
        const mid=plus(blend(emerge,twig,.44),point(angle+1.57,.019,-.017))
        stem(m,[[emerge,width*.296],[mid,width*.195],[twig,width*.066]],4,hash+77)
      }
      const fans=fine?(gum?4:5):2
      const height=.723+tier*.266+random(hash)*.061
      for(let q=0;q<fans;q++){
        const id=hash+47*q
        const tilt=(1.27+random(id+103)*.24)*(q-(fans-1)*.5)
        const elevation=gum?.21-.94*random(id+111):.817-1.48*random(id+661)
        const direction=point(angle+tilt,.808,elevation)
        const len=leaf*(fine?.755:.983)*(1+random(id+65)*.37)
        const turn=(gum?1.32:.894)+(random(id+5)-.5)*2.906
        const species=kind===TreeKind.Jacaranda&&random(id+111)<.44?TreeKind.Fig:kind
        const scale=gum?.88:1
        const w=len*scale*(fine?1.073:1.456)
        spray(m,species,twig,direction,len,w,turn,id,height,fine)
      }
    }
    if(fine){
      // A few new leaves sprout directly above the fork.
      spray(m,kind,knee,point(a+.6,.69,.94),leaf*.84,leaf*.78,a,seed+211,.79,true)
    }
  }
}

export function specimen(kind:TreeKind,fine:boolean){
  const m=new Geometry()
  if(kind===TreeKind.Palm)palm(m,fine)
  else broadleaf(m,kind,fine)
  return m.packet()
}
