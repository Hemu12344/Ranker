import { getAgenda } from '../config/agenda.js'

import {
  executeWebsiteCrawl,
} from '../services/crawler/crawler.service.js'

export const CRAWLER_JOB = 'rankai:website-crawl'

export function registerCrawlerJob() {
  const agenda = getAgenda()

  agenda.define(
    CRAWLER_JOB,

    async job => {
      const crawlId = job.attrs.data?.crawlId

      if (!crawlId) {
        throw new Error('Crawl ID is missing.')
      }

      await executeWebsiteCrawl(crawlId)
    },

    {
      concurrency: 1,
      lockLifetime: 15 * 60 * 1000,
    }
  )

  console.log('Grovaya website crawler worker registered.')
}