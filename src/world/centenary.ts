import {court,plinth} from './jubilee.ts'
import {SiteFrame} from './siteFrame.ts'
import {rectangle,type XZ} from './mesh.ts'
import type {Venue} from './venues.ts'

const main=new SiteFrame(...court)
const low=161.919
export const south=-25.74,north=25.74
export const ceremonial=plinth+.314-low,apartments=plinth+6.429-low
export const grandOpening=rectangle(south,-2.677,10.628,11.562,0)
export const terraceDoor=55.886

/** Match each step of the existing exterior. The two single-storey
 * returns are deliberately absent above the reception level. */
export function stateRooms(wings=true):XZ[]{
  const path:XZ[]=[[-70.117,-3.975],[-62.978,-3.975],[-62.978,-6.881],[-34.88,-6.881],
    [-34.88,-3.975],[-34.312,-3.975],[-34.312,-11.934],[-10.784,-11.934],[-10.784,-3.975],
    [10.711,-3.975],[10.711,-19.213],[41.591,-19.213],[41.591,-30.704],[70.102,-30.704]]
  if(wings)path.push([70.102,-.832],[81.512,-.832],[81.512,9.539],[70.102,9.539])
  path.push([70.102,13.413],[-70.117,13.413])
  if(wings)path.push([-70.117,9.56],[-100.171,9.56],[-100.171,-1.022],[-70.117,-1.022])
  return path
}

export function jubileeMuseum():Venue{
  const terrace=rectangle(55.8465,-23.808,28.511,13.792,0)
  return {
    key:'palace',title:'National Palace',site:'National Palace',frame:main,
    base:low,levels:[0,ceremonial,apartments],ground:1,enclosed:true,radius:103,ceiling:plinth+11.766-low,
    perimeter:stateRooms(),footprint:{0:terrace,2:stateRooms(false)},
    entries:[
      ...[north,south].map(x=>({x,y:ceremonial,z:13.773,w:1.89,h:3.669,d:1.961})),
      {x:terraceDoor,z:-30.976,a:Math.PI,w:3.073,h:2.321,d:1.726},
    ],
    // Recess the intersecting plaster shells only at the height at
    // which they actually meet. Preserve the two lower roof lines.
    voids:[
      {x:55.844,z:-23.833,w:28.768,d:13.963,h:3.233},
      {x:0,y:ceremonial,z:4.716,w:140.407,d:17.673,h:11.594},
      {x:55.793,y:ceremonial,z:-17.382,w:28.889,d:26.937,h:11.594},
      {x:25.896,y:ceremonial,z:-11.348,w:31.573,d:15.959,h:11.594},
      {x:-22.538,y:ceremonial,z:-7.521,w:23.836,d:9.093,h:11.594},
      {x:-48.912,y:ceremonial,z:-5.106,w:28.411,d:3.845,h:11.594},
      {x:-85.097,y:ceremonial,z:4.272,w:30.422,d:10.814,h:5.266},
      {x:75.656,y:ceremonial,z:4.369,w:11.952,d:10.681,h:5.214},
    ],
    atrium:{first:2,ring:grandOpening},
    stair:{x:45.879,z:-23.717,w:2.414,d:10.689},
    car:{x:66.474,z:-27.623,w:3.144,d:3.187,h:2.246},
    artwork:'/art/centenary.webp',
  }
}
