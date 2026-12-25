import {createRequire} from 'node:module'
import {spawn} from 'node:child_process'
import {existsSync} from 'node:fs'
import {mkdir,mkdtemp,rm} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {join,delimiter} from 'node:path'
import {once} from 'node:events'

const root=fileURLToPath(new URL('..',import.meta.url))

export function electronPath(){
  if(process.env.MIRAGE_ELECTRON)return process.env.MIRAGE_ELECTRON
  try{
    const local=createRequire(import.meta.url)('electron')
    if(typeof local==='string'&&existsSync(local))return local
  }catch{/* The native package is optional on systems with Electron. */}
  for(const file of ['electron43','electron44','electron42','electron','electron.exe']){
    for(const dir of (process.env.PATH||'').split(delimiter)){
      const candidate=join(dir,file)
      if(existsSync(candidate))return candidate
    }
  }
  throw new Error('Install Electron with npm install --no-save electron@43 or set MIRAGE_ELECTRON to the executable path.')
}

// Chromium writes final cache files when the process exits. The parent
// owns this empty profile and removes it only after Electron has closed.
export async function launch(file,args,extra={}){
  const test=args.includes('--mirage-test')
  let profile
  const env={...process.env,...extra}
  if(test){
    const cache=join(root,'.cache')
    await mkdir(cache,{recursive:true})
    env.MIRAGE_CHECK_PROFILE=profile=await mkdtemp(join(cache,'electron-'))
  }
  try{
    const child=spawn(file,args,{cwd:root,stdio:'inherit',env,timeout:test?92000:undefined})
    const [code]=await once(child,'close')
    return code??1
  }finally{
    if(profile)await rm(profile,{recursive:true,force:true,maxRetries:3})
  }
}
if(import.meta.main){
  const args=process.argv.slice(2)
  process.exitCode=await launch(electronPath(),['.',...args],{ELECTRON_FORCE_IS_PACKAGED:'false'})
}
