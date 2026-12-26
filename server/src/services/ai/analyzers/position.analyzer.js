const normalizeText = (value) =>
  String(value || '')
    .normalize('NFKC')
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' ')

const extractNumberedEntries = (response) => {
  const markers = [
    ...response.matchAll(
      /(?:^|[\r\n])[ \t]*(?:[-*][ \t]+)?(?:#{1,6}[ \t]+)?(\d{1,2})[.)][ \t]+|#{1,6}[ \t]+(\d{1,2})[.)][ \t]+|(?:^|[\r\n])[ \t]*(?:[-*][ \t]+)?#[ \t]*(\d{1,2})[ \t]+/g
    ),
  ]

  return markers
    .map((marker, index) => {
      const start = marker.index + marker[0].length

      const end =
        markers[index + 1]?.index ?? response.length

      const line = response
        .slice(start, end)
        .trim()
        .split(/\r?\n/)[0]

      const bold = line.match(
        /^\*\*([^*\r\n]+)\*\*(?=[\s:–—-]|$)/
      )

      const label = bold
        ? bold[1].split(/:|\s+[–—-]\s+/)[0]
        : line.split(/:|\s+[–—-]\s+/)[0]

      return {
        position: Number(
          marker[1] || marker[2] || marker[3]
        ),

        text: line,

        name: normalizeText(label),
      }
    })
    .filter(
      (entry) => entry.position > 0 && entry.name
    )
}

export const analyzePosition = (business, response) => {
  if (!business || typeof response !== 'string') {
    throw new Error(
      'Valid business and response are required'
    )
  }

  if (!normalizeText(business.name)) {
    throw new Error('Business name is required')
  }

  const names = new Set(
    [
      business.name,

      ...(Array.isArray(business.aliases)
        ? business.aliases
        : []),
    ]
      .map(normalizeText)
      .filter((name) => name.length >= 2)
  )

  const entries = extractNumberedEntries(response)

  const noPosition = (listDetected, positionReason) => ({
    position: null,
    listDetected,
    matchedEntry: null,
    positionConfidence: 0,
    positionReason,
  })

  if (entries.length < 2) {
    return noPosition(
      false,
      'No reliable numbered list detected'
    )
  }

  const matches = entries.filter(
    (entry) => names.has(entry.name)
  )

  if (matches.length !== 1) {
    return noPosition(
      true,

      matches.length > 1
        ? 'Business appears in multiple numbered entries'
        : 'Business is not the title of a numbered entry'
    )
  }

  const entry = matches[0]

  const index = entries.indexOf(entry)

  const adjacent =
    entries[index - 1]?.position === entry.position - 1 ||
    entries[index + 1]?.position === entry.position + 1

  if (!adjacent) {
    return noPosition(
      true,
      'Numbering is not consistent around the matched entry'
    )
  }

  return {
    position: entry.position,
    listDetected: true,
    matchedEntry: entry.text,
    positionConfidence: 1,
    positionReason:
      'Business or configured alias is the title of a numbered entry',
  }
}

export default analyzePosition