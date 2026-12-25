import {mallLevels,hallLevels} from '../financialPlan.ts'
import {
  type Draft,type Surface,type XZ,Fabric,rounded,circle,screen,at,TAU,pane,
  ivory,metal,iron,light,tile,silver,slate,pearl,brass,smoke,stone,
} from './fabric.ts'

const aluminium=metal(0xadb8c2,.69), reveal=metal(0x263444,.31)
const cobalt=pane(0x1b395a,3.86,1)
const silverPane=pane(0x547082,3.86,3)
const warmStone=stone(0xd6c7b1)
const beacon=light(0xfc290e,8,.12)

export const cbe:Draft=(m,t,f)=>{
  // The tower is 209.15 m including the crown. Inset alternating triangular
  // folds on the two broad faces catch sky and ground at different angles.
  const out=rounded(0,0,56.6,38.5,10,4)
  m.link(out,-3,out,13,cobalt)
  const shell=rounded(0,0,55.8,37.8,10,4)
  m.prism(shell,12,188,cobalt,iron)
  for(let side=0;side<2;side++){
    const from=[m.data.length,t.data.length,f.data.length]
    const folds=5
    const dir=side===0?1:-1
    for(let i=0;i<folds;i++){
      const y0=i*37+13,y1=y0+37
      const l=19.08+(i%2)*1.4,r=19.08+((i+1)%2)*1.4
      const a:[number,number,number]=[-17*dir,y0,l]
      const b:[number,number,number]=[17*dir,y0,r]
      const c:[number,number,number]=[-17*dir,y1,r]
      const d:[number,number,number]=[17*dir,y1,l]
      // UV kept in metres even where a fold reverses.
      const face=(p:typeof a,q:typeof a,r:typeof a,s:Surface)=>{
        const base=m.data.length/12
        const u=p.map((x,j)=>q[j]-x),v=p.map((x,j)=>r[j]-x)
        const nx=u[1]*v[2]-u[2]*v[1],ny=u[2]*v[0]-u[0]*v[2],nz=u[0]*v[1]-u[1]*v[0]
        const inv=1/Math.hypot(nx,ny,nz)
        for(const point of [p,q,r])m.push(point,[nx*inv,ny*inv,nz*inv],point[0],point[1],s)
        m.indices.push(base,base+1,base+2)
      }
      if(dir===1){face(b,d,c,i%2?silverPane:cobalt);face(b,c,a,i%2?cobalt:silverPane)}
      else {face(a,c,b,i%2?cobalt:silverPane);face(b,c,d,i%2?silverPane:cobalt)}
      t.rod(b,c,.44,aluminium)
      for(let x=-16;x<=16;x+=2){
        const u=(x*dir/17+1)/2
        f.rod([x,y0,l*(1-u)+r*u+.1],[x,y0+37*(1-u),r+.1],.16,silver)
        f.rod([x,y0+37*(1-u),r+.1],[x,y1,l*u+r*(1-u)+.1],.16,silver)
      }
    }
    for(const end of [-1,1]){
      t.box(end*17.67,12,19.1,1.32,187,3.2,reveal)
      t.box(end*18.3,12,20,.21,187,1.3,aluminium)
      t.box(end*17.02,12,20.8,.125,187,.15,pearl)
    }
    t.sign(0,199.25,19.65,19,4.2,screen(0))
    f.box(0,6.7,24,29,.74,12,aluminium,0,true)
    for(const x of [-13,-7,7,13])f.cylinder(x,-1,27,.46,8,8,silver)
    ;[m,t,f].forEach((mat,i)=>mat.place(0,0,0,Math.PI*side,1,from[i]))
  }
  for(const [x,z] of shell){
    if(Math.abs(z)>18.85)continue
    t.box(x,12,z,.73,191,.73,aluminium)
  }
  for(const [y,h] of [[11,1.8],[198,.87],[203,1.9]])m.link(out,y,out,y+h,reveal)
  m.prism(rounded(0,0,53.5,36,9,4),198,6,smoke,iron)
  m.prism(rounded(0,0,46.8,30.5,7,4),204,3.4,iron,slate)
  t.edging(out,204.3,.41,.3,aluminium)
  for(const [x,z] of out)t.rod([x,203,z],[x*.91,208,z*.91],.42,aluminium)
  t.cylinder(0,207.4,0,11.8,.31,24,metal(0x657376))
  t.ring(0,207.73,0,9.2,.32,.06,24,ivory)
  for(const x of [-18,18])for(const z of [-11,11]){
    t.cylinder(x,207.4,z,.12,1.34,5,iron)
    t.box(x,208.74,z,.37,.41,.37,beacon)
  }
}

export const cbePodium=(west=true):Draft=>(m,t,f)=>{
  const w=west?61:56,d=west?53:47,start=west?1.208:1.106
  const levels=west?mallLevels:hallLevels,h=start+levels.at(-1)!
  const contour=rounded(0,0,w,d,d*.38,6)
  m.prism(contour,-3,h+3,pane(0x1a3142,5.1,1),tile(0xc6bec0,2.3))
  const top=rounded(0,0,w+1,d+1,d*.38+.5,6)
  t.walls(top,h-.48,.68,aluminium)
  t.cap(top,h+.2,warmStone)
  t.edging(top,h+.15,.92,.35,silver)
  const crown=west?4.8:1.22
  const fascia=rounded(0,0,w+.46,d+.46,d*.38,6)
  for(const [x,z] of contour)t.box(x,0,z,.48,h+crown,.48,aluminium)
  for(const y of levels)t.walls(fascia,y+start-.175,.282,reveal)
  for(let i=0;i<contour.length;i++){
    const [x,z]=contour[i],[u,v]=contour[(i+1)%contour.length]
    const pitch=Math.ceil(Math.hypot(x-u,z-v)/2.51)
    for(let k=1;k<pitch;k++){
      const q=k/pitch,a=x+(u-x)*q,b=z+(v-z)*q
      f.box(a,0,b,.093,h+crown,.109,silver,Math.atan2(v-z,u-x))
    }
  }
  if(west){
    for(let i=0;i<7;i++)t.walls(fascia,h+.337+i*.671,.194,aluminium)
    for(const y of [h+.77,h+crown-.131])t.walls(fascia,y,.079,pearl)
  }
  t.box(0,h,-3,18,2.8,13,slate)
  for(let i=-3;i<4;i++)f.box(i*2.4,h+2.8,-3,1.9,.68,9,silver)
  for(const s of [-1,1])t.sign(0,h-5.285,s*(d/2+.27),18.463,4.615,screen(west?290:291),s<0?Math.PI:0)
}
