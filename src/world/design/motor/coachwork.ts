import {Fabric,type Vec,type Surface,unit,cross,plus} from '../fabric.ts'
import {clamp,smooth} from '../../geo.ts'
import {grid,seq,blend,tyre,trim,shell,satin,gasket,groove,chrome} from './surface.ts'

export type Body={
  length:number,width:number,axles:[number,number],radius:number,
  clearance:number,corner:number,deck:(x:number)=>number,
  paint?:Surface,clad?:boolean,style:number
}
export type Side=(x:number,y:number,k:number,offset?:number)=>Vec
export type End=(z:number,y:number,k:number,offset?:number)=>Vec

/** Coachwork is lofted in longitudinal stations. A wheel arch is a
 * hole in the shell, with a folded metal return and a dark inner well.
 * The same construction supports a very short nose on a minibus. */
export function coachwork(m:Fabric,b:Body){
  const {width,length,axles,radius:r,clearance:bottom,corner,deck,paint=shell,style,clad=false}=b
  const l=length*.5,w=width*.5
  const arch=r+(clad?.061:.044),cy=r-.016
  const lip=clad?.054:.021
  const fender=(x:number)=>Math.min(Math.abs(x-axles[0]),Math.abs(x-axles[1]))
  const depth=(x:number)=>{
    const t=Math.max(0,Math.abs(x)-l+corner)/corner
    return w-corner*(1-Math.sqrt(Math.max(0,1-t*t)))
  }
  const side:Side=(x,y,k,offset=0)=>{
    const q=clamp((y-bottom)/(deck(x)-bottom),0,1)
    const flare=(1-smooth(arch*.5,arch+.35,fender(x)))*(.73+.27*Math.sin(q*Math.PI))
    const waist=style>=2&&style!==4?.009:.031
    const shape=waist*(Math.sin(2.26*Math.PI*(q-.713))*.42-.57)
    const bow=.048*(1-smooth(0,.23,q))+.045*smooth(.866,1,q)
    return [x,y,k*(depth(x)+shape-bow+.032*flare+offset)]
  }
  const camber=(u:number,x:number)=>.052*(1-u**4)*smooth(0,.41,l-Math.abs(x))
  const end:End=(z,y,k,offset=0)=>{
    const f=clamp(z/w,-1,1),edge=side(l*k,y,1)[2]
    if(Math.abs(z)<=edge){
      const bow=.028*(1-(z/edge)**2)*Math.sin(Math.PI*(y-bottom)/(deck(k*l)-bottom))
      return [k*(l+bow+offset),y,z]
    }
    const localW=side((l-corner*.97)*k,y,1)[2]
    const a=clamp((Math.abs(z)-edge)/Math.max(.01,localW-edge),0,1)
    const x=l-corner*(1-Math.sqrt(Math.max(.00004,1-a*a)))
    return [k*(x+offset),y,Math.sign(f)*Math.min(localW,Math.abs(z))]
  }
  const xs:number[]=[-l,l]
  for(const k of [-1,1]){
    for(const u of [.981,.883,.697,.409,0]){
      const x=k*(l-corner+corner*u)
      if(fender(x)>arch+lip+.013)xs.push(x)
    }
  }
  for(const center of axles){
    for(const a of seq(10,0,Math.PI))xs.push(center+Math.cos(a)*(arch+lip))
    xs.push(center+arch+lip+.012,center-arch-lip-.012)
  }
  for(const x of seq(6,axles[0],axles[1]))if(fender(x)>arch+lip+.05)xs.push(x)
  xs.sort((a,b)=>a-b)
  const baseline=(x:number)=>{
    const f=fender(x)
    return f>arch+lip+.0001?bottom:cy+Math.sqrt(Math.max(0,(arch+lip)**2-f*f))
  }
  const sides=[-1,1],rows=style===3?[0,.105,.416,.827,.944,1]:[0,.128,.435,.744,.889,1]
  for(const k of sides){
    const first=m.data.length
    grid(m,xs,rows,(x,v)=>side(x,blend(baseline(x),deck(x),v),k),paint,k<0)
    // Evaluate the true surface tangent instead of differencing a short
    // fender column against its full-height neighbour at the wheel well.
    const v=m.data
    for(let j=first;j<v.length;j+=12){
      const x=v[j],y=v[j+1]
      const du=plus(side(x+.008,y,k),side(x-.008,y,k),-1)
      const dv=plus(side(x,y+.008,k),side(x,y-.008,k),-1)
      const n=unit(cross(du,dv))
      for(let i=0;i<3;i++)v[j+3+i]=n[i]*k
    }
    for(const a of axles){
      const angles=seq(10,Math.PI,0)
      const line=(i:number,d:number,offset:number)=>{
        const angle=angles[clamp(i,0,10)],x=a+Math.cos(angle)*(arch+d)
        const y=i<0||i>10?bottom:cy+Math.sin(angle)*(arch+d)
        return side(x,y,k,offset)
      }
      const positions=seq(12,-1,11)
      grid(m,positions,[0,1,2],(i,v)=>line(i,[0,.6*lip,lip][v],[.001,.013,0][v]),clad?satin:paint,k<0)
      grid(m,positions,[0,1],(i,v)=>line(i,0,blend(-.36,.001,v)),gasket,k>0)
      const well=positions.map(i=>line(i,0,-.36))
      const root:Vec=[a,cy,k*(w-.428)]
      for(let j=1;j<well.length;j++)m.triangle(root,well[j-(k>0?0:1)],well[j-(k>0?1:0)],gasket)
      tyre(m,a,k,w+.006,r,style,style===3?30:24)
    }
    const left=axles[0]+arch+lip+.012,right=axles[1]-arch-lip-.012
    for(const [a,b] of [[-l+.04,axles[0]-arch-lip-.012],[left,right],[axles[1]+arch+lip+.012,l-.04]]){
      const strip=seq(5,a,b)
      grid(m,strip,[0,1],(x,v)=>side(x,bottom-.032+v*.105,k,.018-v*.007),clad?satin:groove,k<0)
      if(a===left&&style<2)trim(m,strip.map(x=>side(x,bottom+.062,k,.021)),.013,chrome)
    }
    const edge=seq(8,-1,1)
    grid(m,edge,rows,(u,v)=>{
      const y=blend(bottom,deck(k*l),v)
      return end(u*side(k*l,y,1)[2],y,k)
    },paint,k>0)
  }
  grid(m,xs,[-1,-.94,-.744,-.42,0,.42,.744,.94,1],(x,u)=>{
    const y=deck(x)
    return [x,y+camber(u,x),side(x,y,1)[2]*u]
  },paint,true)
  m.box(0,bottom-.013,0,length-.219,.054,width-.746,gasket,0,true)
  return {side,end}
}
