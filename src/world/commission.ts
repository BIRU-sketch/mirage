import {SiteFrame} from './siteFrame.ts'
import {hall,level} from './africaHall.ts'
import {plenary} from './delegations.ts'
import type {XZ} from './mesh.ts'

export const eca=new SiteFrame(499.69,-3834.41,99.54)
export const officeY=159.76,marbleY=161.05,upper=164.381-marbleY
export const offices=[0,...Array.from({length:8},(_,i)=>upper+3.964*i)]
export const terraceY=level+.26
const front=12.586,rear=-12.408
/** The ground rises three metres against the north wing. The new
 * exhibition centre only occupies the lower southern approach. */
export function ecaRing(lobby=false):XZ[]{
  const outline:XZ[]=[[-12.72,rear],[12.72,rear],[12.72,-8.184],[56.313,-6.269],[56.313,12.121],[12.72,10.201],[12.72,front],[-12.72,front]]
  if(!lobby)outline.push([-12.72,10.201],[-56.313,12.121],[-56.313,-6.269],[-12.72,-8.184])
  return outline
}
const width=4.122,u=-4.71,high=-25.395
const exitX=eca.u(hall.x,hall.z)+u
const low=hall.v(eca.x,eca.z)+front
export const colonnade={
  u,high,low,width,rise:terraceY+plenary-(marbleY+upper),top:plenary,
  exitX,front,z0:low+3.253,z1:high-2.997,
  hallGate:{x:u,z:high-.282,w:width,h:2.888,d:1.619,y:plenary,a:Math.PI},
  exitGate:{x:exitX,z:front+.292,w:width,h:2.753,d:1.786,y:upper},
}
