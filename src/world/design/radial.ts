import {Fabric,type Vec,type XZ,type Surface} from './fabric.ts'

/** Radius and angle measured clockwise on the plan from local +Z
 * toward +X. A local design placed with -angle faces radially outward. */
export const radial=(r:number,a:number):XZ=>[r*Math.sin(a),r*Math.cos(a)]
export const pol=(r:number,a:number,y:number):Vec=>[r*Math.sin(a),y,r*Math.cos(a)]
export function sector(inside:number,outside:number,from:number,to:number,n=Math.ceil(Math.abs(to-from)*23)){
  const p:XZ[]=[]
  for(let j=0;j<=n;j++)p.push(radial(inside,from+(to-from)*j/n))
  for(let j=n;j>=0;j--)p.push(radial(outside,from+(to-from)*j/n))
  return p
}
export function arc(m:Fabric,y:number,h:number,r:number,w:number,a:number,b:number,mat:Surface,n?:number,cap=mat,bottom=false){
  m.prism(sector(r-w*.5,r+w*.5,Math.min(a,b),Math.max(a,b),n),y,h,mat,cap,bottom)
}

/** Normalised exhibit image spans a row of panels on a curved wall. */
export function panorama(m:Fabric,y:number,h:number,r:number,from:number,to:number,mat:Surface,n=16,inward=true){
  const start=inward?to:from,end=inward?from:to
  const p=(t:number,v:number)=>pol(r,start+(end-start)*t,v)
  for(let i=0;i<n;i++){
    const a=i/n,b=(i+1)/n
    m.quad(p(b,y),p(b,y+h),p(a,y+h),p(a,y),mat,-1/n,-1,b,1)
  }
}
