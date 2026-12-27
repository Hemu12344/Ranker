import {place} from './growthPlan.mjs'
export const channels=['Google Business Profile','Instagram','WhatsApp']
export const languages=['English','Hindi','Hinglish']
export const topics=['Introduction','First enquiry','Pricing','Timing','Comparison','Preparation','Local availability','Questions','Priorities','Next step']
const lines=[
 ['Looking for {s} near {p}? Start with what you need and where you need it.', '{p} में {s} की तलाश है? हमें अपनी ज़रूरत और इलाका बताएं।','{p} mein {s} chahiye? Apni zaroorat aur area batayein.'],
 ['First time asking about {s}? A short description and your preferred date are enough to start.', 'पहली बार {s} के बारे में पूछ रहे हैं? अपनी ज़रूरत और पसंद की तारीख बताएं।','Pehli baar {s} ke baare mein pooch rahe hain? Apni requirement aur preferred date batayein.'],
 ['Before deciding on {s}, ask what the price includes and which extras could change the total.', '{s} की कीमत पूछते समय जानें कि इसमें क्या शामिल है और किन चीज़ों का अलग खर्च होगा।','{s} ka price poochte waqt jaan lein ki kya included hai aur kis cheez ka extra charge lagega.'],
 ['Need {s} by a specific date? Confirm availability before making plans.', 'किसी खास तारीख तक {s} चाहिए? योजना बनाने से पहले उपलब्धता पूछ लें।','Kisi khaas date tak {s} chahiye? Plan banane se pehle availability confirm karein.'],
 ['Comparing options for {s}? Check the scope, total price and timeline side by side.', '{s} के विकल्प देख रहे हैं? काम का दायरा, कुल कीमत और समय साथ में देखें।','{s} ke options compare kar rahe hain? Scope, total price aur time saath mein dekhein.'],
 ['A useful checklist for {s} • your goal, preferred date and any special requirements.', '{s} के लिए तीन बातें तैयार रखें। अपनी ज़रूरत, पसंद की तारीख और कोई खास शर्त।','{s} ke liye teen cheezein ready rakhein • goal, date aur special requirements.'],
 ['Based in {p}? Check whether {s} is available in your neighbourhood before travelling.', '{p} में हैं? आने से पहले अपने इलाके में {s} की उपलब्धता पूछ लें।','{p} mein hain? Aane se pehle apne area mein {s} ki availability pooch lein.'],
 ['What would you like to know about {s} before deciding? Start with your biggest question.', '{s} चुनने से पहले आप क्या जानना चाहते हैं? अपना सबसे ज़रूरी सवाल पूछें।','{s} choose karne se pehle kya jaanna chahenge? Apna sabse zaroori sawaal poochhein.'],
 ['When choosing {s}, what matters most to you — budget, timing or flexibility?', '{s} चुनते समय आपके लिए क्या अहम है — बजट, समय या लचीलापन?', '{s} choose karte waqt aapke liye kya important hai — budget, timing ya flexibility?'],
 ['Ready to discuss {s}? Ask about the next step and what to have ready before you commit.', '{s} पर बात करने के लिए तैयार हैं? तय करने से पहले अगला कदम और ज़रूरी तैयारी जान लें।','{s} par baat karna chahte hain? Decide karne se pehle next step aur taiyaari pooch lein.']
]
export function dateKey(d=new Date()){
 return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
}
export function dates(start){
 return Array.from({length:30},(_,i)=>new Date(Date.parse(start)+i*86400000).toISOString().slice(0,10))
}
export function offerings(b){
 return [...new Set([...(b.services||[]),...(b.products||[]),b.category].filter(x=>typeof x==='string'&&x.trim()).map(x=>x.trim().slice(0,120)))]
}
function tag(s){return s.replace(/[^\p{L}\p{M}\p{N}]/gu,'').slice(0,30)}
export function write(b,d){
 const l=languages.indexOf(d.language),s=d.subject.trim(),p=place(b)||['your area','आपके इलाके','aapke area'][l]
 const body=lines[d.topic][l].replace(/\{([sp])\}/g,(_,key)=>key==='s'?s:p)
 const name=b.name
 const instagram=d.source==='Instagram'
 const caption=d.source==='WhatsApp'?
  [['Hello from ','नमस्ते, ','Namaste, '][l]+name+'!',body,['Reply here with your question.','अपना सवाल इसी संदेश के जवाब में भेजें।','Apna sawaal yahin reply karein.'][l]].join('\n\n'):
  instagram?[body,['DM ','संदेश भेजें • ','DM karein • '][l]+name,[s,b.city].filter(Boolean).map(tag).filter(Boolean).map(t=>'#'+t).join(' ')].join('\n\n'):
  [body,[name+' · '+p+' — Contact us through this profile.',name+' · '+p+' — इस प्रोफ़ाइल से संपर्क करें।',name+' · '+p+' — Is profile se contact karein.'][l]].join('\n\n')
 return {...d,headline:s.slice(0,64),caption,stage:'Draft'}
}
export function planDay(b,i,language){
 const options=offerings(b)
 return write(b,{language,subject:options[(i+Math.floor(i/10))%options.length]||b.name.slice(0,120),source:channels[i%3],topic:i%10,revision:0})
}
export function payload({headline,caption,subject,topic,source,language,stage,revision}){
 return {headline,caption,subject,topic,source,language,stage,revision}
}
export function campaign(b,d){
 return {headline:d.headline,caption:d.caption,source:d.source,language:d.language,
 contact:d.source!=='Google Business Profile'&&b.website?.length<=42?b.website:'',
 style:['Forest','Indigo','Citrus'][channels.indexOf(d.source)],enquiries:0,sales:0}
}
