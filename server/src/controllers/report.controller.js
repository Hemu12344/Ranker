import mongoose from 'mongoose'
import {
  renderReportPDF,
} from '../services/reportPDF.js'
import Business from '../models/Business.js'
import Report from '../models/report.js'
import { buildReportSnapshot } from '../services/report.services.js'

const escapeCSV = (value) => {
let text = String(value ?? '')

// Prevent spreadsheet formula injection.
if (/^\s*[=+\-@]/.test(text)) {
text = `'${text}`
}

return `"${text.replace(/"/g, '""')}"`
}

const makeCSV = (report) => {
const snapshot = report.snapshot

const rows = [
['Growbhaya Report', report.title],
['Business', snapshot.business.name],
['Category', snapshot.business.category],
[
'Location',
[
snapshot.business.city,
snapshot.business.state,
snapshot.business.country,
].filter(Boolean).join(', '),
],
['Period (days)', snapshot.period.days],
['Generated At', snapshot.generatedAt],
[],
['Metric', 'Value'],
['Total Scans', snapshot.scans.total],
['Completed Scans', snapshot.scans.completed],
['Failed Scans', snapshot.scans.failed],
['Total AI Responses', snapshot.overview.totalResponses],
['Business Mentions', snapshot.overview.mentions],
['Mention Rate (%)', snapshot.overview.mentionRate],
['Recommendations', snapshot.overview.recommendations],
['Recommendation Rate (%)', snapshot.overview.recommendationRate],
[
'Average Detected Position',
snapshot.overview.averagePosition ?? 'N/A',
],
[],
['Provider', 'Responses', 'Mentions', 'Mention Rate (%)', 'Recommendations'],
]

for (const [provider, data] of Object.entries(snapshot.providers || {})) {
rows.push([
provider,
data.responses,
data.mentions,
data.mentionRate,
data.recommendations,
])
}

rows.push([], ['Competitor', 'Detected Appearances'])

for (const competitor of snapshot.competitors || []) {
rows.push([competitor.name, competitor.appearances])
}

rows.push([], ['Recommendation', 'Category', 'Priority', 'Status'])

for (const item of snapshot.recommendations?.items || []) {
rows.push([
item.title,
item.category,
item.priority,
item.status,
])
}
if (snapshot.coverage) {
  rows.push(
    [],
    ['AI Response Coverage', 'Value'],
    ['Recorded', snapshot.coverage.recorded],
    ['Completed', snapshot.coverage.completed],
    ['Failed', snapshot.coverage.failed],
    ['Uncertain', snapshot.coverage.uncertain],
    ['Eligible', snapshot.coverage.eligible],
    ['Completion Rate (%)', snapshot.coverage.completionRate]
  )

  rows.push(
    [],
    ['Date', 'Eligible Responses', 'Mentions', 'Mention Rate (%)']
  )

  for (const day of snapshot.coverage.trend || []) {
    rows.push([
      day.date,
      day.eligible,
      day.mentions,
      day.mentionRate,
    ])
  }
}

if (snapshot.search) {
  rows.push(
    [],
    [
      'Keyword',
      'Engine',
      'Source',
      'Domain',
      'Position',
      'Results Checked',
      'Movement',
      'Matching URL',
      'Observed At',
      'Leading Domains',
    ]
  )

  for (const item of snapshot.search.keywords || []) {
    rows.push([
      item.query,
      item.engine,
      item.source,
      item.domain,
      item.position ?? 'Not seen',
      item.depth,
      item.movement,
      item.link,
      item.observedAt,
      item.leaders.join(' | '),
    ])
  }

  rows.push(
    [],
    ['Keyword', 'Engine', 'Source', 'Date', 'Position', 'Depth']
  )

  for (const item of snapshot.search.keywords || []) {
    for (const history of item.history || []) {
      rows.push([
        item.query,
        item.engine,
        item.source,
        history.observedAt,
        history.position ?? 'Not seen',
        history.depth,
      ])
    }
  }
}

rows.push(
  [],
  ['Action Period', 'Priority', 'Action']
)

for (const item of snapshot.actionPlan || []) {
  rows.push([
    item.period,
    item.priority,
    item.action,
  ])
}

rows.push([], ['Methodology and Limitations'])

for (const item of snapshot.limitations || []) {
  rows.push([item])
}
return '\uFEFF' + rows
.map((row) => row.map(escapeCSV).join(','))
.join('\r\n')
}
const sendPDF = (res, report) => {
const snapshot = report.snapshot

const doc = new PDFDocument({
size: 'A4',
margin: 48,
bufferPages: true,
info: {
Title: report.title,
Author: 'Growbhaya',
},
})

const safeName = report.title
.replace(/[^a-z0-9-_]/gi, '-')
.slice(0, 80)

res.setHeader('Content-Type', 'application/pdf')
res.setHeader(
'Content-Disposition',
`attachment; filename="${safeName || 'rankai-report'}.pdf"`
)

doc.pipe(res)
if(process.env.REPORT_FONT_PATH)doc.font(process.env.REPORT_FONT_PATH)

doc.fontSize(22).text('Growbhaya', { continued: true })
doc.fontSize(10).text(' | AI SEO + GEO Report')
doc.moveDown()

doc.fontSize(17).text(report.title)
doc.fontSize(11).text(snapshot.business.name)
doc.text([
snapshot.business.category,
snapshot.business.city,
snapshot.business.state,
snapshot.business.country,
].filter(Boolean).join(' • '))

doc.moveDown()
doc.fontSize(9).fillColor('#555')
.text(
`Reporting period: ${snapshot.period.days} days | Generated: ${new Date(snapshot.generatedAt).toLocaleString('en-IN')}`
)

doc.moveDown()
doc.fillColor('#000').fontSize(15).text('Performance overview')
doc.moveDown(0.5)

const metrics = [
['AI responses', snapshot.overview.totalResponses],
['Business mentions', snapshot.overview.mentions],
['Mention rate', snapshot.overview.mentionRate==null?'Not available':`${snapshot.overview.mentionRate}%`],
['Recommendation rate', snapshot.overview.recommendationRate==null?'Not available':`${snapshot.overview.recommendationRate}%`],
[
'Average detected position',
snapshot.overview.averagePosition ?? 'Not available',
],
['Completed scans', snapshot.scans.completed],
['Failed scans', snapshot.scans.failed],
]

for (const [label, value] of metrics) {
doc.fontSize(10).text(`${label}: ${value}`)
}

doc.moveDown()
doc.fontSize(15).text('Provider comparison')
doc.moveDown(0.5)

const providerEntries = Object.entries(snapshot.providers || {})

if (!providerEntries.length) {
doc.fontSize(10).text('No provider results available for this period.')
} else {
for (const [provider, data] of providerEntries) {
doc.fontSize(10).text(
`${provider}: ${data.mentions}/${data.responses} mentions (${data.mentionRate}%), ${data.recommendations} recommendations`
)
}
}

doc.moveDown()
doc.fontSize(15).text('Top detected competitors')
doc.moveDown(0.5)

if (!snapshot.competitors?.length) {
doc.fontSize(10).text('No competitor appearances detected.')
} else {
for (const item of snapshot.competitors) {
doc.fontSize(10).text(
`${item.name}: ${item.appearances} appearances`
)
}
}

doc.moveDown()
doc.fontSize(15).text('Recommendations')
doc.moveDown(0.5)

const recommendationItems =
snapshot.recommendations?.items || []

if (!recommendationItems.length) {
doc.fontSize(10).text('No saved recommendations.')
} else {
for (const item of recommendationItems.slice(0, 30)) {
doc.fontSize(10).text(
`${item.title} (${item.priority}, ${item.status})`,
{ continued: false }
)
doc.fontSize(9).fillColor('#555')
.text(`${item.category} | Occurrences: ${item.occurrenceCount}`)
doc.fillColor('#000').moveDown(0.4)
}
}

doc.moveDown()
doc.fontSize(15).text('SEO and source evidence')
if(snapshot.seoAudit){
doc.fontSize(10).text('Profile completeness: '+snapshot.seoAudit.profileCompletenessScore+'% (profile only)')
for(const item of (snapshot.seoAudit.findings||[]).slice(0,20)){
doc.fontSize(10).text(item.title+' - '+item.status)
doc.fontSize(9).text(item.recommendation||'')
}
}
if(snapshot.websiteAudit){
doc.fontSize(10).text('Static website audit: '+snapshot.websiteAudit.url)
for(const item of (snapshot.websiteAudit.checks||[]).slice(0,12))doc.fontSize(9).text(item.title+': '+item.status+' - '+item.observation)
}
if(snapshot.evidence){
doc.fontSize(10).text('Search-grounded responses: '+snapshot.evidence.searchGrounded+'; AI-generated: '+snapshot.evidence.aiGenerated)
for(const source of (snapshot.evidence.sources||[]).slice(0,15))doc.fontSize(9).text(source.url+' (provider citation, unverified)')
}
doc.moveDown()
doc.fontSize(13).text('Methodology and limitations')
doc.moveDown(0.5)

for (const limitation of snapshot.limitations || []) {
doc.fontSize(9).text(`• ${limitation}`)
}

doc.end()
}

export const createReport = async (req, res, next) => {
try {
const { businessId } = req.params
const {
periodDays = 30,
reportType = 'overview',
title,
} = req.body

if (!mongoose.isValidObjectId(businessId)) {
return res.status(400).json({
success: false,
message: 'Valid business ID is required.',
})
}

if (![7, 30, 90].includes(Number(periodDays))) {
return res.status(400).json({
success: false,
message: 'Period must be 7, 30 or 90 days.',
})
}

if (!['overview', 'geo', 'seo'].includes(reportType)) {
return res.status(400).json({
success: false,
message: 'Invalid report type.',
})
}

if (
title !== undefined &&
(typeof title !== 'string' || !title.trim() || title.trim().length > 200)
) {
return res.status(400).json({
success: false,
message: 'Title must contain 1 to 200 characters.',
})
}

const business = await Business.findOne({
_id: businessId,
workspaceId: req.workspaceId,
}).lean()

if (!business) {
return res.status(404).json({
success: false,
message: 'Business not found.',
})
}

const snapshot = await buildReportSnapshot({
business,
workspaceId: req.workspaceId,
periodDays: Number(periodDays),
reportType,
})

const report = await Report.create({
workspaceId: req.workspaceId,
businessId: business._id,
createdBy: req.user?._id || null,
title: title?.trim() ||
`${business.name} ${reportType.toUpperCase()} Report`,
reportType,
periodDays: Number(periodDays),
snapshot,
})

return res.status(201).json({
success: true,
message: 'Report generated successfully.',
data: report,
})
} catch (error) {
next(error)
}
}

export const getReports = async (req, res, next) => {
try {
const { businessId } = req.params
const page = Math.max(1, Number(req.query.page) || 1)
const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10))

if (!mongoose.isValidObjectId(businessId)) {
return res.status(400).json({
success: false,
message: 'Valid business ID is required.',
})
}

const business = await Business.findOne({
_id: businessId,
workspaceId: req.workspaceId,
}).select('_id')

if (!business) {
return res.status(404).json({
success: false,
message: 'Business not found.',
})
}

const filter = {
workspaceId: req.workspaceId,
businessId: business._id,
}

const [reports, total] = await Promise.all([
Report.find(filter)
.select('-snapshot')
.sort({ generatedAt: -1 })
.skip((page - 1) * limit)
.limit(limit)
.lean(),
Report.countDocuments(filter),
])

return res.status(200).json({
success: true,
data: {
reports,
pagination: {
page,
limit,
total,
pages: Math.ceil(total / limit),
},
},
})
} catch (error) {
next(error)
}
}

export const downloadReport = async (req, res, next) => {
try {
const { reportId } = req.params
const format = String(req.query.format || 'json').toLowerCase()

if (!mongoose.isValidObjectId(reportId)) {
return res.status(400).json({
success: false,
message: 'Valid report ID is required.',
})
}

if (!['json', 'csv', 'pdf'].includes(format)) {
return res.status(400).json({
success: false,
message: 'Format must be json, csv or pdf.',
})
}

const report = await Report.findOne({
_id: reportId,
workspaceId: req.workspaceId,
}).lean()

if (!report) {
return res.status(404).json({
success: false,
message: 'Report not found.',
})
}

const safeName = report.title
.replace(/[^a-z0-9-_]/gi, '-')
.slice(0, 80) || 'rankai-report'

if (format === 'json') {
res.setHeader('Content-Type', 'application/json; charset=utf-8')
res.setHeader(
'Content-Disposition',
`attachment; filename="${safeName}.json"`
)

return res.status(200).send(JSON.stringify(report, null, 2))
}

if (format === 'csv') {
res.setHeader('Content-Type', 'text/csv; charset=utf-8')
res.setHeader(
'Content-Disposition',
`attachment; filename="${safeName}.csv"`
)

return res.status(200).send(makeCSV(report))
}

return renderReportPDF(res, report)
} catch (error) {
if (!res.headersSent) return next(error)
res.destroy(error)
}
}

