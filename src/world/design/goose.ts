import {Geometry,type Vec,type Surface} from '../mesh.ts'
import {unit} from './fabric.ts'

// Body axes are +Z towards the bill, X across the wings, Y up from
// the water line. The final channel selects an articulation in the
// vertex shader. Shared dorsal/ventral bands follow the same sections.
type Station=[z:number,y:number,width:number,height:number]
const tint=(rgb:number,id=0):Surface=>[(rgb>>16)/255,(rgb>>8&255)/255,(rgb&255)/255,id]
const tau=Math.PI*2

function form(g:Geometry,x:number,path:Station[],crown:Surface,belly=crown,n=12){
  for(let j=0;j<path.length;j++){
    const [z,y,w,h]=path[j],lo=path[Math.max(0,j-1)],hi=path[Math.min(j+1,path.length-1)]
    const v=j/(path.length-1)
    for(let k=0;k<=n;k++){
      const u=k/n,a=tau*u,c=Math.cos(a),s=Math.sin(a)
      const x0=x+w*c,y0=y+h*s
      const dz=hi[0]-lo[0]
      const slopeX=(hi[2]-lo[2])*c
      const slopeY=hi[1]-lo[1]+s*(hi[3]-lo[3])
      const normal=unit([h*c*dz,w*s*dz,-slopeX*h*c-slopeY*w*s])
      const tone=Math.max(0,Math.min(1,s*.89+.58))
      const style:Surface=[
        belly[0]+tone*(crown[0]-belly[0]),belly[1]+tone*(crown[1]-belly[1]),
        belly[2]+tone*(crown[2]-belly[2]),crown[3],
      ]
      const index=g.data.length/12
      g.push([x0,y0,z],normal,u,v,style)
      if(j&&k)g.indices.push(index-n-2,index-n-1,index,index-n-2,index,index-1)
    }
  }
}
function feather(g:Geometry,a:Vec,b:Vec,c:Vec,d:Vec,color:Surface){
  const i=g.data.length/12
  for(const [k,p] of [a,b,c,d].entries()){
    const normal=unit([p[0]*.15,1,p[2]+.05])
    g.push(p,normal,k===0||k===3?0:1,k<2?0:1,color)
  }
  g.indices.push(i,i+1,i+2,i,i+2,i+3)
}

export function goose(flying:boolean,fine:boolean){
  const g=new Geometry()
  const count=fine?16:8
  const y=flying?.027:0
  form(g,0,[[-.294,.083,.004,.008],[-.226,.058,.068,.055],[-.155,.039,.094,.104],
    [-.061,.034,.121,.121],[.047,.03,.128,.126],[.132,.044,.101,.112],
    [.188,.061,.069,.083],[.219,.067,.009,.021]],tint(0x73695f),tint(0xb2a296),count)
  const neck:Station[]=flying?[
    [.067,.074,.082,.081],[.129,.087,.076,.069],[.211,.094,.051,.049],
    [.291,.099,.035,.039],[.362,.103,.043,.033],
  ]:[
    [.063,.091,.077,.079],[.117,.117,.078,.075],[.156,.151,.065,.074],
    [.17,.192,.043,.06],[.191,.224,.049,.041],
  ]
  form(g,0,neck,tint(0xb5a695,1),tint(0xc0b0a3,1),count)
  const headZ=flying?.367:.192,headY=flying?.111:.237
  form(g,0,[[-.051,.001,.003,.009],[-.036,.004,.036,.045],[-.009,.006,.045,.049],
    [.026,.005,.042,.043],[.048,-.003,.027,.033],[.058,-.009,.006,.012]]
    .map(([z,h,w,d]):Station=>[headZ+z,headY+h,w,d]),tint(0xb2a699,1),tint(0x9a9084,1),count)
  form(g,0,[[headZ+.032,headY-.006,.018,.023],[headZ+.052,headY-.012,.02,.015],
    [headZ+.084,headY-.019,.011,.009],[headZ+.09,headY-.022,.005,.005]],
    tint(0x262329,1),tint(0x121117,1),fine?9:5)
  for(const sign of [-1,1]){
    if(fine){
      const eye=headZ+.013
      form(g,sign*.043,[[eye-.006,headY+.011,.002,.001],[eye,headY+.011,.0049,.0058],
        [eye+.006,headY+.011,.002,.001]],tint(0x171115,4),tint(0x171115,4),7)
      form(g,sign*.0476,[[eye,headY+.013,.0008,.0009],[eye+.002,headY+.013,.0007,.001]],tint(0xe4d8c2,4),undefined,4)
    }
    if(!flying){
      const x=sign*.079
      form(g,x,[[-.285,.112,.005,.009],[-.214,.091,.023,.041],[-.144,.076,.035,.063],
        [-.042,.071,.053,.078],[.043,.075,.052,.073],[.092,.07,.021,.037]],
        tint(0x564942),tint(0x262932),count)
      // Blue coverts peek out under the layered brown scapulars.
      form(g,sign*.11,[[-.179,.065,.008,.015],[-.116,.064,.019,.041],
        [-.046,.067,.024,.047],[.026,.058,.021,.029],[.048,.061,.011,.016]],
        tint(0x6d87ad),tint(0x7592b3),fine?10:5)
      form(g,sign*.089,[[-.223,.134,.003,.005],[-.158,.143,.028,.026],
        [-.06,.131,.05,.032],[.011,.12,.045,.039],[.076,.096,.031,.029]],
        tint(0x5c4a40),tint(0x867468),fine?11:6)
    }else{
      // Continuous shoulder, elbow and hand with separated flight
      // feathers. Hinge weights are functions of span on both surfaces.
      const wing=(x:number,h:number,z:number):Vec=>[sign*x,h+y,z]
      const patch=(a:Vec,b:Vec,c:Vec,d:Vec,color:number)=>feather(g,a,b,c,d,tint(color,2))
      const front=(t:number)=>.104+.056*Math.sin(t*3.82)-.084*t*t*t
      const span=(t:number)=>.059+.487*t
      const shoulder=(t:number)=>.057+.047*Math.sin(.64+t*3.05)
      const point=(t:number,v:number):Vec=>{
        const chord=.222-.053*t-.042*t**5
        return wing(span(t)-v*.022*(1-t),shoulder(t)+.017*Math.sin(v*3.14)-.028*v,front(t)-chord*v)
      }
      const sections=fine?14:7
      for(let i=0;i<sections;i++){
        const t=i/sections,u=(i+1)/sections
        const start=t<.28?0x6a594d:t<.8?0x92a6be:0x465066
        patch(point(t,0),point(u,0),point(u,.27),point(t,.27),start)
        patch(point(t,.27),point(u,.27),point(u,.68),point(t,.68),t<.21?0x544643:t<.87?0x7089a8:0x293244)
        patch(point(t,.68),point(u,.68),point(u,.965),point(t,.965),t<.14?0x504939:t<.84?0x334656:0x222835)
      }
      const number=fine?20:11
      for(let i=0;i<number;i++){
        const t=i/number,e=(i+1)/number,frac=(i+.5)/number
        const tip=(k:number,turn:number):Vec=>{
          const x=.074+.54*k+.038*k*k-.005*turn
          const back=.211-.094*k**6-.013*turn+.023*Math.sin(3.14*k)
          return wing(x,shoulder(k)-.037-.006*turn,-back)
        }
        const left=point(t,.905),right=point(e,.905)
        const key=i%3===0?0x222025:i%3===1?0x302d33:0x272832
        const a=tip(t,1),b=tip(e,.76)
        patch(left,right,b,a,key)
        if(fine)patch(a,b,tip(frac+.35/number,.31),tip(frac-.29/number,0),key)
      }
    }
    for(let k=0;k<3;k++){
      const x=(.035+k*.012)*sign
      feather(g,[x,.066,-.139],[.006*sign,.096,-.17],
        [sign*.019,.087,-.326+k*.011],[x*1.38,.09,-.322+k*.021],tint(k===2?0xdfdbd0:0x353333,3))
    }
  }
  return g.packet()
}
