import { scheduleEffect } from '../../scheduleEffect.js'
import { useSearchParams } from 'react-router-dom'
import { useAuth } from '../context/authState'
import { useCallback, useEffect, useState } from 'react'
import {
FileText,
FileDown,
Download,
RefreshCw,
Plus,
CalendarDays,
Building2,
BarChart3,
Globe2,
Search,
Clock3,
CheckCircle2,
AlertCircle,
LoaderCircle,
FileSpreadsheet,
ChevronLeft,
ChevronRight,
} from 'lucide-react'

import api from '../services/api'
import './Reports.css'

const getError = (error) =>
error.response?.data?.message ||
error.message ||
'Something went wrong.'

const getBusinesses = (response) => {
const data = response.data?.data

if (Array.isArray(data)) return data
if (Array.isArray(data?.businesses)) return data.businesses

return []
}

const getReportList = (response) => {
const data = response.data?.data

return {
reports: Array.isArray(data?.reports) ? data.reports : [],
pagination: data?.pagination || {},
}
}

const formatDate = (date) => {
if (!date) return '—'

const parsed = new Date(date)

if (Number.isNaN(parsed.getTime())) return '—'

return parsed.toLocaleString('en-IN', {
dateStyle: 'medium',
timeStyle: 'short',
})
}

const formatReportType = (type) =>
type ? type.charAt(0).toUpperCase() + type.slice(1) : 'Overview'

const formatNumber = (value) =>
Number(value || 0).toLocaleString('en-IN')

function Reports() {
const {user}=useAuth()
const [searchParams]=useSearchParams()
const requestedBusiness=searchParams.get('business')||''
const canGenerate=user?.workspaceRole!=='client_viewer'
const [businesses, setBusinesses] = useState([])
const [businessId, setBusinessId] = useState('')

const [reportType, setReportType] = useState('overview')
const [periodDays, setPeriodDays] = useState('30')
const [reportTitle, setReportTitle] = useState('')

const [reports, setReports] = useState([])
const [pagination, setPagination] = useState({
page: 1,
limit: 10,
total: 0,
pages: 0,
})

const [loadingBusinesses, setLoadingBusinesses] = useState(true)
const [loadingReports, setLoadingReports] = useState(false)
const [generating, setGenerating] = useState(false)
const [downloadingId, setDownloadingId] = useState('')

const [error, setError] = useState('')
const [success, setSuccess] = useState('')

const loadBusinesses = useCallback(async () => {
setLoadingBusinesses(true)
setError('')

try {
let page=1,items=[]
while(page<=20){
  const response=await api.get('/businesses',{params:{page,limit:100}})
  items=items.concat(getBusinesses(response))
  if(page++ >= (response.data?.pages||1))break
}

setBusinesses(items)

setBusinessId((current) => {
if(requestedBusiness && items.some(item=>item._id===requestedBusiness))return requestedBusiness
if (current && items.some((item) => item._id === current)) {
return current
}

return items[0]?._id || ''
})
} catch (err) {
setError(getError(err))
} finally {
setLoadingBusinesses(false)
}
}, [requestedBusiness])

const loadReports = useCallback(async (id, page = 1) => {
if (!id) {
setReports([])
setPagination({
page: 1,
limit: 10,
total: 0,
pages: 0,
})
return
}

setLoadingReports(true)
setError('')

try {
const response = await api.get(
`/reports/business/${id}`,
{
params: {
page,
limit: 10,
},
},
)

const result = getReportList(response)

setReports(result.reports)
setPagination({
page: result.pagination.page || page,
limit: result.pagination.limit || 10,
total: result.pagination.total || 0,
pages: result.pagination.pages || 0,
})
} catch (err) {
setError(getError(err))
setReports([])
} finally {
setLoadingReports(false)
}
}, [])

useEffect(() => scheduleEffect(() => {
loadBusinesses()
}), [loadBusinesses])

useEffect(() => scheduleEffect(() => {
if (businessId) {
loadReports(businessId, 1)
} else {
setReports([])
}
}), [businessId, loadReports])

const handleGenerate = async (event) => {
event.preventDefault()

if (!businessId) {
setError('Please select a business first.')
return
}

setGenerating(true)
setError('')
setSuccess('')

try {
const payload = {
periodDays: Number(periodDays),
reportType,
}

if (reportTitle.trim()) {
payload.title = reportTitle.trim()
}

await api.post(
`/reports/business/${businessId}`,
payload,
)

setReportTitle('')
setSuccess('Your report has been generated successfully.')

await loadReports(businessId, 1)
} catch (err) {
setError(getError(err))
} finally {
setGenerating(false)
}
}

const handleDownload = async (report, format) => {
setDownloadingId(`${report._id}-${format}`)
setError('')

try {
const response = await api.get(
`/reports/${report._id}/download`,
{
params: { format },
responseType: 'blob',
},
)

const mimeTypes = {
pdf: 'application/pdf',
csv: 'text/csv;charset=utf-8',
json: 'application/json',
}

const blob = new Blob([response.data], {
type: mimeTypes[format],
})

const url = window.URL.createObjectURL(blob)
const anchor = document.createElement('a')

const safeName = (report.title || 'rankai-report')
.replace(/[^a-z0-9-_]/gi, '-')
.slice(0, 80)

anchor.href = url
anchor.download = `${safeName || 'rankai-report'}.${format}`
document.body.appendChild(anchor)
anchor.click()
anchor.remove()

window.URL.revokeObjectURL(url)
} catch (err) {
setError(
err.response?.data?.message ||
`Unable to download ${format.toUpperCase()} report.`,
)
} finally {
setDownloadingId('')
}
}

const selectedBusiness = businesses.find(
(business) => business._id === businessId,
)

const goToPage = (nextPage) => {
if (
nextPage < 1 ||
nextPage > pagination.pages ||
nextPage === pagination.page
) {
return
}

loadReports(businessId, nextPage)
}

return (
<div className="reports-page">
<div className="reports-header">
<div>
<div className="reports-eyebrow">
<FileText size={14} />
REPORT CENTER
</div>

<h1>Reports & Exports</h1>

<p>
Turn your AI visibility and SEO intelligence into
downloadable business reports.
</p>
</div>

<button
className="reports-refresh"
onClick={() => {
loadBusinesses()
if (businessId) loadReports(businessId, pagination.page)
}}
disabled={loadingBusinesses || loadingReports}
>
<RefreshCw
size={16}
className={
loadingBusinesses || loadingReports ? 'spin' : ''
}
/>
Refresh
</button>
</div>

{error && (
<div className="reports-alert error">
<AlertCircle size={18} />
<span>{error}</span>
<button onClick={() => setError('')}>×</button>
</div>
)}

{success && (
<div className="reports-alert success">
<CheckCircle2 size={18} />
<span>{success}</span>
<button onClick={() => setSuccess('')}>×</button>
</div>
)}

<div className="reports-stats">
<div className="report-stat-card">
<div className="report-stat-icon purple">
<FileText size={20} />
</div>
<div>
<span>Total reports</span>
<strong>{formatNumber(pagination.total)}</strong>
</div>
</div>

<div className="report-stat-card">
<div className="report-stat-icon blue">
<Building2 size={20} />
</div>
<div>
<span>Available businesses</span>
<strong>{formatNumber(businesses.length)}</strong>
</div>
</div>

<div className="report-stat-card">
<div className="report-stat-icon green">
<Download size={20} />
</div>
<div>
<span>Export formats</span>
<strong>03</strong>
</div>
</div>
</div>

<section className="report-generator">
<div className="report-section-heading">
<div className="report-heading-icon">
<Plus size={19} />
</div>

<div>
<h2>Generate new report</h2>
<p>Configure your report using real workspace data.</p>
</div>
</div>

{loadingBusinesses ? (
<div className="reports-loading">
<LoaderCircle className="spin" size={22} />
Loading businesses...
</div>
) : businesses.length === 0 ? (
<div className="reports-empty">
<Building2 size={30} />
<h3>No businesses found</h3>
<p>Add a business before generating a report.</p>
</div>
) : (
<form onSubmit={handleGenerate}>
<div className="report-form-grid">
<div className="report-field">
<label>
<Building2 size={14} />
Select business
</label>

<select
value={businessId}
onChange={(event) => setBusinessId(event.target.value)}
required
>
{businesses.map((business) => (
<option key={business._id} value={business._id}>
{business.name}
</option>
))}
</select>
</div>

<div className="report-field">
<label>
<BarChart3 size={14} />
Report type
</label>

<select
value={reportType}
onChange={(event) => setReportType(event.target.value)}
>
<option value="overview">
  Executive Overview Report
</option>

<option value="geo">
  GEO Intelligence Report
</option>

<option value="seo">
  SEO Intelligence Report
</option>
</select>
</div>

<div className="report-field">
<label>
<CalendarDays size={14} />
Reporting period
</label>

<select
value={periodDays}
onChange={(event) => setPeriodDays(event.target.value)}
>
<option value="7">Last 7 days</option>
<option value="30">Last 30 days</option>
<option value="90">Last 90 days</option>
</select>
</div>

<div className="report-field">
<label>
<FileText size={14} />
Report title (optional)
</label>

<input
type="text"
value={reportTitle}
onChange={(event) => setReportTitle(event.target.value)}
placeholder="e.g. Monthly visibility report"
maxLength={200}
/>
</div>
</div>

{selectedBusiness && (
<div className="report-business-context">
<Building2 size={16} />
<span>
Generating for <strong>{selectedBusiness.name}</strong>
</span>
</div>
)}

<div className="report-generator-footer">
<p>
<Globe2 size={14} />
{canGenerate?'Reports are generated from saved workspace data.':'Read-only access: download existing workspace reports.'}
</p>

<button
type="submit"
className="report-generate-btn"
disabled={!canGenerate || generating || !businessId}
>
{generating ? (
<>
<LoaderCircle size={17} className="spin" />
Generating...
</>
) : (
<>
<Plus size={17} />
Generate report
</>
)}
</button>
</div>
</form>
)}
</section>

<section className="report-history">
<div className="report-history-header">
<div className="report-section-heading">
<div className="report-heading-icon history">
<Clock3 size={19} />
</div>

<div>
<h2>Report history</h2>
<p>Access and download previously generated reports.</p>
</div>
</div>

{selectedBusiness && (
<div className="report-current-business">
<Building2 size={14} />
{selectedBusiness.name}
</div>
)}
</div>

{loadingReports ? (
<div className="reports-loading">
<LoaderCircle className="spin" size={22} />
Loading report history...
</div>
) : !businessId ? (
<div className="reports-empty">
<Search size={30} />
<h3>Select a business</h3>
<p>Select a business to view its report history.</p>
</div>
) : reports.length === 0 ? (
<div className="reports-empty">
<FileText size={32} />
<h3>No reports generated yet</h3>
<p>
Generate your first report to see it listed here.
</p>
</div>
) : (
<>
<div className="report-table-wrap">
<table className="report-table">
<thead>
<tr>
<th>Report</th>
<th>Period</th>
<th>Generated</th>
<th>Type</th>
<th>Downloads</th>
</tr>
</thead>

<tbody>
{reports.map((report) => (
<tr key={report._id}>
<td>
<div className="report-name-cell">
<div className="report-file-icon">
<FileText size={18} />
</div>

<div>
<strong>{report.title}</strong>
<span>
{report._id.slice(-8).toUpperCase()}
</span>
</div>
</div>
</td>

<td>{report.periodDays || '—'} days</td>

<td>{formatDate(report.generatedAt)}</td>

<td>
<span className={`report-type-tag ${report.reportType}`}>
{formatReportType(report.reportType)}
</span>
</td>

<td>
<div className="report-download-actions">
<button
title="Download PDF"
onClick={() => handleDownload(report, 'pdf')}
disabled={!!downloadingId}
>
{downloadingId === `${report._id}-pdf` ? (
<LoaderCircle size={16} className="spin" />
) : (
<FileDown size={16} />
)}
PDF
</button>

<button
title="Download CSV"
onClick={() => handleDownload(report, 'csv')}
disabled={!!downloadingId}
>
{downloadingId === `${report._id}-csv` ? (
<LoaderCircle size={16} className="spin" />
) : (
<FileSpreadsheet size={16} />
)}
CSV
</button>

<button
title="Download JSON"
onClick={() => handleDownload(report, 'json')}
disabled={!!downloadingId}
>
{downloadingId === `${report._id}-json` ? (
<LoaderCircle size={16} className="spin" />
) : (
<Download size={16} />
)}
JSON
</button>
</div>
</td>
</tr>
))}
</tbody>
</table>
</div>

<div className="report-pagination">
<span>
Showing {reports.length} of {formatNumber(pagination.total)} reports
</span>

<div>
<button
onClick={() => goToPage(pagination.page - 1)}
disabled={pagination.page <= 1 || loadingReports}
aria-label="Previous page"
>
<ChevronLeft size={17} />
</button>

<span>
Page {pagination.page} of {Math.max(1, pagination.pages)}
</span>

<button
onClick={() => goToPage(pagination.page + 1)}
disabled={
pagination.page >= pagination.pages || loadingReports
}
aria-label="Next page"
>
<ChevronRight size={17} />
</button>
</div>
</div>
</>
)}
</section>
</div>
)
}

export default Reports
