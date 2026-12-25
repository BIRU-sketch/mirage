// Make a folder for this platform using an installed runtime. No downloader,
// updater, server or build tools are needed to start the resulting application.
import {electronPath,launch} from './desktop.mjs'
import {cp,stat,mkdir,mkdtemp,rename,rm,readFile,writeFile} from 'node:fs/promises'
import {existsSync,constants} from 'node:fs'
import {join,resolve,basename,dirname} from 'node:path'

const platform=process.platform
if(!['linux','win32'].includes(platform))throw new Error('Use the native Electron launcher on this platform.')
const executable=electronPath()
const source=existsSync(join('/usr/lib',basename(executable),'electron'))?join('/usr/lib',basename(executable)):dirname(executable)
const exe=platform==='win32'?'.exe':''
if(!existsSync(join(source,'electron'+exe))||!existsSync(join(source,'resources.pak'))||!existsSync(join(source,'LICENSE')))throw new Error('MIRAGE_ELECTRON must point into a complete Electron distribution.')
const root=resolve('release'),destination=join(root,`MIRAGE-${platform}-${process.arch}`)
await mkdir(root,{recursive:true})
if(existsSync(destination)&&!existsSync(join(destination,'resources/app/desktop/main.cjs')))throw new Error('Unrecognized release folder. Choose another build location.')
const stage=await mkdtemp(join(root,'.build-'))
try{
  const app=join(stage,'resources/app')
  const flags={recursive:true,mode:constants.COPYFILE_FICLONE}
  // A distribution copy cannot preserve the system helper's root owner.
  // Linux uses Chromium's unprivileged user namespace sandbox.
  await cp(source,stage,{...flags,filter:name=>!['default_app.asar','chrome-sandbox'].includes(basename(name))})
  const bin=join(stage,'MIRAGE'+exe)
  await rename(join(stage,'electron'+exe),bin)
  await mkdir(app,{recursive:true})
  await cp('dist',join(app,'dist'),flags)
  await cp('desktop',join(app,'desktop'),flags)
  await cp('docs/WORLD.md',join(stage,'WORLD.md'))
  await cp('docs/CONTROLS.md',join(stage,'CONTROLS.md'))
  await cp('public/NOTICE.txt',join(stage,'MIRAGE-NOTICE.txt'))
  const {name,version,description,main}=JSON.parse(await readFile('package.json','utf8'))
  await writeFile(join(app,'package.json'),JSON.stringify({name,version,description,main,productName:'MIRAGE'},null,2))
  if(process.argv.includes('--verify')){
    const code=await launch(bin,['--mirage-test'])
    if(code!==0)throw new Error('The packaged executable did not complete its startup test.')
  }
  await rm(join(app,'desktop/smoke.cjs'))
  // Preserve the known working build if a lock or filesystem error
  // interrupts the swap. Only our previous generated release is replaced.
  const backup=stage+'.previous'
  if(existsSync(destination))await rename(destination,backup)
  try{await rename(stage,destination)}
  catch(e){
    if(existsSync(backup))await rename(backup,destination)
    throw e
  }
  if(existsSync(backup))await rm(backup,{recursive:true})
  console.log('Ready',join(destination,basename(bin)),(await stat(join(destination,basename(bin)))).size,'bytes in executable')
}finally{
  if(existsSync(stage))await rm(stage,{recursive:true})
}
