import type {GeometryPacket} from './mesh.ts'

type Patch={x0:number,x1:number,y0:number,y1:number,z0:number,z1:number,tris:number[]}

/** Order local detail indices by small spatial patch in the mesh worker.
 * Every triangle retains its original flat attributes and winding. Bounds
 * cover all three endpoints even for a long cable crossing multiple cells.
 */
export function cluster(packet:GeometryPacket,size=48):GeometryPacket{
  const {indices,data}=packet
  if(indices.length<450)return packet
  const bins=new Map<number,Patch>()
  for(let j=0;j<indices.length;j+=3){
    const a=indices[j]*12,b=indices[j+1]*12,c=indices[j+2]*12
    const x0=Math.min(data[a],data[b],data[c]),x1=Math.max(data[a],data[b],data[c])
    const y0=Math.min(data[a+1],data[b+1],data[c+1]),y1=Math.max(data[a+1],data[b+1],data[c+1])
    const z0=Math.min(data[a+2],data[b+2],data[c+2]),z1=Math.max(data[a+2],data[b+2],data[c+2])
    const id=Math.floor((x0+x1)*.5/size)+2048*Math.floor((z0+z1)*.5/size)
    let target=bins.get(id)
    if(!target){
      target={x0,x1,y0,y1,z0,z1,tris:[]};bins.set(id,target)
    }else{
      target.x0=Math.min(target.x0,x0);target.x1=Math.max(target.x1,x1)
      target.y0=Math.min(target.y0,y0);target.y1=Math.max(target.y1,y1)
      target.z0=Math.min(target.z0,z0);target.z1=Math.max(target.z1,z1)
    }
    target.tris.push(indices[j],indices[j+1],indices[j+2])
  }
  const ranges=new Float32Array(bins.size*6)
  let offset=0,slot=0
  for(const {x0,x1,y0,y1,z0,z1,tris} of bins.values()){
    indices.set(tris,offset)
    ranges[slot++]=(x0+x1)*.5;ranges[slot++]=(y0+y1)*.5;ranges[slot++]=(z0+z1)*.5
    ranges[slot++]=.5*Math.hypot(x1-x0,y1-y0,z1-z0)+.5
    ranges[slot++]=offset;ranges[slot++]=tris.length
    offset+=tris.length
  }
  packet.regions=ranges
  return packet
}

