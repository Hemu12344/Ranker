import api from './api'
const key=(user,workspace)=>'growbhaya-experience:'+String(user?.id||user?._id||'')+':'+String(workspace?.id||workspace?._id||'')
export function readExperiencePreference(user,workspace){
 try{return JSON.parse(localStorage.getItem(key(user,workspace))||'{}')||{}}catch{return {}}
}
export function rememberPreference(user,workspace,values) {
 try {localStorage.setItem(key(user,workspace),JSON.stringify({...readExperiencePreference(user,workspace),...values}))}
 catch { /* The server remains authoritative. */ }
}
export async function saveExperiencePreference(user,workspace,changes,expectedSession){
 rememberPreference(user,workspace,changes)
 const {data}=await api.patch('/experience',changes,{expectedSession})
 rememberPreference(user,workspace,data.data)
 return data.data
}
export async function fetchExperiencePreference(user,workspace){
 const {data}=await api.get('/experience')
 if(data.data){try{localStorage.setItem(key(user,workspace),JSON.stringify(data.data))}catch{/* Storage optional */}}
 return data.data||readExperiencePreference(user,workspace)
}
