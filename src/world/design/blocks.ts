import {slab} from './circulation.ts'
import {outline} from '../storeys.ts'
import {rectangle,type Geometry,type Surface,type Vec,type XZ} from '../mesh.ts'
import {walls as drawWalls} from '../storefront.ts'
import {pushWalls} from '../visibility.ts'
import type {Building} from '../massing.ts'
import type {Relief} from '../geo.ts'
import {foldedRoof} from './fold.ts'
import {roofForms} from './roofs.ts'

export function extrude(m:Geometry,b:Building,edges:number[],relief:Relief,openings:XZ[][]=[]){
  const {x,y,z,w,d,a,h,pitch,seed,kind,roof}=b
  const points=b.ring.length?b.ring:rectangle(x,z,w,d,a)
  const style:Surface=[kind,b.level?-b.level:roof,seed,h]
  const folded=pitch>0&&b.ring.length>0
  if(!folded||kind>=4)drawWalls(m,b,points,style,relief)
  pushWalls(edges,points,y-b.sink,y+h)
  const top=y+h
  if(!pitch){
    slab(m,points,openings,top,style)
  }else if(folded){
    foldedRoof(m,b,style)
  }else{
    const [p,q,r,s]=rectangle(x,z,w+.46,d+.48,a).map(([u,v]):Vec=>[u,top,v])
    const len=w*.5-(roof===2?d*.3:.04)
    const l:Vec=[x-len*Math.cos(a),top+pitch,z-len*Math.sin(a)]
    const right:Vec=[2*x-l[0],l[1],2*z-l[2]]
    m.quad(p,l,right,q,style,w,d*.5)
    m.quad(r,right,l,s,style,w,d*.5)
    const gable:Surface=roof===2?style:[14,1,seed,pitch]
    m.triangle(s,l,p,gable);m.triangle(q,right,r,gable)
  }
  if(!roof)roofForms(m,b,points)
}

/** Only the exposed annulus is a terrace. The old unbroken caps ran
 * through every apartment and sealed the stair and elevator shafts. */
export function extrudeTiers(m:Geometry,parts:Building[],edges:number[],terrain:Relief){
  for(const piece of parts){
    const y=piece.y+piece.h
    const next=piece.terrace?parts.filter(b=>Math.abs(b.y-y)<.006).map(outline):[]
    extrude(m,piece,edges,terrain,next)
  }
}
