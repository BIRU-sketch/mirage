import {Fabric,type Vec,type Surface,metal,paint,rounded,screen,light} from '../fabric.ts'
import {coachwork,type Body,type Side,type End} from './coachwork.ts'
import {commuter} from './commuter.ts'
import {greenhouse,mirror,type House} from './glasshouse.ts'
import {blend,grid,seq,trim,shell,accent,glazing,gasket,groove,satin,chrome,vents,main,low,stop,reflex,amber,plate} from './surface.ts'

const cream=metal(0xebeae1,.316)
const destination:Surface=[24,0,0,0]
const taxiBlue:Surface=[1,0x0d56a2,.52,2]
const taxiWhite=metal(0xf0eee5,.43)
const night=metal(0x141b24,.36)
const glassStrip=metal(0x283846,.89)

function rails(m:Fabric,side:Side,k:number,start:number,end:number,level:number,height:number,s:Surface,offset=.01){
  grid(m,seq(12,start,end),[0,1],(x,v)=>side(x,level+height*v,k,offset),s,k<0)
}
function belt(m:Fabric,end:End,k:number,start:number,stop:number,y:number,height:number,s:Surface,offset=.023,n=9){
  grid(m,seq(n,start,stop),[0,1],(z,v)=>end(z,y+height*v,k,offset),s,(k>0)===(start<stop))
}
function back(m:Fabric,end:End,van:boolean){
  const k=-1,z=van?.801:1.053
  for(const s of [1,-1]){
    const p=s*z
    belt(m,end,k,p-s*.083,p+s*.071,.537,.547,gasket,.024,5)
    belt(m,end,k,p-s*.065,p+s*.051,.554,.516,reflex,.034,4)
    for(let j=0;j<3;j++)
      belt(m,end,k,p-s*.061,p+s*.048,.612+.153*j,.068,[stop,low,amber][j],.041,4)
    belt(m,end,k,p-s*.055,p-s*.032,.57,.491,stop,.045,2)
    if(van){
      trim(m,[.406,.694,.924,1.11].map(y=>end(p-s*.137,y,k,.008)),.013,groove)
      m.box(-2.598,.966,s*.65,.056,.076,.024,satin)
    }
  }
  const l=van?2.561:5.873
  m.box(-l-.057,.801,0,.049,.074,.334,night)
  m.box(-l-.074,.833,0,.029,.024,.226,chrome)
  plate(m,-1,-l-.043,.549,van?1:2,.523)
}

export function minivan(mid=false){
  const m=new Fabric()
  const l=2.561
  const body:Body={length:2*l,width:1.964,clearance:.229,radius:.355,corner:.244,
    axles:[-1.573,1.614],deck:()=>1.219,style:2,paint:taxiBlue}
  const glass:House={
    span:v=>[-2.408+.038*v,2.417-.423*v],edge:v=>.947-.068*v,
    y:(_,v)=>1.237+.838*v,frontBow:.133,rearBow:.11,finish:taxiWhite,van:true,
    pillars:[0,.037,.256,.274,.505,.523,.737,.779,.959,.978,1],
    slots:[-1,5,-2,4,-1,3,-1,1,-2,-1]
  }
  if(mid)return commuter(m,body,glass)
  const {side,end}=coachwork(m,body),house=greenhouse(m,glass)
  for(const k of [-1,1]){
    // Blue lower panel, painted cab, sliding side windows and door tracks.
    rails(m,side,k,-2.408,2.408,1.074,.022,chrome,.008)
    rails(m,side,k,-2.301,2.318,.831,.029,groove)
    rails(m,side,k,-.963,1.092,.327,.051,groove,.024)
    belt(m,end,k,-.888,.888,.271,.188,groove,.05)
    belt(m,end,k,-.858,.858,.373,.021,chrome,.058)
    for(const x of [-1.039,.957]){
      trim(m,seq(9,.304,1.216).map(y=>side(x,y,k,.01)),.014,gasket)
      const p=side(x+.148,.983,k,.026)
      m.box(p[0],p[1]-.028,p[2],.199,.062,.023,groove)
      m.box(p[0],p[1],p[2]+k*.016,.146,.023,.025,chrome)
    }
    if(k>0){
      m.box(-1.761,.896,1.004,1.524,.045,.037,satin)
      m.box(-.051,.193,1.023,1.898,.072,.237,groove)
      m.box(-.053,.254,1.115,1.892,.022,.064,chrome)
    }
    for(const u of [.148,.376,.644]){
      trim(m,seq(3).map(v=>house.side(k,u,v,.009)),.018,chrome)
    }
    for(const [u,v] of [[.036,.737],[.788,.96]])
      trim(m,seq(8,u,v).map(t=>house.side(k,t,.609,.012)),.013,chrome)
    m.sign(.059,.568,k*1.002,.706,.228,screen(21,.18),k>0?0:Math.PI)
    mirror(m,house.side(k,.91,.04),k,groove,1.33)
  }
  // Route board above the front glass, strapped to the luggage rack.
  const outline=rounded(-.195,0,4.447,1.804,.289,4)
  m.link(outline,2.031,rounded(-.195,0,4.269,1.684,.332,4),2.199,taxiWhite,0)
  m.cap(rounded(-.195,0,4.269,1.684,.332,4),2.199,cream)
  for(const z of [-.719,.719]){
    for(const x of [-1.931,-.837,.182,1.172]){
      m.rod([x,2.174,z],[x,2.327,z],.043,groove,5)
      m.box(x-.018,2.193,z,.18,.031,.082,satin)
    }
    trim(m,[[-2.193,2.251,z],[-2.09,2.311,z],[1.284,2.311,z],[1.371,2.238,z]],.036,chrome,6)
    m.rod([-.534,2.221,z*.59],[1.461,2.221,z*.59],.021,taxiWhite)
  }
  for(const x of seq(6,-2.031,1.208))m.box(x,2.265,0,.048,.044,1.51,satin)
  m.box(1.588,2.193,0,.218,.204,.884,gasket)
  m.box(1.591,2.203,0,.22,.175,.868,metal(0xed9e21))
  m.sign(1.707,2.229,0,.79,.12,destination,-Math.PI*.5)
  // The front is low and almost vertical, with a dark inset across it.
  belt(m,end,1,-.892,.892,.471,.334,groove,.024,16)
  belt(m,end,1,-.776,.776,.804,.032,chrome,.036)
  for(let j=0;j<4;j++)belt(m,end,1,-.357,.357,.541+j*.056,.019,satin,.04)
  for(const s of [-1,1]){
    belt(m,end,1,s*.391,s*.742,.512,.211,glassStrip,.046,6)
    belt(m,end,1,s*.423,s*.691,.541,.163,low,.056,5)
    belt(m,end,1,s*.765,s*.848,.521,.196,amber,.048,5)
    belt(m,end,1,s*.478,s*.786,.738,.024,main,.05,6)
    m.rod([l+.054,.885,0],[l+.054,.941,s*.062],.017,chrome)
  }
  plate(m,1,l+.075,.293,true)
  back(m,end,true)
  return m
}

export function coach(mid=false){
  const m=new Fabric()
  const l=5.873
  const body:Body={length:l*2,width:2.51,clearance:.295,radius:.512,corner:.319,
    axles:[-3.438,3.611],deck:()=>1.322,style:3,paint:[10,0,0,3]}
  const glass:House={
    span:v=>[-5.701+.095*v,5.663-.167*v],
    edge:v=>1.221+.014*Math.sin(v*Math.PI)-.039*v,
    y:(_,v)=>1.311+1.541*v,frontBow:.167,rearBow:.151,
    finish:groove,bus:true,
    pillars:[0,.018,.144,.158,.29,.302,.422,.438,.551,.565,.69,.704,.827,.848,.969,.985,1],
    slots:[-1,5,-2,4,-2,3,-2,6,-2,5,-2,3,-2,1,-2,-1]
  }
  if(mid)return commuter(m,body,glass)
  const {side,end}=coachwork(m,body),h=greenhouse(m,glass)
  const base=rounded(-.068,0,11.483,2.493,.347,4)
  const top=rounded(-.079,0,11.301,2.384,.351,4)
  m.link(base,2.769,base,2.993,accent,0)
  m.link(base,2.993,top,3.179,cream,0)
  m.cap(top,3.179,cream)
  m.box(-.146,3.177,0,7.927,.181,1.842,metal(0xbbc0bc))
  for(const z of [-.478,.478]){
    for(const x of seq(6,-3.411,3.111)){
      m.box(x,3.356,z,.993,.037,.828,gasket)
      m.box(x,3.388,z,.944,.013,.786,metal(0x253446,.64))
      m.box(x,3.398,z,.019,.009,.796,satin)
    }
  }
  for(const k of [-1,1]){
    rails(m,side,k,-5.49,5.49,.451,.024,satin,.019)
    rails(m,side,k,-5.532,5.564,1.235,.051,groove,.029)
    for(const u of [.066,.209,.354,.491,.624,.759])trim(m,seq(3).map(v=>h.side(k,u,v,.008)),.029,groove)
    for(const x of [-5.072,-2.429,-1.226,1.676,2.884]){
      trim(m,seq(4,.419,1.051).map(y=>side(x,y,k,.016)),.009,satin)
      m.box(x-.596,.885,1.265*k,.193,.032,.019,chrome)
    }
    for(const x of [-4.602,-.71,2.595,4.306])m.box(x,.473,k*1.262,.09,.055,.027,amber)
    m.rod(h.side(k,.977,.872,.012),[5.866,2.674,k*1.527],.063,satin,5)
    m.rod([5.866,2.674,k*1.527],[5.887,2.228,k*1.527],.041,satin,5)
    m.box(5.818,2.013,k*1.51,.176,.576,.244,groove,0,true)
    m.box(5.806,2.081,k*1.51,.198,.462,.206,glassStrip)
    m.sign(-1.65,.554,k*1.286,1.678,.34,screen(32,.32),k>0?0:Math.PI)
    // Dual-opening, low-floor doors are on the kerb side.
    if(k>0)for(const x of [.251,4.826]){
      const w=1.201
      m.box(x,.322,1.274,w,2.436,.049,gasket)
      for(const a of [-1,1]){
        const u=x+a*.293
        m.box(u,.372,1.299,.56,2.341,.018,satin)
        m.box(u,.383,1.309,.527,2.286,.013,night)
        m.sign(u,1.288,1.321,.48,1.319,glazing(6))
        m.box(u,.891,1.316,.356,.042,.018,accent)
        m.box(u,.384,1.317,.49,.059,.018,accent)
        m.box(u-a*.191,.879,1.322,.029,.621,.019,chrome)
      }
      m.box(x,.298,1.215,1.287,.066,.26,satin)
    }
  }
  // Low floor, narrow lamps and a high illuminated destination board.
  const board=5.794
  m.box(board-.111,2.438,0,.237,.461,2.19,groove,0,true)
  m.sign(board+.016,2.531,0,1.956,.259,destination,-Math.PI*.5)
  m.sign(-5.873,2.431,0,1.596,.199,destination,Math.PI*.5)
  m.sign(.663,2.461,-1.292,2.218,.264,destination,Math.PI)
  belt(m,end,1,-1.154,1.154,.936,.281,groove,.044,22)
  belt(m,end,1,-1.135,1.135,1.124,.044,main,.059,22)
  belt(m,end,1,-.66,.66,.439,.347,vents,.023)
  belt(m,end,1,-1.125,1.125,.329,.084,satin,.031,18)
  for(const k of [-1,1]){
    belt(m,end,1,k*.702,k*1.122,.468,.377,groove,.063,9)
    for(const y of [.53,.61,.69])belt(m,end,1,k*.729,k*.957,y,.051,low,.071,5)
    belt(m,end,1,k*1.023,k*1.078,.547,.271,amber,.076,3)
    m.rod([5.932,1.005,0],[5.932,1.11,k*.131],.023,chrome)
  }
  plate(m,1,5.927,.486,2,.53)
  back(m,end,false)
  return m
}
