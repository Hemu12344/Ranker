export const toolCopy={
  local:{
    prompt:['Shop or business name','दुकान या व्यवसाय का नाम','Dukaan ya business ka naam'],
    hint:['e.g. Asha Bakery','जैसे आशा बेकरी','Jaise Asha Bakery'],
    action:['Preview free','मुफ़्त देखें','Free preview'],
    title:['Your website draft','आपकी वेबसाइट का ड्राफ़्ट','Aapki website ka draft'],
    note:['Edit the design and download a picture of your homepage. Publishing needs your approval in a workspace.',
      'डिज़ाइन बदलें और होमपेज की तस्वीर डाउनलोड करें। प्रकाशित करने के लिए खाते में मंज़ूरी दें।',
      'Design badlein, homepage ki image download karein. Publish karne ke liye account mein approval dena hoga.'],
  },
  web:{
    prompt:['Public page URL','सार्वजनिक पेज का URL','Public page URL'],
    hint:['example.com/pottery','example.com/pottery','example.com/pottery'],
    action:['Check URL','URL जाँचें','URL check'],
    title:['Your search preview','खोज में पेज का नमूना','Search ka preview'],
    note:['This checks the URL text only. It does not visit the page or measure rankings. Edit the suggested search snippet below.',
      'सिर्फ़ URL की जाँच है। पेज खोला नहीं गया, रैंकिंग नहीं मापी गई। नीचे का नमूना बदल सकते हैं।',
      'Sirf URL text check kiya hai. Page open ya ranking check nahi hui. Neeche snippet edit karein.'],
  },
  team:{
    prompt:['Client or brand name','क्लाइंट या ब्रांड का नाम','Client ya brand ka naam'],
    hint:['e.g. Meera Ceramics','जैसे मीरा सेरामिक्स','Jaise Meera Ceramics'],
    action:['Compare free','तुलना करें','Compare karein'],
    title:['Compare brand mentions','ब्रांड की तुलना करें','Brand mentions compare karein'],
    note:['Use the same set of AI answers for both brands. Count each brand once per answer. Nothing is sent to the client.',
      'दोनों ब्रांड के लिए एक जैसे AI जवाब लें। हर जवाब में एक ब्रांड को एक बार गिनें। क्लाइंट को कुछ नहीं भेजा जाता।',
      'Dono brands ke liye same AI answers lein. Har answer mein ek brand ek baar ginein. Client ko kuch nahi bheja jayega.'],
  },
}
export const kinds={
  food:['Food & drink','खाना और पेय','Food & drink'], retail:['Grocery','किराना','Kirana'],
  beauty:['Salon','सैलून','Salon'], fashion:['Fashion','फ़ैशन','Fashion'],
  care:['Clinic','क्लिनिक','Clinic'], learn:['Classes','क्लास','Classes'],
  fitness:['Fitness','फ़िटनेस','Fitness'],service:['Services','सेवाएँ','Services'],other:['Local business','स्थानीय व्यवसाय','Local business'],
}
export const unsafe=['Use a public name, 2–60 characters. Leave out contact and ID numbers.','2 से 60 अक्षरों का नाम लिखें। फ़ोन या पहचान नंबर न डालें।','2–60 characters ka naam likhein. Phone ya ID number na daalein.']
