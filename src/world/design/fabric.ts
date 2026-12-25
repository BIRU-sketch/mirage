/** Metric drafting vocabulary shared by handmade buildings and small props.
 * Four floats describe each surface so every site fits in one draw call.
 * Architectures are composed in local coordinates with +Z towards the viewer.
 */
import { Geometry, circle, rectangle, type Surface, type Vec, type XZ } from '../mesh.ts'
export {circle,rectangle}
export type {Surface,Vec,XZ}

export const stone=(color:number,course=0):Surface=>[0,color,course,0]
/** Handrails and furniture use the local face UVs. Turn the grain
 * for tall legs and mullions. The fourth channel offsets the board. */
export const timber=(color:number,vertical=false,offset=0):Surface=>[0,color,vertical?-2:-1,offset]
export const metal=(color:number,polish=.4):Surface=>[1,color,polish,0]
export const pane=(color:number,height=3.8,profile=0):Surface=>[2,color,height,profile]
export const light=(color:number,gain=1.8,day=.1):Surface=>[3,color,gain,day]
export const grass=(color=0x5a7036):Surface=>[4,color,0,0]
export const paint=(color:number,mode=0):Surface=>[5,color,mode,0]
export const tile=(color:number,size=1):Surface=>[6,color,size,0]
export const screen=(id:number,lighting=1):Surface=>[7,0,id,lighting]
export const pool=(color=0x28939a):Surface=>[8,color,0,0]
export const diagrid=(color:number,stories=5,panel=1):Surface=>[9,color,stories,panel]
export const ivory=stone(0xe1d8c3),cream=stone(0xd2b888,.42),slate=stone(0x40494b)
export const brass=metal(0xc59350,.7),silver=metal(0xc3cac8),iron=metal(0x2a3435,.24)
export const teal=pane(0x174051,3.95,1),smoke=pane(0x1d323b,3.8,2)
export const amber=light(0xffab44,2.6),pearl=light(0xffe2b4,1.7),ice=light(0x99f5ff,1.9)
export const TAU=Math.PI*2
export const at=([x,z]:XZ,y:number):Vec=>[x,y,z]
export const plus=([x,y,z]:Vec,b:Vec,k=1):Vec=>[x+b[0]*k,y+b[1]*k,z+b[2]*k]
export const cross=(a:Vec,b:Vec):Vec=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
export const unit=(a:Vec):Vec=>{
  const n=Math.hypot(...a)||1
  return [a[0]/n,a[1]/n,a[2]/n]
}
export const between=(a:Vec,b:Vec,f:number):Vec=>[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,a[2]+(b[2]-a[2])*f]
export function rounded(x:number,z:number,w:number,d:number,r:number,n=3,a=0){
  const ring:XZ[]=[]
  for(let i=0;i<4;i++){
    const k=i*TAU*.25+Math.PI
    const cx=(w*.5-r)*(i===1||i===2?1:-1)
    const cz=(d*.5-r)*(i>=2?1:-1)
    for(let j=0;j<=n;j++){
      const phi=k+(j/n)*TAU*.25
      const u=cx+r*Math.cos(phi),v=cz+r*Math.sin(phi)
      ring.push([x+u*Math.cos(a)-v*Math.sin(a),z+u*Math.sin(a)+v*Math.cos(a)])
    }
  }
  // The first quadrant runs from the west tangent to the north tangent.
  return ring
}

type Root={x:number,y:number,z:number,height:number,kind:number,offset:number}
export class Fabric extends Geometry {
  /** Landscape positions in the same coordinate system as this draft.
   * The renderer instances them with the rest of the city canopy. */
  roots?:Root[]
  tree(x:number,y:number,z:number,height:number,kind:number){
    (this.roots??=[]).push({x,y,z,height,kind,offset:this.data.length})
  }
  planting(){
    if(!this.roots?.length)return undefined
    return new Float32Array(this.roots.flatMap(({x,y,z,height,kind})=>[x,y,z,Math.round(height*2)*4+kind]))
  }
  /** Tag a run of interior geometry for shelter and light bounce. */
  shelter(from=0){
    for(let i=from+8;i<this.data.length;i+=12)if(this.data[i]<128)this.data[i]+=128
  }
  /** Mark selected surfaces for the architectural uplight pass. */
  wash(from=0,level=1){
    for(let i=from+8;i<this.data.length;i+=12){
      const k=this.data[i]
      if(k<2||k===5||k===6)this.data[i]+=level*16
    }
  }
  /** Baked transform avoids per-frame matrix transforms and uniform churn. */
  place(x:number,y:number,z:number,angle=0,scale=1,from=0,firstTree=0){
    const v=this.data,c=Math.cos(angle),s=Math.sin(angle)
    for(let i=from;i<v.length;i+=12){
      const u=v[i],w=v[i+2],nx=v[i+3],nz=v[i+5]
      v[i]=x+(u*c-w*s)*scale; v[i+1]=y+v[i+1]*scale; v[i+2]=z+(u*s+w*c)*scale
      v[i+3]=nx*c-nz*s;v[i+5]=nx*s+nz*c
    }
    if(this.roots)for(let i=firstTree;i<this.roots.length;i++){
      const root=this.roots[i]
      if(root.offset<from)continue
      const u=root.x,w=root.z
      root.x=x+(u*c-w*s)*scale
      root.y=y+root.y*scale
      root.z=z+(u*s+w*c)*scale
      root.height*=scale
    }
    return this
  }
  copy(part:Geometry,x:number,y:number,z:number,a=0,k=1){
    const offset=this.data.length
    for(const v of part.data)this.data.push(v)
    for(const i of part.indices)this.indices.push(offset/12+i)
    const first=this.roots?.length??0
    if(part instanceof Fabric&&part.roots)for(const tree of part.roots){
      (this.roots??=[]).push({...tree,offset:tree.offset+offset})
    }
    this.place(x,y,z,a,k,offset,first)
  }
  /** Extrusion, with facade U coordinated around the perimeter. */
  prism(path:XZ[],y:number,h:number,s:Surface,roof=s,bottom=false){
    this.link(path,y,path,y+h,s)
    this.cap(path,y+h,roof)
    if(bottom)this.cap(path,y,s,true)
  }
  cylinder(x:number,y:number,z:number,r:number,h:number,n:number,s:Surface,roof=s,rz=r,a=0){
    this.prism(circle(x,z,r,rz,n,a),y,h,s,roof)
  }
  /** Swept loft between profiles, e.g. successive floors of a twisting tower. */
  link(lo:XZ[],a:number,hi:XZ[],b:number,s:Surface,baseV=a,repeatU=true,closed=true){
    let dx=0
    for(let k=0;k<lo.length-(closed?0:1);k++){
      const j=(k+1)%lo.length
      const w=Math.hypot(lo[k][0]-lo[j][0],lo[k][1]-lo[j][1])
      if(w>.0001)this.quad(at(lo[k],a),at(hi[k],b),at(hi[j],b),at(lo[j],a),s,w,b-a,dx,baseV)
      if(repeatU)dx+=w
    }
  }
  // Exterior of an annular cylinder or a roof with an open atrium.
  ring(x:number,y:number,z:number,r:number,w:number,h:number,n:number,s:Surface,cap=s,rz=r){
    const out=circle(x,z,r,rz,n),inside=circle(x,z,r-w,rz-w,n)
    this.link(out,y,out,y+h,s)
    this.link(out,y+h,inside,y+h,cap)
    this.link(inside,y+h,inside,y,s)
    this.link(inside,y,out,y,s)
  }
  /** Hemispherical cap, conical spire or full ellipsoid via a lathed profile. */
  lathe(x:number,z:number,profile:XZ[],n:number,s:Surface,stretch=1,offset=0){
    let last:XZ[]=[]
    for(let i=0;i<profile.length;i++){
      const [r,y]=profile[i],section=circle(x,z,Math.max(.00025,r),Math.max(.00025,r)*stretch,n,0,offset)
      if(i)this.link(last,profile[i-1][1],section,y,s)
      last=section
    }
  }
  dome(x:number,y:number,z:number,r:number,h:number,s:Surface,n=16,arcs=6,full=false,stretch=1){
    const profile:XZ[]=[]
    for(let j=full?-arcs:0;j<=arcs;j++){
      const a=j*TAU*.25/arcs
      profile.push([Math.cos(a)*r,y+Math.sin(a)*h])
    }
    const start=this.data.length
    this.lathe(x,z,profile,n,s,stretch)
    // Ellipsoid gradient in local coordinates. Split UV seams still have
    // identical highlights, including penultimate rings near the pole.
    const d=this.data,rx2=1/(r*r),ry2=1/(h*h),rz2=rx2/(stretch*stretch)
    for(let i=start;i<d.length;i+=12){
      const a=(d[i]-x)*rx2,b=(d[i+1]-y)*ry2,c=(d[i+2]-z)*rz2
      const k=1/(Math.sqrt(a*a+b*b+c*c)||1)
      d[i+3]=a*k;d[i+4]=b*k;d[i+5]=c*k
    }
  }
  /** Straight member with a configurable cross-section. */
  rod(a:Vec,b:Vec,width:number,s:Surface,faces=4,tip=width,closed=false){
    const v=unit(plus(b,a,-1))
    const e=unit(cross(v,Math.abs(v[1])<.95?[0,1,0]:[1,0,0]))
    const f=cross(e,v)
    const pts:Vec[]=[],top:Vec[]=[]
    for(let i=0;i<faces;i++){
      const alpha=(i+.5)*TAU/faces
      const u=plus(plus([0,0,0],e,Math.cos(alpha)),f,Math.sin(alpha))
      pts.push(plus(a,u,width*.5));top.push(plus(b,u,tip*.5))
    }
    for(let i=0;i<faces;i++){
      const j=(i+1)%faces
      this.quad(pts[i],top[i],top[j],pts[j],s,Math.PI*width/faces,Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]))
      if(closed){
        this.triangle(a,pts[i],pts[j],s)
        this.triangle(b,top[j],top[i],s)
      }
    }
  }
  edging(path:XZ[],y:number,h:number,w:number,s:Surface){
    for(let i=0;i<path.length;i++){
      const [x,z]=path[i],[u,v]=path[(i+1)%path.length],a=Math.atan2(v-z,u-x)
      this.box((x+u)*.5,y,(z+v)*.5,Math.hypot(u-x,v-z)+w*.26,h,w,s,a,true)
    }
  }
  /** Plane facing local +Z, UV top left at 0,0. */
  sign(x:number,y:number,z:number,w:number,h:number,s:Surface,a=0,portrait=false){
    const dx=w*.5*Math.cos(a),dz=w*.5*Math.sin(a)
    this.quad([x+dx,y,z+dz],[x+dx,y+h,z+dz],[x-dx,y+h,z-dz],[x-dx,y,z-dz],s,-1,-1,1,1)
    if(portrait){
      for(let i=this.data.length-48+6;i<this.data.length;i+=12){
        const u=this.data[i]
        this.data[i]=1-this.data[i+1]
        this.data[i+1]=u
      }
    }
  }
  flag(x:number,y:number,z:number,w:number,pattern=0){
    const n=pattern?12:20,h=w*(pattern?.75:.5)
    for(let j=0;j<n;j++){
      const u=j/n,v=(j+1)/n
      const a:Vec=[x+w*u,y,z],b:Vec=[x+w*u,y+h,z]
      const c:Vec=[x+w*v,y+h,z],d:Vec=[x+w*v,y,z]
      this.quad(a,b,c,d,[7,-w,60,pattern],1/n,-1,u,1)
      this.quad(d,c,b,a,[7,w,60,pattern],-1/n,-1,v,1)
    }
  }
}

export type Draft=(large:Fabric,trim:Fabric,close:Fabric)=>void

