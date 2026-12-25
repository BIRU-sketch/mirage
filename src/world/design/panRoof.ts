import {panFrame,panY,fanPoint,fanHalfAngle,fanPlan,backRadius} from '../victory.ts'
import {Fabric,stone,pane,tile,light,metal,screen,brass,type XZ} from './fabric.ts'

const warm=stone(0xd0a17a,.622),paver=tile(0xcbbaa3,1.463)
const white=stone(0xe7dcc4),glass=pane(0x3d3432,4.439),honey=light(0xffd993,1.638,.472)
const bronze=metal(0x53372d,.552)

export function panRoof(m:Fabric,t:Fabric,f:Fabric){
  const starts=[m.data.length,t.data.length,f.data.length]
  m.prism(fanPlan,-15,15.002,warm,paver)
  m.walls(fanPlan,0,15.345,glass)
  m.prism(fanPlan,15.336,1.265,warm,white)
  m.edging(fanPlan,16.479,.641,.479,warm)
  t.edging(fanPlan,5.387,.764,.861,white)
  t.edging(fanPlan,9.061,.843,.753,warm)
  t.edging(fanPlan,15.625,.083,.684,honey)
  const front:XZ[]=[[-12.941,-3.975],[13.591,-3.964],[14.747,3.517],[-14.864,3.517]]
  m.prism(front,-6.8,6.805,warm,paver)
  for(let i=-3;i<=3;i++){
    t.box(i*3.029,0,-.139,.597,15.91,.626,warm)
    f.box(i*3.029,.064,-.466,.12,14.23,.116,honey)
  }
  for(const s of [-1,1]){
    for(let j=0;j<10;j++){
      const a=s*fanHalfAngle,r=27.507+j*5.454
      const [x,z]=fanPoint(r,a)
      t.box(x,.016,z,.98,15.704,.917,warm,-a)
      const [u,v]=fanPoint(r,a+s*.44/r)
      f.box(u,.016,v,.17,14.75,.161,honey,-a)
    }
  }
  for(let j=-9;j<=9;j++){
    const a=j*.0505
    const [x,z]=fanPoint(backRadius,a)
    if(Math.abs(j)!==3&&j!==0)t.box(x,.007,z,.763,15.516,1.01,white,-a)
    else t.box(x,4.681,z,.763,10.867,1.01,white,-a)
    const [u,w]=fanPoint(backRadius+.372,a)
    f.box(u,5.914,w,.142,9.611,.251,brass,-a)
  }
  const [x,z]=fanPoint(backRadius,0)
  t.box(x,4.211,z+.36,14.104,3.624,.561,bronze)
  t.sign(x,4.313,z+.652,13.823,3.456,screen(276,.851))
  t.box(x,3.788,z+1.156,31.17,.321,4.449,warm,0,true)
  for(let j=-4;j<=4;j++)t.box(j*3.343,3.771,z+2.664,1.88,.059,.096,honey,0,true)
  t.box(0,4.038,-.582,15.031,3.914,.365,bronze)
  t.sign(0,4.148,-.773,14.678,3.669,screen(276,.882),Math.PI)
  const terrace:XZ[]=[[-36.917,46.907],[-25.284,51.166],[0,56.618],[26.387,51.553],[36.971,46.909],
    [38.087,62.449],[23.911,66.019],[-22.721,66.019],[-38.688,61.208]]
  m.prism(terrace,-14,14.008,warm,paver)
  for(let j=0;j<27;j++){
    const y=-j*4.58/27,z=66.019+j*.46
    m.box(0,-12,z+.23,45.313,12+y,.469,paver)
    if(j%4===0)t.box(0,y-.085,z+.464,45.279,.072,.037,honey)
  }
  for(const x of [-22.174,-6.56,6.56,22.174]){
    t.rod([x,1.081,66.019],[x,-3.499,78.439],.078,bronze)
    for(let j=0;j<28;j+=3)t.cylinder(x,-j*4.58/27,66.019+j*.46,.041,1.108,5,bronze)
  }
  for(const [i,g] of [m,t,f].entries())g.place(panFrame.x,panY,panFrame.z,panFrame.a,1,starts[i])
}
