import {Vector3} from 'three'
import type {Hull} from './hull.ts'

export const rotorRadius=.246


/** Continuous collision detection in metres. A triangle dilated by the
 * rotor clearance is a slab, three round edge cylinders and three balls.
 * Test all features on both sides, clipping to the earliest time of impact.
 * Keep all arithmetic relative to the drone until writing the result so a
 * doorway at the edge of the survey works as well as one at the origin. */
export class Sweep{
  readonly normal=new Vector3()
  readonly start=new Vector3()
  readonly step=new Vector3()
  time=1
  depth=0
  hit=false
  triangles=0
  private q=0
  private x=0
  private y=0
  private z=0
  private u=0
  private v=0
  private w=0
  private radius=rotorRadius
  begin(start:Vector3,velocity:Vector3,radius=rotorRadius){
    const R=this.radius=radius
    const {x,y,z}=this.start.copy(start)
    const d=this.step.copy(velocity)
    this.x=Math.min(x,x+d.x)-R;this.u=Math.max(x,x+d.x)+R
    this.y=Math.min(y,y+d.y)-R;this.v=Math.max(y,y+d.y)+R
    this.z=Math.min(z,z+d.z)-R;this.w=Math.max(z,z+d.z)+R
    this.q=d.lengthSq()
    this.time=1;this.hit=false;this.depth=0
    this.normal.set(0,0,0)
    this.triangles=0
    return this
  }
  mesh({data:p,indices,bounds:b}:Hull){
    for(let k=0;k<b.length;){
      const offset=b[k+6],count=b[k+7]
      if(b[k]>this.u||b[k+3]<this.x||b[k+1]>this.v||b[k+4]<this.y||b[k+2]>this.w||b[k+5]<this.z){
        k=count?k+8:offset
        continue
      }
      k+=8
      for(let n=offset;n<offset+count;n+=3){
        const i=indices[n]*12,j=indices[n+1]*12,l=indices[n+2]*12
        const a=p[i],d=p[j],g=p[l]
        if((a<this.x&&d<this.x&&g<this.x)||(a>this.u&&d>this.u&&g>this.u))continue
        const c=p[i+2],f=p[j+2],h=p[l+2]
        if((c<this.z&&f<this.z&&h<this.z)||(c>this.w&&f>this.w&&h>this.w))continue
        const u=p[i+1],v=p[j+1],w=p[l+1]
        if((u<this.y&&v<this.y&&w<this.y)||(u>this.v&&v>this.v&&w>this.v))continue
        this.triangle(a,u,c,d,v,f,g,w,h)
      }
    }
  }
  private contact(t:number,nx:number,ny:number,nz:number,depth=0){
    if(t>this.time||t<0||this.hit&&t===this.time&&depth<=this.depth)return
    if(depth<=0&&nx*this.step.x+ny*this.step.y+nz*this.step.z>=-1e-10)return
    this.normal.set(nx,ny,nz)
    this.depth=depth
    this.time=t;this.hit=true
  }
  private triangle(ax:number,ay:number,az:number,bx:number,by:number,bz:number,cx:number,cy:number,cz:number){
    const R=this.radius
    ++this.triangles
    const ux=bx-ax,uy=by-ay,uz=bz-az,vx=cx-ax,vy=cy-ay,vz=cz-az
    const px=this.start.x-ax,py=this.start.y-ay,pz=this.start.z-az
    let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx
    const n2=nx*nx+ny*ny+nz*nz
    if(n2<1e-16)return
    const inv=1/Math.sqrt(n2)
    nx*=inv;ny*=inv;nz*=inv
    const dist=px*nx+py*ny+pz*nz
    const {x,y,z}=this.step,dir=x*nx+y*ny+z*nz
    if((dist>R&&dist+dir*this.time>R)||(dist< -R&&dist+dir*this.time< -R))return
    const sign=dist<0||dist===0&&dir>0?-1:1
    const sep=sign*dist-R
    const t=sep<=0?0:-sep/(sign*dir)
    if(t>=0&&t<=this.time){
      const rx=px+t*x,ry=py+t*y,rz=pz+t*z
      // The normal component drops out of both barycentric coordinates.
      const u=((ry*vz-rz*vy)*nx+(rz*vx-rx*vz)*ny+(rx*vy-ry*vx)*nz)*inv
      const v=((uy*rz-uz*ry)*nx+(uz*rx-ux*rz)*ny+(ux*ry-uy*rx)*nz)*inv
      if(u>=-1e-8&&v>=-1e-8&&u+v<=1.00000001){
        this.contact(t,nx*sign,ny*sign,nz*sign,Math.max(0,-sep))
        return
      }
    }
    if(!R)return // A vertical support ray has no edge cylinders.
    this.edge(px,py,pz,ux,uy,uz)
    this.edge(px-ux,py-uy,pz-uz,vx-ux,vy-uy,vz-uz)
    this.edge(px-vx,py-vy,pz-vz,-vx,-vy,-vz)
  }
  private edge(px:number,py:number,pz:number,x:number,y:number,z:number){
    const d=this.step
    const f=1/(x*x+y*y+z*z)
    const u=(px*x+py*y+pz*z)*f,s=(d.x*x+d.y*y+d.z*z)*f
    this.round(px,py,pz,d.x,d.y,d.z,this.q,0,0)
    const dx=d.x-s*x,dy=d.y-s*y,dz=d.z-s*z
    this.round(px-u*x,py-u*y,pz-u*z,dx,dy,dz,dx*dx+dy*dy+dz*dz,u,s)
  }
  private round(px:number,py:number,pz:number,x:number,y:number,z:number,a:number,u:number,s:number){
    const R=this.radius,RR=R*R
    const c=px*px+py*py+pz*pz-RR
    if(c<=0){
      if(u<0||u>1)return
      const len=Math.sqrt(Math.max(0,c+RR))
      if(len>1e-8)this.contact(0,px/len,py/len,pz/len,R-len)
      return
    }
    const b=x*px+y*py+z*pz
    if(b>=0||a<1e-18)return
    const delta=b*b-a*c
    if(delta<=0)return
    const t=c/(-b+Math.sqrt(delta))
    if(t>this.time||u+t*s<0||u+t*s>1)return
    this.contact(t,(px+t*x)/R,(py+t*y)/R,(pz+t*z)/R)
  }

  /** A streamed district already has oriented envelopes while waiting
   * for its roof and wall triangles. Use a conservative slab test for
   * these few frames and retire the proxy as soon as the detail arrives. */
  blocks(data:Float32Array){
    const R=this.radius
    for(let k=0;k<data.length;k+=12){
      const a=data[k],b=data[k+1],c=data[k+2],w=data[k+4]/2+R,l=data[k+5]/2+R
      if(a+w+l<this.x||a-w-l>this.u||c+w+l<this.z||c-w-l>this.w)continue
      const to=b+data[k+3]+data[k+11]%16,from=b-Math.floor(data[k+11]/16)
      if(to<this.y||from>this.v)continue
      const p=data[k+6],q=data[k+7]
      const x=this.start.x-a,z=this.start.z-c,d=this.step
      let lo=-Infinity,hi=this.time,nx=0,ny=0,nz=0
      for(let j=0;j<3;j++){
        const pos=j===0?p*x+q*z:j===1?p*z-q*x:this.start.y-.5*(to+from)
        const r=j===0?w:j===1?l:.5*(to-from)+R
        const speed=j===0?p*d.x+q*d.z:j===1?p*d.z-q*d.x:d.y
        if(Math.abs(speed)<1e-10){
          if(Math.abs(pos)>r){lo=Infinity;break}
          continue
        }
        const sign=speed>0?-1:1,enter=(r*sign-pos)/speed
        if(enter>lo){
          lo=enter
          nx=j===0?sign*p:j===1?-sign*q:0
          nz=j===0?sign*q:j===1?sign*p:0
          ny=j===2?sign:0
        }
        hi=Math.min(hi,(-r*sign-pos)/speed)
        if(lo>hi)break
      }
      if(lo>=0&&lo<=hi)this.contact(lo,nx,ny,nz)
    }
  }
}
