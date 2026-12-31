// Human-readable prompts for the existing professional registration steps.
const words={
  inbox:['Verify your email','ईमेल की पुष्टि करें','Email confirm karein'],
  sent:['Enter the six-digit code sent to','6 अंकों का कोड यहाँ भेजा है','6 digit ka code yahan bheja hai'],
  expires:['The code expires after 10 minutes.','कोड 10 मिनट तक मान्य है।','Code 10 minute ke liye valid hai.'],
  code:['Verification code','पुष्टि कोड','Verification code'],
  verify:['Verify and continue','पुष्टि करके आगे बढ़ें','Verify karke aage badhein'],
  check:['Verifying…','जाँच हो रही है…','Check kar rahe hain…'],
  send:['Sending…','भेज रहे हैं…','Bhej rahe hain…'],
  resend:['Resend code','फिर से कोड भेजें','Code dobara bhejein'],
  exit:['Sign out','लॉग आउट करें','Logout karein'],
  wrong:['Wrong email address?','ईमेल गलत है?','Email galat hai?'],
  change:['Sign up with a different email','दूसरे ईमेल से खाता बनाएँ','Doosre email se signup karein'],
  retry:['Try again in ','फिर कोशिश करें, शेष समय ','Phir try karein, samay '],
  google:['Checking Google sign-in…','Google लॉग इन जाँच रहे हैं…','Google login check kar rahe hain…'],
  unavailable:['Google sign-in service is unavailable.','अभी Google से लॉग इन नहीं हो पा रहा है।','Abhi Google login nahi ho raha.'],
  load:['The Google button could not load.','Google का बटन नहीं खुला।','Google button load nahi hua.'],
  below:['Use email below or ','नीचे ईमेल का इस्तेमाल करें या ','Neeche email use karein ya '],
  again:['try Google again','Google से फिर कोशिश करें','Google se phir try karein'],
  or:['or use email','या ईमेल का इस्तेमाल करें','ya email se karein'],
  existing:['Existing Growbhaya password','आपका Growbhaya पासवर्ड','Aapka Growbhaya password'],
  link:['Link Google and sign in','Google जोड़ें और लॉग इन करें','Google jodkar login karein'],
  cancel:['Cancel','रद्द करें','Cancel karein'],
  mfa:['Two-step verification','दो चरणों में पुष्टि','Doosri verification'],
  mfaHelp:['Enter a six-digit code from your authenticator app or an unused recovery code.','अपने ऑथेंटिकेटर ऐप का 6 अंकों वाला कोड या नया रिकवरी कोड डालें।','Authenticator app ka 6 digit code ya unused recovery code daalein.'],
  return:['Back to sign in','वापस लॉग इन पर जाएँ','Login par wapas jaayein'],
  continue:['Verify and sign in','पुष्टि करें और लॉग इन करें','Verify karke login karein'],
}

export function accessLanguage(language) {
  const i={hi:1,hinglish:2}[language]||0
  return Object.fromEntries(Object.entries(words).map(([key,options])=>[key,options[i]]))
}

export function localizedFeedback(current,language){
  if(!current||!['hi','hinglish'].includes(language))return current
  const hi=language==='hi'
  const text=(a,b)=>hi?a:b
  let title=text('जानकारी जाँचें','Details check karein')
  let message=text('फिर से कोशिश करें। परेशानी बनी रहे तो सहायता लें।','Dobara try karein. Problem rahe toh help lein.')
  if(current.tone==='success'||current.resendOnly){
    title=text('अपना ईमेल देखें','Apna email check karein')
    message=text('सबसे नया कोड डालें। स्पैम फ़ोल्डर भी देखें।','Latest code daalein. Spam folder bhi dekhein.')
  }else if(current.retryAfter){
    title=text('थोड़ा रुकें','Thoda rukein')
    message=text('कई बार कोशिश हो चुकी है।','Kaafi attempts ho gaye hain.')
  }else if(current.title==='Code not accepted'||current.title==='Verification unsuccessful'){
    message=text('कोड जाँचें और फिर से कोशिश करें।','Code check karke dobara try karein.')
  }else if(current.title==='Unable to create account'){
    message=text('लॉग इन करें या अपना पासवर्ड बदलें।','Login karein ya password reset karein.')
  }else if(current.title==='Unable to sign in'){
    message=text('अपना ईमेल और पासवर्ड जाँचें।','Apna email aur password check karein.')
  }else if(current.title==='Confirm your account'){
    message=text('Google जोड़ने के लिए अपना मौजूदा पासवर्ड डालें।','Google jodne ke liye apna password daalein.')
  }
  return {...current,title,message}
}
