import {privateInput} from '../landing/freeTools.mjs'

// A small on-device text classifier. Each labelled description represents
// one visual direction. Word and character features also cover short briefs,
// plurals and common transliterations. The visitor can override any choice.
const examples=[
 ['wellness','Yoga & fitness','yoga pilates gym fitness workout coaching wellness meditation group sessions classes क्लास stretch exercise strength dance zumba personal trainer classes योग जिम व्यायाम ध्यान फिटनेस','yoga wellness retreat','Elegant','Moss','Move at your own pace','अपनी गति से आगे बढ़ें','Apni pace par aage badhein'],
 ['bake','Bakery & café','bakes bakery pastries coffee tea cafe café cupcakes cookies breads cake baker desserts chocolate mithai chai बेकरी केक कॉफी पेस्ट्री मिठाई चाय','bakery cake cookies','Editorial','Clay','From the oven','ओवन से आपकी मेज़ तक','Oven se aapki table tak'],
 ['food','Restaurant','restaurant food dining kitchen meals lunch pizza snacks tiffin dhaba catering restaurant veg thali dinner खाना ढाबा होटल टिफ़िन रेस्टोरेंट','dining kitchen dish','Modern','Clay','At our table','हमारी रसोई','Hamari rasoi'],
 ['photo','Photography','photographer photo photography portraits wedding photoshoot camera video film events wedding planner शादी फ़ोटो फोटो फोटोग्राफी वीडियोग्राफी','wedding flowers lens','Editorial','Ink','Stories in focus','तस्वीरों में कहानियाँ','Tasveeron mein kahaniyaan'],
 ['learn','Education','education school learning tutor tuition learning classes english maths courses coaching lessons institute teacher academy training पढ़ाई प्रशिक्षण कोचिंग स्कूल क्लास ट्यूशन शिक्षा','study class hands','Modern','Ocean','Find your next class','अपनी क्लास चुनें','Apni class chunein'],
 ['beauty','Salon & beauty','beauty salon parlour parlor makeup spa facial skincare hair stylist barber nails bridal मेकअप ब्यूटी सैलून बाल पार्लर','salon barber serum','Elegant','Rose','Make time for yourself','खुद के लिए समय','Apne liye waqt'],
 ['health','Healthcare','clinic hospital doctor dental dentist care physician doctor physiotherapy healthcare physio medical डॉक्टर क्लिनिक इलाज दाँत अस्पताल स्वास्थ्य','clinic doc business','Modern','Ocean','Plan your visit','अपनी विज़िट की तैयारी करें','Apni visit plan karein'],
 ['design','Interiors','architecture architect interior interiors designer furniture decor home kitchen furniture लकड़ी सजावट आर्किटेक्ट इंटीरियर फर्नीचर','arch lounge chair','Editorial','Moss','Spaces to live in','आपकी पसंद के घर','Aapki pasand ke ghar'],
 ['fashion','Fashion','fashion clothing clothes menswear fashion label garments handbags leather purses sarees kurta boutique tailor womenswear t-shirt jewellery jewelry कपड़े साड़ी दर्जी गहने बुटीक','fashion5 model8 men','Elegant','Ink','Explore the collection','कलेक्शन देखें','Collection dekhein'],
 ['creative','Art & design','illustrator drawings artist portfolio painter prints graphic branding creative agency art logo animation handmade ceramics vases mugs crockery craft pottery pottery मिट्टी चित्र कला पेंटिंग डिज़ाइन','art hands clay','Editorial','Clay','Selected work','चुनिंदा काम','Chuninda kaam'],
 ['music','Music','sound recording music guitar singer songs event DJ instruments tabla sitar audio rental singer संगीत गिटार गाना सितार तबला','music mic guitar','Modern','Ink','Listen a little closer','संगीत की दुनिया','Sangeet ki duniya'],
 ['travel','Travel & stays','hotel homestay resort tours tourism camping trekking travel trip holiday adventure mountains rooms retreat trips tour रात होटल पहाड़ यात्रा पर्यटन घूमना','trip resort summit','Elegant','Moss','Where next?','अगला सफ़र कहाँ?','Agla safar kahan?'],
 ['repair','Repair & maintenance','repair repairs maintenance mechanic plumber electrician tools service AC mobile car garage workshop bike installation marammat machinery मरम्मत मिस्त्री सर्विस गैराज मशीन','repair tools studio','Modern','Ink','Tell us what needs fixing','क्या ठीक करवाना है?','Kya theek karvana hai?'],
 ['property','Property','real estate agent broker realtor apartments flats villas property rentals builders plots land ज़मीन प्रॉपर्टी मकान घर फ्लैट किराया','villa arch lounge','Editorial','Ocean','Find a place to call home','अपना नया घर खोजें','Apna naya ghar khojein'],
 ['tech','Technology','software developer technology coding AI analytics SaaS app web development electronics devices startup automation IT computer कंप्यूटर सॉफ्टवेयर टेक्नोलॉजी','creative tech sound','Modern','Ocean','What we build','हम क्या बनाते हैं','Hum kya banate hain'],
 ['plants','Plants & flowers','flower plants bouquet floral garden nursery florist greenhouse gardening flowers फूल पौधे बाग गुलाब','flower lily roses','Elegant','Rose','In bloom','फूलों की दुनिया','Phoolon ki duniya'],
 ['grocery','Groceries','grocery kirana shop fruits vegetables fresh produce store sabzi ration farm किसान सब्ज़ी फल किराना राशन','fresh fruit veg','Modern','Moss','Discover our range','हमारा सामान देखें','Hamara samaan dekhein'],
 ['business','Business','business legal firm accounting finance tax marketing consultancy lawyer consultant strategy office advisors consulting professional digital SEO GEO services सलाहकार वकील एजेंसी व्यापार','business creative studio','Modern','Ocean','How can we help?','हम कैसे मदद करें?','Hum kaise madad karein?']
]
export const directions=examples.map(([id,name,text,photos,layout,palette,...head])=>({id,name,text,photos:photos.split(' '),layout,palette,head}))
const localPhotos=new Set('yoga wellness retreat study class clinic doc business creative art villa arch trip summit resort salon barber dining hands wedding flowers repair tools'.split(' '))
export const picture=id=>'/'+(localPhotos.has(id)?'studio':'store-themes')+'/'+id+'.webp'
export const words=(lang,options)=>options[lang==='hi'?1:lang==='hinglish'?2:0]
export const plans=['Editorial','Modern','Elegant']
export const palettes={
 Moss:['#f1f3e8','#182f20','#21634d'],Clay:['#fff5e9','#3f2017','#a73e22'],Ocean:['#eff4ff','#102345','#1b53c0'],
 Rose:['#fff1f1','#442330','#9e335a'],Ink:['#14161c','#f8f7f3','#ccee77']
}
const stop=new Set('a an in for the our build make create my your i we me website site business design services store shop studio hello mujhe meri ke liye ki bana banao aur ka hai ek मेरी के लिए बनाओ वेबसाइट और है'.split(' '))
function features(text){
 const terms=text.normalize('NFC').toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu)||[]
 const vector=new Map()
 for(const word of terms){
  if(stop.has(word))continue
  vector.set(word,3)
  const key=' '+word+' '
  for(let i=0;i<=key.length-4;i++)vector.set('#'+key.slice(i,i+4),1)
 }
 return vector
}
const training=directions.map(d=>features(d.text))
const weights=new Map()
for(const row of training)for(const key of row.keys())weights.set(key,(weights.get(key)||0)+1)
export function recommend(text){
 const input=features(text)
 let best=directions.at(-1),score=0.5
 training.forEach((row,i)=>{
  let sum=0
  for(const [key,v] of input)if(row.has(key))sum+=v*row.get(key)*Math.log((training.length+1)/weights.get(key))
  const similarity=sum/Math.sqrt(row.size)
  if(similarity>score){best=directions[i];score=similarity}
 })
 return best
}

export const samples=[
 ['Aranya','Interior design in Jaipur, homes and workspaces','जयपुर में घर और ऑफिस का इंटीरियर डिज़ाइन','Jaipur mein home aur office interior design'],
 ['Sukoon','Yoga classes in Pune, group sessions and private lessons','पुणे में योग, समूह और निजी क्लास','Pune mein yoga, group classes aur personal training'],
 ['Aaroh','Wedding photography in Delhi, portraits and films','दिल्ली में शादी की फ़ोटोग्राफ़ी, पोर्ट्रेट और फ़िल्म','Delhi mein wedding photography, portraits aur films']
]
export const acceptable=text=>typeof text==='string'&&text.trim().length>=2&&text.length<=500&&/\p{L}/u.test(text)&&!privateInput(text)
const split=text=>text.split(/\s+[–—-]\s+|\s*[|:]\s*/u)
export function plan(brief,name,lang,category){
 const [lead,...tail]=split(brief)
 const named=tail.length>0&&lead.length<=50&&tail.join(' ').trim().length>1
 const intro=(named?tail.join(' · '):brief).trim()
 const direction=category||recommend(intro)
 const t=options=>words(lang,options)
 const title=name.trim()||(named?lead:intro.split(/[,।.!?]/u)[0].trim().split(/\s+/).slice(0,5).join(' ')).slice(0,55)
 const offers=intro.split(/[,;।]|\s+(?:aur|and|और|&|\+)\s+/iu).map(s=>s.trim()).filter(Boolean).slice(0,8)
 const booking=/book|appointment|reservation|visit|class|समय|बुक|क्लास|मिलना/i.test(intro)
 const view=t(['Explore','देखें','Dekhein'])
 const site={name:title,headline:t(direction.head),intro,brief,category:direction.id,layout:direction.layout,palette:direction.palette,
  action:booking?t(['View sessions','विकल्प देखें','Options dekhein']):view,
  aboutTitle:t(['About us','हमारे बारे में','Hamare baare mein']),about:intro,items:offers.length?offers:[intro],
  contact:t(['Get in touch','संपर्क करें','Contact karein']),email:'',lang,cover:'',faq:[],order:['work','gallery','contact']}
 return {...site,...changes(brief)}
}
export function changes(text){
 const result={}
 const colours=[/green|moss|forest|hara\b|हरा|हरा रंग|हरा थीम/i,/orange|terracotta|warm|clay|नारंगी/i,/blue|ocean|neela|नीला/i,/pink|rose|gulabi|गुलाबी/i,/dark|black|night|midnight|kaala|काला|डार्क/i]
 const match=colours.findIndex(r=>r.test(text))
 if(match!==-1)result.palette=Object.keys(palettes)[match]
 if(/modern|bold|मॉडर्न/i.test(text))result.layout='Modern'
 if(/editorial|split|magazine|मैगज़ीन/i.test(text))result.layout='Editorial'
 if(/elegant|classic|serif|soft|क्लासिक/i.test(text))result.layout='Elegant'
 const labels=[['headline',/^(?:headline|heading|title|शीर्षक)\s*[:=]\s*(.+)/iu],['name',/^(?:name|brand|नाम)\s*[:=]\s*(.+)/iu],['action',/^(?:button|cta|बटन)\s*[:=]\s*(.+)/iu]]
 for(const [key,rx] of labels){
  const value=text.match(rx)?.[1]
  if(value)return {[key]:value.trim().slice(0,key==='name'?60:key==='action'?40:120)}
 }
 return result
}
export function editPlan(site,input){
 const patch=changes(input)
 const next={...site,...patch}
 const offer=input.match(/^(?:add (?:service|item)|service jodo|सेवा जोड़ें)\s*[:=]\s*(.+)$/iu)?.[1]?.trim()
 if(offer&&offer.length<=150&&!site.items.includes(offer)&&site.items.length<12){
  return {...site,items:[...site.items,offer],order:site.order.includes('work')?site.order:['work',...site.order]}
 }
 const story=input.match(/^(?:about|story|परिचय)\s*[:=]\s*(.+)$/iu)?.[1]?.trim()
 if(story)return {...site,about:story,order:site.order.includes('about')?site.order:['about',...site.order]}
 if(patch.name||patch.headline||patch.action)return JSON.stringify(next)===JSON.stringify(site)?null:next
 const section=/gallery|photo|तस्वीर|गैलरी/i.test(input)?'gallery':/about|story|परिचय/i.test(input)?'about':/contact|संपर्क/i.test(input)?'contact':/service|products?|काम|सेवा/i.test(input)?'work':null
 if(section){
  const order=site.order.filter(s=>s!==section)
  if(/hide|remove|hata|हटा/i.test(input))next.order=order
  else if(/first|pehle|pahle|पहले/i.test(input))next.order=[section,...order]
  else if(/add|show|jod|जोड़/i.test(input))next.order=[...order,section]
 }
 if(!next.order.length||JSON.stringify(next)===JSON.stringify(site))return null
 return next
}
export function aiVersion(base,draft){
 const caps={headline:120,tagline:240,cta:40,aboutTitle:100}
 for(const [key,max] of Object.entries(caps))if(!acceptable(draft?.[key])||draft[key].length>max)throw Error('invalid draft')
 const next={...base,headline:draft.headline.trim(),intro:draft.tagline.trim(),action:draft.cta.trim(),aboutTitle:draft.aboutTitle.trim()}
 if(plans.includes(draft.design))next.layout=draft.design
 if(['Ocean','Plum','Forest'].includes(draft.theme))next.palette={Ocean:'Ocean',Plum:'Rose',Forest:'Moss'}[draft.theme]
 if(acceptable(draft.about)){next.about=draft.about;if(!next.order.includes('about'))next.order=['about',...next.order]}
 if(Array.isArray(draft.faq)){
  const faq=draft.faq.filter(f=>acceptable(f.question)&&acceptable(f.answer)).slice(0,4).map(({question,answer})=>({question,answer}))
  if(faq.length){next.faq=faq;if(!next.order.includes('faq'))next.order=[...next.order,'faq']}
 }
 return next
}
