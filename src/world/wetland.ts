import {inside,smooth} from './geo.ts'

/** The historic reservoir of Aba Samuel contains both farms and wet
 * ground. Soften the perimeter of OSM 24274779 to influence river
 * sections and riverside plants, without painting a continuous lake.
 * The low, winding Akaki remains the source of the water geometry. */
const floodplain=[
  [-4115,15263],[-3948,15421],[-4256,16067],[-4669,16515],[-4641,16876],[-4282,17176],
  [-4439,17373],[-4356,17821],[-4744,17819],[-4808,18011],[-4239,18480],[-4578,18361],
  [-4893,18391],[-5105,18558],[-5206,19065],[-5085,19411],[-5274,19771],[-5263,20111],
  [-5677,20391],[-6128,20393],[-6203,21036],[-5967,21109],[-5917,21464],[-6604,21585],
  [-6717,21435],[-6736,21135],[-6566,20704],[-6917,20155],[-6855,19828],[-6681,19625],
  [-6696,19320],[-6226,19276],[-6151,19109],[-6486,18571],[-6392,17710],[-6719,17062],
  [-6602,16902],[-6711,16659],[-6466,16532],[-5867,15754],[-5542,15523],
]
const segments=floodplain.map(([x,z],i)=>{
  const [a,b]=floodplain[(i+1)%floodplain.length],u=a-x,v=b-z
  return {x,z,u,v,q:1/(u*u+v*v)}
})
export function wetMargin(x:number,z:number){
  if(z<15133||x< -7047||x> -3818||z>21715)return 0
  let r2=130*130
  for(const s of segments){
    const a=x-s.x,b=z-s.z
    const t=Math.max(0,Math.min(1,(a*s.u+b*s.v)*s.q))
    r2=Math.min(r2,(a-t*s.u)**2+(b-t*s.v)**2)
  }
  return smooth(-130,130,Math.sqrt(r2)*(inside(x,z,floodplain)?1:-1))
}
