/** Regenerate desktop sheets from the current art directory. The source
 * bitmaps are always distributed alongside them for other GPUs. */
import {execFileSync} from 'node:child_process'
import {copyFileSync,readFileSync,mkdirSync,renameSync} from 'node:fs'
import {imageSheets,sheetId} from '../../src/world/sheetIndex.ts'
import {decodeSheet} from '../../src/world/gpuSheets.ts'
const ids=process.argv.slice(2)
const items=Object.entries(imageSheets).filter(([path])=>!ids.length||ids.includes(sheetId(path)))
if(ids.some(id=>!items.find(([path])=>id===sheetId(path))))throw Error('Unknown sheet')
if(!process.env.PACKED)execFileSync('bash',['scripts/world/encode.sh',...items.map(([p])=>'public'+p)],
  {env:{...process.env,BC:'7'},stdio:'inherit'})
mkdirSync('public/gpu',{recursive:true})
const paths=items.map(([path,[w,h]])=>{
  const id=sheetId(path)
  const file='.cache/ktx/'+id+'-7.ktx'
  const raw=readFileSync(file)
  const t=decodeSheet(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength),false,1,id)
  if(w!==t.image.width||h!==t.image.height)throw Error('Dimensions differ for '+path)
  return [file,'public/gpu/'+id+'.ktx']
})
for(const [file,out] of paths){
  const temp=out+'.'+process.pid+'.tmp'
  copyFileSync(file,temp)
  renameSync(temp,out)
}
console.log(paths.length,'verified desktop sheets')
