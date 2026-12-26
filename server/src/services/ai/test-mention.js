
import { analyzeMention } from './analyzers/mention.analyzer.js'

const testCases = [
{
title: 'Exact business name',
business: {
name: 'Royal Restaurant',
aliases: [],
},
response: 'Royal Restaurant is highly recommended.',
expected: true,
},
{
title: 'Alternative business name',
business: {
name: 'RankAI Fitness Test Gym',
aliases: ['RankAI Fitness'],
},
response: 'RankAI Fitness is popular in Mathura.',
expected: true,
},
{
title: 'Case insensitive matching',
business: {
name: 'City Dental Care',
aliases: [],
},
response: 'CITY DENTAL CARE is recommended.',
expected: true,
},
{
title: 'Punctuation differences',
business: {
name: 'City Dental Care',
aliases: [],
},
response: 'City-Dental-Care provides dental services.',
expected: true,
},
{
title: 'Unrelated similar name',
business: {
name: 'Sunrise Hotel',
aliases: [],
},
response: 'Sunrise Palace is a good hotel.',
expected: false,
},
{
title: 'Business not mentioned',
business: {
name: 'Modern Fashion Store',
aliases: [],
},
response: 'Several shopping stores are available nearby.',
expected: false,
},
{
title: 'Extra spaces',
business: {
name: 'Royal Restaurant',
aliases: [],
},
response: 'Royal Restaurant is popular.',
expected: true,
},
{
title: 'Empty business name',
business: {
name: '',
aliases: [],
},
response: 'A good restaurant.',
expectedError: true,
},
]

let passed = 0

console.log('\nRankAI Advanced Mention Analyzer Tests\n')

for (const test of testCases) {
try {
const result = analyzeMention(test.business, test.response)

const success = !test.expectedError &&
result.mentioned === test.expected

if (success) passed++

console.log(
`${success ? 'PASS' : 'FAIL'} | ${test.title} | Expected: ${test.expected ?? 'Error'} | Actual: ${result.mentioned}`
)
} catch (error) {
const success = test.expectedError === true

if (success) passed++

console.log(
`${success ? 'PASS' : 'FAIL'} | ${test.title} | ${error.message}`
)
}
}

console.log(`\nResults: ${passed}/${testCases.length} tests passed.`)

if (passed !== testCases.length) {
process.exitCode = 1
}