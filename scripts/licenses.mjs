import {readFile,writeFile,mkdir} from 'node:fs/promises'
const packages=['three','earcut','lucide','@fontsource-variable/manrope','@fontsource-variable/noto-sans-ethiopic','@fontsource/ibm-plex-mono']
const notices=[]
for(const name of packages){
  const info=JSON.parse(await readFile(`node_modules/${name}/package.json`,'utf8'))
  notices.push(name+' '+info.version+'\n\n'+await readFile(`node_modules/${name}/LICENSE`,'utf8'))
}
await mkdir('public/licenses',{recursive:true})
await writeFile('public/licenses/COMPONENTS.txt',notices.join('\n\n—————————————————————————————\n\n'))
