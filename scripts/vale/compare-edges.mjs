/** Run with the Vite server active. N=48 YAW=90 HZ=30 for a side view. */
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const {URL='http://127.0.0.1:5173/',N=32,SPEED='0 1.34 7.23',HZ=60,YAW=173}=process.env
const browser=await chromium.launch({executablePath:process.env.MIRAGE_CHROME||'/usr/bin/chromium',headless:true,
  args:['--enable-gpu','--use-angle=gl','--ozone-platform=x11']})
try{
  const page=await browser.newPage({viewport:{width:448,height:640}})
  const errors=[]
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto(URL+'scripts/vale/view.html?model=street&shade=0')
  await page.waitForFunction(()=>!!window.study)
  const rows=[]
  for(const speed of SPEED.split(' ').map(Number)){
    for(const onFoot of [false,true]){
      const report=await page.evaluate(async opts=>{
        const test=await import('/scripts/vale/edges.mjs')
        return test.check(opts)
      },{speed,onFoot,N:+N,rate:+HZ,angle:+YAW})
      assert(report.pixels>200&&Number.isFinite(report.rms),'No readable motion edges')
      rows.push({speed,pass:onFoot?'follow':'drone',...Object.fromEntries(
        Object.entries(report).map(([key,value])=>[key,+value.toFixed(2)]))})
    }
  }
  console.table(rows)
  assert.deepEqual(errors,[])
}finally{await browser.close()}
