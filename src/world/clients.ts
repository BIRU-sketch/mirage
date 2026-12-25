import type {HomePlan} from './floorplan.ts'
import type {Visit} from './visitors.ts'
import {homeCore} from './design/circulation.ts'
import {atrium} from './buildingLayout.ts'
import {concierge} from './business.ts'
import {random} from './movement.ts'

/** Desk centres follow the fit-out, including a second welcome desk
 * on the deeper floor plans. These are invented staff and visitors. */
export function clients(p:HomePlan){
  if(p.use==='flat'||p.use==='studio')return
  const r=p.decks?.room??{...homeCore(p,p.floors).room,front:0}
  const {span,x,rear,desk,info}=concierge(p,r)
  if(span<2.57||r.depth<4.472||p.pitch<2.562)return
  const {frame:f,base}=p
  const start=(Math.imul(Math.round(f.x*8),1937561)^Math.imul(Math.round(f.z*4),153317))>>>2
  const list:{x:number,z:number,id:number,dir:number,model:number,weight:number}[]=[]
  function visitor(u:number,v:number,dir:number,model:number,weight:number){
    const [x,z]=f.at(u,v)
    list.push({x,z,id:start+173*list.length,model,dir:dir-f.a,weight})
  }
  const hall=atrium(p,r,p.decks?.heights)
  const gallery=hall?.kind==='mall'
  const deskWidth=gallery?Math.min(hall!.w-4.17,4.251):hall?Math.min(hall.w-2.137,hall.kind==='bank'?10.274:9.692):span-.226
  const n=Math.max(1,Math.floor(deskWidth/2.13))
  if(p.use!=='mall'||gallery)for(let j=0;j<n;j++){
    const u=(hall?.x??x)+(j-(n-1)/2)*deskWidth/n
    const q=hall?hall.counter+.278:rear+1.586
    visitor(u,q-.845,0,-1,.938)
    if(r.depth>5.484)visitor(u-.054,q+.928,Math.PI+.085,1+(j+start)%4,.651)
  }
  if(info&&!hall){
    visitor(0,desk-.815,0,-1,1)
    visitor(.258,desk+.944,Math.PI+.13,1,.927)
    visitor(-.513,desk+1.496,2.784,3,.762)
  }
  const hotel=p.use==='hotel',bank=p.use==='bank'
  const pace=gallery?Math.min(1.207,hall!.w/2-2.332):hall?Math.max(1.238,hall.w*.5-3.763):info?3.115:1.065
  const distance=gallery?hall!.d-8.752:hall?hall.d-5.938:r.depth-6.135
  return (time:number,hour:number,pop:number,draw:Visit)=>{
    const weight=Math.sqrt(pop)*(hotel?1:hour<7||hour>=(bank?18:21)?0:1)
    if(!weight)return
    for(const item of list){
      const {x,z,id,model,dir}=item
      if(random(id+119)>item.weight*weight)continue
      draw(model,id,x,base+.017,z,Math.sin(dir),Math.cos(dir),time+id%13,.046)
    }
    if(distance<3.485||weight<.322)return
    for(const side of [-1,1]){
      const id=start+2345+side*713
      const u=(hall?.x??0)+side*pace
      if(u<=r.left+.45||u>=r.right-.45||random(id)>.776*weight)continue
      const delta=((time*(1.086+.234*random(id+66))+id%33)/(distance*2))%1
      const v=(gallery?hall!.rear+8.316:hall?hall.rear+5.513:rear+3.639)+distance*(1-Math.abs(delta*2-1))
      const [x,z]=f.at(u,v),sign=delta<.5?1:-1
      draw(side===1?4:1,id,x,base+.019,z,-f.s*sign,f.c*sign,time,1)
    }
  }
}
