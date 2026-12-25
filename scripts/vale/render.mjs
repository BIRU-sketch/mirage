import {chromium} from 'playwright-core'
import {mkdir,writeFile} from 'node:fs/promises'
const {W=768,H=864,URL='http://127.0.0.1:5173/',LABEL='plate',MODEL='study1',SHOTS='{"front":{},"turn":{"yaw":35},"side":{"yaw":90}}'}=process.env
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--enable-gpu','--use-angle=gl','--ozone-platform=x11']})
try{
  const page=await browser.newPage({viewport:{width:+W,height:+H}})
  const errors=[]
  page.on('console',e=>{if(e.type()==='error')errors.push(e.text());if(!['debug','log'].includes(e.type()))console.log(e.type(),e.text())})
  page.on('pageerror',e=>{console.log(e);errors.push(e.message)})
  await page.goto(URL+'scripts/vale/view.html?model='+MODEL+'&shade='+(process.env.SHADE??1)+'&crop='+(process.env.CROP??0),{waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>!!window.study,null,{timeout:20000})
  if(errors.length)throw Error('Study failed')
  await mkdir('.cache/shots',{recursive:true})
  for(const [id,options] of Object.entries(JSON.parse(SHOTS))){
    const {data,calls,tris}=await page.evaluate(opts=>{
      const {renderer,frame}=window.study
      frame(opts)
      return {data:renderer.domElement.toDataURL('image/png').split(',')[1],calls:renderer.info.render.calls,tris:renderer.info.render.triangles}
    },options)
    const file='.cache/shots/'+LABEL+'-'+id+'.png'
    await writeFile(file,Buffer.from(data,'base64'))
    console.log(file,calls,tris)
  }
  if(errors.length)throw Error('Study failed')
}finally{await browser.close()}
