import {z} from 'zod'
import {adaptiveEntryEnabled} from '../config/simpleSetup.js'
import Business from '../models/Business.js'
import SetupBudget from '../models/SetupBudget.js'
import {parseAuditURL} from './websiteAudit.js'
import {secureCrawlFetch} from './crawler/secureFetch.js'
import {analyzeRobots} from './crawler/robots.service.js'
import {extractStaticPage} from './staticPage.js'
import {privateNumber} from './shopBrief.js'

// The setup reader accepts only a public HTTPS homepage. No paths, query
// strings, credentials, alternate ports or literal addresses.
export function homepage(value) {
  if (typeof value !== 'string' || value.length > 260 || privateNumber.test(value)) return null
  const host=value.trim().replace(/^https:\/\//i,'').replace(/\/$/,'')
  if (!/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i.test(host) ||
      /\.(arpa|corp|home|intranet|localdomain|private)$/i.test(host)) return null
  try { return parseAuditURL('https://'+host).href } catch { return null }
}

const field=(value,max)=>{
  if (typeof value!=='string' || value.length>max || privateNumber.test(value) ||
      /[<>@\u202a-\u202e\u2066-\u2069]/u.test(value)) return ''
  return value.replace(/\s+/g,' ').trim()
}
const types=new Set(['Organization','LocalBusiness','Store','ClothingStore','Restaurant','Bakery',
  'ProfessionalService','BeautySalon','HairSalon','GroceryStore','MedicalClinic','Dentist','Hotel'])
export function homepageFacts(html) {
  const page=extractStaticPage(html,{businessFacts:true})
  if (/\b(noindex|none|nosnippet)\b/i.test(page.robots.join(','))) throw Error('Restricted')
  const entries=page.structured.flatMap(data=>Array.isArray(data)?data:
    Array.isArray(data?.['@graph'])?data['@graph']:[data])
  const candidates=entries.filter(item=>types.has(item?.['@type']))
  const item=candidates.length===1 ? candidates[0] : null
  const type=item?.['@type']
  const name=field(item?.name,120)||field(page.siteName,120)||field(page.title.split(/\s+[|–—-]\s+/)[0],120)
  const city=field(item?.address?.addressLocality,100)
  const category=type && !['Organization','LocalBusiness'].includes(type)?type.replace(/([a-z])([A-Z])/g,'$1 $2'):''
  const about=field(item?.description,500)||field(page.description,500)
  return {name,city,category,about}
}

export async function readHomepage(site, robots=analyzeRobots, read=secureCrawlFetch) {
  const url=homepage(site)
  if (!url) throw Error('Invalid homepage')
  const deadline=Date.now()+15000
  const policy=await robots(url,deadline)
  const allow=target=>Boolean(homepage(target)) && policy.allowed(target)
  if (!allow(url) || policy.report.crawlDelay>0) throw Error('Unavailable for immediate import')
  const result=await read(url,url,{allow,deadline})
  if (result.statusCode!==200 || !/^text\/html(?:\s*;|$)/i.test(result.contentType) ||
      /\b(none|noindex|nosnippet)\b/i.test(result.headers['x-robots-tag']||'')) throw Error('Unavailable')
  return homepageFacts(result.body)
}

const request=z.object({website:z.string().transform(homepage).refine(Boolean),consent:z.literal(true)}).strict()
export async function previewHomepage(req,res) {
  res.set('Cache-Control','no-store')
  if (!adaptiveEntryEnabled(req.workspaceId)) return res.sendStatus(404)
  if (req.dashboardAccess) return res.sendStatus(403)
  const input=request.safeParse(req.body)
  if (!input.success) return res.status(400).json({code:'INVALID_HOMEPAGE'})
  if (await Business.exists({workspaceId:req.workspaceId})) return res.sendStatus(409)
  if (!await SetupBudget.reserve(String(req.workspaceId),'homepage')) return res.sendStatus(429)
  try {
    const fields=await readHomepage(input.data.website)
    return res.json({website:input.data.website,fields})
  } catch {
    return res.status(422).json({code:'MANUAL_ENTRY'})
  }
}
