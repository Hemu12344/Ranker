import init from 'tesseract.js-core/tesseract-core-lstm.js'
import binary from 'tesseract.js-core/tesseract-core-lstm.wasm?url'
import english from '@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz?url'
import hindi from '@tesseract.js-data/hin/4.0.0_best_int/hin.traineddata.gz?url'

async function asset(path) {
  const res=await fetch(path,{mode:'same-origin',redirect:'error',credentials:'omit'})
  if(!res.ok)throw Error('Missing reader asset')
  const bytes=new Uint8Array(await res.arrayBuffer())
  // Some hosting services already decompress the language files.
  if(bytes[0]!==31||bytes[1]!==139)return bytes
  const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
  return new Uint8Array(await new Response(stream).arrayBuffer())
}

self.onmessage=async ({data})=>{
  try {
    const [wasmBinary,eng,hin]=await Promise.all([binary,english,hindi].map(asset))
    const engine=await init({wasmBinary,TesseractProgress:p=>self.postMessage({progress:Math.min(99,Math.round(p))})})
    engine.FS.writeFile('/eng.traineddata',eng)
    engine.FS.writeFile('/hin.traineddata',hin)
    engine.FS.writeFile('/input',new Uint8Array(data))
    const api=new engine.TessBaseAPI()
    engine.FS.writeFile('/list.config','tessedit_pageseg_mode 6\n')
    if(api.Init('/','eng+hin',1,'/list.config')!==0||api.SetImageFile(1,0)===1)throw Error('Unsupported input')
    api.Recognize(null)
    const text=api.GetUTF8Text().slice(0,2400)
    api.End()
    self.postMessage({text})
  }catch{
    self.postMessage({error:true})
  }
}
