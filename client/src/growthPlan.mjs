export function place(b){
 const area=(b.area||b.locality||'').trim(),city=(b.city||'').trim()
 return city&&area.toLowerCase().endsWith(city.toLowerCase())?area:[area,city].filter(Boolean).join(', ')
}
export function plan(b,a){
 const offer=b.services?.[0]||b.products?.[0]||b.category
 const where=place(b)
 const tasks=a.findings.filter(x=>x.status==='needs_attention')
 const offline=tasks.some(x=>x.key==='website_url')&&tasks.some(x=>x.key==='google_business_profile')
 return [
 tasks.length?'Review '+tasks[0].title.toLowerCase()+'. '+tasks[0].recommendation:'Review the profile with a customer. Ask what information is missing.',
 offline?'Look for an existing listing for '+b.name+' in '+where+'. Confirm ownership before creating a new listing.':'Check your public contact details and hours against the profile for '+b.name+'.',
 'Prepare one original photo of '+offer+' and write the actual price or quote process.',
 'Create a campaign for '+offer+' in '+where+'. Include a contact method and save the campaign.',
 'Share the poster with an opted-in audience. Ask how they found you.',
 'Follow up on open questions about '+offer+'. Record genuine enquiries in Campaign studio.',
 'Count enquiries that became customers. Save the totals, compare the results and change one thing next week.'
 ]
}
export function report(b,a){
 return [b.name+' · '+b.city,new Date(a.auditedAt).toISOString(),'Profile completeness '+a.profileCompletenessScore+'/100. Based on saved fields only. No external rankings or listings verified.','',...a.findings.map(x=>x.title+' · '+x.points+' pts · '+(x.status==='passed'?'Present':x.recommendation)),'','7-day plan',...plan(b,a).map((v,i)=>'Day '+(i+1)+' — '+v)].join('\n')
}
