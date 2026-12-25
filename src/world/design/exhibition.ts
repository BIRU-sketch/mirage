import {Fabric,brass,metal,timber,stone,screen,paint,rectangle,type Surface,type XZ} from './fabric.ts'
import {exhibit,walnut,decor} from './furnishings.ts'
import {dark,soft,bronze} from './offices.ts'

/** A pane remains part of the solid collision hull. Only the draw list
 * gets separated into a second, transparent pass. */
export const crystal:Surface=[5,0xaccad0,-17,.78]
export const mahogany=timber(0x794534)
const silk=decor(2,.57,0xf4eaed),print=paint(0x383431),paper=stone(0xeee3ce)

export function caption(m:Fabric,x:number,y:number,z:number,width:number,sign?:number,a=0){
  const from=m.data.length
  if(sign!==undefined){
    m.box(0,0,0,width,width*.25,.033,dark)
    m.sign(0,.014,.019,width-.032,width*.25-.027,screen(sign,.32))
  }else{
    m.box(0,0,0,.287,.172,.015,paper)
    for(let j=0;j<5;j++)m.box(-.022*(j%3===0?1:0),.137-j*.025,.009,j%3===0?.184:.228,j===0?.011:.005,.002,print)
  }
  m.place(x,y,z,a,1,from)
}

/** Paint and canvas are recessed between a real timber rebate and
 * narrow brass slip. Mount flush with the wall, facing local +Z. */
export function canvas(m:Fabric,x:number,y:number,z:number,w:number,h:number,index:number,a=0,mat:Surface=walnut,label=true){
  const from=m.data.length
  m.box(0,0,.048,w,h,.094,mat,0,true)
  m.box(0,.054,.096,w-.108,h-.108,.012,brass)
  m.sign(0,.074,.111,w-.148,h-.148,exhibit(index))
  for(const s of [-1,1]){
    m.box(s*(w*.5-.034),.013,.101,.041,h-.022,.044,mat)
    m.box(0,(s>0?h-.052:.012),.101,w-.071,.041,.043,mat)
  }
  if(label)caption(m,w*.5-.159,-.273,.012,.262)
  m.place(x,y,z,a,1,from)
}
export function vitrine(m:Fabric,x:number,y:number,z:number,w:number,d:number,top:number,base=.563,frame:Surface=dark,lining:Surface=silk,lid=true){
  m.box(x,y,z,w-.138,base-.12,d-.118,frame)
  m.box(x,y+base-.143,z,w,.146,d,frame,0,true)
  m.box(x,y+base,z,w-.065,.021,d-.065,lining)
  const h=top-base
  const outline=rectangle(x,z,w-.025,d-.025,0)
  m.walls(outline,y+base,h,crystal)
  for(const [u,v] of outline){
    m.box(u,y+base,v,.028,h,.028,metal(0x81837f,.36))
    m.box(u,y+top-.087,v,.041,.077,.041,frame)
  }
  if(lid){
    m.box(x,y+top-.064,z,w,.094,d,frame,0,true)
    for(const s of [-1,1])m.box(x,y+top-.071,z+s*(d/2-.075),w-.143,.017,.031,soft,0,true)
  }else{
    m.cap(outline,y+top,crystal)
    for(const s of [-1,1]){
      m.box(x,y+top-.02,z+s*(d/2-.018),w,.031,.035,frame)
      m.box(x+s*(w/2-.018),y+top-.02,z,.035,.031,d,frame)
    }
  }
}

/** Turned profiles repeat between the square stanchions. */
export function balustrade(m:Fabric,ring:XZ[],base=.019,trim:Surface=mahogany){
  for(let i=0;i<ring.length;i++){
    const [x,z]=ring[i],[u,v]=ring[(i+1)%ring.length],d=Math.hypot(u-x,v-z)
    const a=Math.atan2(v-z,u-x),n=Math.round(d/.276),start=m.data.length
    m.box(d/2,0,0,d,.146,.161,trim)
    m.box(d/2,.938,0,d,.144,.178,trim,0,true)
    m.box(d/2,1.061,0,d,.045,.192,bronze)
    for(let j=0;j<n;j++){
      const px=d*j/n
      if(j%7===0){
        m.box(px,0,0,.179,1.226,.184,trim)
        m.box(px,1.19,0,.231,.077,.231,bronze,0,true)
      }else{
        m.lathe(px,0,[[.077,.126],[.074,.294],[.036,.383],[.075,.595],[.07,.652],[.037,.77],[.082,.953]],6,trim)
      }
    }
    m.place(x,base,z,a,1,start)
  }
}
export function barrier(m:Fabric,x:number,z:number,u:number,v:number,y=.025){
  const n=Math.ceil(Math.hypot(u-x,v-z)/2.03)
  const cord=paint(0x7e1f28)
  for(let j=0;j<=n;j++){
    const a=x+(u-x)*j/n,b=z+(v-z)*j/n
    m.cylinder(a,y,b,.143,.044,9,bronze)
    m.cylinder(a,y+.04,b,.026,.877,7,brass)
    m.dome(a,y+.919,b,.056,.053,brass,7,4,true)
    if(j===n)continue
    for(let k=0;k<6;k++){
      const point=(t:number):[number,number,number]=>[a+(u-x)*t/n,y+.874-.211*4*t*(1-t),b+(v-z)*t/n]
      m.rod(point(k/6),point((k+1)/6),.036,cord,4)
    }
  }
}

/** Partition once before indexing the hull. Both draw lists and the
 * spatial hierarchy still share the same vertex and index arrays. */
export function splitGlazing(m:Fabric){
  const {data,indices}=m
  const glass:number[]=[]
  let opaque=0
  for(let i=0;i<indices.length;i+=3){
    if(data[indices[i]*12+10]===crystal[2])glass.push(indices[i],indices[i+1],indices[i+2])
    else{
      indices[opaque++]=indices[i]
      indices[opaque++]=indices[i+1]
      indices[opaque++]=indices[i+2]
    }
  }
  for(let i=0;i<glass.length;i++)indices[opaque+i]=glass[i]
  return opaque
}
