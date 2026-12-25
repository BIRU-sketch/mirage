/** Mid-distance building ranges. A range never straddles a level of
 * detail. The same packed records still drive the atlas and shadows. */
export const sectorStride=8
export function sectorAt(x:number,z:number){
  return Math.floor(x/84)+1024*Math.floor(z/84)
}
export function sectors(data:Float32Array,counts:number[]){
  const packed:number[]=[]
  let k=0
  for(const end of counts){
    while(k<end){
      const start=k
      const id=sectorAt(data[k*12],data[k*12+2])
      let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity,z0=Infinity,z1=-Infinity
      while(k<end){
        const i=k*12,x=data[i],y=data[i+1],z=data[i+2]
        if(sectorAt(x,z)!==id)break
        const w=data[i+4]*.5,d=data[i+5]*.5,c=Math.abs(data[i+6]),s=Math.abs(data[i+7])
        const u=w*c+s*d,v=w*s+c*d
        const sink=Math.floor(data[i+11]/16),pitch=data[i+11]-16*sink
        x0=Math.min(x0,x-u);x1=Math.max(x1,x+u)
        z0=Math.min(z0,z-v);z1=Math.max(z1,z+v)
        y0=Math.min(y0,y-sink);y1=Math.max(y1,y+data[i+3]+pitch)
        k++
      }
      packed.push((x0+x1)*.5,(y0+y1)*.5,(z0+z1)*.5,
        (x1-x0)*.5+.09,(y1-y0)*.5+.09,(z1-z0)*.5+.09,start,k-start)
    }
  }
  return new Float32Array(packed)
}
