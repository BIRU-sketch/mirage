import {Fabric,metal,timber,light,iron,brass,stone,rounded,paint,type Surface,type Vec} from './fabric.ts'
import {cushion} from './furnishings.ts'
import {random} from '../movement.ts'

/** A separate contemporary 4×4 sheet keeps the public art collection
 * intact. Colour on the upholstery and walls is per material, not baked. */
export const swatch=(i:number,pitch=0,tint=0xffffff):Surface=>[5,tint,64+i,pitch]
export const oak=swatch(4,2.441),walnut=swatch(5,1.666),carrara=swatch(6,1.952),travertine=swatch(7,2.344)
export const chalk=paint(0xf5f4ef),flax=swatch(8,.58),graphite=metal(0x262930,.29)
export const cove=light(0xffdfac,1.826,.695),opal=light(0xfff8e5,1.587,.849)
export const cloth=(tint:number,slot=8)=>swatch(slot,.581,tint)
export const tableTop=swatch(6,.924)
export const styleAt=(seed:number,n:number)=>Math.min(n-1,Math.floor(random(seed)*n))

export function mat(m:Fabric,x:number,y:number,z:number,w:number,d:number,id:number,tint=0xffffff){
  const l=x-w*.5,r=x+w*.5,b=z+d*.5,t=z-d*.5
  m.quad([l,y,b],[r,y,b],[r,y,t],[l,y,t],swatch(id,0,tint),-1,1,1,0)
}

/** Low profile modular sofa or chaise. The seat and back are individual
 * upholstered parts. Positive local z is always in front of the seat. */
export function sectional(m:Fabric,x:number,y:number,z:number,w:number,a:number,shade:Surface,accent:Surface,chaise=0){
  const i=m.data.length
  const n=Math.max(1,Math.round((w-.3)/.906)),unit=(w-.26)/n
  m.box(0,.054,0,w-.163,.111,.714,graphite)
  cushion(m,0,.137,0,w-.016,.143,.886,shade)
  for(let j=0;j<n;j++){
    const u=unit*(j-(n-1)*.5)
    const long=chaise!==0&&j===(chaise<0?0:n-1)
    if(long){
      m.box(u,.057,.758,unit-.08,.139,.872,graphite)
      m.box(u,.143,.781,unit-.016,.119,.845,shade)
    }
    cushion(m,u,.246,long?.487:.089,unit-.016,.196,long?1.529:.738,shade,.078)
    cushion(m,u,.305,-.313,unit-.02,.501,.26,shade,.081)
    if(n>1&&(j===0||j===n-1)){
      const k=m.data.length
      // Turn the throw pillow into the corner, with a small back rake.
      const s=j===0?-1:1
      cushion(m,0,.431,0,.409,.388,.174,accent,.067)
      const v=m.data
      for(let j=k;j<v.length;j+=12){
        const a=v[j+1]-.431,b=v[j+2],ny=v[j+4],nz=v[j+5]
        v[j+1]=.431+a*.971+b*.239;v[j+2]=b*.971-a*.239
        v[j+4]=ny*.971+nz*.239;v[j+5]=nz*.971-ny*.239
      }
      m.place(u+.137*s,0,.053,.415*s,1,k)
    }
  }
  for(const side of [-1,1])cushion(m,side*(w/2-.065),.205,.003,.139,.37,.896,shade)
  m.place(x,y,z,a,1,i)
}

export function nestingTables(m:Fabric,x:number,y:number,z:number,a:number,kind=0){
  const i=m.data.length
  if(kind%3===0){
    for(let j=0;j<2;j++){
      const u=j?.314:-.238,r=j?.282:.394,h=j?.302:.402
      m.cylinder(u,0,.119*j,r*.538,h,14,j?walnut:graphite)
      m.cylinder(u,h,.119*j,r,.046,20,j?walnut:tableTop)
      m.ring(u,h-.019,.119*j,r*.969,.031,.019,20,brass)
    }
  }else{
    m.box(0,.066,0,.96,.21,.483,kind%3===1?walnut:graphite)
    m.box(0,.014,0,.817,.072,.397,graphite)
    m.prism(rounded(0,0,1.142,.598,.071,2),.256,.088,kind%3===1?tableTop:oak)
    m.box(.29,.345,-.073,.26,.026,.214,paint(0xfffcf0),.11)
    m.box(.304,.373,-.059,.225,.02,.201,paint(0x536474),-.072)
  }
  const h=kind%3?.344:.448
  m.lathe(-.18,.041,[[.077,h],[.102,h+.092],[.044,h+.182],[.039,h+.246],[.001,h+.247]],9,kind%2?chalk:graphite)
  for(let j=0;j<5;j++){
    const a=j*2.41,d=.106+.102*Math.sin(j*.673)
    const tip:Vec=[-.18+d*Math.cos(a),h+.398+.132*Math.sin(a),.041+d*Math.sin(a)]
    m.rod([-.18,h+.23,.041],tip,.008,paint(0x414123),4)
    m.dome(...tip,.031,.064,paint(j%2?0x637246:0x8a945a),5,2,true)
  }
  m.place(x,y,z,a,1,i)
}

export function print(m:Fabric,x:number,y:number,z:number,w:number,h:number,a:number,slot:number,edge=graphite){
  const i=m.data.length
  m.box(0,0,0,w,h,.061,edge)
  m.box(0,.025,.029,w-.05,h-.05,.011,chalk)
  m.sign(0,.071,.039,w-.142,h-.142,swatch(slot))
  m.place(x,y,z,a,1,i)
}

/** Concealed LED strip and plaster lip, at fixed distance to the soffit. */
export function lightTray(m:Fabric,x:number,h:number,z:number,w:number,d:number,colour=cove,face=chalk){
  m.box(x,h-.071,z,w-.117,.069,d-.118,colour,0,true)
  m.box(x,h-.14,z,w,.078,d,face,0,true)
  for(const s of [-1,1]){
    m.box(x,h-.153,z+s*(d*.5-.046),w-.063,.014,.022,colour,0,true)
    m.box(x+s*(w*.5-.046),h-.153,z,.022,.014,d-.063,colour,0,true)
  }
}

/** Closely spaced veneer battens around a recessed panel. */
export function battens(m:Fabric,x:number,y:number,z:number,w:number,h:number,a:number,material=walnut,pitch=.139){
  const i=m.data.length,n=Math.max(2,Math.min(54,Math.floor(w/pitch)))
  m.box(0,0,0,w,h,.065,timber(0x35271f,true))
  for(let j=0;j<n;j++)m.box(w*((j+.5)/n-.5),0,.055,w/n*.632,h,.076,material)
  m.place(x,y,z,a,1,i)
}

export function ringLamp(m:Fabric,x:number,bottom:number,z:number,r:number,top:number,caseMat=graphite){
  for(let i=0;i<3;i++){
    const a=i*Math.PI*2/3
    m.rod([x+r*.95*Math.cos(a),bottom+.05,z+r*.95*Math.sin(a)],[x+r*.53*Math.cos(a),top,z+r*.53*Math.sin(a)],.014,iron)
  }
  const w=Math.min(.082,r*.124)
  m.ring(x,bottom,z,r,w,.086,Math.max(16,Math.ceil(19*r)),caseMat)
  m.ring(x,bottom-.015,z,r-.009,w-.018,.024,Math.max(16,Math.ceil(19*r)),opal)
}
