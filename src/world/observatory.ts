import {innerRadius,outerRadius,disc,ringY,orrery,domeY,rotundaZ,galleryY,roofY,capY} from './sciencePark.ts'
import {row,type Auditorium,type SeatRow} from './auditorium.ts'
import {circle} from './mesh.ts'
import type {Venue} from './venues.ts'

export const courtRadius=innerRadius+.212
export const hallRadius=outerRadius-.268
export const crownRadius=15.009
export const roofExit=.712

export function scienceMuseum():Venue{
  const garden=circle(0,0,courtRadius,courtRadius,80)
  return {key:'science',site:'Science',title:'Ethiopian Science Museum',frame:disc,base:ringY,radius:68.1,
    perimeter:circle(0,0,hallRadius,hallRadius,96),
    court:{ring:garden,floors:2},footprint:{2:circle(0,rotundaZ,crownRadius,crownRadius,64)},
    levels:[0,galleryY,roofY],ceiling:capY,
    stair:{x:-12.349,z:rotundaZ-.295,w:2.269,d:8.521},
    car:{x:12.478,z:rotundaZ,w:2.679,d:2.693,h:2.422,panorama:true},
    atrium:{first:1,ring:circle(0,rotundaZ,10.482,10.482,72)},
    entries:[
      {x:0,z:outerRadius,w:5.733,h:3.941,d:3.547},
      {x:0,z:innerRadius,w:5.468,h:3.656,d:2.353,a:Math.PI},
      {x:0,z:-innerRadius,w:4.982,h:3.679,d:2.38},
      {x:0,z:-outerRadius,w:4.62,h:3.351,d:2.389,a:Math.PI},
      {x:0,y:roofY,z:rotundaZ-15.23,w:3.687,h:3.178,d:1.573,a:Math.PI},
      ...[-1,1].map(s=>({x:s*15.197*Math.sin(roofExit),y:roofY,z:rotundaZ+15.197*Math.cos(roofExit),w:3.367,h:3.123,d:1.486,a:-s*roofExit})),
    ],
    artwork:'/art/experiments.webp',projection:'/art/orbits.webp',
  }
}

export const domeRise=3.726
export const domePitch=1.131,domeRows=11
export const domeRowZ=(i:number)=>5.473-(domeRows-i-1)*domePitch
export const domeStep=(i:number)=>domeRise-(domeRows-i-1)*.324
export const domeSeam=7.034,domeRadius=16.54,domeFloor=15.996
export function theatreSeating():Auditorium{
  const rows:SeatRow[]=[]
  for(let j=0;j<domeRows;j++){
    const z=domeRowZ(j),y=domeStep(j),n=(j<2||j===10)?9:10
    const pitch=.714
    for(const s of [-1,1])rows.push(row((n*pitch/2+.736)*s,y,z,n,pitch))
  }
  return {rows,hue:0x2869a1,style:'dome'}
}
export function planetarium():Venue{
  return {key:'planetarium',site:'Planetarium',title:'Dome Theatre',frame:orrery,base:domeY,radius:18.7,hall:true,
    levels:[0,domeRise],ceiling:domeSeam+domeRadius,
    perimeter:circle(0,0,domeFloor,domeFloor,64),
    vault:{y:domeSeam,r:domeRadius},
    entries:[{x:0,z:16.284,w:3.984,h:3.483,d:3.05}],
    car:{x:-10.162,z:8.623,w:2.648,d:2.657,h:2.353,a:-Math.PI/2},
    stair:{x:0,z:10.648,w:3.447,d:6.793},
    seating:theatreSeating(),projection:'/art/orbits.webp',enclosed:true,
  }
}

export const suspended=[
  // Local centres relative to the first upper floor of the rotunda,
  // in order from the Sun to Neptune. Distances and radii are symbolic.
  [0,4.221,-.167,1.992],
  [-2.417,4.786,1.617,.316],
  [-4.372,4.185,-.815,.581],
  [3.393,3.348,.773,.789],
  [6.667,3.29,-3.817,.507],
  [-5.986,5.221,2.621,1.026],
  [6.378,5.132,.281,.881],
  [4.985,4.992,4.055,.631],
  [-4.193,4.431,4.877,.638],
]
