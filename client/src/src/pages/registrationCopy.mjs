const strings={
  register:['Create your account','अपना खाता बनाएँ','Apna account banayein'],
  welcome:['Welcome back','फिर से स्वागत है','Wapas swagat hai'],
  trial:['Start your 30-day trial. No card required.','30 दिन मुफ़्त आज़माएँ। कार्ड की ज़रूरत नहीं है।','30 din free. Card ki zaroorat nahi hai.'],
  login:['Sign in to your Growbhaya workspace.','अपने Growbhaya खाते में लॉग इन करें।','Apne Growbhaya account mein login karein.'],
  name:['Full name','पूरा नाम','Poora naam'],
  nameHint:['Your full name','अपना पूरा नाम लिखें','Apna poora naam likhein'],
  email:['Email address','ईमेल','Email address'],
  password:['Password','पासवर्ड','Password'],
  show:['Show password','पासवर्ड दिखाएँ','Password dikhayein'],
  hide:['Hide password','पासवर्ड छिपाएँ','Password chhupayein'],
  minimum:['At least 8 characters','कम से कम 8 अक्षर','Kam se kam 8 characters'],
  workspace:['Choose a workspace name (optional)','व्यवसाय या टीम का नाम (वैकल्पिक)','Business ya team ka naam (optional)'],
  workspaceName:['Workspace name','व्यवसाय या टीम का नाम','Business ya team ka naam'],
  workspaceHint:['Your business or team','आपका व्यवसाय या टीम','Aapka business ya team'],
  leaveBlank:['Leave blank to use your name. You can set up your business later.','खाली छोड़ने पर आपका नाम इस्तेमाल होगा। बाद में भी बदल सकते हैं।','Khaali chhoda toh aapka naam use hoga. Baad mein bhi badal sakte hain.'],
  legal:['By signing up, you agree to the ','खाता बनाकर आप हमारी ','Account banakar aap hamari '],
  terms:['Terms','शर्तें','Terms'],
  and:[' and acknowledge the ',' स्वीकार करते हैं और आपने हमारी ',' maan rahe hain aur aapne hamari '],
  privacy:['Privacy Policy','गोपनीयता नीति','Privacy Policy'],
  end:['.',' पढ़ ली है।',' padh li hai.'],
  forgot:['Forgot password?','पासवर्ड भूल गए?','Password bhool gaye?'],
  existing:['Already have an account?','पहले से खाता है?','Pehle se account hai?'],
  newUser:['New to Growbhaya?','यहाँ पहली बार आए हैं?','Pehli baar aaye hain?'],
  create:['Create account','खाता बनाएँ','Account banayein'],
  signin:['Sign in','लॉग इन करें','Login karein'],
  wait:['Please wait…','कृपया रुकें…','Ek pal…'],
  again:['Try again in ','फिर कोशिश करें, शेष समय ','Dobara koshish karein, baaki samay '],
  back:['Back to home','होम पर लौटें','Home par jaayein'],
  check:['Check your details','जानकारी जाँचें','Details check karein'],
  validName:['Please enter a valid name.','नाम में कम से कम 2 अक्षर लिखें।','Naam mein kam se kam 2 characters likhein.'],
  validTeam:['Use at least two characters for your workspace name or leave it blank.','कम से कम दो अक्षर लिखें या नाम खाली छोड़ें।','Kam se kam 2 characters likhein ya naam khaali chhodein.'],
  validEmail:['Please enter a valid email address.','सही ईमेल पता लिखें।','Sahi email address likhein.'],
  validPassword:['Password must contain at least 8 characters.','पासवर्ड में कम से कम 8 अक्षर रखें।','Password mein kam se kam 8 characters rakhein.'],
  longPassword:['Password must not exceed 72 UTF-8 bytes.','पासवर्ड 72 UTF-8 बाइट से ज़्यादा लंबा है।','Password 72 UTF-8 bytes se zyada lamba hai.'],
}
const steps={
  local:[
    ['My shop','मेरी दुकान','Meri dukaan'],
    ['Bring your shop online.','अपनी दुकान ऑनलाइन लाएँ।','Apni dukaan online laayein.'],
    ['Tell us what you sell','बताएँ आप क्या बेचते हैं','Batayein aap kya bechte hain'],
    ['Choose a design for your shop','दुकान का डिज़ाइन चुनें','Dukaan ka design chunein'],
    ['Check your page before publishing','पेज जाँचें फिर प्रकाशित करें','Publish se pehle page check karein'],
  ],
  web:[
    ['My website','मेरी वेबसाइट','Meri website'],
    ['Grow your existing site.','अपनी वेबसाइट की पहुँच बढ़ाएँ।','Apni website ki reach badhayein.'],
    ['Add your website address','वेबसाइट का पता जोड़ें','Website ka link jodein'],
    ['Review search and AI visibility','खोज और AI में अपनी जगह देखें','Search aur AI mein apni jagah dekhein'],
    ['Check which changes help','देखें क्या सुधार हुआ','Dekhein kya behtar hua'],
  ],
  team:[
    ['My clients','मेरे क्लाइंट','Mere clients'],
    ['Keep client work separate.','हर क्लाइंट का काम अलग रखें।','Har client ka kaam alag rakhein.'],
    ['Add your first business','पहला व्यवसाय जोड़ें','Pehla business jodein'],
    ['Choose who has access','चुनें किसे अनुमति दें','Chunein kise access mile'],
    ['Review each report before sharing','भेजने से पहले रिपोर्ट जाँचें','Share karne se pehle report check karein'],
  ],
}
export function registrationCopy(choice) {
  const index={en:0,hi:1,hinglish:2}[choice?.language]??0
  const text=Object.fromEntries(Object.entries(strings).map(([key,line])=>[key,line[index]]))
  return {...text,journey:steps[choice?.intent]?.map(line=>line[index])}
}
