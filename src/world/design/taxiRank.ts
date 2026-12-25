import {type Relief} from '../geo.ts'
import {rankCars} from '../taxi.ts'
import {Fabric,type Vec,screen,stone,tile,metal,paint,light,silver,iron,brass,ivory} from './fabric.ts'
import {drape} from './landscape.ts'

const tar=tile(0x535151,-1.53),pavers=tile(0xb5aba0,.621)
const blue=metal(0x134586),sun=paint(0xe6ae36),white=paint(0xe6e1ce)
const stripe=metal(0xeff1da)
const tube=light(0xffe1b1,1.482,.051)

export function taxiRank(m:Fabric,t:Fabric,f:Fabric,ground:Relief){
  const y=(x:number,z:number)=>ground.at(x,z)
  drape(m,ground,[[-506,-3560],[-497,-3566.81],[-436,-3566.81],[-427,-3556.38],[-436,-3556.42],
    [-439,-3559.36],[-496,-3559.36],[-499,-3557.02],[-509,-3556.48]],tar,.271)
  drape(m,ground,[[-501,-3570.67],[-433,-3570.67],[-435,-3566.81],[-497,-3566.81]],pavers,.378)
  const stripeAt=(x:number,z:number):Vec=>[x,y(x,z)+.289,z]
  for(const {x,z} of rankCars){
    const a=x+2.95
    t.quad(stripeAt(a-.51,z-1.579),stripeAt(a+.159,z+1.316),
      stripeAt(a+.252,z+1.316),stripeAt(a-.42,z-1.579),white)
    t.quad(stripeAt(a+.19,z+1.262),stripeAt(a+.19,z+1.356),
      stripeAt(a+.814,z+1.356),stripeAt(a+.814,z+1.262),sun)
  }
  for(let j=0;j<50;j++){
    const x=-495.79+1.187*j,z=-3566.78
    const h=y(x,z)
    t.box(x,h+.215,z,1.186,.193,.196,j%2?blue:white)
    if(j%3===0)t.quad(stripeAt(x,-3560),stripeAt(x,-3559.884),stripeAt(x+2,-3559.884),stripeAt(x+2,-3560),white)
  }
  // A shaded waiting area beside the two small shops.
  const base=y(-482.4,-3568.88)
  const x=-482.4,z=-3568.88
  const roof=base+3.08
  for(const u of [-4.56,-1.52,1.52,4.56]){
    t.box(x+u,base-.61,z-.688,.103,3.826,.12,blue)
    t.rod([x+u,roof-.571,z-.688],[x+u,roof,z+.79],.103,blue)
    f.box(x+u,y(x+u,z-.688)+.359,z-.688,.266,.161,.244,iron)
  }
  t.box(x,roof,z,9.621,.217,2.772,blue,0,true)
  t.box(x,roof+.212,z,9.632,.058,2.783,stripe)
  t.box(x,roof+.277,z,9.216,.064,2.441,metal(0x1c3037))
  for(const u of [-3.2,-1.6,0,1.6,3.2])f.box(x+u,roof+.342,z,.043,.027,2.482,silver)
  for(const u of [-2.59,2.59]){
    t.box(x+u,roof-.065,z+.524,3.316,.076,.124,tube,0,true)
    t.box(x+u,base+.769,z-.34,3.612,.115,.51,stone(0x916544))
    t.box(x+u,base+1.041,z-.565,3.612,.256,.051,stone(0xaa7850))
    for(const i of [-1,1])f.box(x+u+i*1.491,base+.083,z-.39,.094,.827,.394,iron)
  }
  t.box(x,roof-.136,z+1.223,4.893,.698,.26,blue)
  t.sign(x,roof-.09,z+1.365,4.641,.593,screen(63))
  for(const a of [-493.8,-461.33,-436.35]){
    const h=y(a,-3567.122)
    t.box(a,h+.24,-3567.122,.096,2.448,.101,blue)
    t.box(a,h+2.55,-3567.122,.922,.468,.155,ivory)
    t.sign(a,h+2.585,-3567.037,.886,.396,screen(21))
    f.box(a,h+1.312,-3567.122,.103,.084,.106,brass)
  }
}
