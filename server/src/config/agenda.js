
import mongoose from 'mongoose'
import { Agenda } from 'agenda'
import { MongoBackend } from '@agendajs/mongo-backend'

let agendaInstance = null

export const initializeAgenda = async () => {
if (agendaInstance) return agendaInstance

const mongo = mongoose.connection.db

if (!mongo) {
throw new Error(
'MongoDB must be connected before Agenda initialization.'
)
}

agendaInstance = new Agenda({
backend: new MongoBackend({
mongo,
collection: 'rankai_background_jobs',
}),
processEvery: '5 seconds',
maxConcurrency: 3,
defaultConcurrency: 1,
})

agendaInstance.on('error', (error) => {
console.error('[Agenda Error]', error.message)
})

await agendaInstance.start()

console.log('Grovaya background job scheduler started.')

return agendaInstance
}

export const getAgenda = () => {
if (!agendaInstance) {
throw new Error('Agenda has not been initialized.')
}

return agendaInstance
}

export const stopAgenda = async () => {
if (!agendaInstance) return

await agendaInstance.stop()
agendaInstance = null

console.log('Grovaya background job scheduler stopped.')
}
