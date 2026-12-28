import api from './api'

function csvCell(value) {
  let text = String(value ?? '')

  // Prevent spreadsheet formula injection.
  // eslint-disable-next-line no-control-regex -- Handle leading ASCII controls before formula prefixes.
  if (/^[\s\u0000-\u001f]*[=+\-@]/.test(text)) {
    text = "'" + text
  }

  return `"${text.replace(/"/g, '""')}"`
}

export async function exportCrawlCSV(crawlId) {
  const pages = []

  let currentPage = 1

  let totalPages

  do {
    const response = await api.get(
      `/crawls/${crawlId}`,
      {
        params: {
          page: currentPage,
        },
      }
    )

    const data = response.data.data

    if (
      ['pending', 'running'].includes(
        data.crawl.status
      )
    ) {
      throw new Error(
        'Wait for the crawl to finish before exporting.'
      )
    }

    pages.push(...(data.pages || []))

    totalPages = Math.min(
      data.pagination?.totalPages || 1,
      100
    )

    currentPage++
  } while (currentPage <= totalPages)

  const columns = [
    'URL',
    'Final URL',
    'HTTP Status',
    'Crawl Status',
    'SEO Score',
    'Page Title',
    'Meta Description',
    'Canonical',
    'Indexable',
    'Word Count',
    'Crawl Depth',
    'Response Time (ms)',
    'Issue Count',
    'Issues',
    'Error',
  ]

  const rows = pages.map(page => [
    page.url,

    page.finalUrl,

    page.statusCode,

    page.status,

    page.seoScore,

    page.title,

    page.description,

    page.canonical,

    page.indexable == null
      ? 'Not measured'
      : page.indexable
        ? 'Yes'
        : 'No',

    page.wordCount,

    page.depth,

    page.responseTime,

    page.issues?.length || 0,

    (page.issues || [])
      .map(issue => issue.title)
      .join(' | '),

    page.errorMessage,
  ])

  const csv = [
    columns,
    ...rows,
  ]
    .map(row => row.map(csvCell).join(','))
    .join('\r\n')

  const blob = new Blob(
    ['\uFEFF', csv],
    {
      type: 'text/csv;charset=utf-8;',
    }
  )

  const url = URL.createObjectURL(blob)

  const link = document.createElement('a')

  link.href = url

  link.download =
    `rankai-website-crawl-${crawlId}.csv`

  document.body.appendChild(link)

  link.click()

  link.remove()

  setTimeout(
    () => URL.revokeObjectURL(url),
    1000
  )
}