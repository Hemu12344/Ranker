const strings={
 edit:['Preview & edit','देखें और बदलें','Dekhein aur badlein'],
 choose:['Use this design','यह डिज़ाइन चुनें','Yeh design chunein'],
 layout:['Layout','लेआउट','Layout'],panorama:['Full photo','पूरी फ़ोटो','Full photo'],split:['Split','दो हिस्से','Do hisse'],poster:['Framed','फ़्रेम','Frame'],
 overlap:['Inset','कार्ड','Card'],gallery:['Gallery','गैलरी','Gallery'],masthead:['Headline','शीर्षक','Title'],
 type:['Lettering','लिखावट','Font'],serif:['Classic','क्लासिक','Classic'],italic:['Italic','तिरछा','Italic'],sans:['Modern','आधुनिक','Modern'],
 paper:['Brand colour','ब्रांड का रंग','Brand ka rang'],photo:['Cover image','कवर फ़ोटो','Cover photo'],
 crop:['Photo focus','फ़ोटो का फ़ोकस','Photo focus'],center:['Centre','बीच','Beech'],left:['Left','बाएँ','Baayein'],right:['Right','दाएँ','Daayein'],top:['Top','ऊपर','Upar'],bottom:['Bottom','नीचे','Neeche'],
 own:['Your photo','आपकी फ़ोटो','Aapki photo'],art:['Graphic','कलाकृति','Graphic'],
 stock:['Illustrative stock photo','सांकेतिक स्टॉक फ़ोटो','Sample stock photo'],
 tip:['This design uses a stock photo. Choose Graphic to remove it.','इसमें स्टॉक फ़ोटो है। हटाने के लिए कलाकृति चुनें।','Isme stock photo hai. Hatane ke liye Graphic chunein.'],
 phone:['Phone','फ़ोन','Phone'],wide:['Desktop','कंप्यूटर','Desktop'],close:['Close','बंद करें','Band karein'],
 undo:['Undo','वापस लें','Undo'],preview:['Design preview','डिज़ाइन की झलक','Design preview'],
 items:['Collection','संग्रह','Collection'],services:['What we do','हमारा काम','Hamara kaam'],
 manual:['Local ideas · No AI request','स्थानीय सुझाव · AI इस्तेमाल नहीं हुआ','Local ideas · AI use nahi hua'],
 working:['Live preview','लाइव झलक','Live preview']
}
export const artLabels=language=>k=>strings[k]?.[language==='hi'?1:language==='hinglish'?2:0]||k
