const normalizeText = (value) => {
  return String(value || '')
    .normalize('NFKC')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ')
    .trim()
    .replace(/\s+/g, ' ')
}

const getSentences = (response) => {
  return response
    .split(/(?<=[.!?])\s+|\r?\n/)
    .map((sentence) => sentence.trim())
    .filter(Boolean)
}

const findLocalListAlias = (
  business,
  response,
  candidate,
  aliases
) => {
  const alias = candidate.normalized

  if (!aliases.some((value) => normalizeText(value) === alias)) {
    return null
  }

  const city = normalizeText(business.city)

  if (!city) return null

  const entries = [
    ...response.matchAll(
      /(?:^|[\r\n])[ \t]*(?:#{1,6}[ \t]+)?(\d{1,2})[.)][ \t]+|#{1,6}[ \t]+(\d{1,2})[.)][ \t]+/g
    ),
  ]

  if (entries.length < 2) return null

  const contains = (value, term) =>
    ` ${normalizeText(value)} `.includes(` ${term} `)

  const generic = new Set([
    'best',
    'top',
    'local',
    'near',
    'company',
    'companies',
    'business',
    'businesses',
    'service',
    'services',
    'solution',
    'solutions',
    'provider',
    'providers',
    'limited',
    'private',
    'group',
    'india',
    ...city.split(' '),
    alias,
  ])

  const terms = [
    ...new Set(
      normalizeText(
        [
          business.name,
          business.category,
          ...(Array.isArray(business.services)
            ? business.services
            : []),
        ]
          .filter(Boolean)
          .join(' ')
      ).split(' ')
    ),
  ].filter(
    (word) => word.length >= 4 && !generic.has(word)
  )

  if (!terms.length) return null

  const intro = response.slice(
    Math.max(0, entries[0].index - 1200),
    entries[0].index
  )

  for (let i = 0; i < entries.length; i++) {
    const marker = entries[i]

    const start = marker.index + marker[0].length
    const end = entries[i + 1]?.index ?? response.length

    const entry = response
      .slice(start, end)
      .trim()
      .slice(0, 900)

    const title =
      entry.match(
        /^\*\*([^*\r\n]+)\*\*(?=[\s:–—-]|$)/
      )?.[1] ??
      entry.split(/\r?\n|:|\s+[–—-]\s+/)[0]

    if (normalizeText(title) !== alias) {
      continue
    }

    if (!contains(intro, city) && !contains(entry, city)) {
      continue
    }

    if (!terms.some((term) => contains(entry, term))) {
      continue
    }

    return entry
  }

  return null
}

export const analyzeMention = (business, response) => {
  if (!business || typeof response !== 'string') {
    throw new Error('Valid business and response are required')
  }

  const businessName = normalizeText(business.name)

  if (!businessName) {
    throw new Error('Business name is required')
  }

  const aliases = Array.isArray(business.aliases)
    ? business.aliases
    : []

  const candidates = [
    {
      original: business.name,
      normalized: businessName,
    },

    ...aliases.map((alias) => ({
      original: alias,
      normalized: normalizeText(alias),
    })),
  ].filter((item) => item.normalized.length >= 2)

  const uniqueCandidates = [
    ...new Map(
      candidates.map((item) => [item.normalized, item])
    ).values(),
  ].sort(
    (a, b) => b.normalized.length - a.normalized.length
  )

  const sentences = getSentences(response)

  const matchedCandidate = uniqueCandidates.find(
    (candidate) =>
      sentences.some((sentence) =>
        ` ${normalizeText(sentence)} `.includes(
          ` ${candidate.normalized} `
        )
      )
  )

  const matchingSentence = matchedCandidate
    ? sentences.find((sentence) =>
        ` ${normalizeText(sentence)} `.includes(
          ` ${matchedCandidate.normalized} `
        )
      ) || null
    : null

  // Short names require contextual evidence.

  const ambiguous =
    matchedCandidate &&
    matchedCandidate.normalized.split(' ').length === 1 &&
    matchedCandidate.normalized.length <= 5

  const location = normalizeText(business.city)

  const domain = (() => {
    try {
      return new URL(business.website).hostname.replace(
        /^www\./,
        ''
      )
    } catch {
      return ''
    }
  })()

  const localListContext = ambiguous
    ? findLocalListAlias(
        business,
        response,
        matchedCandidate,
        aliases
      )
    : null

  const corroborated = Boolean(
    localListContext ||
      (
        location &&
        matchingSentence &&
        ` ${normalizeText(matchingSentence)} `.includes(
          ` ${location} `
        )
      ) ||
      (
        domain &&
        response
          .toLowerCase()
          .includes(domain.toLowerCase())
      )
  )

  const uncertain = Boolean(
    ambiguous && !corroborated
  )

  return {
    mentioned: Boolean(matchedCandidate) && !uncertain,

    mentionStatus: uncertain
      ? 'uncertain'
      : matchedCandidate
        ? 'mentioned'
        : 'not_mentioned',

    matchedName: matchedCandidate?.original || null,

    mentionContext:
      localListContext || matchingSentence,

    confidence: uncertain
      ? 0.3
      : matchedCandidate
        ? 0.75
        : 0,

    matchType: uncertain
      ? 'ambiguous_short_name'
      : localListContext
        ? 'contextual_list_alias'
        : matchedCandidate
          ? 'exact_name_or_alias'
          : 'no_match',
  }
}

export default analyzeMention