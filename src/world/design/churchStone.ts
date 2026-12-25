import {Fabric,brass,stone,metal,timber,type Vec,type Surface,TAU} from './fabric.ts'

const gold=metal(0xc79339,.549),bronze=metal(0x996737,.448),dark=timber(0x4b2617,true)
const oak=timber(0x733b20,true),limestone=stone(0xceb391)

/** A relief moulding with a real, open arch. Local front is positive Z. */
export function archRim(m:Fabric,x:number,y:number,z:number,r:number,rim:number,s:Surface,d=.172,n=14){
  const p=(j:number,u:number,v:number):Vec=>[x+Math.cos(Math.PI*j/n)*u,y+Math.sin(Math.PI*j/n)*u,z+v]
  for(let i=0;i<n;i++){
    m.quad(p(i,r,d),p(i,r+rim,d),p(i+1,r+rim,d),p(i+1,r,d),s)
    m.quad(p(i,r,0),p(i,r,d),p(i+1,r,d),p(i+1,r,0),s)
    if(rim>.102)m.quad(p(i,r+rim,d),p(i,r+rim,0),p(i+1,r+rim,0),p(i+1,r+rim,d),s)
  }
}
export function pediment(m:Fabric,y:number,z:number,w:number,h:number,s:Surface=limestone){
  const a=w*.5
  m.triangle([-a,y,z],[a,y,z],[0,y+h,z],s)
  m.box(0,y-.272,z-.062,w+.119,.282,.476,s,0,true)
  for(const k of [-1,1]){
    m.rod([a*k,y,z],[0,y+h,z],.305,s,4)
    m.rod([a*k*.812,y+.013,z+.124],[0,y+h*.808,z+.124],.067,bronze,4)
  }
  for(let i=-9;i<=9;i++)m.box(i*w/19,y-.424,z+.021,w/39,.164,.221,s)
}

/** A slender interlaced processional cross. It is legible on the skyline
 * from both street and drone height. */
export function finial(m:Fabric,x:number,y:number,z:number,h:number){
  const start=m.data.length
  m.rod([0,-.248,0],[0,1.087,0],.056,brass,5)
  for(let k=0;k<8;k++){
    const a=k*TAU/8,s=Math.sin(a),c=Math.cos(a)
    const r=k%2?.372:.517
    const point=(r:number,d=0):Vec=>[s*r+c*d,.553+c*r-s*d,0]
    m.rod(point(0),point(r),.041,brass,4)
    for(const j of [-1,1]){
      m.rod(point(r-.202),point(r-.091,.062*j),.024,brass,4)
      m.rod(point(r-.091,.062*j),point(r),.024,brass,4)
    }
    m.dome(...point(r),.028,.044,gold,6,2,true)
  }
  m.dome(0,.55,0,.116,.116,gold,8,3,true)
  m.place(x,y,z,0,h,start)
}

export function carvedDoor(m:Fabric,x:number,y:number,z:number,w:number,h:number,open=true){
  for(const s of [-1,1]){
    const k=m.data.length,u=-s*w*.243
    m.box(u,0,0,w*.492,h,.128,dark)
    for(const j of [-1,1])m.box(u+j*.207*w,.091,.069,.04,h-.18,.031,gold)
    for(const [a,b] of [[.048,.241],[.303,.589],[.907,.054]]){
      const height=h*b,edge=.171*w
      m.box(u,h*a,.084,edge*2,height,.04,oak)
      for(const side of [-1,1]){
        m.box(u+side*edge,h*a,.11,.031,height,.032,gold)
        m.box(u,h*a+(side+1)*.5*height,.113,2*edge,.026,.031,gold)
      }
    }
    m.box(u,.394*h,.115,.058,.397*h,.038,gold)
    m.box(u,.659*h,.115,.242*w,.063,.038,gold)
    m.box(u,.724*h,.115,.104*w,.038,.04,gold)
    m.box(u,.466*h,.115,.147*w,.039,.04,gold)
    m.rod([u-s*w*.127,h*.416,.177],[u-s*w*.127,h*.523,.177],.049,gold)
    if(open){
      m.box(u,.112,-.069,w*.425,h-.224,.021,oak)
      for(const side of [-1,1])m.box(u+w*.206*side,.13,-.084,.046,h-.26,.024,gold)
      for(const v of [.032,.314,.936])m.box(u,h*v,-.083,w*.431,.042,.03,gold)
      m.box(u,.438*h,-.089,.067,.382*h,.039,gold)
      m.box(u,.693*h,-.089,w*.249,.064,.039,gold)
      m.box(u,.198*h,-.089,w*.132,.049,.038,gold)
    }
    m.place(x+s*w*.5,y,z,open?-s*1.96:0,1,k)
  }
}
