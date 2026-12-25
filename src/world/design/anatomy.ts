import {groom} from './groom.ts'
import {Fabric,TAU,unit,cross,plus,type Vec,type Surface} from './fabric.ts'

// Rows run from the bottom to the top. Normals follow the adjacent rings
// instead of the low-poly facets. A profile can change depth and width
// independently, with facial relief on the forward side.
export type Contour=[height:number,depth:number,width:number,forward:number]
const neck:Surface=[12,0,0,0]
const ear:Surface=[12,0,.018,4]
const headband:Surface=[14,0,5,4]
const buckle:Surface=[1,0xb69149,.4,4]

export function contour(g:Fabric,count:number,rows:Contour[],material:Surface,z=0,sculpt?:(p:Vec,angle:number)=>void){
  const points=rows.map(([y,rx,rz,dx])=>Array.from({length:count},(_,i)=>{
    const a=i*TAU/count
    const p:Vec=[dx+rx*Math.cos(a),y,z+rz*Math.sin(a)]
    sculpt?.(p,a)
    return p
  }))
  const base=g.data.length/12
  for(let j=0;j<points.length;j++){
    const line=points[j],lo=points[Math.max(0,j-1)],hi=points[Math.min(points.length-1,j+1)]
    for(let i=0;i<count;i++){
      const p=line[i]
      const tangent=plus(line[(i+1)%count],line[(i+count-1)%count],-1)
      const up=plus(hi[i],lo[i],-1)
      const normal=unit(cross(up,tangent))
      const u=material[0]===13?.5-p[2]*3.48:.5-.485*(p[2]-z)/rows[j][2]
      const v=material[0]===13?.42+(1.618-p[1])*3.41:1-(p[1]-rows[0][0])/(rows.at(-1)![0]-rows[0][0])
      const mat:Surface=material[0]===13||material[0]===14?[material[0],Math.cos(i*TAU/count),material[2],material[3]]:material
      g.push(p,normal,u,v,mat)
      if(j===points.length-1)continue
      const a=base+j*count+i,b=base+j*count+(i+1)%count
      g.indices.push(a,a+count,b+count,a,b+count,b)
    }
  }
  const top=rows.at(-1)!
  g.cap(points.at(-1)!.map(p=>[p[0],p[2]]),top[0],material)
}

const skull:Contour[]=[
  [1.471,.029,.033,.018],[1.48,.043,.038,.028],
  [1.485,.046,.04,.036],[1.49,.052,.043,.038],[1.499,.061,.048,.036],
  [1.511,.076,.056,.026],[1.522,.087,.061,.02],[1.53,.091,.065,.017],
  [1.537,.094,.068,.014],[1.545,.099,.071,.01],[1.555,.102,.074,.006],
  [1.562,.104,.076,.003],[1.569,.104,.078,.003],[1.574,.104,.08,.003],
  [1.582,.105,.081,.001],[1.594,.105,.082,0],[1.606,.103,.082,-.001],
  [1.615,.102,.082,-.002],[1.623,.105,.083,-.002],
  [1.631,.105,.084,-.002],[1.645,.105,.084,-.002],[1.678,.098,.081,-.004],
  [1.705,.082,.07,-.006],[1.729,.046,.047,-.01],[1.733,.012,.017,-.009],
]
function sculpt(p:Vec,a:number){
  if(Math.cos(a)<.12)return
  const y=p[1],z=Math.abs(p[2])
  const shape=(e:number,r:number)=>Math.exp(-.5*(e/r)**2)
  const nose=shape(z,.011)*(.0155*shape(y-1.595,.024)+.013*shape(y-1.576,.007))
  const wing=shape(z-.014,.005)*.006*shape(y-1.571,.006)
  const eyes=shape(z-.032,.015)*shape(y-1.617,.01)
  const lip=shape(z,.023)*(shape(y-1.534,.004)+shape(y-1.546,.004))
  const cheek=shape(z-.044,.018)*shape(y-1.584,.012)
  p[0]+=nose+wing-.0045*eyes+.0045*lip+.005*cheek+.003*shape(y-1.633,.007)*shape(z-.037,.02)
}
export function portrait(m:Fabric,type:number,near:boolean){
  const n=near?40:12
  contour(m,n>>1,[[1.369,.076,.076,-.011],[1.417,.082,.09,-.012],[1.45,.065,.063,-.009],[1.486,.063,.056,-.01],[1.525,.075,.065,-.013],[1.56,.073,.058,-.008]],neck)
  contour(m,n,near?skull:skull.filter((_,i)=>i%2===0),[13,0,0,4],0,near?sculpt:undefined)
  for(const k of [-1,1]){
    if(near)pinna(m,k)
    else m.dome(.001,1.581,k*.079,.016,.029,ear,6,2,true,.74)
    if(near&&(type===2||type===3||type===5)){
      m.dome(.005,1.549,k*.091,.006,.009,buckle,9,3,true)
    }
  }
  const cloth=type===2
  const style=headband
  groom(m,type,near)
  if(cloth||type===3){
    m.dome(-.128,1.627,0,.077,.078,cloth?style:[15,0,3,4],near?18:7,6,true)
    if(cloth)contour(m,n,[[1.421,.075,.119,-.113],[1.506,.092,.107,-.096],[1.604,.086,.099,-.079]],headband)
  }
  if(type===5){
    const curls:Surface=[15,0,3,4]
    // Soft high puff, pinched at the band. Ring noise breaks the outline.
    contour(m,near?28:12,[[1.674,.067,.057,-.066],[1.703,.088,.081,-.079],
      [1.752,.125,.124,-.074],[1.81,.107,.111,-.071],[1.844,.071,.064,-.063],
      [1.859,.014,.018,-.059]],curls,0,(p,a)=>{
        const w=.008*Math.sin(19*a+p[1]*41)+.006*Math.sin(9*a-p[1]*84)
        p[0]+=w*Math.cos(a);p[1]+=w*.81;p[2]+=w*Math.sin(a)
      })
    if(near)contour(m,20,[[1.688,.09,.078,-.064],[1.701,.093,.081,-.073]],buckle)
  }
  if(type===4){
    const fabric:Surface=[10,0,0,4]
    contour(m,24,[[1.641,.119,.097,-.006],[1.66,.127,.104,-.006],[1.699,.127,.104,-.007],
      [1.751,.102,.092,-.012],[1.782,.041,.047,-.015],[1.786,.008,.009,-.016]],fabric)
    for(let i=0;i<14;i++){
      const point=(row:number,j:number):Vec=>{
        const t=j/7-1,z=t*.105
        const x=.041+(.064+.093*row)*Math.sqrt(Math.max(0,1-t*t))
        return [x,1.684-.029*t*t-.009*row,z]
      }
      const a=point(0,i),b=point(0,i+1),c=point(1,i+1),d=point(1,i)
      m.quad(a,b,c,d,fabric);m.quad(d,c,b,a,fabric)
      m.rod(c,d,.005,buckle,4)
    }
    m.dome(-.016,1.785,0,.013,.008,buckle,7,2)
  }
  if(type===1&&near){
    const wire:Surface=[16,0x342b28,.1,4]
    for(const s of [-1,1]){
      m.rod([.106,1.622,s*.063],[.004,1.62,s*.093],.0035,wire)
      const rim=(i:number):Vec=>{
        const a=i*TAU/16,z=.034+.028*Math.cos(a)
        return [.124-z*.286,1.617+.017*Math.sin(a),s*z]
      }
      for(let i=0;i<16;i++)m.rod(rim(i),rim(i+1),.0023,wire,4)
    }
    m.rod([.122,1.623,-.011],[.122,1.623,.011],.003,wire)
  }
}


/** Recessed concha, raised rim and lobule, mirrored at the temples. */
function pinna(g:Fabric,side:number){
  const base=g.data.length/12
  const count=14
  const layers=[[1,.075,.036],[.967,.085,.022],[.853,.092,.013],[.728,.091,.12],
    [.615,.087,.209],[.476,.09,.041],[.285,.086,.147],[.052,.085,.268]]
  function point(t:number,r:number,z:number):Vec{
    const tilt=Math.sin(t)*.007
    return [.001+r*(.0159*Math.cos(t)*(1+.186*Math.sin(t))-tilt),1.581+r*.028*Math.sin(t),
      side*(z-.0028*Math.cos(t)+.0034*Math.sin(t))]
  }
  for(const [j,[r,z,shade]] of layers.entries())for(let i=0;i<count;i++){
    const a=TAU*i/count,p=point(a,r,z),u=layers[Math.max(0,j-1)],v=layers[Math.min(layers.length-1,j+1)]
    const left=plus(point(a+.06,r,z),point(a-.06,r,z),-1)
    const up=plus(point(a,v[0],v[1]),point(a,u[0],u[1]),-1)
    const normal=unit(side>0?cross(left,up):cross(up,left))
    g.push(p,normal,i/count,j/layers.length,[12,0,shade,4])
    if(j===layers.length-1)continue
    const x=base+j*count+i,y=base+j*count+(i+1)%count
    if(side>0)g.indices.push(x,y,y+count,x,y+count,x+count)
    else g.indices.push(x,x+count,y,x+count,y+count,y)
  }
  g.dome(.005,1.56,side*.084,.009,.009,ear,6,3,true,.732)
}
