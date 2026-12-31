// Opt in on a separate Render service only. This validates configuration before
// connecting or starting workers. DB permissions must still be isolated by the host.
const preview = /^https:\/\/pr-[1-9]\d*-[a-z0-9]+--growbhaya-b9nwrd\.amplify\.app$/
const database = /^\/growbhaya_pilot_[a-z0-9_]{1,40}$/

export function pilotStaging(env = process.env) {
  const flag = env.GROWBHAYA_PILOT_STAGING
  if (!flag || flag === 'false') return false
  const fail = field => { throw Error('Unsafe pilot staging configuration. Check ' + field) }
  if (flag !== 'true' || env.NODE_ENV !== 'staging') fail('NODE_ENV and GROWBHAYA_PILOT_STAGING')
  if (!preview.test(env.CLIENT_URL)) fail('CLIENT_URL')
  if (!/^[0-9a-f]{40}$/i.test(env.RENDER_GIT_COMMIT || '')) fail('RENDER_GIT_COMMIT')
  const db = URL.parse(env.MONGO_URL)
  if (!db || !database.test(db.pathname) || db.hash ||
      !(db.protocol === 'mongodb+srv:' || (db.protocol === 'mongodb:' && db.hostname === '127.0.0.1')) ||
      [...db.searchParams.keys()].some(k => !['retryWrites','w','appName','replicaSet','authSource'].includes(k))) fail('MONGO_URL')
  if (!env.JWT_SECRET || env.JWT_SECRET.length < 32 || env.JWT_SECRET === env.MFA_ENCRYPTION_KEY ||
      !/^[a-f0-9]{64}$/i.test(env.MFA_ENCRYPTION_KEY || '')) fail('dedicated authentication keys')
  if (env.RANKAI_BILLING_MODE !== 'test' || env.STORE_LIVE_CHECKOUT === 'true' ||
      env.RAZORPAY_LIVE_KEY_ID || (env.RAZORPAY_KEY_ID && !env.RAZORPAY_KEY_ID.startsWith('rzp_test_'))) fail('sandbox billing')
  if (env.WHATSAPP_SEND_ENABLED === 'true' || env.WHATSAPP_API_ENABLED === 'true' ||
      env.WHATSAPP_EMBEDDED_SIGNUP_ENABLED === 'true' || env.SHIPROCKET_TOKEN) fail('outbound connectors')
  if (['GEMINI','OPENAI','PERPLEXITY','ANTHROPIC','SERPAPI','GOOGLE_PLACES','GOOGLE_PAGESPEED']
    .some(name => env[name + '_API_KEY'])) fail('paid providers')
  return true
}
