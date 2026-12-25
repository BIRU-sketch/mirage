import type {BufferGeometry,Group} from 'three'
import {Mesh} from 'three'

// Project roof and landscape triangles from the same world-space shell
// used for flight. Cache paths lazily. Using consistent winding allows the
// non-zero fill rule to union overlapping roofs without internal strokes.
const fill=['#435759','#869188','#905f54','#497354','#516e61','#335f75','#9caaac','#7b9696']
type Ink=Map<number,Path2D>
function sheet(geometry:BufferGeometry){
  const paths:Ink=new Map()
  const indices=geometry.index!.array
  const {position:p,style:s,normal:n}=geometry.attributes
  for(let i=0;i<indices.length;i+=3){
    const a=indices[i],b=indices[i+1],c=indices[i+2]
    if(n.getY(a)<.04)continue
    const k=s.getX(a)%16
    if(k===3||k===7)continue
    const x=p.getX(a),z=p.getZ(a)
    const u=p.getX(b),v=p.getZ(b)
    const xx=p.getX(c),zz=p.getZ(c)
    const area=(u-x)*(zz-z)-(v-z)*(xx-x)
    if(Math.abs(area)<.16)continue
    let layer=k===6?0:k===4?3:k===8?5:k===1?6:k===2||k===9?7:1
    if(k===5){
      const color=s.getY(a)
      if(color===0xa34e38)layer=2
      if(color===0x49813c||s.getZ(a)===1)layer=4
    }
    let path=paths.get(layer)
    if(!path){path=new Path2D();paths.set(layer,path)}
    path.moveTo(x,z)
    if(area>0){path.lineTo(u,v);path.lineTo(xx,zz)}
    else {path.lineTo(xx,zz);path.lineTo(u,v)}
    path.closePath()
  }
  return paths
}

export class LandmarkPlans{
  private sheets=new Map<BufferGeometry,Ink>()
  private sites:BufferGeometry[]=[]
  add(sites:Group){
    for(const object of sites.children){
      if(object instanceof Mesh&&object.userData.plan)this.sites.push(object.geometry)
    }
  }
  draw(g:CanvasRenderingContext2D,left:number,top:number,right:number,bottom:number){
    for(const geometry of this.sites){
      const {center,radius}=geometry.boundingSphere!
      if(center.x+radius<left||center.z+radius<top||center.x-radius>right||center.z-radius>bottom)continue
      let paths=this.sheets.get(geometry)
      if(!paths){paths=sheet(geometry);this.sheets.set(geometry,paths)}
      for(let i=0;i<fill.length;i++){
        const path=paths.get(i)
        if(!path)continue
        g.fillStyle=fill[i]
        g.fill(path)
      }
    }
  }
}

