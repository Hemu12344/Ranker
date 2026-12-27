import {
  useEffect,
  useState,
} from 'react'
import WebsiteVerification from '../components/WebsiteVerification'
import {
  Globe2,
  ScanSearch,
  RefreshCw,
  Activity,
  AlertTriangle,
  FileSearch,
  Link2,
  ShieldCheck,
  Clock3,
  Download,
} from 'lucide-react'

import {
  exportCrawlCSV,
} from '../services/crawlExport'

import api from '../services/api'

import '../css/WebsiteCrawler.css'

const ACTIVE_STATUSES = [
  'pending',
  'running',
]

const EXPORT_STATUSES = [
  'completed',
  'partial',
  'failed',
]

function Metric({
  icon: Icon,
  label,
  value,
}) {
  return (
    <article className="wc-metric">
      <div className="wc-metric-icon">
        <Icon size={20} />
      </div>

      <span>{label}</span>

      <strong>{value ?? '—'}</strong>
    </article>
  )
}

function Status({ value }) {
  return (
    <span
      className={`wc-status wc-status-${value || 'unknown'}`}
    >
      {value || 'unknown'}
    </span>
  )
}

function formatPercent(value) {
  return value == null
    ? 'N/A'
    : `${value}%`
}

function formatScore(value) {
  return value == null
    ? 'N/A'
    : `${value}/100`
}

export default function WebsiteCrawler() {
  const [businesses, setBusinesses] = useState([])
const [
  verificationVersion,
  setVerificationVersion,
] = useState(0)
  const [businessId, setBusinessId] = useState('')

  const [history, setHistory] = useState([])

  const [limits, setLimits] = useState(null)

  const [usage, setUsage] = useState(null)

  const [maxPages, setMaxPages] = useState(5)

  const [crawlId, setCrawlId] = useState('')

  const [details, setDetails] = useState(null)

  const [page, setPage] = useState(1)

  const [loading, setLoading] = useState(false)

  const [exporting, setExporting] = useState(false)

  const [error, setError] = useState('')

  const [notice, setNotice] = useState('')

  const business = businesses.find(
    item => item._id === businessId
  )

  // ==========================================
  // LOAD BUSINESSES
  // ==========================================

  useEffect(() => {
    let cancelled = false

    api.get('/businesses', {
      params: {
        status: 'active',
        limit: 100,
      },
    })
      .then(response => {
        if (cancelled) return

        const items = response.data.data || []

        setBusinesses(items)

        setBusinessId(items[0]?._id || '')
      })
      .catch(() => {
        if (!cancelled) {
          setError('Unable to load businesses.')
        }
      })

    return () => {
      cancelled = true
    }
  }, [])

  // ==========================================
  // LOAD CRAWL HISTORY AND PLAN LIMITS
  // ==========================================

  useEffect(() => {
    if (!businessId) return

    let cancelled = false

    let timer

    const loadHistory = async () => {
      try {
        const response = await api.get(
          `/crawls/business/${businessId}`
        )

        if (cancelled) return

        const data = response.data.data

        setHistory(data.crawls || [])

        setLimits(data.limits || null)

        setUsage(data.usage || null)

        if (data.limits?.pages) {
          setMaxPages(current =>
            Math.min(
              current,
              data.limits.pages
            )
          )
        }

        setCrawlId(current =>
          current ||
          data.crawls?.[0]?._id ||
          ''
        )
      } catch (error) {
        if (!cancelled) {
          setError(
            error.response?.data?.message ||
            'Unable to load crawl history.'
          )
        }
      } finally {
        if (!cancelled) {
          timer = setTimeout(
            loadHistory,
            5000
          )
        }
      }
    }

    loadHistory()

    return () => {
      cancelled = true

      clearTimeout(timer)
    }
 }, [businessId, verificationVersion])

  // ==========================================
  // LOAD CRAWL DETAILS AND POLL PROGRESS
  // ==========================================

  useEffect(() => {
    if (!crawlId) return

    let cancelled = false

    let timer

    const loadDetails = async () => {
      try {
        const response = await api.get(
          `/crawls/${crawlId}`,
          {
            params: { page },
          }
        )

        if (cancelled) return

        const data = response.data.data

        setDetails(data)

        if (
          ACTIVE_STATUSES.includes(
            data.crawl.status
          )
        ) {
          timer = setTimeout(
            loadDetails,
            4000
          )
        }
      } catch (error) {
        if (!cancelled) {
          setError(
            error.response?.data?.message ||
            'Unable to load crawl details.'
          )

          timer = setTimeout(
            loadDetails,
            5000
          )
        }
      }
    }

    loadDetails()

    return () => {
      cancelled = true

      clearTimeout(timer)
    }
  }, [crawlId, page])

  // ==========================================
  // CHANGE BUSINESS
  // ==========================================

  const changeBusiness = value => {
    setBusinessId(value)

    setHistory([])

    setDetails(null)

    setLimits(null)

    setUsage(null)

    setCrawlId('')

    setPage(1)

    setError('')

    setNotice('')
  }

  // ==========================================
  // START WEBSITE CRAWL
  // ==========================================

  const startCrawl = async () => {
    if (
      !businessId ||
      !business?.website ||
      !limits ||
      loading ||
      running ||
      usage?.remaining === 0 ||
      !Number.isInteger(maxPages) ||
      maxPages < 1 ||
      maxPages > limits.pages
    ) {
      return
    }

    setLoading(true)

    setError('')

    setNotice('')

    try {
      const response = await api.post(
        `/crawls/business/${businessId}/run`,
        {
          maxPages,
        }
      )

      const crawl = response.data.data

      setHistory(current => [
        crawl,
        ...current.filter(
          item => item._id !== crawl._id
        ),
      ])

      setDetails({
        crawl,
        pages: [],
      })

      setPage(1)

      setCrawlId(crawl._id)

      setNotice(
        'Website crawl queued successfully.'
      )
    } catch (error) {
      setError(
        error.response?.data?.message ||
        'Unable to start crawl.'
      )
    } finally {
      setLoading(false)
    }
  }

  // ==========================================
  // DOWNLOAD CSV REPORT
  // ==========================================

  const downloadReport = async () => {
    if (
      !crawlId ||
      exporting ||
      !EXPORT_STATUSES.includes(
        details?.crawl?.status
      )
    ) {
      return
    }

    setExporting(true)

    setError('')

    try {
      await exportCrawlCSV(crawlId)

      setNotice(
        'CSV crawl report generated successfully.'
      )
    } catch (error) {
      setError(
        error.response?.data?.message ||
        error.message ||
        'Unable to export crawl report.'
      )
    } finally {
      setExporting(false)
    }
  }

  // ==========================================
  // DERIVED CRAWL DATA
  // ==========================================

  const crawl = details?.crawl

  const summary = crawl?.summary

  const running =
    history.some(item =>
      ACTIVE_STATUSES.includes(item.status)
    ) ||
    ACTIVE_STATUSES.includes(crawl?.status)

  const progress = crawl?.progress

  const percent = crawl?.limits?.maxPages
    ? Math.min(
        100,
        Math.round(
          (progress?.processed || 0) /
          crawl.limits.maxPages *
          100
        )
      )
    : 0

  const sitemapDiagnostics = [
    ['Entries examined', 'totalEntries'],
    ['Accepted URLs', 'acceptedEntries'],
    ['Duplicate URLs', 'duplicateEntries'],
    ['External URLs', 'externalEntries'],
    ['Robots blocked', 'blockedEntries'],
    ['Excluded URLs', 'excludedEntries'],
    ['Invalid URLs', 'invalidEntries'],
    ['Unsupported files', 'unsupportedFiles'],
  ]

  // ==========================================
  // RENDER DASHBOARD
  // ==========================================

  return (
    <main className="wc-page">

      {/* PAGE HEADER */}

      <header className="wc-header">
        <div>
          <span className="wc-eyebrow">
            TECHNICAL SEO INTELLIGENCE
          </span>

          <h1>Website Crawler</h1>

          <p>
            Discover technical issues across
            your website using real page-level
            audits and smart URL classification.
          </p>
        </div>

        <div className="wc-header-icon">
          <ScanSearch size={30} />
        </div>
      </header>

      {/* ERROR AND SUCCESS MESSAGES */}

      {error && (
        <div className="wc-error" role="alert">
          {error}
        </div>
      )}

      {notice && (
        <div className="wc-notice" role="status">
          {notice}
        </div>
      )}

      {/* LAUNCH CRAWL */}
      <WebsiteVerification
  key={businessId}

  businessId={businessId}

  website={business?.website}

  onChange={() =>
    setVerificationVersion(
      current => current + 1
    )
  }
/>

      <section className="wc-card">
        <h2>Launch website crawl</h2>

        <div className="wc-form">
          <label>
            Business

            <select
              value={businessId}
              onChange={event =>
                changeBusiness(event.target.value)
              }
              disabled={loading || exporting}
            >
              <option value="">
                Select business
              </option>

              {businesses.map(item => (
                <option
                  key={item._id}
                  value={item._id}
                >
                  {item.name}
                </option>
              ))}
            </select>
          </label>

          <label>
            Maximum pages

            <input
              type="number"
              min="1"
              step="1"
              max={limits?.pages || 5}
              value={maxPages}
              disabled={loading || running}
              onChange={event =>
                setMaxPages(
                  Number(event.target.value)
                )
              }
            />
          </label>
        </div>

        <div className="wc-target">
          <Globe2 size={18} />

          <span>
            {business?.website ||
              'No website configured'}
          </span>
        </div>

        <div className="wc-launch">
          <small>
            {usage
              ? `${usage.remaining} crawls remaining this month`
              : 'Loading plan limits...'}
          </small>

          <button
            type="button"
            className="wc-primary"
            disabled={
              !business?.website ||
              !limits ||
              loading ||
              running ||
              usage?.remaining === 0 ||
              !Number.isInteger(maxPages) ||
              maxPages < 1 ||
              maxPages > limits.pages
            }
            onClick={startCrawl}
          >
            <ScanSearch size={17} />

            {loading
              ? 'Queuing...'
              : running
                ? 'Crawl in progress'
                : 'Start website crawl'}
          </button>
        </div>
      </section>

      {/* CRAWL RESULTS */}

      {crawl && (
        <>

          {/* CRAWL OVERVIEW */}

          <section className="wc-card">
            <div className="wc-section-heading">
              <h2>Crawl overview</h2>
              <p className="wc-note">
  Analysis mode:{' '}
  {crawl.mode === 'verified'
    ? 'Verified website'
    : 'Public website research'}
</p>

{summary?.coverageWarning && (
  <div className="wc-error">
    {summary.coverageWarning}
  </div>
)}
              <div className="wc-actions">
                <Status value={crawl.status} />

                {EXPORT_STATUSES.includes(
                  crawl.status
                ) && (
                  <button
                    type="button"
                    className="wc-export"
                    onClick={downloadReport}
                    disabled={exporting}
                  >
                    <Download size={16} />

                    {exporting
                      ? 'Exporting...'
                      : 'Export CSV'}
                  </button>
                )}
              </div>
            </div>

            <p className="wc-url">
              {crawl.website}
            </p>

            {summary?.crawlerVersion && (
              <small>
                Crawler version:{' '}
                {summary.crawlerVersion}
              </small>
            )}

            {ACTIVE_STATUSES.includes(
              crawl.status
            ) && (
              <>
                <div
                  className="wc-progress"
                  role="progressbar"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={percent}
                >
                  <div
                    style={{
                      width: `${percent}%`,
                    }}
                  />
                </div>

                <small>
                  {progress?.processed || 0}
                  {' / '}
                  {crawl.limits?.maxPages || 0}
                  {' '}page budget processed
                </small>
              </>
            )}

            {crawl.errorMessage && (
              <div className="wc-error">
                {crawl.errorMessage}
              </div>
            )}

            {crawl.status === 'partial' && (
              <p className="wc-note">
                Some pages could not be measured.
                Scores reflect only successfully
                analysed pages.
              </p>
            )}
          </section>

          {/* WEBSITE METRICS */}

          <div className="wc-metrics">
<Metric
  icon={ShieldCheck}
  label="Robots unavailable"
  value={summary?.robotsUnavailable}
/>

<Metric
  icon={ShieldCheck}
  label="Robots disallowed"
  value={summary?.robotsDisallowed}
/>
            <Metric
              icon={Activity}
              label="Website health"
              value={formatScore(
                summary?.healthScore
              )}
            />

            <Metric
              icon={FileSearch}
              label="Pages measured"
              value={
                summary?.successfulPages ??
                progress?.successful
              }
            />

            <Metric
              icon={AlertTriangle}
              label="High-priority issues"
              value={summary?.criticalIssues}
            />

            <Metric
              icon={Link2}
              label="Broken URLs"
              value={summary?.brokenLinks?.length}
            />

            <Metric
              icon={ShieldCheck}
              label="Indexable pages"
              value={summary?.indexablePages}
            />

            <Metric
              icon={Clock3}
              label="Pages processed"
              value={progress?.processed}
            />

            <Metric
              icon={ShieldCheck}
              label="Excluded URLs"
              value={summary?.excludedUrls}
            />

            <Metric
              icon={Globe2}
              label="Discovered pages"
              value={summary?.discoveredPages}
            />

            <Metric
              icon={Activity}
              label="Discovered URL coverage"
              value={formatPercent(
                summary?.crawlCoverage
              )}
            />

            <Metric
              icon={FileSearch}
              label="Measurement coverage"
              value={formatPercent(
                summary?.measurementCoverage
              )}
            />

          </div>

          {/* ROBOTS AND SITEMAP */}

          <div className="wc-two-columns">

            {/* ROBOTS.TXT */}

            <section className="wc-card">
              <h2>Robots.txt</h2>

              <Status value={crawl.robots?.status} />

              <p>
                {crawl.robots?.observation ||
                  'Website crawling policy'}
              </p>

              <small>
                Homepage allowed:
                {' '}
                {crawl.robots?.homepageAllowed == null
                  ? 'Not measured'
                  : crawl.robots.homepageAllowed
                    ? 'Yes'
                    : 'No'}
              </small>

              {crawl.robots?.crawlDelay != null && (
                <p>
                  Crawl delay:
                  {' '}
                  {crawl.robots.crawlDelay}s
                </p>
              )}

              {/* ORIGIN-SPECIFIC POLICIES */}

              {crawl.robots?.origins?.length > 0 && (
                <div className="wc-diagnostics">
                  <h3>Origin policies</h3>

                  {crawl.robots.origins.map(item => (
                    <div
                      className="wc-small-row"
                      key={item.origin}
                    >
                      <span>
                        {item.origin}
                      </span>

                      <Status value={item.status} />
                    </div>
                  ))}

                  <p className="wc-note">
                    WWW and non-WWW origins are
                    evaluated independently.
                  </p>
                </div>
              )}

              {/* ROBOTS SITEMAPS */}

              {crawl.robots?.sitemaps?.length > 0 && (
                <div className="wc-diagnostics">
                  <h3>Declared sitemaps</h3>

                  {crawl.robots.sitemaps.map(url => (
                    <div
                      className="wc-small-row"
                      key={url}
                    >
                      <span>{url}</span>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* XML SITEMAP */}

            <section className="wc-card">
              <h2>XML Sitemap</h2>

              <Status value={crawl.sitemap?.status} />

              <p>
                Discovered URLs:
                {' '}
                {crawl.sitemap?.discoveredUrls ?? '—'}
              </p>

              {crawl.sitemap?.files?.map(file => (
                <div
                  className="wc-small-row"
                  key={file.url}
                >
                  <span>
                    {file.url}

                    {file.entries != null && (
                      <small>
                        {' '}({file.entries} entries)
                      </small>
                    )}

                    {file.reason && (
                      <small>
                        {' '}{file.reason}
                      </small>
                    )}
                  </span>

                  <Status value={file.status} />
                </div>
              ))}

              {crawl.sitemap?.limited && (
                <p className="wc-note">
                  Sitemap discovery was limited by
                  the configured URL, file or
                  time budget.
                </p>
              )}

              {/* SITEMAP DIAGNOSTICS */}

              {crawl.sitemap?.diagnostics && (
                <div className="wc-diagnostics">
                  <h3>Sitemap diagnostics</h3>

                  {sitemapDiagnostics.map(
                    ([label, key]) => (
                      <div
                        className="wc-small-row"
                        key={key}
                      >
                        <span>{label}</span>

                        <strong>
                          {crawl.sitemap.diagnostics[key] ?? '—'}
                        </strong>
                      </div>
                    )
                  )}
                </div>
              )}
            </section>
          </div>

          {/* WEBSITE ISSUES */}

          {summary && (
            <section className="wc-card">
              <h2>Website issues</h2>

              {[
                [
                  'Duplicate titles',
                  summary.duplicateTitles,
                ],
                [
                  'Duplicate descriptions',
                  summary.duplicateDescriptions,
                ],
                [
                  'Broken URLs',
                  summary.brokenLinks,
                ],
              ].map(([label, items]) => (
                <details
                  key={label}
                  className="wc-issue-group"
                >
                  <summary>
                    {label} ({items?.length || 0})
                  </summary>

                  {!items?.length && (
                    <p>
                      None detected in the
                      examined pages.
                    </p>
                  )}

                  {items?.map((item, index) => (
                    <div
                      className="wc-issue"
                      key={index}
                    >
                      <strong>
                        {item.value || item.url}
                      </strong>

                      {item.statusCode && (
                        <p>
                          HTTP {item.statusCode}
                        </p>
                      )}

                      {(item.urls ||
                        item.linkedFrom ||
                        []).map(url => (
                        <p key={url}>
                          {url}
                        </p>
                      ))}
                    </div>
                  ))}
                </details>
              ))}

              <p className="wc-note">
                {summary.methodology ||
                  'Website health is a heuristic SEO checklist score.'}
                {' '}Results cover only the pages
                successfully examined.
              </p>

              <p className="wc-note">
                Discovered URL coverage measures
                processed URLs against discovered
                crawl candidates. It does not
                represent guaranteed coverage of
                the entire website.
              </p>
            </section>
          )}

          {/* CRAWLED PAGES TABLE */}

          <section className="wc-card">
            <div className="wc-section-heading">
              <h2>Crawled pages</h2>

              <small>
                {details.pages?.length || 0}
                {' '}pages on this view
              </small>
            </div>

            <div className="wc-table-wrap">
              <table className="wc-table">
                <thead>
                  <tr>
                    <th>Page</th>
                    <th>HTTP</th>
                    <th>SEO score</th>
                    <th>Indexable</th>
                    <th>Issues</th>
                    <th>Status</th>
                  </tr>
                </thead>

                <tbody>
                  {details.pages?.map(item => (
                    <tr key={item._id || item.url}>

                      {/* PAGE DETAILS */}

                      <td>
                        <details>
                          <summary>
                            {item.title || item.url}
                          </summary>

                          <p>{item.url}</p>

                          {item.finalUrl &&
                            item.finalUrl !== item.url && (
                              <p>
                                Final URL:
                                {' '}
                                {item.finalUrl}
                              </p>
                            )}

                          {item.description && (
                            <p>
                              Description:
                              {' '}
                              {item.description}
                            </p>
                          )}

                          {item.canonical && (
                            <p>
                              Canonical:
                              {' '}
                              {item.canonical}
                            </p>
                          )}

                          {item.wordCount != null && (
                            <p>
                              Word count:
                              {' '}
                              {item.wordCount}
                            </p>
                          )}

                          {item.responseTime != null && (
                            <p>
                              Response time:
                              {' '}
                              {item.responseTime} ms
                            </p>
                          )}

                          {item.errorMessage && (
                            <p>
                              {item.errorMessage}
                            </p>
                          )}

                          {item.issues?.map(
                            (issue, index) => (
                              <div
                                className="wc-issue"
                                key={index}
                              >
                                <b>{issue.title}</b>

                                {issue.severity && (
                                  <p>
                                    Priority:
                                    {' '}
                                    {issue.severity}
                                  </p>
                                )}

                                <p>
                                  {issue.observation}
                                </p>

                                <p>
                                  {issue.action}
                                </p>
                              </div>
                            )
                          )}
                        </details>
                      </td>

                      {/* HTTP STATUS */}

                      <td>
                        {item.statusCode ?? '—'}
                      </td>

                      {/* SEO SCORE */}

                      <td>
                        {formatScore(item.seoScore)}
                      </td>

                      {/* INDEXABILITY */}

                      <td>
                        {item.indexable == null
                          ? 'N/A'
                          : item.indexable
                            ? 'Yes'
                            : 'No'}
                      </td>

                      {/* ISSUE COUNT */}

                      <td>
                        {item.issues?.length || 0}
                      </td>

                      {/* CRAWL STATUS */}

                      <td>
                        <Status value={item.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {!details.pages?.length && (
              <p>No processed pages yet.</p>
            )}

            {/* PAGINATION */}

            <div className="wc-pagination">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() =>
                  setPage(current => current - 1)
                }
              >
                Previous
              </button>

              <span>
                Page {page} of
                {' '}
                {details.pagination?.totalPages || 1}
              </span>

              <button
                type="button"
                disabled={
                  page >= (
                    details.pagination?.totalPages || 1
                  )
                }
                onClick={() =>
                  setPage(current => current + 1)
                }
              >
                Next
              </button>
            </div>
          </section>
        </>
      )}

      {/* CRAWL HISTORY */}

      <section className="wc-card">
        <div className="wc-section-heading">
          <h2>Crawl history</h2>

          <RefreshCw size={18} />
        </div>

        {!history.length && (
          <p>No website crawls yet.</p>
        )}

        {history.map(item => (
          <button
            type="button"
            className={
              `wc-history ${
                crawlId === item._id
                  ? 'wc-selected'
                  : ''
              }`
            }
            key={item._id}
            onClick={() => {
              setDetails(null)

              setPage(1)

              setCrawlId(item._id)

              setNotice('')

              setError('')
            }}
            disabled={
              crawlId === item._id ||
              loading ||
              exporting
            }
          >
            <div>
              <strong>
                {item.website}
              </strong>

              <small>
                {new Date(
                  item.createdAt
                ).toLocaleString()}
              </small>

              {item.summary?.healthScore != null && (
                <small>
                  Health score:
                  {' '}
                  {item.summary.healthScore}/100
                </small>
              )}
            </div>

            <Status value={item.status} />
          </button>
        ))}
      </section>
    </main>
  )
}