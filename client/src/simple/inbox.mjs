export const path='/experience/simple/design-inbox'
const text={
 notice:['Continue after closing? The encrypted brief is removed on processing. Private results are available for up to 24 hours.','बंद करने पर भी काम चलेगा। प्रोसेसिंग पर एन्क्रिप्टेड विवरण हटेगा। निजी परिणाम 24 घंटे तक उपलब्ध होंगे।','Band karne par bhi kaam chalega. Processing par encrypted brief hatega. Private designs 24 ghante tak milenge.'],
 ready:['Open six designs','छह डिज़ाइन देखें','Chhe design dekhein'],
 review:['Check your AI usage before trying again. No automatic retry.','फिर से कोशिश करने से पहले AI खर्च जाँचें।','Phir se karne se pehle AI kharcha check karein.'],
 waiting:['Waiting for a turn','कतार में','Queue mein'],
 running:['Designing in the background','डिज़ाइन बन रहे हैं','Design ban rahe hain'],
 resume:['Check progress','प्रगति देखें','Progress dekhein'],
 stopped:['Stopped · Check your plan and model','रुका · प्लान और मॉडल देखें','Ruka · Plan aur model check karein'],
 reload:['Refresh designs','फिर से देखें','Dobara dekhein']
}
export const jobWords=(lang,key)=>text[key][lang==='hi'?1:lang==='hinglish'?2:0]
export async function startJob(client,body,signal,session){
 const id=crypto.randomUUID()
 const {data}=await client.post(path+'/'+id,body,{expectedSession:session,signal,timeout:16000})
 if(data.id!==id)throw Error()
 return id
}
