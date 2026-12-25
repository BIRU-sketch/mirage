// Staged experiment for the landmark camera. Thresholds are square roots
// of pixel areas. All projected area bounds use the closest point of a bin.
import {selectFaces,planeStride} from '../../src/world/facing.ts'

const pixels=[0,.22,.43,.68,1,1.4,1.94]
const band=(s:number)=>Math.max(1,Math.min(253,Math.ceil(128+4*Math.log2(Math.max(s,1e-12)))))
type Index=Uint16Array|Uint32Array
function sizes(d:Float32Array,i:Index){
  const hints=new Uint8Array(i.length/3)
  for(let j=0;j<i.length;j+=3){
    const a=i[j]*12,b=i[j+1]*12,c=i[j+2]*12
    const dx=d[a]-d[b],dy=d[a+1]-d[b+1],dz=d[a+2]-d[b+2]
    const ex=d[a]-d[c],ey=d[a+1]-d[c+1],ez=d[a+2]-d[c+2]
    const nx=dy*ez-dz*ey,ny=dz*ex-dx*ez,nz=dx*ey-dy*ex
    const k=d[a+8]%16
    const area=Math.sqrt(nx*nx+ny*ny+nz*nz)
    const length=Math.max(dx*dx+dy*dy+dz*dz,ex*ex+ey*ey+ez*ez)
    const span=Math.max(area,length*.054)
    const m=(k===2||k===3||k===7||k===8||k===9||k===10||k===6)?254:band(span)
    hints[j/3]=m
    if(i[j]===i[j+3]&&i[j+2]===i[j+4]&&i[j]+3===i[j+5]&&i[j]+2===i[j+2]){
      j+=3
      hints[j/3]=m
    }
  }
  return hints
}
function pack(out:Index,source:Index,ids:Uint8Array|Index,limits:Uint8Array,hints:Uint8Array){
  let count=0
  for(let j=0,k=0;j<ids.length;j++,k+=3){
    if(hints[j]<limits[ids[j]])continue
    out[count++]=source[k];out[count++]=source[k+1];out[count++]=source[k+2]
  }
  return count
}

export function stage(world:any){
  const {budget,architecture}=world,faces=architecture.faces,step=7,guard=step+.35,rotationGuard=.028
  for(const e of faces.entries){
    e.hints=sizes(e.source.geometry.attributes.position.array,e.original)
    e.limits=new Uint8Array(e.mask.length)
  }
  let sample=0,mode=0
  const old=faces.update
  faces.update=function(camera:any,version:number){
    if(!mode)return old.call(this,camera,version)
    const p=camera.projectionMatrix.elements
    if(this.version===version&&this.focalX===p[0]&&this.focalY===p[5]&&sample===budget.sampleHeight&&
      this.eye.distanceToSquared(camera.position)<step**2&&Math.abs(this.rotation.dot(camera.quaternion))>.999968)return
    sample=budget.sampleHeight
    this.version=version
    this.eye.copy(camera.position)
    this.rotation.copy(camera.quaternion)
    this.focalX=p[0]
    this.focalY=p[5]
    const view=this.frustum
    view.setFromProjectionMatrix(this.matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse),camera.coordinateSystem,camera.reversedDepth)
    const matrix=camera.matrixWorldInverse.elements
    const a=-matrix[2],b=-matrix[6],c=-matrix[10],offset=-matrix[14]-guard
    const ax=Math.abs(a),ay=Math.abs(b),az=Math.abs(c)
    const pitch=2*pixels[mode]/(p[5]*sample)
    for(const {source,face,original,cuts:r,ids,mask,limits,hints} of this.entries){
      if(!source.visible)continue
      const sphere=this.sphere.copy(source.geometry.boundingSphere)
      sphere.radius+=guard+rotationGuard*(sphere.center.distanceTo(this.eye)+sphere.radius)
      if(!view.intersectsSphere(sphere))continue
      let changed=selectFaces(r,mask,this.eye,view.planes,guard,rotationGuard)
      for(let i=0,j=1;i<r.length;i+=planeStride,j++){
        let limit=255
        if(mask[j]){
          const z=a*r[i]+b*r[i+1]+c*r[i+2]+offset-ax*r[i+3]-ay*r[i+4]-az*r[i+5]
          const size=Math.max(0,z*pitch)
          limit=band(size*size)
        }
        if(limits[j]!==limit){changed=true;limits[j]=limit}
      }
      if(!changed)continue
      const g=face.geometry,index=g.index
      const n=pack(index.array,original,ids,limits,hints)
      index.clearUpdateRanges()
      if(n){index.addUpdateRange(0,n);index.needsUpdate=true}
      face.visible=n>0
      g.setDrawRange(0,n)
    }
  }
  return (m:number)=>{
    if(mode!==m){
      mode=m
      faces.version=-1
      for(const e of faces.entries)e.mask.fill(0)
    }
  }
}
