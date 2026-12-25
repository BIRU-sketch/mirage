import {Fabric,brass,iron,metal,stone,timber,light,type Surface,type Vec,TAU} from './fabric.ts'
import {sample} from './regency.ts'
import {voice} from './unionArt.ts'
import {archRim} from './churchStone.ts'

export const gilt=metal(0xd2a34b,.612),rose=stone(0xba7960),shell=stone(0xf7e8c7)
export const crossCloth=sample(15,1.617),embossed=sample(13,1.426),heavens=sample(10,3.661)
const walnut=timber(0x4e281a),scarlet=timber(0x9e2220,true)
const band=metal(0x553a22,.48),linen=stone(0xedcea6)

/** Local front faces +Z, with thin zinc bars between panes. Both curved
 * borders and the daylight patch follow the springline of the arch. */
export function lancet(m:Fabric,x:number,y:number,z:number,w:number,h:number,slot=8,joints=3,rim:Surface=shell){
  const r=w*.5,n=14,stem=h-r,top=y+stem
  const pane=sample(slot,-1)
  for(const s of [-1,1]){
    m.box(x+s*(r+.118),y,z+.06,.236,stem,.251,rim)
    m.box(x+s*(r+.021),y,z+.172,.046,stem,.041,gilt)
    m.box(x+s*(r+.102),top-.109,z+.071,.337,.144,.338,rim)
  }
  m.box(x,y-.161,z+.046,w+.674,.163,.515,rim)
  m.box(x,y-.237,z+.047,w+.417,.096,.442,gilt)
  for(let j=0;j<joints;j++){
    m.sign(x,y+stem*j/joints,z,w,stem/joints,pane)
    m.box(x,y+stem*j/joints,z+.039,w,.047,.078,iron)
  }
  const first=m.data.length/12
  m.push([x,top,z],[0,0,1],.5,1,pane)
  for(let i=0;i<=n;i++){
    const a=Math.PI*i/n,c=Math.cos(a),s=Math.sin(a)
    m.push([x+r*c,top+r*s,z],[0,0,1],.5+.5*c,1-s,pane)
    if(i)m.indices.push(first,first+i,first+i+1)
    if(i%3===1)m.rod([x,top,z+.042],[x+r*c,top+r*s,z+.042],.039,iron,4)
  }
  m.box(x,top-.032,z+.049,w,.074,.101,iron)
  m.box(x,y,z+.049,.051,stem,.085,iron)
  archRim(m,x,top,z,r,.255,rim,.175,n)
  archRim(m,x,top,z+.17,r,.044,gilt,.045,n)
}

export function panel(m:Fabric,x:number,y:number,z:number,w:number,h:number,slot:number,b=.086){
  m.box(x,y-b,z,w+b*2,h+b*2,.113,walnut)
  m.box(x,y-b*.648,z+.055,w+b*1.296,h+b*1.296,.049,gilt)
  m.sign(x,y,z+.082,w,h,voice(slot,.116))
}

/** Pleated velvet, with a cutwork edge and scalloped valance. Each fold
 * bends the cloth normal. No transparent billboards along the opening. */
export function veil(m:Fabric,x:number,y:number,z:number,w:number,h:number,slot=15){
  const n=60
  for(let i=0;i<n;i++){
    const fold=(j:number,top:boolean,lace=false):Vec=>{
      const t=j/n,v=Math.sin(t*TAU*12),a=t*TAU*1.5
      const low=lace?h-.526-.291*Math.abs(Math.sin(a)):.011+.024*v
      return [x+(t-.5)*w,y+(top?h:low),z+.071*v+(lace?.177:0)]
    }
    for(const lace of [false,true]){
      const t=i/n,q=(i+1)/n
      m.quad(fold(i+1,false,lace),fold(i+1,true,lace),fold(i,true,lace),fold(i,false,lace),voice(lace?14:slot),t-q,-1,q,1)
    }
  }
  m.rod([x-w*.54,y+h,z+.102],[x+w*.54,y+h,z+.102],.083,gilt)
}

export function kebero(m:Fabric,x:number,y:number,z:number,a=0,k=1){
  const i=m.data.length
  // A two-headed church drum laid on its side. Strap lies over the body.
  const front:Vec=[0,.366,.342],back:Vec=[0,.266,-.342]
  m.rod(back,front,.529,scarlet,18,.697,true)
  m.rod([0,.26,-.382],back,.525,linen,18,.53,true)
  m.rod(front,[0,.37,.382],.683,linen,18,.683,true)
  for(let j=0;j<13;j++){
    const point=(u:number,p:Vec,d:number):Vec=>[Math.cos(u)*d,p[1]+Math.sin(u)*d,p[2]]
    const a=TAU*j/13,b=a+Math.PI/13,c=b+Math.PI/13
    m.rod(point(a,front,.351),point(b,back,.27),.019,band,4)
    m.rod(point(b,back,.27),point(c,front,.351),.019,band,4)
  }
  m.rod([0,.56,-.286],[-.226,.765,.128],.063,brass,5)
  m.rod([-.226,.765,.128],[0,.723,.293],.055,brass,5)
  m.place(x,y,z,a,k,i)
}

/** Seating is confined to the perimeter of the ambulatory. */
export function pew(m:Fabric,x:number,z:number,w:number,a:number){
  const i=m.data.length
  m.box(0,.395,0,w,.067,.483,walnut,0,true)
  m.box(0,.571,-.218,w,.311,.074,walnut)
  m.box(0,.86,-.218,w+.025,.045,.087,gilt)
  for(const s of [-1,1]){
    m.box(s*(w*.5-.065),.019,0,.094,.54,.442,walnut)
    m.box(s*(w*.5-.065),.533,-.197,.094,.412,.12,walnut)
  }
  m.place(x,0,z,a,1,i)
}

export function candleStand(m:Fabric,x:number,y:number,z:number){
  const fire=light(0xffb447,3.7,2.577)
  m.lathe(x,z,[[.204,y],[.207,y+.052],[.054,y+.117],[.035,y+.75],[.318,y+.808],[.317,y+.856],[.01,y+.859]],10,brass)
  for(let j=0;j<9;j++){
    const a=j*TAU/9,u=x+.23*Math.cos(a),v=z+.23*Math.sin(a),h=.086+.012*((j*7)%11)
    m.cylinder(u,y+.853,v,.016,h,5,linen)
    m.rod([u,y+.854+h,v],[u+.013,y+.913+h,v],.026,fire,4,.004)
  }
}
