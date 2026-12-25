import {Fabric,type XZ,type Surface,paint,metal,grass,silver,ivory,iron} from './fabric.ts'

const white=paint(0xeee6c9),verdigris=metal(0x24524e,.32)
export type Sport='football'|'basketball'|'tennis'

/** Metres. The long axis is Z. The surface, paint, and equipment use
 * successive detail levels shared by both central training complexes. */
export function court(m:Fabric,t:Fabric,f:Fabric,type:Sport,x:number,z:number,w:number,d:number,span:number,depth:number){
  const stage=(x:number,z:number,w:number,d:number,s:Surface,y=.16)=>{
    m.quad([x-w*.5,y,z-d*.5],[x-w*.5,y,z+d*.5],[x+w*.5,y,z+d*.5],[x+w*.5,y,z-d*.5],s,w,d)
  }
  function chalk(x:number,z:number,w:number,d:number,y=.21,s:Surface=white){
    t.quad([x-w*.5,y,z-d*.5],[x-w*.5,y,z+d*.5],[x+w*.5,y,z+d*.5],[x+w*.5,y,z-d*.5],s,w,d)
  }
  const arc=(x:number,z:number,r:number,a:number,b:number)=>{
    const p:XZ[]=[],q:XZ[]=[]
    for(let j=0;j<=22;j++){
      const t=a+(b-a)*j/22,c=Math.cos(t),s=Math.sin(t)
      p.push([x+c*r,z+s*r]);q.push([x+c*(r-.124),z+s*(r-.124)])
    }
    t.link(p,.213,q,.213,white,0,false,false)
  }
  const blue=paint(0x396996),coral=paint(0x994630),red=paint(0xb7613f)
  const h=d/2,b=w/2,football=type==='football',basket=type==='basketball'
  stage(x,z,span,depth,football?paint(0x3a6241):basket?blue:paint(0x4b846a),.12)
  stage(x,z,w,d,football?grass(0x4c803d):basket?red:paint(0x295c83))
  for(const side of [-1,1]){
    chalk(x+side*b,z,.12,d)
    chalk(x,z+side*h,w,.12)
    if(football||basket){
      const bx=basket?2.46:5.43,bz=basket?5.84:5.97
      if(basket)stage(x,z+side*(h-bz/2),bx*2,bz,coral,.19)
      for(const s of [-1,1])chalk(x+s*bx,z+side*(h-bz/2),.127,bz)
      chalk(x,z+side*(h-bz),bx*2,.126)
      if(basket){
        const line=z+side*(h-bz)
        arc(x,line,1.83,0,Math.PI*2)
        const center=z+side*(h-1.59)
        arc(x,center,6.72,side>0?Math.PI:0,side>0?2*Math.PI:Math.PI)
        const support=z+side*(h+1.41)
        t.box(x,.126,support,.27,3.69,.26,verdigris)
        t.rod([x,3,support],[x,3.63,center+side*.32],.26,silver)
        t.box(x,2.97,center+side*.31,1.87,1.22,.073,ivory)
        f.ring(x,3.22,center,.241,.033,.065,10,paint(0xde4818))
      }else{
        t.rod([x-1.6,2.26,z+side*h],[x+1.6,2.26,z+side*h],.142,ivory)
        for(const sign of [-1,1]){
          const u=x+sign*1.57,v=z+side*h
          t.box(u,.19,v,.119,2,.119,ivory)
          t.rod([u,2.218,v],[u,.22,v+side*1.3],.076,white)
        }
      }
    }else{
      chalk(x+side*4.12,z,.093,d)
      chalk(x,z+side*6.4,8.22,.091)
      chalk(x,z+side*3.2,.09,6.4)
      t.box(x+side*6.25,.1,z,.093,1.21,.093,verdigris)
      for(let i=0;i<4;i++)f.box(x,.39+i*.19,z,12.55,.045,.025,iron)
    }
  }
  if(football||basket){
    chalk(x,z,w,.112)
    arc(x,z,football?3:1.83,0,Math.PI*2)
  }else t.box(x,1.23,z,12.55,.104,.07,white)
}
