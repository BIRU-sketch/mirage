import {Fabric,metal,stone,ivory,light,timber,screen,tile,brass} from './fabric.ts'
import {stairs} from './stairs.ts'
import {colonnade} from '../commission.ts'

const limestone=stone(0xcbc3b1,.472)
const brassRail=metal(0x936835,.571),tileFloor=tile(0xc4bcaa,.786)
const bright=light(0xffebbc,1.334,.587)
const ivoryRail=metal(0xd1ccbc,.387)

/** Lamp channels in a solid railing continue from the far (lower)
 * landing up to the African Hall. The end elevations are derived from
 * each building's own datum, including its interior floor finish. */
export function bridge(m:Fabric){
  const {u,high,low,rise,top,z0,z1}=colonnade
  const bottom=top-rise
  const center=(high+low)*.5,d=high-low
  // Independent permanent physical deck. Its glazed side panels are
  // streamed with the hall, behind structural mullions.
  m.box(u,bottom-.32,(low+z0)/2,5.993,.339,z0-low+.063,tileFloor,0,true)
  m.box(u,top-.32,(high+z1)/2,5.993,.339,high-z1+.063,tileFloor,0,true)
  stairs(m,{from:[u,z0],to:[u,z1],base:bottom+.019,rise,steps:10,width:5.942})
  m.box(u,top+3.213,center,6.221,.289,d+.077,ivory,0,true)
  m.box(u,top+3.502,center,6.275,.109,d+.071,brassRail)
  for(const side of [-1,1]){
    const x=u+side*2.985
    for(const [z,v,y] of [[low,z0,bottom],[z1,high,top]]){
      m.box(x,y-.249,(z+v)/2,.133,1.168,v-z,ivory)
      m.box(x,y+.916,(z+v)/2,.187,.063,v-z,brassRail)
      m.box(x-side*.053,y+.331,(z+v)/2,.076,.039,v-z,bright)
    }
    m.rod([x,bottom-.171,z0],[x,top-.171,z1],.279,limestone)
    m.rod([x,bottom+.976,z0],[x,top+.976,z1],.116,brassRail)
    for(let j=0;j<=10;j++){
      const z=low+j*d/10
      const y=bottom+rise*Math.max(0,Math.min(1,(z-z0)/(z1-z0)))
      m.box(x,y-.2,z,.181,top+3.451-y,.091,ivoryRail)
      m.box(x+side*.101,y-.089,z,.059,top+3.342-y,.082,brass)
    }
    for(const z of [low+.277,high-.276])m.box(u+side*2.449,bottom,z,1.111,top+3.42-bottom,.467,limestone)
    for(let j=0;j<2;j++){
      m.box(u+side*1.358,top+3.184,center+(j-.5)*d*.5,.087,.035,d*.421,bright,0,true)
    }
  }
}
/** The visitor entrance climbs off the sloped end of the lawn. */
export function ecaApproach(m:Fabric){
  const x=4.309
  const dark=metal(0x575654,.46)
  m.box(x,-3.884,13.921,7.873,3.899,2.362,limestone)
  m.box(x,-.078,13.933,7.926,.096,2.37,tileFloor)
  stairs(m,{from:[x,19.742],to:[x,15.064],base:-2.18,rise:2.197,width:6.108,steps:13})
  for(const side of [-1,1]){
    const u=x+3.524*side
    m.box(u,-5.341,16.904,.944,5.417,4.475,limestone)
    m.box(u,.016,16.918,.983,.142,4.526,ivory)
    m.box(u,.137,15.139,.217,2.932,.231,ivoryRail)
    m.box(u,.066,16.893,1.03,.058,4.611,brassRail)
    m.box(u,.135,17.928,.571,.244,.631,dark)
    m.box(u,.378,17.928,.612,.118,.684,bright)
  }
  m.box(x,2.95,14.383,8.404,.204,2.856,timber(0xb4865a),0,true)
  m.box(x,3.151,14.383,8.524,.242,2.998,dark,0,true)
  m.box(x,2.8,15.842,4.184,1.113,.083,ivoryRail,0,true)
  m.sign(x,2.839,15.896,4.092,1.033,screen(189,.691))
}
