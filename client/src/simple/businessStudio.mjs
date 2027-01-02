import {brandTokens} from './artDirection.mjs'
import {tradeFields,trades} from './tradeDirections.mjs'
import {isStore} from './pageComposition.mjs'

// Palette and layout defaults are local to the preview. The name and town
// never leave the browser when asking the design providers to compare looks.
const recipes={
 ...tradeFields('recipe'),
 retail:['pine','spread','clean','soft'],craft:['sand','spread','book','arch'],
 food:['spice','spread','display','round'],fashion:['night','showroom','display','cut'],
 beauty:['bloom','poster','book','arch'],care:['lake','spread','clean','round'],
 learn:['lake','poster','display','soft'],fitness:['night','showroom','clean','cut'],
 service:['pine','showroom','clean','soft'],other:['sand','poster','book','soft']
}
export const voiceTone={Forest:'pine',Ocean:'lake',Plum:'violet'}
const fit=(available,want)=>available.includes(want)?want:available[0]

export function recommendVisual(p,access,variant=0){
 const [tone,scene,font,frame]=recipes[p.industry]||recipes.other
 const seed=Array.from(p.name||p.location||'').reduce((n,x)=>(31*n+x.codePointAt(0))>>>0,13)
 // Editing the catalogue must not change the owner's chosen brand styling.
 const signature=seed%3===0?({soft:'arch',arch:'soft',cut:'arch',round:'soft'})[frame]:frame
 const pick=(key,primary)=>variant===0?fit(access[key],primary):
   access[key][(seed+variant)%access[key].length]
 return {
  tone:fit(access.tone,variant?voiceTone[p.theme]||tone:tone),
  scene:pick('scene',scene),font:pick('font',font),frame:pick('frame',signature),
  motion:fit(access.motion,'still'),focus:'center',...(p.photos?.length?{photo:0}:{})
 }
}
export function applyVisual(p,visual){
 return {...p,website:{...p.website,visual}}
}
export function designDraft(p,access,variant,refined,method,existingShop,requestedTone){
 if(!access||!p.website?.enabled)return p
 const direction=recommendVisual(p,access,variant)
 for(const key of ['scene','frame','font','motion']){
  if(access[key].includes(refined?.[key]))direction[key]=refined[key]
 }
 if(access.tone.includes(requestedTone))direction.tone=requestedTone
 const result=applyVisual(p,direction)
 if(!isStore(result))delete result.website.fulfillment
 else if(method)result.website.fulfillment=method
 else if(!existingShop)result.website.fulfillment='arrange'
 return result
}

export const colorSets={
 sand:['#faf2e5','#44261d','#843e23','#ebc9a5'],
 bloom:['#fff4f0','#492134','#833653','#efb8b9'],
 pine:['#eff6e6','#14382c','#22583d','#c0db99'],
 lake:['#eff6fb','#162945','#1e5275','#b6d9ec'],
 spice:['#fff2d4','#491d12','#9d321d','#f0b251'],
 violet:['#f5f0ff','#301d49','#633e92','#d8c3f8'],
 night:['#161e27','#fcf0db','#ffd18f','#354554']
}
export function visualVars(v){
 if(!v)return undefined
 const [paper,ink,accent,wash]=colorSets[v.tone]||colorSets.sand
 return {...brandTokens(v.direction),'--vs-paper':paper,'--vs-ink':ink,'--vs-accent':accent,'--vs-wash':wash,
  '--vs-link':v.tone==='night'?'#3e3c62':accent,'--vs-slant':v.font==='display'?'italic':'normal',
  '--vs-font':({book:'Georgia,serif',clean:'system-ui,sans-serif',display:'Georgia,serif'})[v.font],
  '--vs-focus':v.focus}
}
const text={
 ...tradeFields('action'),
 visuals:['Visual style','वेबसाइट का रूप','Visual style'],recommended:['Use category design','व्यवसाय के अनुसार सजाएँ','Business wala design'],
 scene:['Layout','लेआउट','Layout'],spread:['Split','दो हिस्से','Split'],poster:['Poster','पोस्टर','Poster'],showroom:['Gallery','गैलरी','Gallery'],
 violet:['Violet','बैंगनी','Baingani'],
 tone:['Colour palette','रंग','Rang'],sand:['Almond','बादामी','Badami'],bloom:['Rose','गुलाबी','Gulabi'],pine:['Pine','हरा','Hara'],
 lake:['Lake','नीला','Neela'],spice:['Saffron','केसरिया','Kesari'],night:['Midnight','रात','Midnight'],
 font:['Headings','शीर्षक शैली','Heading style'],book:['Serif','किताबी','Serif'],clean:['Modern','आधुनिक','Modern'],display:['Italic','तिरछा','Italic'],
 frame:['Image shape','तस्वीर का आकार','Photo shape'],soft:['Soft','नरम किनारे','Soft'],arch:['Arch','मेहराब','Arch'],round:['Circle','गोल','Gol'],cut:['Cut','कटाव','Cut'],
 motion:['Effects','एनीमेशन','Effects'],still:['Still','स्थिर','Still'],rise:['Rise','उभरें','Rise'],curtain:['Reveal','पर्दा','Reveal'],drift:['Float','लहर','Float'],
 focus:['Photo focus','फ़ोटो का केंद्र','Photo focus'],center:['Centre','बीच','Beech'],top:['Top','ऊपर','Upar'],bottom:['Bottom','नीचे','Neeche'],left:['Left','बाएँ','Baayein'],right:['Right','दाएँ','Daayein'],
 crop:['Growth adds effects and photo positioning.','Growth में एनीमेशन और फ़ोटो की जगह चुनें।','Growth par effects aur photo focus milega.'],
 upgrade:['Max adds cut frames, Reveal and Float.','Max में कटाव, पर्दा और लहर भी पाएँ।','Max par Cut, Reveal aur Float milte hain.'],
 choices:['How can customers order?','ग्राहक को ऑर्डर कैसे मिलेगा?','Order kaise milega?'],
 arrange:['Agree with customer','बात करके तय करें','Baat karke tay karein'],
 pickup:['Pickup only','सिर्फ़ दुकान से','Sirf pickup'],delivery:['Delivery only','सिर्फ़ डिलीवरी','Sirf delivery'],
 both:['Pickup or delivery','दुकान से या डिलीवरी','Pickup ya delivery'],
 allMethods:['Agree with customer, pickup or delivery','बात करके तय करें, दुकान से लें या डिलीवरी','Baat karke tay karein, pickup ya delivery'],
 previous:['Previous item','पिछला आइटम','Pichhla item'],next:['Next item','अगला आइटम','Agla item'],
 original:['Keep current choices','मौजूदा विकल्प रखें','Purane options rakhein'],
 methods:['Order options','ऑर्डर के विकल्प','Order options'],
 consent:['This changes checkout after approval. Delivery pricing and payment settings stay separate.','मंज़ूरी के बाद चेकआउट बदलेगा। डिलीवरी शुल्क और भुगतान अलग तय होंगे।','Approval ke baad checkout badlega. Delivery fee aur payment settings alag hain.'],
 enquiries:['Enquiries','पूछताछ','Enquiries'],appointments:['Appointment requests','अपॉइंटमेंट के अनुरोध','Booking requests'],orders:['Product orders','सामान के ऑर्डर','Product orders'],
 shopExtra:['Also sell products','सामान भी बेचें','Products bhi bechein'],bookExtra:['Also take bookings','बुकिंग भी लें','Booking bhi lein'],
 action:['Customer action','ग्राहक क्या कर सकेंगे','Customer kya kar sakta hai'],
 quote:['Request a quote','दाम पूछें','Daam poochhein'],admission:['Ask about a course','कोर्स की जानकारी लें','Course ki baat karein'],join:['Ask about membership','सदस्यता पूछें','Membership poochhein'],
 menu:['Explore menu','मेन्यू देखें','Menu dekhein'],foodOrder:['Order from menu','मेन्यू से ऑर्डर करें','Menu se order karein'],
 view:['Explore','देखें','Dekhein'],appointment:['Request a visit','समय माँगें','Booking maangein'],review:['You confirm each request.','हर अनुरोध आप मंज़ूर करेंगे।','Har request aap confirm karenge.'],
 bookingDemo:['The owner would confirm your requested appointment.','मालिक आपके अनुरोध की पुष्टि करेंगे।','Owner aapki booking confirm karenge.'],
 model:['AI suggested the layout, typography, frame and effect. You can edit each one.','AI ने लेआउट, अक्षर, फ़्रेम और एनीमेशन सुझाए। हर विकल्प बदल सकते हैं।','AI ne layout, font, frame aur effect suggest kiye. Aap sab badal sakte hain.'],
}
export function visualWords(language){
 const i=language==='hi'?1:language==='hinglish'?2:0
 return Object.fromEntries(Object.entries(text).map(([k,values])=>[k,values[i]]))
}
export function recommendedGoal(kind){
 if(trades[kind]?.visit||['beauty','care','fitness'].includes(kind))return 'appointments'
 if(['retail','craft','fashion'].includes(kind))return 'orders'
 return 'enquiries'
}
export function customerAction(p,shop,booking,t,w){
 if(shop)return ['shop',p.industry==='food'?w.foodOrder:t.shop]
 if(booking)return ['book',w.appointment]
 const ask=p.website.cta||(trades[p.industry]&&w[p.industry])||({learn:w.admission,fitness:w.join,service:w.quote})[p.industry]||t.ask
 return p.industry==='food'&&p.catalogue.length?['services',w.menu]:['contact',ask]
}
