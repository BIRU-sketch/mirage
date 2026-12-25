import {mix,TAU,clamp} from './math.ts'

/** A run and a sprint share support mechanics but the leg folds under
 * the hip much earlier at top speed. Positions are relative to the root
 * in metres. Each sample spans 10% of *swing*, starting at toe release.
 * The contact solver still owns both ends and adapts to the street. */
const strideZ=[-.43,-.551,-.542,-.435,-.304,-.167,-.023,.131,.247,.272,.188]
const sprintZ=[-.479,-.584,-.548,-.414,-.271,-.108,.046,.197,.339,.37,.212]
const strideY=[.1962,.335,.489,.583,.595,.539,.438,.336,.249,.158,.088]
const sprintY=[.1962,.369,.566,.695,.703,.633,.53,.414,.31,.194,.088]
const stridePitch=[.963,1.403,1.574,1.616,1.459,1.23,.876,.429,.084,-.146,-.03]
const sprintPitch=[.963,1.469,1.744,1.805,1.657,1.338,.902,.43,.027,-.168,-.03]

function curve(keys:number[],swing:number,last:number){
  const u=clamp(swing)*10
  const i=Math.min(9,Math.floor(u)),t=u-i
  const a=keys[i],b=keys[i+1]
  const m=i===0?b-a:(b-keys[i-1])*.5
  const n=i===9?last:(keys[i+2]-a)*.5
  return a+t*(m+t*(3*(b-a)-2*m-n+t*(2*(a-b)+m+n)))
}
export const trackFoot=(p:number,d:number)=>mix(curve(strideZ,p,-.193),curve(sprintZ,p,-.292),d)
export const trackLift=(p:number,d:number)=>mix(curve(strideY,p,-.012),curve(sprintY,p,-.019),d)
export const trackPitch=(p:number,d:number)=>mix(curve(stridePitch,p,.069),curve(sprintPitch,p,.068),d)

/** The lighter elbow follows the shoulder. Advance the driver to account
 * for the damped response of the upper arm and forearm. */
export function pump(phase:number,side:number){
  return Math.sin(TAU*(phase-.031))*side
}
