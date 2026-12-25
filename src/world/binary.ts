export async function binary(url:string,signal?:AbortSignal) {
  const response=await fetch(url,{signal})
  if(!response.ok||!response.body) throw new Error(`Failed to load ${url} (${response.status})`)
  const buf=await response.arrayBuffer()
  const header=new Uint8Array(buf,0,Math.min(buf.byteLength,2))
  if(header[0]!==31 || header[1]!==139) return buf
  return new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
}

