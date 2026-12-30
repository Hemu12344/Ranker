import {accountOrigin, browserOrigins} from '../config/clientOrigins.js'
import {setupProvider} from './setupAI.js'
import {liveCheckoutEnabled} from './storeCommerce.js'
import {testCheckoutEnabled} from './storeOrders.js'
import {pilotConfig} from './whatsappPilot.js'

// This is configuration evidence only. Never send the provider config objects,
// environment values, identities or a list of pilot merchants to the browser.
export function operatorOverview(env=process.env) {
  const origins=browserOrigins(env)
  const primary='https://www.growbhaya.com'
  let links='unset'
  try {
    links=accountOrigin(env)===primary?'www':'custom'
  } catch { /* Misconfiguration should not prevent the owner viewing status. */ }
  const {provider,key,model}=setupProvider(env)
  return {
    www:origins.includes(primary),
    apex:origins.includes('https://growbhaya.com'),
    links,
    revision:/^[a-f0-9]{40}$/i.test(env.RENDER_GIT_COMMIT || '')?env.RENDER_GIT_COMMIT.slice(0,8):null,
    setup:key && model ? provider : null,
    places:Boolean(env.GOOGLE_PLACES_API_KEY),
    messages:Boolean(pilotConfig(env) && env.WHATSAPP_SEND_ENABLED==='true'),
    testCheckout:testCheckoutEnabled(env),
    liveCheckout:liveCheckoutEnabled(env),
    pilotCount:new Set((env.STORE_CASH_REWARDS_WORKSPACES||'').split(',').map(id=>id.trim()).filter(id=>/^[a-f0-9]{24}$/.test(id))).size,
  }
}
