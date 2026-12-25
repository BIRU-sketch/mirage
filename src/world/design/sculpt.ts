import {Fabric,type Surface,type Vec,plus,cross,unit,TAU} from './fabric.ts'

export type Section=[x:number,y:number,z:number,radius:number,breadth?:number]
const centre=([x,y,z]:Section):Vec=>[x,y,z]
const tangent=(line:Vec[],i:number):Vec=>unit(plus(line[Math.min(i+1,line.length-1)],line[Math.max(0,i-1)],-1))

/** Smooth tapered volume swept along a short spine. The normal frame
 * follows the bend so the cross-section stays perpendicular to the path.
 * Open ends can be buried where two sweeps join. */
export function sweep(m:Fabric,rows:Section[],s:Surface,sides=10){
  const spine=rows.map(centre)
  const rings:Vec[][]=rows.map(([, , ,r,w=r],j)=>{
    const up=tangent(spine,j)
    const a=unit(cross(up,Math.abs(up[2])>.979?[1,0,0]:[0,0,1]))
    const b=cross(a,up)
    return Array.from({length:sides},(_,i)=>{
      const phase=TAU*i/sides
      return plus(plus(spine[j],a,r*Math.cos(phase)),b,w*Math.sin(phase))
    })
  })
  const base=m.data.length/12
  for(let j=0;j<rings.length;j++){
    const ring=rings[j]
    for(let i=0;i<sides;i++){
      const next=(i+1)%sides
      const x=plus(ring[next],ring[(i+sides-1)%sides],-1)
      const y=plus(rings[Math.min(j+1,rings.length-1)][i],rings[Math.max(0,j-1)][i],-1)
      const n=unit(cross(y,x))
      m.push(ring[i],n,i/sides,j/(rings.length-1),s)
      if(j<rings.length-1){
        const a=base+j*sides+i,b=base+j*sides+next
        m.indices.push(a,a+sides,b+sides,a,b+sides,b)
      }
    }
  }
}

export function bead(m:Fabric,x:number,y:number,z:number,w:number,h:number,d:number,s:Surface,n=10){
  const line:Section[]=[]
  const count=Math.ceil(n*.56)
  for(let j=0;j<=count;j++){
    const a=Math.PI*(j/count-.5)
    const k=Math.max(.001,Math.cos(a))
    line.push([x,y+Math.sin(a)*h,z,w*k,d*k])
  }
  sweep(m,line,s,n)
}

