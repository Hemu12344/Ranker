import {designLabels} from './presentation.mjs'
import {customerAction,visualWords} from './businessStudio.mjs'
import {pageWords} from './storePages.mjs'
import {studioText} from './studio.mjs'

// These are optional buyer questions. Nothing here quotes a price or promises
// inventory, a time slot, a booking or delivery.
const words={
 price:['How much would this cost?','इसका क्या दाम है?','Iska kya daam hai?'],
 quote:['Can you give me a cost estimate?','लगभग कितना खर्च आएगा?','Lagbhag kitna kharcha aayega?'],
 available:['Is this available now?','क्या यह अभी उपलब्ध है?','Kya ye abhi mil sakta hai?'],
 timing:['When can I visit?','मैं कब आ सकता हूँ?','Main kab aa sakta hoon?'],
 time:['When could you do this?','यह काम कब तक हो सकता है?','Ye kaam kab tak ho sakta hai?'],
 menu:['Is this on the menu today?','क्या यह आज मिलेगा?','Kya ye aaj milega?'],
 fee:['What are the fees?','फ़ीस कितनी है?','Fees kitni hai?'],
 date:['Which dates are available?','कौन सी तारीख़ें खाली हैं?','Kaunsi dates khaali hain?'],
 bulk:['What is the minimum order?','कम से कम कितना ऑर्डर करना होगा?','Kam se kam kitna order karna hoga?'],
 rates:['What is your wholesale price?','थोक का दाम क्या है?','Thok ka kya rate hai?'],
 details:['Could you tell me more?','क्या आप और जानकारी दे सकते हैं?','Thodi aur jaankari milegi?'],
 callback:['Please call me back.','कृपया मुझे कॉल करें।','Mujhe call karein.'],
 demo:['Try a customer enquiry','ग्राहक बनकर देखें','Customer bankar dekhein'],
 demoTip:['Choose a question to see what reaches your inbox.','सवाल चुनें और देखें कि आपके पास क्या आएगा।','Sawaal chunein aur dekhein ki aapko kya milega.'],
 example:['Example only · Nothing sent','सिर्फ़ उदाहरण · कुछ नहीं भेजा गया','Sirf example · Kuch nahi bheja gaya'],
 incoming:['In your Customers tab','आपके ग्राहक टैब में','Aapke Customers tab mein'],
 benefit:['After launch, the customer’s number appears here with their permission. You can call back and follow up.','वेबसाइट चालू होने के बाद ग्राहक की सहमति से उनका नंबर यहाँ मिलेगा। आप उन्हें कॉल कर सकेंगे।','Website live hone par customer ki permission se unka number yahan milega. Aap call karke baat kar sakte hain.'],
 interested:['Interested in','किस बारे में पूछना है?','Kis baare mein poochna hai?'],
 general:['General enquiry','सामान्य पूछताछ','General enquiry'],
 name:['Your name','आपका नाम','Aapka naam'],
 mobile:['Mobile number','मोबाइल नंबर','Mobile number'],
 message:['Your question','आपका सवाल','Aapka sawaal'],
 required:['Allow the business to contact you before sending.','भेजने से पहले संपर्क की अनुमति दें।','Bhejne se pehle contact ki permission dein.'],
 consent:['I agree to share my details with {name} so they can contact me about this enquiry.','मैं इस सवाल के जवाब के लिए {name} के साथ अपना नाम और नंबर साझा करने की अनुमति देता हूँ।','Is sawaal ke jawab ke liye {name} ko apna naam aur number dene ki meri permission hai.'],
 send:['Send request','सवाल भेजें','Sawaal bhejein'],
 sending:['Sending…','भेज रहे हैं…','Bhej rahe hain…'],
 sent:['Your enquiry was sent to {name}.','आपका सवाल {name} को भेज दिया गया है।','Aapka sawaal {name} ko bhej diya hai.'],
 error:['We could not confirm your request. Please check the details and connection.','सवाल भेजने की पुष्टि नहीं हुई। जानकारी और इंटरनेट जाँचें।','Sawaal bhejne ki confirmation nahi mili. Details aur internet check karein.'],
 replace:['Replace your typed question?','लिखा हुआ सवाल बदलें?','Likha hua sawaal badlein?'],
}
const hints={
 food:['menu','price'],retail:['available','price'],craft:['price','time'],fashion:['available','price'],
 service:['quote','time'],learn:['fee','timing'],fitness:['fee','timing'],beauty:['timing','price'],care:['timing','fee'],
 supplier:['rates','bulk'],property:['timing','price'],software:['details','price'],community:['details','callback'],
 portfolio:['date','quote'],events:['date','quote'],stay:['date','price'],travel:['date','price'],vehicle:['quote','time'],
 professional:['fee','timing'],other:['quote','time']
}
export function enquiryGuide(p){
 const lang=p.studioLanguage
 const i=lang==='hi'?1:lang==='hinglish'?2:0
 const t=Object.fromEntries(Object.entries(words).map(([k,line])=>[k,line[i]]))
 const kind=Object.hasOwn(hints,p.industry)?p.industry:'other'
 const studio=studioText(lang)
 const goal=p.presentation?.intent
 const questions={bulk:['rates','bulk'],estimate:['quote','time'],visit:['timing','price'],dates:['date','details'],
   portfolio:['details','quote'],consult:['callback','details'],browse:['available','price']}[goal]||hints[kind]
 const [target,action]=goal?['contact',p.presentation.invitation||designLabels(lang)[goal]]:customerAction({...p,industry:kind,website:{}},false,false,studio,visualWords(lang))
 return {...t,title:pageWords(lang)[kind]||studio.items,action,target,questions:questions.map(key=>t[key])}
}
