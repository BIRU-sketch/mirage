import {span} from './spans.ts'
import {auditorium,cinema} from './annex.ts'
import {rounded,rectangle} from './design/fabric.ts'
import type {XZ} from './mesh.ts'
import {countUp,gate,halfPi,shaft,stairway,towerPlan,type Tower} from './towerPlan.ts'

const back=Math.PI
export const nibBase=rounded(.25,0,87.6,36.64,9.4,5)
export const nibCrown=rounded(-4.75,.04,34.77,31.661,14.05,6)
// Only exposed edges of the two intersecting curtain walls form the
// occupied building. The joint between the round and straight wings is open.
export const nibWaist:XZ[]=[
  ...nibCrown.slice(0,7),[22.653,-14.94],[24.773,-14.67],[25.134,-13.617],
  [25.134,13.82],[24.451,14.974],[23.672,15.434],...nibCrown.slice(20),
]
export const nibPlan=towerPlan({
  key:'nib',site:'NIB',title:'Nib Bank',frame:[-1049,157.4,-3860,-37],
  decks:[1.934,7.262,10.295,13.247,...countUp(16.2,92.426,20),...countUp(92.426,131.08,10),131.08],
  outline:i=>i<4?nibBase:i<24?nibWaist:nibCrown,
  entries:[gate(-5.01,18.57),gate(5.37,-18.52,back,4.66)],
  stair:stairway(-13.551,-1.873),car:shaft(3.293,-6.674),
  identity:{use:'bank',seed:0,sign:4,accent:0xa45e26,metal:0xd9a056,podium:4},
})

export const zemenBase=rounded(0,0,46.92,45.82,6.1,3)
export function zemenBody(u:number,wide=0){
  const z=13.37+4.35*Math.sin(Math.PI*(.11+.89*u))-11.36*u*u
  const w=35.42-6.96*u*u+wide
  return rounded(0,(z-13)*.5,w,z+13+wide,3.711,2)
}
export const zemenPlan=towerPlan({
  key:'zemen',site:'Zemen',title:'Zemen Bank',frame:[-1123,158.653,-3809,-37],
  decks:[1.426,...countUp(6.458,23.191,5),...countUp(23.191,114.711,26),114.711],
  outline:(i,y)=>i<6?zemenBase:zemenBody((y-23.191)/91.52),
  entries:[gate(0,23.04),gate(-2.771,-23.04,back,4.91)],
  stair:stairway(-9.284,-5.353,7.17),car:shaft(8.447,-9.364),
  identity:{use:'bank',seed:1,sign:5,accent:0xab2632,metal:0xbfc6c5,podium:6},
})

export const wegagenBase=rounded(0,0,60.65,31.16,2.7,2)
export const wegagenLow=rounded(-1.324,-.552,42.977,24.434,2.213,3)
export const wegagenHigh=rounded(-10.294,-.552,24.437,24.434,2.213,3)
export const wegagenPlan=towerPlan({
  key:'wegagen',site:'Wegagen',title:'Wegagen Bank',frame:[-432.16,146.1,-3487.56,-87.34],
  decks:[2.84,8.419,12.174,15.962,...countUp(19.75,79.36,16),...countUp(79.36,90.24,3),90.24],
  outline:i=>i<4?wegagenBase:i<20?wegagenLow:wegagenHigh,
  entries:[gate(30.865,0,-halfPi,5.155,3.758,2.794),gate(-30.548,0,halfPi,4.314),gate(11.25,15.759,0,4.245)],
  stair:stairway(-16.512,1.099),car:shaft(-4.027,-7.016),
  identity:{use:'bank',seed:2,sign:118,accent:0xe27922,metal:0xaf612a,podium:4},
})

export const awashBase=rounded(.18,0,52.33,27.91,3.21,3)
export const awashBow:XZ[]=[]
for(let i=0;i<=12;i++)awashBow.push([-20.37+40.74*i/12,-8.866+4.56*Math.sin(Math.PI*i/12)])
for(let i=12;i>=0;i--)awashBow.push([-20.37+40.74*i/12,7.21+7.25*Math.sin(Math.PI*i/12)])
export const awashPlan=towerPlan({
  key:'awash',site:'Awash',title:'Awash Tower',frame:[-963.56,155,-3830,84.33],
  decks:[.94,4.685,...countUp(7.8,68.02,16),68.02],
  outline:i=>i<2?awashBase:awashBow,
  entries:[gate(-26.411,0,halfPi,4.355,3.012),gate(-1.328,-14.138,back,4.215,3.012),gate(-.413,14.148,0,3.821,3.012)],
  stair:stairway(-12.78,1.563,7.238),car:shaft(11.482,-2.18),
  identity:{use:'bank',seed:3,sign:119,accent:0x194479,metal:0xe5994b,podium:2},
})

// The low, curved public hall on Sudan Street and its connected high
// office wing share a foundation. Local +Z faces north to the street.
export const dashenBase:XZ[]=[
  [-20.42,-14.18],[12.715,-14.18],[18.12,-18.16],[61.146,-18.16],
  ...Array.from({length:15},(_,i):XZ=>[45.238+15.908*Math.cos(i*Math.PI/28),-4.825+17.749*Math.sin(i*Math.PI/28)]),
  [11.848,12.924],[11.848,16.785],[-20.42,16.785],
]
export const dashenBody=rounded(-4.286,5.619,32.246,22.252,.687,2)
export const dashenPlan=towerPlan({
  key:'dashen',site:'Dashen',title:'Dashen Bank Headquarters',frame:[-1129,166.1,-4053,174.8],
  decks:[3.215,9.154,13.32,17.486,21.652,...countUp(25.818,87.91,16),87.91],
  outline:i=>i<5?dashenBase:dashenBody,
  entries:[gate(21.26,13.039,0,5.842,4.125),gate(-1.624,-14.34,back,4.892,3.751),gate(61.29,-11.323,-halfPi,4.591,3.754)],
  stair:stairway(-10.953,2.183,9.564,2.482),car:shaft(6.191,-.783,3.12,3.09),
  identity:{use:'bank',seed:7,sign:320,accent:0x123f77,metal:0xc8d5e2,podium:5},
})

export const northBase=rounded(-.6,-.6,65.1,36.8,2.3,2)
export const northBody=rounded(14.73,-.21,33.1,28.41,.45,1)
export const northPlan=towerPlan({
  key:'sengatera',site:'Sengatera North',title:'Sengatera North',frame:[-997.38,156.62,-3935.78,-59.11],
  decks:[1.577,6.606,10.284,13.962,...countUp(17.64,94.84,20),94.84],
  outline:i=>i<4?northBase:northBody,
  entries:[gate(10.09,18.12,0,5.199,3.781,3.54),gate(19.133,-19.15,back,4.781,3.631,3.54)],
  stair:stairway(4.19,-2.665),car:shaft(22.861,-8.271),
  identity:{use:'business',seed:4,sign:289,accent:0x285d61,metal:0xbba56f,podium:4},
})

// The above-ground stops follow CBE's published 80th anniversary
// building programme. Floor numbers are relative to each entrance.
export const mallLevels=[0,5.1,10.2,15.3,20.4,25.5,30.6,35.7,39.3,42.9]
export const hallLevels=[0,4.8,9.3,14.4,19.5,24.6,31.8,45.07]
export function annexPlan(west:boolean){
  const d=west?53:47
  const podium=rounded(0,0,west?61:56,d,d*.38,6)
  return towerPlan({
    key:west?'cbe-galleria':'cbe-centre',site:west?'CBE mall':'CBE hall',
    title:west?'CBE Galleria':'CBE Conference Centre',
    frame:west?[-623,146.469,-3980,-7]:[-552,145.616,-3982,-7],
    decks:(west?mallLevels:hallLevels).map(y=>y+(west?1.208:1.106)),
    outline:()=>podium,
    entries:[gate(0,d/2+.13),gate(west?-7.824:0,-d/2-.13,back),gate(west?30.588:-28.078,0,west?-halfPi:halfPi,4.2,3.293)],
    stair:stairway(-14.581,-5.651,9.357,2.616),car:shaft(14.606,-10.255,3.086,3.206),
    identity:{use:west?'mall':'conference',seed:west?5:6,sign:west?290:291,accent:0x5c2758,metal:0xd9a95e,podium:1},
  })
}
export const galleria=annexPlan(true),conferenceCentre=annexPlan(false)
const gap=galleria.frame.u(conferenceCentre.frame.x,conferenceCentre.frame.z)-30.5-28
const alignment=galleria.frame.v(conferenceCentre.frame.x,conferenceCentre.frame.z)
span(galleria,conferenceCentre,30.5,alignment*.5,-halfPi,gap,1,1)
conferenceCentre.atrium={first:6,ring:rectangle(0,-8.129,25.637,20.689,0)}
conferenceCentre.auditoria={5:auditorium(5),6:auditorium(6)}
galleria.auditoria={7:cinema(7),8:cinema(8)}
export const financialTowers:Tower[]=[nibPlan,zemenPlan,wegagenPlan,awashPlan,northPlan,galleria,conferenceCentre,dashenPlan]
