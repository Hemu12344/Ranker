export const languages=['English','Hindi','Hinglish']
export function invite(name,url,language){
 const lines=[
  'Thanks for choosing '+name+'. How was your experience? We welcome honest feedback, positive or negative.',
  name+' को चुनने के लिए धन्यवाद। आपका अनुभव कैसा रहा? अच्छा हो या बुरा, अपनी राय ज़रूर दें।',
  name+' ko choose karne ke liye shukriya! Aapka experience kaisa raha? Achha ya bura, apni honest feedback share karein.'
 ]
 return lines[languages.indexOf(language)]+'\n'+url
}
export function draftReply(name,item,language){
 const key=languages.indexOf(language)
 const topic=({Service:['service','सेवा','service'],Quality:['quality','गुणवत्ता','quality'],Timing:['timing','समय','timing'],Pricing:['pricing','कीमत','pricing'],Other:['your experience','आपके अनुभव','experience']})[item.topic][key]
 const first=item.rating<=2?['We’re sorry your experience fell short.','हमें खेद है कि आपका अनुभव अच्छा नहीं रहा।','Humein afsos hai ki aapka experience achha nahi raha.']:
  item.rating===3?['Thank you for the candid feedback.','खुलकर अपनी राय देने के लिए धन्यवाद।','Apni honest feedback dene ke liye shukriya.']:
  ['We’re glad you had a good experience.','खुशी है कि आपका अनुभव अच्छा रहा।','Khushi hai ki aapka experience achha raha.']
 const second=item.rating>=4?['Thank you for sharing your thoughts on '+topic+'.',topic+' पर अपनी राय देने के लिए धन्यवाद।',topic+' par apni rai dene ke liye shukriya.']:
 ['What could we improve about '+topic+'?',topic+' के बारे में हम क्या बेहतर कर सकते हैं?',topic+' mein hum kya behtar kar sakte hain?']
 return first[key]+' '+second[key]+'\n— '+name
}
export function metrics(counts){
 const bins=[0,0,0,0,0],topics=new Map()
 let total=0,sum=0,open=0,priority=0
 for(const {_id:{rating,status,topic},n} of counts){
  bins[rating-1]+=n;sum+=rating*n;total+=n
  if(status!=='Resolved'){
   open+=n
   if(rating<=2){
    priority+=n
    topics.set(topic,(topics.get(topic)||0)+n)
   }
  }
 }
 return {bins,total,open,priority,avg:total?(sum/total).toFixed(1):'—',focus:[...topics].sort((a,b)=>b[1]-a[1])[0]}
}
