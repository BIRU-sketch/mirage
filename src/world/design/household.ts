import {Form,point,type opening} from '../yards.ts'
import type {Footing} from './homes.ts'
import {random} from '../movement.ts'
import {iron,metal,stone,paint,type Surface} from './fabric.ts'
import {rosette} from './planting.ts'

const fabrics=[0xf4dfc4,0xa83a31,0x98b4cb,0xf5ecce,0x586ea8,0xb33958,0x247482,0xf1d593,0x3e4a58,0xeee7d4,0xec7947,0x759489]
const oxide=metal(0x706052,.076),clay=stone(0xaa5e44),soil=stone(0x493728)
const barrels=[metal(0x25566a,.15),metal(0x285046,.13),metal(0x79736a,.21),metal(0x423e3b,.17)]
const shades=[paint(0x384531),paint(0x50682f),paint(0x4b5027),paint(0x853246),paint(0xea806e)]
const cloth=(k:number,t:number):Surface=>[15,fabrics[k%fabrics.length],20+k%4,t]
function laundry(g:Footing,u:number,v:number,w:number){
  const {m,q}=g
  const rise=1.93+random(q.seed+199)*.25
  const x=u-.5*w,z=u+.5*w
  const lo=g.ground(x,v),hi=g.ground(z,v)
  const y=(t:number)=>lo+(hi-lo)*t+rise-.6*t*(1-t)
  const p=(t:number,d=0)=>g.at(x+w*t,y(t)-d,v)
  const count=Math.min(7,Math.floor(w/.615))
  for(const edge of [x,z]){
    const h=g.ground(edge,v)
    g.box(edge,h-.161,v,.051,rise+.248,.046,oxide)
  }
  for(let i=0;i<count;i++){
    const seed=q.seed+911*i
    const a=(i+.073)/count,b=(i+.614+.389*random(seed+37))/count
    const span=.45+.64*random(seed+552)
    const c=cloth(seed,random(seed+41))
    // Both sides of a hanging panel traverse the same material phase.
    m.quad(p(b,span),p(b),p(a),p(a,span),c,-1,1,1)
    m.quad(p(a,span),p(a),p(b),p(b,span),c)
  }
  for(let i=0;i<4;i++)m.rod(p(.25*i),p(.25*(i+1)),.011,iron,3)
}
function pot(g:Footing,u:number,v:number,r:number,spiral:boolean){
  const {m,q}=g,seed=q.seed,[x,z]=point(q,u,v)
  const y=g.ground(u,v)
  m.cylinder(x,y-.18,z,r,.186+r*1.25,6,seed%4?clay:oxide,soil)
  const top=y+r*1.24
  if(spiral){
    rosette(m,x,top,z,r*1.77,r*3.35,8,.49)
  }else{
    const rise=1.03+random(seed)*1.03
    const k=rise*.41
    for(let i=0;i<3;i++){
      const w=r*(1.396-i*.245)
      const angle=q.a+i*1.56
      const C=Math.cos(angle),S=Math.sin(angle)
      const p=[x+w*C,top+i*k,z+w*S] as const,e=[x-w*C,top+i*k,z-w*S] as const
      const t=[x,top+i*k+k*1.46,z] as const
      m.triangle([...p],[...t],[...e],shades[i])
      m.triangle([...e],[...t],[...p],shades[(i+1)%3])
      m.dome(x,top+i*k,z,w,k*1.42,shades[i],5,2,false)
    }
  }
}
function planter(g:Footing,u:number,v:number,length:number){
  const {m,q}=g
  // Low flowering hedge, anchored on the earth side of a gate.
  const count=Math.min(9,Math.floor(length/.52))
  const front=q.depth-.055
  const hue=q.seed%4?3:4
  for(let i=0;i<count;i++){
    const t=u+length*((i+.5)/count-.5)
    const j=q.seed+i*821
    const y=g.ground(t,v)+1.86+.4*random(j+26)
    const [x,z]=point(q,t,v)
    const r=.47+random(j)*.27
    m.dome(x,y-.28,z,r,r*1.15,shades[j%3],5,2,true)
    for(let k=0;k<4;k++){
      const [X,Z]=point(q,t+random(j+k*313)*.49-.21,front+.127)
      const Y=y+.48*random(j+581*k)-.27
      const a=.057+random(j+61*k)*.159
      m.triangle([X-a,Y,Z+.04],[X,Y+a,Z],[X+a,Y-.085,Z-.04],shades[hue])
      m.triangle([X+a,Y-.085,Z-.04],[X,Y+a,Z],[X-a,Y,Z+.04],shades[hue])
    }
    if(i%2===0)m.rod(g.at(t,g.ground(t,v)-.12,v),g.at(t,y-.14,v),.079,oxide,4,.048)
  }
}
function water(g:Footing,u:number,v:number){
  const {m,q}=g,[x,z]=point(q,u,v),h=g.ground(u,v)
  const tank=barrels[q.seed%barrels.length]
  const f=h+.916
  m.cylinder(x,h-.12,z,.328,1.036,8,tank)
  m.cylinder(x,f-.076,z,.343,.062,8,iron)
  m.cylinder(x+.11,f,z,.087,.045,6,oxide)
  if(q.seed%3===1)g.box(u,h+.016,v+.49,.256,.31,.216,paint(0xb99344))
}

export function household(g:Footing,door:number|undefined,gate:ReturnType<typeof opening>|undefined){
  const {q}=g,{seed,width,depth,form}=q
  // Retain an unobstructed interval right through the opening, together
  // with the sweep of both gate leaves and the landing at the house.
  const a=door??0,b=gate?.u??a,size=gate?.size??1.36
  const left=Math.min(a-1.27,b-.5*size-.361)
  const right=Math.max(a+1.27,b+.5*size+.361)
  const side=left+right>0?-1:1
  const edge=side===1?right:-left
  const span=width*.5-edge-.31
  if(span<.69)return
  const outer=side*(width*.5-.712)
  const u=side*(edge+.5*span)
  const tall=form===Form.Rock||form===Form.Terrace
  if(!tall&&depth>2.87&&span>1.47&&seed%4!==2){
    laundry(g,u,depth-.701,Math.min(span-.106,4.827))
    if(span>1.9&&depth>3.5&&seed%3===1)water(g,outer,.68)
  }else if(tall&&seed%5<2&&span>1.78){
    planter(g,u,depth-.46,Math.min(3.67,span))
  }else if(seed%6<2&&!tall&&depth>2.11){
    water(g,u,.754)
  }else if(span>.966){
    pot(g,u,Math.min(1.74,depth*.57),.233+.12*random(seed+8),seed%4!==0)
  }
}
