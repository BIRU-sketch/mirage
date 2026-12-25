import {deckRise} from '../kinf.ts'
import {Fabric,type Draft,type Surface,type Vec,TAU,light,metal,pane,paint,stone,screen,grass,brass,iron,pearl,silver,rounded} from './fabric.ts'
import {rosette} from './planting.ts'
import {sweep} from './sculpt.ts'

const ceramic=metal(0xe7e1ce,.24),jet=metal(0x253139,.29),cabin=pane(0x163446,3.31)
const enamel=metal(0x0d6862,.32),matte=paint(0x434b4e),yellow=paint(0xf1c052)
const blue=light(0x87f6ff,2.25,.28),gold=light(0xffac30,2.2,.17),red=light(0xec4a2f,3.31,.22)
const fuel=[paint(0x278858),paint(0xf4cc58),paint(0xb53b30)]
const r=15.93,d=deckRise
const joint=(x:number,y:number,z:number,a:number,w:number):Vec=>[x+w*Math.cos(a),y,z+w*Math.sin(a)]

// The transfer deck is built on the central service core. Its underside
// stays open between the braces so it reads from the streets below.
export function skyport(id:number):Draft{
  return (m,t,f)=>{
    const wall=stone(0xd4bd98,.46)
    m.cylinder(0,-3.8,0,6.08,7.95,14,jet)
    m.lathe(0,0,[[5.78,2.31],[8.24,3.22],[r,4.71],[r,d-.27]],32,enamel)
    m.cylinder(0,d-.276,0,r+.138,.276,32,ceramic,matte)
    t.ring(0,4.991,0,r+.076,.261,.122,48,blue)
    for(let j=0;j<16;j++){
      const a=TAU*j/16
      m.rod(joint(0,-.83,0,a,4.919),joint(0,d-.578,0,a,15.47),.81,ceramic,5,.47)
      const [x,,z]=joint(0,d,0,a,15.47)
      if(z>-8)t.cylinder(x,d,z,.146,.134,6,j%2?jet:enamel,j%2?gold:blue)
      if(j%4===0)t.dome(15.983*Math.cos(a),5.302,15.983*Math.sin(a),.133,.146,red,7,3,true)
    }
    // Concentric alignment markings and a double chevron pointing to
    // the illuminated transfer cabin.
    t.ring(0,d+.016,0,10.28,.197,.016,44,ceramic)
    t.ring(0,d+.017,0,14.04,.129,.02,48,yellow)
    t.ring(0,d+.014,0,7.38,.123,.018,40,yellow)
    for(let i=0;i<44;i++){
      const a=TAU*(i+.5)/44,c=Math.cos(a),s=Math.sin(a)
      t.box(10.82*c,d+.026,10.82*s,.441,.039,.102,i%11===0?pearl:ceramic,a)
      if(s>-.55)f.box(15.27*c,d+.013,15.27*s,.042,.03,1.47,jet,a)
      for(let k=0;k<3;k++){
        const b=(k+1)*.045
        f.box((14.39+b)*c,d+.012,(14.39+b)*s,.046,.017,1.97,fuel[k],a)
      }
    }
    t.box(-2.45,d+.032,0,.67,.035,5.17,ceramic)
    t.box(2.45,d+.032,0,.67,.035,5.17,ceramic)
    t.box(0,d+.038,0,4.23,.034,.69,ceramic)
    for(let k=0;k<3;k++)for(const s of [-1,1]){
      t.box(-7.04-k*1.33,d+.022,1.17*s,.311,.033,2.71,yellow,-s*.439)
      t.box(.557*s,d+.023,-6.64-k*.78,1.29,.02,.183,gold,s*.542)
    }
    // Arrival hall, clerestory, wing roof and submerged lifts.
    const stand=rounded(0,-12.67,17.32,6.26,2.29,3)
    m.prism(stand,1.57,4.19,jet,wall,true)
    m.prism(stand,d,3.44,cabin)
    m.prism(rounded(0,-12.67,18.6,7.33,2.91,4),d+3.427,.49,ceramic,jet,true)
    m.prism(rounded(0,-12.67,16.8,6.37,2.3,3),d+3.917,.16,enamel)
    t.edging(stand,d+3.17,.088,.193,pearl)
    for(let j=-3;j<=3;j++){
      t.box(j*2.026,d,-9.53,.119,3.38,.119,brass)
      t.box(j*2.026,d,-15.801,.116,3.38,.112,brass)
    }
    t.box(0,d+3.51,-9.064,7.72,1.982,.206,enamel)
    t.sign(0,d+3.57,-8.952,7.603,1.871,screen(108+id,1.14))
    t.box(0,d+.94,-15.908,7.45,1.98,.176,enamel)
    t.sign(0,d+1,-16.012,7.36,1.84,screen(106,1.13),Math.PI)
    for(const side of [-1,1]){
      t.box(1.187*side,d,-9.405,2.322,2.57,.133,pane(0x143a3c,2.61))
      f.box(1.19*side,d+.89,-9.31,2.324,.047,.021,blue)
      t.box(1.643*side,d+.011,-7.41,.114,.037,4.23,ceramic)
      const x=9.43*side
      t.cylinder(x,d,-9.041,1.09,.48,9,ceramic,grass())
      rosette(f,x,d+.45,-9.041,1.144,2.22,17)
      for(let k=0;k<=3;k++){
        const a=(-.18-k*.168)*side+(side<0?Math.PI:0)
        const p=joint(0,d,0,a,15.634)
        f.rod(p,[p[0],d+.971,p[2]],.053,brass)
        if(k)f.rod([p[0],d+.93,p[2]],joint(0,d+.93,0,a+side*.168,15.634),.059,silver)
      }
      for(let i=0;i<5;i++)f.box(side*(i+1.62),d+4.09,-12.71,.938,.073,4.22,pane(0x203c51,2.2))
    }
    for(let j=-1;j<=1;j+=2){
      t.box(0,d-1.29,j*16.03,5.282,1.08,.133,jet)
      t.sign(0,d-1.26,j*16.116,5.196,1.022,screen(106,.99),j<0?Math.PI:0)
    }
    // Passenger boarding lamps, synced to a shared simulated timetable.
    for(let i=-3;i<=3;i++)f.box(i*.364,d+2.833,-9.256,.303,.153,.123,[14,0x73f2d5,id,0])
  }
}


const china:Surface=[10,0xe2dfd5,0,0],livery:Surface=[11,0x167260,0,0]
const glass=pane(0x162a37,2.18)
const tread=paint(0x202426)
const foil=(g:Fabric,a:Vec,b:Vec,c:Vec,d:Vec,s:Surface)=>{
  g.quad(a,b,c,d,s)
  g.quad(d,c,b,a,s)
}

// Nose is local +X. A tapered, pressurised cabin sits below a swept
// wing. The two longitudinal lift beams carry four rotors per side.
export function shuttle(detail:number){
  const g=new Fabric(),high=detail===2,mid=detail>0
  const ringSize=high?24:mid?16:8
  // Station, centre line, height and half-breadth.
  const body=high?[
    [-5.487,1.773,.113,.144],[-4.8,1.678,.339,.367],[-3.54,1.47,.626,.715],
    [-2.712,1.408,.933,.966],[-2.32,1.34,1.068,1.062],[1.84,1.34,1.068,1.062],
    [2.376,1.33,.996,1.044],[3.19,1.204,.824,.969],[3.788,1.03,.588,.781],
    [4.097,.993,.366,.589],[4.324,.953,.054,.159],[4.336,.957,.012,.014]
  ]:[
    [-5.37,1.766,.084,.113],[-2.436,1.35,1.02,1.027],[1.96,1.35,1.02,1.027],
    [3.642,1.083,.663,.838],[4.302,.971,.062,.1]
  ]
  const rings=body.map(([x,y,h,w])=>Array.from({length:ringSize},(_,j):Vec=>{
    const a=j*TAU/ringSize
    return [x,y+h*Math.cos(a),w*Math.sin(a)]
  }))
  // Cross the circumferential tangent with the longitudinal one. Reuse
  // these normals across paint boundaries so the glazing follows the nose.
  const normals=rings.map((ring,i)=>ring.map((_,j):Vec=>{
    const [,,h,w]=body[i],a=j*TAU/ringSize
    const A=rings[Math.max(i-1,0)][j],B=rings[Math.min(i+1,rings.length-1)][j]
    const ny=w*Math.cos(a),nz=h*Math.sin(a)
    const nx=-((B[1]-A[1])*ny+(B[2]-A[2])*nz)/(B[0]-A[0])
    const d=Math.hypot(nx,ny,nz)
    return [nx/d,ny/d,nz/d]
  }))
  for(let i=0;i<rings.length-1;i++){
    for(let j=0;j<ringSize;j++){
      const next=(j+1)%ringSize
      const u=(j+.5)/ringSize
      const sector=Math.min(u,1-u)
      const wind=(high?i>=6&&i<=7:i===2)&&sector<.242&&sector>.036
      const skin=wind?glass:sector>.362?livery:sector>.31?jet:china
      const offset=g.data.length/12
      g.push(rings[i][j],normals[i][j],i,j,skin)
      g.push(rings[i][next],normals[i][next],i,j+1,skin)
      g.push(rings[i+1][next],normals[i+1][next],i+1,j+1,skin)
      g.push(rings[i+1][j],normals[i+1][j],i+1,j,skin)
      g.indices.push(offset,offset+1,offset+2,offset,offset+2,offset+3)
    }
  }
  for(const side of [-1,1]){
    const t=side
    const root:Vec=[.716,2.323,.52*t],end:Vec=[-.329,2.665,7.07*t]
    const inner:Vec=[-1.7,2.223,.52*t],outer:Vec=[-1.121,2.51,7.07*t]
    foil(g,root,end,outer,inner,china)
    if(mid){
      const a:Vec=[.723,2.185,.52*t],b:Vec=[-.329,2.581,7.07*t]
      foil(g,a,b,end,root,livery)
      foil(g,a,inner,outer,b,jet)
      foil(g,end,outer,[-1.331,3.386,7.394*t],[-.947,3.411,7.394*t],livery)
      g.rod([-.93,3.408,7.391*t],[-1.32,3.408,7.391*t],.104,t>0?light(0x31ef79,4.1,.4):red,4)
    }
    foil(g,[-4.59,1.799,.086*t],[-5.45,1.658,.113*t],[-5.773,2.679,2.133*t],[-4.893,2.678,2.133*t],livery)
    foil(g,[-5.772,2.68,2.13*t],[-5.94,3.596,2.23*t],[-5.518,3.569,2.239*t],[-4.895,2.68,2.132*t],china)
    if(high)for(let j=0;j<3;j++){
      const z=(2.176+j*.011)*t,h=2.984+.135*j
      foil(g,[-5.79,h,z],[-5.85,h+.105,z+.016*t],[-5.284,h+.105,z+.016*t],[-5.209,h,z],fuel[2-j])
    }
    for(let j=0;j<4;j++){
      const x=-1.891+j*.943
      if(mid){
        g.box(x,1.257,1.037*t,.678,.669,.087,jet)
        g.box(x,1.308,1.079*t,.605,.56,.043,glass)
        if(high){
          g.box(x,1.296,1.105*t,.436,.026,.011,brass)
          g.box(x,1.783,1.104*t,.509,.039,.01,light(0xffcb86,.92,.016))
        }
      }
    }
    if(mid){
      g.box(0,.824,1.024*t,4.61,.174,.027,livery)
      g.box(.08,.783,1.013*t,4.314,.035,.03,yellow)
      g.box(2.048,1.407,.991*t,.652,.629,.102,glass)
      g.rod([2.575,.941,.716*t],[2.26,.569,1.19*t],.166,jet,6)
      g.rod([-2.14,.687,.518*t],[-2.31,.216,1.277*t],.177,jet,6)
      g.box(0,.124,1.191*t,5.34,.148,.211,jet)
      g.box(0,.046,1.191*t,5.58,.08,.221,tread)
      g.rod([1.463,.808,.669*t],[1.782,.177,1.191*t],.127,silver)
      g.rod([2.67,.203,1.191*t],[2.951,.405,1.191*t],.159,jet,6)
      if(high){
        g.box(-.416,2.312,.54*t,1.06,.106,.18,livery)
        for(let i=0;i<3;i++)g.box(-1.032+i*.896,.323,1.283*t,.811,.124,.197,silver)
        for(const x of [-2.346,-1.442,1.478]){
          g.box(x,1.016,1.065*t,.023,1.072,.034,iron)
          g.box(x+.137,1.104,1.082*t,.169,.046,.032,copperRail)
        }
        g.box(-.11,1.002,1.051*t,1.019,.25,.017,enamel)
        g.sign(-.11,1.009,1.063*t,.966,.236,screen(106,.88),t>0?0:Math.PI)
        for(let j=0;j<3;j++)g.rod([3.76,.879,t*(.692+j*.037)],[3.99,.912,t*(.492+j*.032)],.052,pearl)
      }
    }else g.box(.12,1.24,t,4.66,.653,.082,glass)
    for(let lane=0;lane<2;lane++){
      const z=(2.665+lane*3.003)*t,x=-.08-lane*.338
      if(mid){
        sweep(g,[[x-2.683,2.397,z,.088],[x-2.381,2.422,z,.202],[x+2.155,2.535,z,.203],[x+2.569,2.547,z,.055]],china,high?8:5)
      }else g.box(x-.06,2.344,z,5.1,.206,.277,china)
      for(const end of [-1,1]){
        const mx=x+2.26*end
        if(mid){
          g.cylinder(mx,2.423,z,.329,.491,high?10:6,jet,livery)
          g.cylinder(mx,2.91,z,.176,.201,8,silver)
          g.dome(mx,3.096,z,.184,.192,china,7,3)
          const blade:Surface=[16,0x222f34,mx,z]
          for(let i=0;i<4;i++){
            const a=TAU*i/4,c=Math.cos(a),s=Math.sin(a)
            const p=(u:number,v:number,h=0):Vec=>[mx+c*u-s*v,3.086+h,z+s*u+c*v]
            foil(g,p(.096,-.05),p(.19,.112,.056),p(1.283,.13,.015),p(1.311,.028),blade)
            if(high)foil(g,p(1.296,.029),p(1.282,.13,.015),p(1.346,.133,.014),p(1.359,.056),[16,0xefab36,mx,z])
          }
        }else g.box(mx,2.42,z,.672,.462,.432,jet)
      }
    }
  }
  if(mid){
    const ring=new Fabric()
    ring.ring(0,-.188,0,1.073,.137,.337,high?22:10,jet,ceramic)
    ring.cylinder(0,-.204,0,.275,.457,10,livery)
    for(let j=0;j<5;j++){
      const a=TAU*j/5
      ring.box(.526*Math.cos(a),-.021,.526*Math.sin(a),.897,.057,.138,[17,0x304341,0,0],a)
    }
    for(let k=0;k<ring.data.length;k+=12){
      for(const off of [k,k+3]){
        const x=ring.data[off],y=ring.data[off+1]
        ring.data[off]=-y;ring.data[off+1]=x
      }
    }
    g.copy(ring,-5.706,1.769,0)
    g.dome(3.717,1.39,0,.183,.083,[18,0xfffbdb,4,0],7,3)
    g.dome(0,2.454,0,.16,.142,[18,0xff3021,6,.428],7,3)
  }else{
    g.box(3.493,.838,0,.666,.258,.486,[18,0xfffbdb,5,0])
    g.box(-4.933,1.81,0,.553,.384,.403,red)
  }
  return g
}
const copperRail=metal(0xaf7744,.31)
