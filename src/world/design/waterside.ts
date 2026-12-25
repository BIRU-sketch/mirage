import {between,brass,grass,iron,light,metal,stone,TAU,tile,timber,type Draft,type Surface,type Vec,type XZ} from './fabric.ts'
import {clamp,type Relief} from '../geo.ts'

// Traces follow OSM ways 318632519 and 422529466. A positive offset
// from the trace faces the valley. Section profiles are artistic.
const lines:XZ[][]=[
  [[-12996.4,-9086.5],[-12988,-9161.8],[-12968.1,-9246.9],[-12947.7,-9289.3],[-12906.5,-9355.6]],
  [[18775.9,-18743.9],[19053.5,-18625],[19349.1,-18488.2]],
]
const basalt=stone(0x646057,.35),grout=stone(0x877d69,.43),cap=stone(0xcebd98,.25),earth=grass(0x7e844a)
const green=metal(0x345247,.22),bronze=metal(0xad672b,.24),lime=stone(0xe6d4af)
const grain=timber(0x855334,true),honey=timber(0xb58153),wood=timber(0x573b2b,true)
const lamp=light(0xffd093,2.6,.012)
const angle=([x,z]:XZ,[u,v]:XZ)=>Math.atan2(v-z,u-x)
const length=([x,z]:XZ,[u,v]:XZ)=>Math.hypot(v-z,u-x)

function sections(index:number,terrain:Relief){
  const path=lines[index],level=index?353:386
  const joints=path.map((p,i)=>{
    const a=angle(path[i-1]??p,path[i-1]?p:path[1])
    const b=angle(path[i+1]?p:path[i-1],path[i+1]??p)
    const c=(a+b)*.5,r=1/Math.cos((a-b)*.5)
    return [-Math.sin(c)*r,Math.cos(c)*r]
  })
  const total=path.slice(1).reduce((u,p,i)=>u+length(path[i],p),0)
  let run=0
  const faces=[]
  for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i]
    const span=length(a,b),n=Math.round(span/(index?9:7))
    for(let j=i===1?0:1;j<=n;j++){
      const t=j/n,u=run+span*t
      const cx=a[0]+(b[0]-a[0])*t,cz=a[1]+(b[1]-a[1])*t
      const dx=joints[i-1][0]*(1-t)+joints[i][0]*t,dz=joints[i-1][1]*(1-t)+joints[i][1]*t
      const end=Math.min(u,total-u),y=level+(index?.09:3.48)*clamp(end/29,0,1)
      const local=(v:number,h:number):Vec=>[cx+dx*v,y+h,cz+dz*v]
      const toe=(v:number,drop:number):Vec=>{
        const [x,,z]=local(v,0)
        return [x,terrain.at(x,z)-drop,z]
      }
      faces.push({local,toe,nearEnd:end<22})
    }
    run+=span
  }
  return faces
}

export function embankment(terrain:Relief,index:0|1):Draft{
  return (m,d,c)=>{
    const forms=sections(index,terrain)
    const w=index?4.75:2.2
    for(let i=1;i<forms.length;i++){
      const {local:a,toe:ta,nearEnd}=forms[i-1]
      const {local:b,toe:tb}=forms[i]
      const l=length([a(0,0)[0],a(0,0)[2]],[b(0,0)[0],b(0,0)[2]])
      // Hand-set stone apron and the tiled coping are shared by both sites.
      const band=(lo:number,h:number,hi:number,k:number,s:Surface)=>{
        m.quad(a(lo,h),a(hi,k),b(hi,k),b(lo,h),s,l,Math.hypot(hi-lo,k-h))
      }
      const reach=index?44:17
      const foot=index?-8:-5.1
      if(index)band(-reach,-1.15,foot,-.41,basalt)
      else{
        band(-reach,-4.82,-9.41,-2.48,grout)
        band(-9.41,-2.48,-9.15,-2.19,basalt)
        band(-9.15,-2.19,foot,-.41,grout)
      }
      band(foot,-.41,-w-.35,-.17,grout)
      band(-w-.35,-.17,-w-.33,.29,basalt)
      band(-w-.33,.29,-w+.02,.29,cap)
      band(-w+.02,.29,-w+.03,0,grout)
      if(index){
        // Preserve the mapped track. Avoid a coplanar slab under its surface.
        band(-w+.031,0,-3.19,-.38,grout)
        band(3.19,-.38,w,.02,grout)
        band(w,.02,w+.27,.03,grout)
        const edge=(p:typeof a)=>p(w+.27,.03)
        m.quad(edge(a),ta(34,-.08),tb(34,-.08),edge(b),earth,l,30)
        m.quad(ta(34,-.08),ta(46,.77),tb(46,.77),tb(34,-.08),grass(0x707539),l,13)
        for(const sign of [-1,1]){
          const [x,y,z]=a(sign*(w-.29),-.73)
          d.cylinder(x,y,z,.108,1.53,6,lime)
          c.cylinder(x,y+1.23,z,.112,.16,6,iron)
          c.cylinder(x,y+1.43,z,.113,.049,6,sign===1?bronze:lamp)
        }
      }else{
        band(-w+.03,0,w,0,tile(0xad9c85,.89))
        band(w,0,w,.31,grout)
        band(w,.31,w+.31,.31,cap)
        band(w+.31,.31,w+.44,-.5,grout)
        m.quad(a(w+.44,-.5),ta(4.5,1.4),tb(4.5,1.4),b(w+.44,-.5),i%2?basalt:stone(0x6c665c,.35),l,6.2)
        // Cut stone piers widening into the bank.
        if(!nearEnd){
          const x=a(w+.11,-.12),y=ta(5.67,.82)
          d.rod(x,y,.84,grout,4,2.32,true)
        }
        for(const r of [-w-.17,w+.16]){
          d.rod(a(r,1.13),b(r,1.13),.107,green,5)
          for(const h of [.57,.852])c.rod(a(r,h),b(r,h),.049,iron)
          for(let k=0;k<4;k++){
            const post=(h:number)=>between(a(r,h),b(r,h),k*.25)
            d.rod(post(.22),post(1.135),.091,green)
          }
        }
      }
      // Shielded points of light at the rhythm of the stone piers.
      if(i%4===2&&!index){
        const [x,y,z]=a(w+.14,.29)
        d.cylinder(x,y,z,.09,2.98,6,green)
        d.cylinder(x,y+2.91,z,.165,.28,6,lamp)
        d.cylinder(x,y+3.19,z,.27,.105,8,green)
        d.cylinder(x,y,z,.16,.69,6,iron)
      }
    }
  }
}

/** A light 2057 intervention at the upper reservoir. A woven outer
 * ring surrounds a raised oculus. Two sections open onto the water.
 * The piles descend through the lake surface, which reflects the deck. */
export const birdHide:Draft=(m,d,c)=>{
  const ring=(r:number,h:number,a:number):Vec=>[r*Math.sin(a),h,-r*Math.cos(a)]
  const tiers=24
  const atR=(r:number,i:number)=>ring(r,0,i*TAU/tiers)
  const roof=metal(0x496d60,.41)
  const strip=light(0xffc577,1.34,0)
  const dark=metal(0x35281f,.24)
  m.cylinder(0,.58,0,5.56,.36,36,wood,tile(0xb4794b,.61))
  m.lathe(0,0,[[5.56,.83],[5.62,.84],[5.62,.933],[5.55,.945]],36,bronze)
  m.lathe(0,0,[[1.52,5.67],[3.1,4.54],[5.53,3.97],[6.17,4.03]],48,grain)
  m.lathe(0,0,[[6.17,4.03],[6.17,4.21],[5.51,4.15],[3.11,4.73],[1.46,5.9],[1.46,5.65]],48,roof)
  d.lathe(0,0,[[6.176,4.08],[6.176,4.113]],48,strip)
  d.lathe(0,0,[[1.454,5.72],[1.454,5.912],[1.53,5.912]],48,brass)
  for(let i=0;i<tiers;i++){
    const a=TAU*i/tiers,b=TAU*(i+1)/tiers
    const [x,,z]=atR(4.63,i)
    if(i%2===1){
      m.cylinder(x,-2.5,z,.184,3.27,8,wood)
      m.rod([x,.944,z],ring(3.69,4.5,a),.172,grain,6,.309)
      d.rod([x,1.88,z],ring(5.58,4,a+.15),.104,honey,6,.175)
      d.rod([x,1.88,z],ring(5.58,4,a-.15),.104,honey,6,.175)
      d.cylinder(x,.949,z,.19,.13,8,bronze)
    }
    d.rod(ring(6.14,4.21,a),ring(3.1,4.74,a),.045,green)
    d.rod(ring(3.11,4.742,a),ring(1.46,5.91,a),.041,green)
    d.rod(ring(1.49,5.61,a),ring(5.58,3.93,a),.105,honey)
    if(i===11||i===12)continue
    // A woven diamond band alternates ochre, dark umber and straw.
    const screen=i>=6&&i<18
    const low=screen?2.48:3.08
    m.quad(ring(5.49,low,a),ring(5.49,3.98,a),ring(5.49,3.98,b),ring(5.49,low,b),i%2?grain:wood)
    m.quad(ring(5.47,low,b),ring(5.47,3.98,b),ring(5.47,3.98,a),ring(5.47,low,a),honey)
    for(let j=0;j<5;j++){
      const angle=a+(b-a)*j/5
      c.rod(ring(5.5,low,angle),ring(5.5,3.97,angle),.046,dark)
    }
    for(const v of [-1,1]){
      const mid=(3.96+low)*.5
      for(let j=0;j<3;j++){
        const start=mid+v*(3.91-low)*(.23+.108*j)
        const k=5.538
        const s=[honey,dark,brass][j]
        d.rod(ring(k,mid,a),ring(k,start,(a+b)/2),.075,s)
        d.rod(ring(k,start,(a+b)/2),ring(k,mid,b),.075,s)
      }
    }
    for(const h of [1.12,1.52,1.95]){
      d.rod(ring(5.29,h,a),ring(5.29,h,b),h>1.6?.13:.047,h>1.6?honey:dark,5)
    }
    m.rod(ring(5.29,.94,a),ring(5.29,screen?low:1.95,a),.085,wood)
    if(i%3!==1){
      const p=ring(3.06,1.315,(a+b)*.5)
      d.box(...p,.779,.111,.562,timber(0xab784a,false,i*.1513),(a+b)*.5,true)
      for(const r of [2.89,3.23])d.rod(ring(r,.94,(a+b)*.5),ring(r,1.33,(a+b)*.5),.085,dark)
    }
    for(const f of [0,1])c.rod(ring(5.43,low+f*(3.97-low),a),ring(5.43,low+f*(3.97-low),b),.081,wood)
    for(let j=0;j<4;j++){
      const p=a+j*(b-a)*.25
      c.rod(ring(5.42,low,p),ring(5.42,3.96,p),.046,wood)
    }
    if(screen)for(let j=0;j<4;j++){
      const angle=a+j*(b-a)*.25
      d.rod(ring(5.3,.95,angle),ring(5.43,2.83,angle+.078),.067,grain)
    }
  }
  // Timber approach has an opening at the centre of the south side.
  m.box(0,.59,14.7,2.65,.305,19,wood,0,true)
  for(let i=0;i<82;i++)d.box(0,.895,5.42+i*.23,2.56,.059,.221,timber([0x865134,0x965f3f,0x8f5b3e,0x925b38,0x8c5435][i*7%5],false,i*.47381))
  for(const side of [-1,1]){
    const x=side*1.232
    m.box(x,1.934,14.7,.113,.102,19,honey,0,true)
    for(const h of [1.24,1.49,1.74])d.box(x,h,14.7,.034,.051,19,iron,0,true)
    for(let i=0;i<=10;i++){
      const z=5.15+1.89*i
      m.cylinder(x,-1.14,z,.074,3.14,6,green)
      if(i%2===0){
        m.cylinder(x,-2.32,z,.135,3,7,wood)
        d.cylinder(x,1.98,z,.105,.083,6,lamp)
        d.cylinder(x,2.06,z,.153,.053,7,bronze)
        d.rod([x,-.45,z],[x,.58,z+(i===10?-1:1)*1.27],.118,honey,4)
      }
    }
  }
  for(let j=0;j<6;j++)m.box(0,-.48,24.35+j*.36,2.65,1.307-.169*j,.36,basalt,0,j===0)
}
