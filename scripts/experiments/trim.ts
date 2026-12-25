type Index=Uint16Array|Uint32Array
const steps=48
const band=(area:number)=>Math.max(0,Math.min(steps-1,Math.floor(21-Math.log2(Math.max(area,1e-6))*2)))
export function rank(data:Float32Array,indices:Index){
  const i=indices,d=data
  const bins=new Uint8Array(i.length/3)
  const ranges=new Uint32Array(steps)
  let x0=1e9,y0=1e9,z0=1e9,x1=-1e9,y1=-1e9,z1=-1e9
  for(let j=0;j<d.length;j+=12){
    x0=Math.min(x0,d[j]);y0=Math.min(y0,d[j+1]);z0=Math.min(z0,d[j+2])
    x1=Math.max(x1,d[j]);y1=Math.max(y1,d[j+1]);z1=Math.max(z1,d[j+2])
  }
  for(let j=0;j<i.length;j+=3){
    const a=i[j]*12,b=i[j+1]*12,c=i[j+2]*12
    const dx=d[a]-d[b],dy=d[a+1]-d[b+1],dz=d[a+2]-d[b+2]
    const ex=d[a]-d[c],ey=d[a+1]-d[c+1],ez=d[a+2]-d[c+2]
    const nx=dy*ez-dz*ey,ny=dz*ex-dx*ez,nz=dx*ey-dy*ex
    const k=d[a+8]%16
    const area=Math.sqrt(nx*nx+ny*ny+nz*nz)
    const length=Math.max(dx*dx+dy*dy+dz*dz,ex*ex+ey*ey+ez*ez)
    const span=Math.max(area,length*.054)
    const m=(k===3||k===7||k===8||k===10)?0:band(span)
    bins[j/3]=m
    ranges[m]+=3
    if(i[j]===i[j+3]&&i[j+2]===i[j+4]){
      j+=3
      bins[j/3]=m
      ranges[m]+=3
    }
  }
  const output=new (i.constructor as typeof Uint16Array)(i.length)
  let base=0
  for(let j=0;j<steps;j++){
    const count=ranges[j]
    ranges[j]=base
    base+=count
  }
  for(let j=0;j<i.length;j+=3){
    const k=bins[j/3],q=ranges[k]
    output[q]=i[j];output[q+1]=i[j+1];output[q+2]=i[j+2]
    ranges[k]+=3
  }
  return {ranges,indices:output,x0,y0,z0,x1,y1,z1}
}
export function count(r:ReturnType<typeof rank>,pos:{x:number,y:number,z:number},pitch:number){
  const u=Math.max(0,r.x0-pos.x,pos.x-r.x1),v=Math.max(0,r.y0-pos.y,pos.y-r.y1),w=Math.max(0,r.z0-pos.z,pos.z-r.z1)
  return r.ranges[band((u*u+v*v+w*w)*pitch*pitch)]
}
