import {Fabric,type Vec,type Surface,metal,TAU} from '../fabric.ts'
import {seq,blend,grid,trim,shell,groove,chrome,gasket,glazing,main} from './surface.ts'

export type House={
  span:(v:number)=>[number,number],edge:(v:number)=>number,
  y:(x:number,v:number)=>number,frontBow:number,rearBow:number,
  pillars:number[],slots:number[],finish?:Surface,panorama?:boolean,bus?:boolean,van?:boolean,
}

export function greenhouse(m:Fabric,h:House){
  const {finish=shell,edge,y,span,slots,pillars,panorama,bus,van}=h
  if(pillars.length!==slots.length+1)throw new Error('Every window span needs two adjacent pillars')
  const cabinSide=(k:number,u:number,v:number,offset=0):Vec=>{
    const [a,b]=span(v)
    const x=blend(a,b,u)
    const camber=(bus||van?.015:.043)*Math.sin(Math.PI*u)
    return [x,y(x,v),k*(edge(v)+camber+offset)]
  }
  const glass=(k:number,t:number,v:number,offset=0):Vec=>{
    const x=span(v)[k>0?1:0]
    const bow=k>0?h.frontBow:h.rearBow
    const f=1-Math.abs(t)**(bus?5:3)
    return [x+k*(bow*f+offset),y(x,v)+f*(.026+.011*v),t*edge(v)]
  }
  const vertical=[0,.275,.615,.865,1]
  const joins:number[]=[]
  const cap=(u:number,t:number,raise=0):Vec=>{
    const a=glass(-1,t,1),b=glass(1,t,1)
    const x=blend(a[0],b[0],u)
    const flat=cabinSide(1,u,1)
    const crown=.049*(1-t*t)*Math.sin(u*Math.PI)
    return [x,y(flat[0],1)+.037*(1-Math.abs(t)**(bus?5:3))+crown+raise,t*flat[2]]
  }
  for(const k of [-1,1]){
    const face=(u:number,v:number)=>cabinSide(k,u,v)
    for(let j=0;j<slots.length;j++){
      const a=pillars[j],b=pillars[j+1],slot=slots[j]
      const across=seq(slot<0?1:4,a,b)
      if(k>0)joins.push(...across.slice(0,-1))
      const coating=slot===-2?groove:slot===-1?finish:glazing(slot,k)
      const uv=(u:number,v:number):[number,number]=>[(u-a)/(b-a),1-v]
      grid(m,across,vertical,face,coating,k<0,uv)
      grid(m,across,[-.068,0],face,gasket,k<0)
    }
    const cornice=(v:number)=>pillars.map(u=>cabinSide(k,u,v,.004))
    trim(m,cornice(.018),.026,bus?groove:chrome)
    trim(m,cornice(.989),bus?.048:.044,finish,5)
    const win=(t:number,v:number)=>glass(k,t,v)
    const across=[-1,-.962,-.829,-.582,-.27,0,.27,.582,.829,.962,1]
    grid(m,across,[-.073,0,.048],win,gasket,k>0)
    grid(m,across,[.048,.258,.564,.817,.942],win,glazing(k>0?0:6,k),k>0,
      (t,v)=>[.5-.5*k*t,1-v])
    grid(m,across,[.942,.977],win,groove,k>0)
    grid(m,across,[.977,1],win,finish,k>0)
    for(const s of [-1,1]){
      trim(m,vertical.map(v=>glass(k,s*.981,v,.004)),bus?.054:.037,gasket)
      trim(m,vertical.map(v=>glass(k,s,v)),bus?.074:.053,finish,6)
    }
    if(k>0){
      for(const [a,b] of [[-.84,.048],[.039,.916]]){
        trim(m,seq(5,a,b).map(t=>glass(k,t,.093+.067*(t-a),.018)),bus?.043:.023,gasket)
        trim(m,[glass(k,b-.084,.029,.033),glass(k,(a+b)*.5,.132,.034)],bus?.055:.028,groove)
      }
    }
  }
  joins.push(1)
  const ts=[-1,-.962,-.829,-.582,-.27,0,.27,.582,.829,.962,1]
  grid(m,joins,ts,cap,finish,true)
  if(panorama){
    grid(m,seq(10,.12,.893),seq(8,-.816,.816),(u,t)=>cap(u,t,.007),glazing(7),true)
    for(const t of [-.886,.886])trim(m,seq(10,.129,.914).map(u=>cap(u,t,.041)),.047,chrome,5)
    for(const u of [.173,.541,.87])for(const t of [-.886,.886])
      m.rod(cap(u,t,-.013),cap(u,t,.049),.096,groove)
  }
  return {side:cabinSide,glass,cap}
}

export function mirror(m:Fabric,edge:Vec,k:number,finish:Surface=shell,large=1){
  const [x,y]=edge,z=edge[2]+k*.172*large
  m.rod(edge,[x-.118,y+.063,z-k*.023],.048*large,groove,6,.061*large)
  const at=(u:number,v:number):Vec=>{
    const weight=Math.sqrt(Math.max(0,1-u*u))
    return [x-.087+.091*large*u,y+.089+Math.sin(v)*.064*large*weight,
      z+k*.132*large*Math.cos(v)*weight]
  }
  const circle=seq(14,0,TAU)
  grid(m,[-.69,-.242,.43,.818,.973],circle,at,finish,k<0)
  grid(m,[-.792,-.69],circle,at,groove,k<0)
  const glass=metal(0x414e57,.94)
  const mid:Vec=[x-.087-.073*large,y+.089,z]
  for(let j=1;j<circle.length;j++){
    const a=at(-.792,circle[j-1]),b=at(-.792,circle[j])
    m.triangle(mid,k>0?a:b,k>0?b:a,glass)
    const c=at(.973,circle[j-1]),d=at(.973,circle[j])
    m.triangle(at(1,0),k<0?c:d,k<0?d:c,finish)
  }
  trim(m,seq(5,-.34,.67).map(u=>at(u,.117)),.011,main)
}
