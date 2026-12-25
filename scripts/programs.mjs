import {readFile,readdir} from 'node:fs/promises'
const path=process.argv[2]
if(!path)throw Error('Pass a *-programs.json emitted by SERIAL=1 node scripts/launch-study.mjs')
const programs=JSON.parse(await readFile(path,'utf8'))
const names=await readdir('src/render')
const map=[]
for(const name of names)if(name.endsWith('.glsl')){
  const source=await readFile('src/render/'+name,'utf8')
  map.push([name,source.trim().slice(-74)])
}
const result=[]
for(const [index,p] of programs.entries()){
  const label=source=>map.find(([,key])=>source.trim().endsWith(key))?.[0]||source.slice(-32).replaceAll(/\s+/g,' ')
  const flags=[...p.fs.matchAll(/^#define ([A-Z][A-Z0-9_]+) 1$/gm)].map(x=>x[1]).join(' ')
  result.push({index,ms:p.ms,total:p.total,size:(p.fs.length+p.vs.length),name:label(p.fs),vertex:label(p.vs),flags})
}
for(const p of result.sort((a,b)=>b.total-a.total)){
  console.log(p.index,p.ms,p.total,p.size,p.name,p.vertex,p.flags)
}
console.log('Total',result.reduce((s,p)=>s+p.total,0))
