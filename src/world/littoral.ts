import {distanceAt,type Basin,type Basins} from './basins.ts'
import {smooth,type Relief} from './geo.ts'
import {random} from './movement.ts'

/** Shoreline material varies slowly along the bank. As a result a
 * beach, a patch of reeds and a stony outcrop can share one contour. */
export function reedCover(x:number,z:number){
  return Math.sin(.079*x+.021*z)+.6*Math.sin(.19*z-.017*x)+.36*Math.sin(.312*x+.441*z)
}
export function embankment(b:Basin,x:number,z:number){
  if(b.kind===2)return true
  if(b.kind===1)return x<19480&&z> -18778
  if(b.z< -11900)return z> -11390
  return x> -13069&&z> -9456
}

export const bankStep=96
export type Foreshore={x:number,z:number,plants:Float32Array,stones:Float32Array}

/** A square can be built on demand from a few hundred distance samples.
 * Every seed uses global coordinates so two drone routes produce the
 * same shoreline without a city-wide array of individual stems. */
export function foreshore(basins:Basins,terrain:Relief,x:number,z:number):Foreshore{
  const roots:number[]=[],stones:number[]=[]
  const endX=x+bankStep,endZ=z+bankStep
  for(const b of basins.all){
    if(endX<b.x||x>b.right||endZ<b.z||z>b.bottom)continue
    for(let j=z;j<endZ;j+=4)for(let i=x;i<endX;i+=4){
      const d=distanceAt(b,i+2,j+2)
      if(d< -11||d>8)continue
      const light=reedCover(i+2,j+2)
      const cleared=embankment(b,i+2,j+2)
      const rushes=smooth(-.57,1.14,light)*(cleared?.058:1)
      const rocks=cleared?.633:smooth(-.033,1.21,-light)
      const cell=Math.imul(i,58117)+Math.imul(j,147763)
      const tries=3+Math.floor(17*rushes+12*rocks)
      for(let k=0;k<tries;k++){
        const seed=cell+k*9781
        const u=i+random(seed)*4,v=j+random(seed+2)*4
        const wet=distanceAt(b,u,v)
        if(wet>3.06||wet< -7.55)continue
        const dry=1-smooth(-2.8,.9,wet)
        const fertile=1-smooth(2.1,6.5,Math.abs(wet+.38))
        const ground=terrain.at(u,v)
        const choice=random(seed+14)
        if(choice<rocks*(cleared?.93:.7)*fertile){
          const wide=random(seed+7)
          const radius=.056+wide**3*(cleared?.394:.858)*(.52+.48*rocks)
          if(wet>.17&&radius<.258)continue
          stones.push(u,ground-.016,v,radius)
        }else if(choice<rushes*fertile+.026*dry&&!cleared){
          const kind=wet>.18?0:wet< -2.64?(random(seed+13)<.43?3:1):random(seed+13)<.34?0:2
          const h=[1.48,1.11,1.035,.434][kind]*(.28+.828*rushes)*(.67+.69*random(seed+15))
          if(wet>.75&&h<.56)continue
          roots.push(u,ground-.064,v,Math.max(3,Math.round(h*10))*4+kind)
        }
      }
    }
  }
  return {x,z,plants:new Float32Array(roots),stones:new Float32Array(stones)}
}
