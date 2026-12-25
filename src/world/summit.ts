import {radialRows,type Auditorium} from './auditorium.ts'


export const ringLandings=[0,8.137,16.379]
/** The public construction account allocates 1,040, 679 and 786
 * places. Divide those totals proportionally by clear arc length.
 * Cross-aisles and the actual chair spacing are an interpretation. */
export const tierSpecs=[
  {n:1040,rows:15,first:7.523,pitch:1.047,angle:2.134,rise:.072},
  {n:679,rows:6,first:16.342,pitch:1.123,angle:2.337,rise:.361},
  {n:786,rows:7,first:15.568,pitch:1.112,angle:2.293,rise:.408},
]
const groups=6
export function tierRadius(i:number,j:number){
  const t=tierSpecs[i]
  return t.first+t.pitch*j+(i===0&&j>=7?.932:0)
}
export function tierHeight(i:number,j:number){
  const t=tierSpecs[i]
  return ringLandings[i]+(i===0?.059+j*t.rise:(j+1-t.rows)*t.rise)
}
export function assemblySeating():Auditorium{
  const rows=radialRows(tierSpecs,{groups,gap:1.227,radius:tierRadius,elevation:tierHeight})
  return {rows,hue:0x23405c,style:'summit'}
}
