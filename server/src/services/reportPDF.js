import PDFDocument from 'pdfkit'

const C = {
  purple: '#6246EA',
  dark: '#172033',
  muted: '#64748B',
  light: '#F1F5F9',
  green: '#15803D',
}

const value = input => input ?? 'Not available'

const pct = input =>
  input == null ? 'N/A' : `${input}%`

export function renderReportPDF(res, report) {
  const s = report.snapshot
  const type = report.reportType || 'overview'

  const doc = new PDFDocument({
    size: 'A4',
    margin: 42,
    bufferPages: true,
    info: {
      Title: report.title,
      Author: 'Grovaya',
    },
  })

  const safeName = report.title
    .replace(/[^a-z0-9-_]/gi, '-')
    .slice(0, 80) || 'rankai-report'

  res.setHeader('Content-Type', 'application/pdf')
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="${safeName}.pdf"`
  )

  doc.on('error', error => res.destroy(error))
  doc.pipe(res)

  const width = doc.page.width - 84

  const regular = process.env.REPORT_FONT_PATH ||
    'Helvetica'

  const bold = process.env.REPORT_FONT_PATH ||
    'Helvetica-Bold'

  const ensure = (height = 65) => {
    if (doc.y + height > doc.page.height - 65) {
      doc.addPage()
    }
  }

  const heading = title => {
    ensure(70)
    doc.moveDown(0.7)
    doc.font(bold)
      .fontSize(15)
      .fillColor(C.purple)
      .text(title)

    doc.moveDown(0.4)
  }

  const line = text => {
    doc.font(regular)
      .fontSize(10)
      .fillColor(C.dark)
      .text(String(text), {
        width,
        lineGap: 3,
      })
    doc.moveDown(0.25)
  }

  const metric = (label, number) => {
    ensure(40)

    const y = doc.y

    doc.roundedRect(42, y, width, 31, 5)
      .fill(C.light)

    doc.font(regular)
      .fontSize(10)
      .fillColor(C.muted)
      .text(label, 52, y + 10, {
        width: width * 0.58,
        lineBreak: false,
      })

    doc.font(bold)
      .fontSize(12)
      .fillColor(C.dark)
      .text(String(value(number)), 42, y + 9, {
        width: width - 10,
        align: 'right',
        lineBreak: false,
      })

    doc.x = 42
    doc.y = y + 38
  }

  const bar = (label, percentage) => {
    ensure(48)

    line(`${label}: ${pct(percentage)}`)

    if (percentage == null) return

    const y = doc.y

    doc.roundedRect(42, y, width, 9, 3)
      .fill(C.light)

    const filled = width *
      Math.max(0, Math.min(100, percentage)) / 100

    if (filled > 0) {
      doc.rect(42, y, filled, 9).fill(C.purple)
    }

    doc.y = y + 18
    doc.x = 42
  }

  // Report header

  doc.rect(0, 0, doc.page.width, 120)
    .fill(C.dark)

  doc.font(bold)
    .fontSize(29)
    .fillColor('#FFFFFF')
    .text('Grovaya', 42, 32)

  doc.font(regular)
    .fontSize(11)
    .fillColor('#D8D4FF')
    .text('SEARCH & AI VISIBILITY INTELLIGENCE')

  doc.x = 42
  doc.y = 143

  doc.font(bold)
    .fontSize(23)
    .fillColor(C.dark)
    .text(report.title, { width })

  line([
    s.business.category,
    s.business.city,
    s.business.state,
    s.business.country,
  ].filter(Boolean).join(' | '))

  line(`Reporting period: ${s.period.days} days`)
  line(
    `Generated: ${new Date(s.generatedAt)
      .toLocaleString('en-IN', {
        timeZone: 'Asia/Kolkata',
      })} IST`
  )

  heading('Executive summary')

  if (type !== 'seo') {
    line(
      `${s.overview.mentions} business mentions across ` +
      `${s.overview.totalResponses} eligible AI responses.`
    )

    metric('AI mention rate', pct(s.overview.mentionRate))

    metric(
      'Average detected AI list position',
      s.overview.averagePosition
    )
  }

  if (type !== 'geo') {
    metric(
      'Business profile completeness',
      pct(s.seoAudit?.profileCompletenessScore)
    )

    metric(
      'Recorded search observations',
      s.search?.observations
    )
  }

  // GEO sections

  if (type !== 'seo') {
    heading('AI response coverage')

    if (s.coverage) {
      metric('Recorded provider results', s.coverage.recorded)
      metric('Completed responses', s.coverage.completed)
      metric('Failed responses', s.coverage.failed)
      metric('Uncertain responses', s.coverage.uncertain)
      metric('Eligible responses', s.coverage.eligible)

      bar(
        'Recorded response completion rate',
        s.coverage.completionRate
      )
    } else {
      line('Coverage was not captured in this legacy snapshot.')
    }

    heading('Provider performance')

    for (const [name, p] of Object.entries(
      s.providers || {}
    )) {
      line(
        `${name.toUpperCase()} | ${p.mentions}/${p.responses} eligible responses`
      )
      bar('Mention rate', p.mentionRate)
    }

    heading('AI visibility trend')

    for (const day of s.coverage?.trend || []) {
      bar(
        `${day.date} (${day.eligible} eligible responses)`,
        day.mentionRate
      )
    }

    heading('Competitor intelligence')

    if (!s.competitors?.length) {
      line('No competitor appearances recorded.')
    }

    for (const item of s.competitors || []) {
      metric(item.name, item.appearances)
    }

    heading('Source evidence')

    line(`Search-grounded: ${s.evidence?.searchGrounded ?? 'N/A'}`)
    line(`AI-generated: ${s.evidence?.aiGenerated ?? 'N/A'}`)
    line(`Unknown evidence: ${s.evidence?.unknown ?? 'N/A'}`)

    for (const source of s.evidence?.sources || []) {
      line(`${source.url} (unverified provider citation)`)
    }
  }

  // SEO sections

  if (type !== 'geo') {
    heading('Google & Bing search intelligence')

    if (!s.search?.keywords?.length) {
      line('No search observations available in this snapshot.')
    }

    for (const item of s.search?.keywords || []) {
      ensure(135)

      doc.font(bold)
        .fontSize(12)
        .fillColor(C.dark)
        .text(item.query)

      line(
        `${item.engine.toUpperCase()} | ` +
        `${item.source === 'serpapi' ? 'SerpApi live' : 'Manual observation'}`
      )

      metric(
        'Latest organic position',
        item.position == null ? 'Not seen' : `#${item.position}`
      )

      line(
        `Results checked: ${item.depth} | Movement: ${item.movement}`
      )

      line(`Observed: ${new Date(item.observedAt).toISOString()}`)

      if (item.link) line(`Matching page: ${item.link}`)

      line(`Leading domains: ${item.leaders.join(', ') || 'N/A'}`)

      line(
        'Recent position history: ' +
        item.history.slice(-10).map(
          h => h.position == null ? 'Not seen' : `#${h.position}`
        ).join(' / ')
      )
    }

    heading('SEO profile assessment')

    for (const item of s.seoAudit?.findings || []) {
      line(`${item.title}: ${item.status}`)

      if (item.status !== 'passed') {
        line(item.recommendation || '')
      }
    }

    heading('Technical website audit')

    if (!s.websiteAudit) {
      line('No saved website audit.')
    } else {
      line(s.websiteAudit.url)
      line(`Audited: ${value(s.websiteAudit.auditedAt)}`)

      for (const item of s.websiteAudit.checks || []) {
        line(`${item.title}: ${item.status}`)
        line(item.observation || '')
      }
    }
  }

  heading('Prioritised recommendations')

  const recommendations =
    s.recommendations?.grouped ||
    s.recommendations?.items || []

 const pending = recommendations.filter(item =>
  item.status === 'pending' &&
  !(
    type === 'seo' &&
    ['visibility', 'competitor'].includes(item.category)
  )
)

  if (!pending.length) {
    line('No pending saved recommendations.')
  }

  for (const item of pending.slice(0, 20)) {
    ensure(60)
    line(`[${item.priority}] ${item.title}`)
    line(
      `Category: ${item.category} | Occurrences: ${item.occurrenceCount}`
    )
  }

  heading('30-day action plan')

  for (const item of s.actionPlan || []) {
    ensure(65)
    line(`${item.period} | ${item.priority}`)
    line(item.action)
  }

  heading('Methodology & limitations')

  for (const item of s.limitations || []) {
    line(`- ${item}`)
  }

  // Page numbering

   // Page numbering

  const pages = doc.bufferedPageRange()

  for (
    let i = pages.start;
    i < pages.start + pages.count;
    i++
  ) {
    doc.switchToPage(i)

    const originalMargin = doc.page.margins.bottom
    const originalX = doc.x
    const originalY = doc.y

    // Prevent PDFKit from creating an extra footer page.
    doc.page.margins.bottom = 0

    doc.font(regular)
      .fontSize(8)
      .fillColor(C.muted)
      .text(
        `Grovaya | Confidential | Page ${i - pages.start + 1} of ${pages.count}`,
        42,
        doc.page.height - 28,
        {
          width,
          align: 'center',
          lineBreak: false,
        }
      )

    doc.page.margins.bottom = originalMargin
    doc.x = originalX
    doc.y = originalY
  }

  doc.end()
}