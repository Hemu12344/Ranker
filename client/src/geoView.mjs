export function compare(rows) {
  const table=new Map()
  for(const row of rows) for(const name of new Set(row.names)){
    const item=table.get(name)||{name,total:0,gaps:0}
    item.total++
    if(!row.hit)item.gaps++
    table.set(name,item)
  }
  return [...table.values()].sort((a,b)=>b.gaps-a.gaps||b.total-a.total)
}
export function brief(b,r) {
  return [b.name+' · '+[b.area,b.city].filter(Boolean).join(', '),r.prompt,
    r.provider+' · '+(r.model||'Unknown model')+' · '+r.date,
    'Business mentioned: '+(r.hit?'Yes':'No'),
    'Approved rivals: '+(r.names.join(', ')||'No verified matches'),
    'Source domains: '+(r.domains.join(', ')||'None recorded'),
    r.hit?'Check the saved answer for accuracy. Correct outdated public details.':
    'Draft a clear answer to this question. Include applicable services, service area, pricing or quote process and a contact option.',
    r.cited?'Check the cited pages on your site for missing details.':
    b.website?'Update the most relevant service page with verified facts.':'Add verified details to an eligible public business profile.',
    'Retest this question with the same model and search settings.'].join('\n')
}
