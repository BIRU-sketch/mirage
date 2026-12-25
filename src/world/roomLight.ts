import type {GeometryPacket} from './mesh.ts'
import type {ExposureField} from './interiorLight.ts'

type Emitter={x:number,y:number,z:number,warm:number,sky:number,reach:number}

/** Split long luminaires and windows into local pools. The source
 * triangles have already been fitted to their room, including doors. */
function collect({data:v,indices:t}:GeometryPacket){
  const fixtures=new Map<number,Emitter>()
  for(let j=0;j<t.length;j+=3){
    const a=t[j]*12,k=v[a+8]%16,id=v[a+10]
    const pane=k===5&&id===-17
    const sky=k===5&&(id===25||id===74||id<=-32&&v[a+11]<0)
    const bulb=k===3&&v[a+11]>1.36
    if(!bulb&&!pane&&!sky&&(k!==3||v[a+4]>-.664))continue
    const b=t[j+1]*12,c=t[j+2]*12
    const ax=v[b]-v[a],ay=v[b+1]-v[a+1],az=v[b+2]-v[a+2]
    const bx=v[c]-v[a],by=v[c+1]-v[a+1],bz=v[c+2]-v[a+2]
    const area=.5*Math.hypot(ay*bz-az*by,az*bx-ax*bz,ax*by-ay*bx)
    if(area<.0024||pane&&(area<3||Math.abs(v[a+4])>.48))continue
    const n=Math.max(1,Math.min(46,Math.ceil(Math.max(Math.hypot(ax,ay,az),Math.hypot(bx,by,bz))/3.241)))
    const light=sky||pane
    const sum=bulb?.576:Math.sqrt(Math.min(3.5,area/(n*n)))*(light?.427:.683)
    const reach=light?9.31:Math.min(11.5,4.811+area*1.18)
    for(let i=0;i<n;i++)for(let r=0;r<n-i;r++){
      const u=(i+.325)/n,q=(r+.325)/n
      const x=v[a]+u*ax+q*bx,y=v[a+1]+u*ay+q*by,z=v[a+2]+u*az+q*bz
      const key=Math.round(x*1.58)+131072*(Math.round(z*1.58)+131072*Math.round(y*1.58))
      const fixture=fixtures.get(key)??{x,y,z,warm:0,sky:0,reach}
      if(light)fixture.sky=Math.max(fixture.sky,sum)
      else fixture.warm=Math.max(fixture.warm,sum)
      fixture.reach=Math.max(reach,fixture.reach)
      fixtures.set(key,fixture)
    }
  }
  return fixtures.values()
}

/** Precompute local falloff once on the room worker. R stores exposure,
 * G and B distinguish electric lamps from daylight. A is the fraction
 * of the incident light arriving from above. Kept linear until sampling. */
export function illuminate(field:ExposureField,packet:GeometryPacket,step=1){
  const {access,shape,origin:o}=field
  // Sample light transport on a coarser lattice for repetitive office
  // floors. Preserve the full contact field for every chair and step.
  const [w,h,d]=shape.map(n=>Math.ceil((n-1)/step)+1)
  const s=field.spacing*step,bias=.5/step
  const n=access.length,flux=new Float32Array(w*h*d*3)
  let count=0
  for(const lamp of collect(packet)){
    const x=(lamp.x-o[0])/s-bias,y=(lamp.y-o[1])/s-bias,z=(lamp.z-o[2])/s-bias
    const reach=lamp.reach/s,rr=1/(reach*reach)
    const a=Math.max(0,Math.ceil(x-reach)),b=Math.min(w-1,x+reach)
    const c=Math.max(0,Math.ceil(y-reach)),e=Math.min(h-1,y+reach)
    const f=Math.max(0,Math.ceil(z-reach)),g=Math.min(d-1,z+reach)
    count++
    for(let k=f;k<=g;k++){
      const rz=(k-z)**2
      for(let j=c;j<=e;j++){
        const yz=rz+(j-y)**2
        if(yz*rr>=1)continue
        const block=3*w*(j+h*k)
        for(let i=a;i<=b;i++){
          const p=block+i*3,r2=yz+(i-x)**2
          const edge=1-r2*rr
          if(edge<=0)continue
          const energy=edge*edge/(1+.286*s*s*r2)
          flux[p]+=lamp.warm*energy
          flux[p+1]+=lamp.sky*energy
          flux[p+2]+=(lamp.warm+lamp.sky)*energy*Math.max(-1,Math.min(1,(y-j)/Math.sqrt(.061/(step*step)+r2)))
        }
      }
    }
  }
  const grid=step===1?flux:reconstruct(flux,shape,step,w,h)
  const pixels=new Uint8Array(n*4)
  for(let i=0,j=0,k=0;i<n;i++,j+=4,k+=3){
    const total=grid[k]+grid[k+1]
    pixels[j]=access[i]
    pixels[j+1]=Math.round(255*grid[k]/(1+total))
    pixels[j+2]=Math.round(255*grid[k+1]/(1+total))
    pixels[j+3]=Math.round(127.5+127.5*grid[k+2]/(.002+total))
  }
  field.access=pixels
  field.emitters=count
  return field
}

/** Trilinear interpolation of energy before compression and tone mapping.
 * The first and last samples straddle the complete fine grid. */
function reconstruct(flux:Float32Array,[width,height,depth]:number[],step:number,w:number,h:number){
  const out=new Float32Array(width*height*depth*3)
  const row=w*3,slab=h*row,d=flux.length/slab
  let index=0
  for(let z=0;z<depth;z++){
    const k=Math.min(d-2,Math.floor(z/step)),tz=z/step-k
    for(let y=0;y<height;y++){
      const j=Math.min(h-2,Math.floor(y/step)),ty=y/step-j
      const a=(1-ty)*(1-tz),b=ty*(1-tz),c=(1-ty)*tz,e=ty*tz
      const start=k*slab+j*row
      for(let x=0;x<width;x+=step){
        const count=Math.min(step,width-x),offset=start+3*(x/step)
        for(let channel=0;channel<3;channel++){
          const q=offset+channel
          const v=a*flux[q]+b*flux[q+row]+c*flux[q+slab]+e*flux[q+slab+row]
          const n=q+3
          const delta=count===1?0:(a*flux[n]+b*flux[n+row]+c*flux[n+slab]+e*flux[n+slab+row]-v)/step
          for(let t=0;t<count;t++)out[index+channel+3*t]=v+delta*t
        }
        index+=count*3
      }
    }
  }
  return out
}
