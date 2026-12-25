import {Fabric,type Surface,metal,screen} from '../fabric.ts'
import {grid,seq,blend,gasket,satin,tread,glazing,main,stop,accent,chrome} from './surface.ts'
import type {House} from './glasshouse.ts'
import type {Body} from './coachwork.ts'
import {smooth} from '../../geo.ts'

/** Intermediate meshes share the wheelbase, side cutouts, glazing,
 * colours and roofline of the closest vehicles. Keep the curved outline
 * when it spans several dozen pixels and drop individual handles, seals
 * and wipers. */
export function commuter(m:Fabric,b:Body,g:House){
  const {width,length,radius:r,style,axles,clearance:base,corner,deck,paint=[10,0,0,0]}=b
  const l=length*.5,w=width*.5
  const aperture=r+.049
  const van=style===2,coach=style===3,tall=coach||van
  const stations=[-l,-l+corner*.267,-l+corner,0,l-corner,l-corner*.267,l]
  for(const x of axles){
    for(const t of seq(4,0,Math.PI))stations.push(x+aperture*Math.cos(t))
    stations.push(x+aperture+.035,x-aperture-.035)
  }
  stations.sort((a,b)=>a-b)
  const height=(x:number)=>{
    const f=Math.min(...axles.map(c=>Math.abs(c-x)))
    return f>aperture+.001?base:r-.017+Math.sqrt(Math.max(0,aperture*aperture-f*f))
  }
  const extent=(x:number)=>{
    const t=Math.max(0,Math.abs(x)-l+corner)/corner
    return w-corner*(1-Math.sqrt(Math.max(0,1-t*t)))
  }
  for(const k of [-1,1]){
    grid(m,stations,[0,.712,1],(x,v)=>[x,blend(height(x),deck(x),v),k*(extent(x)-(v===1?.046:v===0?.017:0))],paint,k<0)
    grid(m,[-1,1],[0,.712,1],(z,v)=>[k*l,blend(base,deck(k*l),v),z*(w-corner-(v===1?.046:v===0?.017:0))],paint,k>0)
    for(const x of axles){
      const y=r-.016,n=12
      const circle=seq(n,0,Math.PI*2)
      grid(m,circle,[w-.332,w],(a,z)=>[x+r*Math.cos(a),y+r*Math.sin(a),k*z],tread,k<0,(_,__,[u,v])=>[(u-x)/r,(v-y)/r],true)
      const disk:Surface=[20,0,style,r]
      const idx=m.data.length/12
      m.push([x,y,k*(w-.021)],[0,0,k],0,0,disk)
      for(let i=0;i<n;i++){
        const t=circle[i],a=Math.cos(t),b=Math.sin(t)
        m.push([x+r*a,y+r*b,w*k],[0,0,k],a,b,disk)
        const p=idx+i+1,q=idx+1+(i+1)%n
        m.indices.push(idx,k>0?p:q,k>0?q:p)
      }
    }

    const {pillars,slots,edge,span,frontBow,rearBow}=g
    const frame=g.finish??paint
    const side=(u:number,v:number):[number,number,number]=>{
      const [a,b]=span(v)
      const x=blend(a,b,u)
      return [x,g.y(x,v),k*(edge(v)+Math.sin(u*Math.PI)*(tall?.015:.043))]
    }
    for(let j=0;j<slots.length;j++){
      const slot=slots[j]
      grid(m,[pillars[j],pillars[j+1]],[-.079,.456,1],side,slot===-1?frame:slot===-2?gasket:glazing(slot,k),k<0,
        (u,v)=>[u===pillars[j]?0:1,1-v])
    }
    const end=(t:number,v:number):[number,number,number]=>{
      const x=span(v)[k>0?1:0]
      return [x+k*(k>0?frontBow:rearBow)*(1-t*t),g.y(x,v)+.03*(1-t*t),edge(v)*t]
    }
    grid(m,[-1,-.5,0,.5,1],[-.078,.56,1],end,glazing(k<0?6:0,k),k>0,(t,v)=>[.5-.5*k*t,1-v])
    const bottom=coach?1.29:van?1.217:deck(.044)
    const head=coach?.741:van?.602:bottom-.311
    const tail=coach?.583:van?.581:bottom-.192
    const thick=tall?.187:.087
    const lamp=tall?.368:.391
    for(const front of [1,-1]){
      const y=front>0?head:tail
      const sign=(v:number,z:number,width:number,h:number,s:Surface,push:number)=>{
        const station=(u:number,t:number):[number,number,number]=>{
          const zd=z+width*u
          const a=Math.max(0,(zd-w+corner+.011)/corner)
          const x=l-corner+corner*Math.sqrt(Math.max(0,1-a*a))
          return [(x+push)*front,v+t*h,k*zd]
        }
        grid(m,[0,.55,1],[0,1],station,s,k===front)
      }
      if(front>0||!tall){
        sign(y-.031,0,w-.108,thick+.053,gasket,.014)
        sign(y+.006,w-.527,lamp,thick*.66,front>0?main:stop,.027)
        sign(y+thick*.686,0,w-.118,.029,front>0?main:stop,.039)
      }else sign(y,w-.263,.131,.439,stop,.023)
      sign(base-.026,0,w-.106,.089,gasket,.022)
    }
    if(!coach){
      const f=van?.848:deck(.5)-.098
      m.sign(0,f,k*(w+.024),van?4.506:2.633,.023,van?gasket:chrome,k>0?0:Math.PI)
    }
    m.box(g.span(.12)[1]-.32,bottom+.054,k*(w+.03),.163,tall?.155:.108,.186,frame)
    if(coach)m.sign(-1.65,.554,k*(w+.009),1.678,.34,screen(32),k>0?0:Math.PI)
    if(van)m.sign(.059,.568,k*(w+.009),.706,.228,screen(21),k>0?0:Math.PI)
  }
  grid(m,stations,[-1,0,1],(x,t)=>[x,deck(x)+.052*(1-t*t)*smooth(0,.41,l-Math.abs(x)),(extent(x)-.046)*t],paint,true)
  m.box(0,base-.021,0,length-.338,.132,width-.534,gasket,0,true)
  const [back,nose]=g.span(1)
  const top=g.y(0,1)
  const cap=coach?accent:(g.finish??paint)
  grid(m,[0,.5,1],[-1,-.5,0,.5,1],(u,t)=>{
    const z=t*(g.edge(1)+Math.sin(u*Math.PI)*(tall?.015:.043))
    const x=blend(back,nose,u)
    return [x+(1-t*t)*blend(-g.rearBow,g.frontBow,u),g.y(x,1)+(1-t*t)*(.03+.052*Math.sin(Math.PI*u)),z]
  },cap,true)
  if(style===4)m.box(-.153,1.395,0,1.476,.054,1.312,cap)
  if(tall){
    m.box((back+nose)*.5,top-.05,0,nose-back+.13,coach?.278:.174,width-.047,cap)
    if(van){
      m.box(1.6,2.185,0,.234,.195,.891,metal(0xb88325))
      for(const k of [-1,1])m.box(-.41,2.267,k*.669,3.39,.056,.055,chrome)
    }else{
      m.box(0,3.067,0,11.1,.086,2.34,metal(0xd4d5d2))
      m.box(-.19,3.129,0,7.862,.225,1.716,satin)
      for(const x of [.251,4.826])m.sign(x,.328,1.293,1.216,2.43,gasket)
      m.sign(5.813,2.496,0,1.981,.303,[24,0,0,0],-Math.PI*.5)
    }
  }
  m.sign(l+.012,base+.066,0,1.029,.184,gasket,-Math.PI*.5)
  m.sign(l+.017,base+.102,0,.454,.118,chrome,-Math.PI*.5)
  m.sign(-l-.017,base+.243,0,.454,.118,chrome,Math.PI)
  return m
}
