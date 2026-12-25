import {Fabric,ivory,silver,brass,metal,stone,paint,TAU,type Vec,type Surface} from './fabric.ts'
import {cushion} from './furnishings.ts'
import {bulb,sample,teak,gold,cognac,blue,black,garnet,cherry,green,marble,rice} from './regency.ts'
import {bead} from './sculpt.ts'

const pi=Math.PI
const yellow=paint(0xe4b441),leaf=paint(0x406231),orchid=paint(0xf8dcd2)
const bronze=metal(0x916449,.61),patina=metal(0x929872,.487)
const navy=paint(0x2a374f)
const glass=metal(0xa4bac3,.76)

export function chairOfState(m:Fabric,x:number,y:number,z:number,a:number,royal=false,hue=royal?garnet:green){
  const start=m.data.length,w=royal?.848:.619,H=royal?1.629:1.123
  for(const s of [-1,1]){
    const u=s*(w*.5-.046)
    m.rod([u,.033,.239],[u*.867,.483,.213],.061,gold,5,.108)
    m.rod([u,.033,-.236],[u*.914,.546,-.214],.059,bronze,5,.092)
    m.rod([u*.916,.516,-.219],[u,H,-.28],.082,gold,6,.07)
    m.box(u,.629,-.039,.066,.079,.528,gold,0,true)
    m.box(u,.696,-.048,.069,.044,.426,hue)
    m.rod([u,.411,.119],[u,.647,.207],.074,bronze,5,.057)
    m.box(u,.011,.226,.104,.058,.103,bronze)
    if(royal){
      m.dome(u,.716,.202,.116,.119,gold,10,5,true)
      m.dome(u,.742,.255,.084,.081,bronze,8,3,true)
      m.dome(u,H,-.277,.073,.092,gold,8,3,true)
    }
  }
  m.box(0,.372,0,w-.043,.117,.56,gold,0,true)
  cushion(m,0,.465,.031,w-.054,.094,.526,hue,.062)
  m.box(0,.494,-.237,w-.061,H-.482,.128,gold)
  cushion(m,0,.539,-.189,w-.127,H-.578,.104,hue,.073)
  if(royal){
    m.sign(0,.748,-.131,w-.226,.744,sample(9))
    m.lathe(0,-.251,[[.241,H-.009],[.201,H+.088],[.106,H+.11],[.034,H+.217]],12,gold,.527)
    m.dome(0,H+.21,-.25,.053,.054,bronze,7,4,true)
  }
  m.place(x,y,z,a,1,start)
}

export function lacquer(m:Fabric,x:number,y:number,z:number,w:number,h:number,d:number,a=0){
  const k=m.data.length
  m.box(0,.129,0,w-.073,h-.202,d-.061,cherry)
  m.box(0,h-.098,0,w,.098,d,teak,0,true)
  m.box(0,h-.119,0,w-.019,.03,d-.004,brass,0,true)
  m.box(0,.127,0,w,.061,d,bronze)
  for(const s of [-1,1])for(const t of [-1,1])m.box(s*(w/2-.117),0,t*(d/2-.103),.108,.144,.102,teak)
  const n=Math.ceil(w/.79)
  for(let j=0;j<n;j++){
    const px=(j+.5-n/2)*(w-.167)/n,width=(w-.169)/n-.037
    m.box(px,.208,d*.5-.023,width,h-.399,.038,cognac)
    m.box(px,.241,d*.5+.011,width-.07,h-.47,.024,teak)
    m.box(px,h*.582,d*.5+.051,.175,.021,.066,gold)
  }
  m.place(x,y,z,a,1,k)
}

export function bouquet(m:Fabric,x:number,y:number,z:number,r=.22,n=19){
  const p=m.data.length
  m.lathe(0,0,[[.121,0],[.123,.047],[.073,.092],[.153,.183],[.134,.252],[.076,.302],[.085,.389],[.1,.407]],10,patina)
  m.ring(0,.394,0,.103,.016,.028,10,gold)
  for(let j=0;j<n;j++){
    const a=j*2.4
    const h=.481+.364*(1-j/n)+.043*Math.cos(j*6.648)
    const u=.291*Math.cos(a)*Math.sqrt(j/n),v=.291*Math.sin(a)*Math.sqrt(j/n)
    m.rod([0,.321,0],[u,h,v],.013,leaf,3)
    const dx=Math.cos(a),dz=Math.sin(a)
    const leafA:Vec=[u*.24,.431,v*.24],tip:Vec=[u*1.171+dx*.064,h-.042,v*1.171+dz*.064]
    const left:Vec=[u*.92-dz*.056,h*.64+.133,v*.92+dx*.056],right:Vec=[u*.92+dz*.056,h*.64+.133,v*.92-dx*.056]
    m.quad(leafA,left,tip,right,leaf,.163,.337)
    m.quad(leafA,right,tip,left,leaf,.163,.337)
    const f=[rice,yellow,garnet,orchid,orchid][j%5],inner=j%5===2?garnet:yellow
    const petals=j%3+6
    const tilt=.97*Math.sqrt(j/n)
    const p=(b:number,d:number,t:number):Vec=>[u+d*Math.cos(a+b)+t*dx*tilt,h+t-d*Math.cos(b)*tilt,v+d*Math.sin(a+b)+t*dz*tilt]
    for(let i=0;i<petals;i++){
      const b=TAU*i/petals,r=.048+.018*Math.sin(j*2.7+i*.399)
      const foot=p(b,.009,-.023)
      const tip=p(b,r,.022),a0=p(b-.516,r*.683,.012),a1=p(b+.516,r*.683,.012)
      m.quad(foot,a1,tip,a0,f,.061,.051)
      m.quad(foot,a0,tip,a1,f,.061,.051)
      if(n>=14)m.rod(p(b,.006,-.017),p(b+.79,.028,.029),.013,f,3,.041)
    }
    m.rod(p(0,0,-.024),p(0,0,.024),.027,inner,5,.029,true)
  }
  m.place(x,y,z,0,r/.22,p)
}

export function roundTable(m:Fabric,x:number,z:number,r=.836){
  m.cylinder(x,.793,z,r,.067,29,cherry,marble)
  m.ring(x,.814,z,r+.012,.034,.023,28,brass)
  m.lathe(x,z,[[r*.591,.019],[r*.597,.064],[r*.481,.116],[r*.249,.143],
    [r*.174,.28],[r*.201,.36],[r*.096,.491],[r*.161,.689],[r*.303,.805]],16,gold)
  for(let j=0;j<5;j++){
    const a=j*TAU/5
    const v=(t:number,h:number):Vec=>[x+r*t*Math.sin(a),h,z+r*t*Math.cos(a)]
    m.rod(v(.258,.109),v(.557,.577),.043,bronze)
    m.rod(v(.557,.577),v(.339,.791),.041,gold)
    m.rod(v(.557,.577),v(.829,.794),.046,gold)
  }
}
export function armillary(m:Fabric,x:number,y:number,z:number){
  const k=m.data.length
  m.cylinder(0,.014,0,.19,.048,13,cherry)
  m.lathe(0,0,[[.139,.052],[.039,.083],[.024,.163],[.042,.186]],8,gold)
  m.dome(0,.523,0,.229,.232,blue,13,8,true)
  m.ring(0,.504,0,.352,.037,.033,24,bronze)
  for(let j=0;j<4;j++){
    const a=pi*j/4
    const point=(i:number):Vec=>{
      const t=i*TAU/24
      return [.293*Math.sin(t)*Math.cos(a),.526+.343*Math.cos(t),.293*Math.sin(t)*Math.sin(a)]
    }
    for(let i=0;i<24;i++)m.rod(point(i),point(i+1),.018,gold)
  }
  m.rod([-.12,.189,.009],[.119,.883,.009],.026,bronze,5)
  m.place(x,y,z,0,1,k)
}

function placeSetting(m:Fabric,x:number,y:number,z:number,a:number){
  const k=m.data.length
  m.cylinder(0,.001,0,.163,.018,12,silver,gold)
  m.cylinder(0,.019,0,.151,.012,12,rice)
  m.box(-.022,.033,.009,.102,.022,.186,ivory,.36)
  for(const s of [-1,1]){
    m.box(s*.206,.002,.033,.013,.014,.216,silver)
    m.box(s*.206,.002,-.071,.026,.017,.093,silver)
  }
  m.cylinder(.16,.002,-.199,.047,.012,7,silver)
  m.cylinder(.16,.014,-.199,.01,.087,6,silver)
  m.lathe(.16,-.199,[[.011,.101],[.049,.128],[.047,.187]],7,glass)
  m.place(x,y,z,a,1,k)
}
export function stateDining(m:Fabric,x:number,z:number,n:number,a=0){
  const k=m.data.length
  const w=n*1.282
  for(let j=0;j<n;j++){
    const px=(j-(n-1)/2)*1.282
    m.box(px,.706,0,1.284,.117,2.084,rice)
    if(j%2===0){
      m.lathe(px,0,[[.443,.017],[.437,.161],[.139,.241],[.237,.544],[.389,.711]],8,teak)
      bouquet(m,px,.83,0,.128,9)
    }else{
      m.cylinder(px,.827,0,.107,.036,8,brass)
      m.cylinder(px,.86,0,.027,.206,7,bronze)
      m.cylinder(px,1.033,0,.025,.241,7,ivory)
      m.dome(px,1.288,0,.016,.044,bulb,5,4,true)
    }
    for(const s of [-1,1]){
      m.box(px,.339,s*1.031,1.281,.464,.032,rice)
      m.box(px,.374,s*1.05,1.281,.011,.012,gold)
      placeSetting(m,px,.826,s*.694,s===1?0:pi)
      const b=m.data.length
      m.box(0,.454,0,.583,.092,.547,garnet)
      m.box(0,.443,-.263,.601,.694,.079,teak)
      m.box(0,.56,-.219,.508,.509,.019,garnet)
      for(const t of [-1,1]){
        m.box(t*.267,.019,.213,.046,.468,.049,cherry)
        m.box(t*.267,.019,-.24,.048,1.188,.052,bronze)
        m.box(t*.277,.637,-.046,.043,.078,.441,teak)
      }
      m.box(0,1.119,-.255,.611,.064,.089,gold)
      m.place(px,.032,s*1.454,s===1?pi:0,1,b)
    }
  }
  for(const s of [-1,1])chairOfState(m,s*(w/2+.471),.028,0,s*pi*.5,true)
  m.box(0,.823,0,w,.006,.553,garnet)
  m.place(x,0,z,a,1,k)
}

export function mantleClock(m:Fabric,x:number,y:number,z:number,a=0){
  const k=m.data.length
  m.box(0,0,0,.83,.074,.302,black)
  m.box(0,.072,0,.703,.213,.243,gold)
  m.rod([0,.372,-.124],[0,.372,.146],.518,bronze,22,.518,true)
  m.rod([0,.372,.143],[0,.372,.158],.414,ivory,22,.414,true)
  for(let j=0;j<12;j++){
    const a=j*TAU/12
    m.rod([.144*Math.sin(a),.372+.144*Math.cos(a),.169],[.185*Math.sin(a),.372+.185*Math.cos(a),.169],.016,navy)
  }
  m.rod([0,.372,.178],[-.113,.387,.178],.019,navy)
  m.rod([0,.372,.178],[.074,.519,.178],.012,navy)
  for(const s of [-1,1])bead(m,s*.31,.269,.029,.066,.126,.074,brass,7)
  m.place(x,y,z,a,1,k)
}
