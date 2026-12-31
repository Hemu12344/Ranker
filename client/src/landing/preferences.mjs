import {validChoice} from '../simple/startChoice.mjs'

const key='gb_landing_v1'
export function readPreference(cookies){
  const value=cookies.split(/;\s*/).find(part=>part.startsWith(key+'='))?.slice(key.length+1)
  if(value==='essential')return {remember:false}
  const [intent,language,...rest]=(value||'').split('.')
  return !rest.length&&validChoice(intent,language)?{remember:true,choice:{intent,language}}:null
}

export function preference(){
  try{return readPreference(document.cookie)}catch{return null}
}

export function rememberLanding(remember,{intent,language}){
  if(!validChoice(intent,language))return false
  const value=remember?intent+'.'+language:'essential'
  try{
    document.cookie=key+'='+value+'; Path=/; SameSite=Lax; Max-Age=15552000'+(location.protocol==='https:'?'; Secure':'')
    return preference()?.remember===remember
  }catch{return false}
}
