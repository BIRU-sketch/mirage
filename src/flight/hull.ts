import type {GeometryPacket} from '../world/mesh.ts'

/** Compact, stackless BVH. Each leaf references consecutive triangles of
 * the ORIGINAL index buffer. The renderer, picking and collision can all use
 * one building description, including non-convex courtyards and roof pitches.
 * Zero count = branch. Its offset skips the entire subtree when it misses. */
const leaf=12
export type Hull={data:GeometryPacket['data'],indices:GeometryPacket['indices'],bounds:Float32Array}

export function hullIndex({data:v,indices}:GeometryPacket):Float32Array{
  const count=Math.ceil(indices.length/(3*leaf))
  if(!count)return new Float32Array(0)
  const boxes=new Float32Array(count*8),order=new Uint32Array(count)
  const out=new Float32Array((count*2-1)*8)
  for(let n=0;n<count;n++){
    const k=n*8
    const begin=n*3*leaf,end=Math.min(indices.length,begin+3*leaf)
    let x=Infinity,y=Infinity,z=Infinity,u=-Infinity,h=-Infinity,w=-Infinity
    for(let i=begin;i<end;i++){
      const j=12*indices[i],a=v[j],b=v[j+1],c=v[j+2]
      x=Math.min(x,a);y=Math.min(y,b);z=Math.min(z,c)
      u=Math.max(u,a);h=Math.max(h,b);w=Math.max(w,c)
    }
    boxes[k]=x;boxes[k+1]=y;boxes[k+2]=z
    boxes[k+3]=u;boxes[k+4]=h;boxes[k+5]=w
    boxes[k+6]=begin;boxes[k+7]=end-begin
    order[n]=k
  }
  let write=0
  function node(start:number,end:number,depth:number){
    const offset=write
    write+=8
    if(end-start===1){
      const j=order[start]
      for(let a=0;a<8;a++)out[offset+a]=boxes[j+a]
      return
    }
    let x=Infinity,y=Infinity,z=Infinity,u=-Infinity,h=-Infinity,w=-Infinity
    for(let n=start;n<end;n++){
      const j=order[n]
      x=Math.min(x,boxes[j]);y=Math.min(y,boxes[j+1]);z=Math.min(z,boxes[j+2])
      u=Math.max(u,boxes[j+3]);h=Math.max(h,boxes[j+4]);w=Math.max(w,boxes[j+5])
    }
    out[offset]=x;out[offset+1]=y;out[offset+2]=z
    out[offset+3]=u;out[offset+4]=h;out[offset+5]=w
    const axis=u-x>h-y?(u-x>w-z?0:2):(h-y>w-z?1:2)
    const mid=out[offset+axis]+out[offset+axis+3]
    let split=start
    if(depth<24){
      for(let n=start;n<end;n++){
        const k=order[n],i=k+axis
        if(boxes[i]+boxes[i+3]<mid){
          order[n]=order[split];order[split++]=k
        }
      }
    }
    if(split===start||split===end)split=(start+end)>>1
    node(start,split,depth+1)
    node(split,end,depth+1)
    out[offset+6]=write
  }
  node(0,count,0)
  return out
}
export function hull(p:GeometryPacket,bounds=hullIndex(p)):Hull{
  return {data:p.data,indices:p.indices,bounds}
}
