// Local tangent approximation near Addis, WGS84. The renderer works in metres.
// North is -Z. Y zero is 2200 m above sea level to keep local vertex values small.
export const DATUM = 2200
export const LAT = 8.98, LON = 38.76, EAST = 109962, NORTH = 110601
export const EXTENT = 20480, OUTER = 24576, TILE = 512
export type Point = { x: number; z: number }
export const toWorld = (lat: number, lon: number) => ({ x:(lon-LON)*EAST, z:(LAT-lat)*NORTH })
export const toGeo = (x: number, z: number) => ({ lat:LAT-z/NORTH, lon:LON+x/EAST })
export const clamp = (v:number,min:number,max:number) => Math.min(max, Math.max(min,v))
export const radians = Math.PI/180
export const degrees = 180/Math.PI
export const wrap = (value:number, max:number) => ((value%max)+max)%max
export const smooth = (a:number, b:number, value:number) => {
  const t=clamp((value-a)/(b-a),0,1)
  return t*t*(3-2*t)
}
export function inside(x:number,z:number,poly:number[][]) {
  let hit=false
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){
    const a=poly[i],b=poly[j]
    if((a[1]>z)!==(b[1]>z) && x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0]) hit=!hit
  }
  return hit
}
export class Relief {
  readonly samples:Float32Array
  constructor(data:ArrayBuffer){
    if(data.byteLength!==1537*1537*2) throw new Error('Incorrect relief grid size')
    const samples=new Uint16Array(data)
    this.samples=new Float32Array(samples.length)
    for(let i=0;i<samples.length;i++)this.samples[i]=samples[i]*.05+1600-DATUM
  }
  at(x:number,z:number){
    const u=clamp(x/32+768,0,1535.9999)
    const v=clamp(z/32+768,0,1535.9999)
    const i=u|0,j=v|0,a=u-i,b=v-j,k=j*1537+i,h=this.samples
    // Match the terrain's triangles exactly, including their NW-SE diagonal.
    return a>b ? h[k]*(1-a)+h[k+1]*(a-b)+h[k+1538]*b
               : h[k]*(1-b)+h[k+1537]*(b-a)+h[k+1538]*a
  }
}
