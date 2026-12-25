import {SiteFrame} from './siteFrame.ts'

/** A row is specified at the centre of the seats. Local -Z points to
 * the stage. Each section supports real cross aisles and a different
 * ascent. The spatial hull, instancing and ticket holders share it. */
export type SeatRow={x:number,y:number,z:number,a:number,n:number,pitch:number,radius?:number}
export type Auditorium={rows:SeatRow[],hue:number,style?:'gate'|'delegate'|'dome'|'summit'|'velvet'|'pan',floor?:number}
export function row(x:number,y:number,z:number,n:number,pitch=.618,a=0):SeatRow{return {x,y,z,a,n,pitch}}
export function seatAt(f:SiteFrame,r:SeatRow,i:number){
  const d=(i-(r.n-1)/2)*r.pitch
  if(r.radius){
    const a=r.a-d/r.radius
    const [x,z]=f.at(r.x+r.radius*(Math.sin(r.a)-Math.sin(a)),r.z+r.radius*(Math.cos(a)-Math.cos(r.a)))
    return {x,z,a:a+f.a,y:r.y}
  }
  const [x,z]=f.at(r.x+Math.cos(r.a)*d,r.z+Math.sin(r.a)*d)
  return {x,z,a:r.a+f.a,y:r.y}
}
export const beherawi=new SiteFrame(-860.97,-3988.09,-95.19)
export const orchestraStart=-9.237
export const firstStep=1.368
export const seatPitch=1.004
export const boxStart=13.321
export const galleryPitch=1.058
export const boxStep=8.653
export const upperStep=(i:number)=>boxStep+i*.321
export const stallsStep=(i:number)=>firstStep+i*.054
export const stallsAt=(i:number)=>orchestraStart+seatPitch*i+(i>=16?1.217:0)
export function theatreRows():Auditorium{
  const rows:SeatRow[]=[]
  for(let i=0;i<30;i++){
    const y=stallsStep(i),z=stallsAt(i)
    rows.push(row(0,y,z,16))
    for(const side of [-1,1])rows.push(row(side*8.998,y,z,8))
  }
  for(let i=0;i<9;i++){
    const y=upperStep(i),z=boxStart+i*galleryPitch
    for(const side of [-1,1])rows.push(row(side*7.686,y,z,16,.581))
  }
  for(const side of [-1,1])for(let i=0;i<3;i++)rows.push(row(side*12.061,5.723,2.321+i*1.362,2,.697,-side*.628))
  return {rows,hue:0x9f402b}
}

export type Fan={n:number,rows:number,angle:number}
export type Distribution={groups:number,gap:number|number[],radius:(i:number,j:number)=>number,elevation:(i:number,j:number)=>number,origin?:number}

/** Apportion an exact room capacity by usable length after subtracting
 * the aisles. Accumulate the residual instead of rounding each bank
 * separately so short outer banks do not take places from the middle. */
export function radialRows(tiers:Fan[],{groups,gap,radius,elevation,origin=0}:Distribution){
  const rows:SeatRow[]=[]
  for(const [i,tier] of tiers.entries()){
    const pieces:{r:number,arc:number,a:number,y:number}[]=[]
    const delta=2*tier.angle/groups
    for(let j=0;j<tier.rows;j++){
      const r=radius(i,j),arc=r*delta-(typeof gap==='number'?gap:gap[i]),y=elevation(i,j)
      for(let k=0;k<groups;k++)pieces.push({r,arc,y,a:(k+.5)*delta-tier.angle})
    }
    const sum=pieces.reduce((v,r)=>v+r.arc,0)
    let length=0,used=0
    for(const {r,arc,y,a} of pieces){
      length+=arc
      const n=Math.round(length*tier.n/sum)-used
      used+=n
      rows.push({x:r*Math.sin(a),y,z:origin+r*Math.cos(a),n,a:-a,pitch:Math.min(.856,arc/n),radius:r})
    }
  }
  return rows
}
