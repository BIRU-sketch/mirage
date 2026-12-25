import {Fabric,paint,type Surface,type Vec,TAU} from './fabric.ts'
import {resident} from './people.ts'

const cord=paint(0xc29d66),knot=paint(0x503429),inner=paint(0x352520)
const roll=(n:number):Surface=>[18,0xfbf7ec,n,9]

// The arm holds three rolls against the left shoulder. Pose the arm on
// the rest mesh once. Pin the load and the hand to a single animated
// shoulder bone, retaining trunk rotation and vertical footfall response.
export function supplier(lod:number){
  const m=resident(1,lod)
  for(let i=0;i<m.data.length;i+=12){
    const v=m.data,b=-v[i+11]
    if(!(b>=3&&b<4||b===5))continue
    const bend=Math.min(1,(b-3)/.86)
    const turn=(axis:number,other:number,angle:number,x:number,y:number)=>{
      const c=Math.cos(angle),s=Math.sin(angle)
      for(const j of [0,3]){
        const u=i+j+axis,w=i+j+other,a=v[u]-(j?0:x),d=v[w]-(j?0:y)
        v[u]=a*c-d*s+(j?0:x);v[w]=a*s+d*c+(j?0:y)
      }
    }
    turn(0,1,1.605*bend,-.049,1.125)
    turn(0,2,.397*bend,-.049,-.229)
    turn(0,1,.224,-.008,1.362)
    v[i+11]=9
  }
  if(lod===1)m.rod([.243,1.327,-.174],[.287,1.384,-.096],.084,[12,0,0,9],4,.062,true)
  const bolts=new Fabric()
  const sides=lod===0?14:lod===3?9:5
  const at=(y:number,x=0,z=0):Vec=>[.20-.203*(y-1.297)+x,y,-.151-.139*(y-1.297)+z]
  for(const [x,z,fabric,base,h] of [[0,0,9,.531,1.892],[.018,-.094,13,.594,1.948],[.091,-.043,30,.577,1.854]]){
    for(let k=0;k<sides;k++){
      const a=TAU*k/sides,b=TAU*(k+1)/sides
      const pt=(angle:number,y:number)=>at(y,x+.048*Math.cos(angle),z+.048*Math.sin(angle))
      const p=pt(a,base),q=pt(b,base),r=pt(b,h),s=pt(a,h)
      bolts.quad(p,s,r,q,roll(fabric),1/sides,-.984,k/sides,.992)
      const shell=paint(fabric===30?0xb07936:fabric===13?0x387d68:0xe3d3b8)
      bolts.triangle(at(h,x,z),r,s,shell)
      bolts.triangle(at(base,x,z),p,q,shell)
      if(lod===0){
        const centre=at(h+.001,x,z)
        const small=(a:number)=>at(h+.002,x+.021*Math.cos(a),z+.021*Math.sin(a))
        bolts.triangle(centre,small(b),small(a),inner)
      }
    }
    if(lod===0)bolts.rod(at(base-.003,x,z),at(base,x,z),.034,inner,8,.034,true)
  }
  for(const y of [.727,1.099,1.687]){
    const pt=(i:number,bias:number)=>at(y+bias,.036+.103*Math.cos(TAU*i/sides),-.045+.101*Math.sin(TAU*i/sides))
    for(let i=0;i<sides;i++)bolts.quad(pt(i,-.014),pt(i,.014),pt(i+1,.014),pt(i+1,-.014),cord)
    if(lod!==1){
      bolts.rod(pt(1,0),pt(1,-.074),.019,knot)
      bolts.rod(pt(1,0),pt(0,-.059),.015,knot)
    }
  }
  for(let i=11;i<bolts.data.length;i+=12)bolts.data[i]=9
  m.copy(bolts,0,0,0)
  return m
}

// Independent textile carrier hung from the left grip. The smaller
// representation keeps the arched handles but omits the fresh produce.
export function provisionBag(near:boolean){
  const m=new Fabric()
  const n=near?18:8,lines=near?4:1
  const point=(a:number,t:number,inside=false):Vec=>{
    const c=Math.cos(a),s=Math.sin(a)
    const wave=1+.09*Math.cos(7*a+2*t)+.06*Math.sin(4*a-2*t)
    const w=wave*(inside?.945:1)
    return [.085+w*c*(.182-.036*t),.343+.293*t-.031*c*c*t,-.287+w*s*(.089-.027*t)]
  }
  for(let i=0;i<n;i++){
    const a=TAU*i/n,b=TAU*(i+1)/n
    const cover:Surface=[18,0xffffff,-1,-5]
    for(let j=0;j<lines;j++){
      const s=j/lines,t=(j+1)/lines
      m.quad(point(a,s),point(a,t),point(b,t),point(b,s),cover,2/n,-1/lines,(i%(n/2))*2/n,1-s)
    }
    m.triangle([.085,.35,-.287],point(a,0),point(b,0),knot)
    m.quad(point(a,.957),point(a,1.015),point(b,1.015),point(b,.957),knot)
    m.quad(point(b,.791,true),point(b,1,true),point(a,1,true),point(a,.791,true),inner)
  }
  for(const k of [-1,1]){
    const a:Vec=[.082,.778,-.229+k*.013]
    m.rod([-.039,.612,-.284+k*.028],a,.017,knot)
    m.rod(a,[.192,.61,-.284+k*.028],.017,knot)
    if(!near)continue
    for(let i=0;i<4;i++){
      const x=.034+(i-1)*.068,z=-.287+k*.026
      const fruit=paint([0xe19c39,0x949137,0xdc7924,0x8a982a][i])
      m.dome(x,.582+(i%2)*.029,z,.04,.048,fruit,7,3,true)
      m.rod([x,.615,z],[x-.017,.647,z+.015],.007,knot)
    }
  }
  for(let i=11;i<m.data.length;i+=12)m.data[i]=-5
  return m
}
