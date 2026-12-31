const languages=['en','hi','hinglish']
const routes=['local','web','team']
const limits={name:120,category:180,city:100,country:80,about:500}

export function entryLink(base,intent,language) {
  if (!routes.includes(intent)||!languages.includes(language)) return base
  return base+(base.includes('?')?'&':'?')+'start='+intent+'&lang='+language
}

export function registrationDestination(search) {
  const params=new URLSearchParams(search)
  return entryLink('/onboarding',params.get('start'),params.get('lang'))
}

export function applyEntryHint(draft,search,adaptive) {
  const params=new URLSearchParams(search)
  const start=params.get('start'),language=params.get('lang')
  if (!languages.includes(language)||!routes.includes(start)) return draft
  const step=start==='local'?'details':adaptive?start:'intent'
  return {...draft,language,step}
}

export function homepageAddress(value) {
  if(typeof value!=='string'||value.length>260||sensitive(value))return ''
  const host=value.trim().replace(/^https:\/\//i,'').replace(/\/$/,'').toLowerCase()
  if (!/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(host)||
      /\.(localhost|local|internal|lan|test|invalid|example|onion|arpa|corp|home|intranet|localdomain|private)$/.test(host))return ''
  return 'https://'+host+'/'
}
export const sensitive=text=>/(?:\p{N}[\s-]*){10,}|[<>@]/u.test(text)

export function newEntry(){
  return {website:'',name:'',category:'',city:'',country:'India',about:'',review:false,imported:false}
}

// Never store a typed URL with a secret or an approval, session or provider response.
export function entrySnapshot(data,now=Date.now()) {
  const clean=newEntry()
  clean.website=homepageAddress(data.website)
  if (data.website&&!clean.website) return null
  for(const [field,limit] of Object.entries(limits)){
    const value=data[field]
    if(typeof value!=='string'||value.length>limit||sensitive(value))return null
    clean[field]=value
  }
  return {...clean,review:data.review===true,imported:data.imported===true,until:now+86400000}
}

export function resumeEntry(raw,intent,now=Date.now()){
  try{
    const data=JSON.parse(raw)
    if(!Number.isFinite(data?.until)||data.until<=now||data.until>now+86400000)return null
    const clean=entrySnapshot(data,now)
    if(!clean||intent==='web'&&clean.review&&!clean.website)return null
    delete clean.until
    return clean
  }catch{return null}
}
