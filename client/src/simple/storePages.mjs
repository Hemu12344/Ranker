import {trades,tradeFields} from './tradeDirections.mjs'
const labels={
 ...tradeFields('subject'),
 showFirst:['Show this category first','पहले यह श्रेणी दिखाएँ','Pehle yeh category dikhayein'],
 allItems:['All products','सभी उत्पाद','Saare products'],
 noMatch:['This category is missing from the preview. Check Products before publishing.','यह श्रेणी झलक में नहीं है। प्रकाशित करने से पहले उत्पाद जाँचें।','Preview mein yeh category nahi hai. Publish se pehle products dekhein.'],
 morePages:['More','और पेज','Aur pages'],book:['Request a visit','अपॉइंटमेंट माँगें','Booking maangein'],
 wide:['Expand preview','पूरी स्क्रीन','Bada preview'],shrink:['Show editor','एडिटर खोलें','Editor kholein'],
 try:['Try the shop','दुकान आज़माएँ','Dukaan try karein'],stock:['In-stock items','उपलब्ध सामान','Available products'],
 gateway:['Payment connection','पेमेंट खाता','Payment connection'],maps:['Delivery updates','डिलीवरी अपडेट','Delivery updates'],
 returns:['Returns','वापसी','Returns'],pickup:['Cash at pickup','पिकअप पर नकद','Pickup par cash'],cod:['Cash on delivery','डिलीवरी पर नकद','Delivery par cash'],
 ready:['Ready','तैयार','Ready'],off:['Off','बंद','Band'],loading:['Checking products…','सामान देख रहे हैं…','Products dekh rahe hain…'],
 practice:['Test basket only. No order, payment or stock change.','सिर्फ़ अभ्यास। ऑर्डर, भुगतान या स्टॉक में कोई बदलाव नहीं।','Sirf practice. Koi order, payment ya stock change nahi hoga.'],
 retry:['Retry stock check','स्टॉक फिर देखें','Stock phir dekhein'],cart:['View cart','टोकरी देखें','Cart dekhein'],empty:['Your basket is empty.','टोकरी खाली है।','Cart khaali hai.'],
 noStock:['Add active items in Products before taking orders.','ऑर्डर लेने से पहले उत्पाद जोड़ें।','Orders se pehle Products mein items jodein.'],
 subtotal:['Subtotal','उप-योग','Subtotal'],recent:['Previewing 20 recent products','20 नए उत्पाद','20 naye products'],
 sold:['Out of stock','स्टॉक ख़त्म','Stock khatam'],addCart:['Add to cart','टोकरी में डालें','Cart mein jodein'],
 set:['Build suggested pages','सुझाए गए पेज बनाएँ','Suggested pages banayein'],

 home:['Homepage','होम पेज','Home page'],pages:['Pages','पेज','Pages'],newPage:['Add a page','पेज जोड़ें','Page jodein'],
 studio:['Studio','स्टूडियो','Studio'],market:['Market','बाज़ार','Market'],folio:['Journal','पत्रिका','Journal'],
 ink:['Midnight','गहरा नीला','Neela'],leaf:['Grove','हरा','Hara'],clay:['Terracotta','मिट्टी','Mitti'],
 layout:['Layout','डिज़ाइन','Design'],photo:['Cover photo','कवर फ़ोटो','Cover photo'],art:['Artwork','चित्र','Illustration'],
 title:['Page title','पेज का नाम','Page ka naam'],intro:['Intro','परिचय','Intro'],description:['Search snippet','खोज में विवरण','Search preview'],
 body:['Text','विवरण','Text'],heading:['Heading','शीर्षक','Heading'],remove:['Delete','हटाएँ','Hataayein'],
 duplicate:['Duplicate','कॉपी बनाएँ','Copy banayein'],copy:['Copy','कॉपी','Copy'],ask:['Get in touch','संपर्क करें','Baat karein'],
 blocks:['Page sections','पेज के हिस्से','Page ke sections'],add:['Add section','हिस्सा जोड़ें','Section jodein'],
 story:['Our story','हमारी कहानी','Hamari kahani'],catalogue:['Collection','कलेक्शन','Collection'],visit:['Visit us','यहाँ मिलें','Yahan milein'],
 question:['Question','सवाल','Sawaal'],drop:['Drag to reorder','खींचकर क्रम बदलें','Kheenchkar jagah badlein'],
 details:['What do we offer?','हम क्या देते हैं?','Hum kya dete hain?'],more:['Browse all','सब देखें','Sab dekhein'],
 food:['On the menu','हमारा मेन्यू','Hamara menu'],beauty:['Treatments','सौंदर्य सेवाएँ','Beauty services'],
 learn:['Courses','कोर्स','Courses'],care:['Care services','स्वास्थ्य सेवाएँ','Care services'],
 fashion:['The edit','नए डिज़ाइन','Designs'],service:['Services','सेवाएँ','Services'],fitness:['Classes','कक्षाएँ','Classes'],
 craft:['The collection','हमारा कलेक्शन','Hamara collection'],retail:['Our products','हमारे उत्पाद','Hamare products'],
 leave:['Remove this page from the draft?','ड्राफ़्ट से यह पेज हटाएँ?','Draft se ye page hata dein?'],
 invalid:['Add the missing text and remove angle brackets.','अधूरा टेक्स्ट भरें और कोणीय ब्रैकेट हटाएँ।','Adhoora text likhein aur angle brackets hata dein.'],
 cap:['Page limit reached. Existing pages can still be edited.','पेज की सीमा पूरी हुई। मौजूदा पेज बदल सकते हैं।','Page limit poori hui. Purane pages edit kar sakte hain.'],
 prompt:['Choose a starting point. We use your business details.','अपनी दुकान की जानकारी से पेज बनाएँ।','Apni dukaan ki details se page banayein.'],
 selected:['Tap text in the preview to edit it.','बदलने के लिए झलक में टेक्स्ट पर टैप करें।','Badalne ke liye preview ke text par tap karein.'],
 auto:['Leave blank to use the introduction.','खाली छोड़ने पर परिचय दिखेगा।','Khaali chhodne par intro dikhega.'],
 review:['Pages going live','प्रकाशित होने वाले पेज','Publish hone wale pages'],
 removed:['Pages being removed','हटने वाले पेज','Hatne wale pages'],
 missing:['This page is unavailable.','यह पेज उपलब्ध नहीं है।','Ye page available nahi hai.'],
}
export function pageWords(language){
 const index=language==='hi'?1:language==='hinglish'?2:0
 return Object.fromEntries(Object.entries(labels).map(([k,values])=>[k,values[index]]))
}
export const copyLimits={title:60,intro:240,description:160,heading:90,body:480}
export const looks=['folio','studio','market']
export const palettes=['clay','ink','leaf']
export const kinds=['story','catalogue','question','visit']
const compact=(s,n)=>String(s||'').replace(/[<>\u0000-\u001f]/g,' ').replace(/\s+/g,' ').trim().slice(0,n).replace(/[\ud800-\udbff]$/,'')
const offer=p=>p.catalogue.join(' · ')||p.name
const subject=(p,t)=>t[p.industry]&&(trades[p.industry]||['beauty','food','learn','fitness','craft','fashion','retail','service','care'].includes(p.industry))?t[p.industry]:t.catalogue

export function makeBlock(kind,p,t){
 if(kind==='story')return {kind,heading:t.story,body:compact(p.about||offer(p),480)}
 if(kind==='question')return {kind,heading:t.details,body:compact(offer(p),480)}
 return {kind,heading:kind==='catalogue'?subject(p,t):t.visit}
}

function nextSlug(p,base){
 const pages=p.website.pages||[]
 let slug='page-'+base,n=2
 while(pages.some(item=>item.slug===slug))slug='page-'+base+'-'+n++
 return slug
}
export function newPage(kind,p,t){
 const main=makeBlock(kind,p,t)
 const other=kind==='catalogue'?'visit':'catalogue'
 const intro=kind==='story'?offer(p):p.about||[p.name,p.location].filter(Boolean).join(' · ')
 const collection=kind==='catalogue'
 const look=kind==='story'?'folio':kind==='visit'?'studio':['food','retail','learn'].includes(p.industry)?'market':'folio'
 const suggested={Elegant:'studio',Editorial:'folio',Modern:'market'}[p.website.design]
 return {slug:nextSlug(p,kind),look:collection&&p.studioRhythm&&suggested?suggested:look,title:main.heading,description:'',intro:compact(intro,240),
  palette:['food','fitness','care'].includes(p.industry)?'leaf':kind==='visit'?'ink':'clay',
  ...(p.photos?.length?{photo:0}:{}),
  blocks:[{...main,heading:collection?t.catalogue:compact(p.name,90)},makeBlock(other,p,t)]}
}
export function duplicatePage(page,p,t){
 return {...page,slug:nextSlug(p,page.slug.slice(5).replace(/-\d+$/,'').slice(0,35).replace(/-+$/,'')),
  title:compact(page.title,51)+' · '+t.copy}
}
export function move(rows,from,to){
 if(!Number.isInteger(from)||!Number.isInteger(to)||!rows[from]||!rows[to]||from===to)return rows
 const next=[...rows]
 next.splice(to,0,...next.splice(from,1))
 return next
}
export function invalidPage(page){
 const bad=(s,optional=false)=>typeof s!=='string'||(!optional&&!s.trim())||/[<>\u0000-\u0008\u000b\u000c\u000e-\u001f]/u.test(s)
 return bad(page.title)||bad(page.intro,true)||bad(page.description,true)||
  page.blocks.some(block=>bad(block.heading)||(['story','question'].includes(block.kind)&&bad(block.body)))
}

// Apply the selected design direction only. No checkout, service, price or publishing switches are changed.
export function pageSet(p,t,limit){
 const current=p.website.pages||[]
 const wantsOrders=['manual','online'].includes(p.website.commerce?.mode)
 const service=trades[p.industry]?.visit||['care','beauty','service','learn','fitness'].includes(p.industry)
 const plan=service&&!wantsOrders?['visit','catalogue','story']:['catalogue','story','visit']
 return plan.filter(kind=>!current.some(page=>page.slug==='page-'+kind))
  .slice(0,Math.max(0,limit-current.length)).map(kind=>newPage(kind,p,t))
}
