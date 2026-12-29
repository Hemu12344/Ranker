// Provider output is untrusted. Keep bounded text and only business-supplied offerings.
// Invalid optional items must not discard an otherwise useful website draft.
export function normalizeWebsiteDraft(output,{offerings=[],style='Editorial',advanced=false}={}){
 if(typeof output!=='string'||output.length>100000)throw Error('Invalid website draft')
 const raw=output.trim().replace(/^\`\`\`(?:json)?\s*([\s\S]*?)\s*\`\`\`$/i,'$1')
 const parsed=JSON.parse(raw),warnings=[]
 const bounded=(value,max)=>{
  if(typeof value!=='string'||!value.trim())return null
  const clean=value.trim()
  if(clean.length<=max)return clean
  // Character limits match the published profile schema. Preserve a whole word where possible.
  let cut=clean.slice(0,max)
  if(/[\uD800-\uDBFF]$/.test(cut))cut=cut.slice(0,-1)
  const last=cut.lastIndexOf(' ')
  if(last>=max*0.75)cut=cut.slice(0,last)
  return cut.trim()
 }
 const result={}
 let shortened=false
 for(const [key,max] of Object.entries({headline:120,tagline:240,cta:40,aboutTitle:100})){
  const value=bounded(parsed?.[key],max)
  if(!value)throw Error('Invalid website draft')
  shortened ||= parsed[key].trim().length>max
  result[key]=value
 }
 result.design=['Editorial','Modern','Elegant'].includes(parsed.design)?parsed.design:style
 result.theme=['Ocean','Plum','Forest'].includes(parsed.theme)?parsed.theme:null
 if(advanced){
  const about=bounded(parsed.about,700)
  if(about){result.about=about;shortened ||= parsed.about.trim().length>700}
  const known=new Set(offerings),seen=new Set(),services=[],faq=[]
  if(Array.isArray(parsed.services)){
   for(const s of parsed.services.slice(0,12)){
    const name=typeof s?.name==='string'?s.name.trim():'',description=bounded(s?.description,400)
    if(!known.has(name)||seen.has(name)||!description)continue
    seen.add(name);services.push({name,description});shortened ||= s.description.trim().length>400
   }
   if(services.length!==parsed.services.length)warnings.push('Some invalid service entries were omitted.')
   if(services.length||!parsed.services.length)result.services=services
  }
  if(Array.isArray(parsed.faq)){
   for(const entry of parsed.faq.slice(0,4)){
    const question=bounded(entry?.question,140),answer=bounded(entry?.answer,400)
    if(!question||!answer)continue
    faq.push({question,answer});shortened ||= entry.question.trim().length>140||entry.answer.trim().length>400
   }
   if(faq.length!==parsed.faq.length)warnings.push('Some incomplete FAQ entries were omitted.')
   if(faq.length||!parsed.faq.length)result.faq=faq
  }
  if(!about||!Array.isArray(result.services)||!Array.isArray(result.faq))warnings.push('Review any advanced sections that were not generated; existing content was retained.')
 }
 if(shortened)warnings.push('Some generated text was shortened to fit website field limits.')
 return {...result,...(warnings.length?{warnings}:{})}
}
