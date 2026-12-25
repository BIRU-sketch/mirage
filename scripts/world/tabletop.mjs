import {relief} from './sample.mjs'
import {writeFileSync} from 'node:fs'
const step=288,left=-14400,top=-14688,nx=100,nz=60
const z0=Array.from({length:nz+1},(_,i)=>top+i*step)
const x0=Array.from({length:nx+1},(_,i)=>left+i*step)
const data=z0.map(z=>x0.map(x=>Math.round(relief.at(x,z))))
const source=`// Generated from the game's Copernicus GLO-30 grid by scripts/world/tabletop.mjs.
// Each entry is metres relative to the 2,200 metre vertical datum.
export const left=${left},top=${top},step=${step}
export const heights=[
${data.map(row=>'  '+JSON.stringify(row)+',').join('\n')}
]
`
writeFileSync('src/world/miniature.ts',source)
console.log('Addis relief table',nx,nz,Math.min(...data.flat()),Math.max(...data.flat()))
