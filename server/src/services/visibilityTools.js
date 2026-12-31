const real = r => ['gemini','openai', 'claude', 'perplexity'].includes(r.provider) && r.status === 'completed' && typeof r.rawResponse === 'string' && r.rawResponse.trim()
const known = r => real(r) && ['mentioned','not_mentioned'].includes(r.geoAnalysis?.mentionStatus)
const mentioned = r => r.geoAnalysis?.mentionStatus === 'mentioned'
const key = r => JSON.stringify([r.provider, r.model, r.prompt, r.evidenceType])
const round = n => Math.round(n*10)/10
const domain = value => {
  try { const url = new URL(value); return ['http:','https:'].includes(url.protocol) && !url.username && !url.password ? url.hostname.toLowerCase().replace(/^www\./,'') : null } catch { return null }
}
export function compareScans(before, after) {
  const bucket = scan => {
    const map = new Map(), duplicates = new Set()
    for (const r of scan?.results || []) if (known(r) && r.model && r.prompt && ['ai_generated','search_grounded'].includes(r.evidenceType)) {
      const id = key(r)
      if (map.has(id)) duplicates.add(id)
      map.set(id, r)
    }
    for (const id of duplicates) map.delete(id)
    return map
  }
  const a = bucket(before), b = bucket(after)
  const pairs = []
  for (const [id, previous] of a) if (b.has(id)) {
    const current = b.get(id)
    pairs.push({ provider: current.provider, model: current.model, prompt: current.prompt, evidenceType: current.evidenceType,
      before: mentioned(previous), after: mentioned(current), beforePosition: previous.position ?? null, afterPosition: current.position ?? null,
      beforeExcerpt: previous.geoAnalysis?.mentionContext?.slice(0,500) || previous.rawResponse.slice(0,500),
      afterExcerpt: current.geoAnalysis?.mentionContext?.slice(0,500) || current.rawResponse.slice(0,500) })
  }
  const previous = pairs.filter(x=>x.before).length, current = pairs.filter(x=>x.after).length
  const enough = pairs.length >= 3
  return { pairs, total: pairs.length, beforeCount: previous, afterCount: current, unmatchedBefore: a.size-pairs.length, unmatchedAfter: b.size-pairs.length,
    beforeRate: enough ? round(100*previous/pairs.length) : null, afterRate: enough ? round(100*current/pairs.length) : null, deltaPoints: enough ? round(100*(current-previous)/pairs.length) : null,
    methodology: 'Exact same prompt, provider, reported model and evidence type. Failed, mock, duplicate or uncertain responses excluded; minimum three pairs for a rate. Observational sample, not causal evidence or search ranking.' }
}
export function evidenceGaps(scans, business, approvedCompetitors) {
  const own = domain(business.website)
  const ownNames = [business.name, ...(business.aliases||[])].filter(Boolean).map(x=>x.normalize('NFKC').toLowerCase())
  const approved = new Map(approvedCompetitors.map(x=>[x.name.normalize('NFKC').toLowerCase(),x.name]))
  const gaps = [], domainMap = new Map()
  let responses=0, grounded=0, missing=0, uncertain=0, brandedExcluded=0
  for (const scan of scans) for (const r of scan.results || []) {
    if (!real(r)) continue
    if (ownNames.some(n=>r.prompt?.normalize('NFKC').toLowerCase().includes(n))) { brandedExcluded++; continue }
    if (!known(r)) { uncertain++; continue }
    responses++
    const sources = r.evidenceType === 'search_grounded' ? (r.sources || []).filter(s=>domain(s.url)) : []
    if (sources.length) grounded++
    if (!mentioned(r)) missing++
    const rivals = [...new Set((r.competitorDetails||[]).filter(x=>x.verified===true && approved.has(String(x.name).normalize('NFKC').toLowerCase())).map(x=>approved.get(x.name.normalize('NFKC').toLowerCase())))]
    const domains = [...new Set(sources.map(s=>domain(s.url)))]
    for (const host of domains) {
      const item = domainMap.get(host) || { domain: host, responses: 0, ownDomain: host===own || Boolean(own && host.endsWith('.'+own)) }
      item.responses++; domainMap.set(host,item)
    }
    if (!mentioned(r)) gaps.push({ scanId: scan._id, provider: r.provider, prompt: r.prompt, evidenceType: r.evidenceType, competitors: rivals, excerpt: r.rawResponse.slice(0,700),
      sources: sources.slice(0,8).map(s=>({ url:s.url,title:s.title||s.url })), action: rivals.length ? 'Review approved rival appearances and cited pages; identify a truthful content or profile gap.' : 'Review the customer question and publish useful, verifiable business information if relevant.' })
  }
  return { responses, grounded, missing, uncertain, brandedExcluded, domains:[...domainMap.values()].sort((a,b)=>b.responses-a.responses).slice(0,30), gaps:gaps.slice(0,80),
    methodology:'Unbranded completed responses only; brand-name prompts, uncertain and mock results excluded. Provider citations are not independently verified. Competitors shown only if approved and matched; no claim about why an AI selected a business.' }
}
export function localPrompts(business) {
  const subject = String(business.services?.[0] || business.category).trim()
  const locations = [...new Set([business.city, business.area, ...(business.serviceAreas||[])].filter(Boolean))].slice(0,6)
  return locations.flatMap(location=>[
    { language:'English', location, text: 'Which businesses offer '+subject+' in '+location+'?' },
    { language:'Hindi', location, text: location+' में '+subject+' के लिए कौन से व्यवसाय अच्छे विकल्प हैं?' },
    { language:'Hinglish', location, text: location+' mein '+subject+' ke liye kaun se businesses achhe options hain?' },
  ]).filter(x=>x.text.length<=500)
}
