/** Bake the fixed set of city signs using exactly the game's CSS and
 * paths. Run with the local Vite server active. The game can also draw
 * these at runtime when the machine doesn't have a native texture path. */
import {chromium} from 'playwright-core'
import {mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const {URL='http://127.0.0.1:5173/',MIRAGE_CHROME='/usr/bin/chromium'}=process.env
const engine=await chromium.launch({executablePath:MIRAGE_CHROME,headless:true})
try{
  const page=await engine.newPage()
  const url=new globalThis.URL('/sign-check.html',URL)
  assert(['localhost','127.0.0.1','[::1]'].includes(url.hostname))
  await page.route('**/sign-check.html',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="/src/style.css">'}))
  await page.goto(url.href)
  const [data,fonts,w,h]=await page.evaluate(async()=>{
    const [{lettering},transit]=await Promise.all([import('/src/render/lettering.ts'),fetch('/world/transit.json').then(r=>r.json())])
    const t=await lettering(transit.stops)
    const canvas=t.image
    await document.fonts.ready
    return [canvas.toDataURL(),Array.from(document.fonts).filter(f=>f.status==='loaded').map(f=>f.family),canvas.width,canvas.height]
  })
  console.log(w,h,fonts)
  assert.equal(w,4096)
  assert.equal(h,4096)
  assert(fonts.includes('Manrope')&&fonts.includes('Amharic'))
  await mkdir('.cache/ktx',{recursive:true})
  await writeFile('.cache/ktx/letters.png',Buffer.from(data.split(',')[1],'base64'))
}finally{await engine.close()}
