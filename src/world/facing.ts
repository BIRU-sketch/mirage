import type {GeometryPacket} from './mesh.ts'
type V={x:number,y:number,z:number}
type Plane={normal:V,constant:number}
export const planeStride=13
export type Compass={cuts:Float32Array,ids:Uint8Array|Uint16Array|Uint32Array}
type Bucket={
  x0:number,y0:number,z0:number,x1:number,y1:number,z1:number,
  u0:number,v0:number,w0:number,u1:number,v1:number,w1:number
}

/** Precompute conservative plane bounds for front-sided, fixed architecture.
 * For each bucket with centre C and outward unit normals N we bound the
 * largest dot(N, C - vertex). With intervals for all components of N,
 * this bounds dot(N, eye - vertex) from above for every triangle. Curved
 * and warped surfaces use their real winding rather than shading normals.
 */
export function partition({data:p,indices}:Pick<GeometryPacket,'data'|'indices'>,step=62,part=1.425):Compass{
  const slots=new Map<number,number>()
  const list:Bucket[]=[]
  const groups=new Uint32Array(indices.length/3)
  const normals=new Float32Array(indices.length)
  for(let j=0;j<indices.length;j+=3){
    const a=indices[j]*12,b=indices[j+1]*12,c=indices[j+2]*12
    // Keep flags that bend in the vertex shader in bucket zero.
    if(p[a+8]===7&&p[a+10]===60)continue
    const x=p[a],y=p[a+1],z=p[a+2]
    const dx=x-p[b],dy=y-p[b+1],dz=z-p[b+2]
    const ex=x-p[c],ey=y-p[c+1],ez=z-p[c+2]
    const nx=dy*ez-dz*ey,ny=dz*ex-dx*ez,nz=dx*ey-dy*ex
    const size=Math.sqrt(nx*nx+ny*ny+nz*nz)
    if(!size)continue
    const u=normals[j]=nx/size,v=normals[j+1]=ny/size,w=normals[j+2]=nz/size
    const ax=Math.round((x-(dx+ex)/3)/step),ay=Math.round((y-(dy+ey)/3)/step),az=Math.round((z-(dz+ez)/3)/step)
    const dir=Math.round(u*part)+8*(Math.round(v*part)+8*Math.round(w*part))
    const key=dir+512*(ax+2048*(az+2048*ay))
    let index=slots.get(key)
    const x0=Math.min(x,p[b],p[c]),x1=Math.max(x,p[b],p[c])
    const y0=Math.min(y,p[b+1],p[c+1]),y1=Math.max(y,p[b+1],p[c+1])
    const z0=Math.min(z,p[b+2],p[c+2]),z1=Math.max(z,p[b+2],p[c+2])
    if(index===undefined){
      index=list.length
      slots.set(key,index)
      list.push({x0,y0,z0,x1,y1,z1,u0:u,v0:v,w0:w,u1:u,v1:v,w1:w})
    }else{
      const r=list[index]
      r.x0=Math.min(r.x0,x0);r.y0=Math.min(r.y0,y0);r.z0=Math.min(r.z0,z0)
      r.x1=Math.max(r.x1,x1);r.y1=Math.max(r.y1,y1);r.z1=Math.max(r.z1,z1)
      r.u0=Math.min(r.u0,u);r.v0=Math.min(r.v0,v);r.w0=Math.min(r.w0,w)
      r.u1=Math.max(r.u1,u);r.v1=Math.max(r.v1,v);r.w1=Math.max(r.w1,w)
    }
    groups[j/3]=index+1
  }
  const cuts=new Float32Array(list.length*planeStride)
  let at=0
  for(const r of list){
    cuts[at++]=(r.x0+r.x1)*.5;cuts[at++]=(r.y0+r.y1)*.5;cuts[at++]=(r.z0+r.z1)*.5
    cuts[at++]=(r.x1-r.x0)*.5+.04;cuts[at++]=(r.y1-r.y0)*.5+.04;cuts[at++]=(r.z1-r.z0)*.5+.04
    cuts[at++]=r.u0;cuts[at++]=r.v0;cuts[at++]=r.w0
    cuts[at++]=r.u1;cuts[at++]=r.v1;cuts[at++]=r.w1
    cuts[at++]=-1e10
  }
  for(let j=0;j<indices.length;j+=3){
    const i=(groups[j/3]-1)*planeStride
    if(i<0)continue
    const a=indices[j]*12
    const d=normals[j]*(cuts[i]-p[a])+normals[j+1]*(cuts[i+1]-p[a+1])+normals[j+2]*(cuts[i+2]-p[a+2])
    cuts[i+12]=Math.max(cuts[i+12],d+.04)
  }
  const ids=list.length<256?new Uint8Array(groups):list.length<65536?new Uint16Array(groups):groups
  return {cuts,ids}
}

export function selectFaces(r:Float32Array,mask:Uint8Array,pos:V,planes:Plane[],margin=2.1,angle=.028){
  let changed=mask[0]!==1
  mask[0]=1
  for(let i=0,j=1;i<r.length;i+=planeStride,j++){
    const x=r[i],y=r[i+1],z=r[i+2]
    const u=pos.x-x,v=pos.y-y,w=pos.z-z
    const front=u*r[i+(u<0?6:9)]+v*r[i+(v<0?7:10)]+w*r[i+(w<0?8:11)]+r[i+12]
    let visible=0
    if(front>=-margin){
      const rx=r[i+3],ry=r[i+4],rz=r[i+5]
      visible=1
      const edge=-margin-angle*(Math.sqrt(u*u+v*v+w*w)+rx+ry+rz)
      for(let k=0;k<6;k++){
        const {normal:n,constant}=planes[k]
        const d=x*n.x+y*n.y+z*n.z+constant+rx*Math.abs(n.x)+ry*Math.abs(n.y)+rz*Math.abs(n.z)
        if(d<edge){visible=0;break}
      }
    }
    if(mask[j]!==visible){changed=true;mask[j]=visible}
  }
  return changed
}

/** Preserve the original ordering at coplanar overlaps and the GPU's
 * locality of vertex fetches on adjacent surfaces. */
export function packFaces(out:GeometryPacket['indices'],source:GeometryPacket['indices'],ids:Compass['ids'],mask:Uint8Array){
  let count=0
  for(let j=0,k=0;j<ids.length;j++,k+=3){
    if(!mask[ids[j]])continue
    out[count++]=source[k];out[count++]=source[k+1];out[count++]=source[k+2]
  }
  return count
}
