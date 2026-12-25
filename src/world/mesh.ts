// Geometry builders run in metres, with CCW front faces in a Y-up world.
import earcut from 'earcut'

export type Vec=[number,number,number]
export type XZ=[number,number]
export type Surface=[number,number,number,number]
export type GeometryPacket={data:Float32Array,indices:Uint16Array|Uint32Array,regions?:Float32Array,sphere?:[number,number,number,number],lights?:Float32Array}

// Calculate these in the geometry worker, before transfer. Three's first
// frustum test otherwise walks the entire vertex array in the render loop.
export function bounded(packet:GeometryPacket){
  const v=packet.data
  if(!v.length)return packet
  let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity,minZ=Infinity,maxZ=-Infinity
  for(let i=0;i<v.length;i+=12){
    minX=Math.min(minX,v[i]);maxX=Math.max(maxX,v[i])
    minY=Math.min(minY,v[i+1]);maxY=Math.max(maxY,v[i+1])
    minZ=Math.min(minZ,v[i+2]);maxZ=Math.max(maxZ,v[i+2])
  }
  const x=.5*(minX+maxX),y=.5*(minY+maxY),z=.5*(minZ+maxZ)
  let r=0
  for(let i=0;i<v.length;i+=12)r=Math.max(r,(v[i]-x)**2+(v[i+1]-y)**2+(v[i+2]-z)**2)
  packet.sphere=[x,y,z,Math.sqrt(r)+.03]
  return packet
}
export class Geometry {
  data:number[]=[]
  indices:number[]=[]
  push(p:Vec,n:Vec,u:number,v:number,s:Surface){
    this.data.push(p[0],p[1],p[2],n[0],n[1],n[2],u,v,s[0],s[1],s[2],s[3])
  }
  quad(a:Vec,b:Vec,c:Vec,d:Vec,s:Surface,w=1,h=1,u=0,v=0,n?:Vec){
    const base=this.data.length/12
    const normal=n??faceNormal(a,b,c)
    this.push(a,normal,u,v,s);this.push(b,normal,u,v+h,s)
    this.push(c,normal,u+w,v+h,s);this.push(d,normal,u+w,v,s)
    this.indices.push(base,base+1,base+2,base,base+2,base+3)
  }
  triangle(a:Vec,b:Vec,c:Vec,s:Surface){
    const i=this.data.length/12,n=faceNormal(a,b,c)
    this.push(a,n,0,0,s);this.push(b,n,0,1,s);this.push(c,n,1,1,s)
    this.indices.push(i,i+1,i+2)
  }
  // Points follow increasing angle on an X/Z map, i.e. clockwise from above.
  walls(outline:XZ[],y:number,h:number,s:Surface,sink=0){
    for(let i=0;i<outline.length;i++){
      const [x,z]=outline[i], [a,b]=outline[(i+1)%outline.length]
      const dx=a-x,dz=b-z,w=Math.sqrt(dx*dx+dz*dz)
      // Tiny lamp strokes, brass strips and sign strokes are real solids.
      // A coarser cutoff left small boxes with just a top and no sides.
      if(w<.0001)continue
      this.quad([x,y-sink,z],[x,y+h,z],[a,y+h,b],[a,y-sink,b],s,w,h+sink,0,-sink,[dz/w,0,-dx/w])
    }
  }
  cap(outline:XZ[],y:number,s:Surface,reverse=false){
    const pts:number[]=[],base=this.data.length/12
    const n:Vec=reverse?[0,-1,0]:[0,1,0]
    for(const [x,z] of outline){
      this.push([x,y,z],n,x,z,s)
      pts.push(x,z)
    }
    const inds=earcut(pts)
    if(!reverse)inds.reverse()
    for(const i of inds)this.indices.push(base+i)
  }
  box(x:number,y:number,z:number,w:number,h:number,d:number,s:Surface,angle=0,bottom=false){
    const ring=rectangle(x,z,w,d,angle)
    this.walls(ring,y,h,s)
    const [a,b,c,e]=ring.map(([px,pz]):Vec=>[px,y+h,pz])
    this.quad(a,e,c,b,s,w,d)
    if(bottom)this.quad([a[0],y,a[2]],[b[0],y,b[2]],[c[0],y,c[2]],[e[0],y,e[2]],s,w,d)
  }
  packet():GeometryPacket{
    return {data:new Float32Array(this.data),indices:this.data.length<65536*12?new Uint16Array(this.indices):new Uint32Array(this.indices)}
  }
}
export function faceNormal(a:Vec,b:Vec,c:Vec):Vec{
  const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2]
  const vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2]
  const x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx
  const inv=1/(Math.sqrt(x*x+y*y+z*z)||1)
  return [x*inv,y*inv,z*inv]
}
export function rectangle(x:number,z:number,w:number,d:number,angle:number):XZ[]{
  const c=Math.cos(angle),s=Math.sin(angle),a=w*c*.5,b=w*s*.5,k=-d*s*.5,l=d*c*.5
  return [[x-a-k,z-b-l],[x+a-k,z+b-l],[x+a+k,z+b+l],[x-a+k,z-b+l]]
}
export function circle(x:number,z:number,rx:number,rz:number,n:number,angle=0,offset=0):XZ[]{
  const c=Math.cos(angle),s=Math.sin(angle)
  return Array.from({length:n},(_,i)=>{
    const phi=i*2*Math.PI/n+offset,a=rx*Math.cos(phi),b=rz*Math.sin(phi)
    return [x+c*a-s*b,z+s*a+c*b]
  })
}
