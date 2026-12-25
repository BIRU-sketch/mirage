type Index=Uint16Array|Uint32Array
type V={x:number,y:number,z:number}
type Plane={normal:V,constant:number}
type Bucket={
  x0:number,y0:number,z0:number,x1:number,y1:number,z1:number,
  u0:number,v0:number,w0:number,u1:number,v1:number,w1:number,
  support:number,size:number,count:number,end:number
}
export const stride=16
/** Partition front-sided architecture by position, orientation and optional
 * scale. For a bucket anchored at A, precompute max(dot(N, A - vertex)).
 * Bounding dot(N, eye-A) from above proves every winding faces away, even
 * for a curved wall. Derive N from the indices, never the shading normal. */
export function arrange(p:Float32Array,indices:Index,step=84,split=true,part=1.36){
  const slots=new Map<number,number>()
  const list:Bucket[]=[]
  const groups=new Uint32Array(indices.length/3)
  for(let j=0;j<indices.length;j+=3){
    const a=indices[j]*12,b=indices[j+1]*12,c=indices[j+2]*12
    const x=p[a],y=p[a+1],z=p[a+2]
    const dx=x-p[b],dy=y-p[b+1],dz=z-p[b+2]
    const ex=x-p[c],ey=y-p[c+1],ez=z-p[c+2]
    const nx=dy*ez-dz*ey,ny=dz*ex-dx*ez,nz=dx*ey-dy*ex
    const area=Math.sqrt(nx*nx+ny*ny+nz*nz)
    const inv=1/(area||1)
    const u=nx*inv,v=ny*inv,w=nz*inv
    const ax=Math.round((x-(dx+ex)/3)/step),ay=Math.round((y-(dy+ey)/3)/step),az=Math.round((z-(dz+ez)/3)/step)
    const dir=Math.round(u*part)+16*(Math.round(v*part)+16*Math.round(w*part))
    const kind=p[a+8]%16
    const span=kind===3||kind===7||kind===8||kind===10?1e10:Math.max(area,.054*Math.max(dx*dx+dy*dy+dz*dz,ex*ex+ey*ey+ez*ez))
    const scale=split?(span<.022?0:span<.14?1:span<.66?2:span<3.6?3:span<21?4:5):0
    const key=scale+8*(dir+4096*(ax+4096*(az+4096*ay)))
    let index=slots.get(key)
    if(index===undefined){
      index=list.length
      slots.set(key,index)
      list.push({x0:ax*step,y0:ay*step,z0:az*step,x1:0,y1:0,z1:0,u0:u,v0:v,w0:w,u1:u,v1:v,w1:w,support:-1e10,size:0,count:0,end:0})
    }
    const r=list[index]
    const i=x-r.x0,l=y-r.y0,k=z-r.z0
    r.x1=Math.max(r.x1,Math.abs(i),Math.abs(i-dx),Math.abs(i-ex))
    r.y1=Math.max(r.y1,Math.abs(l),Math.abs(l-dy),Math.abs(l-ey))
    r.z1=Math.max(r.z1,Math.abs(k),Math.abs(k-dz),Math.abs(k-ez))
    r.u0=Math.min(r.u0,u);r.v0=Math.min(r.v0,v);r.w0=Math.min(r.w0,w)
    r.u1=Math.max(r.u1,u);r.v1=Math.max(r.v1,v);r.w1=Math.max(r.w1,w)
    r.support=Math.max(r.support,-(i*u+l*v+k*w))
    r.size=Math.max(r.size,span)
    r.count+=3
    groups[j/3]=index
  }
  const ranges=new Float32Array(list.length*stride)
  let at=0,offset=0
  for(const r of list){
    ranges[at++]=r.x0;ranges[at++]=r.y0;ranges[at++]=r.z0
    ranges[at++]=r.x1+.035;ranges[at++]=r.y1+.035;ranges[at++]=r.z1+.035
    ranges[at++]=r.u0;ranges[at++]=r.v0;ranges[at++]=r.w0
    ranges[at++]=r.u1;ranges[at++]=r.v1;ranges[at++]=r.w1
    ranges[at++]=r.support+.04;ranges[at++]=r.size
    ranges[at++]=r.end=offset;ranges[at++]=r.count
    offset+=r.count
  }
  const sorted=new (indices.constructor as typeof Uint16Array)(indices.length)
  for(let j=0;j<indices.length;j+=3){
    const r=list[groups[j/3]]
    sorted[r.end++]=indices[j];sorted[r.end++]=indices[j+1];sorted[r.end++]=indices[j+2]
  }
  return {ranges,sorted}
}

export function classify(r:Float32Array,mask:Uint8Array,pos:V,planes:Plane[],pitchSquared=0,margin=2.6,angle=.022){
  let changed=false
  for(let i=0,j=0;i<r.length;i+=stride,j++){
    const x=r[i],y=r[i+1],z=r[i+2]
    const u=pos.x-x,v=pos.y-y,w=pos.z-z
    // Interval bound on the support function of the normal vectors.
    const front=u*r[i+(u<0?6:9)]+v*r[i+(v<0?7:10)]+w*r[i+(w<0?8:11)]+r[i+12]
    let visible=0
    if(front>=-margin){
      const rx=r[i+3],ry=r[i+4],rz=r[i+5]
      const a=Math.max(0,Math.abs(u)-rx),b=Math.max(0,Math.abs(v)-ry),c=Math.max(0,Math.abs(w)-rz)
      if(r[i+13]>=(a*a+b*b+c*c)*pitchSquared){
        visible=1
        const edge=-margin-angle*Math.sqrt(u*u+v*v+w*w)
        for(let k=0;k<6;k++){
          const {normal:n,constant}=planes[k]
          const d=x*n.x+y*n.y+z*n.z+constant+rx*Math.abs(n.x)+ry*Math.abs(n.y)+rz*Math.abs(n.z)
          if(d<edge){visible=0;break}
        }
      }
    }
    if(mask[j]!==visible){changed=true;mask[j]=visible}
  }
  return changed
}

export function compact(out:Index,source:Index,ranges:Float32Array,mask:Uint8Array){
  let count=0
  for(let i=0,j=0;i<ranges.length;i+=stride,j++){
    if(!mask[j])continue
    const end=ranges[i+14]+ranges[i+15]
    for(let k=ranges[i+14];k<end;k++)out[count++]=source[k]
  }
  return count
}
