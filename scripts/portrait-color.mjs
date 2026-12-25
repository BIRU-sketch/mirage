// Inspect the two reference photo sheets, no output bitmap is written.
// Use a trimmed average of cheek and temple samples for the fallback skin.
import {execFileSync} from 'node:child_process'
import {landmarks} from '../src/world/design/portraits.ts'
const sheets=['residents','neighbors'].map(id=>execFileSync('magick',
  ['public/art/'+id+'.webp','-depth','8','RGB:-'],{maxBuffer:12e6}))
for(const [i,[x,y,span]] of landmarks.entries()){
  const image=sheets[Math.floor(i/9)],values=[[],[],[]]
  for(const dir of [-1,1])for(const [u,v] of [[.693,.368],[.65,.564],[.753,-.196],[.78,.165]]){
    const s=Math.round((200*(i%3)+x+dir*span*u)*2.09)
    const t=Math.round((200*Math.floor(i%9/3)+y+span*v)*2.09)
    for(let a=-7;a<=7;a++)for(let b=-7;b<=7;b++)
      for(let j=0;j<3;j++)values[j].push(image[((t+b)*1254+s+a)*3+j])
  }
  const rgb=values.map(v=>v.sort((a,b)=>a-b).slice(450,-450).reduce((x,y)=>x+y,0)/(v.length-900)/255)
  console.log('vec3('+rgb.map(x=>(x*.988).toFixed(3).slice(1))+')'+(i===17?'':','))
}
