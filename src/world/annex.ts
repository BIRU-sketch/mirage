import {row,type SeatRow,type Auditorium} from './auditorium.ts'

/** Original two-tier interpretation of the conference volume. A row
 * owns its tread and exposes the clear aisle between each seat bank. */
export const tiers=[
  {count:28,groups:[13,14,13],riser:.071,front:-10.063,pitch:.953,pause:1.04,seat:.548,aisle:1.165},
  {count:16,groups:[9,12,13,12,9],riser:.199,front:3.091,pitch:.927,pause:.748,seat:.556,aisle:1.163},
]
export function auditorium(index:number):Auditorium{
  const {count,groups,riser,front,pitch,pause,seat,aisle}=tiers[index-5]
  const rows:SeatRow[]=[]
  const w=groups.reduce((a,b)=>a+seat*b,0)+aisle*(groups.length-1)
  for(let r=0;r<count;r++){
    const z=front+pitch*r+(r<count/2?0:pause)
    let x=-w*.5
    for(const n of groups){
      rows.push(row(x+n*seat*.5,.061+r*riser,z,n,seat))
      x+=n*seat+aisle
    }
  }
  return {floor:index,rows,style:'velvet',hue:0x623c65}
}
export const cinemaOffset=1.618
export const cinemaRooms=[-15,0,15]
export function cinema(index:number):Auditorium{
  const rows:SeatRow[]=[]
  for(const x of cinemaRooms){
    for(let r=0;r<10;r++)for(const s of [-1,1])rows.push(row(x+s*2.819,.078+r*.131,cinemaOffset+5.879+r*1.194,6,.699))
  }
  return {floor:index,rows,hue:index===7?0x8d2434:0x243961,style:'velvet'}
}
