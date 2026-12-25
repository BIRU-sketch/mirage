import {radians,type Relief} from './geo.ts'
import type {XZ} from './mesh.ts'

/** A building survey in metres. The local +v direction faces the main
 * entrance. Keep the same transform for the draft, roads and camera. */
export class SiteFrame{
  readonly a:number
  readonly c:number
  readonly s:number
  readonly x:number
  readonly z:number
  readonly angle:number
  constructor(x:number,z:number,angle:number){
    this.x=x;this.z=z;this.angle=angle
    this.a=angle*radians
    this.c=Math.cos(this.a);this.s=Math.sin(this.a)
  }
  at(u:number,v:number):XZ{return [this.x+this.c*u-this.s*v,this.z+this.s*u+this.c*v]}
  u(x:number,z:number){return (x-this.x)*this.c+(z-this.z)*this.s}
  v(x:number,z:number){return (z-this.z)*this.c-(x-this.x)*this.s}
  path(row:XZ[]):XZ[]{return row.map(([u,v])=>this.at(u,v))}
  ground(h:Relief,u:number,v:number){return h.at(...this.at(u,v))}
}
