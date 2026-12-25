/** Encode frames as they are drawn. Keep large intermediate image
 * sequences out of the repository and out of the browser heap. */
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdir,rename,rm} from 'node:fs/promises'
import {dirname} from 'node:path'
import assert from 'node:assert/strict'
export async function video(path,fps,render){
  await mkdir(dirname(path),{recursive:true})
  const temporary=path+'.partial.mp4'
  const encoder=spawn('ffmpeg',['-nostdin','-hide_banner','-loglevel','error','-y',
    '-f','image2pipe','-vcodec','mjpeg','-framerate',String(fps),'-i','pipe:0','-an',
    '-vcodec','libx264','-threads','3','-crf','15','-preset','fast','-pix_fmt','yuv420p',
    '-movflags','+faststart',temporary],{stdio:['pipe','ignore','inherit']})
  const done=once(encoder,'exit')
  const frame=async jpg=>{
    assert(jpg.length>9000,'empty canvas')
    if(!encoder.stdin.write(Buffer.from(jpg,'base64')))await once(encoder.stdin,'drain')
  }
  try{
    await render(frame)
    encoder.stdin.end()
    assert.equal((await done)[0],0)
    await rename(temporary,path)
  }finally{
    if(encoder.exitCode===null)encoder.kill()
    await rm(temporary,{force:true})
  }
}
