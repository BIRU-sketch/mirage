import * as T from 'three'

// A small local letterpress for the 2057 fleet. Invented registrations
// and route displays. Draw type in the in-game fonts before mipmapping.
export function vehicleType(){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=1024
  const c=canvas.getContext('2d')!
  c.textAlign='center';c.textBaseline='middle'
  c.fillStyle='#101a1e';c.fillRect(0,0,1024,1024)
  for(let j=0;j<18;j++)for(let i=0;i<8;i++){
    c.save()
    c.translate(i*128,j*40)
    const ink=['#101419','#9a201c','#135728'][Math.floor(j/6)]
    c.fillStyle='#f4f2e7';c.fillRect(0,0,128,40)
    c.strokeStyle=ink;c.lineWidth=1.2;c.strokeRect(2,2,124,36)
    c.fillStyle=ink
    c.font='800 13px Amharic'
    c.fillText('ኢት',16,13)
    c.font='800 10px Manrope'
    c.fillText('ETH',16,27)
    const index=(j*8+i)%48
    const code='M'+String.fromCharCode(65+(index*19)%26)+' '+String(5710+(index*431)%87)
    c.font='800 25px Manrope'
    c.fillText(code,76,21,90)
    c.restore()
  }
  const text=[
    ['ፒያሳ','PIASSA'],['ቦሌ','BOLE'],['መርካቶ','MERKATO'],['ስታዲየም','STADIUM'],
    ['መገናኛ','MEGENAGNA'],['ሜክሲኮ','MEXICO'],['አያት','AYAT'],['ለገሃር','LEGHAR']
  ]
  for(const [i,[am,en]] of text.entries()){
    c.save()
    c.translate((i%2)*512,768+Math.floor(i/2)*64)
    c.fillStyle='#ffba46'
    c.font='700 51px Amharic'
    c.fillText(am,128,33,233)
    c.font='750 33px Manrope'
    c.fillText(en,380,32,221)
    c.restore()
  }
  const letters=new T.CanvasTexture(canvas)
  letters.flipY=false
  letters.anisotropy=4
  letters.name='Addis routes and registrations'
  return letters
}
