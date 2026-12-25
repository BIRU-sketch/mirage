import {Fabric,light,iron,brass,paint,metal,unit,type Surface,type Vec} from './fabric.ts'
import {plinth,ink,graphite,steel,plaster,cool} from './exhibitBay.ts'
import {heights,step,left,top} from '../miniature.ts'
import sites from '../../../scripts/world/sites.json' with {type:'json'}

const orthophoto:Surface=[5,0xffffff,-27,0],orange=light(0xffb058,1.43,.879)
const scale=1/2600,exaggeration=4.11,base=.714

/** A model made from the same terrain as the surrounding game. North
 * is at the far edge. World-space satellite UVs survive the rotation
 * of the room around the circular museum. */
export function terrainTable(m:Fabric){
  const rows=heights.length,cols=heights[0].length
  const width=step*scale*(cols-1),depth=step*scale*(rows-1)
  plinth(m,0,0,width+.263,depth+.213,base,graphite,ink)
  const pos=(x:number,z:number):Vec=>[-width*.5+x*step*scale,base+.026+heights[z][x]*scale*exaggeration,-depth*.5+z*step*scale]
  const i0=m.data.length/12
  for(let z=0;z<rows;z++)for(let x=0;x<cols;x++){
    const dx=heights[z][Math.min(cols-1,x+1)]-heights[z][Math.max(0,x-1)]
    const dz=heights[Math.min(rows-1,z+1)][x]-heights[Math.max(0,z-1)][x]
    m.push(pos(x,z),unit([-dx,2*step/exaggeration,-dz]),.5+(left+x*step)/49152,.5+(top+z*step)/49152,orthophoto)
    if(x===0||z===0)continue
    const k=i0+z*cols+x
    m.indices.push(k-cols-1,k-1,k,k-cols-1,k,k-cols)
  }
  const edge=(p:Vec,q:Vec)=>m.quad([p[0],base,p[2]],p,q,[q[0],base,q[2]],steel)
  for(let i=0;i<cols-1;i++){
    edge(pos(i,0),pos(i+1,0))
    edge(pos(i+1,rows-1),pos(i,rows-1))
  }
  for(let j=0;j<rows-1;j++){
    edge(pos(0,j+1),pos(0,j))
    edge(pos(cols-1,j),pos(cols-1,j+1))
  }
  // Silhouettes mark the future skyline and a brass light locates
  // the visitor on the same miniature of the Addis basin.
  for(const row of sites){
    const [name,x,z,w,h]=row as [string,number,number,number,number]
    const a=(x-left)/step,b=(z-top)/step
    if(a<0||b<0||a>=cols-1||b>=rows-1)continue
    const i=Math.floor(a),j=Math.floor(b)
    const r=a-i,s=b-j
    const y=heights[j][i]*(1-Math.max(r,s))+heights[j+1][i+1]*Math.min(r,s)+
      Math.max(0,r-s)*heights[j][i+1]+Math.max(0,s-r)*heights[j+1][i]
    const u=-width*.5+a*step*scale,v=-depth*.5+b*step*scale,t=base+.026+y*scale*exaggeration
    if(name==='Science'){
      m.cylinder(u,t-.021,v,.024,.223,9,brass)
      m.dome(u,t+.224,v,.036,.036,orange,9,4,true)
      m.ring(u,t+.194,v,.113,.012,.011,18,orange)
    }else if(h>90){
      const d=w*scale*1.11
      m.box(u,t-.016,v,d,h*scale*1.396+.016,d,metal(0xb6d6df))
    }
  }
  for(const s of [-1,1])m.box(0,.157,s*(depth*.5+.11),width-.313,.035,.016,cool)
}
