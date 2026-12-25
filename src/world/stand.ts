import {smooth} from './geo.ts'

/** Upper bound for the surviving prefix of a shuffled 512 m tree tile.
 * The vertex shader makes the final decision using the precise root and
 * rank. Even planted courtyards fit inside the same horizontal bound. */
export function treeCount(count:number,density:number,dx:number,dz:number,height:number,radius:number){
  const x=Math.max(0,Math.abs(dx)-256),z=Math.max(0,Math.abs(dz)-256)
  const d=Math.sqrt(x*x+z*z+height*height)
  if(d>=radius||!density)return 0
  const share=1-smooth(.19,1,d/radius)
  return Math.min(count,Math.ceil(count*density*share*share))
}

/** Shadows fade at the individual root, regardless of the outline of its
 * host tile. The CPU may skip a complete stand only beyond this distance. */
export const shadowLimit=1250

/** The light map can outlive the geometry stream. A cached slice of
 * foliage is useful over small changes, but its surviving prefix also
 * depends on the observer height, radius and quality. Track accumulated
 * changes from the last invalidation, independently of tile downloads. */
export class StandHistory{
  private x=Infinity
  private z=Infinity
  private alt=0
  private density=0
  private radius=0
  changed(x:number,z:number,alt:number,density:number,radius:number){
    const active=alt<shadowLimit
    const change=this.x===Infinity||active!==(this.alt<shadowLimit)||active&&(
      (x-this.x)**2+(z-this.z)**2+(alt-this.alt)**2>=72**2||
      Math.abs(density-this.density)>.049||Math.abs(radius-this.radius)>105
    )
    if(change){
      this.x=x;this.z=z;this.alt=alt;this.radius=radius;this.density=density
    }
    return change
  }
}
