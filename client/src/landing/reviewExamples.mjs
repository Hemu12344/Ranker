// Each model example is followed by the specific decision a person makes.
// No model or customer data is used by this presentation.
const models=['Gemini','ChatGPT','Claude','Perplexity']
const examples={
  local:[
    [['plans your shop.','दुकान सजाए','shop plan kare.'],['You pick','आप चुनें','Aap chunein'],['the design.','डिज़ाइन।','design.']],
    [['drafts listings.','विवरण लिखे','details likhe.'],['You check','आप जाँचें','Aap dekhein'],['every price.','हर दाम।','har daam.']],
    [['drafts your FAQ.','जवाब सुझाए','jawab de.'],['You set','आप तय करें','Aap tay karein'],['return rules.','वापसी के नियम।','return policy.']],
    [['finds examples.','नमूने ढूँढे','ideas laaye.'],['You decide','आप तय करें','Aap tay karein'],['what goes live.','क्या दिखेगा।','kya dikhega.']],
  ],
  web:[
    [['spots questions.','सवाल खोजे','sawaal dhundhe.'],['You choose','आप चुनें','Aap chunein'],['what matters.','ज़रूरी सवाल।','sahi sawaal.']],
    [['drafts a title.','शीर्षक सुझाए','title de.'],['You review','आप जाँचें','Aap dekhein'],['each word.','हर शब्द।','har shabd.']],
    [['flags claims.','दावे दिखाए','claims dikhaye.'],['You check','आप जाँचें','Aap dekhein'],['the facts.','सही जानकारी।','sahi details.']],
    [['finds sources.','स्रोत खोजे','sources laaye.'],['You approve','आप मंज़ूर करें','Aap chunein'],['the edits.','बदलाव।','final edits.']],
  ],
  team:[
    [['groups results.','नतीजे जोड़े','results jode.'],['You check','आप जाँचें','Aap dekhein'],['each branch.','हर शाखा।','har branch.']],
    [['spots trends.','रुझान दिखाए','trends dikhaye.'],['You choose','आप चुनें','Aap chunein'],['the highlights.','खास बातें।','highlights.']],
    [['drafts a report.','रिपोर्ट बनाए','report likhe.'],['You review','आप जाँचें','Aap dekhein'],['the numbers.','आँकड़े।','numbers.']],
    [['finds sources.','स्रोत खोजे','sources laaye.'],['You decide','आप तय करें','Aap tay karein'],['who sees it.','कौन देखेगा।','kaun dekhega.']],
  ],
}

export function roleExamples(intent){
  return examples[intent].flatMap(([task,person,decision],i)=>[
    {role:'model',model:models[i],accent:task},
    {role:'human',heading:person,accent:decision},
  ])
}

export const cases={
  local:{
    title:['Tea mug · Festival offer','चाय का मग · त्योहार की छूट','Chai mug · Festival offer'],
    prompt:['Can you still cover your costs at the suggested price?','क्या नए दाम में आपकी लागत निकलती है?','Kya naye daam mein aapki cost nikalti hai?'],
    before:['₹649','₹649','₹649'],
    choices:[['₹549','₹549','₹549'],['₹599','₹599','₹599'],['₹629','₹629','₹629']],
    edit:['Choose a different price','दूसरा दाम चुनें','Doosra price chunein'],
    owner:['Shop owner','दुकान के मालिक','Dukaan ke owner'],
    consequence:['Only the owner can approve a new sale price.','बिक्री का नया दाम मालिक ही मंज़ूर करते हैं।','Naya daam owner ki haan ke baad hi lagta hai.'],
    model:'ChatGPT',
  },
  web:{
    title:['Search title · /pottery','खोज का शीर्षक · /pottery','Search title · /pottery'],
    prompt:['Does the page actually sell handmade pottery in Jaipur?','क्या इस पेज पर सच में जयपुर के हाथ से बने बर्तन बिकते हैं?','Kya is page par Jaipur ki handmade pottery bikti hai?'],
    before:['Pottery collection','बर्तनों का संग्रह','Pottery collection'],
    choices:[
      ['Handmade pottery in Jaipur','जयपुर के हाथ से बने बर्तन','Jaipur ki handmade pottery'],
      ['Blue pottery in Jaipur','जयपुर की ब्लू पॉटरी','Jaipur ki blue pottery'],
      ['Shop Meera Ceramics','मीरा सेरामिक्स की दुकान','Meera Ceramics ki shop'],
    ],
    edit:['Choose another title','दूसरा शीर्षक चुनें','Doosra title chunein'],
    owner:['Website owner','वेबसाइट के मालिक','Website owner'],
    consequence:['Check the wording before changing the page.','पेज बदलने से पहले शब्द जाँचें।','Page badalne se pehle wording check karein.'],
    model:'ChatGPT',
  },
  team:{
    title:['November report · Jaipur','नवंबर की रिपोर्ट · जयपुर','November report · Jaipur'],
    prompt:['Who should see this client’s sales figures?','इस क्लाइंट की बिक्री के आँकड़े कौन देख सकता है?','Is client ke sales numbers kaun dekh sakta hai?'],
    before:['Internal team only','सिर्फ़ अपनी टीम','Sirf apni team'],
    choices:[
      ['Meera · Owner','मीरा · मालिक','Meera · Owner'],
      ['Asha · Branch lead','आशा · शाखा प्रमुख','Asha · Branch lead'],
      ['Ravi · Finance','रवि · वित्त विभाग','Ravi · Finance'],
    ],
    edit:['Choose a different recipient','दूसरा नाम चुनें','Doosra recipient chunein'],
    owner:['Team lead','टीम प्रमुख','Team lead'],
    consequence:['Check the recipient before sharing the report.','रिपोर्ट भेजने से पहले नाम जाँचें।','Report bhejne se pehle naam check karein.'],
    model:'Claude',
  },
}
