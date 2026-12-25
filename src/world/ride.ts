import {streetSection,footStrip} from './streets.ts'
import {deck,type Network,type Route} from './network.ts'
import {clamp,type Relief} from './geo.ts'

type Ribbon={start:number,steps:number,count:number,half:number,centre:number,vertices:Float64Array}
type Axle={x:number,y:number,z:number,bank:number}
export type ChassisPose=Axle&{dx:number,dz:number,grade:number}
const axle=():Axle=>({x:0,y:0,z:0,bank:0})

/**
 * The coarse survey and the paved ribbon need not be the same plane.
 * Follow the same triangles as the rendered lane and keep both axles
 * on its surface across bends, ramps and transverse slopes. Keep only a
 * neighbourhood of strips in memory. Returned frames are scratch values.
 */
export class Ride{
  private ribbons=new Map<Route,(Ribbon|undefined)[]>()
  private front=axle()
  private back=axle()
  private pose:ChassisPose={...axle(),dx:0,dz:0,grade:0}
  private network:Network
  private terrain:Relief
  constructor(network:Network,terrain:Relief){
    this.network=network
    this.terrain=terrain
  }
  private make(route:Route,index:number,verge:number):Ribbon{
    const section=streetSection(this.network,route,index)
    const {x,z,x2,z2,ax,az,bx,bz,separate,ext,w,pave,start,count,rise,length}=section
    const edge=separate&&verge!==0
    const half=edge?pave*.5:separate?w:ext
    const centre=edge?verge*(w+half):0
    const vertices=new Float64Array((count+1)*6)
    for(let i=0;i<=count;i++){
      const f=i/count,xx=x+f*(x2-x),zz=z+f*(z2-z),d=start+length*f
      const offset=rise+deck(route,d)
      const vx=ax+(bx-ax)*f,vz=az+(bz-az)*f,k=i*6
      if(edge){
        const {lExt,rExt,footH}=footStrip(this.network,route,section,xx,zz,d,offset)
        const a=verge<0?-lExt:w,b=verge<0?-w:rExt
        vertices[k]=xx+a*vx;vertices[k+2]=zz+a*vz
        vertices[k+3]=xx+b*vx;vertices[k+5]=zz+b*vz
        vertices[k+1]=this.terrain.at(vertices[k],vertices[k+2])+footH
        vertices[k+4]=this.terrain.at(vertices[k+3],vertices[k+5])+footH
        continue
      }
      const ux=half*vx,uz=half*vz
      const flat=!separate&&offset>1.1
      vertices[k]=xx-ux;vertices[k+2]=zz-uz
      vertices[k+3]=xx+ux;vertices[k+5]=zz+uz
      vertices[k+1]=this.terrain.at(flat?xx:xx-ux,flat?zz:zz-uz)+offset
      vertices[k+4]=flat?vertices[k+1]:this.terrain.at(xx+ux,zz+uz)+offset
    }
    return {start,steps:count/length,count,half,centre,vertices}
  }
  sample(route:Route,distance:number,side:number,out:Axle=axle()){
    const p=route.points
    let a=0,b=p.length/3-1
    while(a<b-1){
      const j=(a+b)>>1
      if(p[j*3+2]<distance)a=j
      else b=j
    }
    while(a<p.length/3-2&&p[a*3+5]-p[a*3+2]<=.06)a++
    while(a>0&&p[a*3+5]-p[a*3+2]<=.06)a--
    if(p[a*3+5]-p[a*3+2]<=.06){
      out.x=p[a*3];out.z=p[a*3+1];out.y=this.terrain.at(out.x,out.z);out.bank=0
      return out
    }
    let rows=this.ribbons.get(route)
    if(!rows){
      if(this.ribbons.size>512)this.ribbons.delete(this.ribbons.keys().next().value!)
      rows=[];this.ribbons.set(route,rows)
    }
    const verge=Math.abs(side)>route.width*.5?Math.sign(side):0
    const id=3*a+(verge<0?2:verge)
    const {vertices:v,start,steps,half,count,centre}=rows[id]??(rows[id]=this.make(route,3*a,verge))
    const along=(distance-start)*steps,d=clamp(along,0,count),row=Math.min(Math.floor(d),count-1),k=row*6
    const u=clamp(.5+(side-centre)/(2*half),0,1)
    const t=d-row
    const x0=v[k]+u*(v[k+3]-v[k]),z0=v[k+2]+u*(v[k+5]-v[k+2])
    const x1=v[k+6]+u*(v[k+9]-v[k+6]),z1=v[k+8]+u*(v[k+11]-v[k+8])
    const x=x0+(x1-x0)*t,z=z0+(z1-z0)*t
    // Both triangles share the diagonal between right and next-left.
    const dx=v[k+6]-v[k+3],dz=v[k+8]-v[k+5]
    const ox=x-v[k+3],oz=z-v[k+5]
    const left=dx*(v[k+2]-v[k+5])-dz*(v[k]-v[k+3])
    const corner=(dx*oz-dz*ox)*left>=0?k:k+9
    const ex=v[corner]-v[k+3],ez=v[corner+2]-v[k+5]
    const determinant=dx*ez-dz*ex
    out.x=x;out.z=z
    // At a very tight switchback the inside lane edge can fold back
    // over itself. Extrapolating that triangle produces a height far
    // above its vertices. Bound those cases by the two cross-sections.
    const f=(ox*ez-oz*ex)/determinant,g=(dx*oz-dz*ox)/determinant
    const slope0=v[k+4]-v[k+1],slope1=v[k+10]-v[k+7]
    if(Math.abs(determinant)<.0005||!Number.isFinite(f+g)||Math.min(f,g,1-f-g)<-.00002){
      const first=v[k+1]+u*slope0,last=v[k+7]+u*slope1
      out.y=first+t*(last-first)
    }else{
      out.y=v[k+4]+f*(v[k+7]-v[k+4])+g*(v[corner+1]-v[k+4])
    }
    const width=centre===0?half*2:Math.max(.001,Math.hypot(v[k+3]-v[k]+t*(v[k+9]-v[k+6]-v[k+3]+v[k]),v[k+5]-v[k+2]+t*(v[k+11]-v[k+8]-v[k+5]+v[k+2])))
    out.bank=(slope0+t*(slope1-slope0))/width
    if(d!==along){
      const beyond=(along-d)/steps
      const length=Math.hypot(x1-x0,z1-z0)
      if(length>.01){
        out.x+=beyond*(x1-x0)/length
        out.z+=beyond*(z1-z0)/length
        const delta=(v[k+7]-v[k+1])+u*(slope1-slope0)
        out.y+=beyond*clamp(delta/length,-.27,.27)
      }
    }
    return out
  }
  trace(route:Route,distance:number,side:number,sign:number,separation:number){
    const delta=separation*.5*sign
    const a=this.sample(route,distance-delta,side,this.back)
    const b=this.sample(route,distance+delta,side,this.front)
    const x=b.x-a.x,z=b.z-a.z,n=Math.hypot(x,z)
    if(n<.42||!Number.isFinite(n))return
    const p=this.pose
    p.x=(a.x+b.x)*.5;p.z=(a.z+b.z)*.5;p.y=(a.y+b.y)*.5+.012
    p.dx=x/n;p.dz=z/n;p.grade=clamp((b.y-a.y)/n,-.37,.37)
    p.bank=clamp(sign*(a.bank+b.bank)*.5,-.29,.29)
    return p
  }
}
