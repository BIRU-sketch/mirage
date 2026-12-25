/** Exterior interpretation of the 1961 Africa Hall after the 2024
 * conservation project. The entrance is a shallow concave curtain wall
 * resting on its colonnade. The drum and shell are behind the parapet. */
import {Fabric,TAU,type Vec,type XZ,type Draft,type Surface,stone,tile,metal,pane,screen,light} from './fabric.ts'

const calcite=stone(0xe8dfc8),tessera=stone(0xb29272,.137),granite=stone(0x726050,.37)
const lintel=metal(0xe8dfc5,.18),copper=metal(0xaf7851,.31),stainless=metal(0xbdc1b9,.6)
const lead=metal(0x747b7c,.32),dark=metal(0x223338,.19),brown=metal(0x513323,.23)
const windowGlass=pane(0x26434a,6.22,2)
const gateGlass=pane(0x1c2b2e,4.09,2)
const warm=light(0xffd493,1.93,.051)
const floor=tile(0xd4cbbb,.773)
const opening=39.54
const front=(x:number)=>16.56+.00328*x*x

function ribs(m:Fabric,t:Fabric,f:Fabric){
  m.cylinder(0,15.47,0,17.59,1.876,40,windowGlass,lead)
  m.lathe(0,0,[[18.13,17.151],[18.133,17.457],[11.04,19.071],[10.961,19.31],
    [10.887,19.391],[6.17,19.96],[6.167,20.136],[2.297,20.436],[2.297,20.506],[.012,20.559]],48,stainless)
  t.ring(0,17.374,0,18.22,.281,.146,48,lead)
  t.ring(0,19.264,0,11.065,.295,.177,44,lead)
  t.ring(0,19.964,0,6.223,.256,.164,36,lead)
  for(let j=0;j<88;j++){
    const a=j*TAU/88,c=Math.cos(a),s=Math.sin(a)
    t.box(c*17.58,15.569,s*17.58,.215,1.732,.195,lintel,a)
    f.rod([c*18.137,17.455,s*18.137],[c*10.982,19.109,s*10.982],.079,lead,4)
    if(j%2===0)f.rod([c*10.96,19.405,s*10.96],[c*6.14,20.006,s*6.14],.064,lead,4)
  }
}

// Original blue medallion with a relief of the continent. The lettering
// on the cornice is legible on the approach from Menelik II Avenue.
function medallion(t:Fabric,f:Fabric){
  const blue=metal(0x4284ac,.301),enamel=light(0x7ad9ff,1.72,.326)
  const y=18.485,z=17.65
  for(const s of [-1,1])t.box(s*.994,15.534,z,.128,2.7,.19,lead)
  const outline:XZ[]=[[-.422,1.211],[.085,1.319],[.269,1.125],[.654,1.074],
    [.868,.633],[1.116,.611],[.81,.094],[.839,-.31],[.539,-.586],
    [.314,-1.121],[-.017,-1.282],[-.255,-.878],[-.28,-.573],[-.501,-.323],
    [-.488,.056],[-1.02,.076],[-1.245,.526],[-1.035,.948],[-.71,1.032]]
  for(let j=0;j<outline.length;j++){
    const [x,h]=outline[j],[a,b]=outline[(j+1)%outline.length]
    t.triangle([0,y+.34,z],[a,y+b,z],[x,y+h,z],blue)
    t.triangle([0,y+.34,z],[x,y+h,z],[a,y+b,z],blue)
  }
  f.rod([.963,y-.653,z],[.811,y-.995,z],.152,blue)
  for(let j=0;j<48;j++){
    const v=(i:number,r:number):Vec=>[r*Math.cos(i*TAU/48),y+r*Math.sin(i*TAU/48),z]
    t.rod(v(j,1.648),v(j+1,1.648),.185,blue,5)
    f.rod(v(j,1.54),v(j+1,1.54),.058,enamel)
    if(j>1&&j<22)continue
    f.rod(v(j,1.78),v(j+(j<36?-1:1),2.213),.221,blue,4,.029)
  }
}

function curtain(m:Fabric,t:Fabric,f:Fabric){
  const n=18,w=opening/n
  const frame=(g:Fabric,x:number,y:number,d:number,width:number,h:number,depth:number,s:Surface)=>{
    g.box(x,y,front(x)+d,width,h,depth,s,Math.atan(x*.00656))
  }
  for(let j=0;j<n;j++){
    const x=w*(j+.5)-opening/2,q=x-w*.5
    const a=Math.atan(x*.00656)
    const panel=w/Math.cos(a)+.032
    frame(m,x,4.917,.012,panel,9.885,.369,windowGlass)
    frame(m,x,.244,-1.942,panel,4.527,.266,gateGlass)
    frame(t,x,13.916,.224,panel,1.027,.159,lead)
    frame(t,x,4.633,.143,panel,.404,.37,calcite)
    frame(t,x,7.491,.184,panel,.088,.22,lintel)
    frame(t,x,13.633,.188,panel,.099,.225,lintel)
    frame(t,x,-.087,-1.421,panel,.331,1.704,floor)
    frame(f,x,3.095,-1.759,panel,.116,.21,stainless)
    frame(f,x,.256,-1.686,panel,.278,.127,brown)
    if(j>=7&&j<11){
      for(const sign of [-1,1]){
        frame(f,x+sign*.447,1.166,-1.701,.054,.885,.156,copper)
        frame(f,x+sign*.861,.267,-1.72,.082,2.899,.137,copper)
      }
      frame(f,x,3.87,-1.473,panel*.64,.19,.151,warm)
    }
    frame(t,q,4.61,.316,.209,10.331,.452,copper)
    frame(f,q,5.001,.556,.146,9.735,.071,lintel)
    frame(t,q,.194,-1.796,.132,4.31,.311,copper)
    if(j%2===0){
      frame(m,q,0,.17,.41,4.625,.526,calcite)
      frame(t,q,.066,.482,.39,.261,.293,granite)
      frame(t,q,4.189,.397,.595,.531,.421,tessera)
      frame(f,q,3.836,.529,.214,.321,.17,warm)
    }
  }
  m.box(0,14.828,15.939,40.41,1.051,6.073,calcite,0,true)
  m.box(0,4.419,15.791,40.04,.429,6.76,calcite,0,true)
  t.box(0,4.569,19.21,40.322,.139,.154,lead)
  for(const s of [-1,1]){
    m.box(s*19.99,-.226,17.705,.898,16.102,2.54,tessera)
    t.box(s*19.46,4.856,17.86,.117,9.991,.34,lintel)
    f.box(s*19.74,.093,19.17,.186,.368,.368,warm)
  }
  t.box(0,3.72,19.176,5.49,1.418,.387,lead)
  t.sign(0,3.756,19.391,5.401,1.35,screen(14,.472))
  // Thin bronze handrail across the bowed gallery.
  for(let j=-28;j<=28;j++)f.box(j*.677,4.845,18.998,.038,.991,.049,copper)
  f.box(0,5.829,18.99,38.24,.063,.075,copper)
}

export const africaHall:Draft=(m,t,f)=>{
  m.box(0,-6.39,-2.14,40.378,21.596,32.357,tessera)
  m.box(0,14.916,-2,40.567,.891,34.158,calcite)
  m.box(-.47,-6.42,-21.688,54.277,19.912,8.01,windowGlass)
  m.box(-.47,13.465,-21.74,54.821,.55,8.359,calcite)
  for(const sign of [-1,1]){
    const x=sign*20.222
    m.box(x,.022,-.467,.27,13.668,29.477,tessera)
    m.box(x,8.567,-13.04,.307,4.244,8.314,windowGlass)
    t.box(x+.224*sign,8.51,-13.04,.457,.244,8.625,calcite)
    for(let j=-4;j<=4;j++)t.box(x+.206*sign,8.54,-13.04+j*.96,.351,4.334,.079,copper)
    t.box(x+.184*sign,13.347,-.54,.271,.337,31.658,calcite)
    const edge=-.47+27.158*sign
    m.box(edge,.009,-21.687,.427,13.41,8.394,calcite)
    for(let j=0;j<31;j++){
      const y=1.179+j*.408
      f.box(x+.171*sign,y,1.566,.079,.026,23.25,j%3?granite:calcite)
    }
  }
  for(let j=-13;j<=13;j++)t.box(j*1.959-.47,-.103,-25.766,.237,13.8,.331,lintel)
  for(const y of [4.43,8.8,13.327])t.box(-.47,y,-25.718,54.82,.202,.753,calcite)
  ribs(m,t,f)
  curtain(m,t,f)
  medallion(t,f)
  m.wash()
}

// A shallow splay on the office wings distinguishes the rhythm of the
// upright fins from the continuous panes across the Hall. Warm inset
// mosaics sit to either side of the glazed central lift core.
export const secretariat:Draft=(m,t,f)=>{
  const stonework=stone(0xd6cdba,.614),fillet=metal(0xb4ada0,.581)
  const infill=stone(0x94705d,.286),enamel=stone(0x8b462c,.081)
  const smoke=pane(0x2b424a,3.801,4)
  const band=pane(0x41616a,3.811,1)
  const top=36.28
  m.box(0,-9.26,.091,26.11,46.016,25.526,smoke)
  m.box(0,36.747,.241,26.327,.616,25.992,calcite)
  m.box(-1.42,37.21,.205,10.75,1.39,10.16,stonework)
  m.box(-1.42,38.56,.205,11.17,.392,10.49,lead)
  for(const s of [-1,1]){
    const g=new Fabric(),trim=new Fabric(),fine=new Fabric()
    const x=s*34.741
    g.box(0,-10,-.014,44.697,14.22,18.937,gateGlass)
    g.box(0,4.218,.071,44.876,top-4.218,19.347,band)
    g.box(0,top,-.066,45.271,.682,20.123,stonework)
    g.box(s*22.27,-1.152,.055,.726,37.952,20.031,stonework)
    g.box(0,36.657,.054,42.865,1.067,17.66,lead)
    for(const k of [-1,1]){
      const z=k*9.834
      for(let j=-8;j<=8;j++){
        const u=j*2.76
        trim.box(u,3.94,z,.219,32.789,.558,calcite)
        if(!(j%2))trim.box(u,-5.734,k*9.427,.506,10.267,.582,stonework)
        fine.box(u,4.321,z+k*.318,.057,31.965,.061,fillet)
        if(j<8)fine.box(u+1.38,4.263,z-.064*k,.078,32.081,.141,fillet)
      }
      for(let j=0;j<9;j++){
        const y=4.182+j*3.964
        trim.box(0,y,z-.051*k,44.778,.928,.397,stonework)
        fine.box(0,y,z+.138*k,44.831,.116,.241,fillet)
        // The last band caps the eighth storey. A transom above it
        // would be suspended above the roof.
        if(j<8)fine.box(0,y+3.389,z,44.678,.061,.216,fillet)
      }
    }
    for(let j=0;j<10;j++)trim.box(s*22.64,1.182+j*3.521,0,.047,.208,16.512,infill)
    m.copy(g,x,0,1.907,s*.044)
    t.copy(trim,x,0,1.907,s*.044)
    f.copy(fine,x,0,1.907,s*.044)
  }
  for(const k of [-1,1]){
    const z=k*12.823
    for(let i=-2;i<=2;i++){
      t.box(i*4.422,.312,z,.498,36.579,.618,calcite)
      if(i<2)f.box(i*4.422+2.211,1.051,z,.131,35.722,.241,fillet)
    }
    for(let i=0;i<10;i++){
      const y=.212+i*3.972
      t.box(0,y,z,25.89,.495,.909,calcite)
      f.box(0,y+.498,z-.051*k,24.645,.325,.553,infill)
    }
    for(const sign of [-1,1]){
      const x=sign*11.22
      m.box(x,.23,z,3.6,36.982,.579,stonework)
      for(let j=0;j<6;j++){
        const y=3.619+j*5.8
        for(const a of [-1,1])for(const b of [-1,1]){
          const start:Vec=[x+a*1.334,y,z+.345*k]
          const end:Vec=[x,y+b*2.169,z+.345*k]
          t.rod(start,end,.424,enamel,4)
        }
        f.box(x,y-.583,z+k*.304,.297,1.24,.145,enamel)
        f.box(x,y-.106,z+k*.314,1.037,.261,.166,enamel)
      }
    }
  }
}
