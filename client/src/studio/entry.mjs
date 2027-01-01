// A single navigation hand-off. Keep the business description out of history,
// the address bar, analytics, browser storage and subsequent visits.
let pending=null
export function studioLink(lang,agent=false){
 return '/studio?lang='+(['hi','hinglish'].includes(lang)?lang:'en')+(agent?'&agent=1':'')
}
export function sendBrief(text){pending=text}
export function peekBrief(){return pending}
export function clearBrief(){pending=null}

// The visitor explicitly reconnects after signing in via a second tab.
// Carry only the unsaved guest canvas through the account-keyed remount.
// Never carry an authenticated draft, approval, history or provider request.
let guest=null
export function offerGuestCanvas(site,session){
 if(!session||!site||site.source||site.version!==undefined)return false
 guest={site,session,until:Date.now()+32000}
 return true
}
export function guestCanvas(session){
 return guest&&guest.session===session&&guest.until>Date.now()?guest.site:null
}
export function clearGuestCanvas(){guest=null}
