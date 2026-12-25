import {random} from '../movement.ts'
import {Fabric,type Vec,type Surface,type XZ,TAU,paint,metal,slate} from './fabric.ts'

/** Folded blades with a central midrib. Useful for agaves, the split
 * fronds of a fan palm and the rosettes of the flower courts. */
export function rosette(g:Fabric,x:number,y:number,z:number,w:number,h:number,n=27,droop=.42){
  const hues=[0x364720,0x495f2a,0x5f7029,0x425927,0x364927,0x697a3c]
  const seed=Math.abs(Math.round(x*311+z*173))
  for(let j=0;j<n;j++){
    const a=j*2.39996+seed*.012,k=(j+1)/n,v=.92+random(seed+j)*.14
    const c=Math.cos(a),s=Math.sin(a),r=w*v*(1-.79*k*k),up=h*v*(.44+.56*k)
    const edge=paint(hues[(j+1)%hues.length])
    const leaf=paint(hues[j%hues.length])
    const at=(t:number,b=0,d=0):Vec=>[x+r*t*c-s*b,y+up*(t-droop*t*t*(1-k*.65))-d,z+r*t*s+c*b]
    const root=at(0),mid=at(.54),tip=at(1)
    const width=w*(.058+.066*random(seed+j*11))
    for(const side of [-1,1]){
      const p=at(.52,side*width,.032*h)
      const triangle=(a:Vec,b:Vec,c:Vec,s:Surface)=>{
        g.triangle(a,b,c,s);g.triangle(c,b,a,s)
      }
      const s=side===1?edge:leaf
      triangle(root,p,mid,s)
      triangle(mid,p,tip,s)
    }
  }
}
/** A date palm's crown grows at approximately three quarters of the
 * total height. The artist specifies the height to the first frond. */
export function palm(m:Fabric,x:number,y:number,z:number,h:number){
  m.tree(x,y,z,h/.747,3)
}
export function planter(g:Fabric,x:number,y:number,z:number,r:number,s:Surface=metal(0x1b554b,.18)){
  const profile:XZ[]=[[.54,0],[.69,.08],[.94,1.04],[1,1.13],[.99,1.24],[.84,1.24],[.86,1.10]]
  g.lathe(x,z,profile.map(([a,b])=>[a*r,y+b*r]),10,s)
  g.cylinder(x,y+1.07*r,z,.89*r,.052*r,10,slate)
  rosette(g,x,y+1.11*r,z,r*1.71,r*3.15,17)
}


/** Clipped ornamental box hedges. The upper edge follows the ground
 * with small variations across the hand-cut leaves. */
export function hedge(g:Fabric,from:Vec,to:Vec,width:number,height:number,seed:number,hue=0x526524){
  const [x,y,z]=from,dx=to[0]-x,dz=to[2]-z,dy=to[1]-y
  const length=Math.hypot(dx,dz)
  if(length<.01)return
  const n=Math.ceil(length/.857)
  const c=dx/length,s=dz/length
  const row=(j:number)=>{
    const p=j/n,a=x+dx*p,b=z+dz*p,h=y+dy*p
    const w=width*(.45+.06*random(seed+j))
    const k=height*(.93+.1*random(seed+j*29))
    const ring:Vec[]=[]
    for(const [u,v] of [[-w,-.19],[-w,.81*k],[-w*.72,k],[w*.71,k],[w,.85*k],[w,-.19]]){
      ring.push([a-s*u,h+v,b+c*u])
    }
    return ring
  }
  let prev=row(0)
  const surface:Surface=[4,hue,1,0]
  for(let j=1;j<=n;j++){
    const curr=row(j)
    for(let k=0;k<5;k++)g.quad(prev[k],prev[k+1],curr[k+1],curr[k],surface)
    prev=curr
  }
  for(let end=0;end<=1;end++){
    const p=end?prev:row(0).reverse()
    for(let i=1;i<5;i++)g.triangle(p[0],p[i],p[i+1],surface)
  }
}
