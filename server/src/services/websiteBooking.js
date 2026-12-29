import {createHash} from 'node:crypto'
export function bookingTimezone(value){
 try{new Intl.DateTimeFormat('en-IN',{timeZone:value}).format();return value||'Asia/Kolkata'}catch{return 'Asia/Kolkata'}
}
export function validBookingSlot(date,time,zone,now=new Date()){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!/^(?:[01]\d|2[0-3]):(?:00|30)$/.test(time))return false
 const ts=Date.parse(date+'T00:00:00Z')
 if(!Number.isFinite(ts)||new Date(ts).toISOString().slice(0,10)!==date)return false
 const parts=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:bookingTimezone(zone),year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(now).map(x=>[x.type,x.value]))
 const today=parts.year+'-'+parts.month+'-'+parts.day,current=parts.hour+':'+parts.minute
 return date>=today&&(date!==today||time>current)&&ts-Date.parse(today+'T00:00:00Z')<=90*86400000
}
export function bookingRequestHash({name,phone,service,date,time,notes}){
 return createHash('sha256').update(JSON.stringify([name,phone,service,date,time,notes||''])).digest('hex')
}
export function bookingTransition(current,target){
 return current===target||Boolean({requested:['confirmed','rejected','cancelled'],confirmed:['completed','cancelled'],rejected:[],completed:[],cancelled:[]}[current]?.includes(target))
}
export function publicBooking(b){
 return {reference:b.reference,service:b.service,date:b.date,time:b.time,timezone:b.timezone,status:b.status}
}
