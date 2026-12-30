import { defineConfig } from 'vite'
import { env } from 'node:process'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
plugins: [
react(),
{
  name: 'release-revision',
  transformIndexHtml() {
    const commit = env.AWS_COMMIT_ID || env.VERCEL_GIT_COMMIT_SHA || env.GITHUB_SHA
    if (/^[0-9a-f]{40}$/i.test(commit || '')) {
      return [{ tag: 'meta', attrs: { name: 'growbhaya-revision', content: commit }, injectTo: 'head' }]
    }
  },
},
tailwindcss(),
],
})