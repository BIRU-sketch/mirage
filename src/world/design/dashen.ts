import {dashenBase,dashenBody,dashenPlan as v} from '../financialPlan.ts'
import {metal,stone,pane,screen,light,slate,type Draft} from './fabric.ts'

const blue=pane(0x17668b,4.131,4),navy=pane(0x112f49,3.881,2)
const limestone=stone(0xc8aa9b),alloy=metal(0xb8c4cf,.477),edge=metal(0xd9dfe4,.372)
const trim=metal(0x144574,.51),lightLine=light(0xe9fafc,2.118,.043)

export const dashen:Draft=(m,t,f)=>{
  const hi=25.818,roof=87.91
  m.prism(dashenBase,-2.76,hi+2.76,blue,slate)
  m.prism(dashenBody,hi,roof-hi,navy,slate)
  // A band of clear turquoise glass curves around the street corner.
  for(const i of [1,2,3,4,5]){
    const y=v.levels[i]+3.215
    m.edging(dashenBase,y-.311,.151,.384,alloy)
    t.edging(dashenBase,y-.663,.092,.153,trim)
    f.edging(dashenBase,y-.381,.207,.056,lightLine)
  }
  for(let j=0;j<dashenBase.length;j++){
    const [x,z]=dashenBase[j],[u,q]=dashenBase[(j+1)%dashenBase.length]
    const n=Math.max(1,Math.round(Math.hypot(u-x,q-z)/2.324))
    for(let k=0;k<n;k++)t.box(x+(u-x)*k/n,-1,z+(q-z)*k/n,.141,hi+1,.171,alloy)
  }
  for(const x of [12.858,30.456,46.217,62.189]){
    m.box(x,-2,14.026,.731,31.396,.942,edge)
    t.box(x,.053,14.51,.093,28.512,.067,lightLine)
    t.box(x,28.865,-.964,.652,.583,30.917,edge)
  }
  for(const z of [-16.22,14.133])m.box(37.312,28.707,z,51.186,.926,.872,edge)
  for(let i=0;i<33;i++)f.box(12.69+i*1.557,28.795,-.93,.181,.411,29.763,alloy)
  // Stone piers frame tall blue blades and the recessed upper plant room.
  for(const s of [-1,1]){
    const x=-4.286+s*15.229
    m.box(x,hi,5.613,2.058,90.201-hi,22.86,limestone)
    m.box(-4.286+s*10.136,hi,5.616,1.442,65.217,23.843,limestone)
    for(let j=0;j<16;j++){
      const y=hi+j*3.88075
      for(const z of [-5.68,16.874]){
        t.box(-4.286,y,z,29.133,.238,.271,alloy)
        f.box(-4.286,y+.19,z,28.692,.033,.311,edge)
      }
      t.box(x+s*1.056,y+.94,4.369,.093,.248,5.973,navy)
      f.box(x+s*1.052,y,5.616,.063,.027,22.674,trim)
    }
    for(let j=-8;j<=8;j++){
      const u=-4.286+j*1.523
      t.box(u,hi,5.617+11.216*s,.112,62.084,.254,alloy)
      if(Math.abs(j)===5)f.box(u,hi,5.617+11.376*s,.054,62.084,.049,lightLine)
    }
    t.sign(-4.286,83.214,5.617+11.393*s,10.957,2.739,screen(320,.792),s>0?0:Math.PI)
  }
  m.box(-4.286,roof,5.616,17.824,3.734,12.341,alloy)
  for(let k=0;k<5;k++)t.box(-4.286,roof+.36+k*.673,5.616,17.966,.271,12.49,slate)
  for(const x of [-19.475,10.784])t.cylinder(x,90.2,14.854,.163,.293,8,light(0xf2524d,5.52,.317))
}
