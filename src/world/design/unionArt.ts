import {Fabric,metal,paint,TAU,brass,circle,type Surface,type XZ,type Vec} from './fabric.ts'
import {africa} from './registry.ts'
import {dark} from './offices.ts'

const gold=metal(0xe5ad55,.664),polished=metal(0xffda86,.657),tarnish=metal(0x8a5629,.39)
const green=paint(0x0c543b)
export const voice=(slot:number,gain=0):Surface=>[5,0xffffff,-64-slot,gain]
export function portrait(m:Fabric,x:number,y:number,z:number,w:number,h:number,which:number,a=0,emission=0){
  const k=m.data.length
  m.box(0,-.046,0,w+.093,h+.092,.117,dark,0,true)
  m.box(0,-.011,.049,w+.032,h+.027,.034,emission>.4?dark:brass)
  m.sign(0,0,.072,w,h,voice(which,emission))
  m.place(x,y,z,a,1,k)
}

export function sun(m:Fabric,x:number,y:number,z:number,r:number,rays=false){
  const k=m.data.length
  const disc=rays?gold:green
  m.cylinder(0,0,0,1,.151,48,tarnish,disc)
  m.ring(0,.142,0,.996,.058,.096,48,gold,polished)
  m.ring(0,.144,0,.917,.034,.055,48,tarnish,gold)
  const land=africa.map(([u,v]):XZ=>[u*.341,-(v+.146)*.344])
  m.prism(land,.15,.109,tarnish,polished)
  m.prism([[.59,.398],[.679,.308],[.654,.516],[.581,.571]],.15,.091,tarnish,polished)
  if(rays){
    // The sweep is a curved bevel standing proud of the marble.
    for(let j=0;j<47;j++){
      const q=TAU*j/47,length=.557+1.498*(.5+.5*Math.cos(q-.193))
      const p=(t:number,s:number,h:number):Vec=>{
        const a=q+.192*t+.203*t*t+s*(.044-.038*t*t)
        const d=.978+length*t
        return [Math.sin(a)*d,h*(1-.672*t),-Math.cos(a)*d]
      }
      for(let i=0;i<6;i++){
        const u=i/6,v=(i+1)/6
        m.quad(p(u,0,.159),p(v,0,.159),p(v,-1,.019),p(u,-1,.019),gold)
        m.quad(p(u,1,.019),p(v,1,.019),p(v,0,.159),p(u,0,.159),polished)
      }
    }
    m.ring(0,.146,0,.83,.014,.053,48,tarnish)
  }else{
    for(let j=0;j<23;j++){
      const q=TAU*j/23
      m.cap(circle(.806*Math.cos(q),.806*Math.sin(q),.021,.021,5),.168,polished)
    }
  }
  const d=m.data
  for(let i=k;i<d.length;i+=12){
    const v=d[i+1],ny=d[i+4]
    d[i+1]=-d[i+2];d[i+2]=v;d[i+4]=-d[i+5];d[i+5]=ny
  }
  m.place(x,y,z,0,r,k)
}
