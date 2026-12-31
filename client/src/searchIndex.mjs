// Keep private platform routes off Google without limiting published customer sites.
export function searchIndexPolicy(pathname, hostname, publicPages, legalPage) {
  if (/^(?:pr-\\d+[-.].*|.*--.*)\\.amplify\\.app$/i.test(hostname)
      || (/\\.vercel\\.app$/i.test(hostname) && hostname.includes('-git-'))) return 'noindex'
  const path = pathname.replace(/\\/+$/, '') || '/'
  if (legalPage || publicPages.some(page => page.path === path) || path.startsWith('/p/')) return null
  return 'noindex'
}
