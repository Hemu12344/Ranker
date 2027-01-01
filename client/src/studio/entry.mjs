// A single navigation hand-off. Keep the business description out of history,
// the address bar, analytics, browser storage and subsequent visits.
let pending=null
export function studioLink(lang,agent=false){
 return '/studio?lang='+(['hi','hinglish'].includes(lang)?lang:'en')+(agent?'&agent=1':'')
}
export function sendBrief(text){pending=text}
export function peekBrief(){return pending}
export function clearBrief(){pending=null}
