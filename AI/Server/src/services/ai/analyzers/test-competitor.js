
import { analyzeCompetitors } from './competitor.analyzer.js'

const business = {
name: 'Sharma Family Restaurant',
aliases: ['Sharma Restaurant'],
}

const knownBusinesses = [
{ name: 'Sharma Family Restaurant' },
{ name: 'Krishna Restaurant' },
{ name: 'Brijwasi Restaurant' },
{ name: 'Mathura Food Corner' },
{ name: 'Vrindavan Cafe' },
]

const tests = [
{
name: 'Detect two competitors',
response: `Sharma Family Restaurant is popular.
Krishna Restaurant and Brijwasi Restaurant are also recommended.`,
expected: 2,
},
{
name: 'Exclude own business',
response: `Sharma Family Restaurant is recommended.`,
expected: 0,
},
{
name: 'Exclude own alias',
response: `Sharma Restaurant is popular.`,
expected: 0,
},
{
name: 'Ignore businesses not mentioned',
response: `Krishna Restaurant is popular.`,
expected: 1,
},
{
name: 'Detect multiple competitors',
response: `Krishna Restaurant, Brijwasi Restaurant and Mathura Food Corner are options.`,
expected: 3,
},
{
name: 'No competitors mentioned',
response: `There are several restaurants in Mathura.`,
expected: 0,
},
]

let passed = 0

for (const test of tests) {
const result = analyzeCompetitors(
business,
test.response,
knownBusinesses
)

const success = result.competitorCount === test.expected

console.log(
`${success ? 'PASS' : 'FAIL'}: ${test.name}`,
'| Expected:',
test.expected,
'| Received:',
result.competitorCount
)

if (success) passed++
}

console.log(`nCompetitor Analyzer: ${passed}/${tests.length} tests passed`)