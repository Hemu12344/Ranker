const languages=['en','hi','hinglish']
export function draftKey(user,workspace) {
  if (!user || !workspace) return null
  return 'growbhaya:shop:v1:'+user+':'+workspace
}
export function emptyDraft(preference,device='en') {
  const detected = /^hi(?:-|$)/i.test(device) ? 'hi' : 'en'
  return {step:'intent',language:languages.includes(preference)?preference:detected,
    name:'',city:'',offer:'',category:''}
}
export function validDetails({name,city,offer}) {
  return Boolean(name.trim() && /\p{L}/u.test(city) && offer.trim())
}
export function readDraft(json, fallback, now=Date.now()) {
  try {
    const d=JSON.parse(json)
    if (!Number.isFinite(d?.until) || d.until<=now || !languages.includes(d.language)) return fallback
    const clean={...fallback,language:d.language}
    for (const [key,limit] of Object.entries({name:120,city:100,offer:180,category:180})) {
      if (typeof d[key]!=='string' || d[key].length>limit) return fallback
      clean[key]=d[key]
    }
    clean.step=d.step==='review' && validDetails(clean)?'review':d.step==='intent'?'intent':'details'
    return clean
  } catch { return fallback }
}
