// No uploads, API key, or persistent image cache. A worker is disposable per list.
export async function readList(file,signal,progress) {
  signal.throwIfAborted()
  const bitmap=await createImageBitmap(file)
  const canvas=document.createElement('canvas')
  try{
    if(bitmap.width*bitmap.height>13500000)throw Error('Oversize')
    const ratio=Math.min(1,1600/Math.max(bitmap.width,bitmap.height))
    canvas.width=Math.round(bitmap.width*ratio)
    canvas.height=Math.round(bitmap.height*ratio)
    const ctx=canvas.getContext('2d')
    ctx.fillStyle='#fff'
    ctx.fillRect(0,0,canvas.width,canvas.height)
    ctx.drawImage(bitmap,0,0,canvas.width,canvas.height)
  }finally{bitmap.close()}
  const png=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'))
  const pixels=await png.arrayBuffer()
  signal.throwIfAborted()
  const worker=new Worker(new URL('./listReader.worker.mjs',import.meta.url),{type:'module'})
  let stop
  try{
    return await new Promise((resolve,reject)=>{
      stop=()=>reject(signal.reason)
      signal.addEventListener('abort',stop,{once:true})
      worker.onerror=()=>reject(Error('Reader unavailable'))
      worker.onmessage=({data})=>{
        if(data.error)reject(Error('Unable to read list'))
        else if(data.text!==undefined)resolve(data.text)
        else if(!signal.aborted)progress(data.progress)
      }
      worker.postMessage(pixels,[pixels])
    })
  }finally{
    signal.removeEventListener('abort',stop)
    worker.terminate()
  }
}
