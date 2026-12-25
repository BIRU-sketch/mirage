import {Fabric,type Vec,type XZ,type Surface,plus,unit,cross,TAU,paint,metal,light} from '../fabric.ts'

export const shell:Surface=[10,0,0,0]
export const accent:Surface=[11,0,0,0]
export const gasket=paint(0x18191a),groove=paint(0x202124)
export const tread:Surface=[21,0x252324,0,0]
export const vents:Surface=[25,0x232326,0,0]
export const satin=metal(0x434749,.25),chrome=metal(0xa3aaae,.72)
export const main=light(0xd0e8f4,2.7,.09),low=light(0xf6ecdc,4.7,.133)
export const stop=light(0xe00803,2.73,-.057),reflex=metal(0x850a09,.43),amber=light(0xe28d2b,1.56,.11)
export const glazing=(slot:number,dir=1):Surface=>[22,0x1c262d,slot,dir]
export const seq=(n:number,start=0,end=1)=>Array.from({length:n+1},(_,j)=>start+(end-start)*j/n)
export const blend=(a:number,b:number,f:number)=>a+(b-a)*f
export type PointAt=(u:number,v:number)=>Vec
export type UV=(u:number,v:number,p:Vec)=>XZ

/** A regular surface with shared vertices and smooth normals. Row and
 * column coordinates need not be uniform. Hard breaks use adjacent
 * patches with coincident boundary vertices. */
export function grid(m:Fabric,us:number[],vs:number[],position:PointAt,s:Surface,flip=false,map?:UV,loop=false){
  const base=m.data.length/12
  const w=us.length,h=vs.length
  const points:Vec[]=[]
  for(const v of vs)for(const u of us)points.push(position(u,v))
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const k=i+j*w,p=points[k]
    const a=points[i===0?(loop?k+w-2:k):k-1],b=points[i===w-1?(loop?k-w+2:k):k+1]
    const c=points[j?k-w:k],d=points[j===h-1?k:k+w]
    let n=unit(cross(plus(b,a,-1),plus(d,c,-1)))
    if(flip)n=[-n[0],-n[1],-n[2]]
    const [u,v]=map?map(us[i],vs[j],p):[us[i],vs[j]]
    m.push(p,n,u,v,s)
    if(i===0||j===0)continue
    const r=base+k
    if(flip)m.indices.push(r-w-1,r-1,r,r-w-1,r,r-w)
    else m.indices.push(r-w-1,r-w,r,r-w-1,r,r-1)
  }
}

export function trim(m:Fabric,list:Vec[],size:number,s:Surface,faces=4){
  for(let i=1;i<list.length;i++)m.rod(list[i-1],list[i],size,s,faces)
}

export function plate(m:Fabric,side:number,x:number,y:number,service:boolean|number=false,width=.485){
  m.box(x,y-.011,0,.037,width*.288+.022,width+.021,gasket)
  m.sign(x+side*.022,y,0,width,width*.288,[23,0xf6eee1,Number(service),0],-side*Math.PI*.5)
}

// The side wall continues around the shoulder into a recessed hub.
// UV rotation is performed in the vertex shader using lane distance.
export function tyre(m:Fabric,x:number,k:number,edge:number,r:number,style:number,segments=26){
  const y=r-.016
  const path=seq(segments,0,TAU)
  const barrel=[[-.707,.949],[-.622,1],[-.143,1],[-.063,.979]]
  const rim=[[-.063,.979],[0,.877],[-.009,.798],[-.022,.736],[-.07,.654],[-.025,.149]]
  const make=(profile:number[][],finish:Surface)=>{
    grid(m,path,profile.map((_,i)=>i),(t,j)=>{
      const [recess,radius]=profile[j]
      return [x+r*radius*Math.cos(t),y+r*radius*Math.sin(t),k*(edge+recess*r)]
    },finish,k<0,(_,__,[u,v])=>[(u-x)/r,(v-y)/r],true)
  }
  make(barrel,tread)
  const disk:Surface=[20,0,style,r]
  make(rim,disk)
  for(let j=0;j<segments;j++){
    const base=m.data.length/12
    for(const f of [-1,j,j+1]){
      const u=f<0?0:Math.cos(path[f])*.149,v=f<0?0:Math.sin(path[f])*.149
      m.push([x+u*r,y+v*r,k*(edge-(f<0?.018:.025)*r)],[0,0,k],u,v,disk)
    }
    m.indices.push(base,base+(k>0?1:2),base+(k>0?2:1))
  }
  m.rod([x,y,k*(edge-.76*r)],[x,y,k*(edge-.682*r)],r*1.93,gasket,12,r*1.93,true)
}
