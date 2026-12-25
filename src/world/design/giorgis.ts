import {Fabric,TAU,stone,brass,metal,timber,ivory} from './fabric.ts'
import {chandelier,sconce} from './regency.ts'
import {skin} from './glazing.ts'
import {decor,rug} from './furnishings.ts'
import {voice} from './unionArt.ts'
import {floorFinish} from './offices.ts'
import {archRim} from './churchStone.ts'
import {gilt,rose,shell,embossed,heavens,lancet,panel,veil,pew,kebero,candleStand} from './templeArts.ts'
import {apothem} from '../sanctuaries.ts'
import type {Venue} from '../venues.ts'

const peach=stone(0xe9c196),honey=stone(0xc89163),plaster=stone(0xeace99)
const bronze=metal(0x8f6c38,.572),frame=timber(0x6c3b21,true)
const border=decor(13,1.623,0xafa091)

/** Square sanctuary, separated by a painted screen and curtains on
 * the three sides facing entrances. The public route is an octagon. */
function sanctuary(m:Fabric,h:number){
  const r=5.793
  m.box(0,0,0,r*2,h,r*2,peach)
  for(let i=0;i<4;i++){
    const k=m.data.length
    const open=i!==3
    m.box(0,.02,0,2*r+.127,.34,.341,frame)
    m.box(0,.337,0,2*r+.069,.094,.279,bronze)
    for(const s of [-1,1]){
      const x=s*3.871
      for(const [j,slot] of [[0,((i+1)*2+(s>0?1:0))%4],[1,4+(i+(s>0?1:0))%4],[2,4+(i+2+(s>0?1:0))%4]]){
        panel(m,x,.687+j*3.16,.072,3.361,j===2?3.017:3.062,slot,.042)
      }
      m.box(s*5.646,.035,.114,.262,h,.289,embossed)
      m.cylinder(s*1.984,.02,.332,.223,6.87,12,rose)
      m.cylinder(s*1.984,.021,.332,.314,.737,12,shell)
      for(const [y,r] of [[.757,.306],[.834,.257],[6.236,.274],[6.334,.281],[6.735,.336]]){
        m.cylinder(s*1.984,y,.332,r,.091,10,gilt)
      }
      m.box(s*1.984,6.427,.332,.551,.323,.531,embossed)
      m.box(s*1.984,6.809,.332,.718,.129,.612,shell)
      sconce(m,s*2.061,3.872,.485)
    }
    if(open){
      for(const s of [-1,1]){
        m.box(1.477*s,.02,.173,.431,3.777,.405,shell)
        m.box(1.479*s,3.654,.21,.548,.182,.412,gilt)
      }
      archRim(m,0,3.787,.059,1.257,.414,shell,.349)
      for(const a of [1.26,1.401,1.625])archRim(m,0,3.787,.399,a,.036,gilt,.068)
      panel(m,0,.199,.088,2.501,4.346,13)
      veil(m,0,.173,.337,2.52,3.716,i===1?15:13)
      m.box(0,.021,.551,3.958,.197,1.214,honey)
      m.box(0,.024,1.337,4.237,.093,.369,shell)
      for(const s of [-1,1])candleStand(m,s*1.648,.244,.984)
    }else panel(m,0,.611,.154,3.115,5.851,7)
    m.box(0,6.919,.081,4.734,.239,.89,ivory)
    m.box(0,7.148,.112,4.935,.14,.963,gilt)
    m.box(0,7.278,.063,4.983,.231,.911,shell)
    for(let j=-8;j<=8;j++)m.box(.277*j,6.761,.439,.139,.17,.088,brass)
    panel(m,0,7.607,.083,4.216,2.436,4+i)
    m.box(0,10.136,0,11.849,.216,.323,gilt)
    m.box(0,10.341,0,11.917,h-10.341,.451,shell)
    m.place(0,0,r,0,1,k)
    if(i)m.place(0,0,0,i*TAU/4,1,k)
  }
}

export function giorgisInterior(m:Fabric,v:Venue,i:number){
  const h=floorFinish(m,v,i,border,heavens)
  skin(m,v,i,h,gilt,plaster)
  sanctuary(m,h)
  for(let j=0;j<8;j++){
    const a=TAU*j/8,k=m.data.length
    const axis=j%2===0,door=axis&&j!==2
    for(const t of [-1,0,1]){
      const x=t*3.943
      if(!axis||t!==0)lancet(m,x,1.867,.203,2.017,5.161,t?8:9,3)
      else if(!door){
        panel(m,0,.7,.172,3.112,4.213,0)
        candleStand(m,0,.02,.971)
      }else{
        archRim(m,0,4.819,.061,1.092,.262,shell,.38)
        for(const s of [-1,1])m.box(s*1.211,0,.245,.239,4.86,.486,shell)
        panel(m,0,6.347,.081,2.47,2.292,7)
      }
      if(!door||t!==0)pew(m,x,.754,2.426,0)
    }
    m.box(0,9.438,.077,12.877,.266,.26,shell)
    m.box(0,9.672,.085,12.88,.077,.292,gilt)
    m.box(0,9.749,.166,12.863,.611,.17,embossed)
    m.box(0,10.356,.182,12.982,h-10.354,.438,shell)
    for(const s of [-1,1]){
      m.box(5.799*s,.02,.143,.791,9.568,.667,peach)
      m.box(5.799*s,.032,.192,.979,1.21,.653,shell)
      m.box(5.799*s,8.927,.187,1.057,.483,.681,embossed)
      sconce(m,5.78*s,3.15,.47)
    }
    const reach=axis?4.722:3.739
    chandelier(m,0,h,reach,{r:axis?.624:.487,n:axis?8:6,drop:axis?5.814:4.04})
    const d=.944
    m.quad([-d,h-.01,reach-d],[d,h-.01,reach-d],[d,h-.01,reach+d],[-d,h-.01,reach+d],voice(12))
    if(axis)rug(m,0,.036,4.78,4.099,9.524)
    else{
      rug(m,0,.032,4.039,5.179,4.537)
      if(j===1||j===5){
        kebero(m,2.618,.029,1.828,.148)
        kebero(m,1.873,.026,2.103,.491,.798)
      }
    }
    m.place(0,0,-apothem,0,1,k)
    m.place(0,0,0,a,1,k)
  }
}
