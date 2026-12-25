import {interpolate} from '../vertical.ts'
import {metal,type Fabric,type Surface} from './fabric.ts'
import {floorPlate,type Venue} from '../venues.ts'
import {carve} from './openings.ts'
import {crystal} from './exhibition.ts'
import {dark} from './offices.ts'

const gold=metal(0xc6a375,.581)

/** The reverse side of the street facade. Cut reveals before laying the
 * finish so that the threshold stays continuous between adjacent rooms. */
export function skin(m:Fabric,v:Venue,i:number,h:number,trim:Surface=gold,wall:Surface=crystal){
  const start=m.indices.length
  const edge=floorPlate(v,i).slice().reverse()
  if(v.tower?.end&&i>=v.tower.podium){
    const head=(i+1<v.levels.length?floorPlate(v,i+1):v.tower.end).slice().reverse()
    const sill=interpolate(edge,head,.18/h),rail=interpolate(edge,head,1-.274/h)
    m.link(edge,0,sill,.18,dark)
    m.link(sill,.18,rail,h-.274,wall)
    m.link(rail,h-.274,head,h+.294,trim)
  }else{
    m.walls(edge,0,.177,dark)
    m.walls(edge,.174,h-.224,wall)
    m.walls(edge,h-.097,.37,trim)
  }
  for(const g of v.entries){
    const y=(g.y??0)-v.levels[i]
    if(y<h&&y+g.h>0)carve(m,{...g,y:y-.008,a:g.a??0},start)
  }
}

/** Slim, solid-glass fall protection with a dark pressed cap rail. */
export function clearRail(m:Fabric,x:number,z:number,u:number,v:number,y=.019,h=1.083,trim=dark){
  const a=Math.atan2(v-z,u-x),cx=(x+u)/2,cz=(z+v)/2,w=Math.hypot(u-x,v-z)
  m.box(cx,y,cz,w,.09,.092,trim,a)
  m.box(cx,y+.084,cz,w,h-.124,.026,crystal,a)
  m.box(cx,y+h-.043,cz,w+.017,.052,.063,trim,a,true)
  const n=Math.ceil(w/1.67)
  for(let j=0;j<n;j++)m.box(x+(u-x)*j/n,y,z+(v-z)*j/n,.016,h,.035,trim,a)
}
