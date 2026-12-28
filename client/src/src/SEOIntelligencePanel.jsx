import './seoIntelligencePanel.css'

const labels = {
  technical: 'Technical SEO',
  onPage: 'On-Page SEO',
  geoReadiness: 'GEO Readiness',
  social: 'Social Metadata',
}

function ScoreCard({ title, value }) {
  const available = Number.isFinite(value)

  const color = !available
    ? '#94a3b8'
    : value >= 80
      ? '#22c55e'
      : value >= 50
        ? '#f59e0b'
        : '#ef4444'

  return (
    <div className="seo-v2-card">
      <span>{title}</span>

      <strong style={{ color }}>
        {available ? `${value}/100` : 'N/A'}
      </strong>

      <div className="seo-v2-track">
        <div style={{
          width: `${available ? value : 0}%`,
          background: color,
        }} />
      </div>
    </div>
  )
}

export default function SEOIntelligencePanel({ audit }) {
  if (!audit?.scores) return null

  const { scores, content, performance, actionPlan } = audit

  return (
    <div className="seo-v2">

      <header>
        <small>GROVAYA INTELLIGENCE</small>
        <h2>Advanced SEO Analysis</h2>
        <p>{scores.methodology}</p>
      </header>

      <div className="seo-v2-grid">
        <ScoreCard
          title="SEO Health"
          value={scores.overall}
        />

        {Object.entries(scores.categories || {})
          .map(([key, value]) => (
            <ScoreCard
              key={key}
              title={labels[key] || key}
              value={value}
            />
          ))}
      </div>

      <section className="seo-v2-section">
        <h3>Mobile Performance</h3>

        {performance?.status === 'completed' ? (
          <>
            <ScoreCard
              title="Lighthouse Performance"
              value={performance.performanceScore}
            />

            <div className="seo-v2-grid">
              {Object.entries(performance.labMetrics || {})
                .map(([key, value]) => (
                  <div className="seo-v2-card" key={key}>
                    <span>{key.toUpperCase()} · Lab</span>
                    <strong>
                      {value == null
                        ? 'N/A'
                        : key === 'cls'
                          ? value.toFixed(3)
                          : `${Math.round(value)} ms`}
                    </strong>
                  </div>
                ))}
            </div>

            <h4>Real-user field metrics</h4>

            {Object.entries(performance.fieldMetrics || {})
              .map(([key, value]) => (
                <p key={key}>
                  {key.toUpperCase()}: {
                    value == null
                      ? 'Unavailable'
                      : key === 'cls'
                        ? value.toFixed(3)
                        : `${value} ms`
                  }
                </p>
              ))}
          </>
        ) : (
          <p>
            {performance?.message ||
              'Performance data unavailable.'}
          </p>
        )}
      </section>

      <section className="seo-v2-section">
        <h3>Keyword Intelligence</h3>

        <p>
          Static page keyword coverage.
          Not search volume or keyword difficulty.
        </p>

        {!content?.keywordCoverage?.length && (
          <p>Add target keywords to your business profile.</p>
        )}

        <div className="seo-v2-table-wrap">
          <table>
            <thead>
              <tr>
                <th>Keyword</th>
                <th>Title</th>
                <th>Description</th>
                <th>Headings</th>
                <th>Content</th>
              </tr>
            </thead>

            <tbody>
              {(content?.keywordCoverage || []).map(k => (
                <tr key={k.keyword}>
                  <td>{k.keyword}</td>
                  {[
                    k.inTitle,
                    k.inDescription,
                    k.inHeadings,
                    k.inContent,
                  ].map((found, i) => (
                    <td key={i} className={
                      found ? 'seo-found' : 'seo-missing'
                    }>
                      {found ? 'Found' : 'Not found'}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="seo-v2-section">
        <h3>Priority Action Plan</h3>

        {!actionPlan?.length && (
          <p>No issues flagged by the measured checks.</p>
        )}

        {(actionPlan || []).map(action => (
          <article key={action.key}>
            <span className={
              `seo-priority ${action.priority}`
            }>
              {action.priority.toUpperCase()}
            </span>

            <h4>{action.title}</h4>
            <p>{action.observation}</p>
            <p>{action.recommendation}</p>
          </article>
        ))}
      </section>
    </div>
  )
}