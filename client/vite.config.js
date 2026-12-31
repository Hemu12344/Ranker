import { previewTarget } from './src/apiTarget.mjs'
import { defineConfig, loadEnv } from 'vite'
import { cwd, env } from 'node:process'
import { execFileSync } from 'node:child_process'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

function revision() {
  for (const id of [env.AWS_COMMIT_ID, env.VERCEL_GIT_COMMIT_SHA, env.GITHUB_SHA]) {
    if (/^[0-9a-f]{40}$/i.test(id || '')) return id
  }
  // Some Amplify builds provide no revision environment variable.
  try {
    return execFileSync('git', ['rev-parse', '--verify', 'HEAD'], {encoding:'utf8',stdio:['ignore','pipe','ignore']}).trim()
  } catch { return '' }
}

export default defineConfig(({ mode }) => {
  const { VITE_PREVIEW_API_URL } = loadEnv(mode, cwd(), 'VITE_PREVIEW_API_URL')
  const paired = previewTarget(VITE_PREVIEW_API_URL)
  return {
    plugins: [
      react(),
      {
        name: 'release-revision',
        transformIndexHtml() {
          const commit = revision()
          if (!/^[0-9a-f]{40}$/i.test(commit || '')) return
          const meta = (name, content) => ({ tag: 'meta', attrs: { name, content }, injectTo: 'head' })
          const tags = [meta('growbhaya-revision', commit)]
          if (paired) tags.push(meta('growbhaya-preview-api', paired))
          return tags
        },
      },
      tailwindcss(),
    ],
  }
})
