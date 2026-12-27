import {test} from 'node:test'
import assert from 'node:assert/strict'
import {buildIndex} from './business-categories.mjs'
import {buildIdeas,matchCategories,splitItems} from '../src/src/pages/businessIdeas.mjs'
const rows=buildIndex({'shop/bakery':{name:'Bakery',terms:['Bread','Cakes']},'shop/sweets':{name:'Confectionery',terms:['Sweets','Candy']},'highway/road':{name:'Road'},'shop/copy':{name:'Bakery',terms:['Pastry']}})
const b={name:'Sharma Sweets',category:'Confectionery',city:'Mathura',area:'',services:'',products:''}
test('public taxonomy import and duplicate names',()=>assert.equal(rows.length,2))
test('name suggestions',()=>assert.equal(matchCategories(rows,'Sharma Sweets','')[0],'Confectionery'))
test('category prefix',()=>assert.equal(matchCategories(rows,'Unknown','bak')[0],'Bakery'))
test('unmatched custom category',()=>assert.equal(matchCategories(rows,'Unknown','Custom unrelated stuff').length,0))
test('keywords use provided details',()=>assert.ok(buildIdeas(rows,b).keywords.includes('Confectionery in Mathura')))
test('related terms are catalog sourced',()=>assert.deepEqual(buildIdeas(rows,b).related,['Sweets','Candy']))
test('description uses known facts',()=>assert.equal(buildIdeas(rows,b).description,'Sharma Sweets is a confectionery business based in Mathura.'))
test('case insensitive deduplication',()=>assert.deepEqual(splitItems('Cake,cake,Bread'),['Cake','Bread']))
