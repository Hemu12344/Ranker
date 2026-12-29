import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const source=readFileSync(new URL('../src/Leads.jsx',import.meta.url),'utf8')
test('WhatsApp inbox and lead editor use distinct business-scoped sibling keys, even before query selection',()=>{
 assert.equal((source.match(/<WhatsAppInbox\b/g)||[]).length,1)
 assert.match(source,/<WhatsAppInbox key=\{'wa:'\+b\._id\}/)
 assert.match(source,/<Board key=\{'lead-board:'\+b\._id\+':'\+params\.toString\(\)\}/)
})
