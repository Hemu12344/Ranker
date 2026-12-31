import {runSEOProfileAudit} from './seoIntelligence.services.js'

// A published Growbhaya page can be checked without overwriting the merchant's
// own URL. Never treat the shared host as evidence of a citation for one shop.
export function siteForAudit(business,page) {
  if (business.website?.trim()) return business.website.trim()
  const slug=page?.handle || page?.slug
  if (!page?.live || !/^[a-z0-9-]{3,48}$/.test(slug || '')) return ''
  return 'https://www.growbhaya.com/p/'+slug
}

// The HTML shell is shared across merchants. Inspect only published facts
// for page completeness, independently from technical website measurements.
export function publishedDetails(page) {
  const live=page?.live
  if (!live) return null
  const checks={
    pageName:live.name?.trim(),
    pageArea:live.location?.trim(),
    pageAbout:live.about?.trim(),
    pageOffers:live.catalogue?.some(v=>v.trim()),
    pageHours:live.hours?.trim(),
  }
  const keys=Object.keys(checks)
  return {total:keys.length,passed:keys.filter(key=>checks[key]).length,next:keys.find(key=>!checks[key])||null}
}

export function reachSummary({business,website,board,approved,audit,allowed,latestScan,page}) {
  const profile=runSEOProfileAudit({...business,website})
  const total=board.providers.reduce((sum,row)=>sum+row.total,0)
  const hits=board.providers.reduce((sum,row)=>sum+row.hits,0)
  const mentions=new Map()
  for (const row of board.rows) for (const name of row.names) mentions.set(name,(mentions.get(name)||0)+1)
  const competitors=approved.map(({name})=>({name,mentions:board.deep && total ? mentions.get(name)||0 : null}))
  return {
    name:business.name,website,allowed,profile:profile.summary,published:publishedDetails(page),
    next:profile.findings.find(item=>item.status==='needs_attention')?.key || null,
    audit:allowed && website && audit ? {date:audit.auditedAt,checks:audit.checks.length,
      issues:audit.checks.filter(c=>c.status!=='passed').length} : null,
    ai:{total,hits,latestScan,scans:board.scans,providers:board.providers,
      citations:board.deep && total && website ? board.rows.filter(row=>row.cited).length : null},
    competitors:competitors.sort((a,b)=>(b.mentions||0)-(a.mentions||0)),
  }
}
