import {Fabric,type Draft,type Surface,type Vec,stone,paint,light,pane,tile,screen,metal,iron,slate,
  grass,ivory,silver,brass,pearl,circle,rounded,rectangle,TAU} from './fabric.ts'
import {palm,planter,rosette} from './planting.ts'

const wall=stone(0xa79e8e)
const cement=stone(0xbab3a4)
const basalt=stone(0x645e54,.33)
const hall=pane(0x263837,3.42)
const grille=metal(0xafb8ad,.14)
const path=tile(0xb5a694,.49)

// A local survey rectangle from OSM way 200657467. Local +Z looks
// towards the garden and King George VI Street.
export const nationalMuseum:Draft=(m,t,f)=>{
  // The service undercroft is partially set into the hillside. Heavy
  // textured concrete panels cantilever over the glazed entrance level.
  m.walls(rectangle(0,0,22.31,22.37,0),-2,4.27,basalt)
  m.walls(rectangle(0,0,21.74,21.34,0),2.27,3.54,hall)
  m.walls(rectangle(0,0,23.12,22.92,0),5.78,8.56,wall)
  m.box(0,14.34,0,23.24,.38,23.13,cement)
  m.prism(rounded(0,0,8.01,8.74,1.53),14.72,2.61,wall,slate)
  t.edging(rectangle(0,0,22.89,22.87,0),14.71,.32,.21,wall)
  for(let j=0;j<5;j++){
    t.box(-8+j*2.08,14.71,-8.64,1.83,1.2,1.16,grille)
    f.cylinder(-8+j*2.08,15.91,-8.64,.385,.048,12,iron)
  }
  for(let j=0;j<4;j++){
    const columns=new Fabric(),trim=new Fabric()
    // Five structural bays separated by deep concrete reveals and
    // narrow pairs of stairwell windows.
    for(const side of [-1,1])for(let i=0;i<3;i++){
      const x=side*(2.305+i*4.442)
      columns.box(x,-.71,10.96,.55,15.36,.644,cement)
      columns.box(x,5.73,11.427,.91,9.033,.418,cement)
      for(let k=0;k<2;k++){
        const y=5.86+k*4.372
        columns.box(x,y,11.65,.45,3.896,.056,pane(0x271e18,4.2))
        for(const a of [-1,1])trim.box(x+.252*a,y,11.72,.11,4.1,.238,wall)
        columns.box(x,y-.2,11.711,1.02,.2,.293,cement)
      }
      if(i===2)continue
      const u=x+side*2.221
      columns.box(u,.16,11.21,3.38,1.08,.08,iron)
      for(let k=-8;k<=8;k++){
        trim.box(u+k*.191,.16,11.27,.04,1.10,.069,grille)
        trim.box(u+k*.191,2.25,10.765,.035,3.51,.052,grille)
      }
      for(let k=0;k<3;k++)columns.box(u,2.23+k*1.65,10.84,3.93,.084,.17,grille)
      // Recessed panels with a varied aggregate finish and shallow ribs.
      columns.box(u,6.07,11.469,3.51,7.71,.063,stone(0xa49c8f,.465))
      for(let k=-4;k<=4;k++)trim.box(u+k*.34,6.26,11.52,.055,7.33,.032,cement)
    }
    if(j!==0){
      columns.box(0,6.19,11.49,3.4,7.44,.041,hall)
      for(let i=-3;i<=3;i++)columns.box(i*.528,6.2,11.53,.193,7.43,.43,cement)
    }
    t.copy(columns,0,0,0,j*TAU*.25)
    f.copy(trim,0,0,0,j*TAU*.25)
  }
  m.box(0,5.62,11.72,4.39,.398,3.26,wall,0,true)
  m.box(0,6.11,11.49,3.8,8,.126,iron)
  m.sign(0,6.231,11.57,3.58,7.756,screen(62,.41))
  t.sign(0,5.71,13.372,4.286,.893,screen(61,.58))
  t.box(0,5.658,13.293,4.346,1.029,.113,slate)
  t.box(0,5.53,12.103,3.62,.097,.203,pearl,0,true)
  // Bronze door handles, stone chevron cheek walls and the stairs.
  for(const sign of [-1,1]){
    const x=sign*1.081
    t.box(x,2.25,10.851,2.06,3.34,.106,pane(0x233b36,3.33))
    for(const i of [0,1]){
      f.box(x+sign*(i-.5)*1.992,2.24,10.95,.072,3.37,.069,brass)
      f.box(x+sign*(i-.5)*1.992,2.71,11,.041,1.61,.046,brass)
    }
    f.box(sign*.216,3,11.02,.042,.71,.096,brass)
    for(const [a,b] of [[11,13],[13,17.4],[17.4,18.21]]){
      const tip=(v:number):Vec=>[sign*2.373,3.06-Math.max(0,Math.min(v,17.4)-13)*.42,v]
      t.rod(tip(a),tip(b),.14,metal(0x533627,.47),8)
    }
    for(let i=0;i<16;i++){
      const v=i*5.31/15
      t.box(sign*2.359,.09,12.57+v,.37,2.88-Math.max(v-.48,0)*.411,.37,cement)
    }
  }
  m.box(0,.18,11.87,4.77,2.09,2.62,path)
  t.box(0,2.27,11.89,3.44,.012,2.49,paint(0x1c5140))
  for(let j=0;j<12;j++){
    const h=2.27-(j+1)*.158
    m.box(0,.193,13.34+j*.36,4.34,h-.193,.37,cement)
    f.box(0,h+.003,13.418+j*.36,3.44,.013,.24,paint(0x285a40))
    t.box(0,h-.068,13.51+j*.36,4.30,.017,.045,basalt)
  }
  m.box(-1,-1.07,22.04,32.12,1.45,21.91,path)
  for(const sign of [-1,1]){
    t.prism(rounded(sign*9.73,20.3,11.06,14.62,1.8),.352,.22,basalt,grass(0x4c6225))
    for(let j=0;j<3;j++){
      planter(f,sign*(2.706+j*1.18),.38,18.08,.51-j*.05)
      planter(f,sign*3.519,.38,22+j*4.25,.39)
    }
    for(let j=0;j<8;j++){
      const x=sign*(5.27+j*.955)
      f.dome(x,.61,14.28,.62,.763,grass(0x777432),8,3)
      rosette(f,x,.575,26.56,.773,1.41,10)
    }
    t.rod([sign*5.6,.38,24],[sign*5.6,3.51,24],.125,iron,6)
    t.dome(sign*5.6,3.62,24,.273,.29,pearl,10,4,true)
    palm(t,sign*8,.52,15.65,sign>0?6:4.7)
    palm(t,sign*11,.52,23.47,sign>0?8:10.2)
  }
  // Freestanding marker inside the forecourt.
  t.box(7.01,.56,26.32,4.18,1.83,.32,basalt)
  t.sign(7.01,1.13,26.495,3.89,1.02,screen(61,.24))
  t.box(-8,.6,20.61,3.53,.62,2.11,cement)
  t.prism(rounded(-8,20.61,2.58,1.33,.3),1.218,1.55,basalt)
  t.edging(rectangle(-8,20.61,2.63,1.382,0),2.76,.08,.08,brass)
}

