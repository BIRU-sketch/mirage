export const photoSizes=[1920,2560,3840] as const
export const subpixels=[
  [-.125,-.375],[.375,-.125],[.125,.375],[-.375,.125],
] as const

/** Match the viewfinder, including portrait and ultrawide displays. */
export function printSize(pixels:number,aspect:number,maximum=4096){
  if(!Number.isFinite(aspect)||aspect<=0)throw new Error('Invalid photo aspect ratio')
  const size=photoSizes.some(x=>x===pixels)?pixels:photoSizes[0]
  const edge=Math.min(maximum,size)
  return {
    width:Math.max(1,Math.round(edge*Math.min(1,aspect))),
    height:Math.max(1,Math.round(edge*Math.min(1,1/aspect))),
  }
}
