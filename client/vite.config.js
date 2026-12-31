import {apiTarget} from './src/apiTarget.mjs'
import { defineConfig, loadEnv } from 'vite'
import { env } from 'node:process'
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

export default defineConfig(({mode})=>{
const preview=loadEnv(mode,process.cwd(),'VITE_PREVIEW_API_URL').VITE_PREVIEW_API_URL
const paired=apiTarget('pr-1--growbhaya.amplify.app',null,preview,true)
return {
plugins: [
react(),
{
  name: 'release-revision',
  transformIndexHtml() {
    const commit = revision()
    if (/^[0-9a-f]{40}$/i.test(commit || '')) {
      const tags=[{tag:'meta',attrs:{name:'growbhaya-revision',content:commit},injectTo:'head'}]
      if(paired)tags.push({tag:'meta',attrs:{name:'growbhaya-preview-api',content:paired},injectTo:'head'})
      return tags
    }
  },
},
tailwindcss(),
],
}
})
