import {chromium} from 'playwright-core'
import {existsSync} from 'node:fs'
import {mkdir} from 'node:fs/promises'
const {W=1440,H=900,URL='http://127.0.0.1:5173/', WAIT=2200, PNG, GPU='gl', MIRAGE_CHROME='/usr/bin/chromium'}=process.env
export async function inspect(callback,options={},prepare) {
  const engine=await chromium.launch({executablePath:MIRAGE_CHROME, headless:true,
    args:GPU==='gl'?['--enable-gpu','--use-angle=gl','--ozone-platform=x11']:GPU==='vulkan'?['--enable-gpu','--use-angle=vulkan','--enable-features=Vulkan']:[]})
  try{
    const page=await engine.newPage({viewport:{width:+W,height:+H},...options})
    const errors=[]
    page.on('console',e=>{
      if(e.type()==='error')errors.push(e.text())
      if(['warning','error','info'].includes(e.type()))console.log(e.type(),e.text())
    })
    page.on('pageerror',e=>{console.log('ERROR',e);errors.push(e.message)})
    page.on('requestfailed',e=>{if(e.failure()?.errorText!=='net::ERR_ABORTED')console.log(e.url(),e.failure())})
    // Exercise a complete candidate district stream without changing
    // what is being served to pilots. Include web worker requests.
    const candidate=process.env.MIRAGE_WORLD
    const checked=new Set()
    const flora=candidate&&existsSync(candidate+'/cover.bin.gz')
    if(candidate)await page.context().route('**/world/**',route=>{
      const path=new globalThis.URL(route.request().url()).pathname
      if(!/^\/world\/(?:(?:blocks|trees)\/\d+\.bin\.gz|(?:overview|cover|yards|courts|mass|openness|merkato|banks)\.bin\.gz|structure\.json)$/.test(path))return route.continue()
      const file=path.slice(7)
      const local=candidate+'/'+file
      if(!existsSync(local))return route.continue()
      checked.add(file)
      return route.fulfill({path:local,contentType:file.endsWith('json')?'application/json':'application/octet-stream'})
    })
    if(prepare)await prepare(page)
    await page.goto(URL,{waitUntil:'domcontentloaded'})
    await page.waitForSelector('#boot.done',{state:'attached',timeout:130000}).catch(async error=>{
      console.log('BOOT',await page.locator('body').innerText())
      throw error
    })
    await mkdir('.cache/shots',{recursive:true})
    const shot=async (id,wait=300)=>{
      await page.waitForTimeout(wait)
      await page.screenshot({path:'.cache/shots/'+id+(PNG?'.png':'.jpg'),...(!PNG?{quality:93}:{})})
    }
    await callback(page,shot)
    if(candidate){
      const blocks=[...checked].filter(k=>k.startsWith('blocks/')).length
      const trees=[...checked].filter(k=>k.startsWith('trees/')).length
      console.log('Staged data',blocks,'bundles',trees,'woodland',[...checked].filter(k=>!k.includes('/')))
      if(flora&&(!trees||!checked.has('cover.bin.gz')))throw Error('Candidate vegetation data not requested')
      if(!flora&&(!blocks||!checked.has('structure.json')))throw Error('Candidate district data not requested')
    }
    if(errors.length)throw new Error(errors.join('\n'))
  } finally {await engine.close()}
}
if(import.meta.main){
  await inspect(async (page,shot)=>{
    await shot(process.argv[2]||'current',+WAIT)
    console.log((await page.locator('body').innerText()).slice(0,480))
  })
}
