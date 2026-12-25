import {contour,type Contour} from './anatomy.ts'
import {paint,metal,type Fabric,type Vec,type Surface} from './fabric.ts'
import {chassis as fabric,detail as skin} from './vehicles.ts'

const ivory=paint(0xe4ded0),midsole=paint(0xbebbad),charcoal=paint(0x282626),rubber=paint(0x251f1d)
export const bone=(s:Surface,index:number):Surface=>[s[0],s[1],s[2],index]
const sat=(f:number)=>Math.max(0,Math.min(1,f))

/** The heel and forefoot land at the two contact points in stride.ts. */
export function shoe(g:Fabric,side:number,z:number,type:number,fine:boolean){
  const run=type===6,trainer=type===0||type===4||type===5||run
  const tag=side*2.3
  const tone=bone(trainer?ivory:charcoal,tag)
  const base=bone(trainer?midsole:rubber,tag)
  const patch=bone(run?fabric:trainer?paint(0x595b5d):paint(0x473d35),tag)
  const n=fine?16:10
  const shape=(p:Vec,a:number)=>{
    const toe=Math.cos(a)
    const s=Math.sin(a)
    const angle=.13*Math.cos(a)
    p[2]+=side*(-.005*toe+.003*Math.sin(a*2))+.005*s*(1+angle)
    if(p[1]<.064){
      p[2]+=.052*(Math.sign(s)*Math.abs(s)**.7-s)
      p[1]+=.006*sat((toe-.71)*3.46)
    }
  }
  contour(g,n,[[.006,.12,.047,.034],[.015,.128,.051,.039],
    [trainer?.036:.026,.13,.05,.04]],base,z,shape)
  contour(g,n,[[trainer?.03:.022,.128,.048,.038],[.048,.128,.05,.038],
    [.063,.121,.049,.032],[.074,.094,.047,.01],[.099,.079,.047,-.005],
    [.123,.063,.043,-.014],[.13,.048,.04,-.011]],tone,z,shape)
  if(!fine)return
  contour(g,12,[[.021,.129,.052,.039],[.026,.13,.052,.039]],
    bone(trainer?ivory:paint(0x675042),tag),z,shape)
  // Heel counter, quarter panels, tongue and five crossed pairs of laces.
  for(const dir of [-1,1]){
    const q:Vec[]=[[-.082,.048,z+.028*dir],[-.037,.099,z+.046*dir],
      [.042,.087,z+.05*dir],[.096,.057,z+.054*dir],[.119,.039,z+.056*dir]]
    const point=(i:number):Vec=>[q[i][0]+.016,q[i][1]-.016,q[i][2]+.001*dir]
    for(let i=0;i<4;i++){
      const a=q[i],b=q[i+1],c=point(i+1),d=point(i)
      if(dir===1)g.quad(a,d,c,b,patch)
      else g.quad(a,b,c,d,patch)
    }
  }
  const shoelace=bone(trainer?ivory:paint(0x372f29),tag)
  for(let i=0;i<4;i++){
    const t=i/3,x=.035+.059*t,y=.117-.042*t
    g.rod([x-.006,y+.002,z-.022],[x+.008,y-.005,z+.021],.004,shoelace,4)
    g.rod([x-.006,y+.002,z+.022],[x+.008,y-.005,z-.021],.0036,shoelace,4)
  }
}

/** Continuous rings at the knee share both the rest surface and pose. */
export function leg(g:Fabric,side:number,z:number,type:number,fine:boolean){
  const bare=type===2||type===3||type===6
  const start=g.data.length
  const bottom:Contour[]=bare?[
    [.063,.033,.029,-.01],[.11,.039,.031,-.014],[.175,.04,.032,-.024],
    [.266,.058,.046,-.026],[.332,.063,.054,-.023],[.394,.053,.051,-.003],
    [.438,.057,.052,.009],[.461,.059,.058,.011],[.493,.062,.059,.014],
    [.553,.071,.066,.012],[.674,.092,.08,.009],[.75,.093,.084,.003]
  ]:[
    [.096,.067,.063,-.007],[.126,.07,.063,-.009],[.168,.076,.067,-.016],
    [.202,.071,.065,-.017],[.325,.077,.069,-.019],[.406,.071,.066,.001],
    [.445,.074,.067,.01],[.459,.077,.072,.013],[.481,.082,.072,.013],
    [.531,.079,.073,.009],[.656,.094,.083,.006],[.753,.094,.073,-.004],[.825,.058,.041,-.002]
  ]
  // The upper section of the calf is sewn into the long skirt model.
  // Hidden thigh rings would otherwise break through on the swing.
  if(type===2||type===3)bottom.splice(8)
  contour(g,fine?12:8,bottom,bare?bone(skin,side):[14,0,11,side],z,(p,a)=>{
    const u=p[1]
    if(!bare){
      const gather=(.37+.63*(1-sat((u-.19)*8)))*Math.sin(156*u+Math.cos(a*3))*Math.cos(a*2)
      p[0]+=.0065*Math.cos(a)*gather
      p[2]+=.005*Math.sin(a)*gather
      if(u<.20)p[1]+=.009*Math.cos(a*3.57)
    }
  })
  for(let i=start;i<g.data.length;i+=12){
    g.data[i+11]=side*(1+sat((.488-g.data[i+1])/.066))
  }
  if(type===6){
    contour(g,9,[[.098,.039,.042,-.016],[.186,.046,.041,-.016]],bone(ivory,2*side),z)
    contour(g,9,[[.15,.044,.044,-.016],[.169,.046,.044,-.016]],bone(fabric,2*side),z)
  }
  shoe(g,side,z,type,fine)
}

function palm(g:Fabric,side:number,fine:boolean,closed:boolean){
  const hand=bone(skin,side*5)
  const z=side*.233
  contour(g,fine?10:7,[[.769,.036,.017,.083],[.79,.044,.023,.08],
    [.814,.043,.026,.072],[.845,.037,.023,.067],[.867,.034,.025,.062],
    [.884,.034,.026,.055]],hand,z)
  if(!fine){
    g.rod([.081,.733,z*.967],[.079,.787,z],.058,hand,6,.075,true)
    return
  }
  for(let j=0;j<4;j++){
    const x=.05+j*.02
    const l=[.053,.067,.077,.069][j]
    const start=g.data.length
    const bent=closed?.84:.4
    const rows:Contour[]=[
      [.782-l,.004,.004,x+.003],[.788-l,.0066,.0064,x+.002],
      [.782-.64*l,.008,.0075,x],[.782-.36*l,.009,.0083,x],
      [.781,.0099,.009,x],[.794,.009,.009,x-.002]
    ]
    contour(g,6,rows,hand,z,(p)=>{
      const v=sat((.782-p[1])/l)
      p[0]+=.006*v
      p[1]+=.71*bent*l*v*v
      p[2]-=side*bent*l*v*(.369+.609*v)
    })
    // A narrow half-tone down the underside separates the curled fingers.
    for(let i=start;i<g.data.length;i+=12)g.data[i+10]=.13
  }
  g.rod([.094,.825,z-side*.011],[.118,.793,z-side*.022],.026,hand,7,.022,true)
  g.rod([.116,.796,z-side*.022],[.127,.769,z-side*.037],.021,hand,6,.016,true)
}

/** The same joint weights control fabric and skin where a cuff ends. */
export function arm(g:Fabric,side:number,type:number,fine:boolean){
  const wrap=type===2,long=type===1||type===4||type===5,run=type===6
  const cloth:Surface=run?bone(fabric,3*side):[14,0,wrap?5:type===5?9:9+type*.125,3*side]
  const z=side*.221
  const n=fine?12:8
  const start=g.data.length
  const arm:Contour[]=[
    [.848,.034,.028,.064],[.875,.037,.032,.058],[.922,.04,.035,.039],
    [.98,.047,.042,.011],[1.038,.054,.05,-.017],[1.092,.052,.048,-.042],
    [1.116,.052,.047,-.049],[1.139,.053,.048,-.048],
    [1.183,.062,.054,-.037],[1.246,.067,.058,-.019],[1.302,.066,.055,-.009]
  ]
  const cover=(p:Vec)=>{
    const v=sat((p[1]-.92)/.42)
    p[2]+=side*(.011+.004*Math.sin(v*3.5)-.039*v*v*v)
  }
  contour(g,n,arm,long?cloth:bone(skin,3*side),z,(p,a)=>{
    cover(p)
    if(long){p[0]+=.011*Math.cos(a);p[2]+=.009*Math.sin(a)}
  })
  contour(g,n,[[run?1.282:1.172,.07,.066,-.028],[run?1.304:1.192,.074,.068,-.026],
    [1.321,.078,.071,-.013],[1.352,.076,.062,-.01],
    [1.379,.065,.053,-.008],[1.396,.042,.037,-.006],[1.404,.012,.014,-.007]],cloth,z,cover)
  for(let i=start;i<g.data.length;i+=12){
    const bend=sat((1.165-g.data[i+1])/.08)
    g.data[i+11]=side*(3+.86*bend)
  }
  if(long||run)contour(g,9,[[.861,.053,.046,.061],[.902,.055,.047,.048]],
    bone(run&&side===1?charcoal:ivory,side*5),z+.011*side)
  if(fine&&(run||type===1)&&side===1){
    const band=bone(charcoal,side*5)
    contour(g,10,[[.877,.052,.044,.059],[.906,.054,.045,.047]],band,z+.011*side)
    g.dome(.061,.891,z+.056,.023,.021,bone(metal(0x8d7147),side*5),9,4,true,.23)
    g.dome(.061,.891,z+.063,.018,.017,band,9,3,true,.13)
  }
  palm(g,side,fine,run||type===3&&side===-1)
}
