
import { analyzePosition } from './position.analyzer.js'

const business = {
name: 'Sharma Family Restaurant',
aliases: [
'Sharma Restaurant',
'Sharma Family Dhaba',
],
}

const tests = [
{
name: 'Main business name at position 1',
response: `Top restaurants in Mathura:
1. Sharma Family Restaurant
2. Krishna Restaurant
3. Brijwasi Restaurant`,
expected: 1,
},
{
name: 'Main business name at position 2',
response: `1. Krishna Restaurant
2. Sharma Family Restaurant
3. Brijwasi Restaurant`,
expected: 2,
},
{
name: 'Alias detection',
response: `1. Krishna Restaurant
2. Sharma Restaurant
3. Brijwasi Restaurant`,
expected: 2,
},
{
name: 'Hash ranking format',
response: `#1 Krishna Restaurant
#2 Sharma Family Restaurant
#3 Brijwasi Restaurant`,
expected: 2,
},
{
name: 'Unnumbered recommendations',
response: `Sharma Family Restaurant is popular.
Krishna Restaurant is another option.`,
expected: null,
},
{
name: 'Business absent from numbered list',
response: `1. Krishna Restaurant
2. Brijwasi Restaurant`,
expected: null,
},
]

let passed = 0

for (const test of tests) {
const result = analyzePosition(business, test.response)

const success = result.position === test.expected

console.log(
`${success ? 'PASS' : 'FAIL'}: ${test.name}`,
'| Expected:',
test.expected,
'| Received:',
result.position
)

if (success) passed++
}

console.log(`nPosition Analyzer: ${passed}/${tests.length} tests passed`)