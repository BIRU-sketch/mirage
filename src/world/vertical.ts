import {rounded,circle,TAU,type XZ} from './design/fabric.ts'

/** Shared sections for the shell and the occupied decks. The curtain
 * wall between any two survey rings is a ruled surface. Sample it
 * linearly rather than estimating from the analytical curve again. */
export function interpolate(points:XZ[],next:XZ[],t:number):XZ[]{
  return points.map(([x,z],i)=>[x+(next[i][0]-x)*t,z+(next[i][1]-z)*t])
}
export function section(t:number,n:number,at:(f:number)=>XZ[]){
  const k=Math.min(n-1,Math.max(0,Math.floor(t*n)))
  return interpolate(at(k/n),at((k+1)/n),Math.min(1,Math.max(0,t*n-k)))
}
export function petal(fraction:number,a:number,offset=0):XZ{
  const twist=.69*fraction
  const lobes=.85+.125*Math.cos(3*a+fraction*.95)+.022*Math.cos(6*a)
  const width=1.12-.455*fraction+.085*Math.cos(fraction*8.4)
  const r=width*34.2*lobes+offset
  return [r*Math.cos(a+twist)+7.2*fraction,r*Math.sin(a+twist)]
}
export const flower=(t:number,offset=0)=>Array.from({length:30},(_,i)=>petal(t,TAU*i/30,offset))
export const twist=(east:boolean,t:number,extra=0)=>{
  const dir=east?-1:1,a=dir*(.22-t*1.34),k=(1-.13*t)*(east?.89:1)
  return rounded(dir*(7*Math.sin(t*TAU*.85)+t*4),0,k*57+extra*2,k*34+extra*2,10+extra,3,a)
}
export const taper=(radius:number,s:number)=>Array.from({length:18},(_,i):XZ=>{
  const a=i*TAU/18+.3*s
  const r=radius*(.79+.113*Math.cos(3*a-s*.5))*(1.-.23*s)
  return [r*Math.cos(a),r*Math.sin(a)]
})
export function spindle(radius:number,t:number,extra=0){
  return circle(4*t,0,radius*(.82-.17*t)+extra,radius*(.50+.05*t)+extra,20,t*1.63)
}
export function shoebox(radius:number,i:number,extra=0){
  const x=Math.sin(i*1.51)*radius*.11,z=(i%2?1:-1)*.07*radius
  const w=radius*(1.53-i*.05),d=radius*(.93+.08*Math.sin(i))
  return {x,z,w,d,outline:rounded(x,z,w+2*extra,d+2*extra,3.6+extra*.5,2)}
}

/** The three shafts overlap slightly. Walk around their outside edge
 * only, leaving continuous floor space between the paired wings. */
export function wings(radius:number,i:number,extra=0):XZ[]{
  const center=rounded(0,0,radius*.54+extra*2,radius*1.32+extra*2,2.174+extra,2)
  const r=radius*.27+extra
  const end=(s:number)=>{
    const side=rounded(s*radius*.49,s*2.8,radius*.54+extra*2,radius*.83+extra*2,2.878+extra,2)
    // Clip the inside corners of each wing at the centre face.
    const out:XZ[]=[]
    let last=side[side.length-1]
    for(const p of side){
      if((p[0]*s>r)!==(last[0]*s>r))out.push([r*s,last[1]+(p[1]-last[1])*((r*s-last[0])/(p[0]-last[0]))])
      if(p[0]*s>r)out.push(p)
      last=p
    }
    if(s===1)return out
    const a=out.findIndex(([x])=>x===-r)
    return [...out.slice(a+1),...out.slice(0,a+1)]
  }
  return [...center.slice(0,6),...i<2?end(1):[],...center.slice(6),...i<1?end(-1):[]]
}
