/** The same row major grid is sampled by surfaces and moving vehicles.
 * Logical heights are scaled once on the canvas for a 4096² BC7 sheet. */
export const signColumns=8,signRows=52,signWidth=512,signHeight=128
export function signCell(c:CanvasRenderingContext2D,id:number){
  if(id<0||id>=signColumns*signRows)throw Error('Unknown sign '+id)
  c.translate(id%signColumns*signWidth,Math.floor(id/signColumns)*signHeight)
}

/** The information panels use invented destinations for the 2057 scene.
 * Adjacent strips on the same group share an exact layout. */
export function departureBoard(c:CanvasRenderingContext2D){
  const names=['Dire Dawa','Lalibela','Nairobi','Hawassa','Gondar','Kigali','Mekelle','Bahir Dar','Djibouti','Johannesburg','London','Cairo','Accra','Seoul','Mombasa','Dar es Salaam']
  for(let i=0;i<4;i++){
    c.save()
    signCell(c,180+i)
    c.fillStyle='#082136'
    c.fillRect(0,0,512,128)
    c.textAlign='left'
    for(let j=0;j<4;j++){
      const p=i*4+j,y=19+30*j
      if(j%2===0){
        c.fillStyle='#102d43'
        c.fillRect(0,y-13,512,29)
      }
      c.font='800 18px Manrope'
      c.fillStyle='#f4bb35'
      c.fillText('ET  '+(781+p*117%159),17,y)
      c.fillStyle='#f6f9f8'
      c.fillText(names[p],124,y,159)
      c.fillText('B'+(11+(p*7%11)),307,y)
      c.fillStyle=p<3?'#ffcf6e':'#7be3bc'
      c.font='800 14px Manrope'
      c.fillText(p<3?'BOARDING':p<7?'FINAL CALL':'ON TIME',386,y)
    }
    c.restore()
  }
}
