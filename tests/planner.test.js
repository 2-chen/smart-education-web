import {test} from 'node:test'
import assert from 'node:assert/strict'
import {seed,today} from '../docs/model.js'
import {plan,stats,advice,csv,due} from '../docs/planner.js'
test('记录、建议与到期题目保持一致',()=>{
 const p=seed()
 assert.equal(due(p,p.apps[0]).length,1)
 assert.equal(due(p,p.apps[0],1).length,8)
 assert.equal(advice(p)[1],'retry:voc')
 assert.match(stats(p),/80%/)
 p.tasks=[{day:today(1),period:'evening',id:'test',name:'明天复习'}]
 assert.match(plan(p,1),/明天复习/)
})
test('导出学习记录保留题目和答案，隔离公式',()=>{
 const p=seed()
 p.logs[0].name='=demo'
 assert.match(csv(p),/'=demo/)
 assert.match(csv(p),/图书馆/)
})
