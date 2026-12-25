/** Details of a front compound. Only the area cleared offline is occupied.
 * U runs along the house from right to left as seen from inside. V runs
 * from the house to the street. Y is absolute throughout, even on slopes. */
import {Fabric,stone,metal,tile,iron,ivory,paint,light,type Vec,type Surface} from './fabric.ts'
import {random} from '../movement.ts'
import type {Building} from '../massing.ts'
import type {Relief} from '../geo.ts'
import {climber} from './boundaries.ts'
import {threshold,point,opening,Form,type Yard,type Threshold} from '../yards.ts'
import {housePattern,thresholdAt} from '../house.ts'
import {gathering} from '../atHome.ts'
import {household} from './household.ts'

const caps=[metal(0x7c7167,.16),stone(0x7b7568),stone(0xac9e87),stone(0xd5c4a8)]
const plaster=[0xb5b4b1,0xd8b391,0xffebc6,0xcacdca,0xdab8ad,0xb0afa3,0xd1dac5]
const lamp=light(0xffd5a0,1.29,.019)
const concrete=stone(0x988f82),limestone=stone(0xd1c4b1)
const eaves=[metal(0x78513a),metal(0x476969),metal(0xa15a42),metal(0x716b61)]
export class Footing{
  readonly m:Fabric
  readonly q:Threshold
  readonly terrain:Relief
  constructor(m:Fabric,q:Threshold,terrain:Relief){
    this.m=m;this.q=q;this.terrain=terrain
  }
  ground(u:number,v:number){
    const {x,z,c,s}=this.q
    return this.terrain.at(x+c*u-s*v,z+s*u+c*v)
  }
  at(u:number,y:number,v:number):Vec{
    const {x,z,c,s}=this.q
    return [x+c*u-s*v,y,z+s*u+c*v]
  }
  box(u:number,y:number,v:number,w:number,h:number,d:number,mat:Surface,bottom=false){
    const [x,z]=point(this.q,u,v)
    this.m.box(x,y,z,w,h,d,mat,this.q.a,bottom)
  }
  // Pair both vertical faces, their continuous coping, and end caps only
  // on exposed leaves. Each half of a gate samples its own atlas interval.
  panel(u:number,v:number,U:number,V:number,low:number,end:number,height:number,thickness:number,
    skin:Surface,cap:Surface,t:number,width:number,gate=false){
    const L=Math.hypot(U-u,V-v),du=(v-V)*thickness*.5/L,dv=(U-u)*thickness*.5/L
    const h=gate?0:.218
    const p=this.at(u+du,low-h,v+dv),r=this.at(U+du,end-h,V+dv)
    const P=this.at(u-du,low-h,v-dv),R=this.at(U-du,end-h,V-dv)
    const a=this.at(u+du,low+height,v+dv),b=this.at(U+du,end+height,V+dv)
    const A=this.at(u-du,low+height,v-dv),B=this.at(U-du,end+height,V-dv)
    const bottom=-h/height
    this.m.quad(r,b,a,p,skin,-width,1-bottom,t+width,bottom)
    this.m.quad(P,A,B,R,skin,width,1-bottom,t,bottom)
    this.m.quad(a,b,B,A,cap)
    if(gate){
      this.m.quad(p,a,A,P,cap)
      this.m.quad(R,B,b,r,cap)
    }
  }
}
function boundary(g:Footing){
  const {q}=g
  const {width,depth,form,seed}=q
  const gate=opening(q),w=width*.5-.128,v=depth-.137
  const slot=form-1,cap=caps[slot],zinc=form===Form.Sheet
  const tall=form===Form.Terrace||form===Form.Rock
  const thick=zinc?.054:tall?.237:.176
  const material:Surface=[15,plaster[seed%plaster.length],slot,random(seed+91)]
  const low=1.54+.525*random(seed+318)+(tall?.25:0)
  const height=Math.max(2.07,low+.121)
  const start=gate.u-.5*gate.size,end=gate.u+.5*gate.size
  const ground=g.ground(gate.u,v),Y=ground+height
  const footing=(u:number,z:number)=>g.ground(u,z)
  for(const sign of [-1,1]){
    const u=w*sign
    const f=footing(u,v),back=footing(u,0)
    // Front and side returns meet at a solid corner.
    const h=sign<0?start:end
    const at=footing(h,v)
    const t=sign<0?u:h,T=sign<0?h:u
    g.panel(t,v,T,v,sign<0?f:at,sign<0?at:f,low,thick,material,cap,0,(T-t)*.123)
    g.panel(u,-.046,u,v,back,f,low,thick,material,cap,.16,v*.124)
    if(!zinc){
      g.box(u,f-.14,v,thick+.034,low+.21,thick+.033,cap)
      if(tall)g.box(u,f+low+.07,v,.317,.072,.314,limestone)
    }
    if(!zinc&&seed%7===2&&T-t>2.9&&sign===1){
      const mid=(T+t)*.5,p=g.at(mid,footing(mid,v)+low+.031,v-.11)
      climber(g.m,...p,q.a,.85,seed)
    }
    const px=h+sign*(zinc?.036:.148)
    const post=zinc?.073:.291
    g.box(px,at-.264,v,post,Y-at+.385,post,zinc?iron:cap)
    if(!zinc)g.box(px,Y+.119,v,post+.058,.069,post+.056,limestone)
    if(!zinc&&(sign===1||tall)&&seed%5!==2){
      g.box(px,Y-.17,v+.19,.154,.212,.12,iron,true)
      g.box(px,Y-.158,v+.215,.132,.143,.11,lamp,true)
    }
    const spread=gate.size*.5-.013
    const angle=gate.open?.94+random(seed+sign+170)*.6:0
    const edge=h-sign*spread*Math.cos(angle),backV=v-spread*Math.sin(angle)
    const sill=Math.max(footing(edge,backV),at)+.043
    const leaf:Surface=[15,0xffffff,gate.style+4,0]
    const left=sign<0
    g.panel(left?h:edge,left?v:backV,left?edge:h,left?backV:v,sill,sill,Y-sill,.073,
      leaf,iron,left?0:.5,.5,true)
  }
  return gate
}

function apron(g:Footing,door:number,exit:number,width:number,tall:boolean){
  // A few short spans track changes in the terrain diagonal. No broad,
  // flat slabs cutting through the plots on the northern slopes.
  const p=(u:number,d:number)=>g.at(u,g.ground(u,d)+.064,d)
  const steps=Math.ceil(g.q.depth/3.11),mat=tile(tall?0xb5aa96:0x91897d,tall?.63:.48)
  const v=g.q.depth
  const a=Math.min(1.56,width*.49)
  for(let i=0;i<steps;i++){
    const t=i/steps,u=(i+1)/steps
    const x=door+(exit-door)*t,X=door+(exit-door)*u
    g.m.quad(p(x-a,t*v),p(X-a,u*v),p(X+a,u*v),p(x+a,t*v),mat,a*2,v/steps)
  }
}

export function compound(m:Fabric,b:Building,terrain:Relief,yard:Yard,reservations?:number[]){
  const q=threshold(b,yard)
  const [x,z]=point(q,0,q.depth*.5)
  reservations?.push(x,z,q.c,q.s,q.width*.5,q.depth*.5)
  const g=new Footing(m,q,terrain)
  const {seed,form,width,depth}=q
  const style=housePattern(b)
  const door=thresholdAt(q.facade,q.offset,width,style)
  const enclosed=form!==Form.Shared&&form!==Form.Veranda
  const gate=enclosed?boundary(g):undefined
  if(door!==undefined){
    const v=door
    const grade=g.ground(v,.69)
    const floor=Math.max(b.y+.036,grade+.138)
    const grand=style===8||style===9||style===11
    if(gate||seed%4===1)apron(g,v,gate?.u??v,gate?.wide?2.87:1.36,grand)
    const steps=Math.max(1,Math.min(4,Math.ceil((floor-grade-.034)/.19)))
    const spread=Math.min(grand?2.96:2.01,width-2*Math.abs(v)-.222)
    for(let i=0;i<steps;i++){
      const reach=.641+i*.261
      const rise=floor-i*(floor-grade)/steps
      const low=grade-.38
      g.box(v,low,reach*.49,spread,rise-low,reach+.01,i?concrete:limestone)
    }
    const ceiling=b.y+(style>=8?b.h*.49:Math.min(2.79,b.h-.17))
    const balcony=grand&&depth>2.68&&width>5.82
    if(ceiling>floor+2.06&&(balcony||seed%5!==0)){
      const w=Math.min(width-Math.abs(v)*2-.16,balcony?4.37:2.54)
      const d=balcony?1.35:.795
      const eave=balcony?ivory:eaves[seed%4]
      g.box(v,ceiling-.117,d*.49,w,.128,d+.02,eave,true)
      if(balcony){
        for(const sign of [-1,1]){
          const x=v+sign*(w*.5-.123)
          const y=g.ground(x,d-.124)-.19
          g.box(x,y,d-.124,.196,ceiling-y-.085,.196,style===8?iron:ivory)
          g.box(x,ceiling,d-.124,.063,.935,.068,iron)
          g.box(x,ceiling+.888,.5*d,.064,.058,d-.143,iron,true)
          g.box(x,ceiling+.108,.5*d,.044,.235,d-.143,limestone,true)
        }
        g.box(v,ceiling+.887,d-.124,w-.181,.058,.063,iron,true)
        g.box(v,ceiling+.451,d-.124,w-.189,.029,.044,iron,true)
        g.box(v,ceiling+.027,d-.124,w-.202,.192,.083,limestone)
        for(let k=1;k<=3;k++)g.box(v+(k-2)*.229*w,ceiling+.19,d-.124,.038,.714,.04,iron)
      }else if(seed%3===0){
        const u=v-w*.456,y=g.ground(u,d-.116)-.15
        g.box(u,y,d-.116,.064,ceiling-y-.084,.063,iron)
      }
      if(seed%4!==0)g.box(v,ceiling-.196,.37,.32,.088,.143,lamp,true)
    }
  }
  const group=gathering(q,door,terrain)
  if(!group)household(g,door,gate)
  return group
}
