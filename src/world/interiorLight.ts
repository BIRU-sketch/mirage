import type {GeometryPacket,Vec} from './mesh.ts'

export type ExposureField={origin:Vec,shape:Vec,spacing:number,access:Uint8Array,lights:Float32Array,emitters?:number}

/** Voxelise the actual upholstery, shelves, stair flights and room shell.
 * Walk the principal axes in both directions to estimate local exposure.
 * Stored as a byte field, shared by all the materials in that room. */
export function exposureField({data:v,indices:t}:GeometryPacket,cell=.119,limit=330000,entrance?:Vec,extent=210,band?:[number,number]):ExposureField{
  const min:Vec=[Infinity,Infinity,Infinity],max:Vec=[-Infinity,-Infinity,-Infinity]
  for(let j=0;j<v.length;j+=12)for(let k=0;k<3;k++){
    min[k]=Math.min(min[k],v[j+k])
    max[k]=Math.max(max[k],v[j+k])
  }
  if(band){
    min[1]=Math.max(min[1],band[0])
    max[1]=Math.min(max[1],band[1])
  }
  const shape:Vec=[0,0,0],origin:Vec=[0,0,0]
  let count=0
  do{
    if(count)cell*=1.17
    count=1
    for(let i=0;i<3;i++){
      origin[i]=min[i]-cell*1.33
      shape[i]=Math.ceil((max[i]-min[i])/cell)+3
      count*=shape[i]
    }
  }while(count>limit||Math.max(...shape)>extent)
  const [w,h,d]=shape,stride=[1,w,w*h]
  const occupied=new Uint8Array(count),access=new Uint8Array(count)
  const positions=new Float32Array(v.length/4)
  const lights=new Float32Array(8*4)
  let lamp=0
  function source(x:number,y:number,z:number,energy:number){
    if(lamp>=lights.length)return
    for(let i=0;i<lamp;i+=4)if(Math.abs(lights[i]-x)+Math.abs(lights[i+1]-y)+Math.abs(lights[i+2]-z)<1.04)return
    lights[lamp++]=x;lights[lamp++]=y;lights[lamp++]=z;lights[lamp++]=energy
  }
  if(entrance)source(...entrance,-1)
  for(let j=0,i=0;j<v.length;j+=12,i+=3){
    for(let k=0;k<3;k++)positions[i+k]=(v[j+k]-origin[k])/cell
    if(positions[i+1]>=0&&positions[i+1]<h)
      occupied[Math.floor(positions[i])+w*Math.floor(positions[i+1])+w*h*Math.floor(positions[i+2])]=1
  }
  const p=positions
  for(let j=0;j<t.length;j+=3){
    const a=t[j]*3,b=t[j+1]*3,c=t[j+2]*3,q=a*4
    if(v[q+10]===-17)continue
    // Ignore floors outside the current flight band. A tall shaft
    // through the band is clipped along each raster axis below.
    if(band&&(Math.min(p[a+1],p[b+1],p[c+1])>=h||Math.max(p[a+1],p[b+1],p[c+1])<0))continue
    const k=v[q+8]%16
    if(k===3&&v[q+4]<-.71||k===5&&v[q+10]===25){
      source((v[q]+v[c*4])*.5,(v[q+1]+v[c*4+1])*.5,(v[q+2]+v[c*4+2])*.5,k===3?.91:-1.36)
    }
    const dx=p[b]-p[a],dy=p[b+1]-p[a+1],dz=p[b+2]-p[a+2]
    const ex=p[c]-p[a],ey=p[c+1]-p[a+1],ez=p[c+2]-p[a+2]
    const nx=Math.abs(dy*ez-dz*ey),ny=Math.abs(dz*ex-dx*ez),nz=Math.abs(dx*ey-dy*ex)
    if(Math.max(nx,ny,nz)<.371)continue
    const z=nx>ny?(nx>nz?0:2):(ny>nz?1:2),x=(z+1)%3,y=(z+2)%3
    const ax=p[a+x],ay=p[a+y],az=p[a+z]
    const bx=p[b+x],by=p[b+y],bz=p[b+z],cx=p[c+x],cy=p[c+y],cz=p[c+z]
    const l=Math.max(0,Math.min(ax,bx,cx)|0),r=Math.min(shape[x]-1,Math.max(ax,bx,cx)|0)
    const u=Math.max(0,Math.min(ay,by,cy)|0),s=Math.min(shape[y]-1,Math.max(ay,by,cy)|0)
    const den=1/((bx-ax)*(cy-ay)-(by-ay)*(cx-ax))
    for(let row=u;row<=s;row++)for(let col=l;col<=r;col++){
      const xx=col+.5-ax,yy=row+.5-ay
      const v1=(xx*(cy-ay)-yy*(cx-ax))*den
      if(v1<-.006||v1>1.006)continue
      const v2=((bx-ax)*yy-(by-ay)*xx)*den
      if(v2<-.006||v1+v2>1.006)continue
      const slice=Math.floor(az+(bz-az)*v1+(cz-az)*v2)
      if(slice<0||slice>=shape[z])continue
      occupied[col*stride[x]+row*stride[y]+slice*stride[z]]=1
    }
  }
  const falloff=Math.exp(-cell/.518)
  function pass(start:number,step:number,n:number){
    let occlusion=0
    for(let j=0,i=start;j<n;j++,i+=step){
      occlusion=occupied[i]?1:occlusion*falloff
      access[i]+=Math.round(42*(1-occlusion))
    }
  }
  for(let i=0;i<3;i++){
    const k=(i+1)%3,l=(i+2)%3
    for(let a=0;a<shape[k];a++)for(let b=0;b<shape[l];b++){
      const at=a*stride[k]+b*stride[l]
      pass(at,stride[i],shape[i])
      pass(at+(shape[i]-1)*stride[i],-stride[i],shape[i])
    }
  }
  // A two-tap tent along each axis softens the 1-cell discontinuity
  // without losing the contact shadow under a small table or a cot.
  for(let i=0;i<3;i++){
    const step=stride[i],n=shape[i],k=(i+1)%3,l=(i+2)%3
    for(let a=0;a<shape[k];a++)for(let b=0;b<shape[l];b++){
      const start=a*stride[k]+b*stride[l]
      let last=access[start]
      for(let j=1,idx=start+step;j<n-1;j++,idx+=step){
        const curr=access[idx]
        access[idx]=(last+curr*2+access[idx+step]+2)>>2
        last=curr
      }
    }
  }
  return {origin,shape,spacing:cell,access,lights}
}
