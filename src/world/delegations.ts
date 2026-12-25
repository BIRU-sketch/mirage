import {row,type SeatRow,type Auditorium} from './auditorium.ts'

export const plenary=4.571,observers=8.577,arcZ=-3.478,legs=4.723
export const sectors=[
  {r:3.41,front:26,back:26,straight:6},
  {r:6.302,front:38,back:40,straight:6},
  {r:9.232,front:48,back:48,straight:6},
]

/** Behind a horseshoe bench, the centre seat looks toward the dais.
 * The flat legs continue each arc without turning the chairs diagonally. */
export function horseshoe(r:number,count:number,flat:number,y:number){
  const seats:SeatRow[]=[]
  const n=count-flat*2
  for(let j=0;j<n;j++){
    const a=((j+.5)/n-.5)*Math.PI
    seats.push(row(r*Math.sin(a),y,arcZ-r*Math.cos(a),1,.672,Math.PI+a))
  }
  for(const s of [-1,1])for(let j=0;j<flat;j++){
    seats.push(row(s*r,y,arcZ+legs*(j+.5)/flat,1,.671,-s*Math.PI/2))
  }
  return seats
}
export function delegates():Auditorium{
  const rows:SeatRow[]=[]
  for(const {r,front,back,straight} of sectors){
    rows.push(...horseshoe(r+.788,front,straight,plenary+.036))
    rows.push(...horseshoe(r+1.739,back,straight,plenary+.036))
  }
  // Fourteen podium seats and paired side blocks of fifteen.
  rows.push(row(0,plenary+.692,5.732,7,1.331),row(0,plenary+.992,7.386,7,1.208))
  for(const s of [-1,1])for(let j=0;j<3;j++){
    rows.push(row(s*(7.241+1.062*j),plenary+.071,4.693,5,.683,-s*1.561))
  }
  // 154 in two tiers and 34 across the former imperial court.
  for(const [r,n,y] of [[11.467,74,observers],[12.454,80,observers+.386],[14.251,34,observers+.797]]){
    for(const s of [-1,1]){
      const span=n===34?.771:1.846
      for(let j=0;j<n/2;j++){
        const a=(j+.5)*span/(n/2)*s
        rows.push(row(r*Math.sin(a),y+.064,arcZ-r*Math.cos(a),1,.589,a+Math.PI))
      }
    }
  }
  return {rows,hue:0x547580,style:'delegate'}
}
