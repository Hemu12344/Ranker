import { analyzeMention } from './ai/analyzers/mention.analyzer.js'
import { analyzeContext } from './ai/analyzers/context.analyzer.js'
import { analyzeSentiment } from './ai/analyzers/sentiment.analyzer.js'
import { analyzePosition } from './ai/analyzers/position.analyzer.js'
import { analyzeCompetitors } from './ai/analyzers/competitor.analyzer.js'

const namesKey = (names = []) =>
  JSON.stringify([...names].sort())

const detailsKey = (details = []) =>
  JSON.stringify(
    details
      .map((d) => [
        d.name,
        String(d.businessId ?? ''),
        Boolean(d.verified),
        d.matchType || '',
      ])
      .sort((a, b) =>
        JSON.stringify(a).localeCompare(JSON.stringify(b))
      )
  )

export function buildAliasCorrection(
  business,
  result,
  reviewedBy,
  now = new Date(),
  approvedCompetitors
) {
  if (
    result.status !== 'completed' ||
    result.provider === 'mock' ||
    typeof result.rawResponse !== 'string' ||
    !result.rawResponse.trim()
  ) {
    return null
  }

  const mention = analyzeMention(
    business,
    result.rawResponse
  )

  const previous = result.geoAnalysis || {}

  const position = analyzePosition(
    business,
    result.rawResponse
  )

  const correctedPosition = mention.mentioned
    ? position.position
    : null

  // Analyze approved competitors

  const rival = Array.isArray(approvedCompetitors)
    ? analyzeCompetitors(
        business,
        result.rawResponse,
        approvedCompetitors
      )
    : null

  const rivalChanged =
    rival &&
    (
      namesKey(result.competitors || []) !==
        namesKey(rival.competitors) ||

      Number(result.competitorCount || 0) !==
        rival.competitorCount ||

      detailsKey(result.competitorDetails || []) !==
        detailsKey(rival.competitorDetails) ||

      detailsKey(previous.competitorDetails || []) !==
        detailsKey(rival.competitorDetails)
    )

  // Skip unchanged analysis

  if (
    !rivalChanged &&
    previous.mentionStatus === mention.mentionStatus &&
    Boolean(result.mentioned) === mention.mentioned &&
    (result.matchedName || null) === mention.matchedName &&
    (result.position ?? null) === correctedPosition
  ) {
    return null
  }

  const context = analyzeContext(
    business,
    result.rawResponse,
    mention
  )

  const sentiment = analyzeSentiment(
    result.rawResponse,
    mention.mentionContext
  )

  return {
    mentioned: mention.mentioned,

    matchedName: mention.matchedName,

    position: correctedPosition,

    listDetected: position.listDetected,

    matchedEntry: mention.mentioned
      ? position.matchedEntry
      : null,

    ...(rival && {
      competitors: rival.competitors,
      competitorCount: rival.competitorCount,
      competitorDetails: rival.competitorDetails,
    }),

    geoAnalysis: {
      ...previous,

      ...(rival && {
        competitorDetails: rival.competitorDetails,
        unverifiedCandidates: rival.unverifiedCandidates,
      }),

      mentionStatus: mention.mentionStatus,

      matchedName: mention.matchedName,

      matchType: mention.matchType,

      mentionContext: mention.mentionContext,

      mentionConfidence: mention.confidence,

      contextType: context.contextType,

      isRecommended:
        mention.mentioned && context.isRecommended,

      isCompared:
        mention.mentioned && context.isCompared,

      sentiment: sentiment.sentiment,

      sentimentConfidence: sentiment.confidence,

      sentimentMethod: sentiment.method,

      positiveSignals: sentiment.positiveSignals,

      negativeSignals: sentiment.negativeSignals,

      positionReason: position.positionReason,

      positionConfidence: mention.mentioned
        ? position.positionConfidence
        : 0,
    },

    analyzedAt: now,

    aliasReview: {
      original: {
        competitors: result.competitors || [],

        competitorCount: result.competitorCount || 0,

        competitorDetails: result.competitorDetails || [],

        ...(result.aliasReview?.original || {
          mentioned: result.mentioned,

          matchedName: result.matchedName,

          position: result.position,

          listDetected: result.listDetected,

          matchedEntry: result.matchedEntry,

          geoAnalysis: previous,

          analyzedAt: result.analyzedAt,
        }),
      },

      reviewedAt: now,

      reviewedBy,
    },
  }
}